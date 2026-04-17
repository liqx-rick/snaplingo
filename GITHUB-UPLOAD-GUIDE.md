# GitHub 上传指南

## ⚠️ 重要：推送前必须完成

### 1. 删除本地打包文件（重要！）

虽然 .gitignore 已经配置，但为了安全，建议先删除：

```powershell
Remove-Item *.zip -Force
```

### 2. 初始化 Git 仓库（如果还没有）

```bash
git init
git branch -M main
```

### 3. 添加远程仓库

```bash
# 替换为你的 GitHub 仓库地址
git remote add origin https://github.com/你的用户名/snaplingo.git
```

### 4. 检查将要提交的文件

```bash
# 查看哪些文件会被提交
git add -n .

# 确认 .gitignore 生效
git status --ignored
```

### 5. 提交并推送

```bash
# 添加文件
git add .

# 查看暂存区状态
git status

# 确认没有 .zip 文件和敏感信息后提交
git commit -m "Initial commit: SnapLingo AI - 英语学习助手

- AI-powered English learning extension
- Support multiple models (GLM, Hunyuan, Qwen, DeepSeek)
- Memory cards and review modes
- User must configure their own API key"

# 推送到 GitHub
git push -u origin main
```

## ✅ 推送后验证

1. 访问 GitHub 仓库页面
2. 检查是否包含不应公开的文件：
   - ❌ 不应有：*.zip、node_modules/、API keys
   - ✅ 应该有：README.md、manifest.json、源代码文件

## 🔐 如果发现已经推送了敏感信息

立即执行以下操作：

```bash
# 1. 从历史中移除敏感文件
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch utils/storage.js" \
  --prune-empty --tag-name-filter cat -- --all

# 2. 强制推送（会覆盖远程历史）
git push origin --force --all

# 3. 立即更换泄露的 API Key
```

**更简单的方法：使用 GitHub 提供的工具**
- 如果是新仓库，建议删除后重新创建
- 访问智谱 GLM 控制台立即更换 API Key

## 📝 推荐的仓库设置

在 GitHub 仓库页面：

1. **About** 部分：
   - Description: `📚 AI-powered English learning assistant for Chrome/Edge. Learn vocabulary in real reading contexts with smart explanations, memory cards, and review modes.`
   - Website: 留空或填写 Chrome Web Store 链接
   - Topics: `chrome-extension`, `english-learning`, `ai`, `vue3`, `language-learning`

2. **Settings** → **Security**：
   - 启用 "Dependency graph"
   - 启用 "Dependabot alerts"

3. **添加 License**：
   - 建议选择 MIT License

## 🚀 后续步骤

- [ ] 设置 GitHub Actions 自动化打包
- [ ] 创建 Release 标签
- [ ] 上传到 Chrome Web Store / Edge Add-ons
- [ ] 在 README 中添加商店链接
