FROM node:20-alpine AS build

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/frontend/package.json apps/frontend/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile=false

COPY apps/frontend apps/frontend
COPY packages/shared packages/shared
RUN pnpm --filter frontend build

FROM nginx:alpine AS serve

COPY --from=build /app/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
