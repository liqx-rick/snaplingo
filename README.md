# SnapLingo AI

SnapLingo AI 是一个基于 AI 的英语学习助手（Chrome/Edge 扩展）。它不只是翻译工具，而是帮你在真实阅读场景中积累单词、理解语法、建立记忆卡片。选中网页中的英文内容，按 `Alt + T` 或点击 `SL` 按钮，即可获得 AI 生成的详细解释、例句和语法说明，并可保存到记忆卡中随时复习。

## 核心功能

### 📚 智能学习内容

- **单词深度解析**：核心含义、常用短语、语境示例
- **句子语法讲解**：翻译 + 语法结构分析 + 例句对比
- **长文本理解**：全文翻译 + 重点难点提示

### 💾 记忆与复习

- **记忆卡系统**：一键收藏重要内容，自动去重管理（最多 200 条）
- **学习历史**：自动记录每次查询（最近 100 条）
- **浏览复习模式**：在网页中循环浏览记忆卡或历史记录，沉浸式复习

### ⚡ 便捷交互

- **划词触发**：选中文本后显示 `SL` 按钮
- **快捷键**：`Alt + T` 快速查询，`Escape` 关闭面板
- **智能识别**：自动判断单词/短句/长文本，匹配最佳解析策略

### 🔧 灵活配置

- **多模型支持**：内置智谱 GLM、腾讯混元、阿里通义、DeepSeek 等预设模型
- **自定义模型**：支持接入任何兼容 OpenAI API 格式的模型
- **自主可控**：使用你自己的 API Key，数据不经第三方中转
- **本地存储**：所有设置、记忆卡、历史记录仅保存在浏览器本地

## 快速开始

### 1. 加载扩展

1. 打开 Chrome 或 Edge 浏览器
2. 进入扩展管理页
3. 开启“开发者模式”
4. 选择“加载已解压的扩展程序”
5. 选择项目根目录 `snaplingo`

> Edge 用户如果遇到 `Tracking Prevention blocked`，请先按 [EDGE-SETUP.md](EDGE-SETUP.md) 调整设置。

### 2. 配置模型（必需）

> ⚠️ **重要**：扩展需要 API Key 才能工作，请先完成配置

1. 点击工具栏扩展图标，打开 Popup
2. 点击"打开设置"进入设置页
3. 选择模型并填写对应 API Key / 接口地址
4. 保存设置（建议先点"测试模型速度"验证配置）

**获取 API Key：**
- [智谱 GLM-4](https://open.bigmodel.cn/) - 默认模型
- [腾讯混元](https://console.cloud.tencent.com/hunyuan/start)
- [阿里通义](https://dashscope.console.aliyun.com/apiKey)
- [DeepSeek](https://platform.deepseek.com/api_keys)

默认支持的预设模型：

- 默认模型：`glm-4-flash`
- `Hunyuan-translation`
- `阿里 Qwen-MT`
- `通用模型DeepSeek`
- 自定义模型（手动填写模型名）

### 3. 开始使用

1. 打开任意普通网页（建议先用 `test.html`）
2. 选中英文文本
3. 点击出现的 `SL` 按钮，或按 `Alt + T`
4. 在悬浮面板查看结果

## 键盘与交互

- `Alt + T`：触发当前选区翻译
- `Escape`：关闭悬浮面板
- Popup 中“浏览”按钮：在当前网页启动记忆卡/历史的顺序浏览模式

## 模型与 API 说明

### 默认配置

- 默认端点：`https://open.bigmodel.cn/api/paas/v4/chat/completions`
- 默认模型：`glm-4-flash`
- 默认 Temperature：`0.2`

### 模型映射（内部别名）

- `阿里 Qwen-MT` -> `qwen-plus`
- `通用模型DeepSeek` -> `deepseek-chat`
- `Hunyuan-translation` -> `hunyuan-translation`

### 候选模型回退

当接口地址为腾讯混元端点且模型为混元系列时，会按候选列表依次尝试：

- `hunyuan-translation`
- `hunyuan-translation-lite`
- `hunyuan-turbos-latest`

### 超时与重试

- API 请求超时为 `30` 秒
- 出现模型不存在错误时，会在候选模型中继续尝试

## 数据与隐私

- 设置、记忆卡、历史记录都保存在 `chrome.storage.local`
- 无自建云端账号系统，数据默认不上传到本扩展开发者服务
- 仅在你触发翻译时，将选中文本发送到你配置的第三方 AI 接口

详细隐私说明：中文版见 [PRIVACY.md](PRIVACY.md)，英文版见 [PRIVACY.en.md](PRIVACY.en.md)。

## 调试与测试

### 内置测试页面

- `test.html`：手动测试划词和悬浮窗交互
- `api-test.html`：验证 API Key、端点、模型响应
- `diagnose.js`：在页面 Console 中执行诊断

### 脚本测试

- `test-word.js`：Node 环境单词翻译测试
- `test-word.ps1`：PowerShell 单词翻译测试

使用说明见 [TEST-WORD-USAGE.md](TEST-WORD-USAGE.md)。

## 常见问题

- 看不到按钮或快捷键无效：优先查看 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- Edge 下存储被拦截：查看 [EDGE-SETUP.md](EDGE-SETUP.md)
- 请求超时或响应慢：查看 [TIMEOUT-FIX.md](TIMEOUT-FIX.md)

## 开发说明

### 本地开发配置

为方便开发，可创建本地配置文件保存你的 API Key：

```bash
# 复制示例配置
cp utils/storage.local.example.js utils/storage.local.js

# 编辑 storage.local.js，填入你的 API Key
# 该文件已在 .gitignore 中，不会被提交到 Git
```

详细说明见 [DEV-CONFIG.md](DEV-CONFIG.md)。

### 依赖安装

```bash
npm install
```

### 同步 Vue 运行时到 vendor

```bash
npm run sync:vue
```

说明：运行时通过 `vendor/vue.global.prod.js` 与 `vendor/marked.min.js` 在 content script 中直接加载，无需构建步骤。

## 权限与兼容性

- 浏览器：Chrome / Edge（Manifest V3）
- 主要权限：`storage`、`tabs`
- Host 权限：`https://*/*`、`http://127.0.0.1/*`、`http://localhost/*`

## 项目结构

```text
snaplingo/
├─ manifest.json
├─ background.js
├─ content-script.js
├─ _locales/
│  ├─ en/messages.json
│  └─ zh_CN/messages.json
├─ components/
│  └─ FloatingPanel.vue
├─ options/
│  ├─ options.html
│  ├─ options.css
│  └─ options.js
├─ popup/
│  ├─ popup.html
│  ├─ popup.css
│  └─ popup.js
├─ prompts/
│  ├─ index.js
│  ├─ word.js
│  ├─ sentence.js
│  └─ longText.js
├─ styles/
│  └─ content.css
├─ ui/
│  └─ floating-panel.js
├─ utils/
│  ├─ api.js
│  ├─ model.js
│  ├─ markdown.js
│  └─ storage.js
├─ vendor/
│  ├─ vue.global.prod.js
│  └─ marked.min.js
└─ test.html
```
