export interface Member {
  id: string;
  name: string;
  emoji: string;
  isGroup?: boolean;
}

export interface SavedPost {
  link: string;
  caption: string;
  memberName: string;
  memberEmoji: string;
  timestamp: string;
  network: 'instagram' | 'tiktok';
}

export interface AppSettings {
  igDownloadUrl: string;
  ttDownloadUrl: string;
  igProfileUrl: string;
  ttProfileUrl: string;
}

export interface GlossaryItem {
  id: string;
  term: string;
  meaning: string;
}

export const OFFICIAL_MEMBERS: Member[] = [
  { id: 'shuaibo', name: 'Shuaibo', emoji: '🐸' },
  { id: 'jeongwoo', name: 'Jeongwoo', emoji: '🐶' },
  { id: 'woongki', name: 'Woongki', emoji: '🐤' },
  { id: 'jl', name: 'JL', emoji: '🦌' },
  { id: 'juwon', name: 'Juwon', emoji: '🐯' },
  { id: 'daisuke', name: 'Daisuke', emoji: '🐻' },
  { id: 'chihen', name: 'Chihen', emoji: '🐰' },
  { id: 'steven', name: 'Steven', emoji: '🦊' },
  { id: 'han', name: 'Han', emoji: '🐈‍⬛' },
  { id: 'ahof', name: 'AHOF (OT9 / Grupo)', emoji: '✨', isGroup: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  igDownloadUrl: 'https://share.google/VQC6DFi50XnBGng4q',
  ttDownloadUrl: 'https://share.google/rRyxvIwEcy4leHIqf',
  igProfileUrl: 'https://www.instagram.com/ahof_official/',
  ttProfileUrl: 'https://www.tiktok.com/@ahof_official',
};

export const DEFAULT_GLOSSARY: GlossaryItem[] = [
  { id: '1', term: '아홉 (AHOF)', meaning: 'Nome do grupo K-pop formado por 9 membros.' },
  { id: '2', term: '막내 (Maknae)', meaning: 'O membro mais jovem do grupo.' },
  { id: '3', term: '컴백 (Comeback)', meaning: 'Retorno do grupo com novas músicas e álbuns.' },
];
