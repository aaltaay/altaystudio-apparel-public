import { useState, useEffect } from 'react';
import {
  Megaphone,
  Mail,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  Gift,
  Sparkles,
  X,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Campaign, CampaignSettings } from '../types';
import { fetchCampaigns, updateCampaign } from '../api';

interface CampaignsPanelProps {
  onCampaignUpdate?: () => void;
}

const DEFAULT_SETTINGS: CampaignSettings = {
  discount: {
    percentage: 20,
    expirationDays: 7,
  },
  timing: {
    delaySeconds: 5,
    showOnExitIntent: true,
    dismissCooldownDays: 7,
  },
  content: {
    headline: 'Exclusive Offer',
    subheadline: 'Your first order - Limited time only',
    inputPlaceholder: 'your@email.com',
    buttonText: 'Claim My {discount}% Off',
    successMessage: 'Your {discount}% discount has been applied to checkout!',
    disclaimer: 'By subscribing, you agree to receive marketing emails. Unsubscribe anytime.',
  },
  appearance: {
    primaryColor: '#10b981',
    secondaryColor: '#14b8a6',
    gradientDirection: 'to bottom right',
    fontFamily: 'inherit',
    headlineSize: '2xl',
    discountSize: '5xl',
    borderRadius: '2xl',
    showSparkles: true,
    showGiftIcon: true,
  },
};

const FONT_OPTIONS = [
  { value: 'inherit', label: 'Default (System)' },
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Georgia, serif', label: 'Georgia (Serif)' },
  { value: 'Menlo, monospace', label: 'Monospace' },
];

const SIZE_OPTIONS = [
  { value: 'xl', label: 'Small' },
  { value: '2xl', label: 'Medium' },
  { value: '3xl', label: 'Large' },
  { value: '4xl', label: 'Extra Large' },
  { value: '5xl', label: 'Huge' },
];

const RADIUS_OPTIONS = [
  { value: 'lg', label: 'Small' },
  { value: 'xl', label: 'Medium' },
  { value: '2xl', label: 'Large' },
  { value: '3xl', label: 'Extra Large' },
];

const GRADIENT_OPTIONS = [
  { value: 'to bottom right', label: 'Diagonal (Down-Right)' },
  { value: 'to right', label: 'Horizontal (Left to Right)' },
  { value: 'to bottom', label: 'Vertical (Top to Bottom)' },
  { value: 'to top right', label: 'Diagonal (Up-Right)' },
];

