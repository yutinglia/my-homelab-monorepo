# Stage 1: Build
FROM node:26-alpine AS builder
RUN npm install --global pnpm@11.29.1

WORKDIR /build
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc ./
COPY shared/package.json shared/
COPY entry/package.json entry/
RUN pnpm install --frozen-lockfile

COPY shared/ shared/
COPY entry/ entry/
COPY project.inlang/ project.inlang/
COPY messages/ messages/
RUN pnpm --filter @homelab/entry build

# Stage 2: Serve (non-root)
FROM nginxinc/nginx-unprivileged:alpine
USER root
RUN rm -f /usr/share/nginx/html/index.html /usr/share/nginx/html/50x.html
COPY --from=builder /build/entry/build /usr/share/nginx/html
COPY shared/nginx/default.conf.template /etc/nginx/conf.d/default.conf
EXPOSE 8080

USER nginx
