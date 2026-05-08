#!/usr/bin/env bash
# Pre-commit hook: 拒绝包含明文密钥/凭证的提交
# 安装:  bash scripts/install-hooks.sh

set -e

# 按文件名直接拒绝（私钥/证书/.env）
FORBIDDEN_FILE_PATTERNS=(
    '\.key$'
    '\.pem$'
    '(^|/)\.env$'
    '(^|/)\.env\.local$'
    '(^|/)\.env\.production$'
    'private\.wx[0-9a-f]+\.key$'
)

# 按内容模式拒绝（即使文件名正常）
FORBIDDEN_CONTENT_PATTERNS=(
    'BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY'
    'ghp_[A-Za-z0-9]{36}'
    'gho_[A-Za-z0-9]{36}'
    'AKIA[0-9A-Z]{16}'
    'AIza[0-9A-Za-z\-_]{35}'
)

staged=$(git diff --cached --name-only --diff-filter=ACM)
[ -z "$staged" ] && exit 0

fail=0

# 1) 文件名检查
for f in $staged; do
    for pat in "${FORBIDDEN_FILE_PATTERNS[@]}"; do
        if echo "$f" | grep -Eq "$pat"; then
            echo "❌ 禁止提交: $f （匹配模式 $pat）"
            fail=1
        fi
    done
done

# 2) 内容检查（仅新增/修改的行）
for pat in "${FORBIDDEN_CONTENT_PATTERNS[@]}"; do
    if git diff --cached -U0 | grep -E "^\+" | grep -Ev "^\+\+\+" | grep -Eq "$pat"; then
        echo "❌ 检测到敏感内容模式: $pat"
        git diff --cached -U0 | grep -E "^\+" | grep -Ev "^\+\+\+" | grep -nE "$pat" | head -5
        fail=1
    fi
done

if [ $fail -ne 0 ]; then
    echo ""
    echo "🛑 提交已阻止。如确属误报，可用: git commit --no-verify"
    exit 1
fi

exit 0
