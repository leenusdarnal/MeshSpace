export interface GltfBufferRangeDocument {
  buffers?: Array<{
    byteLength?: number;
    extensions?: {
      KHR_meshopt_compression?: { fallback?: boolean };
      EXT_meshopt_compression?: { fallback?: boolean };
    };
  }>;
  bufferViews?: Array<{
    buffer?: number;
    byteOffset?: number;
    byteLength?: number;
    byteStride?: number;
    extensions?: {
      KHR_meshopt_compression?: {
        buffer?: number;
        byteOffset?: number;
        byteLength?: number;
        byteStride?: number;
        count?: number;
        mode?: string;
        filter?: string;
      };
      EXT_meshopt_compression?: {
        buffer?: number;
        byteOffset?: number;
        byteLength?: number;
        byteStride?: number;
        count?: number;
        mode?: string;
        filter?: string;
      };
    };
  }>;
  accessors?: Array<{
    bufferView?: number;
    byteOffset?: number;
    count?: number;
    componentType?: number;
    type?: string;
    normalized?: boolean;
    min?: unknown[];
    max?: unknown[];
    sparse?: {
      count?: number;
      indices?: { bufferView?: number; byteOffset?: number; componentType?: number };
      values?: { bufferView?: number; byteOffset?: number };
    };
  }>;
  meshes?: Array<{
    primitives?: Array<{
      attributes?: Record<string, number>;
      indices?: number;
      mode?: number;
    }>;
  }>;
}

const COMPONENT_BYTES: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4
};

const TYPE_SHAPES: Record<string, { rows: number; columns: number }> = {
  SCALAR: { rows: 1, columns: 1 },
  VEC2: { rows: 2, columns: 1 },
  VEC3: { rows: 3, columns: 1 },
  VEC4: { rows: 4, columns: 1 },
  MAT2: { rows: 2, columns: 2 },
  MAT3: { rows: 3, columns: 3 },
  MAT4: { rows: 4, columns: 4 }
};

function isSafeIndex(value: unknown, length: number): value is number {
  return Number.isSafeInteger(value) && typeof value === 'number' && value >= 0 && value < length;
}

function isSafeNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === 'number' && value >= 0;
}

function invalidRange(): Error {
  return new Error('This model contains invalid or out-of-bounds embedded buffer range metadata.');
}

function componentRange(componentType: number): { min: number; max: number } | undefined {
  switch (componentType) {
    case 5120: return { min: -128, max: 127 };
    case 5121: return { min: 0, max: 255 };
    case 5122: return { min: -32768, max: 32767 };
    case 5123: return { min: 0, max: 65535 };
    case 5125: return { min: 0, max: 4294967295 };
    case 5126: return undefined;
    default: throw invalidRange();
  }
}

function validateAccessorBounds(
  accessor: NonNullable<GltfBufferRangeDocument['accessors']>[number],
  componentType: number,
  type: string
): void {
  const shape = TYPE_SHAPES[type];
  if (!shape) throw invalidRange();
  const componentCount = shape.rows * shape.columns;
  const declaredRange = componentRange(componentType);

  for (const bound of [accessor.min, accessor.max]) {
    if (bound === undefined) continue;
    if (
      !Array.isArray(bound) ||
      bound.length !== componentCount ||
      bound.some((value) =>
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        (declaredRange !== undefined &&
          (!Number.isInteger(value) ||
            value < declaredRange.min ||
            value > declaredRange.max))
      )
    ) {
      throw new Error('This model contains invalid glTF accessor min/max metadata.');
    }
  }

  if (accessor.min !== undefined && accessor.max !== undefined) {
    for (let index = 0; index < componentCount; index += 1) {
      if ((accessor.min[index] as number) > (accessor.max[index] as number)) {
        throw new Error('This model contains inverted glTF accessor min/max bounds.');
      }
    }
  }
}

