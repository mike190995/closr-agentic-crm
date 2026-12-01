import { Firestore, Timestamp, FieldValue } from '@google-cloud/firestore';
import { 
  Tenant, 
  Conversation, 
  LeadStatus, 
  TenantTier, 
  OutboundLead, 
  OutboundLeadStatus, 
  HuntCampaign, 
  KnowledgeDocument, 
  DNCRecord, 
  ChatMessage,
  PipelineStage,
  TimelineEvent,
  FollowUpTask
} from '../shared/types.js';

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || 'closr-crm';

export const db = new Firestore({
  projectId: PROJECT_ID,
  databaseId: process.env.FIRESTORE_DATABASE_ID || '(default)',
});

// ─── In-Memory Fallback Store (for Local Dev & Offline Testing) ──────────────
const memoryStore = {
  tenants: new Map<string, Tenant>(),
  leads: new Map<string, OutboundLead>(),
  campaigns: new Map<string, HuntCampaign>(),
  knowledge: new Map<string, KnowledgeDocument[]>(),
  dnc: new Map<string, DNCRecord[]>(),
  conversations: new Map<string, Conversation>(),
  tasks: new Map<string, FollowUpTask>(),
};

// Seed default demo tenant if empty
const DEFAULT_DEMO_TENANT: Tenant = {
  tenant_id: 't-101',
  business_name: 'Island Real Estate',
  industry: 'Real Estate',
  status: 'active',
  tier: 'growth',
  config: {
    dialect_strength: 0.8,
    tone: 'balanced',
    human_handoff_number: '18685550192',
    knowledge_base_id: 'island-re-kb',
    kill_switch_active: false,
    daily_outbound_limit: 50,
  },
  usage: {
    current_month_count: 85,
    limit: 2500,
    leads_discovered_count: 34,
    outbound_sent_count: 22,
  },
  mrr: 299,
};
memoryStore.tenants.set(DEFAULT_DEMO_TENANT.tenant_id, DEFAULT_DEMO_TENANT);

// ─── Tenant Operations ──────────────────────────────────────────────────────

/**
 * Look up a Tenant document by tenant_id
 */
export async function getTenantById(tenantId: string): Promise<Tenant | null> {
  try {
    const doc = await db.collection('tenants').doc(tenantId).get();
    if (doc.exists) return doc.data() as Tenant;
  } catch {
    // Fall back to in-memory store
  }
  return memoryStore.tenants.get(tenantId) || null;
}

/**
 * Look up a Tenant by phone number (for routing incoming WhatsApp messages)
 */
export async function getTenantByPhoneId(phoneId: string): Promise<Tenant | null> {
  try {
    const snapshot = await db
      .collection('tenants')
      .where('config.human_handoff_number', '==', phoneId)
      .limit(1)
      .get();
    if (!snapshot.empty) return snapshot.docs[0].data() as Tenant;
  } catch {
    // Fall back to in-memory store
  }
  for (const t of memoryStore.tenants.values()) {
    if (t.config.human_handoff_number === phoneId) return t;
  }
  return null;
}

/**
 * List all tenants (Super Admin)
 */
export async function getAllTenants(): Promise<Tenant[]> {
  try {
    const snapshot = await db.collection('tenants').get();
    if (!snapshot.empty) {
      return snapshot.docs.map(doc => doc.data() as Tenant);
    }
  } catch {
    // Fall back to memory store
  }
  return Array.from(memoryStore.tenants.values());
}

/**
 * Save or update tenant
 */
export async function saveTenant(tenant: Tenant): Promise<void> {
  memoryStore.tenants.set(tenant.tenant_id, tenant);
  try {
    await db.collection('tenants').doc(tenant.tenant_id).set(tenant, { merge: true });
  } catch {
    // Memory store holds state
  }
}

/**
 * Update tenant status (Super Admin)
 */
export async function updateTenantStatus(tenantId: string, status: string): Promise<void> {
  const tenant = await getTenantById(tenantId);
  if (tenant) {
    tenant.status = status as any;
    memoryStore.tenants.set(tenantId, tenant);
  }
  try {
    const ref = db.collection('tenants').doc(tenantId);
    await ref.update({ status });
  } catch {
    // Memory fallback updated
  }
}

