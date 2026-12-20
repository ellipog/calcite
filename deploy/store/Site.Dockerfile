FROM oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 AS bun
FROM node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /repo/site
COPY site/package.json site/bun.lock ./
RUN bun install --frozen-lockfile
COPY --chown=node:node . /repo
RUN chown node:node /repo/site
USER node
ARG STORE_BUILD=internal
ARG STORE_INDEXABLE=0
ENV STORE_INDEXABLE=$STORE_INDEXABLE
ENV NEXT_TELEMETRY_DISABLED=1
RUN case "$STORE_BUILD" in internal) bun run build:internal ;; public) bun run build ;; *) exit 1 ;; esac
CMD ["bun", "run", "start", "--hostname", "0.0.0.0"]
