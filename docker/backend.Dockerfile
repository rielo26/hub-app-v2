FROM node:20-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile=false

COPY apps/backend apps/backend
COPY packages/shared packages/shared
RUN pnpm --filter @hub/shared build
RUN pnpm --filter backend build

FROM node:20-alpine AS run

WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app /app
EXPOSE 3001
CMD ["node", "apps/backend/dist/server.js"]
