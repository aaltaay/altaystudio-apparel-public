import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimation } from '../../context/AnimationContext';

interface FlyingDotProps {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
  onComplete: () => void;
}

function FlyingDot({ id, startX, startY, endX, endY, color, onComplete }: FlyingDotProps) {
  const [phase, setPhase] = useState<'glow' | 'fly' | 'done'>('glow');

  useEffect(() => {
    const glowTimer = setTimeout(() => setPhase('fly'), 150);
    const flyTimer = setTimeout(() => setPhase('done'), 750);
    const cleanupTimer = setTimeout(onComplete, 800);

    return () => {
      clearTimeout(glowTimer);
      clearTimeout(flyTimer);
      clearTimeout(cleanupTimer);
    };
  }, [onComplete]);

  const deltaX = endX - startX;
  const deltaY = endY - startY;

  const curveX = deltaX * 0.3;
  const curveY = Math.min(deltaY * -0.5, -80);

  return (
    <>
      <div
        className={`fixed pointer-events-none z-[9999] transition-all ${
          phase === 'glow' ? 'opacity-100 scale-100' : 'opacity-0 scale-150'
        }`}
        style={{
          left: startX,
          top: startY,
          transform: 'translate(-50%, -50%)',
          transitionDuration: '200ms',
        }}
      >
        <div
          className="w-16 h-16 rounded-full animate-pulse"
          style={{
            background: `radial-gradient(circle, ${color}40 0%, ${color}20 40%, transparent 70%)`,
            boxShadow: `0 0 30px 10px ${color}30`,
          }}
        />
      </div>

      <div
        className={`fixed pointer-events-none z-[9999] ${
          phase === 'fly' || phase === 'done' ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          left: startX,
          top: startY,
          transform: phase === 'fly' || phase === 'done'
            ? `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(0.3)`
            : 'translate(-50%, -50%) scale(1)',
          transition: phase === 'fly' || phase === 'done'
            ? 'transform 600ms cubic-bezier(0.32, 0, 0.67, 0), opacity 100ms'
            : 'opacity 100ms',
        }}
      >
        <div
          className="w-4 h-4 rounded-full"
          style={{
            backgroundColor: color,
            boxShadow: `0 0 12px 4px ${color}60`,
          }}
        />
      </div>

      {(phase === 'fly' || phase === 'done') && (
        <>
          {[0, 1, 2].map((i) => (
            <div
              key={`${id}-trail-${i}`}
              className="fixed pointer-events-none z-[9998]"
              style={{
                left: startX,
                top: startY,
                transform: `translate(calc(-50% + ${deltaX * (0.3 + i * 0.2)}px), calc(-50% + ${deltaY * (0.3 + i * 0.2)}px + ${curveY * (1 - (0.3 + i * 0.2))}px)) scale(${0.2 - i * 0.05})`,
                opacity: 0.5 - i * 0.15,
                transition: `transform ${500 + i * 50}ms cubic-bezier(0.32, 0, 0.67, 0), opacity ${400 + i * 50}ms`,
              }}
            >
              <div
                className="w-4 h-4 rounded-full"
                style={{
                  backgroundColor: color,
                }}
              />
            </div>
          ))}
        </>
      )}
    </>
  );
}

export function FlyToCartAnimation() {
  const { cartIconRef, flyingItems, removeFlyingItem, triggerCartBump } = useAnimation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const cartRect = cartIconRef.current?.getBoundingClientRect();
  const endX = cartRect ? cartRect.left + cartRect.width / 2 : window.innerWidth - 40;
  const endY = cartRect ? cartRect.top + cartRect.height / 2 : window.innerHeight - 100;

  return createPortal(
    <>
      {flyingItems.map((item) => (
        <FlyingDot
          key={item.id}
          id={item.id}
          startX={item.startX}
          startY={item.startY}
          endX={endX}
          endY={endY}
          color={item.color}
          onComplete={() => {
            removeFlyingItem(item.id);
            triggerCartBump();
          }}
        />
      ))}
    </>,
    document.body
  );
}
