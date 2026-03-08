#!/bin/bash

echo "=== 二维撞装车模拟器 ==="
echo ""
echo "正在启动游戏服务..."

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

"$SCRIPT_DIR/manage.sh" start

echo ""
echo "游戏服务已启动！"
echo ""
echo "🎮 本地访问: http://localhost:3000"
echo ""
echo "查看外网地址请运行: ./manage.sh status"
echo ""