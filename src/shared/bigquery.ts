import { BigQuery } from '@google-cloud/bigquery';
import { v4 as uuidv4 } from 'uuid';

const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || 'closr-crm';
const DATASET = 'closr_analytics';
const TABLE = 'raw_interactions';

const bq = new BigQuery({ projectId: PROJECT_ID });

export interface InteractionLogPayload {
  tenant_id: string;
  user_input: string;
  agent_output: string;
  tools_used: string[];
  confidence_score: number;
  is_corrected: boolean;
}

/**
 * Ensure the BigQuery dataset and table exist (idempotent)
 */
export async function ensureSchema(): Promise<void> {
  const dataset = bq.dataset(DATASET);
  const [dsExists] = await dataset.exists();
  if (!dsExists) {
    await dataset.create({ location: 'US' });
    console.log(`[BigQuery] Dataset '${DATASET}' created.`);
  }

  const table = dataset.table(TABLE);
  const [tblExists] = await table.exists();
  if (!tblExists) {
    await table.create({
      schema: [
        { name: 'interaction_id', type: 'STRING', mode: 'REQUIRED' },
        { name: 'tenant_id',      type: 'STRING', mode: 'REQUIRED' },
        { name: 'user_input',     type: 'STRING', mode: 'NULLABLE' },
        { name: 'agent_output',   type: 'STRING', mode: 'NULLABLE' },
        { name: 'tools_used',     type: 'STRING', mode: 'REPEATED' },
        { name: 'confidence_score', type: 'FLOAT', mode: 'NULLABLE' },
        { name: 'is_corrected',   type: 'BOOLEAN', mode: 'NULLABLE' },
        { name: 'timestamp',      type: 'TIMESTAMP', mode: 'REQUIRED' },
      ],
    });
    console.log(`[BigQuery] Table '${TABLE}' created.`);
  }
}

/**
 * Stream a single interaction log into BigQuery
 */
export async function logInteraction(payload: InteractionLogPayload): Promise<void> {
  const row = {
    interaction_id: uuidv4(),
    tenant_id: payload.tenant_id,
    user_input: payload.user_input,
    agent_output: payload.agent_output,
    tools_used: payload.tools_used,
    confidence_score: payload.confidence_score,
    is_corrected: payload.is_corrected,
    timestamp: new Date().toISOString(),
  };

  try {
    await bq.dataset(DATASET).table(TABLE).insert([row]);
    console.log(`[BigQuery] Interaction logged: ${row.interaction_id}`);
  } catch (err: any) {
    // Non-fatal: don't let logging failures block responses
    console.error('[BigQuery] Failed to log interaction:', err.message);
  }
}
