import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useProducts } from '../hooks/useProducts';
import { Color, ArtworkFileUpload, SizeQuantities, SizeQuantityItem, ProductBreakdown, calculateTotalQuantity, formatSizeQuantities, Product } from '../lib/supabase';
import { useCart } from '../context/CartContext';
import { InteractiveDesigner } from './InteractiveDesigner';
import { trackAddToCart, trackViewConfigurator } from '../lib/analytics';
import { uploadArtworkFile } from '../lib/artwork-storage';
import { registerConfiguratorHandlers, unregisterConfiguratorHandlers, ConfiguratorState } from '../lib/configurator-api';
import { useAnimation } from '../context/AnimationContext';

type ProductSizeQuantitiesMap = Record<string, SizeQuantities>;

interface ConfiguratorProps {
  layoutMode: 'mobile' | 'desktop';
  setLayoutMode: (mode: 'mobile' | 'desktop') => void;
}

export function Configurator({ layoutMode, setLayoutMode }: ConfiguratorProps) {
  const { products, colors, sizes, loading } = useProducts();
  const { addToCart, cart, openCart, isCartOpen } = useCart();
  const { cartIconRef } = useAnimation();

  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  const [productSizeQuantities, setProductSizeQuantities] = useState<ProductSizeQuantitiesMap>({});
  const [artworkFiles, setArtworkFiles] = useState<ArtworkFileUpload[]>([]);
  const [notes, setNotes] = useState('');
  const [uploadSessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);

  const totalQuantityAllProducts = useMemo(() => {
    return Object.values(productSizeQuantities).reduce(
      (total, sizeQtys) => total + calculateTotalQuantity(sizeQtys),
      0
    );
  }, [productSizeQuantities]);

  const productsWithQuantities = useMemo(() => {
    return products.filter(p => {
      const qty = calculateTotalQuantity(productSizeQuantities[p.id] || {});
      return qty > 0;
    });
  }, [products, productSizeQuantities]);

  const isArtworkStepCompleted = useMemo(() => {
    const activeUploads = artworkFiles.filter(af => af.isUploading);
    const failedUploads = artworkFiles.filter(af => af.uploadError);
    return activeUploads.length === 0 && failedUploads.length === 0;
  }, [artworkFiles]);

  useEffect(() => {
    if (!loading && products.length > 0) {
      trackViewConfigurator(products.length);
    }
  }, [loading, products.length]);

  const handleUploadFile = useCallback(async (file: File, placement: string): Promise<{ storagePath: string } | null> => {
    try {
      const result = await uploadArtworkFile(file, uploadSessionId, placement);
      return { storagePath: result.storage_path };
    } catch (error) {
      console.error('Upload failed:', error);
      return null;
    }
  }, [uploadSessionId]);

  const uploadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleDesignExport = useCallback((dataUrl: string) => {
    if (uploadTimeoutRef.current) {
      clearTimeout(uploadTimeoutRef.current);
    }

    uploadTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch(dataUrl);
        const blob = await response.blob();
        const file = new File([blob], 'custom_design.png', { type: 'image/png' });

        const placement = 'front';
        const uploadResult = await handleUploadFile(file, placement);
        if (uploadResult) {
          setArtworkFiles([
            {
              placement,
              preview: dataUrl,
              filename: 'custom_design.png',
              storagePath: uploadResult.storagePath,
              isUploading: false,
            }
          ]);
        }
      } catch (err) {
        console.error('Failed to auto-upload interactive design:', err);
      }
    }, 800);
  }, [handleUploadFile]);

  useEffect(() => {
    return () => {
      if (uploadTimeoutRef.current) {
        clearTimeout(uploadTimeoutRef.current);
      }
    };
  }, []);

  const steps = useMemo(() => [
    { label: 'Artwork', completed: isArtworkStepCompleted },
    { label: 'Garment', completed: totalQuantityAllProducts > 0 },
    { label: 'Color', completed: !!selectedColor },
  ], [isArtworkStepCompleted, totalQuantityAllProducts, selectedColor]);

  const currentStep = useMemo(() => steps.findIndex((s) => !s.completed), [steps]);

  const canAddToCart = productsWithQuantities.length > 0 && selectedColor && totalQuantityAllProducts > 0;

  useEffect(() => {
    const getState = (): ConfiguratorState => ({
      currentStep,
      canAddToCart: !!canAddToCart,
      totalQuantity: totalQuantityAllProducts,
      selectedColor: selectedColor?.name || null,
      selectedPrintType: 'Custom',
      artworkCount: artworkFiles.length,
      requiredArtwork: 0,
      productsWithQuantities: productsWithQuantities.map(p => ({
        productId: p.id,
        productName: p.name,
        quantity: calculateTotalQuantity(productSizeQuantities[p.id] || {}),
      })),
    });

    const setQuantity = (productId: string, sizeName: string, quantity: number): boolean => {
      const product = products.find(p => p.id === productId);
      if (!product) return false;
      if (product.has_sizes) {
        const size = sizes.find(s => s.name === sizeName);
        if (!size) return false;
      } else if (sizeName !== 'One Size') {
        return false;
      }
      const currentQtys = productSizeQuantities[productId] || {};
      setProductSizeQuantities(prev => ({
        ...prev,
        [productId]: {
          ...currentQtys,
          [sizeName]: Math.max(0, Math.min(100, quantity)),
        },
      }));
      return true;
    };

    const selectColor = (colorName: string): boolean => {
      const color = colors.find(c => c.name === colorName);
      if (!color) return false;
      setSelectedColor(color);
      return true;
    };

    const selectPrintType = (): boolean => {
      return false; // Print type is removed
    };

    const reset = (): void => {
      setSelectedColor(null);
      setProductSizeQuantities({});
      setArtworkFiles([]);
      setNotes('');
    };

    registerConfiguratorHandlers({
      getState,
      setQuantity,
      selectColor,
      selectPrintType,
      reset,
    });

    return () => {
      unregisterConfiguratorHandlers();
    };
  }, [
    currentStep,
    canAddToCart,
    totalQuantityAllProducts,
    selectedColor,
    artworkFiles,
    productsWithQuantities,
    productSizeQuantities,
    products,
    sizes,
    colors,
  ]);

  const handleProductSizeQuantitiesChange = useCallback((productId: string, sizeQuantities: SizeQuantities) => {
    setProductSizeQuantities(prev => ({
      ...prev,
      [productId]: sizeQuantities,
    }));
  }, []);

  const handleAddToCart = () => {
    if (!canAddToCart) return;

    const printSurcharge = 0;
    const colorAdjustment = selectedColor.price_adjustment;

    const successfulUploads = artworkFiles.filter(f => f.storagePath && !f.isUploading && !f.uploadError);
    const artworkMetadata = successfulUploads.map(af => ({
      filename: af.filename,
      placement: af.placement,
      preview: af.preview,
      storagePath: af.storagePath,
    }));

    const productBreakdown: ProductBreakdown[] = products.map(product => {
      const sizeQuantities = productSizeQuantities[product.id] || {};

      const sizeQuantityItems: SizeQuantityItem[] = product.has_sizes
        ? sizes.map(size => ({
            size: size.name,
            quantity: sizeQuantities[size.name] || 0,
            surcharge: size.surcharge,
          }))
        : [{ size: 'One Size', quantity: sizeQuantities['One Size'] || 0, surcharge: 0 }];

      return {
        productId: product.id,
        productName: product.name,
        basePrice: product.base_price,
        imageUrl: product.image_url,
        sizeQuantities: sizeQuantityItems,
      };
    }).filter(product => product.sizeQuantities.some(sq => sq.quantity > 0));

    const firstProductWithQty = productsWithQuantities[0];
    const firstProductSizeQtys = productSizeQuantities[firstProductWithQty.id] || {};
    const sizeDisplayString = formatSizeQuantities(firstProductSizeQtys);

    let totalPrice = 0;
    productBreakdown.forEach(product => {
      product.sizeQuantities.forEach(sq => {
        if (sq.quantity > 0) {
          totalPrice += (product.basePrice + printSurcharge + colorAdjustment + sq.surcharge) * sq.quantity;
        }
      });
    });

    const cartItem = {
      id: `${Date.now()}`,
      printType: 'Custom',
      printSurcharge: 0,
      color: selectedColor.name,
      colorHex: selectedColor.hex_code,
      colorAdjustment: colorAdjustment,
      notes: notes || undefined,
      artwork: artworkMetadata,
      productBreakdown: productBreakdown,
      productType: firstProductWithQty.name,
      size: sizeDisplayString,
      quantity: totalQuantityAllProducts,
      price: totalPrice / totalQuantityAllProducts,
      sizeQuantities: undefined,
    };

    trackAddToCart({
      contentIds: productsWithQuantities.map(p => p.id),
      quantity: totalQuantityAllProducts,
      value: totalPrice,
      currency: 'USD',
      couponCode: null,
    });

    addToCart(cartItem);

    setSelectedColor(null);
    setProductSizeQuantities({});
    setArtworkFiles([]);
    setNotes('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <>
        <div className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 py-3 px-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-center gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="w-16 h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse hidden sm:block" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-8 pb-32">
          <div className="space-y-8">
            <div className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
                <div className="w-40 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-800">
                    <div className="aspect-square bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    <div className="p-4">
                      <div className="w-24 h-5 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mx-auto mb-4" />
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
                          <div key={j} className="h-16 bg-slate-100 dark:bg-slate-700/50 rounded-xl animate-pulse" />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const firstProductWithQuantity = productsWithQuantities[0];

  return (
    <div
      data-testid="configurator-root"
      data-current-step={currentStep}
      data-can-add-to-cart={!!canAddToCart}
      data-total-quantity={totalQuantityAllProducts}
      data-selected-color={selectedColor?.name || ''}
      data-selected-print-type="Custom"
      className="flex flex-col flex-1 h-full min-h-0"
    >
      <div className="max-w-7xl w-full mx-auto px-1 sm:px-2 flex-1 flex flex-col min-h-0 justify-center">
        <InteractiveDesigner
          layoutMode={layoutMode}
          setLayoutMode={setLayoutMode}
          selectedColorHex={selectedColor?.hex_code || '#cbd5e1'}
          selectedProductType={firstProductWithQuantity?.name || 'Short Sleeve'}
          onDesignExport={handleDesignExport}
          
          // Products & sizes
          products={products}
          sizes={sizes}
          productSizeQuantities={productSizeQuantities}
          onSizeQuantitiesChange={handleProductSizeQuantitiesChange}
          
          // Colors
          colors={colors}
          selectedColor={selectedColor}
          onSelectColor={setSelectedColor}
          
          // Artwork files
          artworkFiles={artworkFiles}
          onArtworkFilesChange={setArtworkFiles}
          onUploadFile={handleUploadFile}
          
          // Instructions & Checkout
          notes={notes}
          onNotesChange={setNotes}
          canAddToCart={!!canAddToCart}
          onAddToCart={handleAddToCart}
          onOpenCart={openCart}
        />
      </div>


    </div>
  );
}
