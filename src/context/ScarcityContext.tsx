import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface ScarcityContextType {
  shirtsRemaining: number;
  decrementStock: () => void;
  isLoading: boolean;
}

const ScarcityContext = createContext<ScarcityContextType | undefined>(undefined);

const INITIAL_STOCK = 250;
const SESSION_KEY = 'altay_studio_scarcity_session';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function getOrCreateSessionId() {
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = generateUUID();
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function ScarcityProvider({ children }: { children: React.ReactNode }) {
  const [shirtsRemaining, setShirtsRemaining] = useState<number>(INITIAL_STOCK);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const sessionId = getOrCreateSessionId();

  const fetchScarcity = useCallback(async (action: 'status' | 'decrement' = 'status') => {
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scarcity-status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ sessionId, action }),
      });
      
      const data = await response.json();
      if (data.success && typeof data.shirtsRemaining === 'number') {
        setShirtsRemaining(data.shirtsRemaining);
      }
    } catch (error) {
      console.error('Failed to sync scarcity status:', error);
      // Fallback to local decrement if offline or error
      if (action === 'decrement') {
        setShirtsRemaining(prev => Math.max(0, prev - 1));
      }
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchScarcity('status');
  }, [fetchScarcity]);

  const decrementStock = useCallback(() => {
    // Optimistic UI update
    setShirtsRemaining((prev) => Math.max(0, prev - 1));
    // Backend update
    fetchScarcity('decrement');
  }, [fetchScarcity]);

  return (
    <ScarcityContext.Provider value={{ shirtsRemaining, decrementStock, isLoading }}>
      {children}
    </ScarcityContext.Provider>
  );
}

export function useScarcity() {
  const context = useContext(ScarcityContext);
  if (context === undefined) {
    throw new Error('useScarcity must be used within a ScarcityProvider');
  }
  return context;
}
