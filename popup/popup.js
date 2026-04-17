import { DEFAULT_SETTINGS, STORAGE_KEYS, getFavorites, getSettings, saveFavorites, getHistory, clearHistory, removeFavorite, removeHistory } from "../utils/storage.js";
import { renderMarkdown } from "../utils/markdown.js";

const favoritesList = document.getElementById("favoritesList");
const historyList = document.getElementById("historyList");
const openOptionsButton = document.getElementById("openOptionsButton");
const clearFavoritesButton = document.getElementById("clearFavoritesButton");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const tabFavorites = document.getElementById("tabFavorites");
const tabHistory = document.getElementById("tabHistory");
const favoritesSection = document.getElementById("favoritesSection");
const historySection = document.getElementById("historySection");
const memoryCardHint = document.getElementById("memoryCardHint");

// 预览卡片相关
const previewCard = document.getElementById("previewCard");
const previewSource = document.getElementById("previewSource");
const previewType = document.getElementById("previewType");
const previewTranslation = document.getElementById("previewTranslation");
const previewExplanation = document.getElementById("previewExplanation");
const previewPhrases = document.getElementById("previewPhrases");

let currentTab = "favorites";
let currentPreviewId = null; // 当前预览的项ID

init();

openOptionsButton.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

clearFavoritesButton.addEventListener("click", async () => {
  if (!confirm('确定要清空所有记忆卡吗？')) {
    return;
  }
  try {
    await saveFavorites([]);
    await render();
  } catch (error) {
    alert('清空记忆卡失败：' + error.message);
  }
});

clearHistoryButton.addEventListener("click", async () => {
  if (!confirm('确定要清空所有翻译历史吗？')) {
    return;
  }
  try {
    await clearHistory();
    await renderHistory();
  } catch (error) {
    alert('清空历史失败：' + error.message);
  }
});

tabFavorites.addEventListener("click", () => {
  switchTab("favorites");
});

tabHistory.addEventListener("click", () => {
  switchTab("history");
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }

  if (changes[STORAGE_KEYS.favorites] || changes[STORAGE_KEYS.settings]) {
    render();
  }

  if (changes[STORAGE_KEYS.history]) {
    renderHistory();
  }
});

async function init() {
  await render();
  await renderHistory();
}

function switchTab(tab) {
  currentTab = tab;
  
  // 切换Tab时隐藏预览卡片
  hidePreviewCard();
  currentPreviewId = null;
  
  if (tab === "favorites") {
    tabFavorites.classList.add("active");
    tabHistory.classList.remove("active");
    favoritesSection.style.display = "block";
    historySection.style.display = "none";
  } else {
    tabFavorites.classList.remove("active");
    tabHistory.classList.add("active");
    favoritesSection.style.display = "none";
    historySection.style.display = "block";
  }
}

