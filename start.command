#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1 && python3 -c 'import http.server' >/dev/null 2>&1; then
  exec python3 tools/serve.py
fi
echo '开发预览需要 Python 3。直接试玩请双击 play.html。'
read -r ignored
