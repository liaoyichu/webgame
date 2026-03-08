# 二维撞装车模拟器

## 🎮 游戏简介
基于 HTML5 Canvas 和 Matter.js 物理引擎的 2D 撞装车模拟器，支持键盘和触摸控制。

## 🚀 服务管理

使用以下命令管理游戏服务：

```bash
# 启动服务
./manage.sh start

# 停止服务
./manage.sh stop

# 重启所有服务（域名会变化）
./manage.sh restart

# 只重启游戏服务（域名不变）⭐
./manage.sh restart-web

# 查看状态
./manage.sh status

# 查看日志
./manage.sh logs
```

## 🌐 访问地址

启动服务后，使用以下地址访问游戏：

- **本地地址**: http://localhost:3000
- **外网地址**: 运行 `./manage.sh status` 查看（Cloudflare 临时隧道）

## 🎮 游戏控制

### 键盘控制 (电脑)
- **W / ↑** - 加速
- **S / ↓** - 刹车/倒车
- **A / ←** - 左转
- **D / →** - 右转
- **R** - 重置车辆

### 触摸控制 (平板/手机)
- **左侧**: ↑ ↓ (控制前进后退)
- **右侧**: ← → (控制转向)
- **右侧按钮**: 重置 / 添加车辆

## ⚙️ 游戏特性

- 🚗 精美的车辆外观设计（车窗、车灯、转向灯）
- 🎯 真实的物理碰撞效果
- 🔊 引擎、刹车、碰撞音效
- 💔 生命值系统（每次碰撞减少5%）
- 📱 完整的触摸优化支持
- 🖥️ 外网访问支持

## 📝 注意事项

1. **外网地址**: Cloudflare 临时域名会变化，如需固定域名请创建永久 Tunnel
2. **服务持久运行**: 服务使用 nohup 后台运行，终端断开后继续运行
3. **日志位置**: `/tmp/webgame_serve.log` 和 `/tmp/webgame_cloudflared.log`
4. **音频使用**:
   - **首次使用**: 点击"开始游戏"按钮启用音频
   - **音频状态**: 左上角显示实时状态（🔇/🔊/⏸）
   - **自动恢复**: 每2秒自动检查并尝试恢复音频
   - **手动恢复**: 点击音频状态文字可手动启用
   - **移动端**: 切换应用后可能需要重新点击恢复
5. **域名管理**:
   - `./manage.sh restart-web` - 只重启游戏服务，外网地址**不变** ⭐
   - `./manage.sh restart` - 同时重启所有服务，外网地址**会变化**
   - 详细架构说明见 `ARCHITECTURE.md`

## 🛠️ 技术栈

- **物理引擎**: Matter.js
- **渲染**: HTML5 Canvas
- **音频**: Web Audio API
- **外网访问**: Cloudflare Tunnel
- **Web 服务**: serve

## 📱 设备支持

- ✅ 桌面浏览器 (Chrome, Firefox, Safari, Edge)
- ✅ 平板设备 (iPad, Android 平板)
- ✅ 手机设备 (iPhone, Android 手机)