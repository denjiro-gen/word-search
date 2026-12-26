import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Check, Coins, Eye, Package, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import {
  RARITY_ORDER,
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  getRarityMeta,
} from '../data/shopCatalog.js';
import { formatNumber } from '../utils/helpers.js';
import CosmeticPreview from '../components/shop/CosmeticPreview.jsx';
import ShopConfirmModal from '../components/shop/ShopConfirmModal.jsx';

export default function ShopPage() {
  const gamification = useGameStore((s) => s.gamification);
  const purchaseShopItem = useGameStore((s) => s.purchaseShopItem);
  const equipShopItem = useGameStore((s) => s.equipShopItem);

  const [view, setView] = useState('shop'); // 'shop' | 'inventory'
  const [category, setCategory] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalState, setModalState] = useState(null); // { item, mode: 'buy'|'preview' }
  const [errorMsg, setErrorMsg] = useState('');

  const isEquipped = (item) => {
    if (item.type === 'avatar') return gamification.equippedAvatar === item.id;
    if (item.type === 'frame') return gamification.equippedFrame === item.id;
    if (item.type === 'theme') return gamification.equippedTheme === item.id;
    if (item.type === 'background') return gamification.equippedBackground === item.id;
    if (item.type === 'title') return gamification.equippedTitle === item.id;
    if (item.type === 'selectionEffect') return gamification.equippedSelectionEffect === item.id;
    if (item.type === 'victoryEffect') return gamification.equippedVictoryEffect === item.id;
    if (item.type === 'aura') return gamification.equippedAura === item.id;
    return false;
  };

  const ownedCount = useMemo(
    () => SHOP_ITEMS.filter((i) => gamification.ownedItems.includes(i.id)).length,
    [gamification.ownedItems]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHOP_ITEMS.filter((item) => {
      if (view === 'inventory' && !gamification.ownedItems.includes(item.id)) return false;
      if (category !== 'all' && item.type !== category) return false;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const rDiff = getRarityMeta(a.rarity).rank - getRarityMeta(b.rarity).rank;
      if (category === 'bundle') return b.price - a.price;
      return rDiff !== 0 ? rDiff : a.price - b.price;
    });
  }, [view, category, rarityFilter, search, gamification.ownedItems]);

  const handleConfirmPurchase = (item) => {
    setErrorMsg('');
    const res = purchaseShopItem(item.id);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
    setModalState(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      {/* Luxury Header Banner */}
      <div className="card-surface rarity-ultimate-card rounded-3xl border border-[#FFD166]/35 p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD166]/40 bg-[#FFD166]/12 px-3 py-1 text-xs font-bold text-[#FDE68A]">
              <Sparkles className="h-3.5 w-3.5" />
              Luxury Cosmetic Boutique
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Exclusive Collectibles &amp; Live Effects
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#94A3B8]">
              Every cosmetic equips a real visual effect across your profile, grid, drag trails,
              and victory celebrations. Strictly cosmetic — zero gameplay advantages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-slate-400/20 bg-[#0B1020]/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Inventory
              </p>
              <p className="font-display text-xl font-extrabold text-[#39D5C8] tabular-nums">
                {ownedCount}/{SHOP_ITEMS.length}
              </p>
            </div>
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#FFD166]/45 bg-[#FFD166]/12 px-5 py-2.5">
              <Coins className="h-6 w-6 text-[#FFD166]" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
                  Coins
                </p>
                <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                  {formatNumber(gamification.coins)}
                </p>
              </div>
            </div>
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

      {/* Controls: Shop vs Inventory + Search + Rarity */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-2xl border border-slate-400/15 bg-[#0B1020]/70 p-1">
          <button
            type="button"
            onClick={() => setView('shop')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              view === 'shop' ? 'bg-[#7C5CFC] text-white shadow-accent' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Shop
          </button>
          <button
            type="button"
            onClick={() => setView('inventory')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              view === 'inventory' ? 'bg-[#39D5C8] text-[#0B1020]' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" /> My Inventory ({ownedCount})
          </button>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cosmetics…"
              className="w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/75 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#39D5C8] focus:outline-none sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {SHOP_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
              category === cat.id
                ? 'bg-[#7C5CFC] text-white'
                : 'border border-slate-400/15 bg-[#182338]/75 text-[#94A3B8] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Rarity filter chips */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setRarityFilter('all')}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
            rarityFilter === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          All Rarities
        </button>
        {RARITY_ORDER.map((rKey) => {
          const meta = getRarityMeta(rKey);
          const active = rarityFilter === rKey;
          return (
            <button
              key={rKey}
              type="button"
              onClick={() => setRarityFilter(rKey)}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all"
              style={{
                borderColor: active ? meta.color : 'rgba(148,163,184,0.18)',
                backgroundColor: active ? `${meta.color}25` : 'transparent',
                color: active ? meta.color : '#94A3B8',
              }}
            >
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Items grid */}
      {filteredItems.length === 0 ? (
        <div className="card-surface mt-6 rounded-3xl p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-white">No cosmetics match your filters</p>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Try clearing your search or switching category/rarity filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const rarity = getRarityMeta(item.rarity);
            const owned = gamification.ownedItems.includes(item.id);
            const equipped = isEquipped(item);
            const isLuxury = item.rarity === 'ultimate' || item.rarity === 'mythical';

            return (
              <div
                key={item.id}
                className={`card-surface flex flex-col justify-between rounded-2xl p-4 transition-transform duration-200 hover:-translate-y-1 ${
                  isLuxury ? 'rarity-ultimate-card' : ''
                }`}
                style={{
                  borderColor: equipped ? '#34D399' : rarity.border,
                  boxShadow: equipped ? '0 0 24px -8px rgba(52,211,153,0.45)' : rarity.glow,
                }}
              >
                <div className="relative z-10">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{ background: rarity.bg, color: rarity.color, border: `1px solid ${rarity.border}` }}
                    >
                      {rarity.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalState({ item, mode: 'preview' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B1020]/65 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-white"
                      aria-label={`Preview ${item.name}`}
                    >
                      <Eye className="h-3 w-3" /> Preview
                    </button>
                  </div>

                  <CosmeticPreview item={item} size="card" />

                  <h3 className="mt-3 font-display text-sm font-bold text-white sm:text-base">
                    {item.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#94A3B8]">{item.description}</p>
                </div>

                <div className="relative z-10 mt-4">
                  {owned ? (
                    item.type === 'collectible' || item.type === 'bundle' ? (
                      <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#34D399]/40 bg-[#34D399]/12 py-2 text-xs font-bold text-[#34D399]">
                        <Check className="h-4 w-4" /> Owned in Vault
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => equipShopItem(item.id)}
                        className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                          equipped
                            ? 'border border-[#34D399]/55 bg-[#34D399]/18 text-[#34D399]'
                            : 'btn-secondary'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-4 w-4" /> Equipped
                          </>
                        ) : (
                          'Equip Effect'
                        )}
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalState({ item, mode: 'buy' })}
                      className="btn-primary w-full py-2 text-xs"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <Coins className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>{formatNumber(item.price)}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {modalState && (
          <ShopConfirmModal
            item={modalState.item}
            mode={modalState.mode}
            coins={gamification.coins}
            owned={gamification.ownedItems.includes(modalState.item.id)}
            onConfirmBuy={handleConfirmPurchase}
            onClose={() => setModalState(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
