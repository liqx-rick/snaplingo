// SnapLingo AI 快速诊断脚本
// 在浏览器 Console 中粘贴此脚本运行

(function() {
  console.log('%c=== SnapLingo AI 诊断报告 ===', 'color: #0f766e; font-weight: bold; font-size: 16px;');
  console.log('');
  
  // 检测浏览器
  const isEdge = /Edg/.test(navigator.userAgent);
  const isChrome = /Chrome/.test(navigator.userAgent) && !isEdge;
  const browserName = isEdge ? 'Microsoft Edge' : (isChrome ? 'Google Chrome' : 'Unknown');
  
  console.log(`%c浏览器: ${browserName}`, 'font-weight: bold;');
  if (isEdge) {
    console.log('%c⚠️ Edge 用户请注意: 如遇到 storage 错误，请查看 EDGE-SETUP.md', 'color: orange;');
  }
  console.log('');
  
  const checks = [];
  
  // 1. 检查 Vue
  const vueOk = typeof Vue !== 'undefined';
  checks.push({
    name: 'Vue 框架',
    status: vueOk,
    details: vueOk ? `版本: ${Vue.version}` : '未加载'
  });
  
  // 2. 检查 AIDictFloatingPanel
  const panelOk = typeof globalThis.AIDictFloatingPanel !== 'undefined';
  checks.push({
    name: '悬浮面板模块',
    status: panelOk,
    details: panelOk ? '已加载' : '未加载'
  });
  
  // 3. 检查按钮元素
  const button = document.getElementById('aidict-quick-trigger');
  checks.push({
    name: 'AI译 按钮',
    status: !!button,
    details: button ? 
      `已创建 (${button.classList.contains('aidict-hidden') ? '隐藏' : '显示'})` : 
      '未创建'
  });
  
  // 4. 检查面板容器
  const panelRoot = document.getElementById('aidict-panel-root');
  checks.push({
    name: '面板容器',
    status: !!panelRoot,
    details: panelRoot ? '已创建' : '未创建'
  });
  
  // 5. 检查 CSS
  const styles = Array.from(document.styleSheets).filter(s => {
    try {
      return s.href && s.href.includes('content.css');
    } catch (e) {
      return false;
    }
  });
  checks.push({
    name: 'CSS 样式',
    status: styles.length > 0,
    details: styles.length > 0 ? '已加载' : '未加载'
  });
  
  // 6. 检查 Chrome API
  const chromeOk = typeof chrome !== 'undefined' && typeof chrome.runtime !== 'undefined';
  checks.push({
    name: 'Chrome Extension API',
    status: chromeOk,
    details: chromeOk ? '可用' : '不可用'
  });
  
  // 输出结果
  checks.forEach(check => {
    const icon = check.status ? '✅' : '❌';
    const color = check.status ? 'color: green' : 'color: red';
    console.log(`%c${icon} ${check.name}: ${check.details}`, color);
  });
  
  console.log('');
  
  // 7. 测试 Storage 访问（异步）
  if (chromeOk && chrome.storage) {
    console.log('%c检查 Storage 访问...', 'color: blue;');
    chrome.storage.local.get(null, (result) => {
      if (chrome.runtime.lastError) {
        console.log('%c❌ Storage 访问被阻止!', 'color: red; font-weight: bold;');
        console.log('%c原因:', 'color: orange;', chrome.runtime.lastError.message);
        if (isEdge) {
          console.log('%c解决方案: 查看 EDGE-SETUP.md 配置 Edge 跟踪保护', 'color: orange; font-weight: bold;');
        }
      } else {
        console.log('%c✅ Storage 访问正常', 'color: green; font-weight: bold;');
        console.log('存储内容:', result);
      }
    });
  }
  
  console.log('');
  
  // 总结
  const passed = checks.filter(c => c.status).length;
  const total = checks.length;
  
  if (passed === total) {
    console.log('%c✅ 所有检查通过！扩展应该可以正常工作。', 'color: green; font-weight: bold;');
    console.log('%c💡 如果功能仍然不工作，请：', 'color: blue;');
    console.log('   1. 选中一些英文文本');
    console.log('   2. 查看是否出现"AI译"按钮');
    console.log('   3. 按 Alt+T 或点击按钮');
  } else {
    console.log(`%c⚠️ ${total - passed} 项检查失败！`, 'color: orange; font-weight: bold;');
    console.log('%c建议操作：', 'color: blue;');
    
    if (!vueOk) {
      console.log('   ❌ Vue 未加载 → 检查 vendor/vue.global.prod.js 文件是否存在');
    }
    if (!panelOk) {
      console.log('   ❌ 悬浮面板模块未加载 → 检查 ui/floating-panel.js 文件是否存在');
    }
    if (!button && !panelRoot) {
      console.log('   ❌ Content Script 未初始化 → 刷新页面或重新加载扩展');
    }
    if (!chromeOk) {
      console.log('   ❌ Chrome API 不可用 → 此页面可能不支持扩展（如 chrome:// 页面）');
    }
  }
  
  console.log('');
  console.log('%c📖 详细故障排除指南: 查看 TROUBLESHOOTING.md', 'color: #0f766e;');
  console.log('');
  
  // 返回诊断对象供进一步检查
  return {
    passed,
    total,
    checks,
    allPassed: passed === total
  };
})();
