import React, { useState } from 'react';
import { Check, Coins, ShoppingBag, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { SHOP_ITEMS } from '../data/gamification.js';
import { formatNumber } from '../utils/helpers.js';

const TABS = [
  { id: 'all', label: 'All Items' },
  { id: 'avatar', label: 'Avatars' },
  { id: 'theme', label: 'Themes' },
  { id: 'background', label: 'Backgrounds' },
  { id: 'title', label: 'Titles' },
];

export default function ShopPage() {
  const gamification = useGameStore((s) => s.gamification);
  const purchaseShopItem = useGameStore((s) => s.purchaseShopItem);
  const equipShopItem = useGameStore((s) => s.equipShopItem);
  const [tab, setTab] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');

  const items = tab === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.type === tab);

  const isEquipped = (item) => {
    if (item.type === 'avatar') return gamification.equippedAvatar === item.id;
    if (item.type === 'theme') return gamification.equippedTheme === item.id;
    if (item.type === 'background') return gamification.equippedBackground === item.id;
    if (item.type === 'title') return gamification.equippedTitle === item.id;
    return false;
  };

  const handleAction = (item) => {
    setErrorMsg('');
    if (gamification.ownedItems.includes(item.id)) {
      equipShopItem(item.id);
      return;
    }
    const res = purchaseShopItem(item.id);
    if (!res.ok) setErrorMsg(res.error);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div className="card-surface flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFD166]">
            Reward Shop
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Customize Your Experience
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Spend earned coins on avatars, grid themes, dynamic backgrounds, and exclusive titles.
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#FFD166]/40 bg-[#FFD166]/12 px-5 py-3">
          <Coins className="h-6 w-6 text-[#FFD166]" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
              Coin Balance
            </p>
            <p className="font-display text-2xl font-extrabold text-white tabular-nums">
              {formatNumber(gamification.coins)}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/12 px-4 py-2.5 text-xs font-semibold text-[#FECDD3] sm:text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Category tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              tab === t.id
                ? 'bg-[#7C5CFC] text-white shadow-accent'
                : 'border border-slate-400/15 bg-[#182338]/75 text-[#94A3B8] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Item cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const owned = gamification.ownedItems.includes(item.id);
          const equipped = isEquipped(item);
          const canAfford = gamification.coins >= item.price;

          return (
            <div
              key={item.id}
              className={`card-surface flex flex-col justify-between rounded-2xl p-5 transition-all ${
                equipped ? 'border-[#34D399]/60' : ''
              }`}
            >
              <div>
                {/* Visual Preview */}
                <div className="flex h-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0B1020]/70">
                  {item.type === 'avatar' && (
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-lg"
                      style={{ backgroundColor: `${item.color}30`, border: `2px solid ${item.color}` }}
                    >
                      {item.emoji}
                    </span>
                  )}
                  {item.type === 'theme' && (
                    <div className="flex items-center gap-2">
                      {item.preview.map((col, idx) => (
                        <span
                          key={idx}
                          className="h-10 w-10 rounded-xl border border-white/15 shadow"
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  )}
                  {item.type === 'background' && (
                    <div
                      className="h-full w-full"
                      style={{ background: item.css }}
                    />
                  )}
                  {item.type === 'title' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD166]/45 bg-[#FFD166]/15 px-4 py-1.5 text-xs font-bold text-[#FDE68A]">
                      <Sparkles className="h-3.5 w-3.5" />
                      {item.name}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">{item.name}</h3>
                  <span className="rounded-md bg-[#0B1020]/70 px-2 py-0.5 text-[10px] font-bold uppercase text-[#94A3B8]">
                    {item.type}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{item.description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleAction(item)}
                disabled={!owned && !canAfford}
                className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  equipped
                    ? 'border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]'
                    : owned
                    ? 'btn-secondary'
                    : canAfford
                    ? 'btn-primary'
                    : 'cursor-not-allowed border border-slate-600/30 bg-slate-800/40 text-slate-500'
                }`}
              >
                {equipped ? (
                  <>
                    <Check className="h-4 w-4" /> Equipped
                  </>
                ) : owned ? (
                  'Equip'
                ) : (
                  <>
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Buy · <Coins className="h-3.5 w-3.5 text-[#FFD166]" />{' '}
                    {formatNumber(item.price)}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
