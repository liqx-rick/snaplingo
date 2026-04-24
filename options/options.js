import { DEFAULT_SETTINGS, getSettings, saveSettings } from "../utils/storage.js";
import { getModelCandidates, resolveModelId } from "../utils/model.js";

const settingsForm = document.getElementById("settingsForm");
const apiKeyInput = document.getElementById("apiKeyInput");
const apiKeyHint = document.getElementById("apiKeyHint");
const modelSelect = document.getElementById("modelSelect");
const customModelInput = document.getElementById("customModelInput");
const endpointInput = document.getElementById("endpointInput");
const temperatureInput = document.getElementById("temperatureInput");
const resetButton = document.getElementById("resetButton");
const testSpeedButton = document.getElementById("testSpeedButton");
const statusText = document.getElementById("statusText");
const testResultText = document.getElementById("testResultText");
const apiKeyLink = document.getElementById("apiKeyLink");
const apiKeyLinkText = document.getElementById("apiKeyLinkText");
const endpointLabel = document.getElementById("endpointLabel");
const CUSTOM_MODEL_VALUE = "__custom__";
const MODEL_PRESETS = {
  "glm-4-flash": {
    endpoint: "https://www.guangqitech.com/api/translate"
  },
  "Hunyuan-translation": {
    endpoint: "https://api.hunyuan.cloud.tencent.com/v1/chat/completions"
  },
  "阿里 Qwen-MT": {
    endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
  },
  "通用模型DeepSeek": {
    endpoint: "https://api.deepseek.com/chat/completions"
  }
};

const API_KEY_LINKS = {
  "glm-4-flash": {
    url: "https://open.bigmodel.cn/",
    text: "申请智谱 API Key"
  },
  "Hunyuan-translation": {
    url: "https://console.cloud.tencent.com/hunyuan/start",
    text: "申请腾讯混元 API Key"
  },
  "阿里 Qwen-MT": {
    url: "https://dashscope.console.aliyun.com/apiKey",
    text: "申请阿里云 API Key"
  },
  "通用模型DeepSeek": {
    url: "https://platform.deepseek.com/api_keys",
    text: "申请 DeepSeek API Key"
  }
};

const PRESET_MODELS = Array.from(modelSelect.options)
  .map((option) => option.value)
  .filter((value) => value && value !== CUSTOM_MODEL_VALUE);
let currentSettings = normalizeSettings(DEFAULT_SETTINGS);
let activeModel = DEFAULT_SETTINGS.model;

boot();

settingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const selectedModel = modelSelect.value;
  const modelValue = selectedModel === CUSTOM_MODEL_VALUE
    ? customModelInput.value.trim()
    : selectedModel;

  if (!modelValue) {
    statusText.textContent = "请输入自定义模型名称。";
    statusText.style.color = "#dc2626";
    return;
  }

  // GLM-4-Flash 使用硬编码的 API Key，其他模型使用用户输入
  const isGLM4Flash = modelValue === "glm-4-flash";
  const endpointValue = endpointInput.value.trim();
  const apiKeyValue = (isGLM4Flash || isProxyEndpoint(endpointValue)) ? DEFAULT_SETTINGS.apiKey : apiKeyInput.value.trim();

  const modelProfiles = {
    ...currentSettings.modelProfiles,
    [modelValue]: {
      apiKey: apiKeyValue,
      endpoint: endpointValue
    }
  };

  const nextSettings = {
    apiKey: apiKeyValue,
    model: modelValue,
    endpoint: endpointValue,
    temperature: Number.parseFloat(temperatureInput.value || `${DEFAULT_SETTINGS.temperature}`),
    modelProfiles
  };

  try {
    const saved = await saveSettings(nextSettings);
    currentSettings = normalizeSettings(saved);
    activeModel = modelValue;
    statusText.textContent = "设置已保存。";
    statusText.style.color = "#0f766e";
  } catch (error) {
    statusText.textContent = "保存失败：" + error.message;
    statusText.style.color = "#dc2626";
  }
});

resetButton.addEventListener("click", async () => {
  await saveSettings(DEFAULT_SETTINGS);
  currentSettings = normalizeSettings(DEFAULT_SETTINGS);
  fillForm(currentSettings);
  statusText.textContent = "已恢复默认设置。";
});

