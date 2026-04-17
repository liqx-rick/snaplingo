export function buildLongTextPrompt({ text }) {
  return {
    system: "You are a bilingual English-Chinese reading assistant. Provide direct translations without greetings or closing remarks. You can use Markdown formatting. All explanations must be in Chinese.",
    user: `Translate this text to Chinese, then explain 1-2 translation challenges or key points in Chinese below the translation: ${text}`
  };
}
