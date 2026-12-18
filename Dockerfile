# keep the prisma cli and migrations available before pruning
FROM node:22-alpine AS dependencies

WORKDIR /app

# openssl for prisma
RUN apk add --no-cache openssl

# prisma files for postinstall
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

# cache npm packages between builds
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --loglevel=http

FROM dependencies AS builder

COPY tsconfig*.json nest-cli.json ./
COPY src ./src

RUN npm run build
RUN npm prune --omit=dev

# runtime image
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl

# keep package.json for esm
COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

# run migrations separately
CMD ["node", "dist/main.js"]
