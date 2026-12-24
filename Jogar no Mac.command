#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Instale o Node.js em https://nodejs.org e tente de novo."; read -r; exit 1; }
[ -d node_modules/ws ] || npm install --omit=dev
node server.js
