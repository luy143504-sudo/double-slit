#!/bin/bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required to serve local ES Modules."
  read -r -p "Press Enter to exit..."
  exit 1
fi

PORT="$(python3 - <<'PY'
import socket
for port in range(8097, 8197):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", port)) != 0:
            print(port)
            break
PY
)"

if [ -z "${PORT:-}" ]; then
  echo "No free local port found between 8097 and 8196."
  exit 1
fi

URL="http://127.0.0.1:${PORT}/index.html"
echo "============================================================"
echo "  CIE AS Physics (9702) Interactive Studio"
echo "  Local Server: ${URL}"
echo "  保持此窗口开启即可实验；关闭窗口或按 Ctrl+C 停止服务。"
echo "============================================================"

(
  sleep 0.6
  open "$URL"
) &

exec python3 -c 'import http.server, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()' "$PORT"
