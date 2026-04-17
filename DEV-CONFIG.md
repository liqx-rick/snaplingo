# 开发配置指南

## 本地开发设置

为了方便开发，项目支持使用本地配置文件保存你的 API Key，而不会被提交到 Git。

### 快速开始

1. **复制示例配置文件**：
   ```bash
   cp utils/storage.local.example.js utils/storage.local.js
   ```

2. **编辑 `utils/storage.local.js`**，填入你的 API Key：
   ```javascript
   export const LOCAL_DEV_SETTINGS = {
     apiKey: "你的私人API Key",
     endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
     model: "glm-4-flash",
     temperature: 0.2
   };
   ```

3. **重新加载扩展**，现在会自动使用你的本地配置。

### 工作原理

- `utils/storage.js` 会尝试导入 `storage.local.js`
- 如果文件存在，使用本地配置覆盖默认设置
- 如果文件不存在，使用空的默认设置（用户需在设置页配置）
- `*.local.js` 已在 `.gitignore` 中排除，不会被提交

### 文件说明

| 文件 | 作用 | 是否提交到 Git |
|------|------|----------------|
| `utils/storage.js` | 生产配置（空 API Key） | ✅ 提交 |
| `utils/storage.local.js` | 你的开发配置（含私人 Key） | ❌ **不提交** |
| `utils/storage.local.example.js` | 配置模板 | ✅ 提交 |

### 验证配置

打开扩展后，按 F12 查看 Console：

```
[SnapLingo] Using local development settings  ✅ 本地配置生效
```

或

```
[SnapLingo] Using default settings (no local config)  ℹ️  使用默认配置
```

### 安全提示

- ✅ `storage.local.js` 已在 `.gitignore` 中，不会被 Git 追踪
- ⚠️ 请勿重命名或修改此文件的扩展名
- ⚠️ 请勿在任何地方分享 `storage.local.js` 的内容
- ✅ 使用 `git status` 确认该文件未被暂存

### 切换到生产模式

如果需要测试生产环境配置（空 API Key）：

```bash
# 临时重命名本地配置
mv utils/storage.local.js utils/storage.local.js.backup

# 测试完成后恢复
mv utils/storage.local.js.backup utils/storage.local.js
```

### 团队协作

其他开发者克隆项目后：

1. 复制 `storage.local.example.js` 为 `storage.local.js`
2. 填入自己的 API Key
3. 开始开发

每个开发者使用自己的 Key，互不干扰。
