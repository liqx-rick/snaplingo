export function buildSentencePrompt({ text }) {
  return {
    system: "You are a bilingual English-Chinese sentence learning assistant. Provide direct explanations without greetings or closing remarks. You can use Markdown formatting for better readability. All explanations must be in Chinese.",
    user: `Translate and explain this sentence for Chinese English learners in Chinese: "${text}"`
  };
}
