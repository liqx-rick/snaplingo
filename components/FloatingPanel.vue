<template>
  <section
    v-show="state.visible"
    class="aidict-panel"
    :style="{ top: state.position.top + 'px', left: state.position.left + 'px' }"
  >
    <header class="aidict-panel__header">
      <div>
        <p class="aidict-panel__eyebrow">SnapLingo AI</p>
        <h3 class="aidict-panel__title">{{ title }}</h3>
      </div>
      <button type="button" class="aidict-icon-button" @click="$emit('close')">×</button>
    </header>

    <p class="aidict-panel__source">{{ state.sourceText }}</p>

    <div v-if="state.loading" class="aidict-panel__loading">
      <span class="aidict-spinner"></span>
      <span>{{ loadingLabel }}</span>
    </div>

    <div v-else-if="state.error" class="aidict-panel__error">
      {{ state.error }}
    </div>

    <div v-else class="aidict-panel__body">
      <section class="aidict-card" v-if="state.textType !== 'word' && state.translation">
        <div class="aidict-panel__translation" v-html="renderedTranslation"></div>
      </section>

      <section class="aidict-card" v-if="state.explanation">
        <div class="aidict-panel__explanation" v-html="renderedExplanation"></div>
      </section>

      <section class="aidict-card" v-if="state.textType !== 'word' && state.examples.length">
        <span class="aidict-card__label">例句</span>
        <ul class="aidict-panel__examples">
          <li v-for="example in state.examples" :key="example">{{ example }}</li>
        </ul>
      </section>
    </div>

    <!-- Footer区域：浏览模式显示导航栏，普通模式显示加入记忆卡 -->
    <footer class="aidict-panel__footer">
      <!-- 浏览模式：导航栏 -->
      <nav v-if="state.browseMode?.active" class="aidict-panel__browse-nav">
        <button 
          type="button" 
          class="aidict-browse-button" 
          :disabled="!state.browseMode.hasPrev"
          @click="$emit('navigate-prev')"
          title="上一个"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          上一个
        </button>
        <span class="aidict-browse-progress">{{ state.browseMode.currentIndex + 1 }} / {{ state.browseMode.total }}</span>
        <button 
          type="button" 
          class="aidict-browse-button" 
          :disabled="!state.browseMode.hasNext"
          @click="$emit('navigate-next')"
          title="下一个"
        >
          下一个
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      </nav>
      
      <!-- 普通模式：加入记忆卡按钮 -->
      <button v-else type="button" class="aidict-primary-button" @click="$emit('favorite-toggle')">
        {{ state.isFavorite ? '已加入' : '加入记忆卡' }}
      </button>
    </footer>
  </section>
</template>

<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  state: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(["close", "action", "favorite-toggle", "navigate-prev", "navigate-next", "reparse"]);

// 本地可编辑文本状态
const editableText = ref("");

// 监听 sourceText 变化，同步到 editableText
watch(() => props.state.sourceText, (newVal) => {
  editableText.value = newVal || "";
}, { immediate: true });

// 检查文本是否被修改
const hasTextChanged = computed(() => {
  return editableText.value.trim() !== "" && 
         editableText.value.trim() !== (props.state.sourceText || "").trim();
});

// 处理重新解析
function handleReparse() {
  const trimmedText = editableText.value.trim();
  if (trimmedText && trimmedText !== props.state.sourceText) {
    emit("reparse", trimmedText);
  }
}

const title = computed(() => {
  if (props.state.textType === "word") {
    return "单词解析";
  }

  if (props.state.textType === "sentence") {
    return "短句翻译";
  }

  return "长文本翻译";
});

const loadingLabel = computed(() => {
  return "正在解析...";
});

const renderedTranslation = computed(() => {
  if (!props.state.translation) {
    return "";
  }
  
  if (typeof marked !== 'undefined') {
    try {
      // 预处理：压缩多余的空行
      let processed = props.state.translation.replace(/\n\s*\n\s*\n+/g, '\n\n');
      
      marked.setOptions({
        breaks: true,
        gfm: true,
        headerIds: false,
        mangle: false
      });
      
      let html = marked.parse(processed);
      
      html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      html = html.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
      html = html.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, '');
      
      return html;
    } catch (error) {
      console.error('[SnapLingo] Markdown rendering error:', error);
    }
  }
  
  return props.state.translation.replace(/</g, '&lt;').replace(/>/g, '&gt;');
});

const renderedExplanation = computed(() => {
  if (!props.state.explanation) {
    return "";
  }
  
  if (typeof marked !== 'undefined') {
    try {
      // 预处理：压缩多余的空行
      let processed = props.state.explanation.replace(/\n\s*\n\s*\n+/g, '\n\n');
      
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
    }
  }
  
  // 如果marked不可用或出错，返回纯文本
  return props.state.explanation.replace(/</g, '&lt;').replace(/>/g, '&gt;');
});
</script>
