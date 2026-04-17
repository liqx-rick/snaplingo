/**
 * 独立测试脚本 - 直接调用 API 测试单词解析
 * 
 * 使用方法：
 * 1. 设置环境变量或直接修改下面的配置
 * 2. 运行: node test-word.js
 */

// ========== 配置区域 ==========
const CONFIG = {
  // API 配置 - 请根据实际情况修改
  apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE",
  endpoint: process.env.API_ENDPOINT || "https://api.deepseek.com/v1/chat/completions",
  model: process.env.API_MODEL || "deepseek-chat",
  temperature: 0.2,
  
  // 测试单词
  testWord: "snowed"
};

// ========== 简化提示词 ==========
const prompt = {
  system: "You are a bilingual English-Chinese dictionary assistant.",
  user: `Analyze the word: ${CONFIG.testWord}`
};

// ========== API 调用函数 ==========
async function testWordAnalysis() {
  console.log("========================================");
  console.log("开始测试单词解析");
  console.log("========================================");
  console.log("配置信息:");
  console.log("  - 端点:", CONFIG.endpoint);
  console.log("  - 模型:", CONFIG.model);
  console.log("  - 测试单词:", CONFIG.testWord);
  console.log("  - API Key:", CONFIG.apiKey ? `${CONFIG.apiKey.substring(0, 10)}...` : "未设置");
  console.log("========================================\n");

  if (!CONFIG.apiKey || CONFIG.apiKey === "YOUR_API_KEY_HERE") {
    console.error("错误: 请先设置 API Key!");
    console.log("\n设置方法:");
    console.log("  1. 修改脚本中的 apiKey 值");
    console.log("  2. 或设置环境变量: set API_KEY=your_key_here (Windows) 或 export API_KEY=your_key_here (Linux/Mac)");
    process.exit(1);
  }

  console.log("提示词内容:");
  console.log("  System:", prompt.system);
  console.log("  User:", prompt.user);
  console.log("\n");

  try {
    console.log("正在调用 API...\n");
    const startTime = Date.now();

    const response = await fetch(CONFIG.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${CONFIG.apiKey}`
      },
      body: JSON.stringify({
        model: CONFIG.model,
        temperature: CONFIG.temperature,
        messages: [
          {
            role: "system",
            content: prompt.system
          },
          {
            role: "user",
            content: prompt.user
          }
        ]
      })
    });

    const elapsed = Date.now() - startTime;
    console.log(`API 响应状态: ${response.status} (耗时: ${elapsed}ms)`);
    console.log("========================================\n");

    const data = await response.json();

    if (!response.ok) {
      console.error("API 错误:");
      console.error(JSON.stringify(data, null, 2));
      process.exit(1);
    }

    console.log("原始响应数据:");
    console.log(JSON.stringify(data, null, 2));
    console.log("\n========================================\n");

    // 提取内容
    const content = data.choices?.[0]?.message?.content;
    if (content) {
      console.log("AI 返回的内容:");
      console.log("========================================");
      console.log(content);
      console.log("========================================\n");

      // 尝试解析为 JSON
      console.log("尝试解析为 JSON...");
      try {
        const parsed = JSON.parse(content);
        console.log("✓ JSON 解析成功!");
        console.log("\n结构化数据:");
        console.log(JSON.stringify(parsed, null, 2));
      } catch (e) {
        console.log("✗ JSON 解析失败 - 返回的是纯文本格式");
        console.log("错误:", e.message);
      }
    } else {
      console.log("警告: 未找到返回内容");
    }

    console.log("\n========================================");
    console.log("测试完成!");
    console.log("========================================");

  } catch (error) {
    console.error("\n错误:");
    console.error(error.message);
    if (error.cause) {
      console.error("原因:", error.cause);
    }
    process.exit(1);
  }
}

// ========== 执行测试 ==========
testWordAnalysis();
