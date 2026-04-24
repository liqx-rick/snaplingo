import { callChatCompletion } from "./utils/api.js";
import {
  DEFAULT_SETTINGS,
  FAVORITES_LIMIT,
  STORAGE_KEYS,
  getSettings,
  getFavorites,
  saveFavorites,
  initializeStorage,
  addHistory
} from "./utils/storage.js";
import {
  buildPromptForAction,
  detectTextType,
  normalizeModelResult
} from "./prompts/index.js";

chrome.runtime.onInstalled.addListener(async () => {
  await initializeStorage();
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "translate-selection") {
    return;
  }

  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!activeTab?.id) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(activeTab.id, { type: "RUN_SHORTCUT_TRANSLATION" });
  } catch (error) {
    console.warn("Unable to trigger translation from shortcut.", error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message?.type) {
    return false;
  }

  if (message.type === "TRANSLATE_TEXT") {
    handleTranslate(message.payload)
      .then((result) => sendResponse({ ok: true, data: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message || "Translation failed." }));
    return true;
  }

  if (message.type === "TOGGLE_FAVORITE") {
    toggleFavorite(message.payload)
      .then((result) => sendResponse({ ok: true, data: result }))
      .catch((error) => sendResponse({ ok: false, error: error.message || "Favorite update failed." }));
    return true;
  }

  return false;
});

async function handleTranslate(payload) {
  const text = (payload?.text || "").trim();

  if (!text) {
    throw new Error("没有选中文本");
  }

  console.log('[SnapLingo Background] 开始翻译:', {
    text: text.substring(0, 30) + (text.length > 30 ? '...' : ''),
    length: text.length
  });

  const settings = await getSettings();
  console.log('[SnapLingo Background] 使用设置:', {
    endpoint: settings.endpoint,
    model: settings.model,
    hasApiKey: !!settings.apiKey
  });
  
  ensureApiKey(settings);

  const textType = payload?.textType || detectTextType(text);
  console.log('[SnapLingo Background] 文本类型:', textType);
  
  const prompt = buildPromptForAction({ action: "translate", text, textType });
  
  try {
    const raw = await callChatCompletion({ settings, prompt });
    const normalized = normalizeModelResult(raw, textType, text);
    const favorites = await getFavorites();
    const favoriteId = buildFavoriteId(text, textType);

    console.log('[SnapLingo Background] 翻译完成');
    
    const result = {
      ...normalized,
      sourceText: text,
      textType,
      model: settings.model || DEFAULT_SETTINGS.model,
      isFavorite: favorites.some((item) => item.id === favoriteId)
    };

    // 保存到历史记录
    try {
      await addHistory({
        id: `history_${Date.now()}`,
        sourceText: text,
        textType,
        translation: normalized.translation || "",
        explanation: normalized.explanation || "",
        examples: normalized.examples || [],
        phrases: normalized.phrases || [],
        model: settings.model || DEFAULT_SETTINGS.model,
        createdAt: new Date().toISOString(),
        isFavorite: result.isFavorite
      });
    } catch (historyError) {
      console.warn('[SnapLingo Background] 保存历史记录失败:', historyError);
      // 不影响翻译结果的返回
    }
    
    return result;
  } catch (error) {
    console.error('[SnapLingo Background] 翻译失败:', error);
    throw error;
  }
}

async function toggleFavorite(payload) {
  const text = (payload?.text || "").trim();
  const translation = (payload?.translation || "").trim();
  const explanation = (payload?.explanation || "").trim();

  // 对于单词类型，主要内容在 explanation 中；对于句子和长文本，主要内容在 translation 中
  if (!text || (!translation && !explanation)) {
    throw new Error("Nothing to favorite yet.");
  }

  const textType = payload?.textType || detectTextType(text);
  const favoriteId = buildFavoriteId(text, textType);
  const favorites = await getFavorites();
  const existingIndex = favorites.findIndex((item) => item.id === favoriteId);

  if (existingIndex >= 0) {
    favorites.splice(existingIndex, 1);
    await saveFavorites(favorites);
    return { isFavorite: false, favoritesCount: favorites.length };
  }

  const nextFavorites = [
    {
      id: favoriteId,
      text,
      textType,
      translation,
      explanation,
      createdAt: new Date().toISOString()
    },
    ...favorites
  ].slice(0, FAVORITES_LIMIT);

  await saveFavorites(nextFavorites);
  return { isFavorite: true, favoritesCount: nextFavorites.length };
}

function ensureApiKey(settings) {
  const endpoint = String(settings?.endpoint || "").toLowerCase();
  const isProxyEndpoint = endpoint.includes("/api/translate") && endpoint.includes("guangqitech.com");

  if (!settings?.apiKey && !isProxyEndpoint) {
    throw new Error("API Key 未配置。请先在插件设置页填写 API Key。");
  }
}

function buildFavoriteId(text, textType) {
  return `${textType}:${text.toLowerCase()}`;
}
