# Production image for Fitness Gym Companion.
# Built fresh by `docker compose up` (pull_policy: build), so every start uses the current code.
FROM node:22-bookworm-slim

# Prisma's query engine needs OpenSSL.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first so this layer is cached until package*.json changes.
# devDependencies are kept: tsx is needed to run the seed scripts at startup.
COPY package.json package-lock.json ./
# --legacy-peer-deps: next-auth v5 beta declares a peer range that predates Next 16.
RUN npm ci --no-audit --no-fund --legacy-peer-deps

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN npx prisma generate && npm run build

ENV NODE_ENV=production \
    PORT=4200 \
    HOSTNAME=0.0.0.0
EXPOSE 4200

RUN sed -i 's/\r$//' docker/entrypoint.sh && chmod +x docker/entrypoint.sh
ENTRYPOINT ["docker/entrypoint.sh"]
