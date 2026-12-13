import {
  getWorkerTransferables,
  parseModelInWorker,
  type WorkerModelFormat
} from './model-import-worker-core';

type WorkerRequest = {
  format: WorkerModelFormat;
  source: string | ArrayBuffer;
};

type WorkerResponse =
  | { type: 'progress'; stage: 'validating' | 'parsing' | 'serializing' }
  | { type: 'result'; meshes: ReturnType<typeof parseModelInWorker>['meshes'] }
  | { type: 'error'; message: string };

const scope = self as unknown as {
  addEventListener: (type: 'message', listener: (event: MessageEvent<WorkerRequest>) => void) => void;
  postMessage: (message: WorkerResponse, transfer?: Transferable[]) => void;
};

scope.addEventListener('message', (event) => {
  try {
    const { format, source } = event.data;
    scope.postMessage({ type: 'progress', stage: 'validating' });
    scope.postMessage({ type: 'progress', stage: 'parsing' });
    const result = parseModelInWorker(format, source);
    scope.postMessage({ type: 'progress', stage: 'serializing' });
    scope.postMessage({ type: 'result', meshes: result.meshes }, getWorkerTransferables(result));
  } catch (cause) {
    scope.postMessage({
      type: 'error',
      message: cause instanceof Error ? cause.message : 'The background model parser failed.'
    });
  }
});
