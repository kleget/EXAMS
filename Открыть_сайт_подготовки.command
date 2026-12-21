#!/bin/zsh
cd "$(dirname "$0")"
PORT=$(grep -E '^PORT=' .env 2>/dev/null | cut -d'=' -f2 | tr -d ' "\r')
PORT=${PORT:-3000}
URL="http://127.0.0.1:${PORT}/"
if lsof -iTCP:${PORT} -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Сервер уже запущен! Открываю ${URL} ..."
  open "${URL}"
else
  echo "Запуск учебного портала ВМО-31 (с авторизацией и SQLite) на ${URL} ..."
  (sleep 0.8 && open "${URL}") &
  node server.js
fi
