import { ClosrAgent } from '../src/agent/index.js';
import { Tenant } from '../src/shared/types.js';

const PROJECT_ID = 'closr-crm';
const agent = new ClosrAgent(PROJECT_ID);

const mockTenant: Tenant = {
  tenant_id: 'tenant_001',
  business_name: 'Trini Homes Real Estate',
  industry: 'Real Estate',
  tier: 'pro',
  config: {
    dialect_strength: 0.8,
    human_handoff_number: '18681234567',
    knowledge_base_id: 'trini-homes-kb-v1'
  },
  usage: {
    current_month_count: 0,
    limit: 500
  }
};

const testCases = [
  {
    name: 'Formal Inquiry',
    input: 'Good morning, I am interested in viewing the commercial property on Wrightson Road. Could you provide some details?'
  },
  {
    name: 'Relational/Trini Inquiry',
    input: 'Yo, I see d house for sale in Arima. Wukkin with a budget of 1.5M, scenes?'
  },
  {
    name: 'Mixed/Casual',
    input: 'Just checking d vibes on that property in Maraval. Yuh have time for a lime and a viewing Tuesday?'
  },
  {
    name: 'Tool Trigger (Knowledge Base)',
    input: 'What are your office hours?'
  },
  {
    name: 'Tool Trigger (Lead Capture)',
    input: 'My name is Michael and I really want to buy that house in Diego Martin.'
  }
];

async function runTests() {
  console.log('--- Starting Closr Agent Logic Test ---\n');

  for (const test of testCases) {
    console.log(`TEST: ${test.name}`);
    console.log(`INPUT: "${test.input}"`);
    
    try {
      const response = await agent.processMessage(mockTenant, test.input, 'test-convo-123');
      console.log(`RESPONSE: "${response}"`);
    } catch (err: any) {
      console.log(`ERROR: ${err.message}`);
    }
    
    console.log('\n---------------------------------------\n');
  }
}

runTests().catch(console.error);
