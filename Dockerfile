FROM node:22.24.0-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Next.js writes these three into the browser code, so they are fixed when the image is built.
ARG NEXT_PUBLIC_API_MODE=demo
ARG NEXT_PUBLIC_SITE_URL
# Origin of the file storage. Only the `http` mode uses it: without it, documents cannot be uploaded.
ARG NEXT_PUBLIC_STORAGE_ORIGIN
RUN test -n "$NEXT_PUBLIC_SITE_URL" || { echo "Missing build argument NEXT_PUBLIC_SITE_URL" >&2; exit 1; }
RUN BUILD_STANDALONE=1 pnpm build

FROM node:22.24.0-alpine
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
# API_BASE_URL and DIGID_* are set where the container runs, never in the image.
CMD ["node", "server.js"]
