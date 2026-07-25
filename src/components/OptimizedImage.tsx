import { useState, useEffect, useRef, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  onLoad?: () => void;
}

const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000]; // Exponential backoff: 1s, 2s, 4s
const LOAD_TIMEOUT = 10000; // 10 seconds

export function OptimizedImage({
  src,
  alt,
  className = '',
  priority = false,
  onLoad,
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Clear timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    };
  }, []);

  // Check if image is already loaded from cache
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setIsLoaded(true);
      setHasError(false);
    }
  }, [src]);

  // Reset states when src changes
  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    setRetryCount(0);
    setIsRetrying(false);

    // Clear any pending timeouts
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
  }, [src]);

  // Set timeout for image loading
  useEffect(() => {
    if (!isLoaded && !hasError && src) {
      timeoutRef.current = setTimeout(() => {
        if (!isLoaded && imgRef.current) {
          console.warn(`Image load timeout: ${src}`);
          handleError();
        }
      }, LOAD_TIMEOUT);
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [src, isLoaded, hasError]);

  const handleLoad = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsLoaded(true);
    setHasError(false);
    setIsRetrying(false);
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    // If we haven't exceeded max retries, try again
    if (retryCount < MAX_RETRIES) {
      const delay = RETRY_DELAYS[retryCount] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
      console.log(`Retrying image load (attempt ${retryCount + 1}/${MAX_RETRIES}): ${src}`);

      setIsRetrying(true);

      retryTimeoutRef.current = setTimeout(() => {
        setRetryCount(prev => prev + 1);
        setIsRetrying(false);

        // Force reload by updating the src with a cache-busting parameter
        if (imgRef.current) {
          const cacheBuster = `retry=${Date.now()}`;
          const separator = src.includes('?') ? '&' : '?';
          imgRef.current.src = `${src}${separator}${cacheBuster}`;
        }
      }, delay);
    } else {
      // All retries exhausted
      console.error(`Failed to load image after ${MAX_RETRIES} retries: ${src}`);
      setHasError(true);
      setIsRetrying(false);
    }
  }, [src, retryCount]);

  const handleManualRetry = useCallback(() => {
    setRetryCount(0);
    setHasError(false);
    setIsRetrying(false);
    setIsLoaded(false);

    // Force reload
    if (imgRef.current) {
      const cacheBuster = `manual=${Date.now()}`;
      const separator = src.includes('?') ? '&' : '?';
      imgRef.current.src = `${src}${separator}${cacheBuster}`;
    }
  }, [src]);

  return (
    <div className="relative w-full h-full">
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800 animate-pulse flex items-center justify-center">
          {isRetrying && retryCount > 0 && (
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Retrying {retryCount}/{MAX_RETRIES}</span>
            </div>
          )}
        </div>
      )}
      {hasError && (
        <div className="absolute inset-0 bg-slate-100 dark:bg-slate-700 flex flex-col items-center justify-center gap-2 p-2">
          <span className="text-slate-400 dark:text-slate-500 text-xs text-center">Failed to load</span>
          <button
            onClick={handleManualRetry}
            className="flex items-center gap-1 px-2 py-1 text-xs bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-600 dark:text-slate-300 rounded transition-colors"
            aria-label="Retry loading image"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'} ${className}`}
      />
    </div>
  );
}

export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
}

export function preloadImages(urls: string[]): void {
  urls.forEach(url => {
    if (url) {
      const img = new Image();
      img.src = url;
    }
  });
}