/**
 * Toggle emergency Kill Switch
 */
export async function toggleKillSwitch(tenantId: string, active: boolean): Promise<boolean> {
  const tenant = await getTenantById(tenantId);
  if (tenant) {
    tenant.config.kill_switch_active = active;
    memoryStore.tenants.set(tenantId, tenant);
  }
  try {
    const ref = db.collection('tenants').doc(tenantId);
    await ref.update({ 'config.kill_switch_active': active });
  } catch {
    // Memory fallback updated
  }
  return active;
}

/**
 * Increment the monthly usage counter for a tenant
 */
export async function incrementUsage(tenantId: string): Promise<void> {
  const tenant = await getTenantById(tenantId);
  if (tenant) {
    tenant.usage.current_month_count = (tenant.usage.current_month_count || 0) + 1;
    memoryStore.tenants.set(tenantId, tenant);
  }
  try {
    const ref = db.collection('tenants').doc(tenantId);
    await ref.update({
      'usage.current_month_count': FieldValue.increment(1),
    });
  } catch {
    // Memory fallback updated
  }
}

/**
 * Update tenant tier (Pricing & Limits alignment)
 */
export async function updateTenantTier(tenantId: string, tier: TenantTier): Promise<void> {
  const limits: Record<TenantTier, number> = {
    'starter': 500,
    'growth': 2500,
    'corporate': 999999,
    'pro': 2500,
    'enterprise': 999999,
  };

  const mrrMap: Record<TenantTier, number> = {
    'starter': 99,
    'growth': 299,
    'corporate': 899,
    'pro': 299,
    'enterprise': 899,
  };

  const tenant = await getTenantById(tenantId);
  if (tenant) {
    tenant.tier = tier;
    tenant.usage.limit = limits[tier] ?? 500;
    tenant.mrr = mrrMap[tier] ?? 99;
    memoryStore.tenants.set(tenantId, tenant);
  }

  try {
    const ref = db.collection('tenants').doc(tenantId);
    await ref.update({ 
      tier,
      'usage.limit': limits[tier] ?? 500,
      'mrr': mrrMap[tier] ?? 99,
    });
  } catch {
    // Memory fallback updated
  }
}

// ─── Outbound Lead Operations ────────────────────────────────────────────────

export async function saveOutboundLeads(leads: OutboundLead[]): Promise<void> {
  for (const lead of leads) {
    memoryStore.leads.set(lead.lead_id, lead);
    try {
      await db.collection('leads').doc(lead.lead_id).set(lead, { merge: true });
    } catch {
      // Memory store holds state
    }
  }
}

export async function getOutboundLeads(tenantId: string, status?: OutboundLeadStatus): Promise<OutboundLead[]> {
  try {
    let query: any = db.collection('leads').where('tenant_id', '==', tenantId);
    if (status) {
      query = query.where('status', '==', status);
    }
    const snap = await query.get();
    if (!snap.empty) {
      return snap.docs.map((d: any) => d.data() as OutboundLead);
    }
  } catch {
    // Fall back to memory store
  }
  const results: OutboundLead[] = [];
  for (const l of memoryStore.leads.values()) {
    if (l.tenant_id === tenantId) {
      if (!status || l.status === status) {
        results.push(l);
      }
    }
  }
  return results;
}

export async function updateLeadStatus(
  tenantId: string,
  leadId: string,
  status: OutboundLeadStatus,
  extra: Partial<OutboundLead> = {}
): Promise<OutboundLead | null> {
  const lead = memoryStore.leads.get(leadId);
  if (lead && lead.tenant_id === tenantId) {
    Object.assign(lead, { status, ...extra });
    memoryStore.leads.set(leadId, lead);
  }
  try {
    await db.collection('leads').doc(leadId).set({ status, ...extra }, { merge: true });
  } catch {
    // Memory store updated
  }
  return lead ?? null;
}

export async function batchApproveLeads(tenantId: string, leadIds: string[]): Promise<OutboundLead[]> {
  const approved: OutboundLead[] = [];
  for (const id of leadIds) {
    const updated = await updateLeadStatus(tenantId, id, 'approved', { sent_at: new Date().toISOString() });
    if (updated) approved.push(updated);
  }
  return approved;
}

