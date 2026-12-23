#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

quiz_url="http://127.0.0.1:8787/api/info"
if curl --fail --silent --max-time 2 "$quiz_url" >/dev/null; then
  exit 0
fi

QUIZ_PORT=8787 nohup node server.mjs </dev/null > /tmp/ziemassvetku-viktorina.log 2>&1 &
quiz_pid=$!
for _ in {1..30}; do
  if curl --fail --silent --max-time 2 "$quiz_url" >/dev/null; then
    exit 0
  fi
  if ! kill -0 "$quiz_pid" 2>/dev/null; then
    break
  fi
  sleep 0.2
done

cat /tmp/ziemassvetku-viktorina.log >&2
exit 1
