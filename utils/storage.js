export const STORAGE_KEYS = {
  settings: "settings",
  favorites: "favorites",
  history: "history"
};

export const FAVORITES_LIMIT = 200;
export const HISTORY_LIMIT = 100;

// Default settings - apiKey is intentionally empty here.
// The real default key is injected at runtime from storage.local.js (excluded from git).
const DEFAULT_SETTINGS = {
  apiKey: "",
  endpoint: "https://www.guangqitech.com/api/translate",
  model: "glm-4-flash",
  temperature: 0.2
};

// Load local development settings without top-level await
const localSettingsReady = import('./storage.local.js')
  .then((localModule) => {
    if (localModule?.LOCAL_DEV_SETTINGS) {
      Object.assign(DEFAULT_SETTINGS, localModule.LOCAL_DEV_SETTINGS);
      console.log('[SnapLingo] Using local development settings');
    }
  })
  .catch(() => {
    // storage.local.js doesn't exist, use default settings
    console.log('[SnapLingo] Using default settings (no local config)');
  });

export { DEFAULT_SETTINGS };

function normalizeSettingsWithFallback(settings = {}) {
  const merged = {
    ...DEFAULT_SETTINGS,
    ...settings
  };

  // If stored apiKey is empty, always fall back to the built-in default key.
  if (!merged.apiKey) {
    merged.apiKey = DEFAULT_SETTINGS.apiKey;
  }

  return merged;
}

export async function initializeStorage() {
  try {
    await localSettingsReady;
    const current = await chrome.storage.local.get([STORAGE_KEYS.settings, STORAGE_KEYS.favorites, STORAGE_KEYS.history]);

    if (!current[STORAGE_KEYS.settings]) {
      await chrome.storage.local.set({ [STORAGE_KEYS.settings]: DEFAULT_SETTINGS });
    } else {
      const normalizedSettings = normalizeSettingsWithFallback(current[STORAGE_KEYS.settings]);
      const shouldMigrateApiKey = !current[STORAGE_KEYS.settings]?.apiKey && !!normalizedSettings.apiKey;
      if (shouldMigrateApiKey) {
        await chrome.storage.local.set({ [STORAGE_KEYS.settings]: normalizedSettings });
      }
    }

    if (!Array.isArray(current[STORAGE_KEYS.favorites])) {
      await chrome.storage.local.set({ [STORAGE_KEYS.favorites]: [] });
    }

    if (!Array.isArray(current[STORAGE_KEYS.history])) {
      await chrome.storage.local.set({ [STORAGE_KEYS.history]: [] });
    }
  } catch (error) {
    console.error('[SnapLingo] Storage initialization failed:', error);
    // Tracking prevention might block storage access
    // Extension will use default settings in this case
  }
}

export async function getSettings() {
  try {
    await localSettingsReady;
    const result = await chrome.storage.local.get(STORAGE_KEYS.settings);
    return normalizeSettingsWithFallback(result[STORAGE_KEYS.settings] || {});
  } catch (error) {
    console.warn('[SnapLingo] Failed to get settings from storage:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings) {
  await localSettingsReady;
  const nextSettings = {
    ...DEFAULT_SETTINGS,
    ...settings
  };
  try {
    await chrome.storage.local.set({ [STORAGE_KEYS.settings]: nextSettings });
  } catch (error) {
    console.error('[SnapLingo] Failed to save settings:', error);
    throw new Error('无法保存设置。请检查浏览器的跟踪保护设置。');
  }
  return nextSettings;
}

export async function getFavorites() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.favorites);
    return Array.isArray(result[STORAGE_KEYS.favorites]) ? result[STORAGE_KEYS.favorites] : [];
  } catch (error) {
    console.warn('[SnapLingo] Failed to get favorites from storage:', error);
    return [];
  }
}

export async function saveFavorites(favorites) {
  try {
    await chrome.storage.local.set({ [STORAGE_KEYS.favorites]: favorites });
  } catch (error) {
    console.error('[SnapLingo] Failed to save favorites:', error);
    throw new Error('无法保存收藏。请检查浏览器的跟踪保护设置。');
  }
}

export async function getHistory() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.history);
    return Array.isArray(result[STORAGE_KEYS.history]) ? result[STORAGE_KEYS.history] : [];
  } catch (error) {
    console.warn('[SnapLingo] Failed to get history from storage:', error);
    return [];
  }
}

export async function addHistory(historyItem) {
  try {
    const history = await getHistory();
    
    // 检查是否已存在相同的记录（基于 sourceText + textType 去重）
    const existingIndex = history.findIndex(
      (item) => item.sourceText === historyItem.sourceText && item.textType === historyItem.textType
    );
    
    // 如果存在，先删除旧记录
    if (existingIndex >= 0) {
      history.splice(existingIndex, 1);
    }
    
    // 添加到开头（最新的在前）
    const nextHistory = [historyItem, ...history].slice(0, HISTORY_LIMIT);
    
    await chrome.storage.local.set({ [STORAGE_KEYS.history]: nextHistory });
    return nextHistory;
  } catch (error) {
    console.error('[SnapLingo] Failed to add history:', error);
    throw new Error('无法保存历史记录。');
  }
}

export async function removeHistory(id) {
  try {
    const history = await getHistory();
    const filtered = history.filter((item) => item.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEYS.history]: filtered });
    return filtered;
  } catch (error) {
    console.error('[SnapLingo] Failed to remove history:', error);
    throw new Error('无法删除历史记录。');
  }
}

export async function clearHistory() {
  try {
    await chrome.storage.local.set({ [STORAGE_KEYS.history]: [] });
  } catch (error) {
    console.error('[SnapLingo] Failed to clear history:', error);
    throw new Error('无法清空历史记录。');
  }
}

export async function removeFavorite(id) {
  try {
    const favorites = await getFavorites();
    const filtered = favorites.filter((item) => item.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEYS.favorites]: filtered });
    return filtered;
  } catch (error) {
    console.error('[SnapLingo] Failed to remove favorite:', error);
    throw new Error('无法删除记忆卡项。');
  }
}
