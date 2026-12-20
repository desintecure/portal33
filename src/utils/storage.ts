import { SavedPost, AppSettings, GlossaryItem, DEFAULT_SETTINGS, DEFAULT_GLOSSARY } from '../types';
import { toSafeHttpUrl } from './formatter';

const LAST_INSTAGRAM_KEY = 'ahof_last_instagram';
const LAST_TIKTOK_KEY = 'ahof_last_tiktok';
const SETTINGS_KEY = 'ahof_app_settings';
const GLOSSARY_KEY = 'ahof_glossary';

function isValidSavedPost(value: unknown, expectedNetwork: 'instagram' | 'tiktok'): value is SavedPost {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.link === 'string' &&
    typeof obj.memberName === 'string' &&
    typeof obj.memberEmoji === 'string' &&
    typeof obj.timestamp === 'string' &&
    (obj.network === expectedNetwork || obj.network === undefined)
  );
}

export function getSavedPost(network: 'instagram' | 'tiktok'): SavedPost | null {
  try {
    const key = network === 'instagram' ? LAST_INSTAGRAM_KEY : LAST_TIKTOK_KEY;
    const data = localStorage.getItem(key);
    if (!data) return null;
    const parsed: unknown = JSON.parse(data);
    if (!isValidSavedPost(parsed, network)) return null;
    return {
      link: parsed.link,
      caption: typeof parsed.caption === 'string' ? parsed.caption : '',
      memberName: parsed.memberName,
      memberEmoji: parsed.memberEmoji,
      timestamp: parsed.timestamp,
      network,
    };
  } catch (e) {
    console.error('Error reading saved post from localStorage', e);
    return null;
  }
}

export function savePost(network: 'instagram' | 'tiktok', post: SavedPost): void {
  try {
    const key = network === 'instagram' ? LAST_INSTAGRAM_KEY : LAST_TIKTOK_KEY;
    localStorage.setItem(key, JSON.stringify(post));
  } catch (e) {
    console.error('Error saving post to localStorage', e);
  }
}

export function clearSavedPost(network: 'instagram' | 'tiktok'): void {
  try {
    const key = network === 'instagram' ? LAST_INSTAGRAM_KEY : LAST_TIKTOK_KEY;
    localStorage.removeItem(key);
  } catch (e) {
    console.error('Error clearing saved post from localStorage', e);
  }
}

export function getAppSettings(): AppSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(data) as Partial<AppSettings>;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    return {
      igDownloadUrl: toSafeHttpUrl(parsed.igDownloadUrl ?? '') ?? DEFAULT_SETTINGS.igDownloadUrl,
      ttDownloadUrl: toSafeHttpUrl(parsed.ttDownloadUrl ?? '') ?? DEFAULT_SETTINGS.ttDownloadUrl,
      igProfileUrl: toSafeHttpUrl(parsed.igProfileUrl ?? '') ?? DEFAULT_SETTINGS.igProfileUrl,
      ttProfileUrl: toSafeHttpUrl(parsed.ttProfileUrl ?? '') ?? DEFAULT_SETTINGS.ttProfileUrl,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    const sanitized: AppSettings = {
      igDownloadUrl: toSafeHttpUrl(settings.igDownloadUrl) ?? DEFAULT_SETTINGS.igDownloadUrl,
      ttDownloadUrl: toSafeHttpUrl(settings.ttDownloadUrl) ?? DEFAULT_SETTINGS.ttDownloadUrl,
      igProfileUrl: toSafeHttpUrl(settings.igProfileUrl) ?? DEFAULT_SETTINGS.igProfileUrl,
      ttProfileUrl: toSafeHttpUrl(settings.ttProfileUrl) ?? DEFAULT_SETTINGS.ttProfileUrl,
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
  } catch (e) {
    console.error('Error saving settings', e);
  }
}

export function getGlossary(): GlossaryItem[] {
  try {
    const data = localStorage.getItem(GLOSSARY_KEY);
    if (!data) return [...DEFAULT_GLOSSARY];
    const parsed: unknown = JSON.parse(data);
    if (!Array.isArray(parsed)) return [...DEFAULT_GLOSSARY];
    return parsed
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id ? item.id : String(idx + 1),
        term: typeof item.term === 'string' ? item.term.trim() : '',
        meaning: typeof item.meaning === 'string' ? item.meaning.trim() : '',
      }))
      .filter((item) => item.term.length > 0 && item.meaning.length > 0);
  } catch {
    return [...DEFAULT_GLOSSARY];
  }
}

export function saveGlossary(glossary: GlossaryItem[]): void {
  try {
    localStorage.setItem(GLOSSARY_KEY, JSON.stringify(glossary));
  } catch (e) {
    console.error('Error saving glossary', e);
  }
}

export function clearAllAppData(): void {
  try {
    localStorage.removeItem(LAST_INSTAGRAM_KEY);
    localStorage.removeItem(LAST_TIKTOK_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(GLOSSARY_KEY);
  } catch (e) {
    console.error('Error clearing all app data', e);
  }
}
