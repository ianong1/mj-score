# 🀄 麻将计分系统

一个简洁美观的手机端麻将计分应用，支持四人麻将计分、历史记录查询、数据统计和排行榜功能。

## ✨ 功能特点

- **录分功能**：快速录入四人麻将分数，分数范围 -50 到 150，自动验证四人总分为 0
- **历史记录**：查看所有对局记录，支持删除单条记录
- **数据统计**：查看每位玩家的总分、场次和平均分
- **排行榜**：按平均分排名，金银铜牌展示前三名

## 📱 使用方法

### 方式一：本地运行

1. 在项目目录下启动一个本地服务器：

```bash
# 使用 Python
python -m http.server 8080

# 或使用 Node.js
npx serve

# 或使用 PHP
php -S localhost:8080
```

2. 在手机浏览器中访问 `http://你的电脑IP:8080`

### 方式二：部署到服务器

将所有文件上传到 Web 服务器即可。

### 方式三：添加到手机主屏幕

1. 在手机浏览器中打开应用
2. **iOS**：点击分享按钮 → "添加到主屏幕"
3. **Android**：点击浏览器菜单 → "添加到主屏幕"

这样可以像原生 App 一样使用！

## 📁 文件说明

```
mj-score/
├── index.html      # 主页面
├── styles.css      # 样式文件
├── app.js          # 应用逻辑
├── manifest.json   # PWA 配置
├── sw.js           # Service Worker（离线支持）
├── icon.svg        # 应用图标（SVG）
└── README.md       # 说明文档
```

## 🎨 图标生成

如需生成 PNG 图标，可以使用在线工具将 `icon.svg` 转换为：
- `icon-192.png` (192x192)
- `icon-512.png` (512x512)

推荐工具：[cloudconvert.com](https://cloudconvert.com/svg-to-png)

## 💾 数据存储

所有数据存储在浏览器的 localStorage 中，无需联网即可使用。

**注意**：清除浏览器数据会删除所有记录。

## 🔧 技术栈

- 纯 HTML/CSS/JavaScript
- PWA（渐进式 Web 应用）
- localStorage 本地存储
- 响应式设计，适配各种手机屏幕

## 📄 许可

MIT License

