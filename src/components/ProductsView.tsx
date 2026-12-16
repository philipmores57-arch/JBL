import { AlertCircle, CheckCircle2, Headphones, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency, JBL_PRODUCTS } from '../data/platformData';
import type { JblProduct, ProductCategory } from '../types';
import { playJblPowerChord, playTapSound } from '../utils/sound';

const CATEGORIES: ('All' | ProductCategory)[] = ['All', 'Speakers', 'Headphones', 'PartyBox', 'Earbuds'];

interface ProductsViewProps {
  userBalance: number;
  onBuyProduct: (product: JblProduct) => { ok: boolean; error?: string };
  onOpenDeposit: () => void;
}

export function ProductsView({ userBalance, onBuyProduct, onOpenDeposit }: ProductsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [confirmProduct, setConfirmProduct] = useState<JblProduct | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const visibleProducts = JBL_PRODUCTS.filter((item) =>
    selectedCategory === 'All' ? true : item.category === selectedCategory
  );

  const handleOpenBuy = (product: JblProduct) => {
    playTapSound();
    setFeedback(null);
    setConfirmProduct(product);
  };

  const handleConfirmPurchase = () => {
    if (!confirmProduct) return;
    const result = onBuyProduct(confirmProduct);
    if (!result.ok) {
      setFeedback({
        type: 'error',
        text: result.error || 'Insufficient balance to complete this purchase.',
      });
      setConfirmProduct(null);
      return;
    }

    playJblPowerChord();
    setFeedback({
      type: 'success',
      text: `Purchased ${confirmProduct.name} for ${formatCurrency(confirmProduct.amount)}. Daily income ${formatCurrency(confirmProduct.dailyIncome)} over ${confirmProduct.cycleDays} days.`,
    });
    setConfirmProduct(null);
  };

  const hasEnoughBalance = confirmProduct ? userBalance >= confirmProduct.amount : false;
  const shortageAmount = confirmProduct ? Math.max(0, confirmProduct.amount - userBalance) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#A1A1AA]">
            <span>JBL Hardware Catalog</span>
            <span aria-hidden="true">·</span>
            <span>Balance: {formatCurrency(userBalance)}</span>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            JBL Sound Lineup
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141418] border border-white/10 overflow-x-auto max-w-full">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                playTapSound();
                setSelectedCategory(category);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#FF4D00] text-white'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-4 ${
            feedback.type === 'error'
              ? 'border-red-500/40 bg-red-500/10 text-red-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <p className="text-sm">{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Close message"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 8-Product Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleProducts.map((product) => {
          const imgBroken = failedImages[product.id];
          const canAfford = userBalance >= product.amount;
          return (
            <article
              key={product.id}
              className="rounded-2xl border border-white/10 bg-[#141418] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full bg-[#0E0E12] relative overflow-hidden">
                {!imgBroken ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [product.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full jbl-speaker-mesh bg-gradient-to-br from-[#1B1B22] to-[#261209] flex flex-col items-center justify-center p-6 text-center">
                    <Headphones className="w-8 h-8 text-[#FF4D00] mb-2" />
                    <span className="text-xs font-medium text-[#D4D4D8]">{product.name}</span>
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.powerOutput}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-white leading-snug">
                    {product.name}
                  </h2>
                </div>

                {/* Amount / Cycle / Daily Income / Total Income Breakdown */}
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 py-3 border-y border-white/10 text-xs">
                  <div>
                    <dt className="text-[#A1A1AA]">Amount</dt>
                    <dd className="mt-0.5 text-sm font-bold font-mono-tabular text-white">
                      {formatCurrency(product.amount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">Cycle</dt>
                    <dd className="mt-0.5 text-sm font-semibold font-mono-tabular text-white">
                      {product.cycleDays} Days
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">Daily Income</dt>
                    <dd className="mt-0.5 text-sm font-semibold font-mono-tabular text-emerald-400">
                      {formatCurrency(product.dailyIncome)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">Total Income</dt>
                    <dd className="mt-0.5 text-sm font-bold font-mono-tabular text-[#FF6B2B]">
                      {formatCurrency(product.totalIncome)}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => handleOpenBuy(product)}
                  className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                    canAfford
                      ? 'bg-[#FF4D00] hover:bg-[#FF6321] active:scale-[0.99] text-white'
                      : 'bg-[#1D1D23] hover:bg-[#26262E] border border-white/10 text-[#D4D4D8]'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>{canAfford ? 'Buy' : 'Insufficient Balance'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Purchase Confirmation Modal */}
      {confirmProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Buy ${confirmProduct.name}`}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#141418] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF6B2B] font-medium">Confirm Product Order</p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {confirmProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmProduct(null)}
                aria-label="Close purchase modal"
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#0B0B0D] border border-white/10">
              <img
                src={confirmProduct.image}
                alt={confirmProduct.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <dl className="grid grid-cols-2 gap-3 py-3 border-y border-white/10 text-xs">
              <div>
                <dt className="text-[#A1A1AA]">Amount</dt>
                <dd className="mt-0.5 text-base font-bold font-mono-tabular text-white">
                  {formatCurrency(confirmProduct.amount)}
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Cycle</dt>
                <dd className="mt-0.5 text-base font-semibold font-mono-tabular text-white">
                  {confirmProduct.cycleDays} Days
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Daily Income</dt>
                <dd className="mt-0.5 text-base font-semibold font-mono-tabular text-emerald-400">
                  {formatCurrency(confirmProduct.dailyIncome)}
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Total Income</dt>
                <dd className="mt-0.5 text-base font-bold font-mono-tabular text-[#FF6B2B]">
                  {formatCurrency(confirmProduct.totalIncome)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <span>Available Balance</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  hasEnoughBalance ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatCurrency(userBalance)}
              </span>
            </div>

            {!hasEnoughBalance && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  Insufficient balance. You need{' '}
                  <strong className="font-mono-tabular">{formatCurrency(shortageAmount)}</strong> more to buy{' '}
                  {confirmProduct.name}.
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmProduct(null)}
                className="min-h-[48px] rounded-xl border border-white/10 bg-[#1B1B20] hover:bg-[#25252D] text-sm font-semibold text-[#D4D4D8] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {hasEnoughBalance ? (
                <button
                  type="button"
                  onClick={handleConfirmPurchase}
                  className="min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Confirm Buy
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setConfirmProduct(null);
                    onOpenDeposit();
                  }}
                  className="min-h-[48px] rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Deposit Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
