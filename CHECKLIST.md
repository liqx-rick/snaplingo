# 🔍 SnapLingo AI 快速检查清单

按顺序执行以下步骤，每完成一步打钩 ✅

## ⚠️ Edge 用户特别提示

如果你使用 **Microsoft Edge** 浏览器，**必须先完成以下配置**：

### ☐ Edge 前置步骤：配置跟踪保护
1. 打开 Edge 设置（点击右上角 ... → 设置）
2. 进入"隐私、搜索和服务"
3. 将"跟踪保护"从"严格"改为**"平衡"**
4. 关闭设置页

> 📖 **详细说明**: [EDGE-SETUP.md](EDGE-SETUP.md)
> 
> **为什么需要这一步？** Edge 的严格跟踪保护会阻止扩展访问本地存储，导致无法保存设置和收藏。

---

## Phase 1: 扩展加载检查 (2分钟)

### ☐ 步骤 1: 打开扩展管理页
- Chrome: 在地址栏输入 `chrome://extensions/` 
- Edge: 在地址栏输入 `edge://extensions/`
- 按回车

### ☐ 步骤 2: 确认开发者模式已开启
- 右上角有个"开发者模式"开关
- 确保它是**蓝色/开启**状态

### ☐ 步骤 3: 检查扩展状态
找到 "SnapLingo AI" 扩展，确认：
- ☐ 扩展卡片存在
- ☐ 开关是**开启**状态（蓝色）
- ☐ **没有红色错误提示**

> ❌ 如果有错误：点击"错误"按钮查看详情，然后查看 TROUBLESHOOTING.md

---

## Phase 2: 文件完整性检查 (1分钟)

### ☐ 步骤 4: 验证关键文件存在
在项目目录中，确认以下文件存在：

```
☐ manifest.json
☐ background.js
☐ content-script.js
☐ vendor/vue.global.prod.js  ← 重要！
☐ ui/floating-panel.js
☐ styles/content.css
☐ test.html
```

> ❌ 如果 `vendor/vue.global.prod.js` 不存在：
> ```powershell
> npm run sync:vue
> ```

---

## Phase 3: 功能测试 (3分钟)

### ☐ 步骤 5: 打开测试页面
1. 找到项目目录中的 `test.html`
2. 双击打开（或拖到浏览器）
3. 看到测试页面标题："🧪 SnapLingo AI Extension Test Page"

### ☐ 步骤 6: 打开开发者工具
- 按 **F12** 
- 点击 **Console** 标签

### ☐ 步骤 7: 检查初始化日志
在 Console 中应该看到：
```
☐ 🧪 SnapLingo AI Test Page Loaded
☐ [SnapLingo] Floating panel module loaded successfully.
☐ [SnapLingo] Content script initialized successfully.
```

> ❌ 如果看不到这些日志：
> 1. 刷新页面 (F5)
> 2. 在扩展管理页点击扩展的"重新加载"按钮
> 3. 再次刷新测试页面

### ☐ 步骤 8: 运行诊断脚本
1. 打开 `diagnose.js` 文件
2. 复制**全部**内容 (Ctrl+A, Ctrl+C)
3. 粘贴到 Console (Ctrl+V)
4. 按回车运行

**期望结果：**
```
☐ ✅ Vue 框架: 版本 3.x.x
☐ ✅ 悬浮面板模块: 已加载
☐ ✅ AI译 按钮: 已创建
☐ ✅ 面板容器: 已创建
☐ ✅ CSS 样式: 已加载
☐ ✅ Chrome Extension API: 可用
```

> ❌ 如果有 ❌ 项目：查看错误提示并参考 TROUBLESHOOTING.md

---

## Phase 4: 划词翻译测试 (2分钟)

### ☐ 步骤 9: 测试选中文本
1. 在 test.html 页面中
2. 用鼠标选中 "beautiful" 这个单词
3. Console 应该显示：`📝 Text selected: beautiful`

### ☐ 步骤 10: 检查"AI译"按钮
选中文本后：
- ☐ 文本上方应该出现**绿色的"AI译"按钮**
- ☐ 按钮位置在选中文本附近
- ☐ 鼠标悬停时显示为可点击状态

> ❌ 如果看不到按钮：
> 1. 检查诊断脚本结果
> 2. 刷新页面重试
> 3. 查看 Console 是否有错误

### ☐ 步骤 11: 测试快捷键
1. 选中任意英文文本
2. 按 **Alt + T**
3. 应该出现翻译悬浮窗（带加载动画）

### ☐ 步骤 12: 测试点击按钮
1. 选中任意英文文本
2. 点击出现的**"AI译"按钮**
3. 应该出现翻译悬浮窗

---

## Phase 5: API 配置测试 (2分钟)

### ☐ 步骤 13: 配置 API Key
1. 点击浏览器工具栏的扩展图标
2. 在弹出窗口点击"打开设置"
3. 填写您的 API Key
4. 点击"保存设置"
5. 看到提示："设置已保存。"

### ☐ 步骤 14: 测试翻译功能
1. 回到 test.html
2. 选中 "beautiful"
3. 点击"AI译"或按 Alt+T
4. 等待 2-5 秒
5. 应该看到：
   - ☐ 翻译结果
   - ☐ 词性和解释
   - ☐ [再解释] [例句] [收藏] 按钮

> ❌ 如果显示错误：
> - 检查 API Key 是否正确
> - 检查网络连接
> - 查看悬浮窗中的错误信息

---

## 🎉 完成检查

如果所有步骤都 ✅：**恭喜！扩展工作正常！**

### 下一步：
- 在实际网页测试（Wikipedia、GitHub 等）
- 尝试不同长度的文本
- 测试收藏功能

---

## ⚠️ 仍然有问题？

### 记录以下信息：

1. **哪一步失败了？** 步骤 # _____

2. **Console 中的错误信息：**
   ```
   （粘贴完整错误信息）
   ```

3. **诊断脚本结果：**
   ```
   （粘贴诊断脚本输出）
   ```

4. **浏览器信息：**
   - 浏览器类型和版本：_____________
   - 操作系统：_____________

5. **测试页面：**
   - 在 test.html 测试：是 / 否
   - 在其他网页测试：_____________

📖 **查看详细故障排除**: [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
