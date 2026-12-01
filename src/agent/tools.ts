import { Tool } from '@google-cloud/vertexai';

export const TOOLS: Tool[] = [
  {
    functionDeclarations: [
      {
        name: 'capture_lead',
        description: 'Capture lead information when a potential customer expresses interest.',
        parameters: {
          type: 'object' as any,
          properties: {
            name:      { type: 'string' as any, description: 'Full name of the lead' },
            intent:    { type: 'string' as any, description: 'What the lead is looking for (e.g., buying a house, insurance quote)' },
            sentiment: { type: 'string' as any, description: 'Sentiment of the lead: positive, neutral, or negative' }
          },
          required: ['name', 'intent', 'sentiment']
        }
      },
      {
        name: 'query_knowledge_base',
        description: 'Search the company knowledge base for specific information about products, services, pricing, or FAQs.',
        parameters: {
          type: 'object' as any,
          properties: {
            question: { type: 'string' as any, description: 'The question or topic to search for in the knowledge base' }
          },
          required: ['question']
        }
      },
      {
        name: 'get_available_slots',
        description: 'Retrieve available time slots for booking a meeting or appointment.',
        parameters: {
          type: 'object' as any,
          properties: {
            date: { type: 'string' as any, description: 'Date to check availability for (YYYY-MM-DD format)' }
          },
          required: ['date']
        }
      },
      {
        name: 'request_human_intervention',
        description: 'Trigger an alert for the human business owner/manager to take over the conversation when a question is outside the knowledge base or the customer insists on speaking with a human.',
        parameters: {
          type: 'object' as any,
          properties: {
            reason:   { type: 'string' as any, description: 'Why human intervention is needed' },
            urgency:  { type: 'string' as any, description: 'Urgency level: low, medium, high' }
          },
          required: ['reason']
        }
      },
      {
        name: 'schedule_follow_up_task',
        description: 'Schedule a follow-up reminder or task when a lead specifies a future date/time to follow up (e.g. "hit me up next month" or "call me next Monday").',
        parameters: {
          type: 'object' as any,
          properties: {
            description: { type: 'string' as any, description: 'Summary of what the follow-up is about (e.g. follow up regarding pricing)' },
            due_date: { type: 'string' as any, description: 'Due date in YYYY-MM-DD format. Calculate relative to current date, or provide estimated date.' }
          },
          required: ['description', 'due_date']
        }
      }
    ]
  }
];