function accessorElementByteLength(componentBytes: number, type: string): number {
  const shape = TYPE_SHAPES[type];
  if (!shape) throw invalidRange();

  // glTF matrix columns are individually aligned to four-byte boundaries.
  const columnBytes = shape.rows * componentBytes;
  const alignedColumnBytes = type.startsWith('MAT')
    ? Math.ceil(columnBytes / 4) * 4
    : columnBytes;
  const byteLength = alignedColumnBytes * shape.columns;
  if (!Number.isSafeInteger(byteLength)) throw invalidRange();
  return byteLength;
}

export function validateGltfBufferRanges(document: GltfBufferRangeDocument): void {
  const buffers = document.buffers ?? [];
  const bufferViews = document.bufferViews ?? [];
  const accessors = document.accessors ?? [];

  const fallbackBufferExtensions = new Map<
    number,
    'KHR_meshopt_compression' | 'EXT_meshopt_compression'
  >();

  for (const [index, buffer] of buffers.entries()) {
    const khr = buffer.extensions?.KHR_meshopt_compression;
    const ext = buffer.extensions?.EXT_meshopt_compression;
    if (khr && ext) throw invalidRange();

    const extensions = [
      ['KHR_meshopt_compression', khr],
      ['EXT_meshopt_compression', ext]
    ] as const;

    for (const [name, extension] of extensions) {
      if (!extension) continue;
      if (extension.fallback !== undefined && typeof extension.fallback !== 'boolean') {
        throw invalidRange();
      }
      if (extension.fallback === true) fallbackBufferExtensions.set(index, name);
    }
  }

  for (const bufferView of bufferViews) {
    const bufferIndex = bufferView.buffer;
    if (!isSafeIndex(bufferIndex, buffers.length)) throw invalidRange();

    const bufferLength = buffers[bufferIndex]?.byteLength;
    const viewOffset = bufferView.byteOffset === undefined ? 0 : bufferView.byteOffset;
    const viewLength = bufferView.byteLength;
    const viewEnd = viewOffset + (viewLength ?? 0);

    if (
      !isSafeNonNegativeInteger(bufferLength) ||
      !isSafeNonNegativeInteger(viewOffset) ||
      !isSafeNonNegativeInteger(viewLength) ||
      viewLength === 0 ||
      !Number.isSafeInteger(viewEnd) ||
      viewEnd > bufferLength
    ) {
      throw invalidRange();
    }

    const stride = bufferView.byteStride;
    if (
      stride !== undefined &&
      (!Number.isSafeInteger(stride) || stride < 4 || stride > 252 || stride % 4 !== 0)
    ) {
      throw invalidRange();
    }

    const khrMeshopt = bufferView.extensions?.KHR_meshopt_compression;
    const extMeshopt = bufferView.extensions?.EXT_meshopt_compression;
    if (khrMeshopt && extMeshopt) throw invalidRange();

    const meshopt = khrMeshopt ?? extMeshopt;
    if (meshopt) {
      const compressedBufferIndex = meshopt.buffer;
      const compressedBufferLength = isSafeIndex(compressedBufferIndex, buffers.length)
        ? buffers[compressedBufferIndex]?.byteLength
        : undefined;
      const compressedOffset = meshopt.byteOffset ?? 0;
      const compressedLength = meshopt.byteLength;
      const compressedStride = meshopt.byteStride;
      const compressedCount = meshopt.count;
      const compressedEnd = compressedOffset + (compressedLength ?? 0);
      const mode = meshopt.mode;
      const filter = meshopt.filter ?? 'NONE';

      if (
        !isSafeNonNegativeInteger(compressedBufferLength) ||
        !isSafeNonNegativeInteger(compressedOffset) ||
        !isSafeNonNegativeInteger(compressedLength) ||
        compressedLength < 1 ||
        !Number.isSafeInteger(compressedEnd) ||
        compressedEnd > compressedBufferLength ||
        !isSafeNonNegativeInteger(compressedStride) ||
        compressedStride < 2 ||
        compressedStride > 256 ||
        !isSafeNonNegativeInteger(compressedCount) ||
        compressedCount < 1 ||
        !Number.isSafeInteger(compressedStride * compressedCount) ||
        compressedStride * compressedCount !== viewLength ||
        (stride !== undefined && stride !== compressedStride) ||
        !['ATTRIBUTES', 'TRIANGLES', 'INDICES'].includes(mode ?? '') ||
        !['NONE', 'OCTAHEDRAL', 'QUATERNION', 'EXPONENTIAL', ...(khrMeshopt ? ['COLOR'] : [])].includes(filter)
      ) {
        throw invalidRange();
      }

      if (
        (mode === 'ATTRIBUTES' && (compressedStride < 4 || compressedStride % 4 !== 0)) ||
        (mode === 'TRIANGLES' && compressedCount % 3 !== 0) ||
        ((mode === 'TRIANGLES' || mode === 'INDICES') &&
          (![2, 4].includes(compressedStride) || filter !== 'NONE')) ||
        (filter === 'OCTAHEDRAL' && ![4, 8].includes(compressedStride)) ||
        (filter === 'QUATERNION' && compressedStride !== 8) ||
        (filter === 'EXPONENTIAL' && compressedStride % 4 !== 0) ||
        (filter === 'COLOR' && ![4, 8].includes(compressedStride)) ||
        (filter !== 'NONE' && mode !== 'ATTRIBUTES')
      ) {
        throw invalidRange();
      }
    }
  }

  // The EXT/KHR specifications reserve a tagged fallback buffer for the
  // uncompressed data referenced by bufferViews using that same extension.
  // It must never be consumed as a compressed source buffer.
  for (const [fallbackIndex, extensionName] of fallbackBufferExtensions) {
    const referencedByUncompressedOrOtherView = bufferViews.some(
      (view) => view.buffer === fallbackIndex && view.extensions?.[extensionName] === undefined
    );
    const referencedAsCompressedSource = bufferViews.some(
      (view) =>
        view.extensions?.KHR_meshopt_compression?.buffer === fallbackIndex ||
        view.extensions?.EXT_meshopt_compression?.buffer === fallbackIndex
    );

    if (referencedByUncompressedOrOtherView || referencedAsCompressedSource) {
      throw invalidRange();
    }
  }

  const validateViewPayload = (
    viewIndex: number | undefined,
    byteOffset: number | undefined,
    byteLength: number,
    alignment: number,
    componentAlignment: number,
    allowStride: boolean
  ): void => {
    if (!isSafeIndex(viewIndex, bufferViews.length)) throw invalidRange();
    const view = bufferViews[viewIndex];
    if (!view) throw invalidRange();

    const offset = byteOffset === undefined ? 0 : byteOffset;
    const viewOffset = view.byteOffset === undefined ? 0 : view.byteOffset;
    if (
      !isSafeNonNegativeInteger(offset) ||
      !Number.isSafeInteger(offset + byteLength) ||
      offset + byteLength > (view.byteLength ?? 0) ||
      (view.byteStride !== undefined && !allowStride) ||
      viewOffset % componentAlignment !== 0 ||
      offset % componentAlignment !== 0 ||
      (viewOffset + offset) % alignment !== 0
    ) {
      throw invalidRange();
    }
  };

  for (const accessor of accessors) {
    const count = accessor.count;
    const componentBytes = COMPONENT_BYTES[accessor.componentType ?? -1];
    const type = accessor.type ?? '';
    const elementBytes = componentBytes === undefined
      ? undefined
      : accessorElementByteLength(componentBytes, type);
    const offset = accessor.byteOffset === undefined ? 0 : accessor.byteOffset;

    if (
      !Number.isSafeInteger(count) ||
      (count ?? 0) < 1 ||
      componentBytes === undefined ||
      elementBytes === undefined ||
      !isSafeNonNegativeInteger(offset)
    ) {
      throw invalidRange();
    }
    validateAccessorBounds(accessor, accessor.componentType!, type);

    if (accessor.bufferView !== undefined) {
      if (!isSafeIndex(accessor.bufferView, bufferViews.length)) throw invalidRange();
      const view = bufferViews[accessor.bufferView];
      if (!view) throw invalidRange();
      const stride = view.byteStride ?? elementBytes;
      const alignment = type.startsWith('MAT') ? 4 : componentBytes;
      const payloadLength = (count! - 1) * stride + elementBytes;
      if (!Number.isSafeInteger(payloadLength) || stride < elementBytes || stride % componentBytes !== 0) {
        throw invalidRange();
      }
      validateViewPayload(
        accessor.bufferView,
        offset,
        payloadLength,
        alignment,
        componentBytes,
        true
      );
    } else if (accessor.byteOffset !== undefined) {
      throw invalidRange();
    }

    const sparse = accessor.sparse;
    if (sparse !== undefined) {
      const sparseCount = sparse.count;
      const indices = sparse.indices;
      const values = sparse.values;
      const indexBytes = COMPONENT_BYTES[indices?.componentType ?? -1];
      if (
        !Number.isSafeInteger(sparseCount) ||
        (sparseCount ?? 0) < 1 ||
        (sparseCount ?? 0) > count! ||
        ![5121, 5123, 5125].includes(indices?.componentType ?? -1) ||
        !indices ||
        !values
      ) {
        throw invalidRange();
      }

      validateViewPayload(
        indices.bufferView,
        indices.byteOffset,
        sparseCount! * indexBytes!,
        indexBytes!,
        indexBytes!,
        false
      );
      const valueAlignment = type.startsWith('MAT') ? 4 : componentBytes;
      validateViewPayload(
        values.bufferView,
        values.byteOffset,
        sparseCount! * elementBytes,
        valueAlignment,
        componentBytes,
        false
      );
    }
  }

  const indexAccessorIndices = new Set<number>();
  for (const mesh of document.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      const attributes = primitive.attributes ?? {};
      const attributeIndices = Object.values(attributes);
      const accessorIndices = [
        ...attributeIndices,
        ...(primitive.indices === undefined ? [] : [primitive.indices])
      ];
      if (
        attributeIndices.length === 0 ||
        accessorIndices.some((index) => !isSafeIndex(index, accessors.length))
      ) {
        throw invalidRange();
      }

      const attributeAccessors = attributeIndices.map((index) => accessors[index]);
      const vertexCount = attributeAccessors[0]?.count;
      if (
        !isSafeNonNegativeInteger(vertexCount) ||
        attributeAccessors.some((accessor) => accessor?.count !== vertexCount)
      ) {
        throw invalidRange();
      }

      const positionIndex = attributes.POSITION;
      if (positionIndex !== undefined) {
        const positionAccessor = accessors[positionIndex];
        if (
          positionAccessor?.type !== 'VEC3' ||
          positionAccessor.componentType !== 5126
        ) {
          throw invalidRange();
        }
      }

      if (primitive.indices !== undefined) {
        const indexAccessor = accessors[primitive.indices];
        const indexView = indexAccessor?.bufferView === undefined
          ? undefined
          : bufferViews[indexAccessor.bufferView];
        if (
          indexAccessor?.type !== 'SCALAR' ||
          ![5121, 5123, 5125].includes(indexAccessor.componentType ?? -1) ||
          indexAccessor.normalized === true ||
          indexView?.byteStride !== undefined
        ) {
          throw invalidRange();
        }
        indexAccessorIndices.add(primitive.indices);
      }

      const mode = primitive.mode ?? 4;
      const drawCount = primitive.indices === undefined
        ? vertexCount
        : accessors[primitive.indices]?.count;
      if (!Number.isSafeInteger(mode) || mode < 0 || mode > 6) throw invalidRange();

      const validDrawCount = (() => {
        switch (mode) {
          case 0:
            return drawCount !== undefined && drawCount >= 1;
          case 1:
            return drawCount !== undefined && drawCount >= 2 && drawCount % 2 === 0;
          case 2:
          case 3:
            return drawCount !== undefined && drawCount >= 2;
          case 4:
            return drawCount !== undefined && drawCount >= 3 && drawCount % 3 === 0;
          case 5:
          case 6:
            return drawCount !== undefined && drawCount >= 3;
          default:
            return false;
        }
      })();
      if (!validDrawCount) throw invalidRange();
    }
  }

  if (
    accessors.some((accessor, index) =>
      accessor.componentType === 5125 && !indexAccessorIndices.has(index)
    )
  ) {
    throw invalidRange();
  }
}
export type GltfBufferRangeReader = (
  bufferIndex: number,
  start: number,
  end: number
) => Uint8Array | undefined;

