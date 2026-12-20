import React from 'react';
import { AppSettings, DEFAULT_SETTINGS } from '../types';
import { toSafeHttpUrl } from '../utils/formatter';
import { Download, ExternalLink, BookOpen, Settings as SettingsIcon } from 'lucide-react';

interface FooterShortcutsProps {
  activeTab: 'instagram' | 'tiktok';
  settings: AppSettings;
  onOpenGlossary: () => void;
  onOpenSettings: () => void;
}

export const FooterShortcuts: React.FC<FooterShortcutsProps> = ({
  activeTab,
  settings,
  onOpenGlossary,
  onOpenSettings,
}) => {
  const rawDownloadUrl = activeTab === 'instagram' ? settings.igDownloadUrl : settings.ttDownloadUrl;
  const rawProfileUrl = activeTab === 'instagram' ? settings.igProfileUrl : settings.ttProfileUrl;
  const fallbackDownload = activeTab === 'instagram' ? DEFAULT_SETTINGS.igDownloadUrl : DEFAULT_SETTINGS.ttDownloadUrl;
  const fallbackProfile = activeTab === 'instagram' ? DEFAULT_SETTINGS.igProfileUrl : DEFAULT_SETTINGS.ttProfileUrl;

  const downloadUrl = toSafeHttpUrl(rawDownloadUrl) ?? fallbackDownload;
  const profileUrl = toSafeHttpUrl(rawProfileUrl) ?? fallbackProfile;
  const networkName = activeTab === 'instagram' ? 'Instagram' : 'TikTok';

  return (
    <div className="mt-6 pt-4 border-t border-[#FFD2E2]/60 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs text-[#E57FA2]">
      {/* Baixar mídia */}
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 hover:text-[#d1688d] transition-colors bg-[#FFF5F8] hover:bg-[#FFE0EC] px-3 py-1.5 rounded-full border border-[#FFD2E2]"
        title={`Abrir site para baixar mídia do ${networkName}`}
      >
        <Download className="w-3.5 h-3.5 text-[#FF9EBC]" />
        <span>Baixar do {networkName}</span>
        <ExternalLink className="w-3 h-3 opacity-60" />
      </a>

      {/* Perfil oficial AHOF */}
      <a
        href={profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 hover:text-[#d1688d] transition-colors bg-[#FFF5F8] hover:bg-[#FFE0EC] px-3 py-1.5 rounded-full border border-[#FFD2E2]"
        title={`Abrir perfil oficial do AHOF no ${networkName}`}
      >
        <span>✨</span>
        <span>AHOF no {networkName}</span>
        <ExternalLink className="w-3 h-3 opacity-60" />
      </a>

      {/* Membros & Glossário */}
      <button
        type="button"
        onClick={onOpenGlossary}
        className="flex items-center gap-1.5 hover:text-[#d1688d] transition-colors bg-[#FFF5F8] hover:bg-[#FFE0EC] px-3 py-1.5 rounded-full border border-[#FFD2E2] cursor-pointer"
        title="Editar glossário e termos do fandom para o Gemini"
      >
        <BookOpen className="w-3.5 h-3.5 text-[#FF9EBC]" />
        <span>Membros & Glossário</span>
      </button>

      {/* Configurações */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex items-center gap-1.5 hover:text-[#d1688d] transition-colors bg-[#FFF5F8] hover:bg-[#FFE0EC] px-3 py-1.5 rounded-full border border-[#FFD2E2] cursor-pointer"
        title="Configurações e links externos"
      >
        <SettingsIcon className="w-3.5 h-3.5 text-[#FF9EBC]" />
        <span>Configurações</span>
      </button>
    </div>
  );
};