// ─── Hunt Campaigns ──────────────────────────────────────────────────────────

export async function saveCampaign(campaign: HuntCampaign): Promise<void> {
  memoryStore.campaigns.set(campaign.campaign_id, campaign);
  try {
    await db.collection('campaigns').doc(campaign.campaign_id).set(campaign);
  } catch {
    // Memory store holds state
  }
}

export async function getCampaigns(tenantId: string): Promise<HuntCampaign[]> {
  try {
    const snap = await db.collection('campaigns').where('tenant_id', '==', tenantId).get();
    if (!snap.empty) {
      return snap.docs.map(d => d.data() as HuntCampaign);
    }
  } catch {
    // Memory fallback
  }
  return Array.from(memoryStore.campaigns.values()).filter(c => c.tenant_id === tenantId);
}

// ─── Do-Not-Contact (DNC) Operations ─────────────────────────────────────────

export async function addToDNC(tenantId: string, phone: string, reason: string): Promise<DNCRecord> {
  const record: DNCRecord = {
    phone: phone.trim().replace(/\s+/g, ''),
    tenant_id: tenantId,
    reason,
    added_at: new Date().toISOString(),
  };

  const list = memoryStore.dnc.get(tenantId) || [];
  list.push(record);
  memoryStore.dnc.set(tenantId, list);

  try {
    await db.collection('dnc').doc(`${tenantId}_${record.phone}`).set(record);
  } catch {
    // Memory fallback
  }

  console.log(`[DNC] Added ${record.phone} to DNC list for tenant ${tenantId}. Reason: ${reason}`);
  return record;
}

export async function isPhoneOnDNC(tenantId: string, phone: string): Promise<boolean> {
  const sanitized = phone.trim().replace(/\s+/g, '');
  try {
    const doc = await db.collection('dnc').doc(`${tenantId}_${sanitized}`).get();
    if (doc.exists) return true;
  } catch {
    // Check memory store
  }
  const list = memoryStore.dnc.get(tenantId) || [];
  return list.some(d => d.phone === sanitized);
}

export async function getDNCList(tenantId: string): Promise<DNCRecord[]> {
  try {
    const snap = await db.collection('dnc').where('tenant_id', '==', tenantId).get();
    if (!snap.empty) {
      return snap.docs.map(d => d.data() as DNCRecord);
    }
  } catch {
    // Memory fallback
  }
  return memoryStore.dnc.get(tenantId) || [];
}

// ─── Knowledge Base Documents (Brain Training) ───────────────────────────────

