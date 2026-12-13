export const MAX_MODEL_VERTICES = 1_000_000;
export const MAX_MODEL_TRIANGLES = 1_000_000;
export const MAX_MODEL_PRIMITIVES = 5_000;
export const MAX_MODEL_PRIMITIVE_ELEMENTS = MAX_MODEL_TRIANGLES * 3;
export const MAX_ESTIMATED_GEOMETRY_BYTES = 128 * 1024 * 1024;

export interface GeometryBudget {
  vertexCount: number;
  triangleCount: number;
  primitiveCount: number;
  estimatedBytes: number;
}

type GltfAccessor = {
  count?: number;
  componentType?: number;
  type?: string;
  sparse?: {
    count?: number;
    indices?: { componentType?: number };
  };
};

type GltfPrimitive = {
  attributes?: Record<string, number>;
  indices?: number;
  mode?: number;
};

type GltfDocument = {
  accessors?: GltfAccessor[];
  meshes?: Array<{ primitives?: GltfPrimitive[] }>;
};

const COMPONENT_BYTES: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4
};

const TYPE_COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16
};

function accessorAt(accessors: GltfAccessor[], index: number | undefined): GltfAccessor {
  if (!Number.isSafeInteger(index) || (index ?? -1) < 0) {
    throw new Error('This model contains invalid geometry metadata.');
  }
  const accessor = accessors[index as number];
  if (!accessor || !Number.isSafeInteger(accessor.count) || (accessor.count ?? -1) < 0) {
    throw new Error('This model contains invalid geometry metadata.');
  }
  return accessor;
}

function accessorCount(accessors: GltfAccessor[], index: number | undefined): number {
  return accessorAt(accessors, index).count ?? 0;
}

function estimatedAccessorBytes(accessors: GltfAccessor[]): number {
  return accessors.reduce((total, accessor) => {
    const count = accessor.count;
    if (!Number.isSafeInteger(count) || (count ?? -1) < 0) {
      throw new Error('This model contains invalid geometry metadata.');
    }
    const componentBytes = accessor.componentType === undefined
      ? undefined
      : COMPONENT_BYTES[accessor.componentType];
    const components = TYPE_COMPONENTS[accessor.type ?? ''];
    if (componentBytes === undefined || components === undefined) {
      throw new Error('This model contains unsupported accessor metadata.');
    }
    const baseBytes = (count ?? 0) * componentBytes * components;
    const sparseCount = accessor.sparse?.count ?? 0;
    if (
      !Number.isSafeInteger(sparseCount) ||
      (accessor.sparse !== undefined && sparseCount < 1) ||
      sparseCount > (count ?? 0)
    ) {
      throw new Error('This model contains invalid sparse geometry metadata.');
    }
    const sparseIndexType = accessor.sparse?.indices?.componentType;
    const sparseIndexBytes = sparseIndexType === undefined
      ? undefined
      : COMPONENT_BYTES[sparseIndexType];
    if (
      accessor.sparse !== undefined &&
      (sparseIndexType === undefined ||
        ![5121, 5123, 5125].includes(sparseIndexType) ||
        sparseIndexBytes === undefined)
    ) {
      throw new Error('This model contains invalid sparse geometry metadata.');
    }
    const sparseBytes =
      sparseCount * ((sparseIndexBytes ?? 0) + componentBytes * components);
    return total + baseBytes + sparseBytes;
  }, 0);
}

/**
 * Rejects geometry whose estimated decoded CPU/GPU footprint is too large for
 * a conservative mobile-browser import budget. This is a guardrail, not an
 * exact measurement of driver allocations.
 */
export function enforceGeometryBudget(budget: GeometryBudget): GeometryBudget {
  const invalid = [
    budget.vertexCount,
    budget.triangleCount,
    budget.primitiveCount,
    budget.estimatedBytes
  ].some((value) => !Number.isSafeInteger(value) || value < 0);

  if (invalid) {
    throw new Error('This model contains invalid geometry metadata.');
  }

  const exceeded: string[] = [];
  if (budget.vertexCount > MAX_MODEL_VERTICES) {
    exceeded.push(`more than ${MAX_MODEL_VERTICES.toLocaleString()} vertices`);
  }
  if (budget.triangleCount > MAX_MODEL_TRIANGLES) {
    exceeded.push(`more than ${MAX_MODEL_TRIANGLES.toLocaleString()} triangles`);
  }
  if (budget.primitiveCount > MAX_MODEL_PRIMITIVES) {
    exceeded.push(`more than ${MAX_MODEL_PRIMITIVES.toLocaleString()} mesh parts`);
  }
  if (budget.estimatedBytes > MAX_ESTIMATED_GEOMETRY_BYTES) {
    exceeded.push('an estimated decoded geometry footprint above 128 MB');
  }

  if (exceeded.length > 0) {
    throw new Error(
      `This model exceeds MeshSpace's safe import limits: ${exceeded.join(', ')}. Reduce the model detail or split it into smaller files and try again.`
    );
  }

  return budget;
}

