export function createImportAbortError(signal?: AbortSignal): Error {
  if (signal?.reason instanceof Error) return signal.reason;
  const error = new Error('Model import cancelled.');
  error.name = 'AbortError';
  return error;
}

/**
 * Stops awaiting an operation as soon as its signal aborts.
 * The underlying operation cannot be interrupted; a late successful result is
 * handed to disposeLateResult so resources are not leaked or committed.
 */
export function awaitWithAbort<T>(
  operation: Promise<T>,
  signal?: AbortSignal,
  disposeLateResult?: (value: T) => void
): Promise<T> {
  if (!signal) return operation;

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const cleanup = () => signal.removeEventListener('abort', handleAbort);
    const handleAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createImportAbortError(signal));
    };

    if (signal.aborted) {
      handleAbort();
    } else {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    operation.then(
      (value) => {
        if (settled) {
          try {
            disposeLateResult?.(value);
          } catch {
            // Cleanup must not turn an already-cancelled import into an unhandled rejection.
          }
          return;
        }
        settled = true;
        cleanup();
        resolve(value);
      },
      (cause: unknown) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(cause);
      }
    );
  });
}