export async function saveKnowledgeDoc(tenantId: string, filename: string, contentText: string): Promise<KnowledgeDocument> {
  const doc: KnowledgeDocument = {
    doc_id: `kb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    tenant_id: tenantId,
    filename,
    content_text: contentText,
    uploaded_at: new Date().toISOString(),
  };

  const list = memoryStore.knowledge.get(tenantId) || [];
  list.push(doc);
  memoryStore.knowledge.set(tenantId, list);

  try {
    await db.collection('knowledge').doc(doc.doc_id).set(doc);
  } catch {
    // Memory fallback
  }
  console.log(`[Knowledge] Saved document "${filename}" for tenant ${tenantId}`);
  return doc;
}

export async function getKnowledgeDocs(tenantId: string): Promise<KnowledgeDocument[]> {
  try {
    const snap = await db.collection('knowledge').where('tenant_id', '==', tenantId).get();
    if (!snap.empty) {
      return snap.docs.map(d => d.data() as KnowledgeDocument);
    }
  } catch {
    // Memory fallback
  }
  return memoryStore.knowledge.get(tenantId) || [];
}

// ─── Conversation / Lead Operations ─────────────────────────────────────────

export async function upsertConversation(data: Partial<Conversation> & { conversation_id: string; tenant_id: string }): Promise<void> {
  const existing = memoryStore.conversations.get(data.conversation_id) || {
    conversation_id: data.conversation_id,
    tenant_id: data.tenant_id,
    customer_identifier: data.customer_identifier || 'unknown',
    last_message_timestamp: new Date().toISOString(),
    sentiment_score: 0.0,
    lead_status: 'new' as LeadStatus,
    summary: '',
    messages: [],
  };

  const merged: Conversation = {
    ...existing,
    ...data,
    last_message_timestamp: new Date().toISOString(),
  };
  memoryStore.conversations.set(data.conversation_id, merged);

  try {
    const ref = db.collection('conversations').doc(data.conversation_id);
    await ref.set(merged, { merge: true });
  } catch {
    // Memory store holds state
  }
}

export async function getConversations(tenantId: string): Promise<Conversation[]> {
  try {
    const snap = await db.collection('conversations').where('tenant_id', '==', tenantId).get();
    if (!snap.empty) {
      return snap.docs.map(d => d.data() as Conversation);
    }
  } catch {
    // Memory fallback
  }
  return Array.from(memoryStore.conversations.values()).filter(c => c.tenant_id === tenantId);
}

export async function captureLead(
  tenantId: string,
  conversationId: string,
  customerIdentifier: string,
  name: string,
  intent: string,
  sentimentScore: number
): Promise<void> {
  await upsertConversation({
    conversation_id: conversationId,
    tenant_id: tenantId,
    customer_identifier: customerIdentifier,
    sentiment_score: sentimentScore,
    lead_status: 'qualified',
    summary: `Lead: ${name} — Intent: ${intent}`,
    lead_name: name,
    lead_intent: intent,
  });
  console.log(`[Firestore] Lead captured for tenant ${tenantId}: ${name}`);
}

export async function appendMessageToConversation(
  conversationId: string,
  tenantId: string,
  message: ChatMessage,
  customerIdentifier: string = 'unknown'
): Promise<void> {
  const existing = memoryStore.conversations.get(conversationId) || {
    conversation_id: conversationId,
    tenant_id: tenantId,
    customer_identifier: customerIdentifier,
    last_message_timestamp: new Date().toISOString(),
    sentiment_score: 0.0,
    lead_status: 'new' as LeadStatus,
    summary: 'Ongoing conversation',
    messages: [],
  };

  if (!existing.messages) existing.messages = [];
  existing.messages.push(message);
  existing.last_message_timestamp = new Date().toISOString();
  memoryStore.conversations.set(conversationId, existing);

  try {
    const ref = db.collection('conversations').doc(conversationId);
    await ref.set({
      messages: FieldValue.arrayUnion(message),
      last_message_timestamp: Timestamp.now(),
    }, { merge: true });
  } catch {
    // Memory fallback updated
  }
}

// ─── Extended CRM Helpers ───────────────────────────────────────────────────

export async function getLeadById(leadId: string): Promise<OutboundLead | null> {
  const memoryLead = memoryStore.leads.get(leadId);
  if (memoryLead) return memoryLead;

  try {
    const snap = await db.collection('leads').doc(leadId).get();
    if (snap.exists) {
      return snap.data() as OutboundLead;
    }
  } catch {
    // Fall back to memory
  }
  return null;
}

export async function updateLeadPipelineStage(
  tenantId: string,
  leadId: string,
  stage: PipelineStage
): Promise<OutboundLead | null> {
  const lead = await getLeadById(leadId);
  if (!lead) return null;

  lead.pipeline_stage = stage;
  memoryStore.leads.set(leadId, lead);

  // Synchronize matching conversation if exists
  const conv = memoryStore.conversations.get(leadId);
  if (conv) {
    conv.pipeline_stage = stage;
    memoryStore.conversations.set(leadId, conv);
  }

  try {
    await db.collection('leads').doc(leadId).update({ pipeline_stage: stage });
    await db.collection('conversations').doc(leadId).update({ pipeline_stage: stage });
  } catch {
    // Memory synced
  }

  // Auto-log a timeline event for stage transitions
  await addLeadTimelineEvent(tenantId, leadId, {
    event_type: 'note_added',
    description: `Pipeline stage moved to ${stage.toUpperCase()}`,
    timestamp: new Date().toISOString()
  });

  return lead;
}

export async function addLeadTimelineEvent(
  tenantId: string,
  leadId: string,
  eventData: Omit<TimelineEvent, 'id'>
): Promise<TimelineEvent> {
  const id = `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const event: TimelineEvent = {
    id,
    ...eventData
  };

  const lead = await getLeadById(leadId);
  if (lead) {
    if (!lead.timeline) lead.timeline = [];
    lead.timeline.push(event);
    memoryStore.leads.set(leadId, lead);
  }

  const conv = memoryStore.conversations.get(leadId);
  if (conv) {
    if (!conv.timeline) conv.timeline = [];
    conv.timeline.push(event);
    memoryStore.conversations.set(leadId, conv);
  }

  try {
    await db.collection('leads').doc(leadId).update({
      timeline: FieldValue.arrayUnion(event)
    });
    await db.collection('conversations').doc(leadId).update({
      timeline: FieldValue.arrayUnion(event)
    });
  } catch {
    // Memory updated
  }

  return event;
}

export async function saveFollowUpTask(task: FollowUpTask): Promise<FollowUpTask> {
  memoryStore.tasks.set(task.task_id, task);

  try {
    await db.collection('tasks').doc(task.task_id).set(task);
  } catch {
    // Memory persisted
  }

  await addLeadTimelineEvent(task.tenant_id, task.lead_id, {
    event_type: 'reminder_set',
    description: `Follow-up task scheduled: "${task.description}" (Due: ${task.due_date})`,
    timestamp: new Date().toISOString()
  });

  return task;
}

export async function getFollowUpTasks(tenantId: string, leadId?: string): Promise<FollowUpTask[]> {
  try {
    let query: any = db.collection('tasks').where('tenant_id', '==', tenantId);
    if (leadId) {
      query = query.where('lead_id', '==', leadId);
    }
    const snap = await query.get();
    if (!snap.empty) {
      return snap.docs.map((d: any) => d.data() as FollowUpTask);
    }
  } catch {
    // Memory fallback
  }

  const all = Array.from(memoryStore.tasks.values()).filter(t => t.tenant_id === tenantId);
  if (leadId) {
    return all.filter(t => t.lead_id === leadId);
  }
  return all;
}

export async function updateFollowUpTaskStatus(taskId: string, status: 'pending' | 'completed'): Promise<void> {
  const task = memoryStore.tasks.get(taskId);
  if (task) {
    task.status = status;
    memoryStore.tasks.set(taskId, task);

    await addLeadTimelineEvent(task.tenant_id, task.lead_id, {
      event_type: 'note_added',
      description: `Task "${task.description}" marked as ${status.toUpperCase()}`,
      timestamp: new Date().toISOString()
    });
  }

  try {
    await db.collection('tasks').doc(taskId).update({ status });
  } catch {
    // Memory updated
  }
}

export async function updateLeadTags(tenantId: string, leadId: string, tags: string[]): Promise<OutboundLead | null> {
  const lead = await getLeadById(leadId);
  if (!lead) return null;

  lead.tags = tags;
  memoryStore.leads.set(leadId, lead);

  const conv = memoryStore.conversations.get(leadId);
  if (conv) {
    conv.tags = tags;
    memoryStore.conversations.set(leadId, conv);
  }

  try {
    await db.collection('leads').doc(leadId).update({ tags });
    await db.collection('conversations').doc(leadId).update({ tags });
  } catch {
    // Memory updated
  }

  await addLeadTimelineEvent(tenantId, leadId, {
    event_type: 'tag_added',
    description: `Tags updated to: ${tags.length > 0 ? tags.join(', ') : 'None'}`,
    timestamp: new Date().toISOString()
  });

  return lead;
}

export async function updateLeadNotes(tenantId: string, leadId: string, notes: string): Promise<OutboundLead | null> {
  const lead = await getLeadById(leadId);
  if (!lead) return null;

  lead.notes = notes;
  memoryStore.leads.set(leadId, lead);

  const conv = memoryStore.conversations.get(leadId);
  if (conv) {
    conv.notes = notes;
    memoryStore.conversations.set(leadId, conv);
  }

  try {
    await db.collection('leads').doc(leadId).update({ notes });
    await db.collection('conversations').doc(leadId).update({ notes });
  } catch {
    // Memory updated
  }

  await addLeadTimelineEvent(tenantId, leadId, {
    event_type: 'note_added',
    description: `Lead notes updated`,
    timestamp: new Date().toISOString()
  });

  return lead;
}

