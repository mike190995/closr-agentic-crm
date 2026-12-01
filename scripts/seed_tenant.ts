import { Firestore } from '@google-cloud/firestore';
import { Tenant } from '../src/shared/types.js';

const firestore = new Firestore({
  projectId: 'closr-crm',
  databaseId: '(default)'
});

const sampleTenant: Tenant = {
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

async function seed() {
  console.log('Seeding sample tenant...');
  const docRef = firestore.collection('tenants').doc(sampleTenant.tenant_id);
  await docRef.set(sampleTenant);
  console.log('Tenant seeded successfully!');
}

seed().catch(console.error);
