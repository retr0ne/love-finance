import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'receipts';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeFileName(rawName = 'factura') {
  return rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80);
}

function isAllowedReceiptFile(file) {
  if (!file) return false;
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('image/') || mime === 'application/pdf') {
    return true;
  }
  return /\.(jpe?g|png|webp|gif|heic|heif|pdf)$/i.test(file.name || '');
}

export function isPdfReceiptPath(path) {
  return Boolean(path && /\.pdf$/i.test(path));
}

export function getReceiptDisplayName(path) {
  if (!path) return '';
  const fileName = path.split('/').pop() || path;
  return fileName.replace(/^\d+_/, '');
}

/**
 * Valida y sube una factura (imagen o PDF <= 5 MB) al bucket privado 'receipts'.
 * Retorna el path interno guardado en Storage.
 */
export async function uploadReceipt(itemId, file) {
  if (!itemId) {
    throw new Error('Identificador de objeto no válido para adjuntar factura.');
  }

  if (!isAllowedReceiptFile(file)) {
    throw new Error('Formato no permitido. Sube una imagen (JPG, PNG, WebP) o un PDF.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('El archivo supera el límite máximo de 5 MB.');
  }

  const cleanName = sanitizeFileName(file.name || 'comprobante');
  const storagePath = `items/${itemId}/${Date.now()}_${cleanName}`;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    throw new Error(error.message || 'No se pudo subir la factura a Storage.');
  }

  return data.path;
}

/**
 * Genera una URL firmada temporal (1 hora) para visualizar o descargar la factura.
 */
export async function getReceiptSignedUrl(path) {
  if (!path) return null;

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(path, 3600);

  if (error) {
    throw new Error(error.message || 'No se pudo obtener el enlace seguro de la factura.');
  }

  return data?.signedUrl || null;
}

/**
 * Elimina un archivo del bucket 'receipts'.
 */
export async function deleteReceipt(path) {
  if (!path) return;

  const { error } = await supabase.storage.from(BUCKET_NAME).remove([path]);
  if (error) {
    console.warn('[Storage] No se pudo eliminar el archivo anterior:', error.message);
  }
}
