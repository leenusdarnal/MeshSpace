import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createModelLibrary, MAX_MODEL_FILE_SIZE } from './library';

let databaseSequence = 0;
function createTestLibrary() {
  databaseSequence += 1;
  return createModelLibrary(indexedDB, `meshspace-library-test-${databaseSequence}`);
}

function makeFile(name = 'sample.glb', content = 'mesh-data') {
  return new File([content], name, {
    type: 'model/gltf-binary',
    lastModified: 1_700_000_000_000
  });
}

describe('MeshSpace local model library', () => {
  it('saves a model and returns metadata without exposing its file data', async () => {
    const library = createTestLibrary();
    const summary = await library.save(makeFile());

    expect(summary).toMatchObject({
      name: 'sample.glb',
      format: 'glb',
      size: 9,
      mimeType: 'model/gltf-binary',
      lastModified: 1_700_000_000_000
    });
    expect(summary.id).toBeTruthy();
    expect('data' in summary).toBe(false);
    await library.close();
  });

  it('lists saved models and reloads the original file bytes', async () => {
    const library = createTestLibrary();
    const file = makeFile('part.obj', 'v 0 0 0');
    const summary = await library.save(file);

    await expect(library.list()).resolves.toEqual([summary]);
    const stored = await library.get(summary.id);
    expect(stored?.name).toBe('part.obj');
    await expect(stored?.data.text()).resolves.toBe('v 0 0 0');
    await library.close();
  });

  it('deletes a saved model', async () => {
    const library = createTestLibrary();
    const summary = await library.save(makeFile());
    await library.remove(summary.id);

    await expect(library.list()).resolves.toEqual([]);
    await expect(library.get(summary.id)).resolves.toBeUndefined();
    await library.close();
  });

  it('reopens the library after another tab deletes its database connection', async () => {
    const databaseSequenceAtStart = databaseSequence + 1;
    const databaseName = `meshspace-library-test-${databaseSequenceAtStart}`;
    const library = createModelLibrary(indexedDB, databaseName);
    await library.save(makeFile('recovery.glb'));

    const deletion = indexedDB.deleteDatabase(databaseName);
    await new Promise<void>((resolve, reject) => {
      deletion.onsuccess = () => resolve();
      deletion.onerror = () => reject(deletion.error);
      deletion.onblocked = () => reject(new Error('The library connection did not close for deletion.'));
    });

    await expect(library.list()).resolves.toEqual([]);
    const replacement = await library.save(makeFile('after-recovery.obj'));
    await expect(library.get(replacement.id)).resolves.toMatchObject({
      name: 'after-recovery.obj',
      format: 'obj'
    });
    await library.close();
  });

  it('rejects unsupported formats and empty files', async () => {
    const library = createTestLibrary();

    await expect(library.save(makeFile('scene.fbx'))).rejects.toThrow('Unsupported model format');
    await expect(library.save(makeFile('empty.stl', ''))).rejects.toThrow('empty');
    await library.close();
  });

  it('normalizes storage quota failures and rolls back the failed save', async () => {
    const library = createTestLibrary();
    const storePrototype = IDBObjectStore.prototype;
    const originalPut = storePrototype.put;

    Object.defineProperty(storePrototype, 'put', {
      configurable: true,
      writable: true,
      value: () => {
        throw new DOMException('Storage quota exceeded.', 'QuotaExceededError');
      }
    });

    try {
      await expect(library.save(makeFile())).rejects.toThrow(/browser storage is full/i);
    } finally {
      Object.defineProperty(storePrototype, 'put', {
        configurable: true,
        writable: true,
        value: originalPut
      });
    }

    await expect(library.list()).resolves.toEqual([]);
    await library.close();
  });

  it('rejects files larger than the shared import limit', async () => {
    const library = createTestLibrary();
    const file = makeFile();
    Object.defineProperty(file, 'size', { value: MAX_MODEL_FILE_SIZE + 1 });

    await expect(library.save(file)).rejects.toThrow('80 MB import limit');
    await library.close();
  });

  it('rolls back a save when the IndexedDB transaction aborts after put', async () => {
    const library = createTestLibrary();
    const prototype = IDBObjectStore.prototype;
    const originalPut = prototype.put;

    Object.defineProperty(prototype, 'put', {
      configurable: true,
      writable: true,
      value: function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
        const request = originalPut.apply(this, args);
        this.transaction.abort();
        return request;
      }
    });

    try {
      await expect(library.save(makeFile())).rejects.toThrow();
    } finally {
      Object.defineProperty(prototype, 'put', {
        configurable: true,
        writable: true,
        value: originalPut
      });
    }

    await expect(library.list()).resolves.toEqual([]);
    await library.close();
  });

  it('preserves a saved model and allows later reads after a delete transaction aborts', async () => {
    const library = createTestLibrary();
    const summary = await library.save(makeFile());
    const prototype = IDBObjectStore.prototype;
    const originalDelete = prototype.delete;

    Object.defineProperty(prototype, 'delete', {
      configurable: true,
      writable: true,
      value: function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['delete']>) {
        const request = originalDelete.apply(this, args);
        this.transaction.abort();
        return request;
      }
    });

    try {
      await expect(library.remove(summary.id)).rejects.toThrow();
    } finally {
      Object.defineProperty(prototype, 'delete', {
        configurable: true,
        writable: true,
        value: originalDelete
      });
    }

    await expect(library.list()).resolves.toEqual([summary]);
    await library.close();
  });
  
  it('rejects an aborted list transaction and recovers for a later read', async () => {
    const library = createTestLibrary();
    const summary = await library.save(makeFile());
    const prototype = IDBObjectStore.prototype;
    const originalGetAll = prototype.getAll;

    Object.defineProperty(prototype, 'getAll', {
      configurable: true,
      writable: true,
      value: function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['getAll']>) {
        const request = originalGetAll.apply(this, args);
        this.transaction.abort();
        return request;
      }
    });

    try {
      await expect(library.list()).rejects.toThrow();
    } finally {
      Object.defineProperty(prototype, 'getAll', {
        configurable: true,
        writable: true,
        value: originalGetAll
      });
    }

    await expect(library.list()).resolves.toEqual([summary]);
    await library.close();
  });

  it('rejects an aborted get transaction and preserves the saved model', async () => {
    const library = createTestLibrary();
    const summary = await library.save(makeFile());
    const prototype = IDBObjectStore.prototype;
    const originalGet = prototype.get;

    Object.defineProperty(prototype, 'get', {
      configurable: true,
      writable: true,
      value: function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['get']>) {
        const request = originalGet.apply(this, args);
        this.transaction.abort();
        return request;
      }
    });

    try {
      await expect(library.get(summary.id)).rejects.toThrow();
    } finally {
      Object.defineProperty(prototype, 'get', {
        configurable: true,
        writable: true,
        value: originalGet
      });
    }

    await expect(library.get(summary.id)).resolves.toMatchObject({
      id: summary.id,
      name: summary.name
    });
    await library.close();
  });

  it('preserves the original save failure when transaction cleanup also throws', async () => {
    const library = createTestLibrary();
    const storePrototype = IDBObjectStore.prototype;
    const transactionPrototype = IDBTransaction.prototype;
    const originalPut = storePrototype.put;
    const originalAbort = transactionPrototype.abort;
    const operationError = new Error('The model write failed.');
    const cleanupError = new Error('Cleanup abort failed.');

    Object.defineProperty(storePrototype, 'put', {
      configurable: true,
      writable: true,
      value: () => {
        throw operationError;
      }
    });
    Object.defineProperty(transactionPrototype, 'abort', {
      configurable: true,
      writable: true,
      value: function (this: IDBTransaction) {
        originalAbort.call(this);
        throw cleanupError;
      }
    });

    try {
      await expect(library.save(makeFile())).rejects.toBe(operationError);
    } finally {
      Object.defineProperty(storePrototype, 'put', {
        configurable: true,
        writable: true,
        value: originalPut
      });
      Object.defineProperty(transactionPrototype, 'abort', {
        configurable: true,
        writable: true,
        value: originalAbort
      });
    }

    await expect(library.list()).resolves.toEqual([]);
    await library.close();
  });

});
