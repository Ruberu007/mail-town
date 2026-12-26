#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then echo "Mail Town needs Node.js. Get the LTS version from https://nodejs.org, then open this file again."; read -r _; exit 1; fi
npm install --ignore-scripts --prefer-offline --no-audit --no-fund --loglevel=error || { echo "The town could not be prepared. Check your internet connection."; read -r _; exit 1; }
exec node src/server.js --open
