#!/usr/bin/env bash
set -euo pipefail

MODE="${1:---preview}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Menjalankan Pipeline Zezen Universe Ep 02 ($MODE)..."
python3 "$SCRIPT_DIR/run_all.py" "$MODE" "${@:2}"
