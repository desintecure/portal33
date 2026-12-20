interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => unknown;
  setHeader: (name: string, value: string) => unknown;
}

const ALLOWED_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'tiktok.com',
  'www.tiktok.com',
  'vt.tiktok.com',
  'vm.tiktok.com',
]);

const MAX_REDIRECTS = 3;
const MAX_BODY_BYTES = 1_500_000;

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

function validateAllowedUrl(rawInput: string): URL | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return null;
  }

  // Normalize to HTTPS and strip any embedded credentials
  parsed.protocol = 'https:';
  parsed.username = '';
  parsed.password = '';
  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractMetaContent(html: string, propertyName: string): string {
  const patternA = new RegExp(
    `<meta[^>]*property=["']${propertyName}["'][^>]*content=["']([^"']*)["'][^>]*>`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${propertyName}["'][^>]*>`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match && match[1] ? decodeHtmlEntities(match[1]).trim() : '';
}

// Instagram og:description often wraps the caption like:
// `123 likes, 4 comments - ahof_official on December 18, 2026: "actual caption".`
function cleanInstagramOgDescription(raw: string): string {
  const match = raw.match(/:\s*["“]([\s\S]*)["”]\.?\s*$/);
  if (match && match[1] !== undefined) {
    return match[1].trim();
  }
  return raw.trim();
}

async function readLimitedText(response: Response): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, MAX_BODY_BYTES);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let totalBytes = 0;
  let result = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        result += decoder.decode(value.subarray(0, MAX_BODY_BYTES - (totalBytes - value.byteLength)), { stream: false });
        break;
      }
      result += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return result + decoder.decode();
}

async function safeFetchWithRedirects(initialUrl: URL): Promise<Response | null> {
  let currentUrl: URL | null = initialUrl;

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    if (!currentUrl) return null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PortalAHOF/1.0)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,ko;q=0.7',
        },
        redirect: 'manual',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return null;
      const resolved = new URL(location, currentUrl.toString());
      currentUrl = validateAllowedUrl(resolved.toString());
      if (!currentUrl) return null;
      continue;
    }

    return response;
  }

  return null;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  try {
    const body = parseBody(req.body);
    const rawUrl = typeof body.url === 'string' ? body.url : '';
    const validatedUrl = validateAllowedUrl(rawUrl);

    if (!validatedUrl) {
      return res.status(400).json({
        caption: '',
        error: 'URL inválida. Informe um link válido do Instagram ou TikTok.',
      });
    }

    const response = await safeFetchWithRedirects(validatedUrl);
    if (!response || !response.ok) {
      return res.status(200).json({
        caption: '',
        message: 'Não foi possível ler a legenda automaticamente. Cole a legenda manualmente na Caixa 2.',
      });
    }

    const html = await readLimitedText(response);
    let extracted = extractMetaContent(html, 'og:description');

    if (extracted && validatedUrl.hostname.toLowerCase().includes('instagram.com')) {
      extracted = cleanInstagramOgDescription(extracted);
    }

    if (!extracted) {
      extracted = extractMetaContent(html, 'og:title');
    }

    // Filter out generic Instagram login/brand fallback strings
    if (/^instagram$/i.test(extracted) || /^entrar • instagram$/i.test(extracted) || /^login • instagram$/i.test(extracted)) {
      extracted = '';
    }

    return res.status(200).json({
      caption: extracted,
      ...(extracted
        ? {}
        : { message: 'O Instagram não liberou a legenda automaticamente para este post. Cole-a manualmente na Caixa 2.' }),
    });
  } catch (error) {
    console.error('Fetch caption error:', error);
    return res.status(200).json({
      caption: '',
      message: 'Não foi possível ler a legenda automaticamente. Cole a legenda manualmente na Caixa 2.',
    });
  }
}
