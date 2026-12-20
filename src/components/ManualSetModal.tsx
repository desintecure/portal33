import React, { useState, useEffect } from 'react';
import { OFFICIAL_MEMBERS, SavedPost } from '../types';
import { cleanPostLink } from '../utils/formatter';
import { X, Check, AlertCircle } from 'lucide-react';

interface ManualSetModalProps {
  network: 'instagram' | 'tiktok';
  isOpen: boolean;
  onClose: () => void;
  onSave: (post: SavedPost) => void;
}

export const ManualSetModal: React.FC<ManualSetModalProps> = ({
  network,
  isOpen,
  onClose,
  onSave,
}) => {
  const [link, setLink] = useState('');
  const [caption, setCaption] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('shuaibo');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLink('');
      setCaption('');
      setSelectedMemberId('shuaibo');
      setValidationError('');
    }
  }, [isOpen, network]);

  if (!isOpen) return null;

  const networkName = network === 'instagram' ? 'Instagram' : 'TikTok';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanPostLink(link);
    if (!cleaned) {
      setValidationError('Informe o link do post para salvar.');
      return;
    }

    const member = OFFICIAL_MEMBERS.find((m) => m.id === selectedMemberId) || OFFICIAL_MEMBERS[0];
    const now = new Date();
    const timestamp =
      now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    onSave({
      link: cleaned,
      caption: caption.trim(),
      memberName: member.isGroup ? 'AHOF' : member.name,
      memberEmoji: member.emoji,
      timestamp,
      network,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#FFD2E2] relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-[#E57FA2] mb-1 pr-8 font-['Fredoka',sans-serif]">
          Definir último post no {networkName}
        </h3>
        <p className="text-xs text-[#5E4952]/70 mb-5">
          Insira manualmente onde parou para registrar o último post salvo.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">Membro principal:</label>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3 py-2 text-sm text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            >
              {OFFICIAL_MEMBERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.emoji} {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">Link do post:</label>
            <input
              type="text"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder={network === 'instagram' ? 'Ex: instagram.com/p/...' : 'Ex: vt.tiktok.com/...'}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2 text-sm text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
            {link.trim() && (
              <p className="text-[11px] text-[#5E4952]/65 mt-1 break-all">
                Link limpo: <span className="text-[#E57FA2] font-mono">{cleanPostLink(link)}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">Legenda curta (opcional):</label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ex: 😋"
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl p-3 text-sm text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>

          {validationError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#FFD2E2]/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#5E4952]/75 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-[#FF9EBC] hover:bg-[#f48bb0] text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Salvar registro</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