/**
 * Validate sparse accessor indices against the decoded accessor count.
 * The reader must return only the requested byte range from an embedded buffer.
 */
export function validateGltfSparseIndexValues(
  document: GltfBufferRangeDocument,
  readBufferRange: GltfBufferRangeReader
): void {
  const bufferViews = document.bufferViews ?? [];
  const accessors = document.accessors ?? [];

  for (const accessor of accessors) {
    const sparse = accessor.sparse;
    if (!sparse) continue;

    const indices = sparse.indices;
    const view = indices?.bufferView === undefined
      ? undefined
      : bufferViews[indices.bufferView];
    const componentType = indices?.componentType;
    const componentBytes = COMPONENT_BYTES[componentType ?? -1];
    const sparseCount = sparse.count;
    const accessorCount = accessor.count;
    const viewOffset = view?.byteOffset === undefined ? 0 : view.byteOffset;
    const indexOffset = indices?.byteOffset === undefined ? 0 : indices.byteOffset;
    const byteLength = (sparseCount ?? 0) * (componentBytes ?? 0);
    const start = viewOffset + indexOffset;
    const end = start + byteLength;
    const bufferIndex = view?.buffer;

    if (
      !view ||
      !isSafeIndex(bufferIndex, document.buffers?.length ?? 0) ||
      ![5121, 5123, 5125].includes(componentType ?? -1) ||
      !isSafeNonNegativeInteger(sparseCount) ||
      sparseCount < 1 ||
      !isSafeNonNegativeInteger(accessorCount) ||
      accessorCount < 1 ||
      sparseCount > accessorCount ||
      !isSafeNonNegativeInteger(viewOffset) ||
      !isSafeNonNegativeInteger(indexOffset) ||
      !isSafeNonNegativeInteger(start) ||
      !Number.isSafeInteger(end) ||
      !isSafeNonNegativeInteger(byteLength) ||
      byteLength === 0
    ) {
      throw new Error('This model contains invalid sparse accessor index data.');
    }

    const bytes = readBufferRange(bufferIndex, start, end);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== byteLength) {
      throw new Error('This model contains unavailable or truncated sparse accessor index data.');
    }

    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let previousIndex = -1;
    for (let index = 0; index < sparseCount!; index += 1) {
      const byteOffset = index * componentBytes!;
      let value: number;

      if (componentType === 5121) {
        value = data.getUint8(byteOffset);
      } else if (componentType === 5123) {
        value = data.getUint16(byteOffset, true);
      } else if (componentType === 5125) {
        value = data.getUint32(byteOffset, true);
      } else {
        throw new Error('This model contains an unsupported sparse accessor index type.');
      }

      if (value <= previousIndex || value >= (accessor.count ?? 0)) {
        throw new Error('This model contains sparse accessor indices that are out of range or not strictly increasing.');
      }
      previousIndex = value;
    }
  }
}



