#!/bin/bash
set -e
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [ -f ios/.xcode.env ]; then source ios/.xcode.env; fi
if [ -f ios/.xcode.env.local ]; then source ios/.xcode.env.local; fi
if [ ! -x "$NODE_BINARY" ]; then NODE_BINARY=$(command -v node); fi
export PATH="$(dirname "$NODE_BINARY"):$PATH"

if [ "$1" != --xcode ]; then
  address=$(ipconfig getifaddr en0 || true)
  if [ -n "$address" ]; then export REACT_NATIVE_PACKAGER_HOSTNAME="$address"; fi
  exec "$NODE_BINARY" node_modules/.bin/expo start --dev-client --lan --port 8081
fi

# Terminal owns Metro so it survives Xcode's pre-action and subsequent runs.
if ! /usr/bin/nc -z -w 1 127.0.0.1 8081; then
  open -a Terminal "$PWD/scripts/startMetro.command"
fi
root=$("$NODE_BINARY" -p 'encodeURI(process.cwd())')
for ((attempt=0; attempt<30; attempt++)); do
  if response=$(curl --noproxy '*' -fsi --max-time 1 http://127.0.0.1:8081/status); then
    if printf '%s' "$response" | tr -d '\r' | grep -Fxiq "X-React-Native-Project-Root: $root" && [[ "$response" == *packager-status:running* ]]; then
      exit 0
    fi
    message="8081 başka bir projede açık. O sunucuyu kapatıp Everfolio’yu yeniden çalıştırın."
    break
  fi
  sleep 0.5
done
message=${message:-"Everfolio Metro başlatılamadı. Terminal çıktısını kontrol edin."}
echo "error: $message" >&2
osascript -e "display notification \"$message\" with title \"Everfolio\"" || true
exit 1
