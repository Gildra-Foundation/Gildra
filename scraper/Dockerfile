# The ParsesUnix repository is no longer reachable, so its pinned package comes from
# the last image that was built from it (commit 6eb5e5fe, version 0.10.0). When the
# repository is back, build the wheel from it again.
FROM ghcr.io/gildra-foundation/gildra-scraper@sha256:f155614f99198a8cbaee90a92c9bf33196687f9e722e660a15eaca476bc00f7f AS parsesunix

FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

COPY requirements.txt /tmp/requirements.txt
RUN python -m pip install --no-cache-dir -r /tmp/requirements.txt \
    && rm /tmp/requirements.txt \
    && useradd --create-home --uid 10001 scraper
COPY --from=parsesunix /usr/local/lib/python3.13/site-packages/web_scraper /usr/local/lib/python3.13/site-packages/web_scraper
COPY --from=parsesunix /usr/local/lib/python3.13/site-packages/web_scraper_core-0.10.0.dist-info /usr/local/lib/python3.13/site-packages/web_scraper_core-0.10.0.dist-info
COPY --from=parsesunix /usr/local/bin/ws-* /usr/local/bin/
RUN python -m pip check

WORKDIR /app
COPY config /app/config
COPY parsers /app/parsers
COPY profiles /app/profiles
RUN mkdir -p /app/state /app/reports && chown -R scraper:scraper /app

USER scraper
ENTRYPOINT ["ws-run"]
CMD ["/app/config/production.json", "--preflight"]
