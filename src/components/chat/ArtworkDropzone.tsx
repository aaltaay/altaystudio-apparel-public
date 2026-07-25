import { useState, useRef, DragEvent } from 'react';
import { Upload, X, Check, Loader2, Image } from 'lucide-react';

interface ArtworkDropzoneProps {
  placement: string;
  onUpload: (file: File, placement: string) => Promise<boolean>;
  isUploading?: boolean;
  uploadedFilename?: string;
}

export function ArtworkDropzone({ placement, onUpload, isUploading, uploadedFilename }: ArtworkDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploaded, setIsUploaded] = useState(!!uploadedFilename);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const placementLabel = placement.charAt(0).toUpperCase() + placement.slice(1);

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file && isValidFile(file)) {
      await processFile(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && isValidFile(file)) {
      await processFile(file);
    }
    e.target.value = '';
  };

  const isValidFile = (file: File): boolean => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'application/pdf'];
    return validTypes.includes(file.type);
  };

  const processFile = async (file: File) => {
    setSelectedFile(file);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }

    const success = await onUpload(file, placement);
    if (success) {
      setIsUploaded(true);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setPreview(null);
    setIsUploaded(false);
  };

  if (isUploaded && (selectedFile || uploadedFilename)) {
    return (
      <div className="border-2 border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-4">
        <div className="flex items-center gap-3">
          {preview ? (
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <img src={preview} alt="Preview" className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <Image className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {selectedFile?.name || uploadedFilename}
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
              <Check className="w-3 h-3" />
              {placementLabel} artwork uploaded
            </p>
          </div>
          <button
            onClick={handleRemove}
            className="p-2 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => !isUploading && fileInputRef.current?.click()}
      className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
        isDragActive
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20'
      } ${isUploading ? 'pointer-events-none opacity-70' : ''}`}
    >
      {isUploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-spin" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Uploading {placementLabel} artwork...</p>
        </div>
      ) : (
        <>
          <Upload className={`w-10 h-10 mx-auto mb-3 ${isDragActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Drop your <span className="text-blue-600 dark:text-blue-400">{placementLabel}</span> artwork here
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            or click to browse (PNG, JPG, SVG, PDF)
          </p>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.svg,.pdf"
        onChange={handleFileSelect}
        className="hidden"
        disabled={isUploading}
      />
    </div>
  );
}
