import React from 'react';
import { Sparkles } from 'lucide-react';
import { getRarityMeta, getShopItemById } from '../../data/shopCatalog.js';

export default function CosmeticPreview({ item, size = 'card' }) {
  const rarity = getRarityMeta(item.rarity);
  const large = size === 'modal';
  const boxH = large ? 'h-40' : 'h-24';

  if (item.type === 'avatar') {
    return (
      <div className={`relative flex ${boxH} items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        <span
          className={`flex items-center justify-center rounded-2xl shadow-lg ${
            large ? 'h-24 w-24 text-5xl' : 'h-14 w-14 text-3xl'
          }`}
          style={{
            backgroundColor: `${item.color}2e`,
            border: `2px solid ${item.color}`,
            boxShadow: `0 0 24px ${item.color}40`,
          }}
        >
          {item.emoji}
        </span>
      </div>
    );
  }

  if (item.type === 'frame') {
    return (
      <div className={`relative flex ${boxH} items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        <div className={`frame-wrap ${item.frameClass || ''}`}>
          <div
            className={`frame-inner flex items-center justify-center bg-[#182338] ${
              large ? 'h-24 w-24 text-4xl' : 'h-14 w-14 text-2xl'
            }`}
          >
            🧭
          </div>
        </div>
      </div>
    );
  }

  if (item.type === 'aura') {
    return (
      <div className={`relative flex ${boxH} items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        <div className="relative flex items-center justify-center">
          {item.auraClass && <span className={`aura-layer ${item.auraClass}`} />}
          <span
            className={`relative z-10 flex items-center justify-center rounded-2xl border border-white/20 bg-[#182338] ${
              large ? 'h-20 w-20 text-4xl' : 'h-12 w-12 text-2xl'
            }`}
          >
            ✨
          </span>
        </div>
      </div>
    );
  }

  if (item.type === 'title') {
    const isUltimate = item.rarity === 'ultimate';
    return (
      <div className={`relative flex ${boxH} items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75 px-3`}>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-bold ${
            large ? 'text-base' : 'text-xs'
          }`}
          style={{
            borderColor: `${rarity.color}88`,
            backgroundColor: `${rarity.color}18`,
          }}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: rarity.color }} />
          <span
            className={isUltimate ? 'title-ultimate-text' : ''}
            style={!isUltimate ? { color: item.titleColor || rarity.color } : undefined}
          >
            {item.name}
          </span>
        </span>
      </div>
    );
  }

  if (item.type === 'theme') {
    return (
      <div className={`relative flex ${boxH} items-center justify-center gap-2 overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        {(item.preview || ['#0B1020', '#7C5CFC', '#39D5C8']).map((col, idx) => (
          <span
            key={idx}
            className={`${large ? 'h-14 w-14' : 'h-10 w-10'} flex items-center justify-center rounded-xl border border-white/20 font-display text-sm font-bold text-white/90 shadow`}
            style={{ backgroundColor: col }}
          >
            {['W', 'H', '3'][idx] || ''}
          </span>
        ))}
      </div>
    );
  }

  if (item.type === 'background') {
    return (
      <div
        className={`relative ${boxH} w-full overflow-hidden rounded-2xl border border-slate-400/15 ${
          item.bgClass || ''
        }`}
        style={{ background: item.css }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-lg border border-white/15 bg-black/25 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/80 backdrop-blur-sm">
            {item.bgClass ? 'Animated Backdrop' : 'Live Backdrop'}
          </span>
        </div>
      </div>
    );
  }

  if (item.type === 'selectionEffect') {
    return (
      <div
        className={`relative flex ${boxH} items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}
        data-selection={item.id}
      >
        <div className="flex items-center gap-1.5">
          {['W', 'O', 'R', 'D'].map((ch) => (
            <span
              key={ch}
              className={`game-cell game-cell--selecting ${
                large ? 'h-12 w-12 text-lg' : 'h-9 w-9 text-sm'
              }`}
            >
              {ch}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === 'victoryEffect') {
    return (
      <div className={`relative flex ${boxH} items-center justify-center gap-2 overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        {(item.palette || []).map((col, idx) => (
          <span
            key={idx}
            className="rounded-full animate-bounce"
            style={{
              width: large ? 18 : 12,
              height: large ? 18 : 12,
              backgroundColor: col,
              boxShadow: `0 0 14px ${col}`,
              animationDelay: `${idx * 120}ms`,
            }}
          />
        ))}
      </div>
    );
  }

  if (item.type === 'collectible') {
    return (
      <div className={`relative flex ${boxH} flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/75`}>
        <span
          className={`${large ? 'text-6xl' : 'text-4xl'} drop-shadow`}
          style={{ filter: `drop-shadow(0 0 16px ${rarity.color}88)` }}
        >
          {item.emoji}
        </span>
        {item.limitedTag && (
          <span
            className="mt-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: `${rarity.color}25`, color: rarity.color }}
          >
            {item.limitedTag}
          </span>
        )}
      </div>
    );
  }

  // Bundle preview
  if (item.type === 'bundle') {
    const included = (item.bundleItems || []).map((id) => getShopItemById(id)).filter(Boolean);
    return (
      <div className={`relative flex ${boxH} flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/80 px-3`}>
        <span className={large ? 'text-5xl' : 'text-3xl'}>{item.emoji || '🎁'}</span>
        <span className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
          {included.length} Exclusive Cosmetics Included
        </span>
      </div>
    );
  }

  return null;
}
