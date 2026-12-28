FROM node:22-bookworm-slim AS build
WORKDIR /app/3es-solar-costing
RUN apt-get update && apt-get install -y --no-install-recommends openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY 3es-solar-costing/package*.json ./
RUN npm ci
COPY 3es-solar-costing/ ./
COPY shared/ /app/shared/
ARG NEXT_PUBLIC_BASE_PATH=/workspace
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate && npm run build
FROM node:22-bookworm-slim AS runtime
WORKDIR /app/3es-solar-costing
RUN apt-get update && apt-get install -y --no-install-recommends openssl python3 python3-pip && pip3 install --no-cache-dir --break-system-packages reportlab==4.4.9 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3100 NEXT_PUBLIC_BASE_PATH=/workspace
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3100
CMD ["node","node_modules/next/dist/bin/next","start","--hostname","0.0.0.0","--port","3100"]
