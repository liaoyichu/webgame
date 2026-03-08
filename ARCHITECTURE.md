# 二维撞装车模拟器 - 系统架构

## 🏗️ 当前架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         外网用户                                 │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS请求
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Cloudflare 边缘网络                          │
│                  (临时隧道: trycloudflare.com)                  │
└────────────────────────────┬────────────────────────────────────┘
                             │ Cloudflare 安全隧道协议
                             │ (QUIC/TCP)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  cloudflared 客户端                             │
│              在你的 Mac 上运行，自动连接 Cloudflare              │
│                  PID: 68972                                     │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP转发
                             │ http://localhost:3000
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   serve 静态文件服务器                          │
│                   端口: 3000                                    │
│                   PID: 68971                                     │
└────────────────────────────┬────────────────────────────────────┘
                             │ 提供静态文件
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   游戏文件目录                                   │
│                   /Users/yichu/code/webgame/                    │
│                   ├─ index.html (游戏页面)                       │
│                   ├─ game.js (游戏逻辑)                         │
│                   ├─ style.css (样式)                           │
│                   └─ Matter.js (物理引擎CDN)                    │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   无用户界面的管理进程                            │
│                   ├─ manage.sh (服务管理脚本)                   │
│                   ├─ start.sh (快速启动)                        │
│                   └─ 日志文件                                    │
│                      ├─ /tmp/webgame_serve.log                  │
│                      └─ /tmp/webgame_cloudflared.log            │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 数据流向

