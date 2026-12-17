# Calcite server image: a release build of Calcite on Debian 12, run as a non-root user with the
# world and config in /data. The image tag is the version, so auto-update is off. Hot restarts
# are on: they start the same root-owned program again.
#
#   docker build --build-arg CALCITE_TAG=nightly-2026-12-13 -f docker/server/Dockerfile docker/server
#
# The release binaries need glibc 2.34 or later (nightly.json's `glibc`) and load libcurl for
# their HTTPS requests to Mojang. Debian 12 has glibc 2.36. The base is pinned by digest, so the
# image's system only changes when this file does.
ARG DEBIAN=docker.io/library/debian:12-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e

FROM ${DEBIAN} AS fetch
ARG CALCITE_TAG
# The SHA-256 of each architecture's tarball (nightly.json's `assets`). CI always gives them, so a
# release published again under the same tag is fetched again, and a tarball that differs from
# them fails the build. Left empty, the release's SHA256SUMS is used.
ARG CALCITE_SHA256_AMD64=""
ARG CALCITE_SHA256_ARM64=""
ARG CALCITE_X64_VARIANT=standard
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /fetch
RUN set -eu; \
    case "${CALCITE_TAG:-}" in \
      "") echo "CALCITE_TAG is required, as in --build-arg CALCITE_TAG=nightly-2026-12-13" >&2; exit 1 ;; \
      */*|*..*) echo "CALCITE_TAG is not a release tag: $CALCITE_TAG" >&2; exit 1 ;; \
    esac; \
    arch=${TARGETARCH:-$(dpkg --print-architecture)}; \
    case "$arch:$CALCITE_X64_VARIANT" in \
      amd64:standard) asset=calcite-linux-x64.tar.gz; want="$CALCITE_SHA256_AMD64" ;; \
      amd64:v2) asset=calcite-linux-x64-v2.tar.gz; want="$CALCITE_SHA256_AMD64" ;; \
      arm64:standard) asset=calcite-linux-arm64.tar.gz; want="$CALCITE_SHA256_ARM64" ;; \
      *) echo "no Calcite build for $arch with CALCITE_X64_VARIANT=$CALCITE_X64_VARIANT" >&2; exit 1 ;; \
    esac; \
    base="https://github.com/ellipog/calcite/releases/download/${CALCITE_TAG}"; \
    curl -fsSL --retry 3 -o "$asset" "$base/$asset"; \
    if [ -z "$want" ]; then \
      curl -fsSL --retry 3 -o SHA256SUMS "$base/SHA256SUMS"; \
      want=$(awk -v a="$asset" '$2 == a || $2 == "*" a { print $1 }' SHA256SUMS); \
    fi; \
    case "$want" in \
      *[!0-9a-f]*|"") echo "no SHA-256 for $asset" >&2; exit 1 ;; \
    esac; \
    [ "${#want}" -eq 64 ] || { echo "not a SHA-256 for $asset: $want" >&2; exit 1; }; \
    printf '%s  %s\n' "$want" "$asset" | sha256sum -c -; \
    tar --no-same-owner --no-same-permissions -xzf "$asset"; \
    chown -R 0:0 calcite; \
    find calcite -type d -exec chmod 0755 {} +; \
    find calcite -type f -exec chmod 0644 {} +; \
    chmod 0755 calcite/calcite

FROM ${DEBIAN}
ARG CALCITE_TAG
ARG CALCITE_COMMIT=""
LABEL org.opencontainers.image.title="Calcite" \
      org.opencontainers.image.description="Calcite Minecraft server" \
      org.opencontainers.image.source="https://github.com/ellipog/calcite" \
      org.opencontainers.image.url="https://calcitemc.com" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${CALCITE_TAG}" \
      org.opencontainers.image.revision="${CALCITE_COMMIT}"
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates libcurl4 \
 && rm -rf /var/lib/apt/lists/* \
 && groupadd --gid 1000 calcite \
 && useradd --uid 1000 --gid 1000 --home-dir /data --no-create-home --shell /usr/sbin/nologin calcite \
 && mkdir -p /data \
 && chown 1000:1000 /data
# Root owned and read-only to everyone else, so the server, whatever uid it runs as, cannot
# change its own program.
COPY --from=fetch --chown=0:0 /fetch/calcite /opt/calcite
COPY --chmod=0755 entrypoint.sh /usr/local/bin/calcite-entrypoint
COPY --chmod=0755 healthcheck.sh /usr/local/bin/calcite-healthcheck
ENV CALCITE_TAG=${CALCITE_TAG}
USER 1000:1000
WORKDIR /data
VOLUME /data
EXPOSE 25565/tcp
STOPSIGNAL SIGTERM
HEALTHCHECK --start-period=5m --interval=30s --timeout=5s --retries=3 CMD ["/usr/local/bin/calcite-healthcheck"]
ENTRYPOINT ["/usr/local/bin/calcite-entrypoint"]
