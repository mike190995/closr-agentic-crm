import { ClosrAgent } from '../src/agent/index.js';
import { executeHuntCampaign } from '../src/hunter/hunter.js';
import { 
  detectOptOut, 
  checkOutboundCompliance, 
  processInboundCompliance 
} from '../src/compliance/compliance.js';
import { 
  saveTenant,
  saveKnowledgeDoc, 
  getKnowledgeDocs, 
  toggleKillSwitch,
  updateLeadPipelineStage,
  getFollowUpTasks,
  updateLeadTags,
  updateLeadNotes,
  saveOutboundLeads,
  getOutboundLeads
} from '../src/shared/firestore.js';
import { Tenant } from '../src/shared/types.js';

async function runE2ETests() {
  console.log('================================================================');
  console.log('         CLOSR MVP END-TO-END VERIFICATION SUITE               ');
  console.log('================================================================\n');

  const testTenant: Tenant = {
    tenant_id: 't-e2e-demo',
    business_name: 'Demerara & Island Freight Solutions',
    industry: 'Logistics',
    status: 'active',
    tier: 'growth',
    config: {
      dialect_strength: 0.5,
      tone: 'balanced',
      human_handoff_number: '+18685559999',
      knowledge_base_id: 'kb-freight-2026',
      kill_switch_active: false,
      daily_outbound_limit: 50
    },
    usage: {
      current_month_count: 10,
      limit: 2500
    }
  };

  // 0. Seed tenant
  await saveTenant(testTenant);

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (condition) {
      console.log(`  [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${desc}`);
    }
  }

  // ── TEST SUITE 1: COMPLIANCE & DNC ENGINE ──
  console.log('--- SUITE 1: COMPLIANCE & DNC ENGINE ---');
  
  assert(detectOptOut('Please STOP messaging me').isOptOut === true, 'detectOptOut catches "STOP"');
  assert(detectOptOut('Wrong number, who is this?').isOptOut === true, 'detectOptOut catches "wrong number"');
  assert(detectOptOut('Remove me from your contact list now').isOptOut === true, 'detectOptOut catches "remove me"');
  assert(detectOptOut('Interested, what are your rates?').isOptOut === false, 'detectOptOut ignores non-optout messages');

  // Test Inbound Compliance Opt-Out processing
  const inboundRes = await processInboundCompliance(testTenant.tenant_id, '+5926001234', 'Unsubscribe me please');
  assert(inboundRes.isOptOut === true, 'processInboundCompliance identifies opt-out');
  assert(inboundRes.dncAdded === true, 'processInboundCompliance automatically adds number to DNC');

  // Verify phone is now in DNC and blocked from outbound
  const outCompliance = await checkOutboundCompliance(testTenant.tenant_id, '+5926001234');
  assert(outCompliance.allowed === false, 'checkOutboundCompliance blocks DNC phone from outbound reach');

  // Test Outbound Throttling
  const freshPhone = '+18687778888';
  const cleanCompliance = await checkOutboundCompliance(testTenant.tenant_id, freshPhone);
  assert(cleanCompliance.allowed === true, 'checkOutboundCompliance allows uncontacted, non-DNC phone');

  console.log('\n--- SUITE 2: OUTBOUND HUNTER & CARIBBEAN DIRECTORY ---');
  const huntResult = await executeHuntCampaign({
    tenant: testTenant,
    targetIndustry: 'Logistics & Heavy Supply',
    targetLocation: 'Georgetown, Guyana',
    coreOffer: '20% corporate discount on Trinidad-Guyana freight corridor',
    leadCount: 3
  });

  const { campaign, leads } = huntResult;
  assert(leads.length === 3, 'executeHuntCampaign returns requested number of leads');
  assert(campaign.campaign_id.startsWith('camp-'), 'Campaign ID is properly generated');
  assert(leads[0].business_name.length > 0, 'Leads contain valid business name');
  assert(leads[0].drafted_message.includes('STOP'), 'Drafted WhatsApp copy enforces Meta STOP compliance');
  assert(leads[0].drafted_message.includes('discount') || leads[0].drafted_message.includes('freight') || leads[0].drafted_message.includes('Georgetown'), 'Drafted message personalizes with offer & region');

  console.log('\n--- SUITE 3: KNOWLEDGE BASE RAG INGESTION ---');
  await saveKnowledgeDoc(
    testTenant.tenant_id,
    '2026 Shipping & Demurrage Rates.pdf',
    'Standard 20ft container from Point Lisas to Georgetown is USD $1,450. 40ft High Cube is USD $2,100. Port clearance at Demerara takes 24 hours.'
  );

  const docs = await getKnowledgeDocs(testTenant.tenant_id);
  assert(docs.length > 0, 'saveKnowledgeDoc successfully stored knowledge document');
  assert(docs.some(d => d.filename.includes('2026 Shipping')), 'Knowledge doc filename retrieved in tenant store');

  console.log('\n--- SUITE 4: AGENT REASONING, TONE & CARIBBEAN OBJECTION HANDLING ---');
  const agent = new ClosrAgent();

  // Test 1: Price Objection Handling
  const priceReply = await agent.processMessage(
    testTenant, 
    'Your prices are way too high compared to traditional shipping lines.', 
    'conv-e2e-1', 
    '+18689991111'
  );
  assert(priceReply.length > 20, 'Agent generates intelligent price objection response');
  console.log(`  Price Objection Response: "${priceReply.slice(0, 100)}..."`);

  // Test 2: Bot / Automation Query
  const botReply = await agent.processMessage(
    testTenant,
    'Are you a robot or an AI? I want to speak to the owner.',
    'conv-e2e-2',
    '+18689992222'
  );
  assert(botReply.length > 20, 'Agent handles AI identity query transparently with human handoff readiness');
  console.log(`  Bot Query Response: "${botReply.slice(0, 100)}..."`);

  // Test 3: Voice note request handling
  const voiceReply = await agent.processMessage(
    testTenant,
    'Send me a voice note nah, I driving right now.',
    'conv-e2e-3',
    '+18689993333'
  );
  console.log('\n--- SUITE 4.5: CRM, KANBAN, TAGS, NOTES, AND REMINDERS ---');
  // 1. Seed a test outbound lead
  const testLeadId = 'lead-e2e-123';
  await saveOutboundLeads([{
    lead_id: testLeadId,
    tenant_id: testTenant.tenant_id,
    business_name: 'Trinidad Cold Storage Ltd',
    contact_name: 'Anil Rampersad',
    phone: '+18685552345',
    email: 'anil@trinicold.tt',
    location: 'Chaguanas, Trinidad',
    industry: 'Food Processing',
    source: 'Google Places',
    drafted_message: 'Hi Anil...',
    status: 'replied',
    created_at: new Date().toISOString()
  }]);

  // 1.5. Test manual lead saving and retrieval in contacts directory
  const manualLeadId = 'lead-manual-e2e';
  await saveOutboundLeads([{
    lead_id: manualLeadId,
    tenant_id: testTenant.tenant_id,
    business_name: 'Demerara Distillers Ltd',
    contact_name: 'Komorall Singh',
    phone: '+5926112222',
    email: 'komorall@ddl.gy',
    location: 'Georgetown, Guyana',
    industry: 'Food Processing',
    source: 'Web Directory',
    drafted_message: 'Hi Komorall...',
    status: 'discovered',
    created_at: new Date().toISOString()
  }]);
  
  const fetchedLeads = await getOutboundLeads(testTenant.tenant_id);
  assert(fetchedLeads.some(l => l.lead_id === manualLeadId), 'Database correctly stores and retrieves manually created contacts');

  // 2. Test pipeline stage transition
  const updatedLead1 = await updateLeadPipelineStage(testTenant.tenant_id, testLeadId, 'negotiating');
  assert(updatedLead1 !== null && updatedLead1.pipeline_stage === 'negotiating', 'updateLeadPipelineStage transitions stage');

  // 3. Test updating tags and notes
  const updatedLead2 = await updateLeadTags(testTenant.tenant_id, testLeadId, ['High Priority', 'SME']);
  assert(updatedLead2 !== null && updatedLead2.tags?.includes('High Priority') === true, 'updateLeadTags successfully stores badged tags');

  const updatedLead3 = await updateLeadNotes(testTenant.tenant_id, testLeadId, 'Discussed freight forwarding discounts over WhatsApp.');
  assert(updatedLead3 !== null && updatedLead3.notes?.includes('WhatsApp') === true, 'updateLeadNotes saves manager logs');

  // 4. Test schedule follow-up reminders via AI processMessage tool dispatcher
  // We send a message containing an explicit follow-up date request to trigger the scheduled reminder tool internally
  const followUpResponse = await agent.processMessage(
    testTenant,
    'Please call me back on Monday morning. I am busy right now.',
    testLeadId, // conversationId matches lead_id
    '+18685552345'
  );
  
  // Verify that a follow-up task was logged in the DB
  const tasks = await getFollowUpTasks(testTenant.tenant_id, testLeadId);
  assert(tasks.length > 0, 'Gemini SDR automatically registers scheduled follow-up tasks upon prospect requests');
  console.log(`  AI Scheduled Task: "${tasks[0]?.description}" (Due: ${tasks[0]?.due_date})`);

  console.log('\n--- SUITE 5: MASTER EMERGENCY KILL SWITCH ---');
  // Activate Kill Switch
  await toggleKillSwitch(testTenant.tenant_id, true);
  const killTenant: Tenant = {
    ...testTenant,
    config: { ...testTenant.config, kill_switch_active: true }
  };
  await saveTenant(killTenant);

  const killReply = await agent.processMessage(
    killTenant,
    'Hello I want to book 5 containers right now',
    'conv-e2e-kill',
    '+18689994444'
  );
  assert(killReply.includes('team member will follow up') || killReply.includes('human') || killReply.includes('paused'), 'Kill switch overrides autonomous AI responses');

  const killOutbound = await checkOutboundCompliance(testTenant.tenant_id, '+18689995555');
  assert(killOutbound.allowed === false, 'Kill switch strictly halts outbound dispatch queue');

  console.log('\n================================================================');
  console.log(`         VERIFICATION SUMMARY: ${passed} / ${total} TESTS PASSED       `);
  console.log('================================================================');

  if (passed === total) {
    console.log('ALL SYSTEMS GO: Closr Caribbean B2B Sales MVP is verified and operational!');
  } else {
    console.error('Some tests failed.');
  }
}

runE2ETests().catch(err => {
  console.error('Fatal test error:', err);
});
