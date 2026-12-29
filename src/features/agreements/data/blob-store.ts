import { AppError } from '@/shared/http/app-error';
import { DOCUMENTS_DATABASE } from '@/shared/lib/browser-data';

export interface StoredFile {
  id: string;
  account: string;
  blob: Blob;
  /** When it arrived. Absent on older copies. */
  savedAt?: number;
}

export interface BlobStore {
  put(file: StoredFile): Promise<void>;
  get(id: string): Promise<StoredFile | undefined>;
  delete(id: string): Promise<void>;
  /** What the account stored, but the files that have to stay and the ones that arrived after a moment. */
  deleteByAccount(account: string, keep?: ReadonlySet<string>, savedBefore?: number): Promise<void>;
}

const STORE = 'files';

const done = <Value>(request: IDBRequest<Value>) =>
  new Promise<Value>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB'));
  });

/** One connection per operation, so deleting the database on sign out is never blocked. */
async function withStore<Value>(
  mode: IDBTransactionMode,
  operate: (store: IDBObjectStore) => Promise<Value>,
): Promise<Value> {
  try {
    const opening = indexedDB.open(DOCUMENTS_DATABASE, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE, { keyPath: 'id' });
    const database = await done(opening);
    try {
      const transaction = database.transaction(STORE, mode);
      const value = await operate(transaction.objectStore(STORE));
      if (mode === 'readwrite')
        await new Promise<void>((resolve, reject) => {
          transaction.oncomplete = () => resolve();
          transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB'));
        });
      return value;
    } finally {
      database.close();
    }
  } catch {
    throw new AppError('storage');
  }
}

/** Demo only: the files stay as binary in this browser, never as text in local storage. */
export const indexedDbBlobStore: BlobStore = {
  put: (file) => withStore('readwrite', async (store) => void store.put(file)),
  get: (id) => withStore('readonly', (store) => done(store.get(id) as IDBRequest<StoredFile | undefined>)),
  delete: (id) => withStore('readwrite', async (store) => void store.delete(id)),
  deleteByAccount: (account, keep = new Set(), savedBefore = Number.POSITIVE_INFINITY) =>
    withStore('readwrite', async (store) => {
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const file = cursor.value as StoredFile;
        const isRecent = (file.savedAt ?? 0) >= savedBefore;
        if (file.account === account && !keep.has(file.id) && !isRecent) cursor.delete();
        cursor.continue();
      };
    }),
};