testSpeedButton.addEventListener("click", async () => {
  const modelValue = getCurrentModelFromForm();
  const requestModel = resolveModelId(modelValue);
  const candidateModels = getModelCandidates(modelValue, endpointInput.value.trim());
  if (!modelValue) {
    showTestResult("error", "请先填写自定义模型名称。");
    return;
  }

  const endpoint = endpointInput.value.trim();
  
  // GLM-4-Flash 使用硬编码的 API Key，其他模型使用用户输入
  const isGLM4Flash = modelValue === "glm-4-flash";
  const apiKey = (isGLM4Flash || isProxyEndpoint(endpoint)) ? DEFAULT_SETTINGS.apiKey : apiKeyInput.value.trim();
  
  if (!endpoint) {
    showTestResult("error", "请先填写接口地址。\n");
    return;
  }
  
  if (!apiKey && !isProxyEndpoint(endpoint)) {
    showTestResult("error", "请先填写 API Key。\n");
    return;
  }

  showTestResult("info", "正在测试中，请稍候...");
  testSpeedButton.disabled = true;

  const start = Date.now();
  const timeout = 30000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    let resolvedModel = requestModel;
    let finalResponse = null;
    let finalData = null;

    for (const modelCandidate of candidateModels.length ? candidateModels : [requestModel]) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
        },
        body: JSON.stringify({
          model: modelCandidate,
          temperature: Number.parseFloat(temperatureInput.value || `${DEFAULT_SETTINGS.temperature}`),
          messages: [
            {
              role: "system",
              content: "You are a bilingual English-Chinese dictionary assistant."
            },
            {
              role: "user",
              content: "Selected word: hello\\nTranslate it into concise Chinese and explain the meaning in Chinese.\\nReturn strict JSON with keys: translation, explanation, examples."
            }
          ]
        }),
        signal: controller.signal
      });

      const { data, text } = await parseResponsePayload(response);
      if (!response.ok) {
        const message = data?.error?.message || data?.message || text || `HTTP ${response.status}`;
        if (isModelNotFoundError(response.status, message) && modelCandidate !== candidateModels[candidateModels.length - 1]) {
          continue;
        }

        clearTimeout(timeoutId);
        const elapsed = Date.now() - start;
        const hint = getProviderHint(endpoint, response.status, message);
        showTestResult(
          "error",
          `测试失败 (${elapsed}ms)\n状态码: ${response.status}\n错误: ${message}${hint ? `\n提示: ${hint}` : ""}`
        );
        return;
      }

      resolvedModel = modelCandidate;
      finalResponse = response;
      finalData = data;
      break;
    }

    clearTimeout(timeoutId);
    const elapsed = Date.now() - start;
    const content = finalData?.choices?.[0]?.message?.content;
    if (!finalResponse || !content) {
      showTestResult("error", `测试失败 (${elapsed}ms)\nAPI 返回内容为空或格式不兼容。`);
      return;
    }

    const speedHint = elapsed > 5000
      ? "响应较慢，建议检查网络或更换更快模型。"
      : "响应速度正常。";
    
    // 显示模型名称，默认模型显示友好名称
    const displayModelName = resolvedModel === "glm-4-flash" || modelValue === "glm-4-flash"
      ? "默认模型"
      : (resolvedModel !== modelValue ? resolvedModel : modelValue);
    
    const modelTip = `请求模型: ${displayModelName}`;
    showTestResult("success", `测试成功 (${elapsed}ms)\n${modelTip}\n${speedHint}`);
  } catch (error) {
    clearTimeout(timeoutId);
    const elapsed = Date.now() - start;
    if (error.name === "AbortError") {
      showTestResult("error", `测试超时 (${elapsed}ms)\n请求超过 ${timeout / 1000} 秒未完成。`);
    } else {
      showTestResult("error", `测试失败 (${elapsed}ms)\n${error.message}`);
    }
  } finally {
    testSpeedButton.disabled = false;
  }
});

