import { getModelCandidates } from "./model.js";

export async function callChatCompletion({ settings, prompt }) {
  const startTime = Date.now();
  const timeout = 30000; // 30秒超时
  const candidateModels = getModelCandidates(settings.model, settings.endpoint);
  const requestModel = candidateModels[0] || "";
  
  console.log('[SnapLingo] API 调用开始:', {
    endpoint: settings.endpoint,
    model: requestModel,
    textType: prompt.user.substring(0, 50)
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    let lastFailure = null;

    for (const model of candidateModels) {
      const headers = {
        "Content-Type": "application/json"
      };
      if (settings.apiKey) {
        headers.Authorization = `Bearer ${settings.apiKey}`;
      }

      const response = await fetch(settings.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature: settings.temperature,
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
        }),
        signal: controller.signal
      });

      const elapsed = Date.now() - startTime;
      console.log(`[SnapLingo] API 响应收到 (${elapsed}ms):`, response.status, "model:", model);
      const { data, text } = await parseResponsePayload(response);

      if (!response.ok) {
        const message = data?.error?.message || data?.message || text || `HTTP ${response.status}`;
        lastFailure = { message, status: response.status };

        if (isModelNotFoundError(response.status, message) && model !== candidateModels[candidateModels.length - 1]) {
          console.warn("[SnapLingo] 模型不可用，尝试下一个候选模型:", model);
          continue;
        }

        console.error("[SnapLingo] API 错误:", message);
        throw new Error(`API 调用失败: ${message}`);
      }

      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        console.error("[SnapLingo] API 返回数据无效:", data);
        throw new Error("API 未返回翻译内容。请检查模型配置。");
      }

      clearTimeout(timeoutId);
      console.log("[SnapLingo] 翻译成功，模型:", model, "耗时:", elapsed + "ms");

      if (Array.isArray(content)) {
        return content.map((item) => item?.text || "").join("\n").trim();
      }

      return String(content).trim();
    }

    const finalMessage = lastFailure?.message || "未知错误";
    throw new Error(`API 调用失败: ${finalMessage}`);
  } catch (error) {
    clearTimeout(timeoutId);
    const elapsed = Date.now() - startTime;
    
    if (error.name === 'AbortError') {
      console.error(`[SnapLingo] API 请求超时 (${elapsed}ms)`);
      throw new Error(`请求超时（${timeout/1000}秒）。请检查网络连接和 API 端点设置。`);
    }
    
    console.error('[SnapLingo] API 调用失败:', error);
    throw error;
  }
}

function isModelNotFoundError(status, message) {
  if (status !== 400 && status !== 404) {
    return false;
  }

  const normalized = String(message || "").toLowerCase();
  return normalized.includes("模型不存在") || normalized.includes("model") && normalized.includes("not exist");
}

async function parseResponsePayload(response) {
  const text = await response.text();
  if (!text) {
    return { data: {}, text: "" };
  }

  try {
    return { data: JSON.parse(text), text };
  } catch (error) {
    return { data: {}, text };
  }
}
