import { VertexAI, GenerativeModel, ChatSession } from '@google-cloud/vertexai';
import { SYSTEM_INSTRUCTION, CARIBBEAN_VERNACULAR_GROUNDING } from './prompts.js';
import { TOOLS } from './tools.js';
import { dispatchTool } from './tool-handlers.js';
import { logInteraction } from '../shared/bigquery.js';
import { incrementUsage, appendMessageToConversation } from '../shared/firestore.js';
import { processInboundCompliance } from '../compliance/compliance.js';
import { Tenant } from '../shared/types.js';

const MAX_TOOL_ROUNDS = 5; // Guard against infinite loops

export class ClosrAgent {
  private vertexAI: VertexAI | null = null;
  private model: GenerativeModel | null = null;

  // In-memory session store; swap for Redis/Firestore in production
  private sessions: Map<string, ChatSession> = new Map();

  constructor(
    projectId: string = process.env.GOOGLE_CLOUD_PROJECT || 'closr-crm',
    location: string = 'us-east1'
  ) {
    try {
      this.vertexAI = new VertexAI({ project: projectId, location });
      const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp' || 'gemini-1.5-flash';
      this.model = this.vertexAI.getGenerativeModel({
        model: modelName,
        systemInstruction: {
          role: 'system',
          parts: [{
            text: SYSTEM_INSTRUCTION + '\n\nVernacular Reference:\n' + CARIBBEAN_VERNACULAR_GROUNDING
          }]
        },
        tools: TOOLS,
      });
    } catch (err: any) {
      console.warn('[ClosrAgent] Vertex AI initialization deferred or offline:', err.message);
    }
  }

  // ── Session Management ──────────────────────────────────────────────────

  private getSession(conversationId: string): ChatSession | null {
    if (!this.model) return null;
    if (!this.sessions.has(conversationId)) {
      this.sessions.set(conversationId, this.model.startChat());
    }
    return this.sessions.get(conversationId)!;
  }

  clearSession(conversationId: string): void {
    this.sessions.delete(conversationId);
  }

  // ── Simulated Intelligent Fallback (For Sandbox & Local Dev) ─────────────

  private async mockAgentResponse(
    tenant: Tenant,
    userInput: string,
    conversationId: string,
    customerIdentifier: string
  ): Promise<{ text: string; toolsUsed: string[] }> {
    const lower = userInput.toLowerCase();
    const tone = tenant.config.tone || 'balanced';

    // Check pricing objection
    if (lower.includes('expensive') || lower.includes('discount') || lower.includes('price') || lower.includes('cost') || lower.includes('how much')) {
      await dispatchTool('query_knowledge_base', { question: 'pricing and packages' }, {
        tenantId: tenant.tenant_id,
        conversationId,
        customerIdentifier,
      });
      return {
        text: tone === 'corporate'
          ? `Thank you for your inquiry. Our packages for ${tenant.business_name} are structured to provide maximum ROI. I would be pleased to schedule a brief consultation to review tailored pricing. What day suits you best?`
          : `Good day! We have several flexible packages at ${tenant.business_name} designed for every stage of growth. Would you be open to a quick 10-minute call this week so we can see what works best for your budget?`,
        toolsUsed: ['query_knowledge_base'],
      };
    }

    // Check bot inquiry objection
    if (lower.includes('bot') || lower.includes('ai') || lower.includes('real person') || lower.includes('human')) {
      if (lower.includes('real person') || lower.includes('manager')) {
        await dispatchTool('request_human_intervention', { reason: 'Prospect requested a live representative', urgency: 'high' }, {
          tenantId: tenant.tenant_id,
          conversationId,
          customerIdentifier,
        });
        return {
          text: `Certainly! I've notified our management team to take over this chat right away. Someone will message you back shortly.`,
          toolsUsed: ['request_human_intervention'],
        };
      }
      return {
        text: `Yes, I am ${tenant.business_name}'s AI assistant, here to get you the info you need quickly! Our manager is also on standby if you'd prefer to speak directly. Would you like me to check their calendar?`,
        toolsUsed: [],
      };
    }

    // Check follow-up scheduling phrases
    if (lower.includes('back next') || lower.includes('busy right now') || lower.includes('call me back') || lower.includes('next month') || lower.includes('next week') || lower.includes('later') || lower.includes('monday morning')) {
      const dueDate = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0]; // default 1 week
      await dispatchTool('schedule_follow_up_task', {
        description: `Follow up regarding: "${userInput}"`,
        due_date: dueDate
      }, {
        tenantId: tenant.tenant_id,
        conversationId,
        customerIdentifier,
      });
      return {
        text: `No problem at all! I have scheduled a follow-up task on my calendar for ${dueDate} so we don't forget. Have a wonderful rest of your day, and speak soon!`,
        toolsUsed: ['schedule_follow_up_task']
      };
    }

    // Check booking request
    if (lower.includes('meet') || lower.includes('call') || lower.includes('appointment') || lower.includes('time') || lower.includes('schedule') || lower.includes('thursday') || lower.includes('tomorrow')) {
      const toolRes: any = await dispatchTool('get_available_slots', { date: new Date().toISOString().split('T')[0] }, {
        tenantId: tenant.tenant_id,
        conversationId,
        customerIdentifier,
      });
      const slots = toolRes.slots?.join(', ') || '10:00 AM, 2:00 PM, 4:00 PM';
      return {
        text: tone === 'friendly'
          ? `Sounds good! We have openings on the calendar at: ${slots}. Which time works for you?`
          : `We would be happy to meet. Our available slots are: ${slots}. Please let me know which time works best.`,
        toolsUsed: ['get_available_slots'],
      };
    }

