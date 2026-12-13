import { describe, expect, it } from 'vitest';
import { getWorkerTransferables, parseModelInWorker } from './model-import-worker-core';

function createBinaryStl(): ArrayBuffer {
  const buffer = new ArrayBuffer(134);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  new TextEncoder().encode('MeshSpace worker STL test').forEach((value, index) => {
    bytes[index] = value;
  });
  view.setUint32(80, 1, true);
  const values = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0];
  values.forEach((value, index) => view.setFloat32(84 + index * 4, value, true));
  view.setUint16(132, 0, true);
  return buffer;
}

describe('background model parser', () => {
  it('parses OBJ text into transferable mesh geometry', () => {
    const result = parseModelInWorker(
      'obj',
      'v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n'
    );
    expect(result.meshes).toHaveLength(1);
    expect(result.meshes[0]?.positions.length).toBe(18);
    expect(result.meshes[0]?.normals?.length).toBe(18);
  });

  it('returns unique transferable buffers without cloning geometry again', () => {
    const result = parseModelInWorker(
      'obj',
      'v 0 0 0\\nv 1 0 0\\nv 0 1 0\\nf 1 2 3\\n'
    );
    const transferables = getWorkerTransferables(result);
    expect(transferables).toContain(result.meshes[0]?.positions.buffer);
    expect(new Set(transferables).size).toBe(transferables.length);
  });

  it('reports validation, parsing and serialization stages in order', () => {
    const stages: string[] = [];
    parseModelInWorker(
      'obj',
      'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n',
      (stage) => stages.push(stage)
    );
    expect(stages).toEqual(['validating', 'parsing', 'serializing']);
  });

  it('parses binary STL into transferable mesh geometry', () => {
    const result = parseModelInWorker('stl', createBinaryStl());
    expect(result.meshes).toHaveLength(1);
    expect(result.meshes[0]?.positions.length).toBe(9);
    expect(result.meshes[0]?.normals?.length).toBe(9);
  });

  it('rejects malformed OBJ before allocating parsed geometry', () => {
    expect(() => parseModelInWorker('obj', 'v 0 0 0\nf 1 2 3\n')).toThrow(/safe import limits|renderable mesh|non-finite geometry/i);
  });

  it('rejects a mismatched worker payload type', () => {
    expect(() => parseModelInWorker('obj', new ArrayBuffer(8))).toThrow(/invalid text payload/i);
    expect(() => parseModelInWorker('stl', 'solid empty')).toThrow(/invalid binary payload/i);
  });
});
