import { describe, expect, it, vi } from 'vitest';
import { awaitWithAbort } from './abortable';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('abortable import operations', () => {
  it('rejects immediately when cancelled and disposes a late successful result', async () => {
    const operation = deferred<{ id: string }>();
    const controller = new AbortController();
    const dispose = vi.fn();
    const pending = awaitWithAbort(operation.promise, controller.signal, dispose);

    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(dispose).not.toHaveBeenCalled();

    const lateResult = { id: 'late-scene' };
    operation.resolve(lateResult);
    await Promise.resolve();
    await Promise.resolve();

    expect(dispose).toHaveBeenCalledTimes(1);
    expect(dispose).toHaveBeenCalledWith(lateResult);
  });

  it('disposes a result when the signal was already aborted', async () => {
    const operation = deferred<{ id: string }>();
    const controller = new AbortController();
    controller.abort();
    const dispose = vi.fn();
    const pending = awaitWithAbort(operation.promise, controller.signal, dispose);

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });

    const lateResult = { id: 'late-scene' };
    operation.resolve(lateResult);
    await Promise.resolve();
    await Promise.resolve();

    expect(dispose).toHaveBeenCalledExactlyOnceWith(lateResult);
  });

  it('passes through a successful result and removes the abort listener', async () => {
    const controller = new AbortController();
    const removeListener = vi.spyOn(controller.signal, 'removeEventListener');
    const result = { id: 'scene' };

    await expect(awaitWithAbort(Promise.resolve(result), controller.signal)).resolves.toBe(result);
    expect(removeListener).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('preserves the original operation error', async () => {
    const failure = new Error('GLTF parser failed.');
    await expect(awaitWithAbort(Promise.reject(failure), new AbortController().signal))
      .rejects.toBe(failure);
  });
});
