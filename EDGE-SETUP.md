# Edge 浏览器配置指南

## 问题：Tracking Prevention blocked access to storage

如果你在 Microsoft Edge 浏览器中看到此错误，这是因为 Edge 的**跟踪保护**功能阻止了扩展访问本地存储。

---

## 解决方案 1: 禁用跟踪保护（推荐用于开发测试）

### 步骤 1: 打开 Edge 设置
1. 点击浏览器右上角的 **...** (更多) 按钮
2. 选择 **设置**

### 步骤 2: 进入隐私设置
1. 在左侧菜单点击 **隐私、搜索和服务**
2. 找到 **跟踪保护** 部分

### 步骤 3: 调整跟踪保护级别
有两个选项：

#### 选项 A: 降低保护级别（临时）
- 将 **跟踪保护** 从 **严格** 改为 **平衡**
- 或选择 **基本**

#### 选项 B: 添加例外（推荐）
1. 向下滚动到 **例外** 部分
2. 点击 **添加站点**
3. 输入你要测试的网站（如 `file://` 或 `https://example.com`）
4. 点击 **添加**

---

## 解决方案 2: 使用 Chrome 浏览器测试

如果你只是想快速测试扩展功能，可以：

1. 下载并安装 Google Chrome
2. 在 Chrome 中加载扩展：`chrome://extensions/`
3. Chrome 默认不会阻止扩展的 storage 访问

---

## 解决方案 3: 修改扩展权限（高级）

### 方法：使用 unlimitedStorage 权限

1. 打开 `manifest.json`
2. 在 `permissions` 数组中添加：
   ```json
   "permissions": [
     "storage",
     "tabs",
     "unlimitedStorage"
   ]
   ```
3. 重新加载扩展

**注意**：这可能不完全解决 Edge 跟踪保护的问题。

---

## 验证配置是否生效

### 测试步骤：

1. **调整跟踪保护设置后**
2. 关闭所有测试页面
3. 在扩展管理页重新加载扩展
4. 打开新的 `test.html` 页面
5. 按 F12 打开开发者工具
6. 查看 Console

**成功标志：**
- ❌ 不再看到 "Tracking Prevention blocked" 错误
- ✅ 看到 "[SnapLingo] Content script initialized successfully."
- ✅ 选中文本后能看到"AI译"按钮

---

## 推荐配置（开发环境）

### Edge 浏览器：
```
跟踪保护: 平衡
InPrivate 浏览器中的跟踪保护: 平衡
```

### Chrome 浏览器：
```
默认设置即可
```

---

## 常见问题

### Q1: 为什么 Chrome 不会遇到这个问题？
A: Chrome 的隐私保护机制对扩展更宽松，默认允许扩展访问 storage API。

### Q2: 禁用跟踪保护安全吗？
A: 对于开发测试是可以的。但在日常浏览时，建议保持**平衡**或**严格**模式以保护隐私。

### Q3: 能否让扩展在严格模式下工作？
A: 目前扩展使用 `chrome.storage.local` API，Edge 的严格跟踪保护会阻止它。可以：
- 使用 IndexedDB 替代（需要重构代码）
- 使用服务端存储（需要后端）
- 添加站点例外

### Q4: 我的设置会丢失吗？
A: **不会**。我已经在代码中添加了错误处理：
- 如果 storage 被阻止，扩展会使用默认设置
- 一旦允许访问，设置会自动保存

---

## 快速检查命令

在浏览器 Console 中运行：

```javascript
// 检查 storage API 是否可用
chrome.storage.local.get(null, (result) => {
  if (chrome.runtime.lastError) {
    console.error('❌ Storage blocked:', chrome.runtime.lastError);
  } else {
    console.log('✅ Storage accessible:', result);
  }
});
```

---

## 总结

**最简单的解决方法**：
1. 在 Edge 设置中将跟踪保护改为 **平衡**
2. 重新加载扩展
3. 刷新测试页面

**或者**：
- 使用 Google Chrome 测试
