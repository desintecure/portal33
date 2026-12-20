import React, { useState, useEffect } from 'react';
import { GlossaryItem, OFFICIAL_MEMBERS } from '../types';
import { X, Plus, Trash2, Save, BookOpen } from 'lucide-react';

interface GlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  glossary: GlossaryItem[];
  onSaveGlossary: (items: GlossaryItem[]) => void;
}

export const GlossaryModal: React.FC<GlossaryModalProps> = ({
  isOpen,
  onClose,
  glossary,
  onSaveGlossary,
}) => {
  const [items, setItems] = useState<GlossaryItem[]>(glossary);
  const [newTerm, setNewTerm] = useState('');
  const [newMeaning, setNewMeaning] = useState('');

  useEffect(() => {
    if (isOpen) {
      setItems(glossary);
      setNewTerm('');
      setNewMeaning('');
    }
  }, [isOpen, glossary]);

  if (!isOpen) return null;

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim() || !newMeaning.trim()) return;

    const newItem: GlossaryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      term: newTerm.trim(),
      meaning: newMeaning.trim(),
    };

    setItems((prev) => [...prev, newItem]);
    setNewTerm('');
    setNewMeaning('');
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = () => {
    onSaveGlossary(items);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#FFD2E2] relative max-h-[90vh] flex flex-col">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1 pr-8">
          <BookOpen className="w-5 h-5 text-[#FF9EBC] shrink-0" />
          <h3 className="text-xl font-bold text-[#E57FA2] font-['Fredoka',sans-serif]">
            Membros & Glossário do AHOF
          </h3>
        </div>
        <p className="text-xs text-[#5E4952]/70 mb-4">
          Gerencie termos, gírias e explicações usadas nas traduções para manter contexto de fã-clube.
        </p>

        {/* Official Members Reference list */}
        <div className="mb-4 bg-[#FFF5F8] p-3 rounded-2xl border border-[#FFE0EC]">
          <h4 className="text-xs font-semibold text-[#E57FA2] mb-2">Lista Oficial de Membros e Emojis:</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs text-[#5E4952]">
            {OFFICIAL_MEMBERS.map((m) => (
              <div key={m.id} className="bg-white px-2 py-1 rounded-lg border border-[#FFD2E2]/60 flex items-center gap-1">
                <span>{m.emoji}</span>
                <span className="font-medium truncate">{m.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Glossary Items List */}
        <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 mb-4 min-h-[80px]">
          <h4 className="text-xs font-semibold text-[#E57FA2]">Glossário personalizado:</h4>
          {items.length === 0 ? (
            <p className="text-xs text-[#5E4952]/60 text-center py-4">Nenhum termo cadastrado no glossário.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-2 bg-[#FFF9FB] p-2.5 rounded-xl border border-[#FFD2E2]">
                <div className="min-w-0">
                  <span className="font-semibold text-xs text-[#5E4952]">{item.term}:</span>
                  <p className="text-xs text-[#5E4952]/80 break-words">{item.meaning}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="text-rose-400 hover:text-rose-600 p-1 transition-colors cursor-pointer shrink-0"
                  title="Remover termo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Add new term form */}
        <form onSubmit={handleAddItem} className="bg-[#FFF9FB] p-3 rounded-2xl border border-[#FFD2E2] flex flex-col gap-2 mb-4">
          <span className="text-xs font-semibold text-[#E57FA2]">Adicionar novo termo/gíria:</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder="Termo (ex: 덕질)"
              className="bg-white border border-[#FFD2E2] rounded-xl px-3 py-1.5 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
            <input
              type="text"
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="Significado / contexto"
              className="bg-white border border-[#FFD2E2] rounded-xl px-3 py-1.5 text-xs text-[#5E4952] focus:outline-none focus:ring-2 focus:ring-[#FF9EBC]"
            />
          </div>
          <button
            type="submit"
            disabled={!newTerm.trim() || !newMeaning.trim()}
            className="self-end bg-[#FFE0EC] hover:bg-[#ffd1e3] text-[#E57FA2] text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 cursor-pointer mt-1 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar ao glossário</span>
          </button>
        </form>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#FFD2E2]/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#5E4952]/75 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="bg-[#FF9EBC] hover:bg-[#f48bb0] text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar alterações</span>
          </button>
        </div>
      </div>
    </div>
  );
};
