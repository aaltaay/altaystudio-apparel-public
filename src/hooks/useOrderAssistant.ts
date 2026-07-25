import { useState, useEffect, useCallback, useRef } from 'react';
import {
  createDraft,
  getDraft,
  sendMessage,
  uploadArtwork,
  createCheckout,
  DraftPreview,
  PricingPreview,
} from '../lib/order-assistant-client';

const STORAGE_KEY = 'altay_order_assistant_session';

interface StoredSession {
  draftId: string;
  token: string;
  timestamp: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface UploadedArtwork {
  placement: string;
  filename: string;
}

interface UploadedFile {
  filename: string;
  url?: string;
}

export interface UseOrderAssistantReturn {
  messages: Message[];
  isLoading: boolean;
  isInitializing: boolean;
  error: string | null;
  quickReplies: string[];
  draftPreview: DraftPreview | null;
  pricingPreview: PricingPreview | null;
  readyForCheckout: boolean;
  showUploadUI: boolean;
  requiredPlacements: string[];
  uploadedArtwork: UploadedArtwork[];
  printPlacements: string[];
  uploadedFiles: UploadedFile[];
  sendUserMessage: (message: string) => Promise<void>;
  uploadFile: (file: File, placement: string) => Promise<boolean>;
  uploadSimpleFile: (file: File) => Promise<boolean>;
  proceedToCheckout: () => Promise<void>;
  resetSession: () => Promise<void>;
  clearUploadUI: () => void;
  draftId: string | null;
}

function getStoredSession(): StoredSession | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const session: StoredSession = JSON.parse(stored);
    const hoursSinceCreation = (Date.now() - session.timestamp) / (1000 * 60 * 60);
    if (hoursSinceCreation > 24 * 7) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function storeSession(draftId: string, token: string): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ draftId, token, timestamp: Date.now() }));
}

function clearStoredSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function useOrderAssistant(): UseOrderAssistantReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [draftPreview, setDraftPreview] = useState<DraftPreview | null>(null);
  const [pricingPreview, setPricingPreview] = useState<PricingPreview | null>(null);
  const [readyForCheckout, setReadyForCheckout] = useState(false);
  const [showUploadUI, setShowUploadUI] = useState(false);
  const [requiredPlacements, setRequiredPlacements] = useState<string[]>([]);
  const [uploadedArtwork, setUploadedArtwork] = useState<UploadedArtwork[]>([]);
  const [printPlacements, setPrintPlacements] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const initRef = useRef(false);

  const initializeSession = useCallback(async () => {
    if (initRef.current) return;
    initRef.current = true;

    setIsInitializing(true);
    setError(null);

    try {
      const storedSession = getStoredSession();

      if (storedSession) {
        const existingDraft = await getDraft(storedSession.draftId, storedSession.token);

        if (existingDraft.success && existingDraft.draft) {
          setDraftId(storedSession.draftId);
          setToken(storedSession.token);

          const history = existingDraft.draft.conversationHistory || [];
          const restoredMessages: Message[] = history
            .filter((m) => m.role === 'user' || m.role === 'assistant')
            .map((m, idx) => ({
              id: `restored_${idx}`,
              role: m.role as 'user' | 'assistant',
              content: m.content,
              timestamp: new Date(),
            }));

          if (restoredMessages.length > 0) {
            setMessages(restoredMessages);
            setIsInitializing(false);
            return;
          }
        } else {
          clearStoredSession();
        }
      }

      const newDraft = await createDraft();

      if (!newDraft.success) {
        throw new Error(newDraft.error || 'Failed to create session');
      }

      setDraftId(newDraft.draftId);
      setToken(newDraft.token);
      storeSession(newDraft.draftId, newDraft.token);

      const initialResponse = await sendMessage(newDraft.draftId, newDraft.token, '', true);

      if (initialResponse.success) {
        const assistantMessage: Message = {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: initialResponse.assistantMessage,
          timestamp: new Date(),
        };
        setMessages([assistantMessage]);
        setQuickReplies(initialResponse.quickReplies || []);
      }
    } catch (err) {
      console.error('Failed to initialize order assistant:', err);
      setError(err instanceof Error ? err.message : 'Failed to start assistant');
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    initializeSession();
  }, [initializeSession]);

  const sendUserMessage = useCallback(
    async (message: string) => {
      if (!draftId || !token || !message.trim()) return;

      setIsLoading(true);
      setError(null);
      setQuickReplies([]);

      const userMessage: Message = {
        id: `msg_${Date.now()}_user`,
        role: 'user',
        content: message.trim(),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);

      try {
        const response = await sendMessage(draftId, token, message.trim());

        if (!response.success) {
          throw new Error(response.error || 'Failed to send message');
        }

        const assistantMessage: Message = {
          id: `msg_${Date.now()}_assistant`,
          role: 'assistant',
          content: response.assistantMessage,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setQuickReplies(response.quickReplies || []);
        setDraftPreview(response.draftPreview);
        setPricingPreview(response.pricingPreview);
        setReadyForCheckout(response.readyForCheckout);
        if (response.showUploadUI) {
          setShowUploadUI(true);
          setRequiredPlacements(response.requiredPlacements || []);
        }
        if (response.printPlacements) {
          setPrintPlacements(response.printPlacements);
        }
        if (response.uploadedArtwork) {
          setUploadedArtwork(response.uploadedArtwork);
        }
      } catch (err) {
        console.error('Failed to send message:', err);
        setError(err instanceof Error ? err.message : 'Failed to send message');
      } finally {
        setIsLoading(false);
      }
    },
    [draftId, token]
  );

  const uploadFile = useCallback(
    async (file: File, placement: string): Promise<boolean> => {
      if (!draftId || !token) return false;

      setIsLoading(true);
      setError(null);

      try {
        const response = await uploadArtwork(draftId, token, file, placement);

        if (!response.success) {
          throw new Error(response.error || 'Failed to upload file');
        }

        const systemMessage: Message = {
          id: `msg_${Date.now()}_system`,
          role: 'assistant',
          content: `Great! I've received your ${placement} artwork: "${response.filename}". Let me update your order.`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, systemMessage]);

        setRequiredPlacements((prev) => prev.filter((p) => p !== placement));

        await sendUserMessage(`I uploaded my ${placement} artwork: ${file.name}`);
        return true;
      } catch (err) {
        console.error('Failed to upload file:', err);
        setError(err instanceof Error ? err.message : 'Failed to upload file');
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [draftId, token, sendUserMessage]
  );

  const uploadSimpleFile = useCallback(
    async (file: File): Promise<boolean> => {
      if (!draftId || !token) return false;

      setIsLoading(true);
      setError(null);

      try {
        const response = await uploadArtwork(draftId, token, file, 'attachment');

        if (!response.success) {
          throw new Error(response.error || 'Failed to upload file');
        }

        setUploadedFiles((prev) => [...prev, { filename: file.name, url: response.publicUrl }]);

        const systemMessage: Message = {
          id: `msg_${Date.now()}_system`,
          role: 'assistant',
          content: `Got it! I've received your file: "${file.name}"`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, systemMessage]);

        return true;
      } catch (err) {
        console.error('Failed to upload file:', err);
        setError(err instanceof Error ? err.message : 'Failed to upload file');
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [draftId, token]
  );

  const proceedToCheckout = useCallback(async () => {
    if (!draftId || !token) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await createCheckout(draftId, token);

      if (!response.success) {
        throw new Error(response.error || 'Failed to create checkout');
      }

      if (response.url) {
        clearStoredSession();
        window.location.href = response.url;
      }
    } catch (err) {
      console.error('Failed to create checkout:', err);
      setError(err instanceof Error ? err.message : 'Failed to create checkout');
    } finally {
      setIsLoading(false);
    }
  }, [draftId, token]);

  const resetSession = useCallback(async () => {
    clearStoredSession();
    setMessages([]);
    setQuickReplies([]);
    setDraftPreview(null);
    setPricingPreview(null);
    setReadyForCheckout(false);
    setShowUploadUI(false);
    setRequiredPlacements([]);
    setUploadedArtwork([]);
    setPrintPlacements([]);
    setUploadedFiles([]);
    setDraftId(null);
    setToken(null);
    setError(null);
    initRef.current = false;
    await initializeSession();
  }, [initializeSession]);

  const clearUploadUI = useCallback(() => {
    setShowUploadUI(false);
    setRequiredPlacements([]);
  }, []);

  return {
    messages,
    isLoading,
    isInitializing,
    error,
    quickReplies,
    draftPreview,
    pricingPreview,
    readyForCheckout,
    showUploadUI,
    requiredPlacements,
    uploadedArtwork,
    printPlacements,
    uploadedFiles,
    sendUserMessage,
    uploadFile,
    uploadSimpleFile,
    proceedToCheckout,
    resetSession,
    clearUploadUI,
    draftId,
  };
}
