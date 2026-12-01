# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci

# Copy backend source
COPY src/ ./src/
RUN npm run build:backend

# Copy and build dashboard
COPY dashboard/ ./dashboard/
RUN npm run build:dashboard

# ── Stage 2: Production ───────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dashboard/dist ./dashboard/dist

EXPOSE 8080

CMD ["node", "dist/router/index.js"]
