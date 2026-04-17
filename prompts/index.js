import { buildLongTextPrompt } from "./longText.js";
import { buildSentencePrompt } from "./sentence.js";
import { buildWordPrompt } from "./word.js";

export function detectTextType(text) {
  const normalized = (text || "").trim();
  const words = normalized.split(/\s+/).filter(Boolean);

  if (/^[A-Za-z][A-Za-z\-']*$/.test(normalized) && words.length === 1) {
    return "word";
  }

  if (words.length <= 18 && normalized.length <= 120) {
    return "sentence";
  }

  return "long_text";
}

export function buildPromptForAction(payload) {
  const textType = payload.textType || detectTextType(payload.text);

  if (textType === "word") {
    return buildWordPrompt(payload);
  }

  if (textType === "sentence") {
    return buildSentencePrompt(payload);
  }

  return buildLongTextPrompt(payload);
}

export function normalizeModelResult(raw, textType, sourceText) {
  const parsed = parseJsonSafely(raw);

  if (parsed) {
    if (textType === "word") {
      return formatWordResult(parsed, sourceText, textType);
    }

    return {
      sourceText,
      textType,
      translation: stringifyField(parsed.translation),
      explanation: stringifyField(parsed.explanation),
      examples: normalizeExamples(parsed.examples, textType),
      phrases: []
    };
  }

  // 无法解析为JSON时，直接显示原始内容
  if (textType === "word") {
    return {
      sourceText,
      textType,
      translation: "",
      explanation: raw.trim(),
      examples: [],
      phrases: []
    };
  }

  // sentence和long_text类型，将结果放在translation字段
  return {
    sourceText,
    textType,
    translation: raw.trim(),
    explanation: "",
    examples: [],
    phrases: []
  };
}

function formatWordResult(parsed, sourceText, textType) {
  const coreMeaning = stringifyField(parsed.translation);
  const baseExplanation = stringifyField(parsed.explanation);
  const phrases = normalizePhrases(parsed.phrases);
  const lines = [];

  const hasCoreMeaningInExplanation =
    Boolean(baseExplanation) && (baseExplanation.includes("核心含义") || (coreMeaning && baseExplanation.includes(coreMeaning)));

  if (coreMeaning && !hasCoreMeaningInExplanation) {
    lines.push(`这个词的核心含义是“${coreMeaning}”。`);
  }

  if (baseExplanation) {
    lines.push(baseExplanation);
  }

  return {
    sourceText,
    textType,
    translation: "",
    explanation: lines.join("\n").trim(),
    examples: [],
    phrases
  };
}

function normalizePhrases(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => item && typeof item === "object" && item.phrase && item.translation)
    .map(item => ({ phrase: String(item.phrase).trim(), translation: String(item.translation).trim() }))
    .slice(0, 10);
}

function parseJsonSafely(raw) {
  if (!raw) {
    return null;
  }

  const fencedMatch = raw.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : raw.trim();

  try {
    return JSON.parse(candidate);
  } catch (error) {
    return null;
  }
}

function stringifyField(value) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value == null) {
    return "";
  }

  return String(value).trim();
}

function normalizeExamples(value, textType) {
  if (!Array.isArray(value)) {
    return [];
  }

  if (textType === "word") {
    return value
      .map((item) => String(item || "").trim())
      .filter(Boolean)
      .slice(0, 6);
  }

  return value
    .map((item) => sanitizeExample(String(item || "").trim()))
    .filter((item) => Boolean(item) && /[A-Za-z]/.test(item))
    .slice(0, 5);
}

function sanitizeExample(example) {
  if (!example) {
    return "";
  }

  const dashParts = example.split(" - ");
  if (dashParts.length >= 2 && /[\u4e00-\u9fff]/.test(dashParts[dashParts.length - 1])) {
    return dashParts[0].trim();
  }

  const zhPunctuationSplit = example.split(/[。；，]/);
  if (zhPunctuationSplit.length >= 2 && /[A-Za-z]/.test(zhPunctuationSplit[0])) {
    return zhPunctuationSplit[0].trim();
  }

  return example;
}
