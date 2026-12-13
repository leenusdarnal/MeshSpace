import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validateCatalog } from './validate-model-catalog.mjs';

function makeGlb(document = { asset: { version: '2.0' } }) {
  const json = Buffer.from(JSON.stringify(document));
  const paddedLength = Math.ceil(json.length / 4) * 4;
  const padded = Buffer.alloc(paddedLength, 0x20);
  json.copy(padded);
  const result = Buffer.alloc(20 + paddedLength);
  result.writeUInt32LE(0x46546c67, 0);
  result.writeUInt32LE(2, 4);
  result.writeUInt32LE(result.length, 8);
  result.writeUInt32LE(paddedLength, 12);
  result.writeUInt32LE(0x4e4f534a, 16);
  padded.copy(result, 20);
  return result;
}

async function fixture(t, models = []) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'meshspace-catalog-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'static/models'), { recursive: true });
  await writeFile(path.join(root, 'static/models/catalog.json'), JSON.stringify({
    schemaVersion: 1,
    models
  }));
  return root;
}

function entry(overrides = {}) {
  return {
    id: 'sample-cube',
    name: 'Sample Cube',
    description: 'A small neutral example model.',
    category: 'objects',
    format: 'glb',
    assetPath: 'static/models/sample-cube/model.glb',
    byteSize: 0,
    sourceUrl: 'https://example.org/sample-cube',
    creator: 'Example Creator',
    license: 'CC0-1.0',
    attribution: 'Created by Example Creator; CC0 1.0.',
    ...overrides
  };
}

async function writeAsset(root, model, bytes = makeGlb()) {
  const assetPath = path.join(root, model.assetPath);
  await mkdir(path.dirname(assetPath), { recursive: true });
  await writeFile(assetPath, bytes);
  return bytes.length;
}

test('accepts an empty versioned catalog', async (t) => {
  const root = await fixture(t);
  assert.deepEqual(await validateCatalog(root), { count: 0 });
});

test('accepts a self-contained GLB with complete attribution', async (t) => {
  const model = entry();
  const root = await fixture(t, [model]);
  const size = await writeAsset(root, model);
  model.byteSize = size;
  await writeFile(path.join(root, 'static/models/catalog.json'), JSON.stringify({
    schemaVersion: 1,
    models: [model]
  }));
  assert.deepEqual(await validateCatalog(root), { count: 1 });
});

test('rejects duplicate preset ids', async (t) => {
  const model = entry();
  const root = await fixture(t);
  const size = await writeAsset(root, model);
  model.byteSize = size;
  await writeFile(path.join(root, 'static/models/catalog.json'), JSON.stringify({
    schemaVersion: 1,
    models: [model, { ...model }]
  }));
  await assert.rejects(validateCatalog(root), /duplicate model id/);
});

test('rejects missing licence and attribution fields', async (t) => {
  const model = entry();
  delete model.attribution;
  const root = await fixture(t, [model]);
  await assert.rejects(validateCatalog(root), /missing attribution/);
});

test('rejects external buffer and image resources in GLB metadata', async (t) => {
  for (const document of [
    { asset: { version: '2.0' }, buffers: [{ uri: 'https://example.org/model.bin' }] },
    { asset: { version: '2.0' }, images: [{ uri: '../texture.png' }] }
  ]) {
    const model = entry();
    const root = await fixture(t, [model]);
    const size = await writeAsset(root, model, makeGlb(document));
    model.byteSize = size;
    await writeFile(path.join(root, 'static/models/catalog.json'), JSON.stringify({
      schemaVersion: 1,
      models: [model]
    }));
    await assert.rejects(validateCatalog(root), /self-contained/);
  }
});

test('rejects a manifest path that does not match its stable slug', async (t) => {
  const model = entry({ assetPath: 'static/models/other/model.glb', byteSize: 1 });
  const root = await fixture(t, [model]);
  await assert.rejects(validateCatalog(root), /assetPath must be/);
});

test('rejects an incorrect byte size', async (t) => {
  const model = entry({ byteSize: 123 });
  const root = await fixture(t, [model]);
  await writeAsset(root, model);
  await assert.rejects(validateCatalog(root), /byteSize does not match/);
});
