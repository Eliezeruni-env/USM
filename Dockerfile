# ==============================================================================
# Dockerfile Multi-Stage para CuadreEnv USM (Core Backend & Frontend Monolítico)
# ==============================================================================

# Stage 1: Build Frontend React SPA
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend-react
COPY frontend-react/package*.json ./
RUN npm ci
COPY frontend-react/ ./
RUN npm run build

# Stage 2: Build Express + TypeScript API
FROM node:20-alpine AS backend-builder
WORKDIR /app/express-api
COPY express-api/package*.json ./
RUN npm ci
COPY express-api/ ./
RUN npm run build

# Stage 3: Production Minimal Runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Instalar dependencias necesarias para mssql y odbc en linux
RUN apk add --no-cache curl unixodbc

# Copiar package.json de backend e instalar solo dependencias de producción
COPY express-api/package*.json ./
RUN npm ci --omit=dev

# Copiar backend compilado
COPY --from=backend-builder /app/express-api/dist ./dist

# Copiar frontend SPA compilado a la carpeta public servida por Express
COPY --from=frontend-builder /app/frontend-react/dist ./public
COPY --from=frontend-builder /app/frontend-react/dist ../frontend-react/dist

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["node", "dist/server.js"]
