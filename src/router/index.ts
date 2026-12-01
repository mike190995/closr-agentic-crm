import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { ClosrAgent } from '../agent/index.js';
import { 
  getTenantById,
  getTenantByPhoneId, 
  getAllTenants, 
  updateTenantStatus, 
  updateTenantTier,
  getOutboundLeads,
  saveOutboundLeads,
  updateLeadStatus,
  batchApproveLeads,
  getCampaigns,
  getDNCList,
  addToDNC,
  toggleKillSwitch,
  saveKnowledgeDoc,
  getKnowledgeDocs,
  getConversations,
  appendMessageToConversation,
  saveTenant,
  getLeadById,
  updateLeadPipelineStage,
  getFollowUpTasks,
  updateFollowUpTaskStatus,
  updateLeadTags,
  updateLeadNotes
} from '../shared/firestore.js';
import { sendWhatsAppMessage, parseWebhookMessage } from '../shared/meta.js';
import { executeHuntCampaign } from '../hunter/hunter.js';
import { checkOutboundCompliance, recordOutboundDispatch } from '../compliance/compliance.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'closr-admin-secret';
const agent = new ClosrAgent();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());

// ── Outbound Hunter & HITL Dispatch Endpoints ───────────────────────────────

/**
 * Get active tenant details
 */
