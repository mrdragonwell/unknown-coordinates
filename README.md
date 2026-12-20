# 《坐标不明》Unknown Coordinates — AI 小镇

纯前端静态站、2D 像素风秘密设施 AI 小镇。玩家填入自己的 DeepSeek API Key（仅存于浏览器 `localStorage`，浏览器直连 `https://api.deepseek.com/chat/completions`，默认模型 `deepseek-flash`），即可操控双面身份的 Justin / 墨龙，或切入观察模式看 9 名居民按 24 小时作息在秘密设施与天使林自由活动。

## 核心特性

- **全原创 2D 像素小镇引擎**：代码实时生成像素 tileset、家具、10 套四向行走角色 sprite（含 Justin 与黑面具墨龙双形态）、32×32 四情绪像素头像、人工天光与昼夜光影、静电与火星粒子以及头顶活动气泡。
- **完整世界与 9 名居民数据内建**：全部设定直接存于 `data/` 目录 JSON 文件，开箱即用。
- **双线关系与记忆流**：记录 `疏离 → 接近 → 信任 → 羁绊 → 专属` 阶段与规训/真心双轴；Jason 对天使林 Justin 与设施墨龙分开记账，支持重大串线事件；对话自动写入记忆并在隔天被召回。
- **系统淡出结算与拒答自动降档**：样本采集、Leon 例行装备维护与高张力幕走过程淡出结算；DeepSeek 触发内容过滤或拒答时自动三档降级重试，不弹错误、不卡对话。
- **手机竖屏与 PWA**：适配 iPhone Safari 安全区、虚拟键盘抬升、DPR 上限 2、切后台自动暂停与离线重开补叙；支持 IndexedDB 持久化与 JSON 存档导出/导入（不含 API Key）。

## 本地运行与测试

```bash
# 运行自动化验收测试（Node.js 22+，零外部依赖）
npm test

# 启动本地静态服务器
npm run serve
# 浏览器打开 http://localhost:8080
```

## 推送至 GitHub 与启用 GitHub Pages

1. 在 GitHub 新建公开仓库 `unknown-coordinates`（不要勾自动生成 README）。
2. 在本地项目目录执行：

```bash
git remote add origin https://github.com/<你的用户名>/unknown-coordinates.git
git push -u origin main
```

3. 打开仓库 **Settings → Pages → Build and deployment**：
   - Source 选择 **GitHub Actions**（仓库已内置 `.github/workflows/pages.yml`，推送到 `main` 后会自动部署），或选择 **Deploy from a branch (`main` / `/ (root)`)**。
4. 等待部署完成后，用 iPhone Safari 打开 `https://<你的用户名>.github.io/unknown-coordinates/`，点击分享按钮「添加到主屏幕」，并在游戏内「设置」页填入你的 DeepSeek API Key 即可游玩。
