# SnapLingo AI 故障排除指南

## 常见错误速查

### 🔴 错误 1: "Tracking Prevention blocked access to storage"

**浏览器**: Microsoft Edge  
**原因**: Edge 的跟踪保护阻止了扩展访问本地存储

**解决方案**:
📖 查看详细配置指南: [EDGE-SETUP.md](EDGE-SETUP.md)

**快速修复**:
1. 打开 Edge 设置 → 隐私、搜索和服务
2. 将**跟踪保护**从**严格**改为**平衡**
3. 重新加载扩展
4. 刷新测试页面

---

### 🔴 错误 2: Vue 模板编译错误

**错误信息**: `Uncaught TypeError: Cannot read properties of null`

**原因**: Vue 模板解析问题（已在最新版本修复）

**解决方案**:
1. 确保使用最新代码
2. 检查 `ui/floating-panel.js` 中关闭按钮使用 `&times;` 而非 `×`
3. 重新加载扩展

---

### 🕐 问题 3: 翻译等待时间过长

**症状**: 点击"AI译"或按 Alt+T 后，一直显示加载状态

**可能原因**:
1. API 端点配置错误
2. API Key 无效
3. 网络连接问题
4. API 服务响应慢
5. 模型名称错误

**诊断步骤**:

#### 步骤 1: 查看控制台日志
1. 按 F12 打开开发者工具
2. 切换到 Console 标签
3. 查找以 `[SnapLingo]` 开头的日志
4. 记录显示的错误信息

应该看到类似日志：
```
[SnapLingo] 发送翻译请求: beautiful...
[SnapLingo Background] 开始翻译: ...
[SnapLingo Background] 使用设置: {endpoint: "...", model: "..."}
[SnapLingo] API 调用开始: ...
[SnapLingo] API 响应收到 (1234ms): 200
[SnapLingo] 翻译成功，耗时: 1234ms
```

#### 步骤 2: 使用 API 测试工具
1. 打开项目目录中的 `api-test.html`
2. 点击"从扩展加载配置"按钮
3. 点击"开始测试"
4. 查看测试结果

**如果测试失败**，说明 API 配置有问题：
- ❌ 端点地址错误 → 检查并更正端点
- ❌ API Key 无效 → 重新获取 API Key
- ❌ 模型名称错误 → 确认模型名称（如 `glm-4-flash`）
- ❌ 请求超时 → 检查网络连接

**如果测试成功但响应时间 > 5秒**：
- 考虑更换更快的模型
- 检查网络连接质量
- 或接受当前响应速度

#### 步骤 3: 检查后台服务工作进程日志
1. 打开 `edge://extensions/`
2. 找到 SnapLingo AI
3. 点击"service worker"链接
4. 查看新打开的开发者工具窗口中的日志

#### 步骤 4: 常见错误修复

**错误: "请求超时（30秒）"**
- 端点地址可能错误
- 尝试 ping 端点域名
- 检查防火墙设置

**错误: "HTTP 401" 或 "HTTP 403"**
- API Key 无效或过期
- 重新获取并配置新的 API Key

**错误: "HTTP 404"**
- 端点 URL 路径错误
- 检查是否少了 `/v4/chat/completions` 等路径

**错误: "HTTP 429"**
- API 调用频率超限
- 等待一段时间后重试
- 检查账户配额

**错误: "HTTP 500" 或 "HTTP 502"**
- API 服务器错误
- 等待服务恢复
- 或联系 API 提供商

---

### 🔧 快速修复建议

#### 如果等待时间 > 10 秒：
1. 打开 `api-test.html` 测试 API
2. 查看 Console 日志确认问题
3. 根据错误信息修改配置
4. 重新测试

#### 默认配置问题：
很多"等待时间过长"是因为使用了默认配置但没有正确填写 API Key。

**请检查**:
1. 打开扩展 popup → 点击"打开设置"
2. 确认 API Key 已填写
3. 确认端点地址正确
4. 确认模型名称正确（注意：不是 `glm-4.7-flash`，而是 `glm-4-flash`）
5. 点击"保存设置"

---

## 问题：按 Alt+T 无反应，看不到"AI译"按钮

### 步骤 1: 检查扩展是否正确加载

