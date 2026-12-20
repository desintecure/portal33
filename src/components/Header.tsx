import React from 'react';
import { Instagram, Video } from 'lucide-react';

interface HeaderProps {
  activeTab: 'instagram' | 'tiktok';
  setActiveTab: (tab: 'instagram' | 'tiktok') => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  return (
    <div className="w-full flex flex-col items-center pt-8 pb-6 px-4 relative z-10">
      {/* Background Floating Hearts (decorative) */}
      <div className="absolute top-4 left-6 text-white/60 text-2xl animate-pulse pointer-events-none select-none">🤍</div>
      <div className="absolute top-16 right-8 text-white/50 text-xl animate-pulse pointer-events-none select-none" style={{ animationDelay: '1s' }}>💗</div>
      <div className="absolute top-32 left-12 text-white/40 text-lg animate-pulse pointer-events-none select-none" style={{ animationDelay: '2s' }}>🤍</div>
      <div className="absolute top-24 right-16 text-white/40 text-lg animate-pulse pointer-events-none select-none" style={{ animationDelay: '1.5s' }}>💖</div>

      {/* Title */}
      <h1 
        className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-wide text-center mb-6 select-none font-['Fredoka',sans-serif]"
        style={{
          color: '#FF9EBC',
          textShadow: `
            -2px -2px 0 #FFFFFF,  
             2px -2px 0 #FFFFFF,
            -2px  2px 0 #FFFFFF,
             2px  2px 0 #FFFFFF,
             0px  4px 10px rgba(255, 158, 188, 0.4)
          `
        }}
      >
        Portal AHOF | Brasil
      </h1>

      {/* Top Centered Menu (EXACTLY and ONLY two pill buttons: Instagram and TikTok) */}
      <nav className="flex items-center justify-center gap-3 sm:gap-4 bg-white/40 backdrop-blur-md p-1.5 rounded-full shadow-[0_4px_15px_rgba(255,180,205,0.2)] border border-white/60">
        <button
          onClick={() => setActiveTab('instagram')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold text-sm sm:text-base transition-all duration-300 cursor-pointer select-none ${
            activeTab === 'instagram'
              ? 'bg-[#F48BB0] text-white shadow-md scale-105 ring-2 ring-white/80'
              : 'bg-[#FFAEC9] text-white/90 hover:bg-[#F48BB0] hover:text-white'
          }`}
          style={{
            border: '1.5px dotted rgba(255, 255, 255, 0.7)'
          }}
        >
          <Instagram className="w-4 h-4" />
          Instagram
        </button>

        <button
          onClick={() => setActiveTab('tiktok')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold text-sm sm:text-base transition-all duration-300 cursor-pointer select-none ${
            activeTab === 'tiktok'
              ? 'bg-[#F48BB0] text-white shadow-md scale-105 ring-2 ring-white/80'
              : 'bg-[#FFAEC9] text-white/90 hover:bg-[#F48BB0] hover:text-white'
          }`}
          style={{
            border: '1.5px dotted rgba(255, 255, 255, 0.7)'
          }}
        >
          <Video className="w-4 h-4" />
          TikTok
        </button>
      </nav>
    </div>
  );
};
