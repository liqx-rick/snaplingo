# 单词解析测试脚本使用说明

## 目的
这些脚本用于独立测试 AI 模型对单词的原始输出，不依赖浏览器扩展环境。

## 文件说明

- **test-word.js** - Node.js 版本（需要 Node.js 18+ 环境）
- **test-word.ps1** - PowerShell 版本（Windows 推荐）

## 使用方法

### 方法一：使用 PowerShell 脚本（推荐 Windows 用户）

1. **获取 API Key**
   - 从 [DeepSeek 官网](https://platform.deepseek.com/) 获取 API Key
   - 或从浏览器扩展的选项页面复制您当前使用的 API Key

2. **修改脚本配置**
   - 用文本编辑器打开 `test-word.ps1`
   - 找到第 10 行：`$API_KEY = "YOUR_API_KEY_HERE"`
   - 替换为您的实际 API Key

3. **运行测试**
   ```powershell
   # 在 PowerShell 中执行
   cd c:\dev\snaplingo
   .\test-word.ps1
   ```

4. **如果遇到执行策略限制**
   ```powershell
   # 临时允许执行
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   .\test-word.ps1
   ```

### 方法二：使用 Node.js 脚本

1. **确保安装 Node.js**
   ```bash
   node --version  # 应该显示 v18 或更高版本
   ```

2. **修改脚本配置**
   - 打开 `test-word.js`
   - 找到第 11 行：`apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE"`
   - 替换为您的实际 API Key

3. **运行测试**
   ```bash
   cd c:\dev\snaplingo
   node test-word.js
   ```

4. **或使用环境变量**
   ```powershell
   # PowerShell
   $env:API_KEY="your_api_key_here"
   node test-word.js
   ```

## 配置选项

两个脚本都支持以下配置：

```javascript
// test-word.js
const CONFIG = {
  apiKey: "YOUR_API_KEY",                                    // 必填
  endpoint: "https://api.deepseek.com/v1/chat/completions", // DeepSeek API 端点
  model: "deepseek-chat",                                    // 模型名称
  temperature: 0.2,                                          // 温度参数
  testWord: "snowed"                                         // 要测试的单词
};
```

```powershell
# test-word.ps1
$API_KEY = "YOUR_API_KEY_HERE"
$API_ENDPOINT = "https://api.deepseek.com/v1/chat/completions"
$API_MODEL = "deepseek-chat"
$TEMPERATURE = 0.2
$TEST_WORD = "snowed"
```

## 输出说明

脚本会依次输出：

1. **配置信息** - 显示使用的端点、模型等
2. **提示词内容** - 显示发送给 AI 的 system 和 user 消息
3. **API 响应状态** - HTTP 状态码和响应时间
4. **原始响应数据** - 完整的 API 返回 JSON
5. **AI 返回内容** - 提取的文本内容
6. **JSON 解析结果** - 如果内容是 JSON 格式，会尝试解析并显示结构化数据

## 测试不同单词

修改配置中的 `testWord` 或 `$TEST_WORD` 变量即可：

**test-word.js:**
```javascript
testWord: "experience"  // 改为其他单词
```

**test-word.ps1:**
```powershell
$TEST_WORD = "experience"  # 改为其他单词
```

## 常见问题

### 1. "未设置 API Key" 错误
- 确保已正确替换脚本中的 API Key
- API Key 不应该是 "YOUR_API_KEY_HERE"

### 2. "401 Unauthorized" 错误
- API Key 可能不正确或已过期
- 检查 API Key 是否从扩展选项页面正确复制

### 3. "模型不存在" 错误
- 检查模型名称是否正确
- DeepSeek 常用模型：`deepseek-chat`, `deepseek-coder`
- 其他平台常见模型：`glm-4-flash`, `gpt-3.5-turbo`, `gpt-4` 等

### 4. JSON 解析失败
- 这是正常现象，说明模型返回的是纯文本而不是 JSON
- 这正是测试的目的 - 查看没有详细提示词时的原始输出

## 下一步

测试完成后，根据输出结果：
- 如果输出是 JSON 格式且结构合理，可以调整提示词
- 如果输出是纯文本，需要在提示词中明确要求返回 JSON 格式
- 比较不同提示词版本的输出差异
