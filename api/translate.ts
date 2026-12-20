import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => unknown;
  setHeader: (name: string, value: string) => unknown;
}

interface GlossaryEntry {
  term: string;
  meaning: string;
}

const VALID_TONES = new Set(['natural', 'literal', 'fofo']);
const MAX_CAPTION_LENGTH = 4000;
const MAX_GLOSSARY_ITEMS = 50;

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey = '';

function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAi;
}

function parseBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

function sanitizeGlossary(raw: unknown): GlossaryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      term: typeof item.term === 'string' ? item.term.trim().slice(0, 120) : '',
      meaning: typeof item.meaning === 'string' ? item.meaning.trim().slice(0, 300) : '',
    }))
    .filter((item) => item.term.length > 0 && item.meaning.length > 0)
    .slice(0, MAX_GLOSSARY_ITEMS);
}

// Detects captions that contain only emojis, kaomojis, whitespace, or punctuation (no letters/numbers)
function hasTranslatableLetters(text: string): boolean {
  return /\p{L}/u.test(text);
}

function stripOuterQuotes(text: string): string {
  let result = text.trim();
  if (
    (result.startsWith('"') && result.endsWith('"')) ||
    (result.startsWith('“') && result.endsWith('”'))
  ) {
    result = result.slice(1, -1).trim();
  }
  return result;
}

function extractFriendlyErrorMessage(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; code?: number; message?: string };
  const rawMessage = typeof err?.message === 'string' ? err.message : '';
  const statusCode = Number(err?.status ?? err?.code) || 500;

  if (statusCode === 401 || statusCode === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Chave GEMINI_API_KEY inválida ou sem permissão. Verifique a variável GEMINI_API_KEY no painel do Vercel ou em Secrets.',
    };
  }

  if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Limite de uso da API Gemini atingido temporariamente. Aguarde alguns segundos e tente novamente.',
    };
  }

  if (statusCode === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'Modelo de tradução indisponível no momento. Tente novamente em instantes.',
    };
  }

  return {
    status: 500,
    message: 'Erro ao traduzir a legenda com a API Gemini. Tente novamente.',
  };
}

function stripFromAhofHashtag(text: string): string {
  const match = text.match(/#ahof/i);
  if (match && match.index !== undefined) {
    return text.slice(0, match.index).trim();
  }
  return text.trim();
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const body = parseBody(req.body);
  const rawCaption = typeof body.caption === 'string' ? body.caption : '';
  const caption = stripFromAhofHashtag(rawCaption);

  if (!caption) {
    return res.status(200).json({ translated: '' });
  }

  if (caption.length > MAX_CAPTION_LENGTH) {
    return res.status(400).json({ error: `A legenda é muito longa (máximo ${MAX_CAPTION_LENGTH} caracteres).` });
  }

  // Return emoji-only / kaomoji-only captions verbatim without risking unwanted text additions
  if (!hasTranslatableLetters(caption)) {
    return res.status(200).json({ translated: caption });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY não configurada no servidor. Adicione a variável de ambiente GEMINI_API_KEY nas configurações do Vercel.',
    });
  }

  const toneInput = typeof body.tone === 'string' ? body.tone : 'natural';
  const tone = VALID_TONES.has(toneInput) ? toneInput : 'natural';
  const glossary = sanitizeGlossary(body.glossary);

  const toneInstructions: Record<string, string> = {
    natural:
      'Use português brasileiro natural e fluido, fiel ao sentido original, sem exageros nem gírias inventadas.',
    literal:
      'Faça uma tradução mais literal e fiel à estrutura do texto original.',
    fofo:
      'Use português brasileiro leve, carinhoso e descontraído, porém fiel ao sentido exato do texto original.',
  };

  const glossaryContext =
    glossary.length > 0
      ? `\n\nGlossário de referência (use apenas se o termo aparecer na legenda):\n${glossary
          .map((g) => `- ${g.term}: ${g.meaning}`)
          .join('\n')}`
      : '';

  const systemInstruction = `Você é o tradutor oficial do fã-portal brasileiro @portalahof (AHOF - 아홉).
Traduza a legenda fornecida (que pode estar em coreano, inglês, japonês, chinês, tagalo ou misturado) para o português brasileiro.

REGRAS OBRIGATÓRIAS:
1. NUNCA adicione, invente, remova ou substitua emojis, kaomojis (ex: ٩(๑>ᗨ<)۶, ㅠㅜ) ou símbolos. Preserve 100% deles exatamente como no original e na mesma posição. Se o original não tiver emojis, a resposta não deve ter nenhum emoji.
2. NUNCA adicione informações extras, explicações, notas, saudações, hashtags (#AHOF #아홉) ou @AHOF_official que não estejam na legenda original.
3. Traduza exatamente o que está escrito na legenda original, sem acrescentar nem omitir palavras de significado.
4. Preserve as quebras de linha da legenda original.
5. Se a legenda já estiver inteiramente em português, devolva exatamente igual.
6. Estilo da tradução: ${toneInstructions[tone]}${glossaryContext}

Responda APENAS com o texto traduzido, sem aspas extras ao redor e sem comentários.`;

  const ai = getAiClient(apiKey);

  // Single retry on transient upstream/network errors
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: caption,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const rawOutput = interaction.output_text;
      if (!rawOutput || !rawOutput.trim()) {
        throw new Error('Resposta vazia da API Gemini.');
      }

      const translatedText = stripFromAhofHashtag(stripOuterQuotes(rawOutput));
      return res.status(200).json({ translated: translatedText });
    } catch (error: unknown) {
      lastError = error;
      const errObj = error as { status?: number; code?: number };
      const code = Number(errObj?.status ?? errObj?.code) || 0;
      const isTransient = code === 0 || code === 502 || code === 503 || code === 504;
      if (!isTransient || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  console.error('Gemini translation error:', lastError);
  const { status, message } = extractFriendlyErrorMessage(lastError);
  return res.status(status).json({ error: message });
}
