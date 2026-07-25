import { useState, useEffect } from 'react';
import { MapPin, AlertCircle, Phone } from 'lucide-react';
import { ShippingAddress, useCart } from '../context/CartContext';

interface ShippingAddressFormProps {
  onValidChange?: (isValid: boolean) => void;
}

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
];

export function ShippingAddressForm({ onValidChange }: ShippingAddressFormProps) {
  const { shippingAddress, setShippingAddress, deliveryMethod, couponDiscountType } = useCart();

  const [formData, setFormData] = useState<ShippingAddress>({
    name: shippingAddress?.name || '',
    phone: shippingAddress?.phone || '',
    line1: shippingAddress?.line1 || '',
    line2: shippingAddress?.line2 || '',
    city: shippingAddress?.city || '',
    state: shippingAddress?.state || '',
    postalCode: shippingAddress?.postalCode || '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ShippingAddress, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ShippingAddress, boolean>>>({});

  const hasFreeCoupon = couponDiscountType === 'free';
  const showForm = hasFreeCoupon && deliveryMethod === 'shipping';

  const validateField = (field: keyof ShippingAddress, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Name is required';
        if (value.trim().length < 2) return 'Name must be at least 2 characters';
        break;
      case 'phone': {
        if (!value.trim()) return 'Phone number is required';
        const digitsOnly = value.replace(/\D/g, '');
        if (digitsOnly.length < 10) return 'Phone number must be at least 10 digits';
        break;
      }
      case 'line1':
        if (!value.trim()) return 'Address is required';
        break;
      case 'city':
        if (!value.trim()) return 'City is required';
        break;
      case 'state':
        if (!value.trim()) return 'State is required';
        break;
      case 'postalCode':
        if (!value.trim()) return 'ZIP code is required';
        if (!/^\d{5}(-\d{4})?$/.test(value.trim())) return 'Invalid ZIP code format';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof ShippingAddress, string>> = {};
    let isValid = true;

    const requiredFields: (keyof ShippingAddress)[] = ['name', 'phone', 'line1', 'city', 'state', 'postalCode'];

    requiredFields.forEach((field) => {
      const error = validateField(field, formData[field] || '');
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  useEffect(() => {
    if (showForm) {
      const isValid = validateForm();
      onValidChange?.(isValid);
      if (isValid) {
        setShippingAddress(formData);
      }
    }
  }, [formData, showForm]);

  const handleChange = (field: keyof ShippingAddress, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const error = validateField(field, value);
      setErrors((prev) => ({ ...prev, [field]: error }));
    }
  };

  const handleBlur = (field: keyof ShippingAddress) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const error = validateField(field, formData[field] || '');
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  if (!showForm) return null;

  const inputClasses = "w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-colors";
  const labelClasses = "block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1";

  return (
    <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-700">
      <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
      <div className="flex items-center gap-2 mb-3">
        <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
          Shipping Address
        </h3>
      </div>

      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelClasses}>Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              placeholder="John Doe"
              className={`${inputClasses} ${
                errors.name && touched.name
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
            {errors.name && touched.name && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label className={labelClasses}>
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3" />
                Phone *
              </span>
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              onBlur={() => handleBlur('phone')}
              placeholder="(555) 123-4567"
              className={`${inputClasses} ${
                errors.phone && touched.phone
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
            {errors.phone && touched.phone && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className={labelClasses}>Street Address *</label>
          <input
            type="text"
            value={formData.line1}
            onChange={(e) => handleChange('line1', e.target.value)}
            onBlur={() => handleBlur('line1')}
            placeholder="123 Main Street"
            className={`${inputClasses} ${
              errors.line1 && touched.line1
                ? 'border-red-500 dark:border-red-500'
                : 'border-slate-300 dark:border-slate-600'
            }`}
          />
          {errors.line1 && touched.line1 && (
            <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {errors.line1}
            </p>
          )}
        </div>

        <div>
          <label className={labelClasses}>Apt, Suite (Optional)</label>
          <input
            type="text"
            value={formData.line2}
            onChange={(e) => handleChange('line2', e.target.value)}
            placeholder="Apt 4B"
            className={`${inputClasses} border-slate-300 dark:border-slate-600`}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className={labelClasses}>City *</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => handleChange('city', e.target.value)}
              onBlur={() => handleBlur('city')}
              placeholder="Demo City"
              className={`${inputClasses} ${
                errors.city && touched.city
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
            {errors.city && touched.city && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.city}
              </p>
            )}
          </div>

          <div>
            <label className={labelClasses}>State *</label>
            <select
              value={formData.state}
              onChange={(e) => handleChange('state', e.target.value)}
              onBlur={() => handleBlur('state')}
              className={`${inputClasses} ${
                errors.state && touched.state
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              <option value="">--</option>
              {US_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            {errors.state && touched.state && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.state}
              </p>
            )}
          </div>

          <div>
            <label className={labelClasses}>ZIP *</label>
            <input
              type="text"
              value={formData.postalCode}
              onChange={(e) => handleChange('postalCode', e.target.value.replace(/[^\d-]/g, ''))}
              onBlur={() => handleBlur('postalCode')}
              placeholder="12345"
              maxLength={10}
              className={`${inputClasses} ${
                errors.postalCode && touched.postalCode
                  ? 'border-red-500 dark:border-red-500'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            />
            {errors.postalCode && touched.postalCode && (
              <p className="mt-0.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.postalCode}
              </p>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
