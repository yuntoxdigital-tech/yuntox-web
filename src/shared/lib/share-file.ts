import { saveBlob } from './save-blob';

/**
 * Shares the file itself, never an address: one with a session or a signature would give access. Returns false
 * when the browser cannot, and the file was downloaded instead.
 */
export async function shareFile(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return true;
    }
  }
  saveBlob(file, file.name);
  return false;
}
