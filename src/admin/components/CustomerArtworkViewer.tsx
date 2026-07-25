import { useState, useRef, useCallback } from 'react';
import { Download, Loader2, FileText, Image as ImageIcon, Plus, Upload } from 'lucide-react';
import { OrderArtwork } from '../types';
import { uploadArtwork, getArtworkDownloadUrl } from '../api';
import { DateDisplay } from './DateDisplay';

interface CustomerArtworkViewerProps {
  orderId: string;
  artwork: OrderArtwork[];
  onUploadComplete: () => void;
  title: string;
  description?: string;
}

export function CustomerArtworkViewer({
  orderId,
  artwork,
  onUploadComplete,
  title,
  description,
}: CustomerArtworkViewerProps) {
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [loadingPreviews, setLoadingPreviews] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPreview = async (art: OrderArtwork) => {
    if (previewUrls[art.id] || loadingPreviews.has(art.id)) return;

    setLoadingPreviews(prev => new Set(prev).add(art.id));
    try {
      const url = await getArtworkDownloadUrl(art.storage_path);
      setPreviewUrls(prev => ({ ...prev, [art.id]: url }));
    } catch (error) {
      console.error('Failed to load preview:', error);
    } finally {
      setLoadingPreviews(prev => {
        const next = new Set(prev);
        next.delete(art.id);
        return next;
      });
    }
  };

  const handleDownload = async (art: OrderArtwork) => {
    try {
      const url = previewUrls[art.id] || await getArtworkDownloadUrl(art.storage_path);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download file');
    }
  };

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Adding ${i + 1} of ${files.length}: ${file.name}`);

        await uploadArtwork({
          file,
          orderId,
          fileType: 'customer_upload',
          placement: 'front',
        });
      }
      onUploadComplete();
    } catch (error: unknown) {
      console.error('Upload failed:', error);
      const message = error instanceof Error ? error.message : 'Upload failed';
      alert(`Failed to add file: ${message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [orderId, onUploadComplete]);

  const isImageFile = (fileName: string) => {
    const ext = fileName.toLowerCase().split('.').pop();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext || '');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {description && (
            <p className="text-xs text-slate-500 mt-0.5">{description}</p>
          )}
        </div>
        <span className="text-xs text-slate-400">{artwork.length} file{artwork.length !== 1 ? 's' : ''}</span>
      </div>

      {artwork.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {artwork.map(art => {
            const isImage = isImageFile(art.file_name);
            const hasPreview = previewUrls[art.id];
            const isLoadingPreview = loadingPreviews.has(art.id);

            if (isImage && !hasPreview && !isLoadingPreview) {
              loadPreview(art);
            }

            return (
              <div
                key={art.id}
                className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200"
              >
                {isImage && (
                  <div className="aspect-video bg-slate-100 relative">
                    {hasPreview ? (
                      <img
                        src={previewUrls[art.id]}
                        alt={art.file_name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        {isLoadingPreview ? (
                          <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!isImage && (
                  <div className="aspect-video bg-slate-100 flex items-center justify-center">
                    <FileText className="w-10 h-10 text-slate-300" />
                  </div>
                )}

                <div className="p-3 space-y-2">
                  <div>
                    <p className="text-xs font-medium text-slate-900 truncate" title={art.file_name}>
                      {art.file_name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500 capitalize">
                        {art.placement}
                      </span>
                      <span className="text-xs text-slate-400">
                        <DateDisplay date={art.uploaded_at} />
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownload(art)}
                      className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-slate-50 rounded-xl p-6 text-center border border-slate-200">
          <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No artwork uploaded by customer</p>
          <p className="text-xs text-slate-400 mt-1">Customer did not submit artwork during checkout</p>
        </div>
      )}

      <div className="pt-2 border-t border-slate-100">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.ai,.psd,.eps"
          onChange={handleFileSelect}
          className="hidden"
        />

        {isUploading ? (
          <div className="flex items-center justify-center gap-2 py-2">
            <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
            <span className="text-xs text-slate-500">{uploadProgress}</span>
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add file received from customer
          </button>
        )}
        <p className="text-xs text-slate-400 text-center mt-1">
          Use this to add artwork the customer sent via email or other channels
        </p>
      </div>
    </div>
  );
}
