import axios, { isAxiosError } from "axios";
import { z } from "zod";

import type { RepurposeRequest } from "../types/repurpose";

const { VITE_GEMINI_API_KEY, VITE_GEMINI_MODEL } = import.meta.env;

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string() }))
        })
      })
    )
    .min(1)
});

const summarySchema = z.object({
  topic: z.string().min(1),
  shortSummary: z.string().min(1),
  keyPoints: z.array(z.string().min(1)).min(3).max(7),
  evidence: z.array(z.string().min(1)).max(5),
  cautions: z.array(z.string().min(1)).max(3)
});

type StructuredSummary = z.infer<typeof summarySchema>;

const channelGuide: Record<RepurposeRequest["channel"], string> = {
  x: "X(트위터) 게시물 1개를 작성하세요. 280자 내외, 핵심 한 문장 + 3개 불릿 포함.",
  linkedin:
    "LinkedIn 게시물을 작성하세요. 전문적인 톤, 짧은 문단 3~5개, 마지막에 대화 유도 질문 1개 포함.",
  blog: "블로그 초안으로 확장하세요. 제목 1개와 소제목 3개 이상, 결론 요약 포함."
};

const toneGuide: Record<RepurposeRequest["tone"], string> = {
  friendly: "친근하고 쉽게 읽히는 톤으로 작성하세요.",
  professional: "전문적이고 명확한 톤으로 작성하세요.",
  casual: "캐주얼하고 가벼운 톤으로 작성하세요."
};

const getApiKey = (): string => {
  if (!VITE_GEMINI_API_KEY) {
    throw new Error("VITE_GEMINI_API_KEY가 설정되지 않았습니다.");
  }

  return VITE_GEMINI_API_KEY;
};

const getModel = (): string => VITE_GEMINI_MODEL || "gemini-2.5-flash";

const EXTRACT_TIMEOUT_MS = 45000;
const GENERATE_TIMEOUT_MS = 90000;
const MAX_SOURCE_TEXT_CHARS = 8000;

const extractJsonBlock = (raw: string): string => {
  const fencedMatch = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return raw.slice(start, end + 1).trim();
  }

  return raw.trim();
};

const extractArticleText = async (sourceUrl: string): Promise<string> => {
  try {
    const { data } = await axios.get<string>(`https://r.jina.ai/${sourceUrl}`, {
      responseType: "text",
      timeout: EXTRACT_TIMEOUT_MS
    });

    const extractedText = data.trim().slice(0, MAX_SOURCE_TEXT_CHARS);
    if (!extractedText || extractedText.length < 100) {
      throw new Error("본문이 충분히 추출되지 않았습니다.");
    }

    return extractedText;
  } catch (error) {
    if (isAxiosError(error) && error.code === "ECONNABORTED") {
      throw new Error("URL 본문 추출 시간이 초과되었습니다. 다른 URL로 시도해주세요.");
    }

    throw new Error("URL 본문 추출에 실패했습니다. 접근 가능한 페이지인지 확인해주세요.");
  }
};

const generateText = async (prompt: string): Promise<string> => {
  const model = getModel();
  const apiKey = getApiKey();

  let data: unknown;
  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      },
      {
        timeout: GENERATE_TIMEOUT_MS
      }
    );
    data = response.data;
  } catch (error) {
    if (isAxiosError(error) && error.code === "ECONNABORTED") {
      throw new Error("AI 생성 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.");
    }
    throw error;
  }

  const parsed = responseSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error("AI 응답 형식을 해석하지 못했습니다.");
  }

  const text = parsed.data.candidates[0]?.content.parts[0]?.text?.trim();
  if (!text) {
    throw new Error("AI 응답이 비어 있습니다.");
  }

  return text;
};

const buildStructuredSummary = async (sourceText: string): Promise<StructuredSummary> => {
  const summaryPrompt = [
    "당신은 콘텐츠 에디터입니다.",
    "원문을 읽고 핵심만 구조화해서 JSON으로만 답하세요.",
    "절대로 코드블록, 설명 문장, 머리말/꼬리말을 추가하지 마세요.",
    "",
    "JSON 스키마:",
    "{",
    '  "topic": "주제를 한 문장으로",',
    '  "shortSummary": "핵심 요약 3~5문장",',
    '  "keyPoints": ["핵심 포인트 3~7개"],',
    '  "evidence": ["근거/수치/사례 최대 5개"],',
    '  "cautions": ["주의점/한계 최대 3개"]',
    "}",
    "",
    "[원문 시작]",
    sourceText,
    "[원문 끝]"
  ].join("\n");

  const rawSummary = await generateText(summaryPrompt);
  const summaryJson = extractJsonBlock(rawSummary);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(summaryJson);
  } catch {
    throw new Error("요약 단계에서 JSON 파싱에 실패했습니다. 다시 시도해주세요.");
  }

  const parsedSummary = summarySchema.safeParse(parsedJson);
  if (!parsedSummary.success) {
    throw new Error("요약 단계의 응답 형식이 올바르지 않습니다.");
  }

  return parsedSummary.data;
};

export const requestRepurpose = async (params: RepurposeRequest): Promise<string> => {
  const sourceText = await extractArticleText(params.sourceUrl);
  const summary = await buildStructuredSummary(sourceText);

  const prompt = [
    "당신은 콘텐츠 리퍼포징 전문가입니다.",
    "아래 구조화 요약을 기반으로 요청 채널 형식에 맞게 작성하세요.",
    channelGuide[params.channel],
    toneGuide[params.tone],
    "출력은 한국어로 작성하세요.",
    "핵심 의미를 유지하고 과장/왜곡은 피하세요.",
    "",
    "[구조화 요약 시작]",
    `주제: ${summary.topic}`,
    `핵심 요약: ${summary.shortSummary}`,
    `핵심 포인트: ${summary.keyPoints.map((item) => `- ${item}`).join("\n")}`,
    `근거/수치/사례: ${
      summary.evidence.length > 0
        ? summary.evidence.map((item) => `- ${item}`).join("\n")
        : "- 없음"
    }`,
    `주의점/한계: ${
      summary.cautions.length > 0
        ? summary.cautions.map((item) => `- ${item}`).join("\n")
        : "- 없음"
    }`,
    "[구조화 요약 끝]"
  ].join("\n");

  const generated = await generateText(prompt);
  return `${generated}\n\n출처: ${params.sourceUrl}`;
};