1. 打开浏览器扩展管理页：
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`

2. 确认：
   - ✅ SnapLingo AI 扩展显示在列表中
   - ✅ 扩展开关是开启状态（蓝色）
   - ✅ **没有**显示任何错误信息（红色背景的错误提示）

3. 如果有错误信息：
   - 点击"错误"按钮查看详细错误
   - 常见错误：
     - 文件路径错误 → 检查所有文件是否在正确位置
     - 语法错误 → 检查 manifest.json 是否有语法错误

### 步骤 2: 检查测试页面

1. 打开项目目录中的 `test.html` 文件：
   ```
   直接双击打开，或拖到浏览器中
   ```

2. 打开开发者工具（F12），切换到 **Console** 标签

3. 查看日志输出，应该能看到：
   ```
   🧪 SnapLingo AI Test Page Loaded
   [SnapLingo] Floating panel module loaded successfully.
   [SnapLingo] Content script initialized successfully.
   ```

4. 如果看不到这些日志：
   - **刷新页面**（F5）
   - 检查扩展是否启用
   - 检查是否有错误信息

### 步骤 3: 测试功能

在 `test.html` 页面中：

1. **测试选中文本：**
   - 用鼠标选中任意英文文本
   - Console 应该显示：`📝 Text selected: ...`
   - 选中文本上方应该出现绿色的 **"AI译"** 按钮

2. **测试快捷键：**
   - 先选中文本
   - 按 `Alt + T`
   - 应该出现翻译悬浮窗

3. **测试点击按钮：**
   - 选中文本
   - 点击出现的 **"AI译"** 按钮
   - 应该出现翻译悬浮窗

### 步骤 4: 常见问题排查

#### 问题 A: 看不到初始化日志

**可能原因：**
- Content Script 没有注入到页面
- 脚本加载失败

**解决方法：**
1. 打开扩展管理页，点击"重新加载"按钮（刷新图标）
2. 刷新测试页面（F5）
3. 检查扩展目录中是否有以下文件：
   ```
   vendor/vue.global.prod.js
   ui/floating-panel.js
   content-script.js
   styles/content.css
   ```

#### 问题 B: 看到错误 "Vue is not loaded"

**可能原因：**
- `vendor/vue.global.prod.js` 文件缺失或损坏

**解决方法：**
1. 在项目目录运行：
   ```powershell
   npm run sync:vue
   ```
2. 或手动复制：
   ```powershell
   Copy-Item node_modules\vue\dist\vue.global.prod.js vendor\vue.global.prod.js
   ```
3. 重新加载扩展

#### 问题 C: 看到错误 "Floating panel module is not loaded"

**可能原因：**
- `ui/floating-panel.js` 加载失败
- 脚本加载顺序错误

**解决方法：**
1. 检查 `manifest.json` 中的 content_scripts 部分：
   ```json
   "js": [
     "vendor/vue.global.prod.js",    // 必须第一个
     "ui/floating-panel.js",          // 必须第二个
     "content-script.js"              // 必须第三个
   ]
   ```
2. 重新加载扩展

#### 问题 D: 选中文本后没有反应

**检查项：**
1. 打开 Console，选中文本时是否有日志？
2. 是否有 JavaScript 错误？
3. 尝试在不同网页测试（避免使用特殊页面）

**不支持的页面：**
- `chrome://` 或 `edge://` 开头的浏览器内部页面
- `about:` 开头的页面
- 浏览器新标签页

**解决方法：**
- 使用普通网页测试（如 test.html）
- 或访问任意普通网站（如 Wikipedia、GitHub 等）

#### 问题 E: 按 Alt+T 无反应

**检查项：**
1. 是否先选中了文本？（必须先选中）
2. Console 是否有错误？
3. 是否在支持的页面上？

**测试方法：**
1. 在 test.html 页面
2. 选中任意文本
3. 看 Console 是否有日志
4. 按 Alt+T

#### 问题 F: API 调用失败

**检查项：**
1. 是否已配置 API Key？
   - 点击扩展图标（工具栏）
   - 点击"打开设置"
   - 填写 API Key

2. 检查网络连接
3. 检查 API 端点是否正确

### 步骤 5: 收集调试信息

如果以上步骤都无法解决，请收集以下信息：

1. **扩展信息：**
   - 浏览器版本
   - 是否有扩展加载错误

2. **Console 日志：**
   - 打开 test.html
   - F12 打开开发者工具
   - 复制所有 Console 输出

3. **测试结果：**
   - 是否能看到初始化日志？
   - 选中文本后有什么反应？
   - 是否有错误信息？

### 快速诊断清单

```
□ 扩展在管理页中显示为"已启用"
□ 扩展没有显示错误信息
□ 打开 test.html 能看到初始化日志
□ 选中文本后 Console 显示 "Text selected"
□ 选中文本后出现绿色"AI译"按钮
□ 点击"AI译"按钮或按 Alt+T 出现悬浮窗
□ 已在设置中配置 API Key
□ API 调用成功返回翻译结果
```

全部打钩 ✅ = 功能正常！

---

## 高级调试

### 手动检查脚本注入

在任意网页打开 Console，输入：

```javascript
// 检查 Vue
console.log('Vue:', typeof Vue !== 'undefined' ? '✓' : '✗');

// 检查 AIDictFloatingPanel
console.log('Panel:', typeof globalThis.AIDictFloatingPanel !== 'undefined' ? '✓' : '✗');

// 检查按钮
console.log('Button:', document.getElementById('aidict-quick-trigger') ? '✓' : '✗');

// 检查面板容器
console.log('Panel Root:', document.getElementById('aidict-panel-root') ? '✓' : '✗');
```

所有项都应该显示 ✓

### 查看扩展后台日志

1. 打开扩展管理页
2. 找到 SnapLingo AI
3. 点击"service worker"链接（蓝色字）
4. 会打开一个新的开发者工具窗口
5. 查看是否有错误信息

---

还有问题？请提供 Console 的完整输出！
