import React, { useState, useEffect, useRef } from 'react';
import { OFFICIAL_MEMBERS, GlossaryItem, SavedPost } from '../types';
import {
  cleanPostLink,
  copyToClipboard,
  generatePostText,
  stripFromAhofHashtag,
} from '../utils/formatter';
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Link as LinkIcon,
  MessageSquare,
  Users,
  Info,
} from 'lucide-react';

interface GeneratorCardProps {
  network: 'instagram' | 'tiktok';
  glossary: GlossaryItem[];
  savedPost: SavedPost | null;
  onSaveLastPost: (postData: { link: string; caption: string; memberName: string; memberEmoji: string }) => void;
  initialLoadPost?: SavedPost | null;
  onConsumeLoadPost?: () => void;
}

export const GeneratorCard: React.FC<GeneratorCardProps> = ({
  network,
  glossary,
  savedPost,
  onSaveLastPost,
  initialLoadPost,
  onConsumeLoadPost,
}) => {
  const [linkInput, setLinkInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(['shuaibo']);
  const [tone, setTone] = useState<'natural' | 'literal' | 'fofo'>('natural');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isFetchingCaption, setIsFetchingCaption] = useState(false);
  const [fetchNotice, setFetchNotice] = useState('');
  const [generatedPostText, setGeneratedPostText] = useState('');
  const [copiedPost, setCopiedPost] = useState(false);
  const [autoSavedNotice, setAutoSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const lastFetchedLinkRef = useRef('');

  // Handle loading a saved post into the generator (only for matching network)
  useEffect(() => {
    if (!initialLoadPost || initialLoadPost.network !== network) return;

    setLinkInput(initialLoadPost.link || '');
    setCaptionInput(initialLoadPost.caption || '');
    lastFetchedLinkRef.current = cleanPostLink(initialLoadPost.link || '');
    setErrorMsg('');
    setFetchNotice('');

    // Match saved member name(s) back to member chips
    const matchedIds = OFFICIAL_MEMBERS.filter((m) =>
      m.isGroup
        ? initialLoadPost.memberName === 'AHOF' || initialLoadPost.memberName === m.name
        : initialLoadPost.memberName.split(' e ').includes(m.name)
    ).map((m) => m.id);

    if (matchedIds.length > 0) {
      setSelectedMemberIds(matchedIds);
    }

    onConsumeLoadPost?.();
  }, [initialLoadPost, network, onConsumeLoadPost]);

  const isSupportedLinkForNetwork = (rawUrl: string): boolean => {
    const cleaned = cleanPostLink(rawUrl).toLowerCase();
    if (!cleaned) return false;
    return network === 'instagram'
      ? cleaned.includes('instagram.com')
      : cleaned.includes('tiktok.com');
  };

  const fetchCaptionFromLink = async (urlToFetch: string) => {
    const cleaned = cleanPostLink(urlToFetch);
    if (!cleaned || !isSupportedLinkForNetwork(urlToFetch) || cleaned === lastFetchedLinkRef.current) {
      return;
    }

    const networkLabel = network === 'instagram' ? 'Instagram' : 'TikTok';
    lastFetchedLinkRef.current = cleaned;
    setIsFetchingCaption(true);
    setFetchNotice('');

    try {
      const res = await fetch('/api/fetch-caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlToFetch }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setFetchNotice('Não foi possível ler a legenda automaticamente. Cole-a manualmente abaixo.');
        return;
      }

      const data = (await res.json()) as { caption?: string; message?: string; error?: string };
      if (data.caption) {
        setCaptionInput(stripFromAhofHashtag(data.caption));
        setFetchNotice(`Legenda do ${networkLabel} preenchida automaticamente.`);
      } else if (data.message || data.error) {
        setFetchNotice(data.message || data.error || '');
      }
    } catch (e) {
      console.error('Error fetching caption:', e);
      setFetchNotice('Não foi possível ler a legenda automaticamente. Cole-a manualmente abaixo.');
    } finally {
      setIsFetchingCaption(false);
    }
  };

  const handleLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLinkInput(e.target.value);
    setFetchNotice('');
  };

  const handleLinkPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && isSupportedLinkForNetwork(pastedText) && !captionInput.trim()) {
      void fetchCaptionFromLink(pastedText);
    }
  };

  const handleLinkBlur = () => {
    if (linkInput.trim() && isSupportedLinkForNetwork(linkInput) && !captionInput.trim()) {
      void fetchCaptionFromLink(linkInput);
    }
  };

  const handleMemberToggle = (memberId: string) => {
    const member = OFFICIAL_MEMBERS.find((m) => m.id === memberId);
    if (!member) return;

    if (member.isGroup) {
      setSelectedMemberIds([memberId]);
      return;
    }

    let current = selectedMemberIds.filter((id) => {
      const m = OFFICIAL_MEMBERS.find((item) => item.id === id);
      return !m?.isGroup;
    });

    if (current.includes(memberId)) {
      current = current.filter((id) => id !== memberId);
      if (current.length === 0) current = ['shuaibo'];
    } else {
      current.push(memberId);
    }
    setSelectedMemberIds(current);
  };

  const getFormattedMemberInfo = () => {
    const selected = OFFICIAL_MEMBERS.filter((m) => selectedMemberIds.includes(m.id));
    if (selected.length === 0) {
      return { name: 'Shuaibo', emoji: '🐸', isGroup: false };
    }
    if (selected.length === 1 && selected[0].isGroup) {
      return { name: 'AHOF', emoji: selected[0].emoji, isGroup: true };
    }
    if (selected.length === 1) {
      return { name: selected[0].name, emoji: selected[0].emoji, isGroup: false };
    }

    const names = selected.map((s) => s.name).join(' e ');
    const emojis = selected.map((s) => s.emoji).join('');
    return { name: names, emoji: emojis, isGroup: false };
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    setAutoSavedNotice(false);
    setIsGenerating(true);

    try {
      let finalTranslated = stripFromAhofHashtag(captionInput);

      if (finalTranslated) {
        const response = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            caption: finalTranslated,
            tone,
            glossary,
          }),
        });

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(
            'A rota de tradução (/api/translate) não respondeu em JSON. Verifique se o site foi publicado com as funções serverless e a variável GEMINI_API_KEY.'
          );
        }

        const data = (await response.json()) as { translated?: string; error?: string };
        if (!response.ok || data.error) {
          throw new Error(data.error || 'Erro ao traduzir a legenda com a API Gemini.');
        }

        if (typeof data.translated !== 'string') {
          throw new Error('Resposta inválida recebida do servidor de tradução.');
        }

        finalTranslated = data.translated;
      }

      const { name, emoji, isGroup } = getFormattedMemberInfo();
      const networkLabel = network === 'instagram' ? 'Instagram' : 'TikTok';
      const cleanedLink = cleanPostLink(linkInput);

      const fullText = generatePostText({
        memberName: name,
        memberEmoji: emoji,
        isGroup,
        network: networkLabel,
        caption: finalTranslated,
        link: cleanedLink,
      });

      setGeneratedPostText(fullText);

      if (cleanedLink) {
        onSaveLastPost({
          link: cleanedLink,
          caption: finalTranslated,
          memberName: name,
          memberEmoji: emoji,
        });
        setAutoSavedNotice(true);
        setTimeout(() => setAutoSavedNotice(false), 3000);
      }
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Erro ao gerar descrição com Gemini.';
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyPost = async () => {
    if (!generatedPostText) return;
    const ok = await copyToClipboard(generatedPostText);
    if (ok) {
      setCopiedPost(true);
      setTimeout(() => setCopiedPost(false), 2000);
    } else {
      setErrorMsg('Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.');
    }
  };

  const cleanedCurrentLink = cleanPostLink(linkInput);
  const isDuplicateLink =
    Boolean(cleanedCurrentLink) &&
    Boolean(savedPost?.link) &&
    cleanPostLink(savedPost!.link) === cleanedCurrentLink;

  const charCount = generatedPostText.length;
  const isOverLimit = charCount > 280;

  return (
    <div className="flex flex-col gap-5">
      {/* Box 1: Link do post */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs sm:text-sm font-semibold text-[#E57FA2] flex items-center gap-1.5">
          <LinkIcon className="w-4 h-4 text-[#FF9EBC]" />
          <span>Caixa 1 — Link do post</span>
        </label>
        <input
          type="text"
          value={linkInput}
          onChange={handleLinkChange}
          onPaste={handleLinkPaste}
          onBlur={handleLinkBlur}
          placeholder={
            network === 'instagram'
              ? 'Cole o link aqui (ex: instagram.com/p/...)'
              : 'Cole o link aqui (ex: vt.tiktok.com/...)'
          }
          className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl px-3.5 py-2.5 text-sm text-[#5E4952] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF9EBC] transition-all"
        />
        {linkInput && (
          <p className="text-[11px] text-[#5E4952]/70 pl-1 break-all">
            Link limpo automático:{' '}
            <span className="text-[#E57FA2] font-mono">{cleanedCurrentLink}</span>
          </p>
        )}
        {isDuplicateLink && (
          <p className="text-[11px] text-amber-600 flex items-center gap-1 pl-1">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Este link é igual ao último post salvo nesta rede.</span>
          </p>
        )}
        {isFetchingCaption && (
          <p className="text-[11px] text-[#E57FA2] flex items-center gap-1 pl-1">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>
              Tentando ler a legenda do {network === 'instagram' ? 'Instagram' : 'TikTok'}...
            </span>
          </p>
        )}
        {!isFetchingCaption && fetchNotice && (
          <p className="text-[11px] text-[#5E4952]/75 pl-1">{fetchNotice}</p>
        )}
      </div>

      {/* Box 2: Legenda original */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs sm:text-sm font-semibold text-[#E57FA2] flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-[#FF9EBC]" />
          <span>Caixa 2 — Legenda original (Coreano, Inglês, Emojis...)</span>
        </label>
        <textarea
          rows={3}
          value={captionInput}
          onChange={(e) => setCaptionInput(e.target.value)}
          placeholder="Cole a legenda original aqui (ou deixe vazio se o post tiver apenas mídia/emojis)"
          className="w-full bg-[#FFF9FB] border border-[#FFD2E2] rounded-xl p-3 text-sm text-[#5E4952] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF9EBC] transition-all resize-y"
        />
        {/#ahof/i.test(captionInput) && (
          <p className="text-[11px] text-[#E57FA2] pl-1">
            Tudo a partir de <span className="font-mono font-semibold">#AHOF</span> será cortado automaticamente na postagem.
          </p>
        )}
      </div>

      {/* Seleção de membro(s) */}
      <div className="flex flex-col gap-2">
        <label className="text-xs sm:text-sm font-semibold text-[#E57FA2] flex items-center gap-1.5">
          <Users className="w-4 h-4 text-[#FF9EBC]" />
          <span>Seleção de Membro(s) / Grupo</span>
        </label>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {OFFICIAL_MEMBERS.map((member) => {
            const isSelected = selectedMemberIds.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => handleMemberToggle(member.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'bg-[#FF9EBC] text-white shadow-sm ring-2 ring-white scale-105'
                    : 'bg-[#FFF9FB] border border-[#FFD2E2] text-[#5E4952] hover:bg-[#FFE0EC]'
                }`}
              >
                <span>{member.emoji}</span>
                <span>{member.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tom da tradução */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FFF5F8] p-3 rounded-xl border border-[#FFE0EC]">
        <span className="text-xs font-semibold text-[#E57FA2]">Tom da tradução:</span>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'natural', label: 'Natural' },
              { id: 'literal', label: 'Mais literal' },
              { id: 'fofo', label: 'Mais fofo' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTone(t.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                tone === t.id
                  ? 'bg-[#FFA9C6] text-white font-semibold'
                  : 'bg-white text-[#5E4952] border border-[#FFD2E2] hover:bg-[#FFE0EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Botão Gerar descrição */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={isGenerating}
        className="w-full bg-gradient-to-r from-[#FF9EBC] to-[#FFA9C6] hover:from-[#f48bb0] hover:to-[#ff9ebc] text-white font-semibold py-3 px-6 rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 select-none text-base"
      >
        {isGenerating ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>Traduzindo e gerando...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>Gerar descrição</span>
          </>
        )}
      </button>

      {errorMsg && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Caixa de resultado (editável) */}
      {(generatedPostText || isGenerating) && (
        <div className="flex flex-col gap-2 pt-2 border-t border-[#FFD2E2]">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs sm:text-sm font-semibold text-[#E57FA2]">
              Resultado para o X (Twitter) — Editável:
            </label>
            <span
              className={`text-xs font-mono font-medium ${
                isOverLimit ? 'text-rose-500 font-bold' : 'text-[#5E4952]/60'
              }`}
            >
              {charCount}/280
            </span>
          </div>

          <textarea
            rows={7}
            value={generatedPostText}
            onChange={(e) => setGeneratedPostText(e.target.value)}
            className="w-full bg-white border border-[#FFD2E2] rounded-xl p-3.5 text-sm sm:text-base text-[#5E4952] font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#FF9EBC] transition-all resize-y shadow-inner"
          />

          {isOverLimit && (
            <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>O texto ultrapassou o limite padrão de 280 caracteres do X.</span>
            </p>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPost}
                className="bg-[#FF9EBC] hover:bg-[#f48bb0] text-white text-xs sm:text-sm font-semibold py-2 px-5 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copiedPost ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                <span>{copiedPost ? 'Copiado!' : 'Copiar postagem'}</span>
              </button>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="bg-[#FFE0EC] hover:bg-[#ffd1e3] text-[#E57FA2] text-xs sm:text-sm font-medium py-2 px-4 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regerar</span>
              </button>
            </div>

            {autoSavedNotice && (
              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Salvo como último post!</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
