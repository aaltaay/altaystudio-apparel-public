import { useState, useEffect, useRef, memo } from 'react';
import { Upload, Trash2, RotateCcw, ShoppingCart, Maximize2, Minimize2, Loader2, ZoomIn, ZoomOut, Hand, MousePointer, Plus, Minus, Sparkles, Check, Smartphone, Monitor } from 'lucide-react';
import { fabric } from 'fabric';
import { Color, Product, Size, ArtworkFileUpload, SizeQuantities, calculateTotalQuantity, calculateWeightedSizeSurcharge } from '../lib/supabase';
import { ArtworkUpload } from './ArtworkUpload';
import { OptimizedImage } from './OptimizedImage';
import { trackSelectColor } from '../lib/analytics';
import { useTheme } from '../context/ThemeContext';

interface InteractiveDesignerProps {
  layoutMode: 'mobile' | 'desktop';
  setLayoutMode: (mode: 'mobile' | 'desktop') => void;
  selectedColorHex: string;
  selectedProductType: string;
  onDesignExport: (dataUrl: string) => void;
  disabled?: boolean;
  
  // Products & Sizes
  products: Product[];
  sizes: Size[];
  productSizeQuantities: Record<string, SizeQuantities>;
  onSizeQuantitiesChange: (productId: string, sizeQuantities: SizeQuantities) => void;

  // Colors Selection
  colors: Color[];
  selectedColor: Color | null;
  onSelectColor: (color: Color) => void;

  // Artwork Files
  artworkFiles: ArtworkFileUpload[];
  onArtworkFilesChange: (files: ArtworkFileUpload[]) => void;
  onUploadFile: (file: File, placement: string) => Promise<{ storagePath: string } | null>;

  // Instructions & Checkout
  notes: string;
  onNotesChange: (notes: string) => void;
  canAddToCart: boolean;
  onAddToCart: () => void;
  onOpenCart: () => void;
}


// SF Pro Rounded font stack — native on Apple, Nunito fallback elsewhere
const ROUNDED_FONT = "'SF Pro Rounded', 'SF Pro Display', 'Nunito', -apple-system, system-ui, sans-serif";

// Theme-aware garment icon assets (high-quality transparent PNGs)
const GARMENT_ICONS = {
  tshirt: { light: '/tshirt_light.png', dark: '/tshirt_dark.png' },
  longsleeve: { light: '/longsleeve_light.png', dark: '/longsleeve_dark.png' },
  hoodie: { light: '/hoodie_light.png', dark: '/hoodie_dark.png' },
} as const;

// Theme-aware bottom tab bar icon assets
const TAB_ICONS = {
  shirt: { light: '/tab_shirt_light.png', dark: '/tab_shirt_dark.png' },
  color: { light: '/tab_color_light.png', dark: '/tab_color_dark.png' },
  sizes: { light: '/tab_sizes_light.png', dark: '/tab_sizes_dark.png' },
} as const;

interface GarmentIconProps {
  garment: keyof typeof GARMENT_ICONS;
  className?: string;
  filled?: boolean;
}

const GarmentIcon = ({ garment, className }: GarmentIconProps) => {
  const { theme } = useTheme();
  const src = GARMENT_ICONS[garment][theme === 'dark' ? 'dark' : 'light'];
  return <img src={src} alt={garment} className={className} style={{ objectFit: 'contain' }} draggable={false} />;
};

const TabIcon = ({ tab, className }: { tab: keyof typeof TAB_ICONS; className?: string }) => {
  const { theme } = useTheme();
  const src = TAB_ICONS[tab][theme === 'dark' ? 'dark' : 'light'];
  return <img src={src} alt={tab} className={className} style={{ objectFit: 'contain' }} draggable={false} />;
};

// Wrapper components to maintain existing API surface
const ShortSleeveIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="tshirt" className={className} filled={filled} />
);

const LongSleeveIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="longsleeve" className={className} filled={filled} />
);

const HoodieIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="hoodie" className={className} filled={filled} />
);

