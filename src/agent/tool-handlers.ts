import { captureLead, getKnowledgeDocs, upsertConversation, saveFollowUpTask } from '../shared/firestore.js';
import { getAvailableSlots } from '../shared/calendar.js';

export interface ToolCallArgs {
  [key: string]: any;
}

/**
 * Sentiment string → numeric score
 */
function sentimentToScore(sentiment: string): number {
  switch (sentiment?.toLowerCase()) {
    case 'positive': return 0.8;
    case 'negative': return -0.6;
    default:         return 0.0;
  }
}

/**
 * Dispatch a tool call to its real implementation.
 * All handlers return a plain object that gets sent back to the model.
 */
export async function dispatchTool(
  name: string,
  args: ToolCallArgs,
  context: {
    tenantId: string;
    conversationId: string;
    customerIdentifier: string;
  }
): Promise<object> {
  console.log(`[ToolDispatch] ${name}`, args, `Tenant: ${context.tenantId}`);

  switch (name) {
    // ── Lead Capture ──────────────────────────────────────────────────────
    case 'capture_lead': {
      const { name: leadName, intent, sentiment } = args;
      await captureLead(
        context.tenantId,
        context.conversationId,
        context.customerIdentifier,
        leadName || 'Prospect',
        intent || 'General Inquiry',
        sentimentToScore(sentiment)
      );
      return {
        status: 'success',
        message: `Lead details recorded for ${leadName || 'prospect'}. Ready to follow up or book time.`,
      };
    }

    // ── Knowledge Base Query (RAG over uploaded docs) ───────────────────────
    case 'query_knowledge_base': {
      const { question } = args;
      console.log(`[KB] Searching knowledge base for "${question}"`);

      const docs = await getKnowledgeDocs(context.tenantId);
      if (!docs || docs.length === 0) {
        return {
          result: 'Standard business hours: Mon-Fri 8:00 AM - 5:00 PM. Direct WhatsApp support available during business hours. For custom pricing or specific quotes, a team consultation is recommended.',
        };
      }

      // Simple keyword matching over tenant's uploaded knowledge base
      const queryWords = (question || '').toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);
      const matchedSections: string[] = [];

      for (const doc of docs) {
        const lines = doc.content_text.split('\n');
        for (const line of lines) {
          if (queryWords.some((w: string) => line.toLowerCase().includes(w))) {
            matchedSections.push(line.trim());
          }
        }
      }

      if (matchedSections.length > 0) {
        return {
          result: `From ${docs[0].filename}:\n` + matchedSections.slice(0, 5).join('\n'),
        };
      }

      // If no exact keyword match, return the first 300 chars of knowledge context
      return {
        result: `Knowledge Reference (${docs[0].filename}):\n` + docs[0].content_text.substring(0, 400),
      };
    }

    // ── Calendar Availability ─────────────────────────────────────────────
    case 'get_available_slots': {
      const { date } = args;
      const targetDate = date || new Date().toISOString().split('T')[0];
      const slots = await getAvailableSlots(targetDate);
      return { slots };
    }

    // ── Human Intervention Protocol ────────────────────────────────────────
    case 'request_human_intervention': {
      const { reason, urgency = 'medium' } = args;
      console.warn(`[Intervention] Human takeover requested for ${context.conversationId}. Reason: ${reason} (Urgency: ${urgency})`);

      await upsertConversation({
        conversation_id: context.conversationId,
        tenant_id: context.tenantId,
        customer_identifier: context.customerIdentifier,
        intervention_needed: true,
        intervention_reason: reason,
        lead_status: 'qualified',
      });

      return {
        status: 'escalated',
        message: 'Notification sent to business owner. Human takeover enabled.',
      };
    }

    // ── Task / Follow-Up Reminders ─────────────────────────────────────────
    case 'schedule_follow_up_task': {
      const { description, due_date } = args;
      const taskId = `tsk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      
      const task = await saveFollowUpTask({
        task_id: taskId,
        tenant_id: context.tenantId,
        lead_id: context.conversationId, // conversationId is equivalent to leadId
        description: description || 'Follow-up regarding B2B inquiry',
        due_date: due_date || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'pending',
        created_at: new Date().toISOString()
      });

      return {
        status: 'success',
        message: `Scheduled follow-up reminder: "${task.description}" on ${task.due_date}`,
        task
      };
    }

    default:
      console.warn(`[ToolDispatch] Unknown tool: ${name}`);
      return { error: `Unknown tool: ${name}` };
  }
}

