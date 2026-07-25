import { trackEvent, EnterSpecialInstructionsParams } from '../lib/analytics';

interface SpecialInstructionsProps {
  notes: string;
  onNotesChange: (notes: string) => void;
  disabled?: boolean;
  productType?: string;
  printType?: string;
}

export function SpecialInstructions({
  notes,
  onNotesChange,
  disabled,
  productType,
  printType,
}: SpecialInstructionsProps) {
  const handleNotesBlur = () => {
    if (notes.trim() && productType && printType) {
      const params: EnterSpecialInstructionsParams = {
        character_count: notes.length,
        has_notes: true,
        product_type: productType,
        print_type: printType,
      };
      trackEvent('enter_special_instructions', params);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <textarea
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        onBlur={handleNotesBlur}
        disabled={disabled}
        placeholder="e.g., specific color preferences, rush order requests, etc."
        rows={4}
        className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:border-blue-500 transition-colors duration-300 resize-none"
      />
    </div>
  );
}
