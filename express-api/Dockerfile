# ==============================================================================
# Dockerfile Standalone para Express + TypeScript API (CuadreEnv USM Backend)
# ==============================================================================

# Stage 1: Compilación TypeScript
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . ./
RUN npm run build

# Stage 2: Runtime de producción mínimo
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Dependencias para mssql / odbc en Linux Alpine y healthcheck con curl
RUN apk add --no-cache curl unixodbc

COPY package*.json ./
RUN npm ci --omit=dev

# Copiar artefactos compilados
COPY --from=builder /app/dist ./dist

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["node", "dist/server.js"]
