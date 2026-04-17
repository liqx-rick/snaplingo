(function () {
  // 检查依赖是否加载
  if (typeof Vue === 'undefined') {
    console.error('[SnapLingo] Vue is not loaded. Cannot initialize extension.');
    return;
  }

  if (!globalThis.AIDictFloatingPanel) {
    console.error('[SnapLingo] Floating panel module is not loaded. Cannot initialize extension.');
    return;
  }

  const PANEL_WIDTH = 410;
  const EDGE_PADDING = 12;
  const state = {
    selectionText: "",
    textType: "sentence",
    rect: null,
    pointer: { x: 0, y: 0 },
    panelOpen: false
  };

  // 浏览模式状态
  const browseMode = {
    active: false,
    list: [],
    currentIndex: 0,
    mode: "" // 'favorites' 或 'history'
  };

  const trigger = createQuickTrigger();
  const panelHost = document.createElement("div");
  panelHost.id = "aidict-panel-root";
  document.documentElement.appendChild(panelHost);

  const panel = globalThis.AIDictFloatingPanel.createFloatingPanelApp({
    mountPoint: panelHost,
    onClose: closePanel,
    onFavoriteToggle: toggleFavorite,
    onNavigatePrev: navigatePrev,
    onNavigateNext: navigateNext,
    onReparse: handleReparse
  });

  document.addEventListener("mouseup", handleMouseUp, true);
  document.addEventListener("keydown", handleKeydown, true);
  document.addEventListener("mousedown", handleDocumentMouseDown, true);
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "RUN_SHORTCUT_TRANSLATION") {
      triggerTranslation();
    }
    
    if (message?.type === "SHOW_HISTORY_RESULT") {
      showHistoryResult(message.payload);
    }
    
    if (message?.type === "SHOW_MEMORY_CARD") {
      showMemoryCard(message.payload);
    }
    
    if (message?.type === "START_BROWSE_MODE") {
      startBrowseMode(message.payload);
    }
  });

  console.log('[SnapLingo] Content script initialized successfully.');

  function handleMouseUp(event) {
    state.pointer = { x: event.clientX, y: event.clientY };

    window.setTimeout(() => {
      const selection = window.getSelection();
      const text = selection ? selection.toString().trim() : "";

      // 如果没有文本选择，隐藏trigger（如果面板没开的话）
      if (!text || !selection || selection.rangeCount === 0) {
        if (!state.panelOpen) {
          hideTrigger();
        }
        return;
      }

      // 有文本选择，显示trigger
      const range = selection.getRangeAt(0);
      const rect = getSelectionRect(range, state.pointer);
      const textType = detectTextType(text);

      state.selectionText = text;
      state.textType = textType;
      state.rect = rect;

      if (!state.panelOpen) {
        showTrigger(rect);
      }
    }, 0);
  }

  function handleKeydown(event) {
    if (event.key === "Escape") {
      closePanel();
      return;
    }

    if (event.altKey && (event.key === "t" || event.key === "T")) {
      event.preventDefault();
      triggerTranslation();
    }
  }

  function handleDocumentMouseDown(event) {
    const clickedTrigger = trigger.contains(event.target);
    const clickedPanel = panelHost.contains(event.target);

    // 如果点击的不是按钮或面板，隐藏按钮并清除文本选择
    if (!clickedTrigger && !clickedPanel) {
      hideTrigger();
      closePanel();
      
      // 清除文本选择，这样 mouseup 时就不会重新显示按钮
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
      }
    }
  }

  function triggerTranslation() {
    if (!state.selectionText) {
      return;
    }

    if (!isExtensionContextAvailable()) {
      panel.setError("扩展上下文已失效。请刷新当前页面后重试。");
      return;
    }

    hideTrigger();
    state.panelOpen = true;
    panel.show({
      visible: true,
      sourceText: state.selectionText,
      textType: state.textType,
      loading: true,
      error: "",
      result: null,
      position: calculatePanelPosition(state.rect),
      editable: true,
      browseMode: null
    });

    const startTime = Date.now();
    console.log('[SnapLingo] 发送翻译请求:', state.selectionText.substring(0, 30) + '...');

    sendRuntimeMessage(
      {
        type: "TRANSLATE_TEXT",
        payload: {
          text: state.selectionText,
          textType: state.textType
        }
      },
      (response) => {
        if (!response) {
          return;
        }
        const elapsed = Date.now() - startTime;
        console.log(`[SnapLingo] 收到响应 (${elapsed}ms)`);

        if (chrome.runtime.lastError) {
          console.error('[SnapLingo] Extension 错误:', chrome.runtime.lastError);
          panel.setError(chrome.runtime.lastError.message || "扩展通信错误");
          return;
        }

        if (!response?.ok) {
          console.error('[SnapLingo] 翻译失败:', response?.error);
          panel.setError(response?.error || "翻译失败");
          return;
        }

        console.log('[SnapLingo] 翻译成功');
        panel.setResult({
          sourceText: state.selectionText,
          textType: state.textType,
          ...response.data,
          position: calculatePanelPosition(state.rect),
          editable: true,
          browseMode: null
        });
      }
    );
  }

  function toggleFavorite() {
    const snapshot = panel.getSnapshot();

    if (!isExtensionContextAvailable()) {
      panel.setError("扩展上下文已失效。请刷新当前页面后重试。");
      return;
    }

    sendRuntimeMessage(
      {
        type: "TOGGLE_FAVORITE",
        payload: {
          text: snapshot.sourceText,
          textType: snapshot.textType,
          translation: snapshot.translation,
          explanation: snapshot.explanation
        }
      },
      (response) => {
        if (!response) {
          return;
        }
        if (chrome.runtime.lastError) {
          panel.setError(chrome.runtime.lastError.message || "Favorite update failed.");
          return;
        }

        if (!response?.ok) {
          panel.setError(response?.error || "Favorite update failed.");
          return;
        }

        panel.setFavorite(response.data.isFavorite);
      }
    );
  }

  function closePanel() {
    state.panelOpen = false;
    // 退出浏览模式
    browseMode.active = false;
    browseMode.list = [];
    browseMode.currentIndex = 0;
    browseMode.mode = "";
    panel.hide();
  }

  function showHistoryResult(historyItem) {
    if (!historyItem) {
      return;
    }

    hideTrigger();
    state.panelOpen = true;
    state.selectionText = historyItem.sourceText;
    state.textType = historyItem.textType;

    // 使用默认位置（屏幕中央偏上）
    const defaultPosition = {
      top: Math.max(80, (window.innerHeight - 400) / 2),
      left: Math.max(EDGE_PADDING, (window.innerWidth - PANEL_WIDTH) / 2)
    };

    panel.show({
      visible: true,
      sourceText: historyItem.sourceText,
      textType: historyItem.textType,
      loading: false,
      error: "",
      translation: historyItem.translation || "",
      explanation: historyItem.explanation || "",
      examples: historyItem.examples || [],
      phrases: historyItem.phrases || [],
      isFavorite: historyItem.isFavorite || false,
      position: defaultPosition,
      editable: false  // 历史记录不允许编辑
    });
  }

  function showMemoryCard(favoriteItem) {
    if (!favoriteItem) {
      return;
    }

    hideTrigger();
    state.panelOpen = true;
    state.selectionText = favoriteItem.text;
    state.textType = favoriteItem.textType;

    // 使用默认位置（屏幕中央偏上）
    const defaultPosition = {
      top: Math.max(80, (window.innerHeight - 400) / 2),
      left: Math.max(EDGE_PADDING, (window.innerWidth - PANEL_WIDTH) / 2)
    };

    panel.show({
      visible: true,
      sourceText: favoriteItem.text,
      textType: favoriteItem.textType,
      loading: false,
      error: "",
      translation: favoriteItem.translation || "",
      explanation: favoriteItem.explanation || "",
      examples: favoriteItem.examples || "",
      phrases: favoriteItem.phrases || [],
      isFavorite: true,  // 记忆卡项默认是已加入状态
      position: defaultPosition,
      editable: false  // 记忆卡不允许编辑
    });
  }

  function startBrowseMode(payload) {
    if (!payload || !payload.list || payload.list.length === 0) {
      return;
    }

    browseMode.active = true;
    browseMode.list = payload.list;
    browseMode.currentIndex = payload.currentIndex || 0;
    browseMode.mode = payload.mode;

    // 显示当前项
    showBrowseItem(browseMode.currentIndex);
  }

  function showBrowseItem(index) {
    if (index < 0 || index >= browseMode.list.length) {
      return;
    }

    const item = browseMode.list[index];
    browseMode.currentIndex = index;

    hideTrigger();
    const wasOpen = state.panelOpen;
    state.panelOpen = true;
    state.selectionText = item.text || item.sourceText;
    state.textType = item.textType;

    // 构建基础payload
    const payload = {
      visible: true,
      sourceText: item.text || item.sourceText,
      textType: item.textType,
      loading: false,
      error: "",
      translation: item.translation || "",
      explanation: item.explanation || "",
      examples: item.examples || [],
      phrases: item.phrases || [],
      isFavorite: item.isFavorite !== undefined ? item.isFavorite : (browseMode.mode === 'favorites'),
      editable: false,  // 浏览模式不允许编辑
      // 浏览模式信息
      browseMode: {
        active: true,
        currentIndex: index,
        total: browseMode.list.length,
        hasPrev: index > 0,
        hasNext: index < browseMode.list.length - 1
      }
    };

    // 只在首次打开时设置位置，导航时保持当前位置
    if (!wasOpen) {
      payload.position = {
        top: Math.max(80, (window.innerHeight - 400) / 2),
        left: Math.max(EDGE_PADDING, (window.innerWidth - PANEL_WIDTH) / 2)
      };
    }

    panel.show(payload);
  }

  function navigatePrev() {
    if (browseMode.active && browseMode.currentIndex > 0) {
      showBrowseItem(browseMode.currentIndex - 1);
    }
  }

  function navigateNext() {
    if (browseMode.active && browseMode.currentIndex < browseMode.list.length - 1) {
      showBrowseItem(browseMode.currentIndex + 1);
    }
  }

  function handleReparse(newText) {
    if (!newText || !newText.trim()) {
      return;
    }

    const trimmedText = newText.trim();
    const textType = detectTextType(trimmedText);

    // 更新当前状态
    state.selectionText = trimmedText;
    state.textType = textType;

    if (!isExtensionContextAvailable()) {
      panel.setError("扩展上下文已失效。请刷新当前页面后重试。");
      return;
    }

    // 显示加载状态
    panel.show({
      visible: true,
      sourceText: trimmedText,
      textType: textType,
      loading: true,
      error: "",
      position: panel.getSnapshot().position,
      editable: true,
      browseMode: null
    });

    const startTime = Date.now();
    console.log('[SnapLingo] 重新解析文本:', trimmedText.substring(0, 30) + '...');

    sendRuntimeMessage(
      {
        type: "TRANSLATE_TEXT",
        payload: {
          text: trimmedText,
          textType: textType
        }
      },
      (response) => {
        if (!response) {
          return;
        }
        const elapsed = Date.now() - startTime;
        console.log(`[SnapLingo] 收到响应 (${elapsed}ms)`);

        if (chrome.runtime.lastError) {
          console.error('[SnapLingo] Extension 错误:', chrome.runtime.lastError);
          panel.setError(chrome.runtime.lastError.message || "扩展通信错误");
          return;
        }

        if (!response?.ok) {
          console.error('[SnapLingo] 翻译失败:', response?.error);
          panel.setError(response?.error || "翻译失败");
          return;
        }

        console.log('[SnapLingo] 重新解析成功');
        panel.setResult({
          sourceText: trimmedText,
          textType: textType,
          ...response.data,
          position: panel.getSnapshot().position,
          editable: true,
          browseMode: null
        });
      }
    );
  }

  function createQuickTrigger() {
    const button = document.createElement("button");
    button.type = "button";
    button.id = "aidict-quick-trigger";
    button.className = "aidict-quick-trigger aidict-hidden";
    button.textContent = "SL";
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      triggerTranslation();
    });
    document.documentElement.appendChild(button);
    return button;
  }

  function showTrigger(rect) {
    if (!rect) {
      return;
    }

    // 获取选择的开始位置
    const selection = window.getSelection();
    let startX = rect.left;
    
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      
      // 创建一个仅包含开始位置的范围
      const startRange = document.createRange();
      startRange.setStart(range.startContainer, range.startOffset);
      startRange.setEnd(range.startContainer, range.startOffset);
      
      const startRect = startRange.getBoundingClientRect();
      if (startRect && (startRect.left || startRect.left === 0)) {
        startX = startRect.left;
      }
      
      startRange.detach();
    }

    const top = Math.max(EDGE_PADDING, rect.top - 42);
    const left = Math.min(window.innerWidth - 74, Math.max(EDGE_PADDING, startX));

    trigger.style.top = `${top}px`;
    trigger.style.left = `${left}px`;
    trigger.classList.remove("aidict-hidden");
  }

  function hideTrigger() {
    trigger.classList.add("aidict-hidden");
  }

  function calculatePanelPosition(rect) {
    const fallbackTop = Math.min(window.innerHeight - 120, state.pointer.y + 18);
    const fallbackLeft = Math.min(window.innerWidth - PANEL_WIDTH - EDGE_PADDING, state.pointer.x);

    if (!rect) {
      return {
        top: fallbackTop,
        left: Math.max(EDGE_PADDING, fallbackLeft)
      };
    }

    const preferredTop = rect.bottom + 14;
    const fitsBelow = preferredTop + 280 < window.innerHeight;
    const top = fitsBelow ? preferredTop : Math.max(EDGE_PADDING, rect.top - 294);
    const left = Math.min(
      window.innerWidth - PANEL_WIDTH - EDGE_PADDING,
      Math.max(EDGE_PADDING, rect.left + rect.width / 2 - PANEL_WIDTH / 2)
    );

    return { top, left };
  }

  function getSelectionRect(range, pointer) {
    const rect = range.getBoundingClientRect();

    if (rect && (rect.width || rect.height)) {
      return rect;
    }

    const clientRect = range.getClientRects()[0];

    if (clientRect) {
      return clientRect;
    }

    return {
      top: pointer.y,
      left: pointer.x,
      bottom: pointer.y,
      width: 0,
      height: 0
    };
  }

  function detectTextType(text) {
    const normalized = text.trim();
    const words = normalized.split(/\s+/).filter(Boolean);

    if (/^[A-Za-z][A-Za-z\-']*$/.test(normalized) && words.length === 1) {
      return "word";
    }

    if (words.length <= 18 && normalized.length <= 120) {
      return "sentence";
    }

    return "long_text";
  }

  function isExtensionContextAvailable() {
    try {
      return Boolean(chrome?.runtime?.id);
    } catch (error) {
      return false;
    }
  }

  function sendRuntimeMessage(payload, onResponse) {
    try {
      chrome.runtime.sendMessage(payload, onResponse);
    } catch (error) {
      console.error("[SnapLingo] Extension context invalidated:", error);
      panel.setError("扩展上下文已失效。请刷新当前页面后重试。");
      onResponse?.(null);
    }
  }
})();
