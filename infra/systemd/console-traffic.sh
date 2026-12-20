#!/bin/bash
set -euo pipefail
stats=$(docker exec plausible-plausible_events_db-1 clickhouse-client -q "select count() events, uniqExact(user_id) visitors, countIf(name='pageview') pageviews, toUnixTimestamp(now()) checked from plausible_events_db.events_v2 where timestamp>now()-interval 24 hour and hostname='wowarcana.com' and site_id=1 settings max_execution_time=15, output_format_json_quote_64bit_integers=0 format JSONEachRow")
[[ $stats == '{"events":'* ]]
printf '%s' "$stats" | docker exec -i gildra-redis-1 sh -c 'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli -x SETEX api-console:traffic:wowarcana:24h 1200' | grep -qx OK
