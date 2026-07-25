import { useMemo, useState } from 'react';
import { Plus, Check, Sparkles } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../hooks/useProducts';
import { CartItem } from '../../lib/supabase';

const BUMP_MARKER = 'Matching set add-on';
const BUMP_DISCOUNT = 0.15;

interface OrderBumpProps {
  variant?: 'drawer' | 'page';
}

/**
 * One-click upsell shown at checkout when the cart contains a custom gift
 * design: offers a second garment printed with the same artwork at a set
 * discount. The artwork is reused as-is (already uploaded to storage), so
 * adding it costs the customer one click and us zero design work.
 */
export function OrderBump({ variant = 'drawer' }: OrderBumpProps) {
  const { cart, addToCart } = useCart();
  const { products, sizes } = useProducts();
  const [selectedSize, setSelectedSize] = useState('M');
  const [justAdded, setJustAdded] = useState(false);

  const giftItem = useMemo(
    () => cart.find(item => item.notes?.includes('Gift custom frame order') && item.artwork?.length > 0),
    [cart]
  );

  const alreadyBumped = cart.some(item => item.notes?.includes(BUMP_MARKER));

  const bumpProduct = useMemo(() => {
    if (!giftItem || products.length === 0) return null;
    const productsInOrder = new Set(giftItem.productBreakdown.map(p => p.productId));
    // Offer the highest-value garment not already in the gift order
    for (const preferred of ['hoodie', 'long sleeve', 'short sleeve']) {
      const match = products.find(
        p => p.name.toLowerCase().includes(preferred) && !productsInOrder.has(p.id)
      );
      if (match) return match;
    }
    return null;
  }, [giftItem, products]);

  if (!giftItem || !bumpProduct) return null;

  if (justAdded || alreadyBumped) {
    if (!justAdded) return null;
    return (
      <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 animate-fade-in">
        <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
          <Check className="w-3.5 h-3.5" strokeWidth={3} />
        </span>
        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
          Matching {bumpProduct.name} added to your order!
        </p>
      </div>
    );
  }

  const sizeSurcharge = bumpProduct.has_sizes
    ? (sizes.find(s => s.name === selectedSize)?.surcharge || 0)
    : 0;
  const fullPrice = bumpProduct.base_price + giftItem.colorAdjustment + sizeSurcharge;
  // Mirrors the pricing engine: the discount percent applies to the base price only
  const bumpPrice = fullPrice - bumpProduct.base_price * BUMP_DISCOUNT;
  const artworkPreview = giftItem.artwork[0]?.preview;

  const handleAdd = () => {
    const sizeName = bumpProduct.has_sizes ? selectedSize : 'One Size';
    const bumpItem: CartItem = {
      id: `bump_${Date.now()}`,
      printType: 'Custom',
      printSurcharge: 0,
      color: giftItem.color,
      colorHex: giftItem.colorHex,
      colorAdjustment: giftItem.colorAdjustment,
      notes: `${BUMP_MARKER} (${Math.round(BUMP_DISCOUNT * 100)}% off) — print the same design as the gift order in this cart.`,
      artwork: giftItem.artwork,
      productBreakdown: [
        {
          productId: bumpProduct.id,
          productName: bumpProduct.name,
          basePrice: bumpProduct.base_price,
          imageUrl: bumpProduct.image_url,
          sizeQuantities: [{ size: sizeName, quantity: 1, surcharge: sizeSurcharge }],
        },
      ],
      productType: bumpProduct.name,
      size: `${sizeName}(1)`,
      quantity: 1,
      price: bumpPrice,
      bundleDiscountPercent: Math.round(BUMP_DISCOUNT * 100),
      orderType: 'custom',
    };
    addToCart(bumpItem);
    setJustAdded(true);
  };

  const isPage = variant === 'page';

  return (
    <div
      className={`rounded-2xl border-2 border-dashed border-purple-300 dark:border-purple-700/60 bg-gradient-to-r from-purple-50/80 via-pink-50/60 to-purple-50/80 dark:from-purple-950/20 dark:via-pink-950/15 dark:to-purple-950/20 ${isPage ? 'p-5' : 'p-4'}`}
      data-ai-section="order-bump"
    >
      <div className="flex items-start gap-3">
        {artworkPreview ? (
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-purple-200 dark:border-purple-800 bg-white flex-shrink-0 shadow-sm">
            <img src={artworkPreview} alt="Your gift design" className="w-full h-full object-contain" />
          </div>
        ) : (
          <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-purple-500" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            Complete the set 🎁
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
            Add a matching <span className="font-bold">{bumpProduct.name}</span> with the same design —{' '}
            <s className="opacity-60">${fullPrice.toFixed(2)}</s>{' '}
            <span className="font-extrabold text-purple-600 dark:text-purple-400">${bumpPrice.toFixed(2)}</span>{' '}
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              ({Math.round(BUMP_DISCOUNT * 100)}% off)
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3">
        {bumpProduct.has_sizes && (
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            aria-label="Select size for the matching garment"
            className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-purple-400 cursor-pointer"
          >
            {sizes.map(size => (
              <option key={size.id} value={size.name}>
                {size.name}{size.surcharge > 0 ? ` (+$${size.surcharge.toFixed(0)})` : ''}
              </option>
            ))}
          </select>
        )}
        <button
          onClick={handleAdd}
          className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white text-xs font-extrabold shadow-md active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={3} />
          Add to my order
        </button>
      </div>
    </div>
  );
}