    // General lead capture
    await dispatchTool('capture_lead', { name: customerIdentifier, intent: userInput, sentiment: 'positive' }, {
      tenantId: tenant.tenant_id,
      conversationId,
      customerIdentifier,
    });

    return {
      text: tone === 'corporate'
        ? `Good day, thank you for contacting ${tenant.business_name}. I have noted your inquiry regarding "${userInput}". How can we assist your business further today?`
        : `Good day! Thanks for reaching out to ${tenant.business_name}. I've logged your request regarding "${userInput}". Would you like to check our available times for a quick consultation?`,
      toolsUsed: ['capture_lead'],
    };
  }

  // ── Core Message Processing ──────────────────────────────────────────────

  async processMessage(
    tenant: Tenant,
    userInput: string,
    conversationId: string,
    customerIdentifier: string = 'unknown'
  ): Promise<string> {
    console.log(`[ClosrAgent] Tenant: ${tenant.business_name} | Conv: ${conversationId} | Input: "${userInput}"`);

    // 1. Record inbound message
    await appendMessageToConversation(conversationId, tenant.tenant_id, {
      sender: 'lead',
      text: userInput,
      timestamp: new Date().toISOString(),
    }, customerIdentifier);

    // 2. Compliance Check: Opt-out / DNC detection
    const complianceResult = await processInboundCompliance(tenant.tenant_id, customerIdentifier, userInput);
    if (complianceResult.isOptOut) {
      const optOutReply = `You have been unsubscribed and added to our Do-Not-Contact list. You will not receive any further automated messages from ${tenant.business_name}.`;
      await appendMessageToConversation(conversationId, tenant.tenant_id, {
        sender: 'agent',
        text: optOutReply,
        timestamp: new Date().toISOString(),
      }, customerIdentifier);
      return optOutReply;
    }

    // 3. Emergency Kill Switch Check
    if (tenant.config.kill_switch_active) {
      console.warn(`[ClosrAgent] Kill switch is active for tenant ${tenant.tenant_id}. Suppressing autonomous reply.`);
      return "Automated responses are currently paused. A team representative will be in touch shortly.";
    }

    const toolsUsed: string[] = [];
    let finalText = '';

    const session = this.getSession(conversationId);

    if (!session) {
      // Fall back to intelligent sandbox simulation
      const mockResult = await this.mockAgentResponse(tenant, userInput, conversationId, customerIdentifier);
      finalText = mockResult.text;
      toolsUsed.push(...mockResult.toolsUsed);
    } else {
      // Build tenant-context prefix
      const tone = tenant.config.tone || 'balanced';
      const tenantContext = `[System Context: You are responding on behalf of "${tenant.business_name}", a ${tenant.industry} business. Tone Setting: ${tone}. Dialect Strength: ${tenant.config.dialect_strength}. Always ground business facts using your tools.]\n\nUser: ${userInput}`;

      try {
        let messageToSend: any = tenantContext;

        // Agentic tool loop — iterate until model returns a plain text response
        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const result = await session.sendMessage(messageToSend);
          const candidate = result.response.candidates?.[0];
          const parts = candidate?.content?.parts ?? [];

          // Check for a tool call in any part
          const toolCallPart = parts.find((p: any) => p.functionCall);

          if (!toolCallPart) {
            finalText = parts.find((p: any) => p.text)?.text ?? "I'll get back to you shortly.";
            break;
          }

          // Execute tool
          const fc = toolCallPart.functionCall as { name: string; args: Record<string, any> };
          const toolName = fc.name;
          const toolArgs = fc.args ?? {};
          toolsUsed.push(toolName);

          const toolResult = await dispatchTool(toolName, toolArgs, {
            tenantId: tenant.tenant_id,
            conversationId,
            customerIdentifier,
          });

          // Feed result back to model for next round
          messageToSend = [{
            functionResponse: {
              name: toolName,
              response: { content: JSON.stringify(toolResult) },
            }
          }];
        }

        if (!finalText) {
          finalText = "Everything looks good — I have processed that and will update you shortly.";
        }

      } catch (error: any) {
        console.error('[ClosrAgent] Error during Vertex AI inference, using fallback handler:', error.message);
        const fallback = await this.mockAgentResponse(tenant, userInput, conversationId, customerIdentifier);
        finalText = fallback.text;
        toolsUsed.push(...fallback.toolsUsed);
      }
    }

    // 4. Record agent output in conversation transcript
    await appendMessageToConversation(conversationId, tenant.tenant_id, {
      sender: 'agent',
      text: finalText,
      timestamp: new Date().toISOString(),
    }, customerIdentifier);

    // 5. Post-processing: log to BigQuery + increment usage
    Promise.all([
      logInteraction({
        tenant_id: tenant.tenant_id,
        user_input: userInput,
        agent_output: finalText,
        tools_used: toolsUsed,
        confidence_score: 1.0,
        is_corrected: false,
      }),
      incrementUsage(tenant.tenant_id),
    ]).catch(err => console.error('[ClosrAgent] Post-processing error:', err.message));

    return finalText;
  }
}

