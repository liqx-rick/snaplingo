const MODEL_ALIASES = {
  "Hunyuan-translation": "hunyuan-translation",
  "hunyuan-translation": "hunyuan-translation",
  "通用模型DeepSeek": "deepseek-chat",
  "deepseek": "deepseek-chat",
  "deepseek-chat": "deepseek-chat",
  "阿里 Qwen-MT": "qwen-plus",
  "qwen-mt": "qwen-plus",
  "qwen-mt-turbo": "qwen-plus"
};

const TENCENT_FALLBACK_MODELS = [
  "hunyuan-translation",
  "hunyuan-translation-lite",
  "hunyuan-turbos-latest"
];

export function resolveModelId(modelName) {
  const normalized = String(modelName || "").trim();
  if (!normalized) {
    return "";
  }

  return MODEL_ALIASES[normalized] || normalized;
}

export function getModelCandidates(modelName, endpoint) {
  const primary = resolveModelId(modelName);
  if (!primary) {
    return [];
  }

  const candidates = [primary];
  if (isTencentHunyuanEndpoint(endpoint) && TENCENT_FALLBACK_MODELS.includes(primary)) {
    for (const fallbackModel of TENCENT_FALLBACK_MODELS) {
      if (!candidates.includes(fallbackModel)) {
        candidates.push(fallbackModel);
      }
    }
  }

  return candidates;
}

function isTencentHunyuanEndpoint(endpoint) {
  return String(endpoint || "").includes("api.hunyuan.cloud.tencent.com");
}
