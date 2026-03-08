#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

SERVE_PID_FILE="/tmp/webgame_serve.pid"
CLOUDFLARED_PID_FILE="/tmp/webgame_cloudflared.pid"

start() {
  echo "启动游戏服务..."
  
  if [ -f "$SERVE_PID_FILE" ]; then
    if kill -0 $(cat "$SERVE_PID_FILE") 2>/dev/null; then
      echo "游戏服务器已在运行 (PID: $(cat "$SERVE_PID_FILE"))"
    else
      rm "$SERVE_PID_FILE"
    fi
  fi
  
  if [ ! -f "$SERVE_PID_FILE" ]; then
    nohup npx serve -p 3000 > /tmp/webgame_serve.log 2>&1 &
    echo $! > "$SERVE_PID_FILE"
    echo "游戏服务器已启动 (PID: $!)"
  fi
  
  if [ -f "$CLOUDFLARED_PID_FILE" ]; then
    if kill -0 $(cat "$CLOUDFLARED_PID_FILE") 2>/dev/null; then
      echo "Cloudflare隧道已在运行 (PID: $(cat "$CLOUDFLARED_PID_FILE"))"
    else
      rm "$CLOUDFLARED_PID_FILE"
    fi
  fi
  
  if [ ! -f "$CLOUDFLARED_PID_FILE" ]; then
    nohup cloudflared tunnel --url http://localhost:3000 > /tmp/webgame_cloudflared.log 2>&1 &
    echo $! > "$CLOUDFLARED_PID_FILE"
    echo "Cloudflare隧道已启动 (PID: $!)"
  fi
  
  sleep 3
  status
}

stop() {
  echo "停止游戏服务..."
  
  if [ -f "$SERVE_PID_FILE" ]; then
    kill $(cat "$SERVE_PID_FILE") 2>/dev/null
    rm "$SERVE_PID_FILE"
    echo "游戏服务器已停止"
  fi
  
  if [ -f "$CLOUDFLARED_PID_FILE" ]; then
    kill $(cat "$CLOUDFLARED_PID_FILE") 2>/dev/null
    rm "$CLOUDFLARED_PID_FILE"
    echo "Cloudflare隧道已停止"
  fi
}

restart() {
  stop
  sleep 2
  start
}

restart-web() {
  echo "重启游戏服务（不重启隧道）..."
  
  if [ -f "$SERVE_PID_FILE" ]; then
    if kill -0 $(cat "$SERVE_PID_FILE") 2>/dev/null; then
      kill $(cat "$SERVE_PID_FILE") 2>/dev/null
      echo "游戏服务器已停止 (PID: $(cat "$SERVE_PID_FILE"))"
    fi
    rm "$SERVE_PID_FILE"
  fi
  
  sleep 1
  
  nohup npx serve -p 3000 > /tmp/webgame_serve.log 2>&1 &
  echo $! > "$SERVE_PID_FILE"
  echo "游戏服务器已重启 (PID: $!)"
  echo "✓ 外网地址保持不变"
  
  sleep 2
  status
}

status() {
  echo "=== 游戏服务状态 ==="
  
  if [ -f "$SERVE_PID_FILE" ]; then
    if kill -0 $(cat "$SERVE_PID_FILE") 2>/dev/null; then
      echo "✓ 游戏服务器运行中 (PID: $(cat "$SERVE_PID_FILE")), 端口: 3000"
    else
      echo "✗ 游戏服务器未运行"
      rm "$SERVE_PID_FILE"
    fi
  else
    echo "✗ 游戏服务器未启动"
  fi
  
  if [ -f "$CLOUDFLARED_PID_FILE" ]; then
    if kill -0 $(cat "$CLOUDFLARED_PID_FILE") 2>/dev/null; then
      echo "✓ Cloudflare隧道运行中 (PID: $(cat "$CLOUDFLARED_PID_FILE"))"
      echo "外网地址: $(tail -30 /tmp/webgame_cloudflared.log | grep 'trycloudflare.com' | tail -1 | grep -o 'https://[^ ]*')"
    else
      echo "✗ Cloudflare隧道未运行"
      rm "$CLOUDFLARED_PID_FILE"
    fi
  else
    echo "✗ Cloudflare隧道未启动"
  fi
  
  echo ""
  echo "本地访问: http://localhost:3000"
  echo "日志文件:"
  echo "  - /tmp/webgame_serve.log"
  echo "  - /tmp/webgame_cloudflared.log"
}

logs() {
  echo "=== 游戏服务器日志 ==="
  tail -20 /tmp/webgame_serve.log
  echo ""
  echo "=== Cloudflare隧道日志 ==="
  tail -20 /tmp/webgame_cloudflared.log
}

case "$1" in
  start)
    start
    ;;
  stop)
    stop
    ;;
  restart)
    restart
    ;;
  restart-web)
    restart-web
    ;;
  status)
    status
    ;;
  logs)
    logs
    ;;
  *)
    echo "使用方法: $0 {start|stop|restart|restart-web|status|logs}"
    echo ""
    echo "命令说明:"
    echo "  start      - 启动游戏服务和隧道"
    echo "  stop       - 停止所有服务"
    echo "  restart    - 重启所有服务（域名会变）"
    echo "  restart-web - 重启游戏服务（域名不变）⭐"
    echo "  status     - 查看服务状态和访问地址"
    echo "  logs       - 查看服务日志"
    exit 1
    ;;
esac