// Browser canvas greenscreen keyer
const processGreenScreen = (imageSrc: string): Promise<string> => {
  return new Promise((resolve) => {
    fetch(imageSrc)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch garment template: ${res.statusText}`);
        return res.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(imageSrc);
              URL.revokeObjectURL(objectUrl);
              return;
            }
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            for (let i = 0; i < data.length; i += 4) {
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];

              if (g > 80 && g > r * 1.15 && g > b * 1.15) {
                data[i + 3] = 0;
              }
            }

            ctx.putImageData(imageData, 0, 0);
            resolve(canvas.toDataURL('image/png'));
            URL.revokeObjectURL(objectUrl);
          } catch (err) {
            console.warn('Green screen canvas processing failed:', err);
            resolve(imageSrc);
            URL.revokeObjectURL(objectUrl);
          }
        };
        img.onerror = () => {
          resolve(imageSrc);
          URL.revokeObjectURL(objectUrl);
        };
        img.src = objectUrl;
      })
      .catch((err) => {
        console.warn('Failed to fetch image for green screen keying, falling back to original source path:', err);
        resolve(imageSrc);
      });
  });
};

interface MultiProductPriceSummaryProps {
  products: Product[];
  productSizeQuantities: Record<string, SizeQuantities>;
  printSurcharge: number;
  colorAdjustment: number;
  sizes: Size[];
}

const MultiProductPriceSummary = memo(function MultiProductPriceSummary({
  products,
  productSizeQuantities,
  printSurcharge,
  colorAdjustment,
  sizes,
}: MultiProductPriceSummaryProps) {
  let grandTotal = 0;
  let grandQuantity = 0;

  const productBreakdowns = products.map((product) => {
    const sizeQtys = productSizeQuantities[product.id] || {};
    const qty = calculateTotalQuantity(sizeQtys);
    const sizeSurcharge = calculateWeightedSizeSurcharge(sizeQtys, sizes);
    const subtotal = qty * (product.base_price + printSurcharge + colorAdjustment) + sizeSurcharge;

    grandTotal += subtotal;
    grandQuantity += qty;

    return {
      product,
      quantity: qty,
      subtotal,
    };
  });

  return (
    <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <h4 className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 mb-3 tracking-wider uppercase text-center">Order Summary</h4>

      <div className="space-y-3 mb-4">
        {productBreakdowns.map(({ product, quantity, subtotal }) => (
          <div key={product.id} className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 flex-shrink-0 border border-slate-200 dark:border-slate-700">
                <OptimizedImage
                  src={product.image_url || ''}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span>
                {product.name} <span className="text-slate-400 font-normal">x{quantity}</span>
              </span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white">${subtotal.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
        <div className="flex items-center justify-between font-bold">
          <span className="text-xs text-slate-650 dark:text-slate-400">
            Total <span className="text-[10px] text-slate-400 font-medium">({grandQuantity} items)</span>
          </span>
          <span className="text-base text-blue-600 dark:text-blue-400 font-black">${grandTotal.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
});

export function InteractiveDesigner({
  layoutMode,
  setLayoutMode,
  selectedColorHex,
  selectedProductType,
  onDesignExport,
  disabled,
  products,
  sizes,
  productSizeQuantities,
  onSizeQuantitiesChange,
  colors,
  selectedColor,
  onSelectColor,
  artworkFiles,
  onArtworkFilesChange,
  onUploadFile,
  notes,
  onNotesChange,
  canAddToCart,
  onAddToCart,
  onOpenCart,
}: InteractiveDesignerProps) {
  const [deckTab, setDeckTab] = useState<'shirt' | 'color' | 'design' | 'sizes'>('design');
  const [designInteracted, setDesignInteracted] = useState(false);
  
  const totalQtyAllProducts = Object.values(productSizeQuantities).reduce(
    (total, sizeQtys) => total + calculateTotalQuantity(sizeQtys),
    0
  );

  const isPersonalizeDone = artworkFiles.length > 0 || designInteracted;
  const isColorDone = !!selectedColor;
  const isGarmentDone = totalQtyAllProducts > 0;
  const isAllStepsCompleted = isPersonalizeDone && isColorDone && isGarmentDone;

  const handleTabChange = (tab: 'design' | 'color' | 'shirt' | 'sizes') => {
    if (deckTab === 'design' && tab !== 'design') {
      setDesignInteracted(true);
    }
    setDeckTab(tab);
  };

  const [activeView, setActiveView] = useState<'front' | 'back'>('front');
  const [tiltAngle, setTiltAngle] = useState(0);
  const [isMaximized, setIsMaximized] = useState(false);
  const [designSubTab, setDesignSubTab] = useState<'text' | 'upload'>('upload');

  const [transparentMockupUrl, setTransparentMockupUrl] = useState<string>('');
  const [wireframeMode, setWireframeMode] = useState(false);
  const [splitConfig, setSplitConfig] = useState(false);
  const [sizeDrawerOpen, setSizeDrawerOpen] = useState(false);
  const [sizeDrawerClosing, setSizeDrawerClosing] = useState(false);
  const sizeDrawerTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const closeSizeDrawer = () => {
    setSizeDrawerClosing(true);
    setTimeout(() => {
      setSizeDrawerOpen(false);
      setSizeDrawerClosing(false);
    }, 250);
  };
  
  const [activeProduct, setActiveProduct] = useState<Product>(() => {
    return products.find(p => p.name === selectedProductType) || products[0];
  });

  // Sync active product when selectedProductType prop updates
  useEffect(() => {
    const matched = products.find(p => p.name === selectedProductType);
    if (matched) {
      setActiveProduct(matched);
    }
  }, [selectedProductType, products]);

  // Selection states
  const [hasSelection, setHasSelection] = useState(false);
  const [isSelectedImage, setIsSelectedImage] = useState(false);
  const [isRemovingBackground, setIsRemovingBackground] = useState(false);
  const [removalProgress, setRemovalProgress] = useState<number | null>(null);

  // Text inputs
  const [textInput, setTextInput] = useState('My Custom Design');
  const [selectedFont, setSelectedFont] = useState('Outfit');
  const [textColor, setTextColor] = useState('#ffffff');
  const [textSize, setTextSize] = useState(24);

  // Zoom & Pan states
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isPanMode, setIsPanMode] = useState(false);

  // Touch and mouse tracking refs
  const touchStartRef = useRef<{
    clientX1?: number;
    clientY1?: number;
    clientX2?: number;
    clientY2?: number;
    initialZoom: number;
    initialPanX: number;
    initialPanY: number;
    initialDistance?: number;
    initialMidX?: number;
    initialMidY?: number;
    isPanning: boolean;
  }>({ isPanning: false, initialZoom: 1, initialPanX: 0, initialPanY: 0 });

  const mouseStartRef = useRef<{
    clientX: number;
    clientY: number;
    initialPanX: number;
    initialPanY: number;
    isPanning: boolean;
  }>({ isPanning: false, clientX: 0, clientY: 0, initialPanX: 0, initialPanY: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const printableAreaRef = useRef<HTMLDivElement>(null);
  const canvasDataRef = useRef<any>(null);

  // Load Google Fonts dynamically
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Lobster&family=Montserrat:wght@700;900&family=Nunito:wght@600;700;800;900&family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=Permanent+Marker&family=Outfit:wght@600;900&family=Pacifico&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // Process the Green Screen template into transparent template
  useEffect(() => {
    let source = '/tshirt_green.png';
    const type = activeProduct.name.toLowerCase();
    if (type.includes('hoodie')) {
      source = '/hoodie_green.png';
    } else if (type.includes('long')) {
      source = '/longsleeve_green.png';
    }

    processGreenScreen(source).then((url) => {
      setTransparentMockupUrl(url);
    });
  }, [activeProduct]);

  // Reset zoom and pan when switching garment types
  useEffect(() => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setIsPanMode(false);
  }, [activeProduct]);

  // Touch and mouse gesture handlers for panning and zooming
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touches = e.touches;
    if (touches.length === 1) {
      if (isPanMode) {
        touchStartRef.current = {
          clientX1: touches[0].clientX,
          clientY1: touches[0].clientY,
          initialZoom: zoom,
          initialPanX: panX,
          initialPanY: panY,
          isPanning: true,
        };
      }
    } else if (touches.length === 2) {
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;

      touchStartRef.current = {
        clientX1: t1.clientX,
        clientY1: t1.clientY,
        clientX2: t2.clientX,
        clientY2: t2.clientY,
        initialZoom: zoom,
        initialPanX: panX,
        initialPanY: panY,
        initialDistance: dist,
        initialMidX: midX,
        initialMidY: midY,
        isPanning: true,
      };
      
      if (e.cancelable) {
        e.preventDefault();
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current.isPanning) return;
    const touches = e.touches;

    if (touches.length === 1 && touchStartRef.current.clientX1 !== undefined && touchStartRef.current.clientY1 !== undefined) {
      if (isPanMode) {
        const dx = touches[0].clientX - touchStartRef.current.clientX1;
        const dy = touches[0].clientY - touchStartRef.current.clientY1;
        
        const limitX = 300 * zoom;
        const limitY = 350 * zoom;
        const nextPanX = Math.max(-limitX, Math.min(limitX, touchStartRef.current.initialPanX + dx));
        const nextPanY = Math.max(-limitY, Math.min(limitY, touchStartRef.current.initialPanY + dy));

        setPanX(nextPanX);
        setPanY(nextPanY);
        
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    } else if (touches.length === 2 && touchStartRef.current.initialDistance !== undefined && touchStartRef.current.initialMidX !== undefined && touchStartRef.current.initialMidY !== undefined) {
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;

      const scale = dist / touchStartRef.current.initialDistance;
      const nextZoom = Math.max(1, Math.min(4, touchStartRef.current.initialZoom * scale));

      const dx = midX - touchStartRef.current.initialMidX;
      const dy = midY - touchStartRef.current.initialMidY;
      
      const limitX = 300 * nextZoom;
      const limitY = 350 * nextZoom;
      
      const nextPanX = Math.max(-limitX, Math.min(limitX, touchStartRef.current.initialPanX + dx));
      const nextPanY = Math.max(-limitY, Math.min(limitY, touchStartRef.current.initialPanY + dy));

      setZoom(nextZoom);
      if (nextZoom === 1) {
        setPanX(0);
        setPanY(0);
      } else {
        setPanX(nextPanX);
        setPanY(nextPanY);
      }

      if (e.cancelable) {
        e.preventDefault();
      }
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current.isPanning = false;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPanMode || zoom > 1) {
      const target = e.target as HTMLElement;
      const isCanvasObjClick = target.closest('.canvas-container');
      if (isPanMode || !isCanvasObjClick) {
        mouseStartRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          initialPanX: panX,
          initialPanY: panY,
          isPanning: true,
        };
        e.preventDefault();
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mouseStartRef.current.isPanning) return;
    const dx = e.clientX - mouseStartRef.current.clientX;
    const dy = e.clientY - mouseStartRef.current.clientY;

    const limitX = 300 * zoom;
    const limitY = 350 * zoom;
    const nextPanX = Math.max(-limitX, Math.min(limitX, mouseStartRef.current.initialPanX + dx));
    const nextPanY = Math.max(-limitY, Math.min(limitY, mouseStartRef.current.initialPanY + dy));

    setPanX(nextPanX);
    setPanY(nextPanY);
    e.preventDefault();
  };

  const handleMouseUp = () => {
    mouseStartRef.current.isPanning = false;
  };

  // Initialize Fabric Canvas
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!canvasRef.current || !printableAreaRef.current) return;

      const physicalWidth = printableAreaRef.current.clientWidth || 140;
      const physicalHeight = printableAreaRef.current.clientHeight || 192;

      const logicalWidth = 200;
      const padding = 30;
      const canvasWidth = physicalWidth + padding * 2;
      const canvasHeight = physicalHeight + padding * 2;

      fabric.Object.prototype.transparentCorners = false;
      fabric.Object.prototype.cornerColor = '#3b82f6';
      fabric.Object.prototype.cornerStrokeColor = '#ffffff';
      fabric.Object.prototype.cornerStyle = 'circle';
      fabric.Object.prototype.cornerSize = 8;
      fabric.Object.prototype.borderColor = '#3b82f6';
      fabric.Object.prototype.borderDashArray = [4, 4];
      fabric.Object.prototype.borderScaleFactor = 1.5;

      const canvas = new fabric.Canvas(canvasRef.current, {
        width: canvasWidth,
        height: canvasHeight,
        backgroundColor: 'transparent',
        preserveObjectStacking: true,
        selection: !disabled,
      });

      fabricCanvasRef.current = canvas;

      const scaleFactor = physicalWidth / logicalWidth;
      canvas.setZoom(scaleFactor);

      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] = padding;
        vpt[5] = padding;
      }

      const clipRect = new fabric.Rect({
        left: padding,
        top: padding,
        width: physicalWidth,
        height: physicalHeight,
        absolutePositioned: true,
      });
      canvas.clipPath = clipRect;

      const handleSelection = () => {
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
          setHasSelection(true);
          setIsSelectedImage(activeObject.type === 'image');
          setTiltAngle(Math.round(activeObject.angle || 0));
          if (activeObject.type === 'i-text') {
            const textObj = activeObject as fabric.IText;
            setTextInput(textObj.text || '');
            setSelectedFont(textObj.fontFamily || 'Outfit');
            setTextColor(textObj.fill as string || '#ffffff');
            setTextSize(textObj.fontSize || 24);
          }
        } else {
          setHasSelection(false);
          setIsSelectedImage(false);
        }
      };

      canvas.on('object:rotating', (e) => {
        if (e.target) {
          setTiltAngle(Math.round(e.target.angle || 0));
        }
      });

      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', () => {
        setHasSelection(false);
        setIsSelectedImage(false);
      });

      const triggerExport = () => {
        const currentZoom = canvas.getZoom() || 1.0;
        const dataUrl = canvas.toDataURL({
          format: 'png',
          left: padding,
          top: padding,
          width: physicalWidth,
          height: physicalHeight,
          multiplier: 3 / currentZoom,
        });
        onDesignExport(dataUrl);
      };

      canvas.on('object:added', triggerExport);
      canvas.on('object:modified', triggerExport);
      canvas.on('object:removed', triggerExport);
      canvas.on('path:created', triggerExport);

      if (canvasDataRef.current) {
        canvas.loadFromJSON(canvasDataRef.current, () => {
          canvas.clipPath = clipRect;
          const currentVpt = canvas.viewportTransform;
          if (currentVpt) {
            currentVpt[4] = padding;
            currentVpt[5] = padding;
          }
          canvas.renderAll();
          triggerExport();
        });
      }

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          const activeObject = canvas.getActiveObject();
          if (activeObject && !(activeObject instanceof fabric.IText && activeObject.isEditing)) {
            canvas.remove(activeObject);
            canvas.discardActiveObject();
            canvas.renderAll();
          }
        }
      };
      window.addEventListener('keydown', handleKeyDown);

      (canvas as any)._keydownListener = handleKeyDown;
    }, 100);

    return () => {
      clearTimeout(timer);
      const canvas = fabricCanvasRef.current;
      if (canvas) {
        canvasDataRef.current = canvas.toJSON();
        if ((canvas as any)._keydownListener) {
          window.removeEventListener('keydown', (canvas as any)._keydownListener);
        }
        canvas.dispose();
      }
      fabricCanvasRef.current = null;
    };
  }, [onDesignExport, activeProduct, layoutMode]);

  // Resize canvas when fullscreen is toggled
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      if (!printableAreaRef.current) return;
      const width = printableAreaRef.current.clientWidth;
      const height = printableAreaRef.current.clientHeight;

      const padding = 30;
      canvas.setWidth(width + padding * 2);
      canvas.setHeight(height + padding * 2);

      const logicalWidth = 200;
      const scaleFactor = width / logicalWidth;
      canvas.setZoom(scaleFactor);

      const vpt = canvas.viewportTransform;
      if (vpt) {
        vpt[4] = padding;
        vpt[5] = padding;
      }

      const clipRect = new fabric.Rect({
        left: padding,
        top: padding,
        width: width,
        height: height,
        absolutePositioned: true,
      });
      canvas.clipPath = clipRect;

      canvas.calcOffset();
      canvas.renderAll();
    };

    resizeCanvas();

    const timers = [
      setTimeout(resizeCanvas, 100),
      setTimeout(resizeCanvas, 200),
      setTimeout(resizeCanvas, 350)
    ];

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [isMaximized]);


  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgUrl = event.target?.result as string;
      fabric.Image.fromURL(imgUrl, (fabricImg) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const isHoodie = activeProduct.name.toLowerCase().includes('hoodie');
        const logicalWidth = 200;
        const logicalHeight = isHoodie ? 192 : 273;

        const maxW = logicalWidth * 0.8;
        const maxH = logicalHeight * 0.8;
        let scale = 1;
        if (fabricImg.width! > maxW || fabricImg.height! > maxH) {
          scale = Math.min(maxW / fabricImg.width!, maxH / fabricImg.height!);
        }

        fabricImg.set({
          left: logicalWidth / 2,
          top: logicalHeight / 2,
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale,
        });

        canvas.add(fabricImg);
        canvas.setActiveObject(fabricImg);
        canvas.renderAll();
      }, imgUrl.startsWith('data:') ? undefined : { crossOrigin: 'anonymous' });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddText = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const isHoodie = activeProduct.name.toLowerCase().includes('hoodie');
    const logicalWidth = 200;
    const logicalHeight = isHoodie ? 192 : 273;

    const text = new fabric.IText(textInput, {
      left: logicalWidth / 2,
      top: logicalHeight / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: selectedFont,
      fontSize: textSize,
      fill: textColor,
      fontWeight: 'bold',
      textAlign: 'center',
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    text.enterEditing();
    text.selectAll();
    canvas.renderAll();
  };

  const handleTextChange = (text: string) => {
    setTextInput(text);
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (activeObject && activeObject.type === 'i-text') {
      (activeObject as fabric.IText).set('text', text);
      canvas.renderAll();
      canvas.fire('object:modified');
    }
  };

  const handleFontChange = (fontFamily: string) => {
    setSelectedFont(fontFamily);
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (activeObject && activeObject.type === 'i-text') {
      (activeObject as fabric.IText).set('fontFamily', fontFamily);
      canvas.renderAll();
      canvas.fire('object:modified');
    }
  };

  const handleTiltChange = (angle: number) => {
    setTiltAngle(angle);
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      activeObject.set('angle', angle);
      canvas.renderAll();
      canvas.fire('object:modified');
    }
  };



  const handleClearAll = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    canvas.getObjects().slice().forEach((obj) => canvas.remove(obj));
    canvas.renderAll();
    canvas.fire('object:modified');
  };

  const handleRemoveSelected = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      canvas.remove(activeObject);
      canvas.discardActiveObject();
      canvas.renderAll();
      canvas.fire('object:modified');
    }
  };

  const handleRemoveCanvasImageBackground = async () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const activeObject = canvas.getActiveObject();
    if (!activeObject || activeObject.type !== 'image') return;

    const fabricImage = activeObject as fabric.Image;
    const imgElement = fabricImage.getElement() as HTMLImageElement;
    if (!imgElement || !imgElement.src) {
      alert('Could not find the image element source.');
      return;
    }

    try {
      setIsRemovingBackground(true);
      setRemovalProgress(0);

      const { removeImageBackground } = await import('../lib/backgroundRemover');
      
      const transparentDataUrl = await removeImageBackground(imgElement.src, (progress) => {
        setRemovalProgress(progress);
      });

      fabricImage.setSrc(transparentDataUrl, () => {
        canvas.renderAll();
        canvas.fire('object:modified');
        setIsRemovingBackground(false);
        setRemovalProgress(null);
      }, { crossOrigin: 'anonymous' });

    } catch (error) {
      console.error('Failed to remove image background:', error);
      alert('Failed to remove background. Please try again with a different image.');
      setIsRemovingBackground(false);
      setRemovalProgress(null);
    }
  };

  // Switch apparel, reset other quantities, and show size drawer
  const handleSelectProduct = (product: Product) => {
    const doSwitch = (prod: Product) => {
      setActiveProduct(prod);
      const currentQtys = productSizeQuantities[prod.id] || {};
      const currentTotal = calculateTotalQuantity(currentQtys);
      if (currentTotal === 0) {
        if (prod.has_sizes) {
          onSizeQuantitiesChange(prod.id, { 'L': 1 });
        } else {
          onSizeQuantitiesChange(prod.id, { 'One Size': 1 });
        }
      }
    };

    if (sizeDrawerOpen && activeProduct.id !== product.id) {
      // Switching garment while drawer is open: slide out, switch, slide back in
      setSizeDrawerClosing(true);
      if (sizeDrawerTimeoutRef.current) clearTimeout(sizeDrawerTimeoutRef.current);
      sizeDrawerTimeoutRef.current = setTimeout(() => {
        setSizeDrawerOpen(false);
        setSizeDrawerClosing(false);
        doSwitch(product);
        // Brief gap before reopening
        setTimeout(() => {
          if (product.has_sizes) {
            setSizeDrawerOpen(true);
          }
        }, 50);
      }, 260);
    } else if (activeProduct.id === product.id) {
      // Same product clicked: toggle drawer
      if (product.has_sizes && !sizeDrawerOpen) {
        setSizeDrawerOpen(true);
        setSizeDrawerClosing(false);
      }
    } else {
      // New product, drawer was closed
      doSwitch(product);
      if (product.has_sizes) {
        setSizeDrawerOpen(true);
        setSizeDrawerClosing(false);
      }
    }
  };

  const productsWithQuantities = products.filter(p => {
    const qty = calculateTotalQuantity(productSizeQuantities[p.id] || {});
    return qty > 0;
  });

  const handleMockupClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't trigger fullscreen if already maximized
    if (isMaximized) return;
    // Don't trigger if the click was on the canvas/printable area or any interactive element
    const target = e.target as HTMLElement;
    if (
      target.closest('.canvas-container') ||
      target.closest('canvas') ||
      target.closest('button') ||
      target.closest('input') ||
      target.tagName === 'CANVAS'
    ) return;
    // Don't trigger if user was panning/zooming
    if (zoom > 1 || isPanMode) return;
    setIsMaximized(true);
  };

  const renderMockupWorkspace = (isMaxMode: boolean) => {
    const isHoodie = activeProduct.name.toLowerCase().includes('hoodie');
    const isTransforming = mouseStartRef.current.isPanning || touchStartRef.current.isPanning;
    return (
      <div
        className={`relative transition-all duration-300 flex items-center justify-center select-none overflow-hidden ${
          isMaxMode
            ? 'w-full h-full bg-transparent border-0 shadow-none'
            : 'w-full h-full relative'
        } ${!isMaxMode ? 'cursor-pointer' : ''}`}
        style={{
          touchAction: 'none',
        }}
        onClick={!isMaxMode ? handleMockupClick : undefined}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div
          className="w-full h-full relative flex items-center justify-center pointer-events-auto"
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isTransforming ? 'none' : 'transform 0.15s ease-out',
          }}
        >
          {/* Garment Mockup (Separate layers with matched sizing properties to prevent shifts and avoid parent-mask bugs on Android) */}
          {transparentMockupUrl ? (
            <>
              {/* Dye Color Layer */}
              <div
                className="absolute inset-0 transition-colors duration-500 pointer-events-none"
                style={{
                  backgroundColor: wireframeMode ? 'transparent' : (selectedColorHex || '#ffffff'),
                  maskImage: `url(${transparentMockupUrl})`,
                  maskSize: 'contain',
                  maskRepeat: 'no-repeat',
                  maskPosition: 'center',
                  WebkitMaskImage: `url(${transparentMockupUrl})`,
                  WebkitMaskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                }}
              />

              {/* Photographic Shirt Texture Layer */}
              <div
                className={`absolute inset-0 pointer-events-none transition-all duration-300 ${
                  wireframeMode
                    ? 'opacity-20 brightness-0 invert dark:invert-0'
                    : 'mix-blend-multiply opacity-90'
                }`}
                style={{
                  backgroundImage: `url(${transparentMockupUrl})`,
                  backgroundSize: 'contain',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                  filter: 'grayscale(100%)',
                }}
              />
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 animate-pulse">
              Loading preview...
            </div>
          )}

          {/* Printable Design boundary box */}
          <div
            ref={printableAreaRef}
            className={`absolute ${
              isHoodie
                ? 'top-[31%] left-[30%] w-[40%] h-[32%]'
                : 'top-[28%] left-[28%] w-[44%] h-[50%]'
            } z-10 flex items-center justify-center group transition-all duration-300`}
            style={{
              border: wireframeMode ? '1.5px dashed rgba(245, 158, 11, 0.8)' : '1.5px dashed rgba(147, 130, 220, 0.55)',
              borderRadius: '10px',
            }}
          >
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 pointer-events-none select-none z-30"
              style={{
                backgroundColor: wireframeMode ? 'transparent' : 'white',
              }}
            >
              <span style={{ color: wireframeMode ? 'rgba(245, 158, 11, 0.8)' : 'rgba(147, 130, 220, 0.7)', fontSize: '8px' }}>✦</span>
              <span
                style={{
                  fontFamily: "'DM Serif Display', serif",
                  fontSize: '9px',
                  letterSpacing: '0.5px',
                  color: wireframeMode ? 'rgba(245, 158, 11, 0.8)' : 'rgba(147, 130, 220, 0.75)',
                }}
              >
                Printable Area
              </span>
              <span style={{ color: wireframeMode ? 'rgba(245, 158, 11, 0.8)' : 'rgba(147, 130, 220, 0.7)', fontSize: '8px' }}>✦</span>
            </div>

            <canvas 
              ref={canvasRef} 
              style={{
                position: 'absolute',
                left: '-30px',
                top: '-30px',
              }}
            />

            {isPanMode && (
              <div 
                className="absolute inset-0 bg-transparent cursor-grab active:cursor-grabbing z-40" 
                style={{ touchAction: 'none' }}
              />
            )}


          </div>
        </div>
      </div>
    );
  };

  const productTypes = [
    { key: 'Short Sleeve' as const, label: 'Short Sleeve', icon: ShortSleeveIcon },
    { key: 'Long Sleeve' as const, label: 'Long Sleeve', icon: LongSleeveIcon },
    { key: 'Hoodie' as const, label: 'Hoodie', icon: HoodieIcon },
  ];

  // Sizes logic
  const sizeQuantities = productSizeQuantities[activeProduct.id] || {};
  const totalQuantity = calculateTotalQuantity(sizeQuantities);
  const remainingCapacity = 500 - totalQuantity;
  const isOneSize = !activeProduct.has_sizes;

  const handleIncrementSize = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current >= 100 || remainingCapacity <= 0) return;
    onSizeQuantitiesChange(activeProduct.id, {
      ...sizeQuantities,
      [sizeName]: current + 1
    });
  };

  const handleDecrementSize = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current <= 0) return;
    onSizeQuantitiesChange(activeProduct.id, {
      ...sizeQuantities,
      [sizeName]: current - 1
    });
  };

  const handleAddClick = () => {
    if (isAllStepsCompleted) {
      onAddToCart();
    } else {
      if (!selectedColor) {
        alert("Please select a garment color first.");
        handleTabChange('color');
      } else if (totalQuantity === 0) {
        alert("Please select at least one size and quantity first.");
        setSizeDrawerOpen(true);
      } else {
        alert("Please complete your design setup before adding to cart.");
        handleTabChange('design');
      }
    }
  };


  if (isMaximized) {
    return (
      <div className="fixed inset-0 z-[100] w-screen h-screen overflow-hidden bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-xl text-[10px] font-extrabold tracking-wider uppercase bg-slate-900/90 border border-slate-800 text-slate-400">
          Garment: {activeProduct.name} (Fullscreen)
        </div>
        
        <button
          onClick={() => setIsMaximized(false)}
          className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 shadow-xl cursor-pointer"
        >
          <Minimize2 className="w-4 h-4" />
          Exit Fullscreen
        </button>

        {renderMockupWorkspace(true)}

        {/* Floating Zoom & Pan Controls */}
        <div className="absolute left-4 top-[50%] -translate-y-1/2 z-30 flex flex-col gap-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl shadow-xl items-center min-w-[48px]">
          <span className="text-[8px] font-black text-slate-500 tracking-wider uppercase mb-0.5">ZOOM</span>
          <button
            onClick={() => setZoom(prev => Math.min(prev + 0.25, 4))}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-200 flex items-center justify-center hover:bg-slate-700 border border-slate-700 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-[10px] font-mono font-black text-slate-400 py-0.5">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(prev => Math.max(prev - 0.25, 1))}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-200 flex items-center justify-center hover:bg-slate-700 border border-slate-700 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setZoom(1); setPanX(0); setPanY(0); }}
            className="w-8 h-8 rounded-xl bg-slate-800 text-slate-200 flex items-center justify-center hover:bg-slate-700 border border-slate-700 cursor-pointer text-[10px]"
          >
            1:1
          </button>
          <div className="w-8 border-t border-slate-800 my-1" />
          <button
            onClick={() => setIsPanMode(!isPanMode)}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all border cursor-pointer ${
              isPanMode ? 'bg-blue-500 border-blue-600 text-white' : 'bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            {isPanMode ? <Hand className="w-4 h-4" /> : <MousePointer className="w-4 h-4" />}
          </button>
        </div>
      </div>
    );
  }

  if (layoutMode === 'desktop') {
    const totalQty = calculateTotalQuantity(sizeQuantities);
    return (
      <div className="w-full flex flex-col h-full select-none text-slate-900 dark:text-slate-100 pb-2">
        {/* Editor Top Bar Header — Light-Only Premium Design */}
        <div className="flex items-center justify-between bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] rounded-2xl px-5 py-3 mb-2 transition-colors duration-500">
          {/* Left: wireframe toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setWireframeMode(!wireframeMode)}
              className={`px-4 py-1.5 rounded-full text-xs font-black border transition-all active:scale-95 cursor-pointer shadow-sm ${
                wireframeMode
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white hover:bg-slate-800 dark:hover:bg-slate-100'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              wireframe
            </button>
          </div>

          {/* Center: Mobile/Desktop layout toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-full p-0.5 shadow-inner">
            <button
              onClick={() => setLayoutMode('mobile')}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile
            </button>
            <button
              onClick={() => setLayoutMode('desktop')}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/50 dark:border-slate-800"
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop
            </button>
          </div>

          {/* Right: Split config toggle */}
          <button
            onClick={() => setSplitConfig(!splitConfig)}
            className={`px-4 py-1.5 rounded-full text-xs font-black border transition-all active:scale-95 cursor-pointer shadow-sm ${
              splitConfig
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white hover:bg-slate-800 dark:hover:bg-slate-100'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            split config
          </button>
        </div>

        {/* Dotted border separator */}
        <div className="w-full border-t-2 border-dashed border-[#1A1A1A]/20 dark:border-slate-800/40 my-2" />

        {/* Three Columns Grid */}
        <div className="flex-1 grid grid-cols-12 gap-5 min-h-0 w-full overflow-hidden pt-1">
          {/* Column 1: Left - Garment, Color, Sizes */}
          <div className="col-span-3 flex flex-col gap-3 h-full min-h-0 overflow-y-auto pr-1 scrollbar-hide">
            {/* Garment Box */}
            <div className="bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-[20px] p-3 shadow-[3px_3px_0px_rgba(26,26,26,0.06)] flex flex-col gap-2">
              <span className="text-[#1A1A1A] dark:text-white font-black text-xs uppercase tracking-wider">Garment</span>
              <div className="grid grid-cols-3 gap-1.5">
                {productTypes.map((pt) => {
                  const prod = products.find(p => p.name.toLowerCase().includes(pt.key.toLowerCase()));
                  const isSelected = activeProduct.id === prod?.id;
                  const Icon = pt.icon;
                  return (
                    <button
                      key={pt.key}
                      onClick={() => prod && handleSelectProduct(prod)}
                      className={`flex flex-col items-center justify-center p-2 rounded-[16px] border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#D9544C] border-[#D9544C] text-white shadow-sm'
                          : 'bg-white border-[#1A1A1A] text-[#1A1A1A] dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-8 h-8 mb-1" filled={false} />
                      <span className="text-[9px] font-bold text-center leading-none truncate w-full">{pt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Box */}
            <div className="bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-[20px] p-3 shadow-[3px_3px_0px_rgba(26,26,26,0.06)] flex flex-col gap-2">
              <span className="text-[#1A1A1A] dark:text-white font-black text-xs uppercase tracking-wider">Color</span>
              <div className="flex flex-wrap gap-2 py-0.5">
                {colors.map((color) => {
                  const isSelected = selectedColor?.id === color.id;
                  return (
                    <button
                      key={color.id}
                      onClick={() => {
                        trackSelectColor(color.name);
                        onSelectColor(color);
                      }}
                      className={`w-7 h-7 rounded-full border-2 transition-all active:scale-95 relative cursor-pointer ${
                        isSelected
                          ? 'border-[#D9544C] scale-105 shadow-sm'
                          : 'border-[#1A1A1A] dark:border-slate-755 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex_code }}
                      title={color.name}
                    >
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
                {/* Decorative Custom Color swatch */}
                <button
                  onClick={() => alert("Custom matching available! Contact hello@example.com for Pantone Matching on bulk orders.")}
                  className="w-7 h-7 rounded-full border-2 border-[#1A1A1A] dark:border-slate-700 bg-[#9AE6B4] flex items-center justify-center hover:scale-105 active:scale-95 transition-all text-[#1A1A1A] cursor-pointer"
                  title="Request Custom Color"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                </button>
              </div>
            </div>

            {/* Sizes Box */}
            <div className="bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-[20px] p-3 shadow-[3px_3px_0px_rgba(26,26,26,0.06)] flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto scrollbar-hide">
              <div className="flex items-center justify-between">
                <span className="text-[#1A1A1A] dark:text-white font-black text-[10px] uppercase tracking-wider">Sizes – {activeProduct.name}</span>
                <span className="text-[9px] text-slate-500 font-medium italic">stack any mix</span>
              </div>
              {isOneSize ? (
                <div className="flex flex-col items-center justify-center p-2 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 w-full">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-205 mb-1">One Size</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleDecrementSize('One Size')}
                      disabled={disabled || (sizeQuantities['One Size'] || 0) <= 0}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border-2 border-[#1A1A1A] dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 flex-shrink-0 cursor-pointer"
                    >
                      <Minus className="w-3 h-3 text-slate-800 dark:text-slate-200" />
                    </button>
                    <span className="text-sm font-bold w-6 text-center">
                      {sizeQuantities['One Size'] || 0}
                    </span>
                    <button
                      onClick={() => handleIncrementSize('One Size')}
                      disabled={disabled || remainingCapacity <= 0 || (sizeQuantities['One Size'] || 0) >= 100}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border-2 border-[#1A1A1A] dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 flex-shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-slate-800 dark:text-slate-200" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {sizes.map((size) => {
                    const qty = sizeQuantities[size.name] || 0;
                    const canIncrement = qty < 100 && remainingCapacity > 0;
                    return (
                      <div
                        key={size.id}
                        className={`flex flex-col items-center p-1.5 border-2 rounded-[12px] bg-white dark:bg-slate-900 transition-all ${
                          qty > 0 ? 'border-[#D9544C]' : 'border-[#1A1A1A] dark:border-slate-800'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">{size.name}</span>
                        <div className="flex items-center gap-1 mt-1.5 w-full justify-between">
                          <button
                            onClick={() => handleDecrementSize(size.name)}
                            disabled={disabled || qty <= 0}
                            className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#1A1A1A] dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 flex-shrink-0 text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="text-[10px] font-bold w-4 text-center">{qty}</span>
                          <button
                            onClick={() => handleIncrementSize(size.name)}
                            disabled={disabled || !canIncrement}
                            className="w-5 h-5 rounded bg-white dark:bg-slate-800 border border-[#1A1A1A] dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 flex-shrink-0 text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Center - Interactive Mockup View */}
          <div className="col-span-5 flex flex-col items-center justify-between h-full min-h-0">
            <div className={`relative bg-white dark:bg-slate-900 rounded-[24px] border-2 border-[#1A1A1A] dark:border-slate-800 p-2 shadow-[4px_4px_0px_rgba(26,26,26,0.12)] flex flex-col items-center justify-center flex-1 min-h-0 w-full overflow-hidden mb-2`}>
              {/* Product Badge */}
              <div className="absolute top-3 left-3 z-15 px-2.5 py-1 bg-white/95 dark:bg-slate-900/95 border border-[#1A1A1A] dark:border-slate-755 rounded-lg text-[9px] font-bold tracking-wide uppercase">
                {activeProduct.name}
              </div>

              {/* Maximize Button */}
              <button
                onClick={() => setIsMaximized(true)}
                className="absolute top-3 right-3 z-15 flex items-center justify-center w-7 h-7 bg-white/95 dark:bg-slate-900/95 border border-[#1A1A1A] dark:border-slate-700 rounded-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                title="Fullscreen Workstation"
              >
                <Maximize2 className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
              </button>

              {/* The Actual Canvas Mockup */}
              {renderMockupWorkspace(false)}

              {/* Quick actions: reset / delete selected */}
              <div className="absolute right-3 top-12 z-15 flex flex-col gap-1.5">
                <button
                  onClick={handleClearAll}
                  className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-[#1A1A1A] dark:border-slate-700 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                  title="Clear all overlays"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                </button>
                {hasSelection && (
                  <button
                    onClick={handleRemoveSelected}
                    className="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-900/20 border border-[#1A1A1A] dark:border-red-900/40 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                    title="Delete selected item"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-650 dark:text-red-400" />
                  </button>
                )}
              </div>

              {/* Floating AI Background Remover - Desktop */}
              {hasSelection && isSelectedImage && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 animate-bg-detect">
                  <div className="flex items-center gap-2.5 px-4 py-2.5 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 rounded-2xl border-2 border-white/30 backdrop-blur-sm">
                    <Sparkles className="w-4 h-4 text-white animate-gentle-pulse flex-shrink-0" />
                    <span className="text-[11px] font-bold text-white/90 whitespace-nowrap">Background detected</span>
                    <button
                      onClick={handleRemoveCanvasImageBackground}
                      disabled={isRemovingBackground}
                      className="px-3.5 py-1.5 bg-white text-purple-700 rounded-xl font-extrabold text-[11px] shadow-lg hover:bg-purple-50 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {isRemovingBackground ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>{removalProgress !== null ? `${removalProgress}%` : 'Removing...'}</span>
                        </>
                      ) : (
                        <span>Remove it ✨</span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Front/Back Toggle */}
            <div className="flex justify-center mb-1">
              <div className="flex bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-full p-0.5 shadow-sm">
                <button
                  onClick={() => setActiveView('front')}
                  className={`px-5 py-1 text-xs font-bold rounded-full transition-all cursor-pointer ${
                    activeView === 'front'
                      ? 'bg-[#1A1A1A] text-white dark:bg-white dark:text-slate-900 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Front
                </button>
                <button
                  onClick={() => setActiveView('back')}
                  className={`px-5 py-1 text-xs font-bold rounded-full transition-all cursor-pointer ${
                    activeView === 'back'
                      ? 'bg-[#1A1A1A] text-white dark:bg-white dark:text-slate-900 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Back
                </button>
              </div>
            </div>
          </div>

          {/* Column 3: Right - Custom text, Summary, Checkout */}
          <div className="col-span-4 flex flex-col gap-3 h-full min-h-0 overflow-y-auto pl-1 scrollbar-hide">
            {/* Custom text & art Box */}
            <div className="bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-[20px] p-3 shadow-[3px_3px_0px_rgba(26,26,26,0.06)] flex flex-col gap-2">
              <span className="text-[#1A1A1A] dark:text-white font-black text-xs uppercase tracking-wider">Custom text & art</span>
              
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Your text here"
                  className="flex-1 px-2.5 py-1.5 border-2 border-[#1A1A1A] dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-medium text-xs focus:outline-none shadow-sm text-slate-800 dark:text-slate-200"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddText();
                    }
                  }}
                />
                <button
                  onClick={handleAddText}
                  className="px-3 py-1.5 bg-[#D9544C] text-white rounded-xl font-bold text-xs shadow-sm hover:shadow active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-0.5" /> Add
                </button>
              </div>

              {/* Font Selector bubbly, block, hand */}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-bold text-slate-500">font</span>
                <div className="flex bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-lg p-0.5 w-full justify-between">
                  <button
                    onClick={() => handleFontChange('Lobster')}
                    className={`flex-1 py-0.5 text-[10px] font-bold rounded transition-all text-center cursor-pointer ${
                      selectedFont === 'Lobster'
                        ? 'bg-[#D9544C] text-white shadow-sm'
                        : 'text-slate-655 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Bubbly
                  </button>
                  <button
                    onClick={() => handleFontChange('Montserrat')}
                    className={`flex-1 py-0.5 text-[10px] font-bold rounded transition-all text-center cursor-pointer ${
                      selectedFont === 'Montserrat' || selectedFont === 'Outfit'
                        ? 'bg-[#D9544C] text-white shadow-sm'
                        : 'text-slate-655 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Block
                  </button>
                  <button
                    onClick={() => handleFontChange('Caveat')}
                    className={`flex-1 py-0.5 text-[10px] font-bold rounded transition-all text-center cursor-pointer ${
                      selectedFont === 'Caveat'
                        ? 'bg-[#D9544C] text-white shadow-sm'
                        : 'text-slate-655 dark:text-slate-400 hover:text-slate-900'
                    }`}
                    style={{ fontFamily: 'Caveat, cursive' }}
                  >
                    Hand
                  </button>
                </div>
              </div>

              {/* Rotation Tilt slider */}
              <div className="mt-0.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                  <span>tilt</span>
                  <span>{tiltAngle}°</span>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={tiltAngle}
                  onChange={(e) => handleTiltChange(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#D9544C]"
                />
              </div>

              {/* Upload my design button */}
              <label className="border-2 border-dashed border-[#1A1A1A] dark:border-slate-700 hover:border-[#D9544C] bg-white dark:bg-slate-800 rounded-xl py-1.5 px-3 text-center cursor-pointer transition-all flex items-center justify-center gap-1.5 group shadow-sm">
                <Upload className="w-3.5 h-3.5 text-slate-400 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">↑ upload my design</span>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {/* Special notes toggled by splitConfig button */}
              {splitConfig && (
                <div className="mt-1 animate-fade-in">
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Special Order Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => onNotesChange(e.target.value)}
                    placeholder="E.g. print placement details..."
                    className="w-full h-12 p-1 text-[10px] border border-[#1A1A1A] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 focus:outline-none shadow-sm text-slate-800 dark:text-slate-200"
                  />
                </div>
              )}

              {/* AI background remover - moved to floating canvas overlay */}
            </div>

            {/* Order summary Box */}
            <div className="bg-white dark:bg-slate-900 border-2 border-[#1A1A1A] dark:border-slate-800 rounded-[20px] p-3 shadow-[3px_3px_0px_rgba(26,26,26,0.06)] flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto scrollbar-hide">
              <span className="text-[#1A1A1A] dark:text-white font-black text-xs uppercase tracking-wider">Order summary</span>
              
              {totalQty === 0 ? (
                <div className="text-[#1A1A1A]/40 dark:text-white/40 text-xs italic font-semibold py-4 text-center">
                  nothing added yet - pick sizes ↑
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 flex items-center justify-between border-b border-dashed border-slate-250 dark:border-slate-800 pb-1.5">
                    <span>{activeProduct.name}</span>
                    <span className="font-mono text-[#D9544C] font-black">x{totalQty}</span>
                  </div>
                  
                  <div className="max-h-[90px] overflow-y-auto space-y-1 pr-1 scrollbar-hide">
                    {Object.entries(sizeQuantities).map(([sizeName, qty]) => {
                      if (qty <= 0) return null;
                      const sizeObj = sizes.find(s => s.name === sizeName);
                      const surcharge = sizeObj?.surcharge || 0;
                      const itemPrice = activeProduct.base_price + (selectedColor?.price_adjustment || 0) + surcharge;
                      return (
                        <div key={sizeName} className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                          <span>Size {sizeName} ({qty} pcs)</span>
                          <span className="font-bold text-slate-900 dark:text-white">${(itemPrice * qty).toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Total price */}
                  <div className="border-t border-dashed border-[#1A1A1A]/20 dark:border-slate-800/40 pt-1.5 flex items-center justify-between font-black text-xs">
                    <span className="text-slate-650 dark:text-slate-400">Total Price</span>
                    <span className="text-[#D9544C] text-sm font-black">
                      ${(
                        Object.entries(sizeQuantities).reduce((sum, [sizeName, qty]) => {
                          if (qty <= 0) return sum;
                          const sizeObj = sizes.find(s => s.name === sizeName);
                          const surcharge = sizeObj?.surcharge || 0;
                          return sum + (activeProduct.base_price + (selectedColor?.price_adjustment || 0) + surcharge) * qty;
                        }, 0)
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Large Checkout Button */}
            <button
              onClick={onAddToCart}
              disabled={!isAllStepsCompleted}
              className={`w-full py-3 rounded-[20px] border-2 border-[#1A1A1A] font-black text-xs flex items-center justify-center gap-2 transition-all shadow-[3px_3px_0px_rgba(26,26,26,1)] ${
                isAllStepsCompleted
                  ? 'bg-[#D9544C] text-white hover:scale-[1.01] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-[1.5px_1.5px_0px_rgba(26,26,26,1)] cursor-pointer'
                  : 'bg-white text-slate-400 cursor-not-allowed opacity-50'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Checkout · {totalQty} items →</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col h-full max-h-full relative select-none text-slate-900 dark:text-slate-100 px-1.5 justify-center">
      
      {/* Workspace Card Frame */}
      <div className="relative bg-white dark:bg-slate-900 rounded-[22px] border border-slate-200/60 dark:border-slate-800/80 p-1.5 shadow-lg flex flex-col items-center justify-center aspect-[4/5] min-h-[290px] w-full overflow-hidden mb-1.5 transition-colors">
        
        {/* Floating Product Badge */}
        <div className="absolute top-2 left-2 z-15 px-2 py-0.5 bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-800/65 rounded-md text-[9px] font-extrabold tracking-wide uppercase shadow-sm text-slate-800 dark:text-slate-200">
          {activeProduct.name}
        </div>

        {/* Floating Maximize Button */}
        <button
          onClick={() => setIsMaximized(true)}
          className="absolute top-2 right-2 z-15 flex items-center justify-center w-7 h-7 bg-white/95 dark:bg-slate-900/95 border border-slate-200/60 dark:border-slate-800/65 rounded-md shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer text-slate-800 dark:text-slate-200"
          title="Fullscreen Workstation"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Floating Trash Button for Quick Deletion */}
        {hasSelection && (
          <button
            onClick={handleRemoveSelected}
            className="absolute top-2 right-11 z-15 flex items-center justify-center w-7 h-7 bg-red-50/95 dark:bg-red-950/30 border border-red-200/60 dark:border-red-900/40 rounded-md shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer text-red-650 dark:text-red-400 animate-scale-in"
            title="Delete selected item"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        {renderMockupWorkspace(false)}

        {/* Floating AI Background Remover - Mobile */}
        {hasSelection && isSelectedImage && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 animate-bg-detect">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-purple-600 via-fuchsia-500 to-pink-500 rounded-2xl border-2 border-white/30 backdrop-blur-sm shadow-xl">
              <Sparkles className="w-3.5 h-3.5 text-white animate-gentle-pulse flex-shrink-0" />
              <span className="text-[10px] font-bold text-white/90 whitespace-nowrap">BG detected</span>
              <button
                onClick={handleRemoveCanvasImageBackground}
                disabled={isRemovingBackground}
                className="px-3 py-1 bg-white text-purple-700 rounded-xl font-extrabold text-[10px] shadow-lg hover:bg-purple-50 active:scale-95 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {isRemovingBackground ? (
                  <>
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    <span>{removalProgress !== null ? `${removalProgress}%` : '...'}</span>
                  </>
                ) : (
                  <span>Remove ✨</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Front/Back View Toggle Pills outside the card - centered below */}
      <div className="flex justify-center mb-2">
        <div className="flex bg-slate-200/60 dark:bg-slate-800/60 rounded-full p-0.5 border border-slate-300/40 dark:border-slate-700/40 shadow-inner">
          <button
            onClick={() => setActiveView('front')}
            className={`flex items-center gap-1 px-5 py-1 text-[11px] font-bold rounded-full transition-all cursor-pointer ${
              activeView === 'front'
                ? 'bg-purple-600 text-white dark:bg-purple-500 dark:text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TabIcon tab="shirt" className="w-3.5 h-3.5" />
            <span style={{ fontFamily: ROUNDED_FONT }}>Front</span>
          </button>
          <button
            onClick={() => setActiveView('back')}
            className={`flex items-center gap-1 px-5 py-1 text-[11px] font-bold rounded-full transition-all cursor-pointer ${
              activeView === 'back'
                ? 'bg-purple-600 text-white dark:bg-purple-500 dark:text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TabIcon tab="shirt" className="w-3.5 h-3.5" />
            <span style={{ fontFamily: ROUNDED_FONT }}>Back</span>
          </button>
        </div>
      </div>

      {/* Controls Container */}
      <div className="relative z-10 w-full flex flex-col mt-auto">
        
        {/* Active Tab Panel Container */}
        <div className="min-h-[110px] max-h-[185px] overflow-y-auto mb-2 relative transition-all scrollbar-hide">
        
          {/* SHIRT PANEL */}
          {deckTab === 'shirt' && (
            <div className="animate-scale-in">
              <div className="grid grid-cols-3 gap-2">
                {productTypes.map((pt) => {
                  const prod = products.find(p => p.name.toLowerCase().includes(pt.key.toLowerCase()));
                  const isActive = activeProduct.id === prod?.id;
                  const prodQty = prod ? calculateTotalQuantity(productSizeQuantities[prod.id] || {}) : 0;
                  const hasQuantity = prodQty > 0;
                  const Icon = pt.icon;
                  return (
                    <button
                      key={pt.key}
                      onClick={() => prod && handleSelectProduct(prod)}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-[16px] border-2 transition-all cursor-pointer relative ${
                        isActive
                          ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-md dark:bg-amber-950/30 dark:border-amber-400 dark:text-amber-300'
                          : hasQuantity
                            ? 'bg-emerald-50/50 border-emerald-300 text-emerald-600 dark:bg-emerald-950/15 dark:border-emerald-600 dark:text-emerald-400'
                            : 'bg-white border-slate-200/80 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800/80 dark:text-slate-500 hover:border-amber-300 hover:text-amber-500 dark:hover:border-amber-700 dark:hover:text-amber-400'
                      }`}
                    >
                      {hasQuantity && (
                        <span className="absolute top-1.5 left-1.5 w-5 h-5 bg-emerald-500 dark:bg-emerald-600 text-white rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md">
                          <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                        </span>
                      )}
                      {/* Accent circle background behind icon */}
                      <div className="relative flex items-center justify-center mb-1">
                        <div className={`absolute w-14 h-14 rounded-full ${
                          isActive 
                            ? 'bg-amber-100 dark:bg-amber-900/30' 
                            : hasQuantity 
                              ? 'bg-emerald-100 dark:bg-emerald-900/30' 
                              : 'bg-slate-100 dark:bg-slate-800/50'
                        }`} />
                        <Icon className="w-12 h-12 relative z-10" filled={false} />
                      </div>
                      <span className="text-[11px] font-bold text-center leading-none truncate w-full" style={{ fontFamily: ROUNDED_FONT }}>{pt.label}</span>
                      {hasQuantity && (
                        <span className={`text-[9px] font-bold mt-0.5 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {prodQty} {prodQty === 1 ? 'pc' : 'pcs'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* COLOR PANEL */}
          {deckTab === 'color' && (
            <div className="animate-scale-in flex flex-col items-center">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 w-full text-center">
                Garment Color: <span className="text-slate-800 dark:text-white font-black">{selectedColor?.name || ''}</span>
              </label>
              
              <div className="flex flex-wrap gap-3.5 justify-center py-2 max-w-sm">
                {colors.map((color) => {
                  const isSelected = selectedColor?.id === color.id;
                  return (
                    <button
                      key={color.id}
                      onClick={() => {
                        trackSelectColor(color.name);
                        onSelectColor(color);
                      }}
                      className={`w-9 h-9 rounded-full border transition-all active:scale-95 relative cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-white dark:ring-white border-transparent scale-105 shadow-sm'
                          : 'border-slate-300 dark:border-slate-800 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex_code }}
                      title={color.name}
                    >
                      {isSelected && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-2 h-2 rounded-full bg-white border border-slate-300" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TEXT & DESIGN OVERLAYS PANEL */}
          {deckTab === 'design' && (
            <div className="animate-scale-in">
              {/* Design Sub-tabs */}
              <div className="grid grid-cols-2 gap-1 bg-pink-100/60 dark:bg-pink-950/20 p-1 border border-pink-200/80 dark:border-pink-800/40 rounded-2xl mb-2 shadow-inner">
                {(['upload', 'text'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setDesignSubTab(sub)}
                    className={`py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                      designSubTab === sub
                        ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-md scale-[1.02]'
                        : 'text-pink-400 dark:text-pink-300/70 hover:text-purple-500 dark:hover:text-purple-300 hover:bg-white/40 dark:hover:bg-white/5'
                    }`}
                  >
                    {sub === 'text' ? '✏️ Text' : '📁 Upload'}
                  </button>
                ))}
              </div>

              {/* Sub-tab: Text Overlay */}
              {designSubTab === 'text' && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => handleTextChange(e.target.value)}
                      placeholder="My Custom Design"
                      className="flex-1 px-3 py-1.5 border border-pink-200 dark:border-pink-800/40 rounded-xl bg-white dark:bg-slate-900/60 text-slate-800 dark:text-white font-medium focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-300/30 shadow-sm text-xs placeholder:text-pink-300 dark:placeholder:text-pink-400/40"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddText();
                        }
                      }}
                    />
                    <button
                      onClick={handleAddText}
                      className="px-4 py-1.5 bg-gradient-to-r from-pink-400 to-purple-400 hover:from-pink-500 hover:to-purple-500 text-white rounded-xl font-bold text-xs shadow-sm active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 mr-0.5" /> Add
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-pink-400 dark:text-pink-400/60 uppercase tracking-wide">Font</span>
                    <div className="flex-1 flex bg-pink-50/60 dark:bg-pink-950/15 rounded-xl p-0.5 border border-pink-200/70 dark:border-pink-800/30">
                      <button
                        onClick={() => handleFontChange('Outfit')}
                        className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all text-center cursor-pointer ${
                          selectedFont === 'Outfit'
                            ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-sm'
                            : 'text-pink-400/70 dark:text-pink-300/50 hover:text-purple-500 hover:bg-white/50 dark:hover:bg-white/5'
                        }`}
                        style={{ fontFamily: 'Outfit, sans-serif' }}
                      >
                        Clean
                      </button>
                      <button
                        onClick={() => handleFontChange('Montserrat')}
                        className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all text-center cursor-pointer ${
                          selectedFont === 'Montserrat'
                            ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-sm'
                            : 'text-pink-400/70 dark:text-pink-300/50 hover:text-purple-500 hover:bg-white/50 dark:hover:bg-white/5'
                        }`}
                        style={{ fontFamily: 'Montserrat, sans-serif' }}
                      >
                        Block
                      </button>
                      <button
                        onClick={() => handleFontChange('Caveat')}
                        className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition-all text-center cursor-pointer ${
                          selectedFont === 'Caveat'
                            ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-sm'
                            : 'text-pink-400/70 dark:text-pink-300/50 hover:text-purple-500 hover:bg-white/50 dark:hover:bg-white/5'
                        }`}
                        style={{ fontFamily: 'Caveat, cursive' }}
                      >
                        Hand
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-pink-400 dark:text-pink-400/60 uppercase tracking-wide">Tilt</span>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      value={tiltAngle}
                      onChange={(e) => handleTiltChange(parseInt(e.target.value))}
                      className="flex-1 h-1 bg-pink-200/60 dark:bg-pink-900/30 rounded-lg appearance-none cursor-pointer accent-purple-400"
                    />
                  </div>
                </div>
              )}

              {/* Sub-tab: Image Upload */}
              {designSubTab === 'upload' && (
                <div className="space-y-2">
                  <label className="border-2 border-dashed border-pink-300/70 dark:border-pink-600/40 hover:border-purple-400 dark:hover:border-purple-400 bg-gradient-to-br from-pink-50/80 via-purple-50/60 to-pink-50/80 dark:from-pink-950/20 dark:via-purple-950/15 dark:to-pink-950/20 hover:from-pink-100/90 hover:via-purple-100/70 hover:to-pink-100/90 dark:hover:from-pink-950/30 dark:hover:via-purple-950/25 dark:hover:to-pink-950/30 rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center group shadow-sm hover:shadow-md">
                    <Upload className="w-5 h-5 text-pink-400 dark:text-pink-400/70 group-hover:scale-110 group-hover:text-purple-500 transition-all mb-1" />
                    <span className="text-xs font-bold text-pink-600 dark:text-pink-300">Select Image File ✨</span>
                    <span className="text-[9px] text-pink-400/70 dark:text-pink-400/50 mt-0.5">Supports PNG, JPG, JPEG</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/jpg"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          )}





        </div>



      </div> {/* Close Controls Container */}

      {/* Bottom Navigation Bar */}
      <div className="bg-white dark:bg-slate-900/95 border border-slate-200/50 dark:border-slate-800/55 rounded-[18px] p-1 flex justify-between items-center w-full shadow-lg relative z-20 mt-1 transition-colors backdrop-blur-sm">
        
        {/* Personalize Tab */}
        <button
          onClick={() => handleTabChange('design')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 transition-all cursor-pointer rounded-xl relative group ${
            deckTab === 'design'
              ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
              : isPersonalizeDone
                ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                : 'opacity-40 hover:opacity-70 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
          }`}
        >
          <div className="w-[26px] h-[26px] mb-0.5 flex items-center justify-center relative">
            <Sparkles className={`w-[22px] h-[22px] transition-colors ${
              deckTab === 'design' 
                ? 'text-amber-600 dark:text-amber-400' 
                : isPersonalizeDone
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500'
            }`} strokeWidth={2.25} />
            {isPersonalizeDone && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px] font-extrabold bg-emerald-500 border border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500">
                <Check className="w-2 h-2" strokeWidth={4} />
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-wide" style={{ fontFamily: ROUNDED_FONT }}>Personalize</span>
        </button>
        
        {/* Color Tab */}
        <button
          onClick={() => handleTabChange('color')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 transition-all cursor-pointer rounded-xl relative group ${
            deckTab === 'color'
              ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
              : isColorDone
                ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                : 'opacity-40 hover:opacity-70 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
          }`}
        >
          <div className="w-[26px] h-[26px] mb-0.5 flex items-center justify-center relative">
            <TabIcon tab="color" className={`w-[22px] h-[22px] ${
              deckTab === 'color'
                ? ''
                : isColorDone
                  ? 'opacity-90'
                  : 'opacity-40'
            }`} />
            {isColorDone && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px] font-extrabold bg-emerald-500 border border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500">
                <Check className="w-2 h-2" strokeWidth={4} />
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-wide" style={{ fontFamily: ROUNDED_FONT }}>Color</span>
        </button>

        {/* Garment Tab */}
        <button
          onClick={() => handleTabChange('shirt')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 transition-all cursor-pointer rounded-xl relative group ${
            deckTab === 'shirt'
              ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
              : isGarmentDone
                ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                : 'opacity-40 hover:opacity-70 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
          }`}
        >
          <div className="w-[26px] h-[26px] mb-0.5 flex items-center justify-center relative">
            <TabIcon tab="shirt" className={`w-[22px] h-[22px] ${
              deckTab === 'shirt'
                ? ''
                : isGarmentDone
                  ? 'opacity-90'
                  : 'opacity-40'
            }`} />
            {isGarmentDone && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px] font-extrabold bg-emerald-500 border border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500">
                <Check className="w-2 h-2" strokeWidth={4} />
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-wide" style={{ fontFamily: ROUNDED_FONT }}>Garment</span>
        </button>

        {/* Add Tab — adds to cart & opens drawer */}
        <button
          onClick={handleAddClick}
          className={`nav-action-add-btn ${
            isAllStepsCompleted
              ? 'custom-shirt'
              : 'disabled-btn'
          }`}
        >
          <div className="w-[26px] h-[26px] mb-0.5 flex items-center justify-center relative">
            <ShoppingCart className={`w-[22px] h-[22px] ${
              isAllStepsCompleted
                ? 'text-white'
                : 'text-slate-400 dark:text-slate-500'
            }`} />
          </div>
          <span className="text-[10px] font-extrabold tracking-wide uppercase" style={{ fontFamily: ROUNDED_FONT }}>Add</span>
        </button>

      </div>

      {/* Size Quantity Drawer */}
      {(sizeDrawerOpen || sizeDrawerClosing) && activeProduct.has_sizes && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              sizeDrawerClosing ? 'bg-transparent' : 'bg-black/25 backdrop-blur-[2px]'
            }`}
            onClick={closeSizeDrawer}
          />

          {/* Drawer Panel */}
          <div
            className={`relative w-full max-w-md mx-2 bg-white dark:bg-slate-900 rounded-t-[28px] border border-b-0 border-slate-200/60 dark:border-slate-800/80 shadow-2xl overflow-hidden ${
              sizeDrawerClosing ? 'animate-slide-out-bottom' : 'animate-slide-in-bottom'
            }`}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-3">
              <div>
                <h3
                  className="text-sm font-black text-slate-900 dark:text-white"
                  style={{ fontFamily: ROUNDED_FONT }}
                >
                  {activeProduct.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Select sizes & quantities
                </p>
              </div>
              <button
                onClick={closeSizeDrawer}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span className="text-sm font-bold leading-none">&times;</span>
              </button>
            </div>

            {/* Size Rows */}
            <div className="px-5 pb-2">
              {sizes.map((size, index) => {
                const qty = sizeQuantities[size.name] || 0;
                const isActive = qty > 0;
                return (
                  <div
                    key={size.id}
                    className={`flex items-center justify-between py-3 ${
                      index < sizes.length - 1
                        ? 'border-b border-slate-100 dark:border-slate-800/60'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black transition-colors ${
                          isActive
                            ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                            : 'bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {size.name}
                      </span>
                      {size.surcharge > 0 && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          +${size.surcharge.toFixed(0)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleDecrementSize(size.name)}
                        disabled={disabled || qty <= 0}
                        className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 transition-all cursor-pointer"
                      >
                        <Minus className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                      </button>
                      <span
                        className={`text-base font-black w-7 text-center font-mono ${
                          isActive
                            ? 'text-purple-600 dark:text-purple-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      >
                        {qty}
                      </span>
                      <button
                        onClick={() => handleIncrementSize(size.name)}
                        disabled={
                          disabled || qty >= 100 || remainingCapacity <= 0
                        }
                        className="w-9 h-9 rounded-xl bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center disabled:opacity-30 active:scale-90 transition-all cursor-pointer shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-5 pb-5 pt-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Total:{' '}
                  <span className="text-slate-900 dark:text-white font-black">
                    {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                  </span>
                </span>
              </div>
              <button
                onClick={closeSizeDrawer}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-lg active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span style={{ fontFamily: ROUNDED_FONT }}>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
