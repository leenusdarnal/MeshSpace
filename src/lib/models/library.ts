export const MAX_MODEL_FILE_SIZE = 80 * 1024 * 1024;
const DATABASE_NAME = 'meshspace-library';
const DATABASE_VERSION = 1;
const STORE_NAME = 'models';

export type ModelFormat = 'glb' | 'gltf' | 'obj' | 'stl';

export interface ModelSummary {
  id: string;
  name: string;
  format: ModelFormat;
  size: number;
  mimeType: string;
  lastModified: number;
  savedAt: number;
}

export interface StoredModel extends ModelSummary {
  data: Blob;
}

function formatFromName(name: string): ModelFormat | undefined {
  const extension = name.split('.').pop()?.toLowerCase();
  return extension === 'glb' || extension === 'gltf' || extension === 'obj' || extension === 'stl'
    ? extension
    : undefined;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('The browser storage request failed.'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('The browser storage transaction was aborted.'));
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('The browser storage transaction failed.'));
  });
}

function normalizeStorageError(cause: unknown): Error {
  if (cause instanceof Error && cause.name === 'QuotaExceededError') {
    return new Error(
      'Browser storage is full. Remove saved models or free device storage, then try again.'
    );
  }
  if (
    cause instanceof Error &&
    (cause.name === 'NotAllowedError' || cause.name === 'SecurityError')
  ) {
    return new Error(
      'Browser storage is blocked or unavailable. Check this site’s storage permissions and retry.'
    );
  }
  return cause instanceof Error
    ? cause
    : new Error('Could not save this model in browser storage.');
}

function toSummary(record: StoredModel): ModelSummary {
  const { data: _data, ...summary } = record;
  return summary;
}

/**
 * Creates a browser-local model library backed by IndexedDB.
 * Pass a separate IDBFactory and database name in tests to isolate storage.
 */
export function createModelLibrary(
  factory?: IDBFactory,
  databaseName = DATABASE_NAME
) {
  const indexedDb = factory ?? globalThis.indexedDB;
  if (!indexedDb) {
    throw new Error('IndexedDB is unavailable in this browser. Local model saving is disabled.');
  }

  let databasePromise: Promise<IDBDatabase> | undefined;

  function openDatabase(): Promise<IDBDatabase> {
    if (databasePromise) return databasePromise;

    let cachedPromise: Promise<IDBDatabase>;
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDb.open(databaseName, DATABASE_VERSION);
      let settled = false;

      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('savedAt', 'savedAt', { unique: false });
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        if (settled) {
          // A blocked open may be rejected before another tab releases its
          // connection. Close any late success instead of leaking a handle.
          database.close();
          return;
        }

        settled = true;
        database.onversionchange = () => {
          database.close();
          // A different tab may delete or upgrade this database. Never keep
          // handing out a closed connection to later library operations.
          if (databasePromise === cachedPromise) databasePromise = undefined;
        };
        resolve(database);
      };
      request.onerror = () => {
        if (settled) return;
        settled = true;
        reject(request.error ?? new Error('Could not open the local model library.'));
      };
      request.onblocked = () => {
        if (settled) return;
        settled = true;
        reject(new Error('The local model library is busy in another tab. Close other MeshSpace tabs and retry.'));
      };
    });

    cachedPromise = opening.catch((error: unknown) => {
      if (databasePromise === cachedPromise) databasePromise = undefined;
      throw error;
    });
    databasePromise = cachedPromise;
    return cachedPromise;
  }

  async function save(file: File): Promise<ModelSummary> {
    const format = formatFromName(file.name);
    if (!format) {
      throw new Error('Unsupported model format. Choose a GLB, GLTF, OBJ or STL file.');
    }
    if (file.size === 0) {
      throw new Error('This model file is empty.');
    }
    if (file.size > MAX_MODEL_FILE_SIZE) {
      throw new Error('This file is larger than the 80 MB import limit.');
    }

    const record: StoredModel = {
      id: globalThis.crypto.randomUUID(),
      name: file.name,
      format,
      size: file.size,
      mimeType: file.type,
      lastModified: file.lastModified,
      savedAt: Date.now(),
      data: file
    };

    const database = await openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const completed = transactionDone(transaction);
    try {
      const request = transaction.objectStore(STORE_NAME).put(record);
      await Promise.all([requestResult(request), completed]);
      return toSummary(record);
    } catch (cause) {
      try {
        transaction.abort();
      } catch {
        // The transaction may already have aborted or completed.
      }

      let failure = cause;
      try {
        await completed;
      } catch (transactionCause) {
        if (
          transactionCause instanceof Error &&
          transactionCause.name === 'QuotaExceededError'
        ) {
          failure = transactionCause;
        }
      }
      throw normalizeStorageError(failure);
    }
  }

  async function list(): Promise<ModelSummary[]> {
    const database = await openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const completed = transactionDone(transaction);
    const request = transaction.objectStore(STORE_NAME).getAll() as IDBRequest<StoredModel[]>;
    const [records] = await Promise.all([requestResult(request), completed]);
    return records
      .map(toSummary)
      .sort((first, second) => second.savedAt - first.savedAt || first.name.localeCompare(second.name));
  }

  async function get(id: string): Promise<StoredModel | undefined> {
    const database = await openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const completed = transactionDone(transaction);
    const request = transaction.objectStore(STORE_NAME).get(id) as IDBRequest<StoredModel | undefined>;
    const [record] = await Promise.all([requestResult(request), completed]);
    return record;
  }

  async function remove(id: string): Promise<void> {
    const database = await openDatabase();
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const completed = transactionDone(transaction);
    const request = transaction.objectStore(STORE_NAME).delete(id);
    await Promise.all([requestResult(request), completed]);
  }

  async function close(): Promise<void> {
    if (databasePromise) {
      const database = await databasePromise;
      database.close();
      databasePromise = undefined;
    }
  }

  return { save, list, get, remove, close };
}
