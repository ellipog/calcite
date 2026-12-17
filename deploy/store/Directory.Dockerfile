FROM ubuntu:24.04@sha256:b70dd3c4c01054b2d52f59986b17a9b070612a0a8eee1bc8a8dde885bd120e18 AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl libsqlite3-0 libssl3t64
FROM base AS build
RUN apt-get install -y --no-install-recommends clang lld gcc libc6-dev xz-utils
COPY deploy/store/calx-release.env /opt/calx-release.env
RUN . /opt/calx-release.env && curl -fsSL "$CALX_URL" -o /opt/calx.tar.gz \
    && printf '%s  /opt/calx.tar.gz\n' "$CALX_SHA256" | sha256sum -c \
    && mkdir /opt/calx && tar -xzf /opt/calx.tar.gz -C /opt/calx --strip-components=1
WORKDIR /repo
COPY . .
RUN /opt/calx/bin/calx build --release --cpu x86-64-v2 src/directory/service.calx -o /opt/directory
FROM base
COPY --from=build /opt/directory /usr/local/bin/calcite-directory
USER 10001:10001
ENTRYPOINT ["/usr/local/bin/calcite-directory", "/config/directory.toml"]
