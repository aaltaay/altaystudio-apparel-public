import { supabase } from './supabase';

export interface ArtworkUploadResult {
  storage_path: string;
  public_url: string;
}

export async function uploadArtworkFile(
  file: File,
  orderId: string,
  placement: string
): Promise<ArtworkUploadResult> {
  // Create a unique filename
  const timestamp = Date.now();
  const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const storagePath = `${orderId}/${placement}_${timestamp}_${sanitizedFileName}`;

  // Upload to Supabase storage
  const { error: uploadError } = await supabase.storage
    .from('artwork')
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Failed to upload file: ${uploadError.message}`);
  }

  // Get public URL
  const { data } = supabase.storage
    .from('artwork')
    .getPublicUrl(storagePath);

  // Store metadata in database
  const { error: dbError } = await supabase
    .from('order_artwork')
    .insert({
      order_id: orderId,
      file_name: file.name,
      file_type: 'customer_upload',
      mime_type: file.type,
      file_size: file.size,
      storage_path: storagePath,
      placement: placement,
    });

  if (dbError) {
    console.error('Failed to store artwork metadata:', dbError);
    // Don't fail the upload if metadata storage fails
  }

  return {
    storage_path: storagePath,
    public_url: data.publicUrl,
  };
}

export async function getOrderArtwork(orderId: string) {
  const { data, error } = await supabase
    .from('order_artwork')
    .select('*')
    .eq('order_id', orderId)
    .order('uploaded_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch order artwork: ${error.message}`);
  }

  return data;
}

/**
 * Generates a fresh signed URL and preview for persisted artwork
 * Used to restore artwork state after page refresh
 */
export async function restoreArtworkPreview(
  storagePath: string,
  filename: string,
  placement: string
): Promise<{ preview: string; storagePath: string; filename: string; placement: string } | null> {
  try {
    // Generate a signed URL valid for 7 days
    const { data, error } = await supabase.storage
      .from('artwork')
      .createSignedUrl(storagePath, 604800);

    if (error || !data?.signedUrl) {
      console.error(`art.restore failed | file:${filename} | reason:signed_url_error`, error);
      return null;
    }

    // Use the signed URL as the preview
    return {
      preview: data.signedUrl,
      storagePath,
      filename,
      placement,
    };
  } catch (error) {
    console.error(`art.restore failed | file:${filename} | reason:exception`, error);
    return null;
  }
}

/**
 * Restores all artwork previews for a cart item from stored metadata
 * Returns array of restored artwork or empty array if restoration fails
 */
export async function restoreCartItemArtwork(
  artworkMetadata: Array<{ storagePath: string; filename: string; placement: string }>
): Promise<Array<{ preview: string; storagePath: string; filename: string; placement: string }>> {
  if (!artworkMetadata || artworkMetadata.length === 0) {
    return [];
  }

  const restored = await Promise.all(
    artworkMetadata.map(artwork => restoreArtworkPreview(artwork.storagePath, artwork.filename, artwork.placement))
  );

  // Filter out any failed restorations
  return restored.filter(art => art !== null) as Array<{
    preview: string;
    storagePath: string;
    filename: string;
    placement: string;
  }>;
}
