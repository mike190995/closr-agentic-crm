# Closr — Event-Driven Agentic CRM & Conversational Deal Intelligence

[![Google Cloud Run](https://img.shields.io/badge/Compute-Cloud_Run-4285F4?style=flat-square&logo=google-cloud)](https://cloud.google.com/run)
[![Google Vertex AI](https://img.shields.io/badge/AI-Vertex_AI_/_Gemini-4285F4?style=flat-square&logo=google-cloud)](https://cloud.google.com/vertex-ai)
[![Google BigQuery](https://img.shields.io/badge/Analytics-BigQuery_Warehouse-669DF6?style=flat-square&logo=google-cloud)](https://cloud.google.com/bigquery)
[![Firestore](https://img.shields.io/badge/State-Cloud_Firestore-FFCA28?style=flat-square&logo=firebase)](https://cloud.google.com/firestore)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript_5-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)

**Closr** is an AI-native, multi-tenant customer relationship management platform engineered to automate high-friction sales communication across messaging channels (WhatsApp, Instagram DM, Facebook Messenger) via **Google Vertex AI**, **Gemini LLMs**, and **BigQuery**.

---

### The Sales Friction Problem

In high-context, relational business environments (such as the Caribbean, Latin America, and fast-moving B2B retail):
1. **Sales Reps Don't Log Data:** Manual CRM logging (HubSpot, Salesforce) experiences an 80%+ drop in data compliance. Reps negotiate deals inside WhatsApp and forget to record stage updates or sentiment.
2. **Context Blindness:** Off-the-shelf Western AI bots fail because they do not recognize local dialect nuances, cultural pacing, or colloquial buying signals.
3. **Siloed Deal Analytics:** Crucial conversational intelligence remains trapped inside private employee phones rather than feeding central executive reporting.

---

### Architectural Solution & Data Flow

```mermaid
flowchart TD
    subgraph Messaging ["Channel Ingress (Meta Graph API)"]
        WhatsApp["WhatsApp Message"] -->|"Webhook Event (POST)"| Router["Cloud Run Ingress Router"]
        Instagram["Instagram DM"] -->|"Webhook Event (POST)"| Router
    end

    subgraph AgenticCore ["Agentic Processing Engine"]
        Router -->|"Validate Signature (SHA256)"| AgentWorker["Agent Orchestration Worker"]
        AgentWorker -->|"Fetch State & Deal History"| Firestore["Cloud Firestore"]
        AgentWorker -->|"Inference & Dialect Tool-Calling"| VertexAI["Google Vertex AI (Gemini 1.5)"]
        VertexAI -->|"Intent: Update Stage / Booking / Quote"| Tools["CRM Action Tools"]
    end

    subgraph Analytics ["Analytics & Warehousing"]
        Tools -->|"Real-Time Deal Signals"| BigQuery["BigQuery Analytics Warehouse"]
        BigQuery --> Dashboard["React / Vite Executive Analytics Dashboard"]
    end
```

---

### Key Technical Characteristics

- **High-Throughput Webhook Ingress:** Built on Express and deployed to Google Cloud Run, verifying Meta HMAC-SHA256 signatures with sub-10ms response times to satisfy platform timeout windows.
- **Dialect-Aware Autonomous Agent:** Uses system prompts and structured tool-calling in Google Vertex AI to parse informal conversational negotiation into structured CRM fields (`deal_stage`, `estimated_value`, `customer_sentiment`, `action_required`).
- **Real-Time Streaming to BigQuery:** Bypasses batch ETL by streaming deal event payloads directly into BigQuery (`@google-cloud/bigquery`), unlocking real-time pipeline visualization in the companion dashboard.
- **Multi-Tenant Data Isolation:** Enforces strict tenant separation across Firestore security rules and BigQuery partitioning.

---

### Project Structure

```
├── src/
│   ├── agent/            # Vertex AI prompt engineering, tool calling & persona logic
│   ├── router/           # Express Cloud Run webhook gateway & Meta verification
│   └── shared/           # Database connectors (Firestore, BigQuery) & Zod schemas
├── dashboard/            # React 18 / Tailwind analytics visualization dashboard
├── infra/                # GCP Cloud Build, Cloud Run & BigQuery setup scripts
└── scripts/              # Local agent integration test harnesses & tenant seeding
```

---

### Quick Start

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment:**
   ```bash
   cp .env.example .env
   # Populate GCP project and Meta webhook credentials
   ```

3. **Run Locally:**
   ```bash
   npm run dev
   ```

4. **Deploy to Google Cloud Run:**
   ```bash
   bash infra/deploy.sh
   ```

---

<div align="center">
  <sub>Architected for autonomous sales intelligence, zero logging friction, and enterprise data warehousing.</sub>
</div>
