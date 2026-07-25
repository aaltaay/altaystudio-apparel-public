import { dispatchAction } from './action-dispatcher';

const AI_TOKEN_KEY = '__ai_token';
const AI_TOKEN_SECRET = 'altay-studio-ai-2024';

export interface ConfiguratorState {
  currentStep: number;
  canAddToCart: boolean;
  totalQuantity: number;
  selectedColor: string | null;
  selectedPrintType: string | null;
  artworkCount: number;
  requiredArtwork: number;
  productsWithQuantities: Array<{
    productId: string;
    productName: string;
    quantity: number;
  }>;
}

export interface ConfiguratorAPI {
  getState: () => ConfiguratorState | null;
  setQuantity: (productId: string, sizeName: string, quantity: number) => boolean;
  selectColor: (colorName: string) => boolean;
  selectPrintType: (printTypeName: string) => boolean;
  addToCart: () => boolean;
  reset: () => void;
}

declare global {
  interface Window {
    __configurator?: ConfiguratorAPI;
    __configuratorHandlers?: {
      setQuantity?: (productId: string, sizeName: string, quantity: number) => boolean;
      selectColor?: (colorName: string) => boolean;
      selectPrintType?: (printTypeName: string) => boolean;
      addToCart?: () => boolean;
      reset?: () => void;
      getState?: () => ConfiguratorState | null;
    };
  }
}

function isAIGateOpen(): boolean {
  if (typeof window === 'undefined') return false;

  const urlParams = new URLSearchParams(window.location.search);
  const hasAIParam = urlParams.get('ai') === '1';

  const storedToken = localStorage.getItem(AI_TOKEN_KEY);
  const hasValidToken = storedToken === AI_TOKEN_SECRET;

  return hasAIParam && hasValidToken;
}

export function initializeConfiguratorAPI(): void {
  if (!isAIGateOpen()) {
    if (window.__configurator) {
      delete window.__configurator;
    }
    return;
  }

  window.__configurator = {
    getState: () => {
      return window.__configuratorHandlers?.getState?.() ?? null;
    },

    setQuantity: (productId: string, sizeName: string, quantity: number) => {
      const handler = window.__configuratorHandlers?.setQuantity;
      if (handler) {
        const success = handler(productId, sizeName, quantity);
        dispatchAction('set_quantity', success ? 'success' : 'error', `${productId}:${sizeName}:${quantity}`);
        return success;
      }
      dispatchAction('set_quantity', 'error', 'Handler not available');
      return false;
    },

    selectColor: (colorName: string) => {
      const handler = window.__configuratorHandlers?.selectColor;
      if (handler) {
        const success = handler(colorName);
        dispatchAction('select_color', success ? 'success' : 'error', colorName);
        return success;
      }
      dispatchAction('select_color', 'error', 'Handler not available');
      return false;
    },

    selectPrintType: (printTypeName: string) => {
      const handler = window.__configuratorHandlers?.selectPrintType;
      if (handler) {
        const success = handler(printTypeName);
        dispatchAction('select_print_type', success ? 'success' : 'error', printTypeName);
        return success;
      }
      dispatchAction('select_print_type', 'error', 'Handler not available');
      return false;
    },

    addToCart: () => {
      const handler = window.__configuratorHandlers?.addToCart;
      if (handler) {
        const success = handler();
        dispatchAction('add_to_cart', success ? 'success' : 'error');
        return success;
      }
      dispatchAction('add_to_cart', 'error', 'Handler not available');
      return false;
    },

    reset: () => {
      const handler = window.__configuratorHandlers?.reset;
      if (handler) {
        handler();
        dispatchAction('reset', 'success');
      } else {
        dispatchAction('reset', 'error', 'Handler not available');
      }
    },
  };
}

export function registerConfiguratorHandlers(handlers: NonNullable<typeof window.__configuratorHandlers>): void {
  window.__configuratorHandlers = handlers;
}

export function unregisterConfiguratorHandlers(): void {
  delete window.__configuratorHandlers;
}
