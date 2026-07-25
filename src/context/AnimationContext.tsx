import { createContext, useContext, useRef, ReactNode, RefObject, useState, useCallback } from 'react';

interface FlyingItem {
  id: string;
  startX: number;
  startY: number;
  color: string;
}

interface AnimationContextType {
  cartIconRef: RefObject<HTMLButtonElement>;
  triggerFlyToCart: (startX: number, startY: number, color?: string) => void;
  flyingItems: FlyingItem[];
  removeFlyingItem: (id: string) => void;
  triggerCartBump: () => void;
  isCartBumping: boolean;
}

const AnimationContext = createContext<AnimationContextType | undefined>(undefined);

export function AnimationProvider({ children }: { children: ReactNode }) {
  const cartIconRef = useRef<HTMLButtonElement>(null);
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [isCartBumping, setIsCartBumping] = useState(false);

  const triggerFlyToCart = useCallback((startX: number, startY: number, color: string = '#1e293b') => {
    const id = `fly-${Date.now()}-${Math.random()}`;
    setFlyingItems(prev => [...prev, { id, startX, startY, color }]);
  }, []);

  const removeFlyingItem = useCallback((id: string) => {
    setFlyingItems(prev => prev.filter(item => item.id !== id));
  }, []);

  const triggerCartBump = useCallback(() => {
    setIsCartBumping(true);
    setTimeout(() => setIsCartBumping(false), 400);
  }, []);

  return (
    <AnimationContext.Provider
      value={{
        cartIconRef,
        triggerFlyToCart,
        flyingItems,
        removeFlyingItem,
        triggerCartBump,
        isCartBumping,
      }}
    >
      {children}
    </AnimationContext.Provider>
  );
}

export function useAnimation() {
  const context = useContext(AnimationContext);
  if (!context) {
    throw new Error('useAnimation must be used within AnimationProvider');
  }
  return context;
}