async function render() {
  const favorites = await getFavorites();

  if (!favorites.length) {
    favoritesList.innerHTML = '<li class="popup__empty">还没有记忆卡。翻译后点击“加入记忆卡”即可添加。</li>';
    memoryCardHint.style.display = 'none';
    return;
  }

  favoritesList.innerHTML = favorites.slice(0, 20).map((item) => {
    return `
      <li data-favorite-id="${escapeHtml(item.id)}">
        <div class="popup__list-content">
          <strong>${escapeHtml(item.text)}</strong>
        </div>
        <div class="popup__list-actions">
          <button class="popup__browse-btn" data-browse-favorite-id="${escapeHtml(item.id)}" title="在网页中浏览学习">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </button>
          <button class="popup__delete-btn" data-delete-favorite-id="${escapeHtml(item.id)}" title="删除此项">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </li>
    `;
  }).join("");
  
  memoryCardHint.style.display = 'block';
  
  // 为每个记忆卡项添加点击和删除事件
  favoritesList.querySelectorAll('li[data-favorite-id]').forEach(li => {
    const favoriteId = li.dataset.favoriteId;
    if (favoriteId) {
      const item = favorites.find(f => f.id === favoriteId);
      
      // 点击列表项：在右侧预览面板显示
      li.addEventListener('click', (e) => {
        // 如果点击的是按钮，不触发预览
        if (e.target.closest('.popup__list-actions')) {
          return;
        }
        if (item) {
          showPreviewCard(item, favoriteId);
        }
      });
    }
  });
  
  // 为浏览按钮添加事件监听
  favoritesList.querySelectorAll('.popup__browse-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const favoriteId = btn.dataset.browseFavoriteId;
      if (favoriteId) {
        const currentIndex = favorites.findIndex(f => f.id === favoriteId);
        if (currentIndex >= 0) {
          await startBrowseMode(favorites, currentIndex, 'favorites');
        }
      }
    });
  });
  
  // 为删除按钮添加事件监听
  favoritesList.querySelectorAll('.popup__delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation(); // 阻止事件冒泡
      const favoriteId = btn.dataset.deleteFavoriteId;
      if (favoriteId && confirm('确定要删除这个记忆卡吗？')) {
        try {
          await removeFavorite(favoriteId);
          await render();
        } catch (error) {
          alert('删除失败：' + error.message);
        }
      }
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function renderHistory() {
  const history = await getHistory();
  
  if (!history.length) {
    historyList.innerHTML = '<li class="popup__empty">还没有翻译历史。选中文本翻译后会自动记录。</li>';
    return;
  }
  
  historyList.innerHTML = history.slice(0, 20).map((item) => {
    const time = new Date(item.createdAt).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    // 限制显示长度
    const sourceText = item.sourceText.length > 50 
      ? item.sourceText.substring(0, 50) + '...' 
      : item.sourceText;
    
    // 对于单词类型，内容在 explanation 中；对于句子类型，内容在 translation 中
    const content = item.translation || item.explanation || "";
    const displayContent = content.length > 60 
      ? content.substring(0, 60) + '...' 
      : content;
    
    return `
      <li data-history-id="${escapeHtml(item.id)}">
        <div class="popup__list-content">
          <strong>${escapeHtml(sourceText)}</strong>
          <span>${escapeHtml(displayContent)}</span>
          <time>${time}</time>
        </div>
        <div class="popup__list-actions">
          <button class="popup__browse-btn" data-browse-history-id="${escapeHtml(item.id)}" title="在网页中浏览学习">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </button>
          <button class="popup__delete-btn" data-delete-history-id="${escapeHtml(item.id)}" title="删除此项">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </li>
    `;
  }).join("");
  
  // 为每个历史项添加点击事件
  historyList.querySelectorAll('li[data-history-id]').forEach(li => {
    const historyId = li.dataset.historyId;
    if (historyId) {
      const item = history.find(h => h.id === historyId);
      
      // 点击列表项：在右侧预览面板显示
      li.addEventListener('click', (e) => {
        // 如果点击的是删除按钮，不触发预览
        if (e.target.closest('.popup__list-actions')) {
          return;
        }
        if (item) {
          showPreviewCard(item, historyId);
        }
      });
    }
  });
  
  // 为浏览按钮添加事件监听
  historyList.querySelectorAll('.popup__browse-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const historyId = btn.dataset.browseHistoryId;
      if (historyId) {
        const currentIndex = history.findIndex(h => h.id === historyId);
        if (currentIndex >= 0) {
          await startBrowseMode(history, currentIndex, 'history');
        }
      }
    });
  });
  
  // 为删除按钮添加事件监听
  historyList.querySelectorAll('.popup__delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation(); // 阻止事件冒泡
      const historyId = btn.dataset.deleteHistoryId;
      if (historyId && confirm('确定要删除这条历史记录吗？')) {
        try {
          await removeHistory(historyId);
          await renderHistory();
        } catch (error) {
          alert('删除失败：' + error.message);
        }
      }
    });
  });
}

async function showHistoryInPage(historyItem) {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!activeTab?.id) {
    alert('请先打开一个网页');
    return;
  }
  
  // 检查是否是有效的网页
  if (!isValidWebPage(activeTab.url)) {
    alert('当前页面不支持此功能。请在普通网页中使用。');
    return;
  }
  
  try {
    await chrome.tabs.sendMessage(activeTab.id, {
      type: "SHOW_HISTORY_RESULT",
      payload: historyItem
    });
    window.close(); // 关闭 Popup
  } catch (error) {
    console.error('无法显示历史结果:', error);
    alert('无法显示历史结果，请刷新页面后重试');
  }
}

