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
  'm.tiktok.com',
  'vt.tiktok.com',
  'vm.tiktok.com',
]);

const MAX_REDIRECTS = 5;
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

  parsed.protocol = 'https:';
  parsed.username = '';
  parsed.password = '';
  return parsed;
}

function isTikTokHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === 'tiktok.com' || host.endsWith('.tiktok.com');
}

function stripFromAhofHashtag(text: string): string {
  const match = text.match(/#ahof/i);
  if (match && match.index !== undefined) {
    return text.slice(0, match.index).trim();
  }
  return text.trim();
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

function cleanInstagramOgDescription(raw: string): string {
  const match = raw.match(/:\s*["“]([\s\S]*)["”]\.?\s*$/);
  if (match && match[1] !== undefined) {
    return match[1].trim();
  }
  return raw.trim();
}

function cleanTikTokFallbackTitle(raw: string): string {
  // Remove generic TikTok wrapper titles
  const trimmed = raw.trim();
  if (/^tiktok(\s*[-·|•]\s*make your day)?$/i.test(trimmed)) return '';
  if (/^tiktok\s*[·|•]\s*@[\w.]+$/i.test(trimmed)) return '';
  return trimmed;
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

async function safeFetchWithRedirects(
  initialUrl: URL,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<{ response: Response; finalUrl: URL } | null> {
  let currentUrl: URL | null = initialUrl;

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    if (!currentUrl) return null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    let response: Response;
    try {
      response = await fetch(currentUrl.toString(), {
        method,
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

    return { response, finalUrl: currentUrl };
  }

  return null;
}

async function fetchTikTokPublicApiCaption(url: URL): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const endpoint = `https://www.tikwm.com/api/?url=${encodeURIComponent(url.toString())}`;
    const res = await fetch(endpoint, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PortalAHOF/1.0)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return '';
    const json = (await res.json()) as {
      code?: number;
      data?: { title?: unknown; content_desc?: unknown };
    };
    if (json.code !== 0 || !json.data) return '';

    if (Array.isArray(json.data.content_desc)) {
      const joined = json.data.content_desc
        .filter((line): line is string => typeof line === 'string')
        .join('\n')
        .trim();
      if (joined) return joined;
    }

    if (typeof json.data.title === 'string' && json.data.title.trim()) {
      return json.data.title.trim();
    }

    return '';
  } catch {
    return '';
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchTikTokOEmbedCaption(url: URL): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const cleanUrl = new URL(url.toString());
    cleanUrl.search = '';
    cleanUrl.hash = '';
    const oembedEndpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl.toString())}`;
    const res = await fetch(oembedEndpoint, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PortalAHOF/1.0)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return '';
    const data = (await res.json()) as { title?: unknown };
    return typeof data.title === 'string' ? data.title.trim() : '';
  } catch {
    return '';
  } finally {
    clearTimeout(timeoutId);
  }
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

    let extracted = '';
    const isTikTok = isTikTokHost(validatedUrl.hostname);

    if (isTikTok) {
      // 1. Primary: public TikTok metadata endpoint (supports short vt/vm links, videos, and photo posts)
      extracted = await fetchTikTokPublicApiCaption(validatedUrl);

      // 2. Fallback: official oEmbed + OpenGraph on resolved URL
      if (!extracted) {
        extracted = await fetchTikTokOEmbedCaption(validatedUrl);
      }

      if (!extracted) {
        const fetched = await safeFetchWithRedirects(validatedUrl, 'GET');
        if (fetched) {
          extracted = await fetchTikTokOEmbedCaption(fetched.finalUrl);

          if (!extracted) {
            extracted = await fetchTikTokPublicApiCaption(fetched.finalUrl);
          }

          if (!extracted && fetched.response.ok) {
            const html = await readLimitedText(fetched.response);
            extracted =
              cleanTikTokFallbackTitle(extractMetaContent(html, 'og:description')) ||
              cleanTikTokFallbackTitle(extractMetaContent(html, 'og:title'));
          }
        }
      }
    } else {
      const fetched = await safeFetchWithRedirects(validatedUrl, 'GET');
      if (!fetched || !fetched.response.ok) {
        return res.status(200).json({
          caption: '',
          message: 'Não foi possível ler a legenda automaticamente. Cole a legenda manualmente na Caixa 2.',
        });
      }

      const html = await readLimitedText(fetched.response);
      extracted = extractMetaContent(html, 'og:description');
      if (extracted) {
        extracted = cleanInstagramOgDescription(extracted);
      }
      if (!extracted) {
        extracted = extractMetaContent(html, 'og:title');
      }
      if (/^instagram$/i.test(extracted) || /^(entrar|login)\s*[•·-]\s*instagram$/i.test(extracted)) {
        extracted = '';
      }
    }

    const hadTextBeforeCut = extracted.trim().length > 0;
    const cleanedCaption = stripFromAhofHashtag(extracted);
    const networkLabel = isTikTok ? 'TikTok' : 'Instagram';

    if (!cleanedCaption && hadTextBeforeCut) {
      return res.status(200).json({
        caption: '',
        message: `Legenda lida do ${networkLabel}, mas continha apenas hashtags a partir de #AHOF.`,
      });
    }

    return res.status(200).json({
      caption: cleanedCaption,
      ...(cleanedCaption
        ? {}
        : {
            message: `O ${networkLabel} não liberou a legenda automaticamente para este post. Cole-a manualmente na Caixa 2.`,
          }),
    });
  } catch (error) {
    console.error('Fetch caption error:', error);
    return res.status(200).json({
      caption: '',
      message: 'Não foi possível ler a legenda automaticamente. Cole a legenda manualmente na Caixa 2.',
    });
  }
}
