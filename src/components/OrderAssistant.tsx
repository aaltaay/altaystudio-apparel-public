import { RefreshCw, AlertCircle } from 'lucide-react';
import { useOrderAssistant } from '../hooks/useOrderAssistant';
import { ChatMessages } from './chat/ChatMessages';
import { ChatInput } from './chat/ChatInput';
import { QuickReplies } from './chat/QuickReplies';
import { DraftPreview } from './chat/DraftPreview';
import { SimpleFileUpload } from './chat/SimpleFileUpload';

interface OrderAssistantProps {
  className?: string;
}

export function OrderAssistant({ className = '' }: OrderAssistantProps) {
  const {
    messages,
    isLoading,
    isInitializing,
    error,
    quickReplies,
    draftPreview,
    pricingPreview,
    readyForCheckout,
    uploadedFiles,
    sendUserMessage,
    uploadSimpleFile,
    proceedToCheckout,
    resetSession,
  } = useOrderAssistant();

  const handleQuickReply = (reply: string) => {
    sendUserMessage(reply);
  };

  if (isInitializing) {
    return (
      <div className={`flex flex-col h-full bg-white dark:bg-slate-900 ${className}`}>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600 dark:text-slate-400">Starting your order assistant...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full bg-white dark:bg-slate-900 ${className}`}>
      {error && (
        <div className="mx-4 mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300 flex-1">{error}</p>
          <button
            onClick={resetSession}
            className="text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            Restart
          </button>
        </div>
      )}

      <ChatMessages messages={messages} isLoading={isLoading} />

      <SimpleFileUpload
        uploadedFiles={uploadedFiles}
        onUpload={uploadSimpleFile}
        isUploading={isLoading}
      />

      <DraftPreview
        draft={draftPreview}
        pricing={pricingPreview}
        readyForCheckout={readyForCheckout}
        onCheckout={proceedToCheckout}
        isLoading={isLoading}
      />

      <QuickReplies replies={quickReplies} onSelect={handleQuickReply} disabled={isLoading} />

      <ChatInput
        onSend={sendUserMessage}
        isLoading={isLoading}
        placeholder="Type your message..."
      />

      <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Powered by Altay Studio
        </p>
        <button
          onClick={resetSession}
          className="text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 flex items-center gap-1"
        >
          <RefreshCw className="w-3 h-3" />
          Start over
        </button>
      </div>
    </div>
  );
}
