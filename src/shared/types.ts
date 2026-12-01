export type TenantTier = 'starter' | 'growth' | 'corporate' | 'pro' | 'enterprise';

export type TenantStatus = 'pending' | 'active' | 'paused';

export type ToneMode = 'corporate' | 'balanced' | 'friendly';

export interface TenantConfig {
  dialect_strength: number; // 0.0 to 1.0 (backward-compatible)
  tone: ToneMode; // 'corporate' | 'balanced' | 'friendly'
  human_handoff_number: string; // WhatsApp Format (e.g. +18681234567)
  knowledge_base_id: string; // Vertex Data Store ID / Firestore collection key
  kill_switch_active: boolean; // Emergency stop on outbound and autonomous inbound
  daily_outbound_limit: number; // Warmup throttle limit (default 50)
}

export interface TenantUsage {
  current_month_count: number;
  limit: number;
  leads_discovered_count?: number;
  outbound_sent_count?: number;
}

export interface Tenant {
  tenant_id: string;
  business_name: string;
  industry: 'Real Estate' | 'Insurance' | 'SME' | 'Energy' | 'Logistics' | 'Retail' | 'Services' | string;
  status: TenantStatus;
  tier: TenantTier;
  config: TenantConfig;
  usage: TenantUsage;
  meta_phone_number_id?: string;
  mrr?: number;
}

export type LeadStatus = 'new' | 'qualified' | 'closed' | 'dead';
export type OutboundLeadStatus = 'discovered' | 'approved' | 'sent' | 'replied' | 'rejected' | 'dnc';
export type PipelineStage = 'scouted' | 'contacted' | 'negotiating' | 'meeting_booked' | 'closed';

export interface TimelineEvent {
  id: string;
  event_type: 'outbound_sent' | 'inbound_message' | 'ai_reply' | 'human_takeover' | 'meeting_booked' | 'reminder_set' | 'note_added' | 'tag_added';
  description: string;
  timestamp: string;
  metadata?: any;
}

export interface FollowUpTask {
  task_id: string;
  tenant_id: string;
  lead_id: string;
  description: string;
  due_date: string;
  status: 'pending' | 'completed';
  created_at: string;
}

export interface OutboundLead {
  lead_id: string;
  tenant_id: string;
  campaign_id?: string;
  business_name: string;
  contact_name: string;
  phone: string;
  email: string;
  location: string;
  industry: string;
  source: 'Google Places' | 'Maps' | 'Instagram' | 'Facebook' | 'LinkedIn' | 'Web Directory';
  drafted_message: string;
  status: OutboundLeadStatus;
  meta_template_id?: string;
  created_at: string;
  sent_at?: string;
  pipeline_stage?: PipelineStage;
  role?: string;
  scraped_socials?: { linkedin?: string; facebook?: string; instagram?: string; website?: string };
  tags?: string[];
  notes?: string;
  timeline?: TimelineEvent[];
}

export interface HuntCampaign {
  campaign_id: string;
  tenant_id: string;
  target_industry: string;
  target_location: string;
  core_offer: string;
  lead_count: number;
  created_at: string;
}

export interface KnowledgeDocument {
  doc_id: string;
  tenant_id: string;
  filename: string;
  content_text: string;
  uploaded_at: string;
}

export interface DNCRecord {
  phone: string;
  tenant_id: string;
  reason: string;
  added_at: string;
}

export interface ChatMessage {
  sender: 'lead' | 'agent' | 'human';
  text: string;
  timestamp: string;
}

export interface Conversation {
  conversation_id: string;
  tenant_id: string;
  customer_identifier: string; // Phone/Email
  last_message_timestamp: any;
  sentiment_score: number; // -1.0 to 1.0
  lead_status: LeadStatus;
  summary: string;
  intervention_needed?: boolean;
  intervention_reason?: string;
  messages?: ChatMessage[];
  lead_name?: string;
  lead_intent?: string;
  pipeline_stage?: PipelineStage;
  tags?: string[];
  notes?: string;
  timeline?: TimelineEvent[];
}

export interface InteractionLog {
  interaction_id: string;
  tenant_id: string;
  user_input: string;
  agent_output: string;
  tools_used: string[];
  confidence_score: number;
  is_corrected: boolean;
  timestamp: Date;
}

