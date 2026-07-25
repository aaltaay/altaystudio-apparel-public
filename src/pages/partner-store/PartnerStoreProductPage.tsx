import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingBag, Check, ChevronDown, Share2 } from 'lucide-react';
import { Store, StoreProduct, StoreProductSize, SizeQuantityItem } from '../../lib/supabase';
import { useCart } from '../../context/CartContext';
import { useAnimation } from '../../context/AnimationContext';
import { useTheme } from '../../context/ThemeContext';
import { PartnerStoreHeader } from './PartnerStoreHeader';
import { SizeSelector, ProductImageGallery, MobileStickyBar, QuantitySelector, FlyToCartAnimation } from '../../components/store';
import { trackViewContent } from '../../lib/analytics';
import { sanitizeHtml } from '../../lib/sanitize-html';
import { SchemaOrg } from '../../components/seo/SchemaOrg';

export function PartnerStoreProductPage() {
  const { storeSlug, productSlug } = useParams<{ storeSlug: string; productSlug: string }>();
  const { addToCart } = useCart();
  const { triggerFlyToCart } = useAnimation();
  const { theme } = useTheme();

  const [store, setStore] = useState<Store | null>(null);
  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [showMaterialInfo, setShowMaterialInfo] = useState(false);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const addToCartButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    async function fetchProductData() {
      if (!storeSlug || !productSlug) return;

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/public-store?store=${storeSlug}&product=${productSlug}`,
          {
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
          }
        );

        if (!response.ok) {
          if (response.status === 404) {
            setError('Product not found');
          } else {
            setError('Failed to load product');
          }
          setLoading(false);
          return;
        }

        const data = await response.json();
        setStore(data.store);
        setProduct(data.product);

        trackViewContent(data.product.title, 'partner_store_product', data.product.id);
      } catch {
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    }

    fetchProductData();
  }, [storeSlug, productSlug]);

  const calculateTotal = () => {
    if (!product || !selectedSize) return (product?.base_price || 0) * quantity;
    const sizes = product.available_sizes || [];
    const sizeInfo = sizes.find((s: StoreProductSize) => s.size === selectedSize);
    const surcharge = sizeInfo?.surcharge || 0;
    return (product.base_price + surcharge) * quantity;
  };

  const calculateUnitPrice = () => {
    if (!product || !selectedSize) return product?.base_price || 0;
    const sizes = product.available_sizes || [];
    const sizeInfo = sizes.find((s: StoreProductSize) => s.size === selectedSize);
    const surcharge = sizeInfo?.surcharge || 0;
    return product.base_price + surcharge;
  };

  const handleShare = async () => {
    const shareData = {
      title: product?.title || 'Check out this product',
      text: `Check out ${product?.title}`,
      url: window.location.href
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setShareMessage('Link copied!');
        setTimeout(() => setShareMessage(null), 2000);
      } catch {
        setShareMessage('Copy the URL from your browser');
        setTimeout(() => setShareMessage(null), 3000);
      }
    }
  };

  const handleAddToCart = () => {
    if (!product || !store || !selectedSize) return;

    setIsAdding(true);

    const buttonRect = addToCartButtonRef.current?.getBoundingClientRect();
    if (buttonRect) {
      const startX = buttonRect.left + buttonRect.width / 2;
      const startY = buttonRect.top + buttonRect.height / 2;
      const animationColor = theme === 'dark' ? '#e2e8f0' : '#1e293b';
      triggerFlyToCart(startX, startY, animationColor);
    }

    const sizes = product.available_sizes || [];
    const sizeInfo = sizes.find((s: StoreProductSize) => s.size === selectedSize);
    const surcharge = sizeInfo?.surcharge || 0;

    const sizeQtyItems: SizeQuantityItem[] = [{
      size: selectedSize,
      quantity: quantity,
      surcharge: surcharge
    }];

    const avgPrice = product.base_price + surcharge;

    addToCart({
      id: `store-${product.id}-${Date.now()}`,
      printType: 'Pre-Made',
      printSurcharge: 0,
      color: 'Default',
      colorHex: '#000000',
      colorAdjustment: 0,
      artwork: [],
      productBreakdown: [],
      productType: product.title,
      size: selectedSize,
      quantity: quantity,
      price: avgPrice,
      sizeQuantities: sizeQtyItems,
      orderType: 'store',
      storeProductId: product.id,
      storeProductSlug: product.slug,
      storeId: store.id,
      storeSlug: store.slug,
      productImage: product.images?.[0] || undefined
    });

    setTimeout(() => {
      setIsAdding(false);
      setQuantity(1);
    }, 800);
  };

  const primaryColor = store?.primary_color || '#2563eb';

  if (loading) {
    return (
      <>
        <PartnerStoreHeader store={null} />
        <FlyToCartAnimation />
        <div className="min-h-[60vh] flex items-center justify-center bg-white dark:bg-slate-900">
          <div className="w-8 h-8 border-3 border-slate-900 dark:border-white border-t-transparent rounded-full animate-spin" />
        </div>
      </>
    );
  }

  if (error || !product || !store) {
    return (
      <>
        <PartnerStoreHeader store={store} />
        <FlyToCartAnimation />
        <div className="min-h-[60vh] py-16 px-4 bg-white dark:bg-slate-900">
          <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              {error || 'Product not found'}
            </h1>
            <Link
              to={storeSlug ? `/${storeSlug}` : '/'}
              className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:underline"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </>
    );
  }

  const images = product.images || [];
  const sizes = product.available_sizes || [];
  const total = calculateTotal();
  const unitPrice = calculateUnitPrice();
  const canAddToCart = selectedSize !== null;

  const schemaData = product ? {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.title,
    "image": product.images?.[0] || "",
    "description": product.description_text || product.title,
    "brand": {
      "@type": "Brand",
      "name": store.name
    },
    "offers": {
      "@type": "Offer",
      "url": window.location.href,
      "priceCurrency": "USD",
      "price": product.base_price,
      "availability": "https://schema.org/InStock",
      "seller": {
        "@type": "Organization",
        "name": store.name
      }
    }
  } : null;

  return (
    <>
      {schemaData && <SchemaOrg data={schemaData} />}
      <PartnerStoreHeader store={store} />
      <FlyToCartAnimation />
      <main className="min-h-screen bg-white dark:bg-slate-900 transition-colors pb-48 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:gap-8 lg:gap-12 py-4 sm:py-8">
            <div className="sm:flex-1 sm:min-w-0 lg:h-[650px]">
              <ProductImageGallery images={images} productTitle={product.title} />
            </div>

            <div className="w-full sm:w-[320px] lg:w-[380px] sm:flex-shrink-0 py-6 sm:py-0">
              <div className="space-y-5 sm:sticky sm:top-24">
                <div>
                  <Link
                    to={`/${storeSlug}`}
                    className="text-sm font-medium mb-2 block transition-colors"
                    style={{ color: primaryColor }}
                  >
                    {store.name}
                  </Link>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {product.title}
                  </h1>
                  <p className="text-xl sm:text-2xl font-medium text-slate-900 dark:text-white mt-2">
                    {selectedSize ? (
                      quantity > 1 ? `$${total.toFixed(2)} ($${unitPrice.toFixed(2)} each)` : `$${total.toFixed(2)}`
                    ) : (
                      `From $${product.base_price.toFixed(2)}`
                    )}
                  </p>
                </div>

                <div className="hidden sm:block">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Not sure which size is right?
                    </span>
                    <Link
                      to="/size-guide"
                      target="_blank"
                      className="text-sm font-medium text-slate-900 dark:text-white underline underline-offset-2 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                      Find Your Size
                    </Link>
                  </div>

                  <SizeSelector
                    sizes={sizes}
                    selectedSize={selectedSize}
                    onSizeSelect={setSelectedSize}
                  />
                </div>

                <div className="hidden sm:flex items-center gap-4">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Quantity:</span>
                  <QuantitySelector
                    quantity={quantity}
                    onQuantityChange={setQuantity}
                    disabled={!selectedSize}
                  />
                </div>

                <button
                  ref={addToCartButtonRef}
                  onClick={handleAddToCart}
                  disabled={!canAddToCart || isAdding}
                  className="hidden sm:flex w-full h-14 font-semibold text-base items-center justify-center gap-2 transition-all relative overflow-hidden text-white"
                  style={{
                    backgroundColor: !canAddToCart
                      ? '#94a3b8'
                      : isAdding
                      ? '#16a34a'
                      : primaryColor,
                    cursor: !canAddToCart ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isAdding ? (
                    <>
                      <Check className="w-5 h-5" />
                      Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5" />
                      Add to Bag
                    </>
                  )}
                </button>

                <div className="flex items-center gap-4 pt-1">
                  <Link
                    to="/size-guide"
                    target="_blank"
                    className="text-sm text-slate-600 dark:text-slate-400 underline underline-offset-2 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    Size Chart
                  </Link>
                  <button
                    onClick={handleShare}
                    className="text-sm text-slate-600 dark:text-slate-400 underline underline-offset-2 hover:text-slate-900 dark:hover:text-white transition-colors flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                  {shareMessage && (
                    <span className="text-sm text-green-600 dark:text-green-400 font-medium animate-pulse">
                      {shareMessage}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Free shipping on orders over $100
                </p>

                {product.description && (
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <button
                      onClick={() => setShowDescription(!showDescription)}
                      className="w-full flex items-center justify-between py-2 text-left"
                    >
                      <span className="font-medium text-slate-900 dark:text-white">
                        Description
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 transition-transform duration-200 ${
                          showDescription ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`overflow-hidden transition-all duration-300 ${
                        showDescription ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                      }`}
                    >
                      <div
                        className="prose prose-sm prose-slate dark:prose-invert max-w-none pt-2 pb-4 text-slate-600 dark:text-slate-400 [&_ul]:list-disc [&_ul]:ml-4 [&_ol]:list-decimal [&_ol]:ml-4 [&_li]:my-1"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.description) }}
                      />
                    </div>
                  </div>
                )}

                {product.material_info && (
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <button
                      onClick={() => setShowMaterialInfo(!showMaterialInfo)}
                      className="w-full flex items-center justify-between py-2 text-left"
                    >
                      <span className="font-medium text-slate-900 dark:text-white">
                        Material & Care
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 transition-transform duration-200 ${
                          showMaterialInfo ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`overflow-hidden transition-all duration-300 ${
                        showMaterialInfo ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0'
                      }`}
                    >
                      <p className="text-sm text-slate-600 dark:text-slate-400 pt-2 pb-4">
                        {product.material_info}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <MobileStickyBar
        sizes={sizes}
        selectedSize={selectedSize}
        onSizeSelect={setSelectedSize}
        quantity={quantity}
        onQuantityChange={setQuantity}
        totalPrice={total}
        isAdding={isAdding}
        onAddToCart={handleAddToCart}
        primaryColor={primaryColor}
      />
    </>
  );
}
