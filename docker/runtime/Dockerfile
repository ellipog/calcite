# The image the Pterodactyl and Pelican eggs run Calcite in: ghcr.io/ellipog/calcite-runtime.
# It holds no Calcite; the egg's install script puts the release in the server's folder.
# Built and published by .github/workflows/panel.yml.

# debian:12-slim (bookworm, glibc 2.36)
FROM debian:12-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e

# Calcite loads libcurl at run time for its HTTPS requests to Mojang. tzdata for the panel's TZ.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libcurl4 tzdata \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 999 container \
    && useradd --uid 999 --gid 999 --home-dir /home/container --create-home --shell /bin/bash container

# Root's, so the server's user can't change it. Only /home/container is the server's.
COPY --chown=0:0 --chmod=0755 entrypoint.sh /entrypoint.sh

USER container
ENV USER=container HOME=/home/container
WORKDIR /home/container

LABEL org.opencontainers.image.title="calcite-runtime" \
      org.opencontainers.image.description="Runtime image for the Calcite Pterodactyl and Pelican eggs" \
      org.opencontainers.image.source="https://github.com/ellipog/calcite" \
      org.opencontainers.image.licenses="MIT"

CMD ["/bin/bash", "/entrypoint.sh"]
