import { ensureSchema } from '../src/shared/bigquery.js';

async function init() {
  console.log('Initializing BigQuery schema...');
  await ensureSchema();
  console.log('BigQuery schema initialized successfully!');
}

init().catch(console.error);
