import { useState, useEffect } from 'react';
import { Mail, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';

interface CustomerEmailFormProps {
  onValidChange?: (isValid: boolean) => void;
  highlight?: boolean;
}

export function CustomerEmailForm({ onValidChange, highlight = false }: CustomerEmailFormProps) {
  const { customerEmail, setCustomerEmail } = useCart();

  const [email, setEmail] = useState(customerEmail || '');
  const [error, setError] = useState<string | undefined>();
  const [touched, setTouched] = useState(false);

  const validateEmail = (value: string): string | undefined => {
    if (!value.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value.trim())) return 'Please enter a valid email address';
    return undefined;
  };

  useEffect(() => {
    const validationError = validateEmail(email);
    const isValid = !validationError;
    onValidChange?.(isValid);
    if (isValid) {
      setCustomerEmail(email.trim());
    }
  }, [email, onValidChange, setCustomerEmail]);

  const handleChange = (value: string) => {
    setEmail(value);
    if (touched) {
      setError(validateEmail(value));
    }
  };

  const handleBlur = () => {
    setTouched(true);
    setError(validateEmail(email));
  };

  return (
    <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-700">
      <div className="flex items-center gap-2 mb-1.5">
        <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Contact Email
        </h3>
        <span className="text-xs text-red-500">*</span>
      </div>

      <div>
        <input
          type="email"
          value={email}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          placeholder="your@email.com"
          aria-label="Email address"
          aria-required="true"
          className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 ${
            highlight
              ? 'animate-amber-highlight'
              : error && touched
                ? 'border-red-500 dark:border-red-500'
                : 'border-slate-300 dark:border-slate-600'
          }`}
        />
        {error && touched && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
