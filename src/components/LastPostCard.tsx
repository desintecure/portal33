import React, { useState } from 'react';
import { SavedPost } from '../types';
import { copyToClipboard, toSafeHttpUrl } from '../utils/formatter';
import { ExternalLink, Copy, Check, Trash2, Edit3, Bookmark } from 'lucide-react';

interface LastPostCardProps {
  network: 'instagram' | 'tiktok';
  savedPost: SavedPost | null;
  onClear: () => void;
  onOpenManualSet: () => void;
  onLoadIntoGenerator: (post: SavedPost) => void;
}

export const LastPostCard: React.FC<LastPostCardProps> = ({
  network,
  savedPost,
  onClear,
  onOpenManualSet,
  onLoadIntoGenerator,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const networkName = network === 'instagram' ? 'Instagram' : 'TikTok';

  const safeHref = savedPost ? toSafeHttpUrl(savedPost.link) : null;

  const handleCopyLink = async (e: React.MouseEvent, link: string) => {
    e.stopPropagation();
    const textToCopy = toSafeHttpUrl(link) ?? link;
    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="bg-[#FFF9FB] border border-[#FFD2E2] rounded-2xl p-4 sm:p-5 shadow-sm transition-all hover:shadow-md mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-[#E57FA2] font-semibold text-sm sm:text-base">
          <Bookmark className="w-4 h-4 text-[#FF9EBC] shrink-0" />
          <span>Último post salvo no {networkName}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenManualSet}
            className="text-xs font-medium text-[#E57FA2] hover:text-[#d1688d] bg-[#FFE0EC] hover:bg-[#ffd1e3] px-2.5 py-1 rounded-full transition-colors cursor-pointer flex items-center gap-1"
            title="Definir manualmente onde parou"
          >
            <Edit3 className="w-3 h-3" />
            <span>Definir manualmente</span>
          </button>
          {savedPost && !confirmingClear && (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="text-xs font-medium text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-full transition-colors cursor-pointer flex items-center gap-1"
              title="Limpar registro"
            >
              <Trash2 className="w-3 h-3" />
              <span>Limpar</span>
            </button>
          )}
          {savedPost && confirmingClear && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setConfirmingClear(false);
                }}
                className="text-xs font-semibold text-white bg-rose-500 hover:bg-rose-600 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="text-xs font-medium text-[#5E4952] bg-white border border-[#FFD2E2] hover:bg-[#FFF5F8] px-2 py-1 rounded-full transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {savedPost ? (
        <div className="bg-white rounded-xl p-3.5 border border-[#FFD2E2]/60 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">{savedPost.memberEmoji}</span>
              <span className="font-semibold text-[#5E4952] text-sm sm:text-base">{savedPost.memberName}</span>
            </div>
            <span className="text-xs text-[#5E4952]/60">{savedPost.timestamp}</span>
          </div>

          {savedPost.caption ? (
            <p className="text-xs sm:text-sm text-[#5E4952]/90 italic bg-[#FFF5F8] p-2 rounded-lg border border-[#FFE0EC] line-clamp-2 whitespace-pre-wrap">
              "{savedPost.caption}"
            </p>
          ) : (
            <p className="text-xs text-[#5E4952]/55 italic bg-[#FFF5F8] p-2 rounded-lg border border-[#FFE0EC]">
              Sem legenda salva.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-gray-100 mt-0.5">
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#E57FA2] hover:underline flex items-center gap-1 truncate max-w-[210px] sm:max-w-xs"
                title={savedPost.link}
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">{savedPost.link}</span>
              </a>
            ) : (
              <span className="text-xs text-[#5E4952]/70 truncate max-w-[210px] sm:max-w-xs">
                {savedPost.link}
              </span>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => void handleCopyLink(e, savedPost.link)}
                className="text-[11px] bg-[#FFE0EC] hover:bg-[#ffd1e3] text-[#E57FA2] px-2 py-1 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                title="Copiar link"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedLink ? 'Copiado!' : 'Copiar link'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLoadIntoGenerator(savedPost)}
                className="text-[11px] bg-[#FF9EBC] hover:bg-[#f48bb0] text-white px-2.5 py-1 rounded-md transition-colors cursor-pointer shadow-xs"
                title="Carregar dados no gerador abaixo"
              >
                Carregar no gerador
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white/60 rounded-xl p-4 text-center border border-dashed border-[#FFD2E2]">
          <p className="text-xs sm:text-sm text-[#5E4952]/65">
            Nenhum post salvo no {networkName} ainda.
          </p>
          <button
            type="button"
            onClick={onOpenManualSet}
            className="mt-2 text-xs text-[#E57FA2] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <span>+ Adicionar manualmente o último post</span>
          </button>
        </div>
      )}
    </div>
  );
};
