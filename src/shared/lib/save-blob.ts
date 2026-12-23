/** Offers a file that is already in memory as a download. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Released later, because some browsers read the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