/** Estimates post-decompression geometry from glTF accessor and primitive metadata. */
export function estimateGltfGeometryBudget(document: GltfDocument): GeometryBudget {
  const accessors = document.accessors ?? [];
  const meshes = document.meshes ?? [];
  const positionAccessors = new Set<number>();
  let triangleCount = 0;
  let primitiveCount = 0;
  let primitiveElementCount = 0;

  for (const mesh of meshes) {
    for (const primitive of mesh.primitives ?? []) {
      primitiveCount += 1;
      const positionIndex = primitive.attributes?.POSITION;
      const positionAccessor = accessorAt(accessors, positionIndex);
      if (positionAccessor.type !== 'VEC3') {
        throw new Error('This model contains invalid POSITION accessor metadata.');
      }
      positionAccessors.add(positionIndex as number);

      const positionCount = positionAccessor.count ?? 0;
      let elementCount = positionCount;
      if (primitive.indices !== undefined) {
        const indexAccessor = accessorAt(accessors, primitive.indices);
        if (
          indexAccessor.type !== 'SCALAR' ||
          ![5121, 5123, 5125].includes(indexAccessor.componentType ?? -1)
        ) {
          throw new Error('This model contains invalid index accessor metadata.');
        }
        elementCount = indexAccessor.count ?? 0;
      }

      primitiveElementCount += elementCount;
      if (primitiveElementCount > MAX_MODEL_PRIMITIVE_ELEMENTS) {
        throw new Error(
          `This model exceeds MeshSpace's safe import limits: more than ${MAX_MODEL_PRIMITIVE_ELEMENTS.toLocaleString()} primitive elements.`
        );
      }

      switch (primitive.mode ?? 4) {
        case 4:
          triangleCount += Math.floor(elementCount / 3);
          break;
        case 5:
        case 6:
          triangleCount += Math.max(0, elementCount - 2);
          break;
        case 0:
        case 1:
        case 2:
        case 3:
          break;
        default:
          throw new Error('This model contains an unsupported glTF primitive mode.');
      }
    }
  }

  const vertexCount = [...positionAccessors].reduce(
    (total, index) => total + accessorCount(accessors, index),
    0
  );
  const accessorBytes = estimatedAccessorBytes(accessors);
  const estimatedBytes = accessorBytes * 2 + vertexCount * 24 + triangleCount * 12;

  return enforceGeometryBudget({
    vertexCount,
    triangleCount,
    primitiveCount,
    estimatedBytes
  });
}

/** Estimates the non-indexed geometry OBJLoader creates from vertex and face records. */
export function estimateObjGeometryBudget(text: string): GeometryBudget {
  let sourceVertexCount = 0;
  let triangleCount = 0;
  for (const _match of text.matchAll(/^[ \t]*v[ \t]+/gm)) sourceVertexCount += 1;

  for (const match of text.matchAll(/^[ \t]*f[ \t]+([^\r\n]+)/gm)) {
    const face = match[1]?.trim();
    if (!face) continue;
    let faceVertexCount = 0;
    for (const _token of face.matchAll(/\S+/g)) faceVertexCount += 1;
    if (faceVertexCount < 3) continue;
    triangleCount += faceVertexCount - 2;
  }

  const vertexCount = Math.max(sourceVertexCount, triangleCount * 3);
  const estimatedBytes = vertexCount * 48 + triangleCount * 12;
  const primitiveCount = triangleCount > 0 ? 1 : 0;

  return enforceGeometryBudget({
    vertexCount,
    triangleCount,
    primitiveCount,
    estimatedBytes
  });
}

/** Estimates binary or ASCII STL geometry before STLLoader allocates its buffers. */
export function estimateStlGeometryBudget(buffer: ArrayBuffer): GeometryBudget {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  if (buffer.byteLength >= 84) {
    const binaryTriangleCount = view.getUint32(80, true);
    const expectedLength = 84 + binaryTriangleCount * 50;
    if (expectedLength === buffer.byteLength) {
      const vertexCount = binaryTriangleCount * 3;
      return enforceGeometryBudget({
        vertexCount,
        triangleCount: binaryTriangleCount,
        primitiveCount: binaryTriangleCount > 0 ? 1 : 0,
        estimatedBytes: vertexCount * 48 + binaryTriangleCount * 12
      });
    }
  }

  const isWhitespace = (value: number) =>
    value === 9 || value === 10 || value === 13 || value === 32;
  const matchesWord = (offset: number, word: string): boolean => {
    if (offset > 0 && !isWhitespace(bytes[offset - 1])) return false;
    if (offset + word.length < bytes.length && !isWhitespace(bytes[offset + word.length])) {
      return false;
    }
    for (let index = 0; index < word.length; index += 1) {
      const value = bytes[offset + index] ?? 0;
      const lower = value >= 65 && value <= 90 ? value + 32 : value;
      if (lower !== word.charCodeAt(index)) return false;
    }
    return true;
  };

  let vertexRecords = 0;
  let facets = 0;
  for (let index = 0; index < bytes.length; index += 1) {
    const value = bytes[index];
    if ((value === 86 || value === 118) && matchesWord(index, 'vertex')) {
      vertexRecords += 1;
    } else if ((value === 70 || value === 102) && matchesWord(index, 'facet')) {
      let normalOffset = index + 5;
      while (normalOffset < bytes.length && isWhitespace(bytes[normalOffset] ?? 0)) {
        normalOffset += 1;
      }
      if (matchesWord(normalOffset, 'normal')) facets += 1;
    }
  }

  const triangleCount = facets || Math.floor(vertexRecords / 3);
  const vertexCount = Math.max(vertexRecords, triangleCount * 3);
  const primitiveCount = triangleCount > 0 ? 1 : 0;

  return enforceGeometryBudget({
    vertexCount,
    triangleCount,
    primitiveCount,
    estimatedBytes: vertexCount * 48 + triangleCount * 12
  });
}
