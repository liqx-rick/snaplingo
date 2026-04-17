# 安全检查清单 - GitHub 上传前

在推送代码到 GitHub 前，请确认以下事项：

## ✅ 已完成的安全措施

- [x] 移除所有私人 API Key
- [x] DEFAULT_SETTINGS 中的 apiKey 设为空字符串
- [x] 更新 .gitignore 排除敏感文件
- [x] README 中添加必须配置 API Key 的说明

## ⚠️ 推送前再次检查

```bash
# 1. 检查是否有遗留的 API Key
git grep -i "apikey"
git grep "480812f511044f88bf5baad2cb1eabe3"

# 2. 检查暂存区文件
git status

# 3. 确认 .gitignore 生效
git check-ignore -v *.zip
git check-ignore -v node_modules/
```

## 🔒 建议的额外措施

### 如果你已经推送过包含 API Key 的提交

1. **立即更换 API Key**（在智谱 GLM 控制台）
2. 使用 git 历史清理工具：
   ```bash
   # 使用 BFG Repo-Cleaner 清理历史
   # https://rtyley.github.io/bfg-repo-cleaner/
   
   # 或使用 git-filter-repo
   # https://github.com/newren/git-filter-repo
   ```

### 推荐的 Git Hooks

创建 `.git/hooks/pre-commit`：
```bash
#!/bin/bash
# 检查是否包含可疑的 API Key 模式
if git diff --cached | grep -i "apikey.*[a-zA-Z0-9]\{20,\}"; then
    echo "⚠️  WARNING: 检测到可能的 API Key，请检查！"
    exit 1
fi
```

## 📝 安全的配置管理建议

将来如果需要保存测试配置：
1. 创建 `settings.example.json` 作为模板
2. 将真实配置放在 `settings.local.json` 并加入 .gitignore
3. 在 README 中说明如何复制模板文件

## ✅ 当前状态

- DEFAULT_SETTINGS.apiKey = "" (空字符串)
- 用户必须在设置页配置自己的 key
- 所有打包文件已在 .gitignore 中排除
