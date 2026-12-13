import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const sampleCommit = 'e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea';
const sampleDirectory = 'Models/MeshoptCubeTest/glTF';
const rawBase = `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/${sampleCommit}/${sampleDirectory}`;
const outputPath = resolve(
  'node_modules/.cache/meshspace/MeshoptCubeTest.gltf'
);

const imageNames = [
  'row0.png', 'row1.png', 'row2.png', 'row3.png', 'row4.png',
  'col0.png', 'col1.png', 'col2.png', 'col3.png', 'col4.png'
];

async function fetchAsset(name) {
  const response = await fetch(`${rawBase}/${name}`);
  if (!response.ok) {
    throw new Error(
      `Could not download the pinned Khronos MeshoptCubeTest asset ${name}: HTTP ${response.status}.`
    );
  }
  return Buffer.from(await response.arrayBuffer());
}

function asDataUri(bytes, mimeType) {
  return `data:${mimeType};base64,${bytes.toString('base64')}`;
}

const documentBytes = await fetchAsset('MeshoptCubeTest.gltf');
const document = JSON.parse(documentBytes.toString('utf8'));

if (
  document.asset?.version !== '2.0' ||
  !document.extensionsUsed?.includes('KHR_meshopt_compression') ||
  !document.extensionsRequired?.includes('KHR_mesh_quantization') ||
  !Array.isArray(document.buffers) ||
  document.buffers.length !== 2
) {
  throw new Error('The pinned Khronos MeshoptCubeTest document changed unexpectedly.');
}

for (const [index, buffer] of document.buffers.entries()) {
  const name = index === 0
    ? 'MeshoptCubeTest.bin'
    : 'MeshoptCubeTestFallback.bin';
  const bytes = await fetchAsset(name);

  if (bytes.byteLength !== buffer.byteLength) {
    throw new Error(
      `The pinned Khronos MeshoptCubeTest buffer ${name} has an unexpected byte length.`
    );
  }

  buffer.uri = asDataUri(bytes, 'application/octet-stream');
}

if (!Array.isArray(document.images) || document.images.length !== imageNames.length) {
  throw new Error('The pinned Khronos MeshoptCubeTest image list changed unexpectedly.');
}

for (const image of document.images) {
  if (!imageNames.includes(image.uri)) {
    throw new Error('The pinned Khronos MeshoptCubeTest contains an unexpected image path.');
  }
  image.uri = asDataUri(await fetchAsset(image.uri), 'image/png');
}

const hasCompressedView = document.bufferViews?.some(
  (view) => view.extensions?.KHR_meshopt_compression
);
if (!hasCompressedView) {
  throw new Error('The pinned Khronos MeshoptCubeTest has no compressed buffer views.');
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(document));
process.stdout.write(
  `Prepared Khronos MeshoptCubeTest (CC0-1.0, commit ${sampleCommit}) at ${outputPath}\n`
);
