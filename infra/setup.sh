#!/usr/bin/env bash
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
# Closr GCP Bootstrap Script
# Run once per project: bash infra/setup.sh
# Requires: gcloud CLI authenticated with Owner/Editor on closr-crm
# â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
set -euo pipefail

PROJECT_ID="${GCP_PROJECT_ID:-your-gcp-project}"
REGION="us-central1"
SERVICE_NAME="closr-router"
ARTIFACT_REPO="closr-images"
BQ_DATASET="closr_analytics"

echo "â–¶ Setting project: $PROJECT_ID"
gcloud config set project "$PROJECT_ID"

# â”€â”€ 1. Enable APIs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Enabling GCP APIs..."
gcloud services enable \
  aiplatform.googleapis.com \
  run.googleapis.com \
  firestore.googleapis.com \
  secretmanager.googleapis.com \
  pubsub.googleapis.com \
  cloudbuild.googleapis.com \
  bigquery.googleapis.com \
  calendar-json.googleapis.com \
  artifactregistry.googleapis.com

# â”€â”€ 2. Artifact Registry â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Creating Artifact Registry repo: $ARTIFACT_REPO"
gcloud artifacts repositories create "$ARTIFACT_REPO" \
  --repository-format=docker \
  --location="$REGION" \
  --description="Closr container images" \
  --quiet 2>/dev/null || echo "  (Already exists)"

# â”€â”€ 3. Firestore (Native Mode) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Creating Firestore database (Native mode)..."
gcloud firestore databases create \
  --location="us-east1" \
  --type=firestore-native \
  --quiet 2>/dev/null || echo "  (Already exists)"

# â”€â”€ 4. BigQuery Dataset â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Creating BigQuery dataset: $BQ_DATASET"
bq mk --dataset \
  --location=US \
  --description="Closr self-learning analytics" \
  "$PROJECT_ID:$BQ_DATASET" 2>/dev/null || echo "  (Already exists)"

# â”€â”€ 5. Cloud Pub/Sub Topic (usage counting) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Creating Pub/Sub topic: closr-interactions"
gcloud pubsub topics create closr-interactions --quiet 2>/dev/null || echo "  (Already exists)"

# â”€â”€ 6. Secret Manager â€” seed secrets (fill values after) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
echo "â–¶ Creating Secret Manager secrets..."
for SECRET in META_VERIFY_TOKEN META_ACCESS_TOKEN; do
  gcloud secrets create "$SECRET" --replication-policy="automatic" --quiet 2>/dev/null \
    || echo "  ($SECRET already exists)"
done
echo "  âš   Fill secret values with:"
echo "    echo -n 'VALUE' | gcloud secrets versions add META_VERIFY_TOKEN --data-file=-"
echo "    echo -n 'VALUE' | gcloud secrets versions add META_ACCESS_TOKEN  --data-file=-"

# â”€â”€ 7. Cloud Run Service Account â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
SA_NAME="closr-runner"
SA_EMAIL="$SA_NAME@$PROJECT_ID.iam.gserviceaccount.com"
echo "â–¶ Creating service account: $SA_EMAIL"
gcloud iam service-accounts create "$SA_NAME" \
  --display-name="Closr Cloud Run SA" \
  --quiet 2>/dev/null || echo "  (Already exists)"

# Grant required roles
for ROLE in \
  roles/datastore.user \
  roles/bigquery.dataEditor \
  roles/secretmanager.secretAccessor \
  roles/pubsub.publisher \
  roles/aiplatform.user; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$SA_EMAIL" \
    --role="$ROLE" --quiet
done

echo ""
echo "âœ… Bootstrap complete. Next steps:"
echo "   1. Fill in Secret Manager values (see above)"
echo "   2. Build & push image:  bash infra/deploy.sh"
echo "   3. Run test script:     npm test"

