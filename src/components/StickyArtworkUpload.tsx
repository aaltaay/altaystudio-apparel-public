import { useState, useRef, DragEvent } from 'react';
import { Upload, X, Check, Loader2, Image, ChevronUp, ChevronDown, AlertCircle, Sparkles } from 'lucide-react';
import { MAX_ARTWORK_FILE_SIZE, MAX_ARTWORK_FILE_SIZE_LABEL, ACCEPTED_FILE_TYPES } from '../lib/constants';

interface UploadedArtwork {
  id?: string;
  url: string;
  file_name: string;
  placement: string;
  file_size?: number;
}

interface StickyArtworkUploadProps {
  orderReference: string;
  requiredPlacements: string[];
  existingArtwork?: UploadedArtwork[];
  onUploadComplete?: () => void;
}

interface PlacementUploadState {
  id: string | null;
  file: File | null;
  preview: string | null;
  isUploading: boolean;
  isUploaded: boolean;
  filename: string | null;
  fileSize: number | null;
}

const MAX_FILE_SIZE = MAX_ARTWORK_FILE_SIZE;
const VALID_TYPES = ACCEPTED_FILE_TYPES;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function StickyArtworkUpload({
  orderReference,
  requiredPlacements,
  existingArtwork = [],
  onUploadComplete,
}: StickyArtworkUploadProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [activePlacement, setActivePlacement] = useState(requiredPlacements[0] || 'front');
  const [error, setError] = useState<string | null>(null);
  const [uploadStates, setUploadStates] = useState<Record<string, PlacementUploadState>>(() => {
    const states: Record<string, PlacementUploadState> = {};
    requiredPlacements.forEach(placement => {
      const existing = existingArtwork.find(a => a.placement === placement);
      states[placement] = {
        id: existing?.id || null,
        file: null,
        preview: existing?.url || null,
        isUploading: false,
        isUploaded: !!existing,
        filename: existing?.file_name || null,
        fileSize: existing?.file_size || null,
      };
    });
    return states;
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isProcessingBg, setIsProcessingBg] = useState<Record<string, boolean>>({});
  const [processingProgress, setProcessingProgress] = useState<Record<string, number>>({});

  const isImageFile = (filename: string | null) => {
    if (!filename) return false;
    const ext = filename.split('.').pop()?.toLowerCase();
    return ext && ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
  };

  const handleRemoveBackground = async () => {
    const placement = activePlacement;
    const state = uploadStates[placement];
    const imageSrc = state?.preview;
    const filename = state?.filename || 'artwork.png';
    if (!imageSrc) return;

    try {
      setIsProcessingBg(prev => ({ ...prev, [placement]: true }));
      setProcessingProgress(prev => ({ ...prev, [placement]: 0 }));

      const { removeImageBackground, dataURLtoFile } = await import('../lib/backgroundRemover');

      const transparentDataUrl = await removeImageBackground(imageSrc, (progress) => {
        setProcessingProgress(prev => ({ ...prev, [placement]: progress }));
      });

      const newFile = dataURLtoFile(transparentDataUrl, filename);

      setUploadStates(prev => ({
        ...prev,
        [placement]: {
          ...prev[placement],
          file: newFile,
          preview: transparentDataUrl,
          isUploading: true,
          isUploaded: false,
        },
      }));

      const formData = new FormData();
      formData.append('orderReference', orderReference);
      formData.append('placement', placement);
      formData.append('file', newFile);

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/customer-artwork-upload`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setUploadStates(prev => ({
        ...prev,
        [placement]: {
          id: data.artwork.id,
          file: newFile,
          preview: data.artwork.url || transparentDataUrl,
          isUploading: false,
          isUploaded: true,
          filename: newFile.name,
          fileSize: newFile.size,
        },
      }));

      onUploadComplete?.();

    } catch (err) {
      console.error('Failed to remove artwork background:', err);
      setError(err instanceof Error ? err.message : 'Failed to remove background. Please try again.');
      const existing = existingArtwork.find(a => a.placement === placement);
      setUploadStates(prev => ({
        ...prev,
        [placement]: {
          id: existing?.id || null,
          file: null,
          preview: existing?.url || null,
          isUploading: false,
          isUploaded: !!existing,
          filename: existing?.file_name || null,
          fileSize: existing?.file_size || null,
        },
      }));
    } finally {
      setIsProcessingBg(prev => ({ ...prev, [placement]: false }));
      setProcessingProgress(prev => ({ ...prev, [placement]: 0 }));
    }
  };

  const currentState = uploadStates[activePlacement] || {
    id: null,
    file: null,
    preview: null,
    isUploading: false,
    isUploaded: false,
    filename: null,
    fileSize: null,
  };

  const uploadedCount = Object.values(uploadStates).filter(s => s.isUploaded).length;
  const allUploaded = uploadedCount === requiredPlacements.length;

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
    e.target.value = '';
  };

  const validateFile = (file: File): string | null => {
    if (!VALID_TYPES.includes(file.type)) {
      return 'Invalid file type. Please upload PNG, JPG, GIF, WebP, SVG, or PDF files.';
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit. Please upload a smaller file.`;
    }
    return null;
  };

  const processFile = async (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploadStates(prev => ({
      ...prev,
      [activePlacement]: {
        ...prev[activePlacement],
        file,
        isUploading: true,
      },
    }));

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadStates(prev => ({
          ...prev,
          [activePlacement]: {
            ...prev[activePlacement],
            preview: reader.result as string,
          },
        }));
      };
      reader.readAsDataURL(file);
    }

    try {
      const formData = new FormData();
      formData.append('orderReference', orderReference);
      formData.append('placement', activePlacement);
      formData.append('file', file);

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/customer-artwork-upload`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setUploadStates(prev => ({
        ...prev,
        [activePlacement]: {
          id: data.artwork.id,
          file,
          preview: data.artwork.url || prev[activePlacement].preview,
          isUploading: false,
          isUploaded: true,
          filename: file.name,
          fileSize: file.size,
        },
      }));

      onUploadComplete?.();

      const nextUnuploaded = requiredPlacements.find(
        p => p !== activePlacement && !uploadStates[p]?.isUploaded
      );
      if (nextUnuploaded) {
        setActivePlacement(nextUnuploaded);
      }
    } catch (err) {
      console.error('Upload failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload artwork. Please try again.');
      setUploadStates(prev => ({
        ...prev,
        [activePlacement]: {
          ...prev[activePlacement],
          file: null,
          preview: null,
          isUploading: false,
        },
      }));
    }
  };

  const handleRemove = async () => {
    const artworkId = currentState.id;

    setUploadStates(prev => ({
      ...prev,
      [activePlacement]: {
        id: null,
        file: null,
        preview: null,
        isUploading: false,
        isUploaded: false,
        filename: null,
        fileSize: null,
      },
    }));

    if (artworkId) {
      try {
        const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/customer-artwork-upload`;
        await fetch(apiUrl, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            artworkId,
            orderReference,
          }),
        });
      } catch (err) {
        console.error('Failed to delete artwork:', err);
      }
    }
  };

  const placementLabel = (p: string) => p.charAt(0).toUpperCase() + p.slice(1).replace(/-/g, ' ');

  return (
    <>
      <div className="hidden lg:block sticky top-20">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-750">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <Upload className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Upload Artwork</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {uploadedCount}/{requiredPlacements.length} uploaded
                  </p>
                </div>
              </div>
              {allUploaded && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full text-xs font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Complete
                </div>
              )}
            </div>
          </div>

          {requiredPlacements.length > 1 && (
            <div className="flex border-b border-slate-100 dark:border-slate-700">
              {requiredPlacements.map(placement => (
                <button
                  key={placement}
                  onClick={() => { setActivePlacement(placement); setError(null); }}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-colors relative ${
                    activePlacement === placement
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    {placementLabel(placement)}
                    {uploadStates[placement]?.isUploaded && (
                      <Check className="w-4 h-4 text-emerald-500" />
                    )}
                  </span>
                  {activePlacement === placement && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="p-5">
            {error && (
              <div className="mb-4 flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {currentState.isUploaded ? (
              <div className="border-2 border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  {currentState.preview ? (
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-shrink-0 relative">
                      <img
                        src={currentState.preview}
                        alt="Preview"
                        className={`w-full h-full object-contain ${isProcessingBg[activePlacement] ? 'opacity-50' : ''}`}
                      />
                      {isProcessingBg[activePlacement] && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20">
                          <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                          {processingProgress[activePlacement] !== undefined && (
                            <span className="text-[9px] text-white font-extrabold mt-0.5">{processingProgress[activePlacement]}%</span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                      <Image className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {currentState.filename}
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                      <Check className="w-3 h-3" />
                      {isProcessingBg[activePlacement] ? 'Removing background...' : `${placementLabel(activePlacement)} artwork uploaded`}
                      {currentState.fileSize && (
                        <span className="text-slate-500 dark:text-slate-400 ml-1">
                          ({formatFileSize(currentState.fileSize)})
                        </span>
                      )}
                    </p>
                  </div>
                  {!isProcessingBg[activePlacement] && isImageFile(currentState.filename) && (
                    <button
                      onClick={handleRemoveBackground}
                      className="p-2 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors flex-shrink-0"
                      title="Remove background (AI)"
                    >
                      <Sparkles className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    onClick={handleRemove}
                    disabled={isProcessingBg[activePlacement]}
                    className="p-2 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex-shrink-0 disabled:opacity-50"
                    title="Remove and upload different artwork"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => !currentState.isUploading && fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  currentState.isUploading
                    ? 'pointer-events-none opacity-70 border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                }`}
              >
                {currentState.isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-spin" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Uploading...
                    </p>
                  </div>
                ) : (
                  <>
                    <Upload className="w-10 h-10 mx-auto mb-3 text-slate-400 dark:text-slate-500" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Drop your <span className="text-blue-600 dark:text-blue-400">{placementLabel(activePlacement)}</span> artwork here
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      or click to browse (PNG, JPG, GIF, WebP, SVG, PDF)
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                      Max file size: {MAX_ARTWORK_FILE_SIZE_LABEL}
                    </p>
                  </>
                )}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.gif,.webp,.svg,.pdf"
              onChange={handleFileSelect}
              className="hidden"
              disabled={currentState.isUploading}
            />
          </div>

          {!allUploaded && (
            <div className="px-5 pb-5">
              <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Please upload artwork for all placements before your order can be processed.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40">
        <div className={`bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-2xl transition-all duration-300 ${
          isExpanded ? 'max-h-[28rem]' : 'max-h-16'
        }`}>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Upload className="w-4 h-4 text-white" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-slate-900 dark:text-white">Upload Artwork</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {uploadedCount}/{requiredPlacements.length} uploaded
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {allUploaded && (
                <div className="flex items-center gap-1 px-2 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full text-xs font-medium">
                  <Check className="w-3 h-3" />
                </div>
              )}
              {isExpanded ? (
                <ChevronDown className="w-5 h-5 text-slate-400" />
              ) : (
                <ChevronUp className="w-5 h-5 text-slate-400" />
              )}
            </div>
          </button>

          {isExpanded && (
            <div className="p-4 overflow-y-auto max-h-80">
              {error && (
                <div className="mb-3 flex items-start gap-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              {requiredPlacements.length > 1 && (
                <div className="flex gap-2 mb-4">
                  {requiredPlacements.map(placement => (
                    <button
                      key={placement}
                      onClick={() => { setActivePlacement(placement); setError(null); }}
                      className={`flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                        activePlacement === placement
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center justify-center gap-1.5">
                        {placementLabel(placement)}
                        {uploadStates[placement]?.isUploaded && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {currentState.isUploaded ? (
                <div className="border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-3">
                  <div className="flex items-center gap-3">
                    {currentState.preview ? (
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-shrink-0 relative">
                        <img
                          src={currentState.preview}
                          alt="Preview"
                          className={`w-full h-full object-contain ${isProcessingBg[activePlacement] ? 'opacity-50' : ''}`}
                        />
                        {isProcessingBg[activePlacement] && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20">
                            <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                        <Image className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {currentState.filename}
                      </p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        {isProcessingBg[activePlacement] ? 'Removing background...' : 'Uploaded'}
                        {currentState.fileSize && (
                          <span className="text-slate-500 dark:text-slate-400 ml-1">
                            ({formatFileSize(currentState.fileSize)})
                          </span>
                        )}
                      </p>
                    </div>
                    {!isProcessingBg[activePlacement] && isImageFile(currentState.filename) && (
                      <button
                        onClick={handleRemoveBackground}
                        className="p-2 text-slate-500 hover:text-blue-600 rounded-lg animate-fade-in"
                        title="Remove background (AI)"
                      >
                        <Sparkles className="w-5 h-5 text-blue-600" />
                      </button>
                    )}
                    <button
                      onClick={handleRemove}
                      disabled={isProcessingBg[activePlacement]}
                      className="p-2 text-slate-500 hover:text-red-600 rounded-lg disabled:opacity-50"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={currentState.isUploading}
                  className="w-full border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-4 text-center"
                >
                  {currentState.isUploading ? (
                    <Loader2 className="w-8 h-8 mx-auto text-blue-600 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Tap to upload {placementLabel(activePlacement)} artwork
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        Max {MAX_ARTWORK_FILE_SIZE_LABEL}
                      </p>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
