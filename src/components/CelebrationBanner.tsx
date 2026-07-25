import { CheckCircle2, X } from 'lucide-react';

interface CelebrationBannerProps {
  onDismiss: () => void;
}

export function CelebrationBanner({ onDismiss }: CelebrationBannerProps) {
  return (
    <div className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 dark:from-green-600 dark:via-emerald-600 dark:to-teal-600 text-white p-6 rounded-lg shadow-2xl mb-6 animate-fade-in-down relative overflow-hidden">
      <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
      <div className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="bg-white/20 backdrop-blur-md rounded-full p-3 animate-bounce-slow">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="flex-1">
            <h3 className="text-2xl font-bold mb-1">Order Confirmed!</h3>
            <p className="text-white/90 text-sm">
              We've sent a confirmation email with your order details. We'll notify you when your design mockups are ready for approval.
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full p-2 transition-all duration-200 hover:scale-110 flex-shrink-0"
          aria-label="Dismiss celebration banner"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <style>{`
        @keyframes fade-in-down {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes bounce-slow {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        .animate-fade-in-down {
          animation: fade-in-down 0.5s ease-out;
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
