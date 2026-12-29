import { shareFile } from '@/shared/lib/share-file';
import { notify } from '@/shared/ui/notify';

export async function shareDocument(file: File): Promise<void> {
  if (await shareFile(file)) return;
  notify(
    'warning',
    'No pudimos abrir las opciones para compartir. Descargamos el archivo para que lo envíes tú.',
  );
}