modelSelect.addEventListener("change", () => {
  persistActiveDraft();
  toggleCustomModelInput(modelSelect.value === CUSTOM_MODEL_VALUE);
  if (modelSelect.value !== CUSTOM_MODEL_VALUE) {
    activeModel = modelSelect.value;
    applyModelProfile(activeModel);
    toggleApiKeyInput(activeModel); // 根据模型切换 API Key 输入状态
    updateApiKeyLink(activeModel); // 更新 API Key 申请链接
    updateEndpointPlaceholder(activeModel); // 更新接口地址 placeholder
    return;
  }

  // 切换到自定义模型时，隐藏 API 链接并清空接口地址
  updateApiKeyLink(""); // 隐藏 API Key 申请链接
  toggleApiKeyInput(""); // 启用 API Key 输入
  updateEndpointPlaceholder(""); // 清空接口地址 placeholder
  
  const customModel = customModelInput.value.trim();
  if (customModel) {
    // 如果已有自定义模型名，加载其配置（如果有保存的）
    activeModel = customModel;
    const profile = currentSettings.modelProfiles[customModel] || {};
    apiKeyInput.value = profile.apiKey || "";
    endpointInput.value = profile.endpoint || "";
  } else {
    // 如果没有输入，清空所有字段
    apiKeyInput.value = "";
    endpointInput.value = "";
  }
});

customModelInput.addEventListener("blur", () => {
  const typedModel = customModelInput.value.trim();
  if (!typedModel) {
    toggleApiKeyInput(""); // 清空时启用输入
    updateApiKeyLink(""); // 清空时隐藏链接
    updateEndpointPlaceholder(""); // 清空 placeholder
    apiKeyInput.value = ""; // 清空 API Key
    endpointInput.value = ""; // 清空接口地址
    return;
  }
  
  activeModel = typedModel;
  toggleApiKeyInput(typedModel); // 根据模型切换 API Key 输入状态
  updateApiKeyLink(typedModel); // 更新 API Key 申请链接（自定义模型会隐藏）
  updateEndpointPlaceholder(typedModel); // 更新 placeholder（自定义模型为空）
  
  // 加载保存的配置（如果有）
  const profile = currentSettings.modelProfiles[typedModel] || {};
  apiKeyInput.value = profile.apiKey || "";
  endpointInput.value = profile.endpoint || "";
});

async function boot() {
  const settings = await getSettings();
  currentSettings = normalizeSettings(settings);
  fillForm(currentSettings);
}

const LEGACY_ENDPOINTS = {
  "https://api.hunyuan.tencent.com/v1/chat/completions": "https://api.hunyuan.cloud.tencent.com/v1/chat/completions"
};

function fillForm(settings) {
  const currentModel = settings.model || DEFAULT_SETTINGS.model;
  
  if (PRESET_MODELS.includes(currentModel)) {
    modelSelect.value = currentModel;
    customModelInput.value = "";
    toggleCustomModelInput(false);
  } else {
    modelSelect.value = CUSTOM_MODEL_VALUE;
    customModelInput.value = currentModel;
    toggleCustomModelInput(true);
  }
  activeModel = currentModel;
  
  // 为预设模型和自定义模型使用不同的逻辑
  if (PRESET_MODELS.includes(currentModel)) {
    applyModelProfile(currentModel, {
      fallbackApiKey: settings.apiKey || "",
      fallbackEndpoint: settings.endpoint || DEFAULT_SETTINGS.endpoint
    });
  } else {
    // 自定义模型：只加载保存的配置，不使用默认值
    const profile = currentSettings.modelProfiles[currentModel] || {};
    apiKeyInput.value = profile.apiKey || "";
    endpointInput.value = profile.endpoint || "";
  }
  
  toggleApiKeyInput(currentModel); // 根据模型设置 API Key 输入框状态
  updateApiKeyLink(currentModel); // 更新 API Key 申请链接
  updateEndpointPlaceholder(currentModel); // 更新接口地址 placeholder
  temperatureInput.value = `${settings.temperature ?? DEFAULT_SETTINGS.temperature}`;
}

function toggleCustomModelInput(show) {
  customModelInput.classList.toggle("is-hidden", !show);
}

function toggleApiKeyInput(modelName) {
  const isGLM4Flash = modelName === "glm-4-flash";
  const endpoint = endpointInput.value.trim();
  const disableApiKey = isGLM4Flash || isProxyEndpoint(endpoint);
  
  if (disableApiKey) {
    // Proxy endpoint or GLM-4-Flash default mode does not require client-side API key.
    apiKeyInput.disabled = true;
    apiKeyInput.readOnly = true;
    apiKeyInput.style.backgroundColor = "#f3f4f6";
    apiKeyInput.style.cursor = "not-allowed";
    apiKeyInput.value = DEFAULT_SETTINGS.apiKey;
    apiKeyHint.textContent = isProxyEndpoint(endpoint) ? "(代理模式无需填写)" : "(系统默认)";
  } else {
    // 其他模型允许用户输入
    apiKeyInput.disabled = false;
    apiKeyInput.readOnly = false;
    apiKeyInput.style.backgroundColor = "";
    apiKeyInput.style.cursor = "";
    apiKeyHint.textContent = "";
  }
}

