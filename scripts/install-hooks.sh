#!/usr/bin/env bash
# 安装 git hooks 到 .git/hooks/
# 使用: bash scripts/install-hooks.sh

set -e

REPO_ROOT="$(git rev-parse --show-toplevel)"
HOOKS_DIR="$REPO_ROOT/.git/hooks"
SRC="$REPO_ROOT/scripts/pre-commit-secrets-check.sh"

if [ ! -f "$SRC" ]; then
    echo "❌ 未找到 $SRC"
    exit 1
fi

cp "$SRC" "$HOOKS_DIR/pre-commit"
chmod +x "$HOOKS_DIR/pre-commit"

echo "✅ pre-commit 钩子已安装到 $HOOKS_DIR/pre-commit"
echo "   后续 git commit 时会自动扫描敏感内容"