async function showMemoryCardInPage(favoriteItem) {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!activeTab?.id) {
    alert('请先打开一个网页');
    return;
  }
  
  // 检查是否是有效的网页
  if (!isValidWebPage(activeTab.url)) {
    alert('当前页面不支持此功能。请在普通网页中使用。');
    return;
  }
  
  try {
    await chrome.tabs.sendMessage(activeTab.id, {
      type: "SHOW_MEMORY_CARD",
      payload: favoriteItem
    });
    window.close(); // 关闭 Popup
  } catch (error) {
    console.error('无法显示记忆卡:', error);
    alert('无法显示记忆卡，请刷新页面后重试');
  }
}

// 检查是否是有效的网页URL
function isValidWebPage(url) {
  if (!url) return false;
  
  // 检查是否是 chrome:// edge:// 等内部页面
  const invalidProtocols = ['chrome:', 'edge:', 'about:', 'chrome-extension:', 'edge-extension:'];
  const urlLower = url.toLowerCase();
  
  for (const protocol of invalidProtocols) {
    if (urlLower.startsWith(protocol)) {
      return false;
    }
  }
  
  // 必须是 http:// 或 https://
  return urlLower.startsWith('http://') || urlLower.startsWith('https://');
}

// 启动浏览模式
async function startBrowseMode(list, currentIndex, mode) {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!activeTab?.id) {
    alert('请先打开一个网页');
    return;
  }
  
  // 检查是否是有效的网页
  if (!isValidWebPage(activeTab.url)) {
    alert('当前页面不支持此功能。请在普通网页中使用。');
    return;
  }
  
  try {
    await chrome.tabs.sendMessage(activeTab.id, {
      type: "START_BROWSE_MODE",
      payload: {
        list: list,
        currentIndex: currentIndex,
        mode: mode  // 'favorites' 或 'history'
      }
    });
    window.close(); // 关闭 Popup
  } catch (error) {
    console.error('无法启动浏览模式:', error);
    alert('无法启动浏览模式，请刷新页面后重试');
  }
}

// 显示预览卡片
function showPreviewCard(item, itemId) {
  // 参数验证
  if (!item) {
    console.error('[Preview Card] item is null or undefined');
    return;
  }
  
  console.log('[Preview Card] Showing preview for:', item.text || item.sourceText);
  
  // 记录当前预览ID
  currentPreviewId = itemId;
  
  // 高亮当前项
  updateActiveItem(itemId);
  
  // 填充内容 - 兼容记忆卡和历史记录
  const displayText = item.text || item.sourceText || '';
  previewSource.textContent = displayText;
  
  // 设置类型标签
  let typeLabel = '单词';
  if (item.textType === 'sentence') typeLabel = '短句';
  if (item.textType === 'longText') typeLabel = '长文本';
  previewType.textContent = typeLabel;
  
  // 翻译内容
  const translation = item.translation || '';
  const explanation = item.explanation || '';
  
  if (translation) {
    previewTranslation.innerHTML = renderMarkdown(translation);
    previewTranslation.style.display = 'block';
  } else {
    previewTranslation.style.display = 'none';
  }
  
  // 解释内容
  if (explanation) {
    previewExplanation.innerHTML = renderMarkdown(explanation);
    previewExplanation.style.display = 'block';
  } else {
    previewExplanation.style.display = 'none';
  }
  
  // 短语内容（仅单词类型）
  if (item.textType === 'word' && item.phrases && item.phrases.length > 0) {
    const phrasesHtml = `
      <strong>常用短语：</strong>
      <ul>
        ${item.phrases.slice(0, 3).map(phrase => `
          <li>${escapeHtml(phrase.phrase || phrase)}</li>
        `).join('')}
      </ul>
    `;
    previewPhrases.innerHTML = phrasesHtml;
    previewPhrases.style.display = 'block';
  } else {
    previewPhrases.style.display = 'none';
  }
  
  // 显示预览卡片
  previewCard.classList.add('visible');
}

// 更新高亮项
function updateActiveItem(itemId) {
  // 移除所有active类
  const allItems = document.querySelectorAll('.popup__list li');
  allItems.forEach(li => li.classList.remove('active'));
  
  // 添加当前active类
  if (itemId) {
    const currentItem = document.querySelector(`[data-favorite-id="${itemId}"], [data-history-id="${itemId}"]`);
    if (currentItem) {
      currentItem.classList.add('active');
    }
  }
}

// 隐藏预览卡片
function hidePreviewCard() {
  console.log('[Preview Card] Hiding preview');
  previewCard.classList.remove('visible');
  currentPreviewId = null;
  updateActiveItem(null);
}