function updateApiKeyLink(modelName) {
  if (isProxyEndpoint(endpointInput.value.trim())) {
    apiKeyLink.classList.add("is-hidden");
    return;
  }

  // GLM-4-Flash 使用硬编码的 API Key，不显示申请链接
  if (modelName === "glm-4-flash" || !modelName) {
    apiKeyLink.classList.add("is-hidden");
    return;
  }
  
  // 查找对应的 API Key 申请链接
  const linkConfig = API_KEY_LINKS[modelName];
  
  if (linkConfig) {
    apiKeyLink.href = linkConfig.url;
    apiKeyLinkText.textContent = linkConfig.text;
    apiKeyLink.classList.remove("is-hidden");
  } else {
    // 自定义模型或未配置的模型不显示链接
    apiKeyLink.classList.add("is-hidden");
  }
}

function updateEndpointPlaceholder(modelName) {
  // 默认模型隐藏接口地址字段
  if (modelName === "glm-4-flash") {
    endpointLabel.classList.add("is-hidden");
    endpointInput.placeholder = "";
    return;
  }
  
  // 其他模型显示接口地址字段
  endpointLabel.classList.remove("is-hidden");
  
  // 预设模型显示对应的接口地址作为 placeholder
  if (modelName && MODEL_PRESETS[modelName]) {
    endpointInput.placeholder = MODEL_PRESETS[modelName].endpoint;
  } else {
    // 自定义模型或空值时清空 placeholder
    endpointInput.placeholder = "";
  }
}

function isProxyEndpoint(endpoint) {
  const normalized = String(endpoint || "").toLowerCase();
  return normalized.includes("guangqitech.com") && normalized.includes("/api/translate");
}

function getCurrentModelFromForm() {
  if (modelSelect.value === CUSTOM_MODEL_VALUE) {
    return customModelInput.value.trim();
  }
  return modelSelect.value;
}

function normalizeSettings(settings) {
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    modelProfiles: isPlainObject(settings?.modelProfiles) ? settings.modelProfiles : {}
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function persistActiveDraft() {
  if (!activeModel) {
    return;
  }

  // GLM-4-Flash 使用硬编码的 API Key，其他模型使用用户输入
  const isGLM4Flash = activeModel === "glm-4-flash";
  const endpoint = endpointInput.value.trim();
  currentSettings.modelProfiles[activeModel] = {
    apiKey: (isGLM4Flash || isProxyEndpoint(endpoint)) ? DEFAULT_SETTINGS.apiKey : apiKeyInput.value.trim(),
    endpoint
  };
}

function applyModelProfile(modelName, fallback = {}) {
  const profile = currentSettings.modelProfiles[modelName] || {};
  const preset = MODEL_PRESETS[modelName] || {};
  
  // GLM-4-Flash 使用硬编码的 API Key，其他模型使用用户配置
  const isGLM4Flash = modelName === "glm-4-flash";
  const rawEndpoint = profile.endpoint ?? preset.endpoint ?? fallback.fallbackEndpoint ?? DEFAULT_SETTINGS.endpoint;
  const nextEndpoint = LEGACY_ENDPOINTS[rawEndpoint] || rawEndpoint;
  const nextApiKey = isGLM4Flash 
    ? DEFAULT_SETTINGS.apiKey 
    : (isProxyEndpoint(nextEndpoint) ? DEFAULT_SETTINGS.apiKey : (profile.apiKey ?? fallback.fallbackApiKey ?? ""));

  apiKeyInput.value = nextApiKey;
  endpointInput.value = nextEndpoint;
}

function showTestResult(type, message) {
  testResultText.className = `settings-test-result ${type}`;
  testResultText.textContent = message;
}

function isModelNotFoundError(status, message) {
  if (status !== 400 && status !== 404) {
    return false;
  }

  const normalized = String(message || "").toLowerCase();
  return normalized.includes("模型不存在") || normalized.includes("model") && normalized.includes("not exist");
}

function getProviderHint(endpoint, status, message) {
  // 暂无特殊提示
  return "";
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