### 外网访问流程
1. 用户访问外网地址 (https://xxx.trycloudflare.com)
2. 请求到达 Cloudflare 边缘服务器
3. Cloudflare 通过安全隧道转发给本地的 cloudflared
4. cloudflared 将请求转发到 localhost:3000
5. serve 返回游戏文件给用户
6. 用户浏览器下载并运行游戏

### 本地访问流程
1. 用户访问 http://localhost:3000
2. 请求直接到达 serve 服务器
3. serve 返回游戏文件
4. 用户浏览器下载并运行游戏

## 🔧 组件说明

### 1. Cloudflare 边缘网络 (外层)
- **作用**: 提供全球CDN、加密传输、DDoS防护
- **优点**: 访问速度快、安全性高、无需配置路由器
- **缺点**: 临时隧道域名会随机变化
- **重启影响**: 仅 cloudflared 重启时域名变化

### 2. cloudflared 客户端 (中间层) ⭐
- **作用**: 本机与 Cloudflare 之间的安全隧道
- **协议**: 使用 QUIC 协议，穿透NAT和防火墙
- **持久化**: 使用 nohup 后台运行，断开终端不影响
- **核心功能**: 域名持有者，负责外网访问
- **独立性**: 与后端服务解耦，后端重启不影响域名

### 3. serve 服务器 (内层)
- **作用**: 本地静态文件Web服务器
- **端口**: 3000
- **功能**: 提供游戏文件、处理HTTP请求
- **特点**: 轻量级、自动响应缓存
- **重启影响**: 不会影响域名，只会短暂中断访问

### 4. 管理脚本 (控制层)
- **manage.sh**: 服务启动/停止/状态管理
- **start.sh**: 快速启动服务
- **日志记录**: 所有输出重定向到日志文件

## 📊 服务状态监控

```bash
# 查看所有相关进程
ps aux | grep -E "(serve|cloudflared)" | grep yichu

# 查看3000端口
netstat -an | grep 3000

# 查看服务状态
./manage.sh status

# 查看实时日志
tail -f /tmp/webgame_cloudflared.log
tail -f /tmp/webgame_serve.log
```

## 🚦 端口映射关系

| 外部 | 内部 | 协议 | 说明 |
|------|------|------|------|
| 443 (Cloudflare) | 随机端口 (cloudflared) | HTTPS/QUIC | 外网访问入口 |
| localhost:3000 | 3000 (serve) | HTTP | 本地游戏服务 |

## 🔐 安全特性

1. **端到端加密**: Cloudflare 到 cloudflared 使用加密隧道
2. **无需开放端口**: 不需要在路由器配置端口转发
3. **防火墙友好**: 主动出站连接，穿透NAT
4. **自动重连**: 网络中断后自动重新连接

## 💡 重要说明

### ⚠️ 关于域名持久性

**重要说明：域名变化的两层含义**

**情况1：重启 localhost:3000 (游戏服务器)**
```
✓ 域名不变！
```
- cloudflared 保持运行，与 Cloudflare 的连接保持
- 只重启了后端的 serve 服务
- 外网域名完全不受影响
- 重启期间有短暂连接中断（约2-3秒）

**情况2：重启 cloudflared (隧道客户端)**
```
✗ 域名会变！
```
- cloudflared 重新启动，断开与 Cloudflare 的连接
- 需要申请新的隧道，获得新域名
- 旧域名立即失效

**当前情况：**
- 使用的是 Cloudflare 临时隧道 (trycloudflare.com)
- 只在 cloudflared 重启时域名才会变化
- localhost:3000 重启不会影响域名
- 临时隧道没有 uptime 保证，Cloudflare 可能随时下线

**为什么 localhost:3000 重启域名不变？**

临时隧道的工作原理：
```
1. cloudflared 启动 → 向 Cloudflare 申请临时隧道
2. Cloudflare 分配随机域名 → 例如: abc123.trycloudflare.com
3. cloudflared 与 Cloudflare 建立持久连接 → 域名可用
4. cloudflared 重启 → 旧连接断开 → 旧域名失效
5. 重新启动 → 申请新隧道 → 获得新域名
```

**localhost:3000 重启原理：**
```
1. cloudflared 持续运行 → 保持与 Cloudflare 的连接
2. localhost:3000 重启 → 只是后端服务重启
3. 外网请求到达 → cloudflared 仍然可以正常接收
4. 重启期间（2-3秒）→ 请求失败/缓慢
5. 重启完成 → 请求恢复正常
6. 域名不变 → abc123.trycloudflare.com 仍然有效
```

**关键点：**
- cloudflared（PID: 68972）是域名持有者，保持域名有效
- localhost:3000（PID: 68971）只是后端服务，不影响域名
- 相当于：你的门牌号不变，只是把客厅重新装修了一下

**解决方案 - 获取固定域名：**

**方案1：Cloudflare 永久 Tunnel（推荐）**
```bash
# 1. 注册 Cloudflare 账户 (免费)
# 2. 添加域名到 Cloudflare (可以是免费域名)
# 3. 创建命名 Tunnel
cloudflared tunnel create webgame

# 4. 获取 Tunnel ID
cloudflared tunnel list

# 5. 配置隧道
cat > ~/.cloudflared/config.yml << EOF
tunnel: <TUNNEL_ID>
credentials-file: /Users/yichu/.cloudflared/<TUNNEL_ID>.json

ingress:
  - hostname: webgame.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
EOF

# 6. 运行永久隧道
cloudflared tunnel run webgame
```

**方案2：其他内网穿透工具**
- **frp**: 支持自定义域名，需要服务器
- **ngrok**: 免费版固定域名有限制
- **localtunnel**: 免费但域名会变
- **花生壳**: 国内服务，部分免费

**方案3：使用现有服务器配置**
利用你现有的 Caddy + Pocketbase 服务器：
```nginx
# 在 Caddyfile 中添加反向代理
webgame.yourdomain.com {
    reverse_proxy localhost:3000
}
```

### 🎯 当前推荐做法

由于临时隧道的限制，建议：

1. **临时测试**: 使用当前临时隧道，每次重启后用 `./manage.sh status` 获取新地址
2. **稳定使用**: 采用方案1创建永久 Tunnel
3. **生产部署**: 部署到云服务器或使用方案3

### 🛠️ 实际操作示例

**场景1：只重启游戏服务（推荐）**
```bash
# 方法1：使用管理脚本（推荐）
./manage.sh stop   # 只停止 serve，保留 cloudflared？
# 不，这样会同时停止两个服务

# 方法2：手动重启游戏服务
kill 68971  # 只停止 serve (PID 从 status 获取)
cd /Users/yichu/code/webgame
nohup npx serve -p 3000 > /tmp/webgame_serve.log 2>&1 &  # 重启 serve

# 验证
curl http://localhost:3000  # 测试本地访问
# 外网访问测试：https://shortly-ultra-microwave-musical.trycloudflare.com
```

**升级管理脚本以支持单独重启：**
```bash
# 重启游戏服务（不重启隧道）
restart-web() {
  if [ -f "$SERVE_PID_FILE" ]; then
    kill $(cat "$SERVE_PID_FILE") 2>/dev/null
    rm "$SERVE_PID_FILE"
    echo "游戏服务器已停止"
  fi
  
  sleep 1
  nohup npx serve -p 3000 > /tmp/webgame_serve.log 2>&1 &
  echo $! > "$SERVE_PID_FILE"
  echo "游戏服务器已重启 (PID: $!)"
  echo "✓ 外网地址不变"
}
```

**场景2：同时重启所有服务**
```bash
./manage.sh restart
```

**场景3：只重启 tunnel（域名会变）**
```bash
kill 68972  # 停止 cloudflared
nohup cloudflared tunnel --url http://localhost:3000 > /tmp/webgame_cloudflared.log 2>&1 &
./manage.sh status  # 获取新域名
```

### 📝 获取当前外网地址

```bash
./manage.sh status
```

输出示例：
```
=== 游戏服务状态 ===
✓ 游戏服务器运行中 (PID: 68971), 端口: 3000
✓ Cloudflare隧道运行中 (PID: 68972)
外网地址: https://shortly-ultra-microwave-musical.trycloudflare.com  ← 新地址
```

这个地址在 cloudflared 持续运行期间有效，重启后会变化。