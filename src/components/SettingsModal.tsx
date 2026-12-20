import React, { useState, useEffect } from 'react';
import { AppSettings } from '../types';
import { toSafeHttpUrl } from '../utils/formatter';
import { X, Save, Trash2, Settings as SettingsIcon, AlertCircle } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
  onClearAllData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onClearAllData,
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData(settings);
      setConfirmReset(false);
      setValidationError('');
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleChange = (field: keyof AppSettings, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const fields: Array<keyof AppSettings> = [
      'igDownloadUrl',
      'ttDownloadUrl',
      'igProfileUrl',
      'ttProfileUrl',
    ];
    for (const field of fields) {
      if (!toSafeHttpUrl(formData[field])) {
        setValidationError('Todas as URLs devem ser endereços válidos começando com http:// ou https://.');
        return;
      }
    }
    onSaveSettings(formData);
    onClose();
  };

  const handleConfirmReset = () => {
    onClearAllData();
    setConfirmReset(false);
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

        <div className="flex items-center gap-2 mb-1 pr-8">
          <SettingsIcon className="w-5 h-5 text-[#FF9EBC] shrink-0" />
          <h3 className="text-xl font-bold text-[#E57FA2] font-['Fredoka',sans-serif]">
            Configurações & Links Externos
          </h3>
        </div>
        <p className="text-xs text-[#5E4952]/70 mb-5">
          Configure as URLs dos sites de download e perfis oficiais do AHOF usados no rodapé.
        </p>

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">
              Site de Download do Instagram:
            </label>
            <input
              type="url"
              required
              value={formData.igDownloadUrl}
              onChange={(e) => handleChange('igDownloadUrl', e.target.value)}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">
              Site de Download do TikTok:
            </label>
            <input
              type="url"
              required
              value={formData.ttDownloadUrl}
              onChange={(e) => handleChange('ttDownloadUrl', e.target.value)}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">
              Perfil Oficial do AHOF no Instagram:
            </label>
            <input
              type="url"
              required
              value={formData.igProfileUrl}
              onChange={(e) => handleChange('igProfileUrl', e.target.value)}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5E4952] mb-1">
              Perfil Oficial do AHOF no TikTok:
            </label>
            <input
              type="url"
              required
              value={formData.ttProfileUrl}
              onChange={(e) => handleChange('ttProfileUrl', e.target.value)}
              className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>

          {validationError && (
            <div className="flex items-start gap-1.5 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="pt-2 border-t border-[#FFD2E2]/60 flex flex-wrap items-center justify-between gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-xl transition-colors flex items-center gap-1 cursor-pointer font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar todos os dados</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="text-xs text-white bg-rose-500 hover:bg-rose-600 px-3 py-2 rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  Confirmar limpeza
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs text-[#5E4952] bg-gray-100 hover:bg-gray-200 px-2.5 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Não
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-xs font-medium text-[#5E4952]/75 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="bg-[#FF9EBC] hover:bg-[#f48bb0] text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Salvar</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
