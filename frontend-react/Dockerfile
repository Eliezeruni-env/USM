# ==============================================================================
# Dockerfile Standalone para Frontend React SPA (CuadreEnv USM)
# ==============================================================================

# Stage 1: Build con Node.js
FROM node:20-alpine AS builder
WORKDIR /app

# Argumento para inyectar la URL del backend en tiempo de compilación (Vite embebe variables en el bundle)
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

COPY package*.json ./
RUN npm ci

COPY . ./
RUN npm run build

# Stage 2: Runtime ultra ligero con Nginx
FROM nginx:alpine AS runner

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
