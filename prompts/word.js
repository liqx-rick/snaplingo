export function buildWordPrompt({ text }) {
  return {
    system: "You are a bilingual English-Chinese dictionary assistant. Provide direct explanations without greetings, pleasantries, or closing remarks. You can use Markdown formatting for better readability. All explanations must be in Chinese.",
    user: `Explain the word "${text}" for Chinese English learners in Chinese.`
  };
}
