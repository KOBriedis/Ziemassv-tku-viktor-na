#!/bin/zsh
set -u
unsetopt BG_NICE
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

quiz_node="$(command -v node || true)"
if [[ -z "$quiz_node" && -x "/Applications/ChatGPT.app/Contents/Resources/node" ]]; then
  quiz_node="/Applications/ChatGPT.app/Contents/Resources/node"
fi
if [[ -z "$quiz_node" && -x "/Applications/Codex.app/Contents/Resources/node" ]]; then
  quiz_node="/Applications/Codex.app/Contents/Resources/node"
fi
if [[ -z "$quiz_node" ]]; then
  print "Nepieciešams Node.js (18 vai jaunāks). / Requires Node.js 18 or newer."
  read -k 1 "?Nospied taustiņu, lai aizvērtu. / Press any key to close."
  exit 1
fi

quiz_port=${QUIZ_PORT:-8787}
quiz_url="http://localhost:$quiz_port"
if /usr/bin/curl --noproxy '*' -fsS "$quiz_url/icon.svg" 2>/dev/null | /usr/bin/cmp -s public/icon.svg -; then
  /usr/bin/open "$quiz_url"
  exit 0
fi

"$quiz_node" server.mjs &
quiz_pid=$!
trap 'kill "$quiz_pid" 2>/dev/null || true' EXIT
trap 'exit 130' INT TERM
for quiz_try in {1..30}; do
  if ! kill -0 "$quiz_pid" 2>/dev/null; then
    wait "$quiz_pid"
    exit $?
  fi
  if /usr/bin/curl --noproxy '*' -fsS "$quiz_url/api/info" >/dev/null 2>&1; then
    /usr/bin/open "$quiz_url"
    break
  fi
  sleep .15
done
wait "$quiz_pid"