/**
 * Validate primitive index values against the POSITION accessor count.
 *
 * The accessor is streamed from bounded embedded byte ranges instead of being
 * expanded into a JavaScript number array. This keeps preflight memory bounded
 * for large but otherwise valid index buffers.
 */
export function validateGltfPrimitiveIndexValues(
  document: GltfBufferRangeDocument,
  readBufferRange: GltfBufferRangeReader
): void {
  const bufferViews = document.bufferViews ?? [];
  const accessors = document.accessors ?? [];

  const readUnsignedValue = (
    view: DataView,
    index: number,
    componentType: number
  ): number => {
    const offset = index * COMPONENT_BYTES[componentType]!;
    if (componentType === 5121) return view.getUint8(offset);
    if (componentType === 5123) return view.getUint16(offset, true);
    return view.getUint32(offset, true);
  };

  const readRange = (
    bufferIndex: number,
    start: number,
    byteLength: number,
    description: string
  ): DataView => {
    const bytes = readBufferRange(bufferIndex, start, start + byteLength);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== byteLength) {
      throw new Error(`This model contains unavailable or truncated ${description} data.`);
    }
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  };

  const validateAccessor = (accessorIndex: number, vertexCount: number): void => {
    const accessor = accessors[accessorIndex];
    if (
      !accessor ||
      accessor.type !== 'SCALAR' ||
      ![5121, 5123, 5125].includes(accessor.componentType ?? -1) ||
      accessor.normalized === true ||
      !isSafeNonNegativeInteger(accessor.count) ||
      accessor.count < 1
    ) {
      throw invalidRange();
    }

    const componentType = accessor.componentType!;
    const componentBytes = COMPONENT_BYTES[componentType]!;
    let baseView: DataView | undefined;

    if (accessor.bufferView !== undefined) {
      const bufferView = bufferViews[accessor.bufferView];
      if (!bufferView || bufferView.buffer === undefined) throw invalidRange();
      const start = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
      baseView = readRange(
        bufferView.buffer,
        start,
        accessor.count * componentBytes,
        'primitive index'
      );
    }

    const sparse = accessor.sparse;
    let sparseIndexView: DataView | undefined;
    let sparseValueView: DataView | undefined;
    let sparseIndexType: number | undefined;
    let sparseCount = 0;

    if (sparse) {
      const indexView = sparse.indices?.bufferView === undefined
        ? undefined
        : bufferViews[sparse.indices.bufferView];
      const valueView = sparse.values?.bufferView === undefined
        ? undefined
        : bufferViews[sparse.values.bufferView];
      sparseCount = sparse.count ?? 0;
      sparseIndexType = sparse.indices?.componentType;

      if (
        !indexView ||
        indexView.buffer === undefined ||
        !valueView ||
        valueView.buffer === undefined ||
        !isSafeNonNegativeInteger(sparseCount) ||
        sparseCount < 1 ||
        ![5121, 5123, 5125].includes(sparseIndexType ?? -1)
      ) {
        throw invalidRange();
      }

      const sparseIndexStart =
        (indexView.byteOffset ?? 0) + (sparse.indices!.byteOffset ?? 0);
      sparseIndexView = readRange(
        indexView.buffer,
        sparseIndexStart,
        sparseCount * COMPONENT_BYTES[sparseIndexType!]!,
        'sparse accessor index'
      );

      const sparseValueStart =
        (valueView.byteOffset ?? 0) + (sparse.values!.byteOffset ?? 0);
      sparseValueView = readRange(
        valueView.buffer,
        sparseValueStart,
        sparseCount * componentBytes,
        'sparse accessor value'
      );
    }

    let sparseCursor = 0;
    let previousSparseIndex = -1;

    for (let index = 0; index < accessor.count; index += 1) {
      let value = baseView
        ? readUnsignedValue(baseView, index, componentType)
        : 0;

      if (sparseIndexView && sparseValueView && sparseIndexType !== undefined) {
        if (sparseCursor < sparseCount) {
          const target = readUnsignedValue(
            sparseIndexView,
            sparseCursor,
            sparseIndexType
          );
          if (
            target <= previousSparseIndex ||
            target < index ||
            target >= accessor.count
          ) {
            throw invalidRange();
          }
          if (target === index) {
            value = readUnsignedValue(sparseValueView, sparseCursor, componentType);
            previousSparseIndex = target;
            sparseCursor += 1;
          }
        }
      }

      if (value >= vertexCount) {
        throw new Error(
          'This model contains primitive indices that reference vertices outside the POSITION accessor.'
        );
      }
    }

    if (sparseCursor !== sparseCount) throw invalidRange();
  };

  for (const mesh of document.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      if (primitive.indices === undefined) continue;
      const positionIndex = primitive.attributes?.POSITION;
      const vertexCount =
        positionIndex === undefined ? undefined : accessors[positionIndex]?.count;
      if (!isSafeNonNegativeInteger(vertexCount) || vertexCount < 1) {
        throw invalidRange();
      }
      validateAccessor(primitive.indices, vertexCount);
    }
  }
}
