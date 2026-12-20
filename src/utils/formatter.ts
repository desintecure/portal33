export function cleanPostLink(rawLink: string): string {
  if (!rawLink) return '';
  let cleaned = rawLink.trim();

  // Remove hash fragment and tracking query parameters
  const hashIndex = cleaned.indexOf('#');
  if (hashIndex !== -1) {
    cleaned = cleaned.substring(0, hashIndex);
  }

  const queryIndex = cleaned.indexOf('?');
  if (queryIndex !== -1) {
    cleaned = cleaned.substring(0, queryIndex);
  }

  // Remove trailing slashes
  cleaned = cleaned.replace(/\/+$/, '');

  // Remove https://, http://, www.
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  cleaned = cleaned.replace(/^www\./i, '');

  return cleaned;
}

/**
 * Validates and converts a user-supplied URL to a safe http/https URL.
 * Returns null if the scheme is unsafe (e.g., javascript:, data:, vbscript:).
 */
export function toSafeHttpUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface PostFormatParams {
  memberName: string;
  memberEmoji: string;
  isGroup?: boolean;
  network: 'Instagram' | 'TikTok';
  caption: string;
  link: string;
}

/**
 * Cuts the caption starting at the first occurrence of #AHOF (case-insensitive)
 * and trims surrounding whitespace.
 */
export function stripFromAhofHashtag(text: string): string {
  if (!text) return '';
  const match = text.match(/#ahof/i);
  if (match && match.index !== undefined) {
    return text.slice(0, match.index).trim();
  }
  return text.trim();
}

export function generatePostText({
  memberName,
  memberEmoji,
  isGroup,
  network,
  caption,
  link,
}: PostFormatParams): string {
  const cleanedLink = cleanPostLink(link);
  const trimmedCaption = stripFromAhofHashtag(caption || '');

  const parts: string[] = [];
  if (isGroup) {
    parts.push(`Atualização do AHOF no ${network}`);
  } else {
    parts.push(`Atualização de ${memberName} no ${network} ${memberEmoji}`.trim());
  }

  if (trimmedCaption) {
    const formattedCaption =
      trimmedCaption.startsWith('"') && trimmedCaption.endsWith('"')
        ? trimmedCaption
        : `"${trimmedCaption}"`;
    parts.push(formattedCaption);
  }

  if (cleanedLink) {
    parts.push(`🔗 ${cleanedLink}`);
  }

  parts.push('#AHOF #아홉\n@AHOF_official');

  return parts.join('\n\n');
}
