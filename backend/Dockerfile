FROM golang:1.26.6-alpine AS builder
WORKDIR /src
RUN apk add --no-cache ca-certificates git
COPY go.mod go.sum ./
RUN --mount=type=cache,id=gildra-go-mod,target=/go/pkg/mod go mod download
COPY . .
# One go build links every command at once; the cache mounts keep modules and compiled
# packages between builds, so a rebuild compiles only what the change touches.
RUN --mount=type=cache,id=gildra-go-mod,target=/go/pkg/mod \
    --mount=type=cache,id=gildra-go-build,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/ \
      ./cmd/server \
      ./cmd/genshin-import \
      ./cmd/lol-import \
      ./cmd/catalog-import \
      ./cmd/att-import \
      ./cmd/att-resolve \
      ./cmd/raidbots-import \
      ./cmd/catalog-index \
      ./cmd/catalog-audit \
      ./cmd/db2-import \
      ./cmd/item-reference-import \
      ./cmd/listfile-import \
      ./cmd/catalog-pipeline \
      ./cmd/catalog-retry-executor \
      ./cmd/catalog-build-check \
      ./cmd/catalog-completeness \
      ./cmd/catalog-backup \
      ./cmd/catalog-media-cache \
      ./cmd/catalog-load-check \
      ./cmd/catalog-artifact-proof \
      ./cmd/midnight-acceptance-audit \
      github.com/pressly/goose/v3/cmd/goose \
      github.com/riverqueue/river/cmd/river \
 && sed -n 's/^const MinimumSchemaVersion int64 = \([0-9][0-9]*\)$/\1/p' internal/catalogbackup/types.go > /out/minimum-catalog-schema-version \
 && test -s /out/minimum-catalog-schema-version

FROM alpine:3.23
RUN apk add --no-cache ca-certificates tzdata postgresql17-client
WORKDIR /app
COPY --from=builder /out/server /out/genshin-import /out/lol-import /out/catalog-import /out/att-import /out/att-resolve /out/raidbots-import /out/catalog-index /out/catalog-audit /out/db2-import /out/item-reference-import /out/listfile-import /out/catalog-pipeline /out/catalog-retry-executor /out/catalog-build-check /out/catalog-completeness /out/catalog-backup /out/catalog-media-cache /out/catalog-load-check /out/catalog-artifact-proof /out/midnight-acceptance-audit /out/goose /out/river /usr/local/bin/
COPY migrations /app/migrations
COPY --from=builder /out/minimum-catalog-schema-version /app/migrations/postgres/.minimum-catalog-schema-version
COPY THIRD_PARTY_NOTICES.txt /app/THIRD_PARTY_NOTICES.txt
COPY entrypoint.sh /app/entrypoint.sh
# Readable by the unprivileged user whatever umask the checkout was made with.
RUN chmod -R a+rX /app \
 && chmod 0755 /app/entrypoint.sh \
 && install -d -o 65532 -g 65532 -m 0750 /var/lib/gildra/catalog-media \
 && install -d -o 65532 -g 65532 -m 0700 /var/lib/gildra/catalog-backups
EXPOSE 8080
ENTRYPOINT ["/app/entrypoint.sh"]
