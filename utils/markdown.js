/**
 * 安全地将Markdown转换为HTML
 * @param {string} markdown - Markdown文本
 * @returns {string} - HTML字符串
 */
export function renderMarkdown(markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return '';
  }

  // 检查marked是否可用
  if (typeof marked === 'undefined') {
    console.warn('[SnapLingo] marked library not loaded, returning plain text');
    return escapeHtml(markdown);
  }

  try {
    // 配置marked选项
    marked.setOptions({
      breaks: true,        // 支持GFM换行
      gfm: true,          // 启用GitHub风格Markdown
      headerIds: false,   // 不生成header id
      mangle: false       // 不混淆邮箱地址
    });

    // 转换Markdown为HTML
    const html = marked.parse(markdown);
    
    // 基本的XSS防护：移除script标签和on*事件
    return sanitizeHtml(html);
  } catch (error) {
    console.error('[SnapLingo] Markdown rendering error:', error);
    return escapeHtml(markdown);
  }
}

/**
 * 转义HTML特殊字符
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 基本的HTML清理，移除危险的标签和属性
 */
function sanitizeHtml(html) {
  // 移除script标签
  let clean = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // 移除on*事件属性
  clean = clean.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
  clean = clean.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, '');
  
  // 移除javascript:链接
  clean = clean.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, '');
  
  return clean;
}
