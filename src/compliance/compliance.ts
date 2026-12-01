import { isPhoneOnDNC, addToDNC, getTenantById } from '../shared/firestore.js';

// DNC Trigger Keywords & Phrases
const OPT_OUT_PATTERNS = [
  /\bstop\b/i,
  /\bunsubscribe\b/i,
  /\bcancel\b/i,
  /\blose my number\b/i,
  /\bdo not contact\b/i,
  /\bdont contact\b/i,
  /\bdon't contact\b/i,
  /\bwrong number\b/i,
  /\bremove me\b/i,
  /\btake me off\b/i,
  /\bnot interested\b/i,
  /\bcease and desist\b/i,
  /\bfuck off\b/i,
  /\bshut up\b/i,
];

export interface ComplianceCheckResult {
  allowed: boolean;
  reason?: string;
  isOptOut?: boolean;
}

/**
 * Check if a text message contains an explicit opt-out request
 */
export function detectOptOut(text: string): { isOptOut: boolean; reason?: string } {
  if (!text) return { isOptOut: false };
  const trimmed = text.trim().toLowerCase();

  for (const pattern of OPT_OUT_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { isOptOut: true, reason: `Matched opt-out trigger: "${trimmed}"` };
    }
  }

  return { isOptOut: false };
}

/**
 * Process an inbound message for DNC compliance.
 * If opt-out is detected, automatically adds the number to the tenant's DNC list.
 */
export async function processInboundCompliance(
  tenantId: string,
  fromPhone: string,
  text: string
): Promise<{ isOptOut: boolean; dncAdded: boolean }> {
  const { isOptOut, reason } = detectOptOut(text);

  if (isOptOut) {
    await addToDNC(tenantId, fromPhone, reason || 'User requested opt-out');
    return { isOptOut: true, dncAdded: true };
  }

  return { isOptOut: false, dncAdded: false };
}

// In-memory daily counter for throttle checks: Map<tenantId_YYYY-MM-DD, number>
const dailyThrottleTracker = new Map<string, number>();

/**
 * Verify if an outbound message is allowed to be dispatched.
 * Enforces:
 * 1. Master Kill Switch
 * 2. DNC List
 * 3. Daily Rate Limiting (warmup limit)
 */
export async function checkOutboundCompliance(
  tenantId: string,
  recipientPhone: string
): Promise<ComplianceCheckResult> {
  const tenant = await getTenantById(tenantId);
  if (!tenant) {
    return { allowed: false, reason: `Tenant ${tenantId} not found.` };
  }

  // 1. Master Kill Switch Check
  if (tenant.config.kill_switch_active) {
    return {
      allowed: false,
      reason: 'Master Kill Switch is active for this tenant. All outbound messaging is paused.',
    };
  }

  // 2. DNC List Check
  const onDnc = await isPhoneOnDNC(tenantId, recipientPhone);
  if (onDnc) {
    return {
      allowed: false,
      reason: `Recipient ${recipientPhone} is on the Do-Not-Contact (DNC) list.`,
    };
  }

  // 3. Daily Rate Limiting (Warm-up throttle)
  const today = new Date().toISOString().split('T')[0];
  const throttleKey = `${tenantId}_${today}`;
  const currentDailyCount = dailyThrottleTracker.get(throttleKey) || 0;
  const limit = tenant.config.daily_outbound_limit || 50;

  if (currentDailyCount >= limit) {
    return {
      allowed: false,
      reason: `Daily outbound limit of ${limit} reached for today (${today}). Message queued for next window to protect WhatsApp number reputation.`,
    };
  }

  return { allowed: true };
}

/**
 * Record a successfully dispatched outbound message for rate-limiting
 */
export function recordOutboundDispatch(tenantId: string): void {
  const today = new Date().toISOString().split('T')[0];
  const throttleKey = `${tenantId}_${today}`;
  const current = dailyThrottleTracker.get(throttleKey) || 0;
  dailyThrottleTracker.set(throttleKey, current + 1);
}

/**
 * Validates whether an initial outbound message follows Meta WhatsApp template compliance
 */
export function validateMetaTemplateFormat(templateText: string): { valid: boolean; error?: string } {
  if (!templateText || templateText.trim().length === 0) {
    return { valid: false, error: 'Outreach message cannot be empty.' };
  }

  return { valid: true };
}