app.get('/api/tenant/current', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const tenant = await getTenantById(tenantId);
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    res.json(tenant);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Update tenant settings (Tone, Kill Switch, Daily Limit)
 */
app.post('/api/tenant/settings', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { tone, dialect_strength, daily_outbound_limit } = req.body;
  try {
    const tenant = await getTenantById(tenantId);
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    if (tone !== undefined) tenant.config.tone = tone;
    if (dialect_strength !== undefined) tenant.config.dialect_strength = dialect_strength;
    if (daily_outbound_limit !== undefined) tenant.config.daily_outbound_limit = daily_outbound_limit;

    await saveTenant(tenant);
    res.json({ success: true, tenant });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Trigger an Outbound Hunt Campaign
 */
app.post('/api/hunter/hunt', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { targetIndustry, targetLocation, coreOffer, leadCount } = req.body;

  try {
    const tenant = await getTenantById(tenantId);
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    const result = await executeHuntCampaign({
      tenant,
      targetIndustry: targetIndustry || 'Logistics',
      targetLocation: targetLocation || 'Georgetown, Guyana',
      coreOffer: coreOffer || '20% off corporate freight forwarding',
      leadCount: leadCount || 6,
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Router] Hunt campaign error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get leads for the HITL queue
 */
app.get('/api/hunter/leads', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const status = req.query.status as any;
  try {
    const leads = await getOutboundLeads(tenantId, status);
    res.json(leads);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Create a new lead manually
 */
app.post('/api/leads/manual', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { business_name, contact_name, phone, email, location, industry, role, website, linkedin, facebook, instagram } = req.body;

  if (!business_name || !contact_name || !phone) {
    return res.status(400).json({ error: 'business_name, contact_name, and phone are required' });
  }

  try {
    const leadId = `lead-manual-${Date.now()}`;
    const newLead = {
      lead_id: leadId,
      tenant_id: tenantId,
      business_name,
      contact_name,
      phone,
      email: email || '',
      location: location || '',
      industry: industry || 'SME',
      source: 'Web Directory' as const,
      drafted_message: `Hi ${contact_name}, thank you for adding us to your contact list.`,
      status: 'discovered' as const,
      pipeline_stage: 'scouted' as const,
      created_at: new Date().toISOString(),
      role: role || 'Business Owner',
      scraped_socials: {
        website: website || '',
        linkedin: linkedin || '',
        facebook: facebook || '',
        instagram: instagram || ''
      },
      tags: [],
      notes: 'Manually created contact.',
      timeline: [{
        id: `event-${Date.now()}`,
        event_type: 'note_added' as const,
        description: 'Contact manually created in the database.',
        timestamp: new Date().toISOString()
      }]
    };

    await saveOutboundLeads([newLead]);
    res.json({ success: true, lead: newLead });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Approve & Send a single lead from the HITL queue
 */
app.post('/api/hunter/leads/:id/approve', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { id } = req.params;
  const { editedMessage } = req.body;

  try {
    const leads = await getOutboundLeads(tenantId);
    const lead = leads.find(l => l.lead_id === id);
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    // 1. Compliance verification
    const compliance = await checkOutboundCompliance(tenantId, lead.phone);
    if (!compliance.allowed) {
      return res.status(400).json({ error: compliance.reason });
    }

    const messageToSend = editedMessage || lead.drafted_message;

    // 2. Dispatch via Meta WhatsApp API (or mock if no credentials)
    try {
      const tenant = await getTenantById(tenantId);
      const phoneId = tenant?.meta_phone_number_id || process.env.META_PHONE_NUMBER_ID || 'mock-phone-id';
      await sendWhatsAppMessage(lead.phone, messageToSend, phoneId);
    } catch (metaErr: any) {
      console.warn('[Router] Meta API dispatch mock fallback:', metaErr.message);
    }

    // 3. Record dispatch in rate limiter & update lead status
    recordOutboundDispatch(tenantId);
    const updatedLead = await updateLeadStatus(tenantId, id, 'approved', {
      drafted_message: messageToSend,
      sent_at: new Date().toISOString(),
    });

    // Create a conversation thread for this outbound reach
    const conversationId = `${tenantId}_${lead.phone.replace(/[^0-9]/g, '')}`;
    await appendMessageToConversation(conversationId, tenantId, {
      sender: 'agent',
      text: messageToSend,
      timestamp: new Date().toISOString(),
    }, lead.phone);

    res.json({ success: true, lead: updatedLead });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Batch approve multiple leads
 */
app.post('/api/hunter/leads/batch-approve', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { leadIds } = req.body;

  if (!Array.isArray(leadIds) || leadIds.length === 0) {
    return res.status(400).json({ error: 'leadIds must be a non-empty array' });
  }

  try {
    const approved = await batchApproveLeads(tenantId, leadIds);
    res.json({ success: true, count: approved.length, approved });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Reject a lead
 */
app.post('/api/hunter/leads/:id/reject', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { id } = req.params;
  try {
    const lead = await updateLeadStatus(tenantId, id, 'rejected');
    res.json({ success: true, lead });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Add lead to Do-Not-Contact list
 */
app.post('/api/hunter/leads/:id/dnc', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { id } = req.params;
  const { phone, reason } = req.body;
  try {
    await updateLeadStatus(tenantId, id, 'dnc');
    const dnc = await addToDNC(tenantId, phone, reason || 'Manually flagged as DNC');
    res.json({ success: true, dnc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get campaigns
 */
app.get('/api/campaigns', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const campaigns = await getCampaigns(tenantId);
    res.json(campaigns);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get DNC list
 */
app.get('/api/compliance/dnc', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const list = await getDNCList(tenantId);
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Master Kill Switch Toggle
 */
app.post('/api/compliance/kill-switch', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { active } = req.body;
  try {
    await toggleKillSwitch(tenantId, !!active);
    res.json({ success: true, kill_switch_active: !!active });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Upload Brain Knowledge Doc (FAQs / Services)
 */
app.post('/api/knowledge/upload', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { filename, contentText } = req.body;
  if (!filename || !contentText) {
    return res.status(400).json({ error: 'filename and contentText are required' });
  }
  try {
    const doc = await saveKnowledgeDoc(tenantId, filename, contentText);
    res.json({ success: true, doc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get Knowledge Base Documents
 */
app.get('/api/knowledge', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const docs = await getKnowledgeDocs(tenantId);
    res.json(docs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get all conversations
 */
app.get('/api/conversations', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const convs = await getConversations(tenantId);
    res.json(convs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get all enriched leads
 */
app.get('/api/leads', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  try {
    const leads = await getOutboundLeads(tenantId);
    res.json(leads);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get a single enriched lead by ID
 */
app.get('/api/leads/:id', async (req, res) => {
  try {
    const lead = await getLeadById(req.params.id);
    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    res.json(lead);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Update lead pipeline stage (Kanban move)
 */
app.patch('/api/leads/:id/pipeline', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { stage } = req.body;
  if (!stage) return res.status(400).json({ error: 'stage is required' });
  try {
    const updated = await updateLeadPipelineStage(tenantId, req.params.id, stage);
    if (!updated) return res.status(404).json({ error: 'Lead not found' });
    res.json({ success: true, lead: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Update custom tags on a lead
 */
app.patch('/api/leads/:id/tags', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { tags } = req.body;
  if (!Array.isArray(tags)) return res.status(400).json({ error: 'tags must be an array' });
  try {
    const updated = await updateLeadTags(tenantId, req.params.id, tags);
    if (!updated) return res.status(404).json({ error: 'Lead not found' });
    res.json({ success: true, lead: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Update manager notes on a lead
 */
app.patch('/api/leads/:id/notes', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { notes } = req.body;
  if (notes === undefined) return res.status(400).json({ error: 'notes is required' });
  try {
    const updated = await updateLeadNotes(tenantId, req.params.id, notes);
    if (!updated) return res.status(404).json({ error: 'Lead not found' });
    res.json({ success: true, lead: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get follow-up tasks
 */
app.get('/api/tasks', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const leadId = req.query.lead_id as string;
  try {
    const tasks = await getFollowUpTasks(tenantId, leadId);
    res.json(tasks);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Toggle task status
 */
app.patch('/api/tasks/:id/status', async (req, res) => {
  const { status } = req.body;
  if (status !== 'pending' && status !== 'completed') {
    return res.status(400).json({ error: 'status must be pending or completed' });
  }
  try {
    await updateFollowUpTaskStatus(req.params.id, status);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Live Human Takeover (Send direct manager response)
 */
app.post('/api/conversations/:id/takeover', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { id } = req.params;
  const { text } = req.body;

  if (!text) return res.status(400).json({ error: 'Text is required' });

  try {
    await appendMessageToConversation(id, tenantId, {
      sender: 'human',
      text,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Message sent as human manager.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * WhatsApp Sandbox Simulator endpoint
 */
app.post('/api/simulator/chat', async (req, res) => {
  const tenantId = (req.query.tenant_id as string) || 't-101';
  const { message, customerPhone = '+18685551234' } = req.body;

  try {
    const tenant = await getTenantById(tenantId);
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    const conversationId = `${tenantId}_${customerPhone.replace(/[^0-9]/g, '')}`;
    const reply = await agent.processMessage(tenant, message, conversationId, customerPhone);

    res.json({ reply, conversationId });
  } catch (err: any) {
    console.error('[Simulator] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Super Admin Endpoints ───────────────────────────────────────────────────

const adminOnly = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.headers['x-admin-token'];
  if (token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Unauthorized: Admin access only' });
  }
  next();
};

app.get('/api/admin/tenants', adminOnly, async (_req, res) => {
  try {
    const tenants = await getAllTenants();
    res.json(tenants);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/tenants/:id/status', adminOnly, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    await updateTenantStatus(id, status);
    res.json({ success: true, tenant_id: id, status });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/tenants/:id/tier', adminOnly, async (req, res) => {
  const { id } = req.params;
  const { tier } = req.body;
  try {
    await updateTenantTier(id, tier);
    res.json({ success: true, tenant_id: id, tier });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.status(200).json({ status: 'ok', service: 'closr-router' }));

// ── Meta Webhook Verification ─────────────────────────────────────────────────
app.get('/webhooks/meta', (req, res) => {
  const mode      = req.query['hub.mode'];
  const token     = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    console.log('[Router] Webhook verified');
    res.status(200).send(challenge);
  } else {
    console.warn('[Router] Webhook verification failed');
    res.sendStatus(403);
  }
});

// ── Incoming WhatsApp Webhook Handler ─────────────────────────────────────────
app.post('/webhooks/meta', async (req, res) => {
  res.status(200).send('EVENT_RECEIVED');

  const parsed = parseWebhookMessage(req.body);
  if (!parsed) return;

  const { from, text, phoneNumberId, waMessageId } = parsed;
  console.log(`[Router] Message from ${from} via ${phoneNumberId}: "${text}" (msgId: ${waMessageId})`);

  try {
    const tenant = await getTenantByPhoneId(phoneNumberId);
    if (!tenant) {
      console.warn(`[Router] No tenant found for phoneNumberId: ${phoneNumberId}`);
      return;
    }

    const conversationId = `${tenant.tenant_id}_${from}`;
    const reply = await agent.processMessage(tenant, text, conversationId, from);
    await sendWhatsAppMessage(from, reply, phoneNumberId);
  } catch (err: any) {
    console.error('[Router] Unhandled webhook error:', err.message);
  }
});

// ── Serve Dashboard Static Files ──────────────────────────────────────────────
const dashboardPath = path.join(__dirname, '../../dashboard/dist');
app.use(express.static(dashboardPath));

app.get(/^(?!\/health|\/webhooks|\/api).*/, (_req, res) => {
  res.sendFile(path.join(dashboardPath, 'index.html'));
});

// ── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Closr Router] Listening on port ${PORT}`);
});

