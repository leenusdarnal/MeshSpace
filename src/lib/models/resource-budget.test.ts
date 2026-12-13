import { describe, expect, it } from 'vitest';
import {
  MAX_MODEL_VERTICES,
  MAX_MODEL_PRIMITIVE_ELEMENTS,
  enforceGeometryBudget,
  estimateGltfGeometryBudget,
  estimateObjGeometryBudget,
  estimateStlGeometryBudget
} from './resource-budget';

describe('model geometry resource budgets', () => {
  it('estimates GLTF vertex and triangle counts from primitive accessors', () => {
    const budget = estimateGltfGeometryBudget({
      accessors: [
        { count: 3, componentType: 5126, type: 'VEC3' },
        { count: 3, componentType: 5123, type: 'SCALAR' }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
    });

    expect(budget).toMatchObject({
      vertexCount: 3,
      triangleCount: 1,
      primitiveCount: 1
    });
    expect(budget.estimatedBytes).toBeGreaterThan(0);
  });

  it('rejects GLTF accessors whose decoded vertex count exceeds the limit', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [
          { count: MAX_MODEL_VERTICES + 1, componentType: 5126, type: 'VEC3' },
          { count: 3, componentType: 5123, type: 'SCALAR' }
        ],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
      })
    ).toThrow(/safe import limits.*vertices/i);
  });

  it('rejects excessive total index elements, including point primitives', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [
          { count: 3, componentType: 5126, type: 'VEC3' },
          { count: Math.floor(MAX_MODEL_PRIMITIVE_ELEMENTS / 2) + 1, componentType: 5121, type: 'SCALAR' }
        ],
        meshes: [
          { primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 0 }] },
          { primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 0 }] }
        ]
      })
    ).toThrow(/safe import limits.*primitive elements/i);
  });

  it('rejects a POSITION accessor that is not a VEC3', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [{ count: 3, componentType: 5126, type: 'VEC2' }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
      })
    ).toThrow(/invalid POSITION accessor/i);
  });

  it('rejects index accessors that are not unsigned scalar indices', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [
          { count: 3, componentType: 5126, type: 'VEC3' },
          { count: 3, componentType: 5126, type: 'SCALAR' }
        ],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
      })
    ).toThrow(/invalid index accessor/i);
  });

  it('rejects sparse accessors whose replacement count exceeds the base count', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [{
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: { count: 4, indices: { componentType: 5123 } }
        }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
      })
    ).toThrow(/invalid sparse geometry metadata/i);
  });

  it('rejects sparse accessors without an explicit unsigned index component type', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [{
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: { count: 1, indices: {} }
        }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
      })
    ).toThrow(/invalid sparse geometry metadata/i);
  });

  it('rejects an accessor with a missing component type', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [{ count: 3, type: 'VEC3' }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
      })
    ).toThrow(/unsupported accessor metadata/i);
  });

  it('rejects unknown accessor component and shape metadata instead of underestimating it', () => {
    expect(() =>
      estimateGltfGeometryBudget({
        accessors: [{ count: 3, componentType: 9999, type: 'VEC3' }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
      })
    ).toThrow(/unsupported accessor metadata/i);
  });

  it('counts OBJ polygon faces as triangulated geometry', () => {
    const budget = estimateObjGeometryBudget(
      'v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n'
    );

    expect(budget).toMatchObject({
      vertexCount: 6,
      triangleCount: 2,
      primitiveCount: 1
    });
  });

  it('estimates binary STL triangles from its header', () => {
    const buffer = new ArrayBuffer(134);
    new DataView(buffer).setUint32(80, 1, true);

    expect(estimateStlGeometryBudget(buffer)).toMatchObject({
      vertexCount: 3,
      triangleCount: 1,
      primitiveCount: 1
    });
  });

  it('estimates ASCII STL triangles from facet and vertex records', () => {
    const text = [
      'solid triangle',
      'facet normal 0 0 1',
      'outer loop',
      'vertex 0 0 0',
      'vertex 1 0 0',
      'vertex 0 1 0',
      'endloop',
      'endfacet',
      'endsolid triangle'
    ].join('\n');

    expect(estimateStlGeometryBudget(new TextEncoder().encode(text).buffer)).toMatchObject({
      vertexCount: 3,
      triangleCount: 1,
      primitiveCount: 1
    });
  });

  it('rejects fractional and unsafe-integer budget values', () => {
    for (const invalid of [
      { vertexCount: 1.5, triangleCount: 0, primitiveCount: 0, estimatedBytes: 0 },
      { vertexCount: 0, triangleCount: Number.MAX_SAFE_INTEGER + 1, primitiveCount: 0, estimatedBytes: 0 },
      { vertexCount: 0, triangleCount: 0, primitiveCount: 0, estimatedBytes: 1.25 }
    ]) {
      expect(() => enforceGeometryBudget(invalid)).toThrow(/invalid geometry metadata/i);
    }
  });

  it('rejects invalid and over-limit budget values', () => {
    expect(() =>
      enforceGeometryBudget({
        vertexCount: -1,
        triangleCount: 0,
        primitiveCount: 0,
        estimatedBytes: 0
      })
    ).toThrow(/invalid geometry metadata/i);

    expect(() =>
      enforceGeometryBudget({
        vertexCount: 0,
        triangleCount: 0,
        primitiveCount: 0,
        estimatedBytes: Number.POSITIVE_INFINITY
      })
    ).toThrow(/invalid geometry metadata/i);

    expect(() =>
      enforceGeometryBudget({
        vertexCount: MAX_MODEL_VERTICES + 1,
        triangleCount: 0,
        primitiveCount: 0,
        estimatedBytes: 0
      })
    ).toThrow(/safe import limits.*vertices/i);
  });
});
