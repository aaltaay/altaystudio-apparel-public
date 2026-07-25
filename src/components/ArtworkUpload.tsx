import { useState, useRef } from 'react';
import { Upload, X, Check, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { ArtworkFileUpload } from '../lib/supabase';
import { trackUploadArtwork } from '../lib/analytics';
import { MAX_ARTWORK_FILE_SIZE, ACCEPTED_FILE_TYPES, ACCEPTED_FILE_EXTENSIONS } from '../lib/constants';

interface ArtworkUploadProps {
  placements: string[];
  requiredPlacements?: string[];
  files: ArtworkFileUpload[];
  onFilesChange: (files: ArtworkFileUpload[]) => void;
  onUploadFile: (file: File, placement: string) => Promise<{ storagePath: string } | null>;
  disabled?: boolean;
}

export function ArtworkUpload({ placements, requiredPlacements, files, onFilesChange, onUploadFile, disabled }: ArtworkUploadProps) {
  const [useSameFile, setUseSameFile] = useState(false);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const [processingPlacements, setProcessingPlacements] = useState<{ [key: string]: boolean }>({});
  const [processingProgress, setProcessingProgress] = useState<{ [key: string]: number }>({});

  const isImageFile = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ext && ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
  };

  const handleRemoveBackground = async (placement: string, existingFile: ArtworkFileUpload) => {
    const imageSrc = existingFile.preview;
    if (!imageSrc) return;

    try {
      setProcessingPlacements(prev => ({ ...prev, [placement]: true }));
      setProcessingProgress(prev => ({ ...prev, [placement]: 0 }));

      const { removeImageBackground, dataURLtoFile } = await import('../lib/backgroundRemover');

      const transparentDataUrl = await removeImageBackground(imageSrc, (progress) => {
        setProcessingProgress(prev => ({ ...prev, [placement]: progress }));
      });

      const newFile = dataURLtoFile(transparentDataUrl, existingFile.filename);

      const updatedFileItem: ArtworkFileUpload = {
        placement,
        file: newFile,
        preview: transparentDataUrl,
        filename: newFile.name,
        isUploading: true,
      };

      const updatedFiles = files.filter(f => f.placement !== placement);
      updatedFiles.push(updatedFileItem);
      onFilesChange(updatedFiles);

      const uploadResult = await onUploadFile(newFile, placement);

      if (uploadResult) {
        const finalFiles = updatedFiles.map(f => {
          if (f.placement === placement) {
            return {
              ...f,
              storagePath: uploadResult.storagePath,
              isUploading: false,
              file: undefined,
            };
          }
          return f;
        });
        onFilesChange(finalFiles);
      } else {
        const errorFiles = updatedFiles.map(f => {
          if (f.placement === placement) {
            return {
              ...f,
              isUploading: false,
              uploadError: 'Upload failed. Please try again.',
            };
          }
          return f;
        });
        onFilesChange(errorFiles);
      }

    } catch (error) {
      console.error('Failed to remove background from artwork:', error);
      const errorFiles = files.map(f => {
        if (f.placement === placement) {
          return {
            ...f,
            isUploading: false,
            uploadError: 'Background removal failed. Please try again.',
          };
        }
        return f;
      });
      onFilesChange(errorFiles);
    } finally {
      setProcessingPlacements(prev => ({ ...prev, [placement]: false }));
      setProcessingProgress(prev => ({ ...prev, [placement]: 0 }));
    }
  };

  const placementLabels: { [key: string]: string } = {
    pocket: 'Pocket Artwork',
    front: 'Front Artwork',
    back: 'Back Artwork',
  };

  const handleFileSelect = async (placement: string, file: File) => {
    const reader = new FileReader();

    reader.onloadend = async () => {
      const preview = reader.result as string;

      const newFile: ArtworkFileUpload = {
        placement,
        file,
        preview,
        filename: file.name,
        isUploading: true,
      };

      const fileSizeMb = file.size / (1024 * 1024);
      trackUploadArtwork(file.type, fileSizeMb);

      let updatedFiles = files.filter((f) => f.placement !== placement);
      updatedFiles.push(newFile);

      if (useSameFile && placements.length === 2) {
        const otherPlacement = placements.find((p) => p !== placement);
        if (otherPlacement) {
          updatedFiles = updatedFiles.filter((f) => f.placement !== otherPlacement);
          updatedFiles.push({
            placement: otherPlacement,
            file,
            preview,
            filename: file.name,
            isUploading: true,
          });
        }
      }

      onFilesChange(updatedFiles);

      try {
        const uploadResult = await onUploadFile(file, placement);

        if (uploadResult) {
          const finalFiles = updatedFiles.map(f => {
            if (f.placement === placement || (useSameFile && placements.length === 2)) {
              return {
                ...f,
                storagePath: uploadResult.storagePath,
                isUploading: false,
                file: undefined,
              };
            }
            return f;
          });
          onFilesChange(finalFiles);
        } else {
          const errorFiles = updatedFiles.map(f => {
            if (f.placement === placement || (useSameFile && placements.length === 2)) {
              return {
                ...f,
                isUploading: false,
                uploadError: 'Upload failed. Please try again.',
              };
            }
            return f;
          });
          onFilesChange(errorFiles);
        }
      } catch (error) {
        console.error('Failed to upload artwork:', error);
        const errorFiles = updatedFiles.map(f => {
          if (f.placement === placement || (useSameFile && placements.length === 2)) {
            return {
              ...f,
              isUploading: false,
              uploadError: 'Upload failed. Please try again.',
            };
          }
          return f;
        });
        onFilesChange(errorFiles);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = (placement: string) => {
    onFilesChange(files.filter((f) => f.placement !== placement));
  };

  const handleRetryUpload = async (placement: string) => {
    const existingFile = files.find(f => f.placement === placement);
    if (existingFile?.file) {
      handleFileSelect(placement, existingFile.file);
    }
  };

  const handleDrop = (placement: string, e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file && isValidFile(file)) {
      handleFileSelect(placement, file);
    }
  };

  const isValidFile = (file: File) => {
    return ACCEPTED_FILE_TYPES.includes(file.type) && file.size <= MAX_ARTWORK_FILE_SIZE;
  };

  if (placements.length === 0) {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-6 text-center max-w-2xl mx-auto transition-colors duration-300">
        <Check className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto mb-3 transition-colors duration-300" />
        <p className="text-emerald-800 dark:text-emerald-300 font-medium transition-colors duration-300">No artwork needed for blank apparel</p>
        <p className="text-emerald-600 dark:text-emerald-400 text-sm mt-1 transition-colors duration-300">You can proceed to the next step</p>
      </div>
    );
  }

  const uploadedCount = files.filter(f => f.storagePath && !f.isUploading && !f.uploadError).length;
  const allRequiredUploaded = placements.every(placement => {
    const isRequired = requiredPlacements ? requiredPlacements.includes(placement) : true;
    if (!isRequired) return true;
    return files.some(f => f.placement === placement && f.storagePath && !f.isUploading && !f.uploadError);
  });

  return (
    <div
      data-testid="artwork-upload"
      data-required-placements={placements.length}
      data-uploaded-count={uploadedCount}
      data-all-uploaded={allRequiredUploaded}
    >
      <div className="max-w-2xl mx-auto">
        {placements.length === 2 && (
          <label className="flex items-center gap-2 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors duration-300 mb-4">
            <input
              type="checkbox"
              checked={useSameFile}
              onChange={(e) => setUseSameFile(e.target.checked)}
              className="w-5 h-5 text-blue-600 rounded"
            />
            <span className="text-sm font-medium text-blue-900 dark:text-blue-200 transition-colors duration-300">
              Use same artwork for both placements
            </span>
          </label>
        )}

        <div className="space-y-4">
          {placements.map((placement) => {
          const existingFile = files.find((f) => f.placement === placement);
          const isLocked = useSameFile && placement === placements[1] && files.length > 0;
          const isUploading = existingFile?.isUploading;
          const hasError = existingFile?.uploadError;
          const isUploaded = existingFile?.storagePath && !isUploading && !hasError;
          const isPlacementRequired = requiredPlacements ? requiredPlacements.includes(placement) : true;

          return (
            <div
              key={placement}
              data-testid="artwork-placement"
              data-placement={placement}
              data-uploaded={!!isUploaded}
              data-uploading={!!isUploading}
              data-error={!!hasError}
            >
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 transition-colors duration-300">
                {placementLabels[placement] || (placement.charAt(0).toUpperCase() + placement.slice(1))} - {isPlacementRequired ? (
                  <span className="text-red-600 dark:text-red-400">required</span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400 font-normal">optional</span>
                )}
              </label>
              {existingFile ? (
                <div className={`relative border-2 rounded-xl p-4 flex items-center gap-4 transition-colors duration-300 ${
                  hasError
                    ? 'border-red-500 dark:border-red-600 bg-red-50 dark:bg-red-900/20'
                    : isUploading
                      ? 'border-blue-500 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20'
                }`}>
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors duration-300 relative">
                    {existingFile.preview && (
                      <img
                        src={existingFile.preview}
                        alt="Preview"
                        className={`w-full h-full object-contain ${(isUploading || processingPlacements[placement]) ? 'opacity-50' : ''}`}
                      />
                    )}
                    {(isUploading || processingPlacements[placement]) && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20">
                        <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                        {processingPlacements[placement] && processingProgress[placement] !== undefined && (
                          <span className="text-[10px] text-white font-extrabold mt-1">{processingProgress[placement]}%</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 dark:text-slate-100 transition-colors duration-300">{existingFile.filename}</p>
                    {isUploading && (
                      <p className="text-sm text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 transition-colors duration-300">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Uploading...
                      </p>
                    )}
                    {processingPlacements[placement] && (
                      <p className="text-sm text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 transition-colors duration-300">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Removing background...
                      </p>
                    )}
                    {isUploaded && !processingPlacements[placement] && (
                      <p className="text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 transition-colors duration-300">
                        <Check className="w-4 h-4" />
                        Ready for checkout
                      </p>
                    )}
                    {hasError && (
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-1 transition-colors duration-300">
                          <AlertCircle className="w-4 h-4" />
                          {existingFile.uploadError}
                        </p>
                        {existingFile.file && (
                          <button
                            onClick={() => handleRetryUpload(placement)}
                            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {!isLocked && !isUploading && !processingPlacements[placement] && (
                    <div className="flex items-center gap-1">
                      {!hasError && isImageFile(existingFile.filename) && (
                        <button
                          onClick={() => handleRemoveBackground(placement, existingFile)}
                          className="p-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors duration-300 text-blue-600 dark:text-blue-400"
                          disabled={disabled}
                          title="Remove Background (AI)"
                        >
                          <Sparkles className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleRemoveFile(placement)}
                        className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors duration-300"
                        disabled={disabled}
                      >
                        <X className="w-5 h-5 text-red-600 dark:text-red-400 transition-colors duration-300" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onDrop={(e) => handleDrop(placement, e)}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => !disabled && fileInputRefs.current[placement]?.click()}
                  className={`relative group max-w-sm mx-auto flex flex-col items-center justify-center p-6 transition-all duration-300 ${
                    disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="relative w-64 h-64 flex items-center justify-center">
                    {/* T-Shirt Outline SVG */}
                    <svg
                      viewBox="0 0 100 100"
                      className={`absolute inset-0 w-full h-full transition-all duration-300 drop-shadow-sm ${
                        disabled
                          ? 'text-slate-200 dark:text-slate-800'
                          : 'text-slate-300 dark:text-slate-700 group-hover:text-blue-500 group-hover:scale-[1.02]'
                      }`}
                    >
                      <path
                        d="M 28,15 
                           C 35,19 40,21 50,21 
                           C 60,21 65,19 72,15 
                           L 90,26 
                           C 87,31 84,37 81,42 
                           L 77,40 
                           L 77,85 
                           A 3,3 0 0 1 74,88 
                           L 26,88 
                           A 3,3 0 0 1 23,85 
                           L 23,40 
                           L 19,42 
                           C 16,37 13,31 10,26 
                           Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                        className="transition-all duration-300"
                      />
                      
                      {/* Placement-specific print area indicators */}
                      {placement === 'pocket' ? (
                        <rect
                          x="36"
                          y="30"
                          width="12"
                          height="12"
                          rx="1.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeDasharray="2 1.5"
                          className="opacity-60 group-hover:opacity-100 transition-opacity"
                        />
                      ) : (
                        <rect
                          x="33"
                          y="32"
                          width="34"
                          height="44"
                          rx="2"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeDasharray="2 1.5"
                          className="opacity-50 group-hover:opacity-80 transition-opacity"
                        />
                      )}
                    </svg>

                    {/* Upload prompts overlayed on top of T-shirt */}
                    <div className="relative z-10 flex flex-col items-center justify-center p-4 text-center max-w-[140px] pointer-events-none">
                      <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500 group-hover:text-blue-500 group-hover:scale-110 transition-all duration-300 mb-2.5" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300 leading-tight">
                        Drop {placement === 'pocket' ? 'pocket' : placement} design
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                        or click to browse
                      </p>
                    </div>
                  </div>

                  <input
                    ref={(el) => (fileInputRefs.current[placement] = el)}
                    type="file"
                    accept={ACCEPTED_FILE_EXTENSIONS}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && isValidFile(file)) {
                        handleFileSelect(placement, file);
                      }
                    }}
                    className="hidden"
                    disabled={disabled}
                  />
                </div>
              )}
            </div>
          );
        })}
        </div>

        <div className="flex justify-center mt-6">
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 animate-fade-in-up">
            <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400 animate-gentle-pulse flex-shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
              Your design doesn't need to be perfect — just give us a reference and we'll take care of the rest.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
