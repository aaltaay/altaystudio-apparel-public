import { removeBackground } from '@imgly/background-removal';

/**
 * Converts a Blob or File into a base64 Data URL.
 */
export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Converts a base64 Data URL back into a File object.
 * Useful for updating file states for upload to storage like Supabase.
 */
export function dataURLtoFile(dataurl: string, filename: string): File {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  
  // Ensure the filename has a .png extension since the output of background removal is PNG
  let finalFilename = filename;
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex !== -1) {
    finalFilename = filename.substring(0, dotIndex) + '-nobg.png';
  } else {
    finalFilename = filename + '-nobg.png';
  }

  return new File([u8arr], finalFilename, { type: mime });
}

/**
 * Checks if a file mime type is supported for background removal.
 * Background removal works on raster image formats: PNG, JPG, JPEG, and WebP.
 * It does not support vector formats like SVG or document formats like PDF.
 */
export function isSupportedRasterImage(mimeType: string): boolean {
  if (!mimeType) return false;
  const type = mimeType.toLowerCase();
  return ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(type);
}

/**
 * Removes the background of an image client-side using a WASM AI model.
 * 
 * @param imageSource A File, Blob, or base64 Data URL / HTTP URL of the image.
 * @returns A promise that resolves to the background-removed transparent PNG data URL.
 */
export async function removeImageBackground(
  imageSource: string | File | Blob,
  onProgress?: (progress: number) => void
): Promise<string> {
  try {
    const resultBlob = await removeBackground(imageSource, {
      progress: (_key: string, current: number, total: number) => {
        if (onProgress && total > 0) {
          const pct = Math.round((current / total) * 100);
          onProgress(pct);
        }
      },
    });

    return await blobToDataURL(resultBlob);
  } catch (error) {
    console.error('Error in removeImageBackground helper:', error);
    throw error;
  }
}
