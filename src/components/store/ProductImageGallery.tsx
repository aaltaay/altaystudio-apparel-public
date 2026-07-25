import { useState, useRef } from 'react';
import { Package } from 'lucide-react';

interface ProductImageGalleryProps {
  images: string[];
  productTitle: string;
}

export function ProductImageGallery({ images, productTitle }: ProductImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const thumbnailContainerRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 50;

    if (Math.abs(diff) > threshold) {
      if (diff > 0 && selectedIndex < images.length - 1) {
        setSelectedIndex(prev => prev + 1);
      } else if (diff < 0 && selectedIndex > 0) {
        setSelectedIndex(prev => prev - 1);
      }
    }
  };

  const handleThumbnailClick = (index: number) => {
    setSelectedIndex(index);
  };

  if (images.length === 0) {
    return (
      <div className="aspect-square bg-slate-50 dark:bg-slate-800 flex items-center justify-center">
        <Package className="w-24 h-24 text-slate-300 dark:text-slate-600" />
      </div>
    );
  }

  return (
    <div className="h-full">
      <div className="sm:hidden">
        <div
          className="relative aspect-square bg-slate-50 dark:bg-slate-800 overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images[selectedIndex]}
            alt={`${productTitle} - Image ${selectedIndex + 1}`}
            className="w-full h-full object-contain transition-opacity duration-300"
          />
        </div>

        {images.length > 1 && (
          <div
            ref={thumbnailContainerRef}
            className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide"
          >
            {images.map((img, index) => (
              <button
                key={index}
                onClick={() => handleThumbnailClick(index)}
                className={`relative flex-shrink-0 w-16 h-16 overflow-hidden transition-all ${
                  selectedIndex === index
                    ? 'ring-2 ring-slate-900 dark:ring-white'
                    : 'opacity-60'
                }`}
              >
                <img
                  src={img}
                  alt={`${productTitle} thumbnail ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="hidden sm:flex gap-4 h-full">
        {images.length > 1 && (
          <div className="flex flex-col gap-3 w-[70px] flex-shrink-0 overflow-y-auto">
            {images.map((img, index) => (
              <button
                key={index}
                onClick={() => handleThumbnailClick(index)}
                className={`relative w-[70px] h-[70px] overflow-hidden transition-all duration-200 ${
                  selectedIndex === index
                    ? 'ring-2 ring-slate-900 dark:ring-white'
                    : 'opacity-50 hover:opacity-80'
                }`}
              >
                <img
                  src={img}
                  alt={`${productTitle} thumbnail ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 h-full bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
          <img
            src={images[selectedIndex]}
            alt={`${productTitle} - Image ${selectedIndex + 1}`}
            className="w-full h-full object-contain transition-opacity duration-300"
          />
        </div>
      </div>
    </div>
  );
}