export function CampaignsPanel({ onCampaignUpdate }: CampaignsPanelProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [editedSettings, setEditedSettings] = useState<CampaignSettings>(DEFAULT_SETTINGS);
  const [isEnabled, setIsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadCampaigns();
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      const settingsChanged = JSON.stringify(editedSettings) !== JSON.stringify(selectedCampaign.settings);
      const enabledChanged = isEnabled !== selectedCampaign.is_enabled;
      setHasChanges(settingsChanged || enabledChanged);
    }
  }, [editedSettings, isEnabled, selectedCampaign]);

  const loadCampaigns = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchCampaigns();
      setCampaigns(response.campaigns);
      if (response.campaigns.length > 0) {
        const emailPopup = response.campaigns.find(c => c.campaign_type === 'email_popup') || response.campaigns[0];
        setSelectedCampaign(emailPopup);
        setEditedSettings(emailPopup.settings);
        setIsEnabled(emailPopup.is_enabled);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load campaigns');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedCampaign) return;

    setIsSaving(true);
    setError(null);
    try {
      const response = await updateCampaign({
        campaign_type: selectedCampaign.campaign_type,
        is_enabled: isEnabled,
        settings: editedSettings,
      });
      setSelectedCampaign(response.campaign);
      setSuccessMessage('Campaign settings saved successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
      onCampaignUpdate?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save campaign');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (selectedCampaign) {
      setEditedSettings(selectedCampaign.settings);
      setIsEnabled(selectedCampaign.is_enabled);
    }
  };

  const updateDiscount = (key: keyof CampaignSettings['discount'], value: number) => {
    setEditedSettings(prev => ({
      ...prev,
      discount: { ...prev.discount, [key]: value },
    }));
  };

  const updateTiming = (key: keyof CampaignSettings['timing'], value: number | boolean) => {
    setEditedSettings(prev => ({
      ...prev,
      timing: { ...prev.timing, [key]: value },
    }));
  };

  const updateContent = (key: keyof CampaignSettings['content'], value: string) => {
    setEditedSettings(prev => ({
      ...prev,
      content: { ...prev.content, [key]: value },
    }));
  };

  const updateAppearance = (key: keyof CampaignSettings['appearance'], value: string | boolean) => {
    setEditedSettings(prev => ({
      ...prev,
      appearance: { ...prev.appearance, [key]: value },
    }));
  };

  const renderContent = (text: string) => {
    return text.replace(/{discount}/g, editedSettings.discount.percentage.toString());
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8">
        <div className="flex items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading campaigns...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-t-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Megaphone className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Campaign Manager</h2>
                <p className="text-sm text-slate-500">Manage popup campaigns and offers</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              >
                {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showPreview ? 'Hide Preview' : 'Show Preview'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mx-4 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-sm text-green-700">
            <Check className="w-4 h-4 flex-shrink-0" />
            {successMessage}
          </div>
        )}

        <div className="p-4">
          {selectedCampaign && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <Mail className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900">{selectedCampaign.name}</h3>
                    <p className="text-sm text-slate-500">Email capture popup with discount offer</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  <span className="ms-3 text-sm font-medium text-slate-700">
                    {isEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div className="p-4 border border-slate-200 rounded-xl">
                    <h4 className="font-medium text-slate-900 mb-4">Discount Settings</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Discount Percentage: {editedSettings.discount.percentage}%
                        </label>
                        <input
                          type="range"
                          min="5"
                          max="50"
                          step="5"
                          value={editedSettings.discount.percentage}
                          onChange={(e) => updateDiscount('percentage', parseInt(e.target.value))}
                          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                        <div className="flex justify-between text-xs text-slate-500 mt-1">
                          <span>5%</span>
                          <span>50%</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Coupon Expiration (days)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={editedSettings.discount.expirationDays}
                          onChange={(e) => updateDiscount('expirationDays', Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 border border-slate-200 rounded-xl">
                    <h4 className="font-medium text-slate-900 mb-4">Timing Settings</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Popup Delay: {editedSettings.timing.delaySeconds} seconds
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="30"
                          step="1"
                          value={editedSettings.timing.delaySeconds}
                          onChange={(e) => updateTiming('delaySeconds', parseInt(e.target.value))}
                          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                        <div className="flex justify-between text-xs text-slate-500 mt-1">
                          <span>Instant</span>
                          <span>30s</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Dismiss Cooldown (days)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="30"
                          value={editedSettings.timing.dismissCooldownDays}
                          onChange={(e) => updateTiming('dismissCooldownDays', Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <p className="text-xs text-slate-500 mt-1">Set to 0 to show on every visit, or days before showing again after dismissal</p>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editedSettings.timing.showOnExitIntent}
                          onChange={(e) => updateTiming('showOnExitIntent', e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700">Show on exit intent (mouse leaves window)</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-4 border border-slate-200 rounded-xl">
                    <h4 className="font-medium text-slate-900 mb-4">Content Customization</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Headline</label>
                        <input
                          type="text"
                          value={editedSettings.content.headline}
                          onChange={(e) => updateContent('headline', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Subheadline</label>
                        <input
                          type="text"
                          value={editedSettings.content.subheadline}
                          onChange={(e) => updateContent('subheadline', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Button Text</label>
                        <input
                          type="text"
                          value={editedSettings.content.buttonText}
                          onChange={(e) => updateContent('buttonText', e.target.value)}
                          placeholder="Use {discount} for dynamic value"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <p className="text-xs text-slate-500 mt-1">Use {'{discount}'} to insert discount percentage</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Success Message</label>
                        <input
                          type="text"
                          value={editedSettings.content.successMessage}
                          onChange={(e) => updateContent('successMessage', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Input Placeholder</label>
                        <input
                          type="text"
                          value={editedSettings.content.inputPlaceholder}
                          onChange={(e) => updateContent('inputPlaceholder', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Disclaimer Text</label>
                        <textarea
                          value={editedSettings.content.disclaimer}
                          onChange={(e) => updateContent('disclaimer', e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl">
                <h4 className="font-medium text-slate-900 mb-4">Appearance Customization</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Primary Color</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={editedSettings.appearance.primaryColor}
                        onChange={(e) => updateAppearance('primaryColor', e.target.value)}
                        className="w-12 h-10 border border-slate-200 rounded-lg cursor-pointer"
                      />
                      <input
                        type="text"
                        value={editedSettings.appearance.primaryColor}
                        onChange={(e) => updateAppearance('primaryColor', e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Secondary Color</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={editedSettings.appearance.secondaryColor}
                        onChange={(e) => updateAppearance('secondaryColor', e.target.value)}
                        className="w-12 h-10 border border-slate-200 rounded-lg cursor-pointer"
                      />
                      <input
                        type="text"
                        value={editedSettings.appearance.secondaryColor}
                        onChange={(e) => updateAppearance('secondaryColor', e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Gradient Direction</label>
                    <select
                      value={editedSettings.appearance.gradientDirection}
                      onChange={(e) => updateAppearance('gradientDirection', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {GRADIENT_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Font Family</label>
                    <select
                      value={editedSettings.appearance.fontFamily}
                      onChange={(e) => updateAppearance('fontFamily', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {FONT_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Headline Size</label>
                    <select
                      value={editedSettings.appearance.headlineSize}
                      onChange={(e) => updateAppearance('headlineSize', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {SIZE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Discount Size</label>
                    <select
                      value={editedSettings.appearance.discountSize}
                      onChange={(e) => updateAppearance('discountSize', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {SIZE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Border Radius</label>
                    <select
                      value={editedSettings.appearance.borderRadius}
                      onChange={(e) => updateAppearance('borderRadius', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {RADIUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editedSettings.appearance.showGiftIcon}
                        onChange={(e) => updateAppearance('showGiftIcon', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">Show Gift Icon</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editedSettings.appearance.showSparkles}
                        onChange={(e) => updateAppearance('showSparkles', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">Show Sparkles on Button</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <div className="text-sm text-slate-500">
                  {hasChanges && <span className="text-amber-600 font-medium">You have unsaved changes</span>}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleReset}
                    disabled={!hasChanges || isSaving}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={!hasChanges || isSaving}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPreview && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-4 border-b border-slate-200">
            <h3 className="font-medium text-slate-900">Live Preview</h3>
            <p className="text-sm text-slate-500">This is how your popup will appear to visitors</p>
          </div>
          <div className="p-8 bg-slate-100 flex items-center justify-center min-h-[400px]">
            <div
              className="w-full max-w-md shadow-2xl overflow-hidden"
              style={{
                borderRadius: `var(--radius-${editedSettings.appearance.borderRadius})`,
                fontFamily: editedSettings.appearance.fontFamily,
              }}
            >
              <div
                className="relative p-6 text-white"
                style={{
                  background: `linear-gradient(${editedSettings.appearance.gradientDirection}, ${editedSettings.appearance.primaryColor}, ${editedSettings.appearance.secondaryColor})`,
                }}
              >
                <button
                  className="absolute top-3 right-3 p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                  aria-label="Close popup"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3 mb-3">
                  {editedSettings.appearance.showGiftIcon && (
                    <div className="p-2 bg-white/20 rounded-xl">
                      <Gift className="w-6 h-6" />
                    </div>
                  )}
                  <h2
                    className="font-bold"
                    style={{ fontSize: `var(--text-${editedSettings.appearance.headlineSize})` }}
                  >
                    {editedSettings.content.headline}
                  </h2>
                </div>

                <div className="flex items-baseline gap-2">
                  <span
                    className="font-black"
                    style={{ fontSize: `var(--text-${editedSettings.appearance.discountSize})` }}
                  >
                    {editedSettings.discount.percentage}%
                  </span>
                  <span className="text-xl font-semibold">OFF</span>
                </div>
                <p className="mt-2 opacity-90">
                  {editedSettings.content.subheadline}
                </p>
              </div>

              <div className="p-6 bg-white">
                <p className="text-slate-600 text-center mb-4">
                  Enter your email to unlock your exclusive discount
                </p>

                <div className="space-y-3">
                  <input
                    type="email"
                    placeholder={editedSettings.content.inputPlaceholder}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-white text-slate-900 placeholder-slate-400 focus:ring-2 focus:border-transparent transition-all"
                    style={{
                      borderRadius: `var(--radius-${editedSettings.appearance.borderRadius === '2xl' ? 'xl' : 'lg'})`,
                      outlineColor: editedSettings.appearance.primaryColor,
                    }}
                    readOnly
                  />

                  <button
                    className="w-full py-3 px-4 text-white font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-lg"
                    style={{
                      background: `linear-gradient(to right, ${editedSettings.appearance.primaryColor}, ${editedSettings.appearance.secondaryColor})`,
                      borderRadius: `var(--radius-${editedSettings.appearance.borderRadius === '2xl' ? 'xl' : 'lg'})`,
                    }}
                  >
                    {editedSettings.appearance.showSparkles && <Sparkles className="w-5 h-5" />}
                    <span>{renderContent(editedSettings.content.buttonText)}</span>
                  </button>
                </div>

                <p className="mt-4 text-xs text-center text-slate-500">
                  {editedSettings.content.disclaimer}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
