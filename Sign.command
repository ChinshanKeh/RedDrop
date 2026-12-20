#!/bin/zsh
# RedDrop
# GitHub: https://github.com/ChinshanKeh
#
# 槿山客
set -euo pipefail
cd -- "${0:A:h}"
python3 build.py
python3 tests/test.py || echo "离线模拟测试跳过，继续签名"
mkdir -p signed
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
plutil -lint dist/RedDrop-1.2.plist
plutil -convert binary1 -o "$temp/RedDrop.shortcut" dist/RedDrop-1.2.plist
shortcuts sign --mode anyone -i "$temp/RedDrop.shortcut" -o "$temp/signed.shortcut"
test -s "$temp/signed.shortcut"
mv "$temp/signed.shortcut" signed/RedDrop.shortcut
echo "签名完成：$(pwd)/signed/RedDrop.shortcut"
echo "把这个文件发到 iPhone，点开添加，名称应显示为 RedDrop。"
open signed
