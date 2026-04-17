(function () {
  // 检查 Vue 是否已加载
  if (typeof Vue === 'undefined') {
    console.error('[SnapLingo] Vue is not loaded. Cannot create floating panel.');
    return;
  }

  const { createApp, reactive, computed, h, ref, watch } = Vue;

  /**
   * 安全地将Markdown转换为HTML
   */
  function renderMarkdown(markdown) {
    if (!markdown || typeof markdown !== 'string') {
      return '';
    }

    // 检查marked是否可用
    if (typeof marked === 'undefined') {
      console.warn('[SnapLingo] marked library not loaded');
      return escapeHtml(markdown);
    }

    try {
      // 预处理：压缩多余的空行（保留最多一个空行）
      let processed = markdown.replace(/\n\s*\n\s*\n+/g, '\n\n');
      
      marked.setOptions({
        breaks: true,
        gfm: true,
        headerIds: false,
        mangle: false
      });

      let html = marked.parse(processed);
      
      // 基本的XSS防护
      html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      html = html.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
      html = html.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, '');
      
      return html;
    } catch (error) {
      console.error('[SnapLingo] Markdown rendering error:', error);
      return escapeHtml(markdown);
    }
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function createFloatingPanelApp(options) {
    let panelElement = null;
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    const state = reactive({
      visible: false,
      loading: false,
      error: "",
      sourceText: "",
      textType: "sentence",
      translation: "",
      explanation: "",
      examples: [],
      phrases: [],
      isFavorite: false,
      position: { top: 80, left: 40 },
      explanationExpanded: true,
      browseMode: null,  // { active, currentIndex, total, hasPrev, hasNext }
      editable: false  // 是否允许编辑文本
    });

    const app = createApp({
      setup() {
        const editableText = ref("");
        
        // 监听 sourceText 变化
        watch(() => state.sourceText, (newVal) => {
          editableText.value = newVal || "";
        }, { immediate: true });
        
        // 检查文本是否被修改
        const hasTextChanged = computed(() => {
          return editableText.value.trim() !== "" && 
                 editableText.value.trim() !== (state.sourceText || "").trim();
        });

        const title = computed(() => {
          if (state.textType === "word") {
            return "单词解析";
          }

          if (state.textType === "sentence") {
            return "短句翻译";
          }

          return "长文本翻译";
        });

        const loadingLabel = computed(() => {
          return "正在解析...";
        });

        const favoriteLabel = computed(() => (state.isFavorite ? "已加入" : "加入记忆卡"));

        function close() {
          options.onClose();
        }

        function toggleExplanation() {
          state.explanationExpanded = !state.explanationExpanded;
        }

        function toggleFavorite() {
          if (state.loading) {
            return;
          }

          options.onFavoriteToggle();
        }

        function navigatePrev() {
          if (options.onNavigatePrev) {
            options.onNavigatePrev();
          }
        }

        function navigateNext() {
          if (options.onNavigateNext) {
            options.onNavigateNext();
          }
        }
        
        function handleReparse() {
          const trimmedText = editableText.value.trim();
          if (trimmedText && trimmedText !== state.sourceText && options.onReparse) {
            options.onReparse(trimmedText);
          }
        }

        function startDrag(event) {
          if (event.button !== 0) {
            return;
          }

          const target = event.target;
          if (target && typeof target.closest === "function" && target.closest(".aidict-icon-button")) {
            return;
          }

          dragging = true;
          dragOffsetX = event.clientX - state.position.left;
          dragOffsetY = event.clientY - state.position.top;
          panelElement?.classList.add("aidict-panel--dragging");

          window.addEventListener("mousemove", onDragMove, true);
          window.addEventListener("mouseup", stopDrag, true);
          event.preventDefault();
        }

        function onDragMove(event) {
          if (!dragging) {
            return;
          }

          const nextLeft = event.clientX - dragOffsetX;
          const nextTop = event.clientY - dragOffsetY;
          state.position = clampPosition(nextTop, nextLeft);
        }

        function stopDrag() {
          if (!dragging) {
            return;
          }

          dragging = false;
          panelElement?.classList.remove("aidict-panel--dragging");
          window.removeEventListener("mousemove", onDragMove, true);
          window.removeEventListener("mouseup", stopDrag, true);
        }

        return () => {
          if (!state.visible) return null;

          return h('section', {
            class: 'aidict-panel',
            style: { top: state.position.top + 'px', left: state.position.left + 'px' },
            ref: (el) => {
              panelElement = el;
            }
          }, [
            // Header
            h('header', {
              class: 'aidict-panel__header',
              onMousedown: startDrag
            }, [
              h('div', {}, [
                h('p', { class: 'aidict-panel__eyebrow' }, 'SnapLingo AI'),
                h('h3', { class: 'aidict-panel__title' }, title.value)
              ]),
              h('button', {
                type: 'button',
                class: 'aidict-icon-button',
                onClick: close,
                title: '关闭'
              }, [
                h('svg', {
                  class: 'aidict-close-icon',
                  xmlns: 'http://www.w3.org/2000/svg',
                  width: '16',
                  height: '16',
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'currentColor',
                  'stroke-width': '2.5',
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                  'aria-hidden': 'true'
                }, [
                  h('line', { x1: '18', y1: '6', x2: '6', y2: '18' }),
                  h('line', { x1: '6', y1: '6', x2: '18', y2: '18' })
                ])
              ])
            ]),
            
            // Source text - 可编辑模式
            state.editable ? h('div', { class: 'aidict-panel__source-editable' }, [
              h('textarea', {
                class: 'aidict-panel__source-input',
                value: editableText.value,
                onInput: (e) => { editableText.value = e.target.value; },
                disabled: state.loading,
                placeholder: '可编辑文本...',
                rows: 3
              }),
              hasTextChanged.value ? h('button', {
                type: 'button',
                class: 'aidict-reparse-button',
                disabled: state.loading,
                onClick: handleReparse,
                title: '重新解析修改后的文本'
              }, '🔄 重新解析') : null
            ]) : 
            // Source text - 只读模式
            h('p', { class: 'aidict-panel__source' }, state.sourceText),
            
            // Loading state
            state.loading ? h('div', { class: 'aidict-panel__loading' }, [
              h('span', { class: 'aidict-spinner' }),
              h('span', {}, loadingLabel.value)
            ]) : null,
            
            // Error state
            !state.loading && state.error ? h('div', { class: 'aidict-panel__error' }, state.error) : null,
            
            // Content body
            !state.loading && !state.error ? h('div', { class: 'aidict-panel__body' }, [
              // Translation card
              // Translation card
              state.textType !== "word" && state.translation ? h('section', { class: 'aidict-card' }, [
                h('div', { 
                  class: 'aidict-panel__translation',
                  innerHTML: renderMarkdown(state.translation)
                })
              ]) : null,
              
              // Explanation card
              state.explanation ? h('section', { class: 'aidict-card' }, [
                h('div', { 
                  class: 'aidict-panel__explanation',
                  innerHTML: renderMarkdown(state.explanation)
                })
              ]) : null,
              
              // Examples card
              state.textType !== "word" && state.examples.length ? h('section', { class: 'aidict-card' }, [
                h('span', { class: 'aidict-card__label' }, '例句'),
                h('ul', { class: 'aidict-panel__examples' }, 
                  state.examples.map(example => h('li', { key: example }, example))
                )
              ]) : null,

              // Phrases card (word mode only)
              state.textType === "word" && state.phrases.length ? h('section', { class: 'aidict-card' }, [
                h('span', { class: 'aidict-card__label' }, '常见短语'),
                h('table', { class: 'aidict-phrases-table' },
                  h('tbody', {},
                    state.phrases.map(p => h('tr', { key: p.phrase }, [
                      h('td', { class: 'aidict-phrases-table__phrase' }, p.phrase),
                      h('td', { class: 'aidict-phrases-table__translation' }, p.translation)
                    ]))
                  )
                )
              ]) : null
            ]) : null,
            
            // Footer: 浏览模式显示导航栏，普通模式显示加入记忆卡
            h('footer', { class: 'aidict-panel__footer' }, [
              state.browseMode?.active ? 
                // 浏览模式：导航栏
                h('nav', { class: 'aidict-panel__browse-nav' }, [
                  h('button', {
                    type: 'button',
                    class: 'aidict-browse-button',
                    disabled: !state.browseMode.hasPrev,
                    onClick: navigatePrev,
                    title: '上一个'
                  }, [
                    h('svg', {
                      xmlns: 'http://www.w3.org/2000/svg',
                      width: '16',
                      height: '16',
                      viewBox: '0 0 24 24',
                      fill: 'none',
                      stroke: 'currentColor',
                      'stroke-width': '2',
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round'
                    }, [
                      h('polyline', { points: '15 18 9 12 15 6' })
                    ]),
                    '上一个'
                  ]),
                  h('span', { class: 'aidict-browse-progress' }, `${state.browseMode.currentIndex + 1} / ${state.browseMode.total}`),
                  h('button', {
                    type: 'button',
                    class: 'aidict-browse-button',
                    disabled: !state.browseMode.hasNext,
                    onClick: navigateNext,
                    title: '下一个'
                  }, [
                    '下一个',
                    h('svg', {
                      xmlns: 'http://www.w3.org/2000/svg',
                      width: '16',
                      height: '16',
                      viewBox: '0 0 24 24',
                      fill: 'none',
                      stroke: 'currentColor',
                      'stroke-width': '2',
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round'
                    }, [
                      h('polyline', { points: '9 18 15 12 9 6' })
                    ])
                  ])
                ])
              : 
                // 普通模式：加入记忆卡按钮
                h('button', {
                  type: 'button',
                  class: 'aidict-primary-button',
                  onClick: toggleFavorite
                }, favoriteLabel.value)
            ])
          ]);
        };
      }
    });

    app.mount(options.mountPoint);

    window.addEventListener("resize", () => {
      if (!state.visible) {
        return;
      }
      state.position = clampPosition(state.position.top, state.position.left);
    });

    return {
      show(payload) {
        const nextState = { ...payload, visible: true, explanationExpanded: true };
        Object.assign(state, nextState);
        state.position = clampPosition(state.position.top, state.position.left);
      },
      hide() {
        state.visible = false;
        state.loading = false;
        state.error = "";
      },
      setLoading(action) {
        state.loading = true;
        state.error = "";
      },
      setError(error) {
        state.loading = false;
        state.error = error;
      },
      setResult(result) {
        state.loading = false;
        state.error = "";
        state.sourceText = result.sourceText;
        state.textType = result.textType;
        state.translation = result.translation || "";
        state.explanation = result.explanation || "";
        state.examples = Array.isArray(result.examples) ? result.examples : [];
        state.phrases = Array.isArray(result.phrases) ? result.phrases : [];
        state.isFavorite = Boolean(result.isFavorite);
        state.editable = result.editable !== undefined ? result.editable : state.editable;
        state.browseMode = result.browseMode !== undefined ? result.browseMode : state.browseMode;
        const nextPosition = result.position || state.position;
        state.position = clampPosition(nextPosition.top, nextPosition.left);
      },
      mergeResult(result) {
        state.loading = false;
        state.error = "";
        state.translation = result.translation || state.translation;
        state.explanation = result.explanation || state.explanation;
        state.examples = Array.isArray(result.examples) && result.examples.length ? result.examples : state.examples;
        state.phrases = Array.isArray(result.phrases) && result.phrases.length ? result.phrases : state.phrases;
      },
      setFavorite(isFavorite) {
        state.isFavorite = Boolean(isFavorite);
      },
      getSnapshot() {
        return {
          sourceText: state.sourceText,
          textType: state.textType,
          translation: state.translation,
          explanation: state.explanation,
          examples: [...state.examples],
          phrases: [...state.phrases],
          isFavorite: state.isFavorite,
          position: { ...state.position }
        };
      }
    };

    function clampPosition(top, left) {
      const panelRect = panelElement?.getBoundingClientRect();
      const panelWidth = panelRect?.width || 410;
      const panelHeight = panelRect?.height || 420;
      const margin = 8;

      const minTop = margin;
      const minLeft = margin;
      const maxTop = Math.max(margin, window.innerHeight - panelHeight - margin);
      const maxLeft = Math.max(margin, window.innerWidth - panelWidth - margin);

      return {
        top: Math.min(maxTop, Math.max(minTop, Number.isFinite(top) ? top : minTop)),
        left: Math.min(maxLeft, Math.max(minLeft, Number.isFinite(left) ? left : minLeft))
      };
    }
  }

  globalThis.AIDictFloatingPanel = { createFloatingPanelApp };
  console.log('[SnapLingo] Floating panel module loaded successfully.');
})();
