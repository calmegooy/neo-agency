#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT/apps/web"

echo "==> Running typecheck..."
npm run typecheck

echo "==> Running production build..."
npm run build

echo "==> Running UI layout and contrast regression tests..."
node --test tests/responsive-buttons.test.mjs
