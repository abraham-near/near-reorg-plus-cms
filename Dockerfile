# syntax=docker/dockerfile:1.7
# Railway builds this image (railway.json: builder DOCKERFILE) instead of Railpack, whose build driver download failed on Railway's side
# (November 2026). No secrets are baked in: the app reads its variables at runtime.
#
# Faster deploys (Dec 15, 2026; before: ~2 min a plain deploy, ~6.5 min one with a migration, a 2.5 GB image):
#   1. deps installs from package.json and the lockfile only, so a schema change or a migration no longer reinstalls everything (and no longer
#      re-uploads the 1 GB node_modules layer); the Prisma client is generated in the build stage, where the schema is.
#   2. the image carries only what the server runs: Next's standalone output (server.js, the traced node_modules), its static files and public/,
#      plus a small /migrate with the Prisma CLI for the pre-deploy migrations (railway.json). Not the dev tools, the sources or the build cache.
#   3. Railway keeps npm's download cache and Next's build cache between builds (cache mounts; Railway wants the id as s/<service id>-<target>).

# ─── base: Node, plus OpenSSL for Prisma
FROM node:24-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ─── 1 · deps: every dependency (the build needs the dev ones), from the package files alone. Install scripts are skipped (the root's postinstall,
# `prisma generate`, needs the schema, which is not here yet) and run for the two packages that need them.
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=s/d6d3501e-3a9a-4cff-bb0c-acbd227cd151-/root/.npm,target=/root/.npm \
    npm ci --ignore-scripts --no-audit --no-fund && npm rebuild @prisma/engines esbuild

# ─── build: the Prisma client, then Next (its build cache kept between builds)
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN --mount=type=cache,id=s/d6d3501e-3a9a-4cff-bb0c-acbd227cd151-/app/.next/cache,target=/app/.next/cache \
    npm run build

# ─── migrate: the Prisma CLI alone (and dotenv, which prisma.config.ts imports), at the lockfile's versions, for `npm --prefix /migrate run db:deploy`
FROM base AS migrate
WORKDIR /migrate
COPY package-lock.json /tmp/package-lock.json
RUN --mount=type=cache,id=s/d6d3501e-3a9a-4cff-bb0c-acbd227cd151-/root/.npm,target=/root/.npm \
    v() { node -p "require('/tmp/package-lock.json').packages['node_modules/$1'].version"; } && \
    npm init -y >/dev/null && npm pkg set scripts.db:deploy="prisma migrate deploy" && \
    npm install --no-audit --no-fund "prisma@$(v prisma)" "dotenv@$(v dotenv)" && rm /tmp/package-lock.json
COPY prisma.config.ts ./
COPY prisma ./prisma

# ─── 2 · run: the standalone server, its static files and public/, and /migrate
FROM base AS run
ENV NODE_ENV=production
# server.js listens on HOSTNAME: inside a container that is the container's id unless it is set
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=migrate /migrate /migrate
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# whichever commands Railway runs work: railway.json's (node server.js; npm --prefix /migrate run db:deploy) or the service's older ones
# (npm start; npm run db:deploy, still set in its settings and winning over railway.json in Dec 2026). This only edits the image's copy of
# package.json, not the repo's, so `npm run db:deploy` and `npm start` keep their usual meaning locally.
RUN npm pkg set scripts.db:deploy="npm --prefix /migrate run db:deploy" scripts.start="node server.js"
EXPOSE 3000
CMD ["node", "server.js"]
