FROM oven/bun:1.4.5-alpine AS dependencies
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM node:26.13.1-alpine AS development
WORKDIR /app
ENV NODE_ENV=development
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "dev", "--hostname", "0.0.0.0"]

FROM node:26.13.1-alpine AS builder
WORKDIR /app
ENV NODE_ENV=production
ENV APP_URL=http://localhost:3000
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
ENV AUTH_SECRET=build-only-secret-that-is-never-used-at-runtime
ENV CONTACT_HASH_SECRET=build-only-contact-secret-never-used-runtime
ENV S3_ENDPOINT=http://127.0.0.1:9000
ENV S3_BROWSER_ENDPOINT=http://127.0.0.1:9000
ENV S3_REGION=us-east-1
ENV S3_BUCKET=build-bucket
ENV S3_ACCESS_KEY_ID=build
ENV S3_SECRET_ACCESS_KEY=build-secret
ENV S3_PUBLIC_BASE_URL=http://127.0.0.1:9000/build-bucket/public
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN node node_modules/next/dist/bin/next build

FROM oven/bun:1.4.5-alpine AS operations
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=dependencies --chown=app:app /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --from=dependencies --chown=app:app /app/node_modules/postgres ./node_modules/postgres
COPY --from=dependencies --chown=app:app /app/node_modules/zod ./node_modules/zod
COPY --chown=app:app package.json tsconfig.json ./
COPY --chown=app:app src ./src
COPY --chown=app:app scripts/sync-ephemeris.ts ./scripts/sync-ephemeris.ts
USER app

FROM node:26.13.1-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S app && adduser -S app -G app
# npm/npx are build-time tooling only; the production image runs the standalone
# server. Remove them so npm's bundled dependency tree is not shipped.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
COPY --from=builder --chown=app:app /app/public ./public
COPY --from=builder --chown=app:app /app/src/db/migrations ./src/db/migrations
USER app
EXPOSE 3000
CMD ["node", "server.js"]
