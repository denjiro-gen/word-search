import React from 'react';
import { motion } from 'framer-motion';
import { Check, Coins, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { getRarityMeta, getShopItemById } from '../../data/shopCatalog.js';
import { formatNumber } from '../../utils/helpers.js';
import CosmeticPreview from './CosmeticPreview.jsx';

export default function ShopConfirmModal({
  item,
  coins,
  owned,
  mode = 'buy', // 'buy' | 'preview'
  onConfirmBuy,
  onClose,
}) {
  if (!item) return null;
  const rarity = getRarityMeta(item.rarity);
  const canAfford = coins >= item.price;
  const afterBalance = Math.max(0, coins - item.price);
  const bundleChildren =
    item.type === 'bundle'
      ? (item.bundleItems || []).map((id) => getShopItemById(id)).filter(Boolean)
      : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/84 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`${mode === 'buy' ? 'Confirm purchase of' : 'Preview'} ${item.name}`}
    >
      <motion.div
        initial={{ scale: 0.92, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 12, opacity: 0 }}
        className="card-surface relative w-full max-w-md rounded-3xl p-6"
        style={{ borderColor: rarity.border, boxShadow: rarity.glow }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-xl border border-slate-400/20 bg-[#0B1020]/70 p-1.5 text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <span
            className="rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{ background: rarity.bg, color: rarity.color, border: `1px solid ${rarity.border}` }}
          >
            {rarity.label}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            {item.type === 'selectionEffect'
              ? 'Selection FX'
              : item.type === 'victoryEffect'
              ? 'Victory FX'
              : item.type}
          </span>
        </div>

        <h2 className="mt-2 font-display text-xl font-extrabold text-white">{item.name}</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">{item.description}</p>

        <div className="mt-4">
          <CosmeticPreview item={item} size="modal" />
        </div>

        {bundleChildren.length > 0 && (
          <div className="mt-4 rounded-2xl border border-slate-400/15 bg-[#0B1020]/60 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
              Bundle Contents ({bundleChildren.length} items)
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-200">
              {bundleChildren.map((child) => (
                <li key={child.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{child.name}</span>
                  <span
                    className="shrink-0 text-[10px] font-bold uppercase"
                    style={{ color: getRarityMeta(child.rarity).color }}
                  >
                    {child.rarity}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {mode === 'buy' && !owned && (
          <div className="mt-4 space-y-1.5 rounded-2xl border border-slate-400/15 bg-[#0B1020]/60 p-3.5 text-xs">
            <div className="flex justify-between text-[#94A3B8]">
              <span>Current Balance</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {formatNumber(coins)} coins
              </span>
            </div>
            <div className="flex justify-between text-[#94A3B8]">
              <span>Price</span>
              <span className="font-mono font-bold text-[#FFD166] tabular-nums">
                −{formatNumber(item.price)} coins
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-400/15 pt-1.5 text-[#94A3B8]">
              <span>Balance After</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  canAfford ? 'text-[#34D399]' : 'text-[#FB7185]'
                }`}
              >
                {canAfford ? `${formatNumber(afterBalance)} coins` : 'Insufficient coins'}
              </span>
            </div>
          </div>
        )}

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#94A3B8]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
          Cosmetic only — zero gameplay advantage.
        </p>

        <div className="mt-4 flex gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 text-xs">
            {mode === 'preview' ? 'Close Preview' : 'Cancel'}
          </button>
          {mode === 'buy' && !owned && (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onConfirmBuy(item)}
              data-testid="confirm-purchase-btn"
              className="btn-primary flex-1 py-2.5 text-xs disabled:opacity-45"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Confirm · <Coins className="h-3.5 w-3.5 text-[#FFD166]" /> {formatNumber(item.price)}
            </button>
          )}
          {owned && (
            <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#34D399]/45 bg-[#34D399]/15 py-2.5 text-xs font-bold text-[#34D399]">
              <Check className="h-4 w-4" /> In Inventory
            </span>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
