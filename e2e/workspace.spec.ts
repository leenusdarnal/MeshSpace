import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function createTriangleGlb(generator = 'MeshSpace preset test'): Buffer {
  const binary = Buffer.alloc(44);
  binary.writeUInt16LE(0, 0);
  binary.writeUInt16LE(1, 2);
  binary.writeUInt16LE(2, 4);
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  positions.forEach((value, index) => binary.writeFloatLE(value, 8 + index * 4));

  const document = {
    asset: { version: '2.0', generator },
    buffers: [{ byteLength: binary.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 6, target: 34963 },
      { buffer: 0, byteOffset: 8, byteLength: 36, target: 34962 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5123, count: 3, type: 'SCALAR', min: [0], max: [2] },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0
  };
  const json = Buffer.from(JSON.stringify(document));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const jsonChunk = Buffer.alloc(jsonLength, 0x20);
  json.copy(jsonChunk);

  const totalLength = 12 + 8 + jsonChunk.length + 8 + binary.length;
  const glb = Buffer.alloc(totalLength);
  glb.writeUInt32LE(0x46546c67, 0);
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(totalLength, 8);
  glb.writeUInt32LE(jsonChunk.length, 12);
  glb.writeUInt32LE(0x4e4f534a, 16);
  jsonChunk.copy(glb, 20);
  const binaryHeader = 20 + jsonChunk.length;
  glb.writeUInt32LE(binary.length, binaryHeader);
  glb.writeUInt32LE(0x004e4942, binaryHeader + 4);
  binary.copy(glb, binaryHeader + 8);
  return glb;
}

function createMultiMeshGlb(meshCount = 7): Buffer {
  const single = createTriangleGlb('MeshSpace multi-part inspector fixture');
  const jsonLength = single.readUInt32LE(12);
  const json = JSON.parse(single.subarray(20, 20 + jsonLength).toString().trim()) as {
    nodes: Array<Record<string, unknown>>;
    scenes: Array<{ nodes: number[] }>;
  };
  json.nodes = Array.from({ length: meshCount }, (_, index) => ({
    name: `Mesh part ${index + 1}`,
    mesh: 0,
    translation: [index * 1.5, 0, 0]
  }));
  json.scenes = [{ nodes: json.nodes.map((_, index) => index) }];
  const binaryHeader = 20 + jsonLength;
  const binaryLength = single.readUInt32LE(binaryHeader);
  const binary = single.subarray(binaryHeader + 8, binaryHeader + 8 + binaryLength);
  const jsonBytes = Buffer.from(JSON.stringify(json));
  const paddedJsonLength = Math.ceil(jsonBytes.length / 4) * 4;
  const jsonChunk = Buffer.alloc(paddedJsonLength, 0x20);
  jsonBytes.copy(jsonChunk);
  const totalLength = 12 + 8 + jsonChunk.length + 8 + binary.length;
  const glb = Buffer.alloc(totalLength);
  glb.writeUInt32LE(0x46546c67, 0);
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(totalLength, 8);
  glb.writeUInt32LE(jsonChunk.length, 12);
  glb.writeUInt32LE(0x4e4f534a, 16);
  jsonChunk.copy(glb, 20);
  const outputBinaryHeader = 20 + jsonChunk.length;
  glb.writeUInt32LE(binary.length, outputBinaryHeader);
  glb.writeUInt32LE(0x004e4942, outputBinaryHeader + 4);
  binary.copy(glb, outputBinaryHeader + 8);
  return glb;
}

function presetManifest(byteSize: number) {
  return {
    schemaVersion: 1,
    models: [{
      id: 'sample-cube',
      name: 'Catalog Cube',
      description: 'A small independently reviewed public model.',
      category: 'objects',
      format: 'glb',
      assetPath: 'static/models/sample-cube/model.glb',
      byteSize,
      sourceUrl: 'https://example.org/sample-cube',
      creator: 'Example Creator',
      license: 'CC0-1.0',
      attribution: 'Created by Example Creator under CC0 1.0.'
    }]
  };
}


async function openMyModelsPanel(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'My models', exact: true }).click();
}
async function openInspectPanel(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Inspect', exact: true }).click();
}
async function openExplorePanel(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
}
function getColorContrastRatio(foreground: string, background: string) {
  const luminance = (value: string) => {
    const channels = value.match(/[\d.]+/g)?.map(Number);
    if (!channels || channels.length < 3) throw new Error(`Unable to parse CSS color: ${value}`);
    const linear = channels.slice(0, 3).map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

async function getTextContrastRatio(locator: import('@playwright/test').Locator) {
  return locator.evaluate((element) => {
    type Rgba = { r: number; g: number; b: number; a: number };
    const parseColor = (value: string): Rgba | null => {
      const channels = value.match(/[\d.]+/g)?.map(Number);
      if (!channels || channels.length < 3) return null;
      return {
        r: channels[0],
        g: channels[1],
        b: channels[2],
        a: channels[3] ?? 1
      };
    };
    const composite = (foreground: Rgba, background: Rgba): Rgba => ({
      r: foreground.r * foreground.a + background.r * (1 - foreground.a),
      g: foreground.g * foreground.a + background.g * (1 - foreground.a),
      b: foreground.b * foreground.a + background.b * (1 - foreground.a),
      a: 1
    });
    const luminance = (color: Rgba) => {
      const linear = [color.r, color.g, color.b].map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };

    let background: Rgba = { r: 255, g: 255, b: 255, a: 1 };
    const ancestors: Element[] = [];
    for (let current: Element | null = element; current; current = current.parentElement) {
      ancestors.push(current);
    }
    for (const ancestor of ancestors.reverse()) {
      const layer = parseColor(getComputedStyle(ancestor).backgroundColor);
      if (layer && layer.a > 0) background = composite(layer, background);
    }

    const foreground = parseColor(getComputedStyle(element).color);
    if (!foreground) throw new Error('Unable to read the action text color.');
    const foregroundLuminance = luminance(foreground);
    const backgroundLuminance = luminance(background);
    return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
      (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
  });
}

test.describe('MeshSpace workspace', () => {
  test('provides a keyboard skip link to the main workspace', async ({ page }) => {
    await page.goto('./');

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toHaveAttribute('href', '#home');
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveCSS('outline-style', 'solid');

    const main = page.locator('main#home');
    await expect(main).toHaveAttribute('tabindex', '-1');
    await skipLink.press('Enter');
    await expect(main).toBeFocused();
  });

  test('keeps the skip link visible and in-bounds on a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('./');

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toHaveAttribute('href', '#home');
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    const bounds = await skipLink.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(320);
    expect(bounds.width).toBeGreaterThan(0);

    await skipLink.press('Enter');
    await expect(page.locator('main#home')).toBeFocused();
  });

  test('keeps compact header actions in-bounds at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('./');

    const header = page.locator('.meshspace-header');
    const actions = page.locator('.meshspace-header-actions');
    const bounds = await header.evaluate((element) => {
      const headerRect = element.getBoundingClientRect();
      const children = Array.from(element.querySelectorAll('.meshspace-header-actions > *'));
      return {
        headerLeft: headerRect.left,
        headerRight: headerRect.right,
        headerHeight: headerRect.height,
        children: children.map((child) => {
          const rect = child.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        })
      };
    });

    await expect(actions).toBeVisible();
    expect(bounds.headerHeight).toBeGreaterThan(65);
    expect(bounds.children.length).toBeGreaterThan(1);
    for (const child of bounds.children) {
      expect(child.left).toBeGreaterThanOrEqual(bounds.headerLeft);
      expect(child.right).toBeLessThanOrEqual(bounds.headerRight);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('shows a visible keyboard focus indicator on the 3D canvas', async ({ page }) => {
    await page.goto('./');

    const canvas = page.locator('.meshspace-canvas canvas');
    await expect(canvas).toHaveAttribute('tabindex', '0');
    await canvas.focus();
    await expect(canvas).toBeFocused();
    await expect(canvas).toHaveCSS('outline-style', 'solid');
    await expect(canvas).toHaveCSS('outline-width', '2px');
    await expect(canvas).toHaveCSS('outline-color', 'rgb(196, 181, 253)');
  });

  test('switches appearance and remembers the selected theme', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');

    const themeToggle = page.getByRole('button', { name: 'Choose appearance' });
    await expect(themeToggle).toBeVisible();
    const themeBounds = await themeToggle.boundingBox();
    expect(themeBounds?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(themeBounds?.height ?? 0).toBeGreaterThanOrEqual(44);
    await themeToggle.click();
    for (const label of ['System', 'Light', 'Dark']) {
      const bounds = await page.getByRole('button', { name: label, exact: true }).boundingBox();
      expect(bounds?.height ?? 0, `${label} appearance touch target`).toBeGreaterThanOrEqual(44);
    }
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');
    await expect(themeToggle).toHaveAttribute('title', 'Appearance: Light');
    await page.screenshot({
      path: testInfo.outputPath('responsive-light-theme-390.png'),
      animations: 'disabled'
    });
    await themeToggle.click();
    await page.screenshot({
      path: testInfo.outputPath('responsive-appearance-menu-390.png'),
      animations: 'disabled'
    });
    await themeToggle.click();
    expect(await page.evaluate(() => localStorage.getItem('meshspace-theme'))).toBe('light');

    await page.reload();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('meshspace-theme'))).toBe('dark');

    const headerWidth = await page.locator('.meshspace-header').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth
    }));
    expect(headerWidth.scrollWidth).toBeLessThanOrEqual(headerWidth.clientWidth);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });

  test('follows the operating-system appearance until an explicit choice is made', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('./');

    const app = page.locator('.meshspace-app');
    const documentRoot = page.locator('html');
    await expect(app).toHaveAttribute('data-theme-preference', 'system');
    await expect(app).toHaveAttribute('data-theme', 'dark');
    await expect(documentRoot).toHaveAttribute('data-meshspace-theme', 'dark');

    await page.emulateMedia({ colorScheme: 'light' });
    await expect(app).toHaveAttribute('data-theme', 'light');
    await expect(documentRoot).toHaveAttribute('data-meshspace-theme', 'light');
    await page.screenshot({
      path: testInfo.outputPath('responsive-system-light-390.png'),
      animations: 'disabled'
    });

    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(app).toHaveAttribute('data-theme-preference', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(app).toHaveAttribute('data-theme', 'dark');

    const appearanceButton = page.getByRole('button', { name: 'Choose appearance' });
    await appearanceButton.click();
    const appearanceOptions = page.getByRole('group', { name: 'Appearance options' });
    await expect(appearanceOptions).toBeVisible();
    const appearanceAxe = await new AxeBuilder({ page }).include('.meshspace-appearance-control').analyze();
    expect(appearanceAxe.violations).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(appearanceButton).toHaveAttribute('aria-expanded', 'false');
    await expect(appearanceButton).toBeFocused();

    await appearanceButton.click();
    await page.locator('.meshspace-main').click({ position: { x: 5, y: 5 } });
    await expect(appearanceButton).toHaveAttribute('aria-expanded', 'false');

    await appearanceButton.click();
    await page.getByRole('button', { name: 'System', exact: true }).click();
    await expect(app).toHaveAttribute('data-theme-preference', 'system');
    await expect(app).toHaveAttribute('data-theme', 'light');
  });

  test('applies a saved appearance during the early page setup', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('meshspace-theme', 'light');
    });
    await page.goto('./');

    await expect(page.locator('html')).toHaveAttribute('data-meshspace-theme', 'light');
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme-preference', 'light');
  });

  test('keeps appearance selection usable when browser storage is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new Error('Browser storage is unavailable');
        }
      });
    });
    await page.goto('./');

    const app = page.locator('.meshspace-app');
    await expect(app).toHaveAttribute('data-theme-preference', 'system');
    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(app).toHaveAttribute('data-theme', 'light');
    await expect(app).toHaveAttribute('data-theme-preference', 'light');
  });

  test('keeps preset actions readable in the light theme', async ({ page }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await page.mouse.move(0, 0);

    const download = page.getByRole('link', { name: 'Download GLB' }).first();
    const saveOffline = page.getByRole('button', { name: 'Save offline' }).first();
    await expect(download).toBeVisible();
    await expect(saveOffline).toBeVisible();
    await expect(download).toHaveCSS('color', 'rgb(68, 57, 83)');
    await expect(download).toHaveCSS('background-color', 'rgb(248, 246, 253)');
    await expect(saveOffline).toHaveCSS('color', 'rgb(68, 57, 83)');
    await expect(saveOffline).toHaveCSS('background-color', 'rgb(248, 246, 253)');
    expect(await getTextContrastRatio(download)).toBeGreaterThanOrEqual(4.5);
    expect(await getTextContrastRatio(saveOffline)).toBeGreaterThanOrEqual(4.5);

    await saveOffline.click();
    const removeOffline = page.getByRole('button', { name: 'Remove offline' }).first();
    await expect(removeOffline).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(removeOffline).toHaveCSS('color', 'rgb(36, 88, 59)');
    await expect(removeOffline).toHaveCSS('background-color', 'rgb(239, 248, 242)');
    expect(await getTextContrastRatio(removeOffline)).toBeGreaterThanOrEqual(4.5);
  });

  test('respects reduced-motion preferences for animations, transitions and scrolling', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');

    const panelStack = page.locator('.meshspace-panel-stack').first();
    const themeToggle = page.getByRole('button', { name: 'Choose appearance' });
    await expect(panelStack).toBeVisible();
    await expect(themeToggle).toBeVisible();

    const motion = await page.evaluate(() => ({
      panelAnimation: getComputedStyle(document.querySelector('.meshspace-panel-stack')!).animationDuration,
      themeTransition: getComputedStyle(document.querySelector('.meshspace-theme-toggle')!).transitionDuration,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior
    }));
    expect(Number.parseFloat(motion.panelAnimation)).toBeLessThanOrEqual(0.00002);
    expect(Number.parseFloat(motion.themeTransition)).toBeLessThanOrEqual(0.00002);
    expect(motion.scrollBehavior).toBe('auto');
  });

  test('keeps supporting light-theme copy and focus states readable', async ({ page }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');
    const activeModelName = page.getByTestId('active-model-name');
    await expect(activeModelName).toBeVisible();
    await expect(activeModelName).toHaveCSS('color', 'rgb(243, 241, 249)');
    const activeModelColor = await activeModelName.evaluate((element) => getComputedStyle(element).color);
    expect(getColorContrastRatio(activeModelColor, 'rgb(23, 26, 37)'), 'model label contrast on viewer gradient start').toBeGreaterThanOrEqual(4.5);
    expect(getColorContrastRatio(activeModelColor, 'rgb(16, 19, 28)'), 'model label contrast on viewer gradient end').toBeGreaterThanOrEqual(4.5);
    await openExplorePanel(page);

    const search = page.getByRole('searchbox', { name: 'Search preset models' });
    await expect(search).toBeVisible();
    const placeholder = await search.evaluate((element) => ({
      color: getComputedStyle(element, '::placeholder').color,
      background: getComputedStyle(element).backgroundColor
    }));
    expect(getColorContrastRatio(placeholder.color, placeholder.background)).toBeGreaterThanOrEqual(4.5);

    const badgeNote = page.locator('.meshspace-local-badge small');
    const footerCopy = page.locator('.meshspace-footer span').nth(1);
    const catalogueEyebrow = page.locator('.meshspace-sidebar p').filter({ hasText: 'Public catalogue' }).first();
    const categoryMetadata = page.locator('.meshspace-preset-meta').first();
    const studioBadge = page.locator('.meshspace-studio-badge');
    await expect(studioBadge).toBeVisible();
    expect(await getTextContrastRatio(studioBadge), 'Studio header badge contrast').toBeGreaterThanOrEqual(4.5);
    const studioBoundary = await studioBadge.evaluate((element) => ({
      border: getComputedStyle(element).borderTopColor,
      background: getComputedStyle(element).backgroundColor
    }));
    expect(getColorContrastRatio(studioBoundary.border, studioBoundary.background), 'Studio badge boundary').toBeGreaterThanOrEqual(3);

    await expect(badgeNote).toBeVisible();
    await expect(footerCopy).toBeVisible();
    await expect(catalogueEyebrow).toBeVisible();
    await expect(categoryMetadata).toBeVisible();
    for (const [label, copy] of [
      ['privacy badge note', badgeNote],
      ['footer copy', footerCopy],
      ['catalogue eyebrow', catalogueEyebrow],
      ['preset category metadata', categoryMetadata]
    ] as const) {
      expect(await getTextContrastRatio(copy), `${label} contrast`).toBeGreaterThanOrEqual(4.5);
    }

    const selectedTab = page.getByRole('button', { name: 'Explore', exact: true });
    await expect(selectedTab).toHaveAttribute('aria-pressed', 'true');
    const selectedBoundary = await selectedTab.evaluate((element) => ({
      border: getComputedStyle(element).borderTopColor,
      selectedBackground: getComputedStyle(element).backgroundColor,
      parentBackground: getComputedStyle(element.parentElement as HTMLElement).backgroundColor
    }));
    expect(getColorContrastRatio(selectedBoundary.border, selectedBoundary.selectedBackground)).toBeGreaterThanOrEqual(3);
    expect(getColorContrastRatio(selectedBoundary.border, selectedBoundary.parentBackground)).toBeGreaterThanOrEqual(3);

    await search.focus();
    const focusColors = await search.evaluate((element) => ({
      outline: getComputedStyle(element).outlineColor,
      background: getComputedStyle(element).backgroundColor
    }));
    expect(getColorContrastRatio(focusColors.outline, focusColors.background)).toBeGreaterThanOrEqual(3);

    const download = page.getByRole('link', { name: 'Download GLB' }).first();
    await download.hover();
    await expect(download).toHaveCSS('color', 'rgb(48, 36, 71)');
    expect(await getTextContrastRatio(download)).toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(0, 0);

    // The starter sample is loaded by default, so the empty-inspector branch is
    // a fallback state rather than the normal initial UI. Mount its real markup
    // in the sidebar to verify the production theme selectors independently.
    await page.locator('.meshspace-sidebar').evaluate((sidebar) => {
      const fixture = document.createElement('section');
      fixture.className = 'meshspace-empty-inspector';
      fixture.dataset.testid = 'empty-inspector-contrast-fixture';
      fixture.innerHTML = '<p class="meshspace-empty-eyebrow">MODEL INSPECTOR</p><h2>Nothing to inspect yet</h2><p>Open a preset or import a model to see its dimensions, geometry and mesh visibility controls here.</p><button type="button">Browse models</button>';
      sidebar.append(fixture);
    });
    const emptyInspector = page.locator('[data-testid="empty-inspector-contrast-fixture"]');
    await expect(emptyInspector).toBeVisible();
    const emptyEyebrow = emptyInspector.locator('.meshspace-empty-eyebrow');
    const emptyHeading = emptyInspector.getByRole('heading', { name: 'Nothing to inspect yet' });
    const emptyBody = emptyInspector.locator('p:not(.meshspace-empty-eyebrow)');
    const browseModels = emptyInspector.getByRole('button', { name: 'Browse models' });
    await expect(emptyEyebrow).toBeVisible();
    await expect(emptyHeading).toBeVisible();
    await expect(emptyBody).toBeVisible();
    await expect(browseModels).toBeVisible();
    for (const [label, copy] of [
      ['empty inspector eyebrow', emptyEyebrow],
      ['empty inspector heading', emptyHeading],
      ['empty inspector body', emptyBody],
      ['empty inspector action', browseModels]
    ] as const) {
      expect(await getTextContrastRatio(copy), `${label} contrast`).toBeGreaterThanOrEqual(4.5);
    }
    const emptyActionBoundary = await browseModels.evaluate((element) => ({
      border: getComputedStyle(element).borderTopColor,
      background: getComputedStyle(element).backgroundColor
    }));
    expect(getColorContrastRatio(emptyActionBoundary.border, emptyActionBoundary.background)).toBeGreaterThanOrEqual(3);

    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    await page.getByRole('button', { name: 'Open preset' }).first().click();
    const sourceLink = page.getByRole('link', { name: 'View original source' });
    await expect(sourceLink).toBeVisible();
    expect(await getTextContrastRatio(sourceLink)).toBeGreaterThanOrEqual(4.5);

    await page.getByRole('button', { name: 'Save offline' }).first().click();
    const offlineStatus = page.getByText('Saved on this device for offline viewing', { exact: true });
    await expect(offlineStatus).toBeVisible();
    expect(await getTextContrastRatio(offlineStatus)).toBeGreaterThanOrEqual(4.5);
  });

  test('keeps Personal Library and Model Browser text readable in light theme', async ({ page }) => {
    const glb = createMultiMeshGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.getByRole('button', { name: 'Choose appearance' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: 'Open preset' }).click();
    await expect(page.getByTestId('active-model-name')).toHaveText('Catalog Cube');
    await openInspectPanel(page);
    const modelBrowser = page.getByRole('region', { name: 'Model browser' });
    await expect(modelBrowser).toBeVisible();
    const meshSearch = modelBrowser.locator('.meshspace-inspector-search');
    await expect(meshSearch).toBeVisible();
    const searchColors = await meshSearch.evaluate((element) => ({
      placeholder: getComputedStyle(element, '::placeholder').color,
      background: getComputedStyle(element).backgroundColor,
      border: getComputedStyle(element).borderTopColor
    }));
    expect(getColorContrastRatio(searchColors.placeholder, searchColors.background), 'mesh search placeholder contrast').toBeGreaterThanOrEqual(4.5);
    expect(getColorContrastRatio(searchColors.border, searchColors.background), 'mesh search boundary contrast').toBeGreaterThanOrEqual(3);

    const bulkActions = modelBrowser.locator('.meshspace-inspector-bulk-action');
    await expect(bulkActions).toHaveCount(2);
    for (const control of await bulkActions.all()) {
      await expect(control).toBeVisible();
      const label = (await control.innerText()).trim();
      expect(await getTextContrastRatio(control), `${label} contrast`).toBeGreaterThanOrEqual(4.5);
      const boundary = await control.evaluate((element) => ({
        border: getComputedStyle(element).borderTopColor,
        background: getComputedStyle(element).backgroundColor
      }));
      expect(getColorContrastRatio(boundary.border, boundary.background), `${label} boundary contrast`).toBeGreaterThanOrEqual(3);
    }
    const partName = modelBrowser.locator('.meshspace-inspector-part-name').first();
    await expect(partName).toBeVisible();
    expect(await getTextContrastRatio(partName), 'mesh name contrast').toBeGreaterThanOrEqual(4.5);

    await openMyModelsPanel(page);
    const emptyMessage = page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.', { exact: true });
    await expect(emptyMessage).toBeVisible();
    expect(await getTextContrastRatio(emptyMessage), 'empty library message contrast').toBeGreaterThanOrEqual(4.5);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'light-theme-library-model.glb',
      mimeType: 'model/gltf-binary',
      buffer: glb
    });
    await expect(page.getByText('Saved to this device. Your model is not uploaded.')).toBeVisible();

    const fileName = page.locator('.meshspace-library-file-name');
    const loadedLabel = page.locator('.meshspace-library-loaded');
    const modelName = page.locator('.meshspace-library-model-name');
    const removeButton = page.locator('.meshspace-library-remove');
    await expect(fileName).toBeVisible();
    await expect(loadedLabel).toBeVisible();
    await expect(modelName).toBeVisible();
    await expect(removeButton).toBeVisible();

    for (const [label, copy] of [
      ['loaded file name', fileName],
      ['loaded status', loadedLabel],
      ['saved model name', modelName],
      ['remove action', removeButton]
    ] as const) {
      expect(await getTextContrastRatio(copy), `${label} contrast`).toBeGreaterThanOrEqual(4.5);
    }

    await removeButton.hover();
    expect(await getTextContrastRatio(removeButton), 'remove hover contrast').toBeGreaterThanOrEqual(4.5);
  });



  test('keeps preset actions readable in dark mode and reviews the disabled save state', async ({ page }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.fulfill({
        status: 200,
        contentType: 'model/gltf-binary',
        body: glb
      });
    });

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'dark');

    const download = page.getByRole('link', { name: 'Download GLB' }).first();
    const saveOffline = page.getByRole('button', { name: 'Save offline' }).first();
    await expect(download).toBeVisible();
    await expect(saveOffline).toBeVisible();
    expect(await getTextContrastRatio(download)).toBeGreaterThanOrEqual(4.5);
    expect(await getTextContrastRatio(saveOffline)).toBeGreaterThanOrEqual(4.5);

    await saveOffline.click();
    const savingOffline = page.getByRole('button', { name: 'Saving…' }).first();
    await expect(savingOffline).toBeDisabled();
    await expect(savingOffline).toHaveText('Saving…');
    await expect(savingOffline).toHaveCSS('opacity', '0.5');

    const removeOffline = page.getByRole('button', { name: 'Remove offline' }).first();
    await expect(removeOffline).toBeVisible();
    await expect(removeOffline).toBeEnabled();
    expect(await getTextContrastRatio(removeOffline)).toBeGreaterThanOrEqual(4.5);
  });

  test('renders only on demand when idle and animates only while rotation is enabled', async ({ page }) => {
    await page.addInitScript(() => {
      const state = window as Window & { __meshspaceDrawCalls: number };
      Object.defineProperty(state, '__meshspaceDrawCalls', { value: 0, writable: true });

      const prototypes = [
        WebGLRenderingContext.prototype,
        WebGL2RenderingContext.prototype
      ];
      const methods = [
        'drawArrays',
        'drawElements',
        'drawArraysInstanced',
        'drawElementsInstanced'
      ] as const;

      for (const prototype of prototypes) {
        for (const method of methods) {
          const descriptor = Object.getOwnPropertyDescriptor(prototype, method);
          if (typeof descriptor?.value !== 'function') continue;
          const original = descriptor.value as (...args: number[]) => unknown;
          Object.defineProperty(prototype, method, {
            ...descriptor,
            value: function (
              this: WebGLRenderingContext | WebGL2RenderingContext,
              ...args: number[]
            ) {
              state.__meshspaceDrawCalls += 1;
              return original.apply(this, args);
            }
          });
        }
      }
    });

    await page.goto('./');
    const autoRotate = page.getByRole('button', { name: 'Auto rotate', exact: true });
    await expect(autoRotate).toBeEnabled();
    await expect(page.locator('.meshspace-canvas canvas')).toBeVisible();

    await page.waitForTimeout(500);
    const idleStart = await page.evaluate(
      () => (window as Window & { __meshspaceDrawCalls: number }).__meshspaceDrawCalls
    );
    await page.waitForTimeout(700);
    const idleEnd = await page.evaluate(
      () => (window as Window & { __meshspaceDrawCalls: number }).__meshspaceDrawCalls
    );
    expect(idleEnd - idleStart).toBe(0);

    await autoRotate.click();
    await expect(page.getByRole('button', { name: 'Pause rotation', exact: true })).toBeVisible();
    await page.waitForTimeout(250);
    const rotatingEnd = await page.evaluate(
      () => (window as Window & { __meshspaceDrawCalls: number }).__meshspaceDrawCalls
    );
    expect(rotatingEnd - idleEnd).toBeGreaterThan(2);

    await page.getByRole('button', { name: 'Pause rotation', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Auto rotate', exact: true })).toBeVisible();

    // Wait for the bounded damping tail to settle, then verify a separate idle interval.
    await page.waitForFunction(() => {
      const state = window as Window & {
        __meshspaceDrawCalls: number;
        __meshspaceLastObservedDrawCalls?: number;
        __meshspaceStableDrawPolls?: number;
      };
      if (state.__meshspaceLastObservedDrawCalls === state.__meshspaceDrawCalls) {
        state.__meshspaceStableDrawPolls = (state.__meshspaceStableDrawPolls ?? 0) + 1;
      } else {
        state.__meshspaceLastObservedDrawCalls = state.__meshspaceDrawCalls;
        state.__meshspaceStableDrawPolls = 0;
      }
      return (state.__meshspaceStableDrawPolls ?? 0) >= 10;
    }, undefined, { polling: 50, timeout: 8_000 });
    const pausedStart = await page.evaluate(
      () => (window as Window & { __meshspaceDrawCalls: number }).__meshspaceDrawCalls
    );
    await page.waitForTimeout(500);
    const pausedEnd = await page.evaluate(
      () => (window as Window & { __meshspaceDrawCalls: number }).__meshspaceDrawCalls
    );
    expect(pausedEnd - pausedStart).toBe(0);
  });

  test('renders the interactive model and core workspace controls', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveTitle('MeshSpace — 3D model workspace');
    await expect(page.getByRole('heading', { level: 1, name: '3D model viewer' })).toBeVisible();
    await expect(page.getByTestId('active-model-name')).toBeVisible();
    const viewport = page.getByRole('region', { name: '3D model viewport and drop target' });
    await expect(viewport).toBeVisible();
    await expect(viewport.locator('canvas[aria-label^="Interactive 3D model viewport"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Top', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Front', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Right', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
    await openMyModelsPanel(page);
    await expect(page.getByRole('heading', { name: 'Your models, close at hand.' })).toBeVisible();
  });

  test('starts lightweight and loads GLB preset binaries without starting the OBJ/STL worker', async ({ page }) => {
    const modelRequests: string[] = [];
    const workerRequests: string[] = [];
    page.on('request', (request) => {
      if (/\/models\/[^/]+\/model\.glb(?:$|\?)/.test(request.url())) {
        modelRequests.push(request.url());
      }
      if (request.url().includes('model-import.worker')) {
        workerRequests.push(request.url());
      }
    });

    await page.goto('./');
    await expect(page.getByTestId('active-model-name')).toHaveText('Sample model');
    await expect(page.getByRole('region', { name: '3D model viewport and drop target' })).toBeVisible();
    expect(modelRequests).toHaveLength(0);
    expect(workerRequests).toHaveLength(0);

    await page.getByRole('button', { name: 'Open preset' }).first().click();
    await expect(page.getByTestId('active-model-name')).toHaveText('Tree Oak', { timeout: 15_000 });
    expect(workerRequests).toHaveLength(0);
    expect(modelRequests).toHaveLength(1);
    expect(modelRequests[0]).toContain('/models/kenney-tree-oak/model.glb');
  });

  test('switches workspace panels with pointer and keyboard input', async ({ page }) => {
    await page.goto('./');
    const navigation = page.getByRole('navigation', { name: 'Workspace panels' });
    await expect(navigation.getByRole('button', { name: 'Explore' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: 'Preset models' })).toBeVisible();

    const myModels = navigation.getByRole('button', { name: 'My models' });
    await myModels.focus();
    await expect(myModels).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(myModels).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: 'Your models, close at hand.' })).toBeVisible();

    const inspect = navigation.getByRole('button', { name: 'Inspect' });
    await inspect.focus();
    await expect(inspect).toBeFocused();
    await page.keyboard.press('Space');
    await expect(inspect).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('region', { name: 'Model geometry' })).toBeVisible();

    const explore = navigation.getByRole('button', { name: 'Explore' });
    await explore.focus();
    await page.keyboard.press('Enter');
    await expect(explore).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: 'Preset models' })).toBeVisible();
  });

  test('shows a concise preset list separately from the private library', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'Preset models' })).toBeVisible();
    await expect(page.getByText('6 of 32 shown', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tree Oak' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Open Camping Tent' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cube Pet Cat' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Show more presets' })).toBeVisible();
    await page.getByRole('button', { name: 'Show more presets' }).click();
    await expect(page.getByText('12 of 32 shown', { exact: true })).toBeVisible();

    await openMyModelsPanel(page);
    await expect(page.getByRole('heading', { name: 'Your models, close at hand.' })).toBeVisible();
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
  });

  test('keeps preset actions readable and touch-sized across responsive card widths', async ({ page }, testInfo) => {
    await page.goto('./');

    const presetSection = page.locator('section[aria-labelledby="preset-models-heading"]');
    await expect(presetSection.getByRole('heading', { name: 'Preset models' })).toBeVisible();
    const firstCard = presetSection.locator('li').first();
    const actions = firstCard.locator('.preset-card-actions');
    const open = actions.getByRole('button', { name: 'Open preset' });
    const download = actions.getByRole('link', { name: 'Download GLB' });
    const offline = actions.getByRole('button', { name: 'Save offline' });

    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect(open).toBeVisible();
      await expect(download).toBeVisible();
      await expect(offline).toBeVisible();

      const bounds = await Promise.all([open.boundingBox(), download.boundingBox(), offline.boundingBox()]);
      expect(bounds.every(Boolean)).toBe(true);

      const metrics = await actions.locator(':scope > *').evaluateAll((elements) =>
        elements.map((element) => {
          const node = element as HTMLElement;
          const rect = node.getBoundingClientRect();
          return {
            width: rect.width,
            height: rect.height,
            clientWidth: node.clientWidth,
            scrollWidth: node.scrollWidth,
            whiteSpace: getComputedStyle(node).whiteSpace
          };
        })
      );
      expect(metrics).toHaveLength(3);
      expect(metrics.every((item) => item.height >= 44)).toBe(true);
      expect(metrics.every((item) => item.whiteSpace === 'nowrap')).toBe(true);
      expect(metrics.every((item) => item.scrollWidth <= item.clientWidth + 1)).toBe(true);
      expect(bounds[0]!.width).toBeGreaterThan(bounds[1]!.width * 1.8);
      expect(Math.abs(bounds[1]!.width - bounds[2]!.width)).toBeLessThanOrEqual(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

      if ([320, 768, 1024, 1440].includes(width)) {
        await page.screenshot({
          path: testInfo.outputPath(`responsive-preset-actions-${width}.png`),
          animations: 'disabled'
        });
      }
    }
  });

  test('loads the optional model-source code only when the directory is opened', async ({ page }) => {
    const scriptRequests: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scriptRequests.push(request.url());
    });

    await page.goto('./');
    const sourceToggle = page.getByRole('button', { name: 'Browse third-party sources', exact: true });
    await expect(sourceToggle).toBeVisible();
    await expect(sourceToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('searchbox', { name: 'Search model sources' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Sketchfab' })).toHaveCount(0);
    const initialScriptRequests = scriptRequests.length;

    await sourceToggle.click();
    const sourceDirectory = page.locator('#model-source-directory-content');
    await expect(sourceDirectory).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search model sources' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sketchfab' })).toBeVisible();
    await expect.poll(() => scriptRequests.length).toBeGreaterThan(initialScriptRequests);
  });
  test('loads every curated Kenney preset without copying it into the private library', async ({ page }) => {
    test.setTimeout(120_000);
    const presetNames = [
      'Tree Oak',
      'Tall Cactus',
      'Large Rock',
      'Campfire Logs',
      'Canoe',
      'Open Camping Tent',
      'Astronaut A',
      'Alien',
      'Chair',
      'Table',
      'Red Mushroom',
      'Round Tree Stump',
      'Space Barrel',
      'Space Corridor',
      'Red Flower',
      'Pine Tree',
      'Tree',
      'Palm Tree',
      'Fallen Log',
      'Large Stone',
      'Cube Pet Cat',
      'Cube Pet Dog',
      'Cube Pet Elephant',
      'Pizza',
      'Sailboat',
      'Ambulance',
      'Taxi',
      'Dungeon Chest',
      'Suburban Building',
      'Castle Bridge',
      'Commercial Building',
      'Wheelchair'
    ];

    await page.goto('./');
    const openButtons = page.getByRole('button', { name: 'Open preset' });
    await expect(openButtons).toHaveCount(6);
    for (let visible = 6; visible < presetNames.length; visible += 6) {
      const showMore = page.getByRole('button', { name: /Show more presets/ });
      await expect(showMore).toBeVisible();
      await showMore.click();
      await expect(openButtons).toHaveCount(Math.min(visible + 6, presetNames.length));
    }
    await expect(openButtons).toHaveCount(presetNames.length);

    for (const [index, name] of presetNames.entries()) {
      await openButtons.nth(index).click();
      await expect(page.getByTestId('active-model-name')).toHaveText(name, { timeout: 15_000 });
    }

    await openMyModelsPanel(page);
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
  });

  test('imports a personal model, reopens it from IndexedDB and removes it independently', async ({ page }) => {
    await page.goto('./');

    await page.getByRole('button', { name: 'Import a model' }).click();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'private-triangle.glb',
      mimeType: 'model/gltf-binary',
      buffer: createTriangleGlb()
    });

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText('Saved to this device. Your model is not uploaded.')).toBeVisible();
    const savedModel = page.getByRole('button', { name: 'Open private-triangle.glb' });
    await expect(savedModel).toBeVisible();
    await savedModel.click();
    await expect(page.getByText('Opened from your device-local library.')).toBeVisible();
    await expect(page.getByTestId('active-model-name')).toBeVisible();

    // A saved personal model must reopen from IndexedDB without network access.
    await page.context().setOffline(true);
    await savedModel.click();
    await expect(page.getByText('Opened from your device-local library.')).toBeVisible();
    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await page.context().setOffline(false);

    await page.getByRole('button', { name: 'Remove private-triangle.glb from library' }).click();
    await expect(page.getByText('Removed from this device.')).toBeVisible();
    await openMyModelsPanel(page);
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
  });

  test('reopens a personal model after an offline app-shell reload', async ({ page, context }) => {
    await page.goto('./');

    await page.getByRole('button', { name: 'Import a model' }).click();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'offline-reload-triangle.glb',
      mimeType: 'model/gltf-binary',
      buffer: createTriangleGlb()
    });

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText('Saved to this device. Your model is not uploaded.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open offline-reload-triangle.glb' })).toBeVisible();

    // The reload assertion is meaningful only when the app shell is under SW control.
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker?.controller))).toBe(true);

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });

    await openMyModelsPanel(page);
    await expect(page.getByRole('heading', { name: 'Your models, close at hand.' })).toBeVisible();
    const savedModel = page.getByRole('button', { name: 'Open offline-reload-triangle.glb' });
    await expect(savedModel).toBeVisible();
    await savedModel.click();
    await expect(page.getByText('Opened from your device-local library.')).toBeVisible();
    await expect(page.getByTestId('active-model-name')).toBeVisible();

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Remove offline-reload-triangle.glb from library' }).click();
    await expect(page.getByText('Removed from this device.')).toBeVisible();
  });

  test('does not send private model uploads during local library import', async ({ page }) => {
    await page.goto('./');

    const marker = 'meshspace-private-local-only-fixture';
    const fixture = createTriangleGlb(marker);
    const outboundMutations: string[] = [];
    const leakedPayloadRequests: string[] = [];
    page.on('request', (request) => {
      const body = request.postDataBuffer();
      if (['POST', 'PUT', 'PATCH'].includes(request.method())) {
        outboundMutations.push(`${request.method()} ${request.url()}`);
      }
      if (
        request.url().includes(marker) ||
        (body?.includes(Buffer.from(marker)) ?? false) ||
        (body?.includes(fixture) ?? false) ||
        (body?.toString('utf8').includes(fixture.toString('base64')) ?? false)
      ) {
        leakedPayloadRequests.push(`${request.method()} ${request.url()}`);
      }
    });

    await page.getByRole('button', { name: 'Import a model' }).click();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'private-local-only.glb',
      mimeType: 'model/gltf-binary',
      buffer: fixture
    });

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText('Saved to this device. Your model is not uploaded.')).toBeVisible();
    expect(outboundMutations).toEqual([]);
    expect(leakedPayloadRequests).toEqual([]);

    await page.getByRole('button', { name: 'Remove private-local-only.glb from library' }).click();
    await expect(page.getByText('Removed from this device.')).toBeVisible();
  });

  test('inspects model geometry and controls mesh visibility', async ({ page }) => {
    const glb = createMultiMeshGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));
    await page.goto('./');
    await page.getByRole('button', { name: 'Open preset' }).click();
    await expect(page.getByTestId('active-model-name')).toHaveText('Catalog Cube');

    await openInspectPanel(page);
    const geometry = page.getByRole('region', { name: 'Model geometry' });
    await expect(geometry.getByRole('heading', { name: 'Geometry at a glance' })).toBeVisible();
    await expect(geometry.getByText('Meshes', { exact: true })).toBeVisible();
    await expect(geometry.getByText('Triangles', { exact: true })).toBeVisible();

    const browser = page.getByRole('region', { name: 'Model browser' });
    await expect(browser).toBeVisible();
    const meshToggle = browser.locator('button[aria-pressed]').first();
    await expect(meshToggle).toHaveAttribute('aria-pressed', 'true');

    const controls = await browser.locator('button').evaluateAll((buttons) =>
      buttons.map((button) => Number.parseFloat(getComputedStyle(button).minHeight))
    );
    expect(controls.length).toBeGreaterThan(0);
    expect(controls.every((height) => height >= 44)).toBe(true);

    const visibilitySummary = browser.locator('span').filter({ hasText: ' visible' }).first();
    await expect(visibilitySummary).toBeVisible();
    const totalParts = Number((await visibilitySummary.textContent())?.split('/')[1]?.split(' ')[0]);
    expect(totalParts).toBeGreaterThan(1);

    await browser.getByRole('button', { name: 'Hide all' }).click();
    await expect(meshToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(visibilitySummary).toHaveText(`0/${totalParts} visible`);

    await browser.getByRole('button', { name: 'Show all' }).click();
    await expect(meshToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(visibilitySummary).toHaveText(`${totalParts}/${totalParts} visible`);
  });

  test('filters public presets by name, description and category', async ({ page }) => {
    const glb = createTriangleGlb();
    const catalog = presetManifest(glb.byteLength);
    const firstPreset = catalog.models[0];
    const secondPreset = {
      ...firstPreset,
      id: 'engineering-sphere',
      name: 'Archive Sphere',
      description: 'A precision mechanical sample.',
      category: 'engineering',
      assetPath: 'static/models/engineering-sphere/model.glb',
      sourceUrl: 'https://example.org/engineering-sphere'
    };

    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...catalog, models: [firstPreset, secondPreset] })
    }));

    await page.goto('./');
    const search = page.getByRole('searchbox', { name: 'Search preset models' });
    const category = page.getByRole('combobox', { name: 'Filter presets by category' });
    const sort = page.getByRole('combobox', { name: 'Sort presets' });
    const cardTitles = page.locator('section[aria-labelledby="preset-models-heading"] ul li h3');
    await expect(page.getByRole('button', { name: 'Open preset' })).toHaveCount(2);
    await expect(category).toHaveValue('all');
    await expect(sort).toHaveValue('featured');

    await category.selectOption('engineering');
    await expect(page.getByRole('button', { name: 'Open preset' })).toHaveCount(1);
    await expect(cardTitles).toHaveText(['Archive Sphere']);

    await category.selectOption('all');
    await sort.selectOption('name-asc');
    await expect(cardTitles).toHaveText(['Archive Sphere', 'Catalog Cube']);

    await sort.selectOption('name-desc');
    await expect(cardTitles).toHaveText(['Catalog Cube', 'Archive Sphere']);

    await sort.selectOption('category');
    await expect(cardTitles).toHaveText(['Archive Sphere', 'Catalog Cube']);

    await sort.selectOption('featured');
    await expect(cardTitles).toHaveText(['Catalog Cube', 'Archive Sphere']);

    await category.selectOption('engineering');
    await search.fill('catalog cube');
    await expect(page.getByRole('button', { name: 'Open preset' })).toHaveCount(0);
    await expect(page.getByText(/No presets match/i)).toBeVisible();

    await category.selectOption('all');
    await search.fill('catalog cube');
    await expect(page.getByRole('button', { name: 'Open preset' })).toHaveCount(1);
    await expect(page.getByText('Catalog Cube')).toBeVisible();
    await expect(page.getByText('Archive Sphere')).toBeHidden();

    await search.fill('precision');
    await expect(page.getByText('Archive Sphere')).toBeVisible();
    await expect(page.getByText('Catalog Cube')).toBeHidden();

    await search.fill('engineering');
    await expect(page.getByText('Archive Sphere')).toBeVisible();
    await expect(page.getByText('Catalog Cube')).toBeHidden();

    await search.fill('not-in-the-catalogue');
    await expect(page.getByText(/No presets match/i)).toBeVisible();
  });

  test('opens a catalog preset without copying it into the private library', async ({ page }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Open preset' })).toBeVisible();
    await page.getByRole('button', { name: 'Open preset' }).click();

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText('Created by Example Creator under CC0 1.0.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'View original source' })).toHaveAttribute(
      'href',
      'https://example.org/sample-cube'
    );
    await openMyModelsPanel(page);
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
    await expect(page.getByText('Opened a curated public preset. It has not been copied into your private library.')).toBeVisible();
  });

  test('rejects a preset with a size mismatch and retains the active model', async ({ page }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength + 1))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.goto('./');
    await page.getByRole('button', { name: 'Open preset' }).click();
    await expect(page.getByRole('alert')).toContainText(/downloaded preset size does not match/i);
    await expect(page.getByTestId('active-model-name')).toBeVisible();
  });

  test('saves one selected preset offline, opens it without network, and removes it independently', async ({ page, context }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Save offline' })).toBeVisible();
    await page.getByRole('button', { name: 'Save offline' }).click();
    await expect(page.getByRole('button', { name: 'Remove offline' })).toBeVisible();
    await expect(page.getByText(/saved for offline viewing on this device/i)).toBeVisible();

    // Once the explicit save has completed, remove the network route and go offline.
    await page.unroute('**/models/sample-cube/model.glb');
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Open preset' }).click();

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText(/opened Catalog Cube from this device’s offline preset storage/i)).toBeVisible();
    await openMyModelsPanel(page);
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
    await openExplorePanel(page);

    await page.getByRole('button', { name: 'Remove offline' }).click();
    await expect(page.getByRole('button', { name: 'Save offline' })).toBeVisible();
    await context.setOffline(false);
  });

  test('saves a preset offline, reopens it without network, and removes the cached copy', async ({ page, context }) => {
    const glb = createTriangleGlb();
    await page.route('**/models/catalog.json', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(presetManifest(glb.byteLength))
    }));
    await page.route('**/models/sample-cube/model.glb', (route) => route.fulfill({
      status: 200,
      contentType: 'model/gltf-binary',
      body: glb
    }));

    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Save offline' })).toBeVisible();
    await page.getByRole('button', { name: 'Save offline' }).click();
    await expect(page.getByRole('button', { name: 'Remove offline' })).toBeVisible();
    await expect(page.getByText(/saved for offline viewing on this device/i)).toBeVisible();

    // Remove the network route after the explicit save; opening now must use Cache Storage.
    await page.unroute('**/models/sample-cube/model.glb');
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Open preset' }).click();

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByText(/opened Catalog Cube from this device’s offline preset storage/i)).toBeVisible();
    await openMyModelsPanel(page);
    await expect(page.getByText('No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.')).toBeVisible();
    await openExplorePanel(page);

    await page.getByRole('button', { name: 'Remove offline' }).click();
    await expect(page.getByRole('button', { name: 'Save offline' })).toBeVisible();
    await context.setOffline(false);
  });

  test('loads optional bangle geometry only after a design is selected', async ({ page }) => {
    const scriptRequests: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scriptRequests.push(request.url());
    });

    await page.goto('./');
    await expect(page.getByTestId('active-model-name')).toHaveText('Sample model');
    const initialScriptCount = scriptRequests.length;

    await page.getByRole('button', { name: 'Wrapped Gold Bangle' }).click();
    await expect(page.getByTestId('active-model-name')).toHaveText('Wrapped Gold Bangle');
    await expect.poll(() => scriptRequests.length).toBeGreaterThan(initialScriptCount);
  });

  test('switches camera presets and CAD view accessibly', async ({ page }) => {
    await page.goto('./');
    const top = page.getByRole('button', { name: 'Top', exact: true });
    await top.click();
    await expect(top).toHaveAttribute('aria-pressed', 'true');
    const front = page.getByRole('button', { name: 'Front', exact: true });
    await front.click();
    await expect(front).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Wrapped Gold Bangle' }).click();
    const cad = page.getByRole('button', { name: 'CAD', exact: true });
    await cad.click();
    await expect(page.getByRole('button', { name: 'CAD on', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await openInspectPanel(page);
    await expect(page.getByText('DETAIL triple wraps', { exact: true })).toBeVisible();
  });

  test('opens measurement and clipping tools with axis controls', async ({ page }) => {
    await page.goto('./');
    const measure = page.getByRole('button', { name: 'Measure', exact: true });
    await measure.click();
    await expect(measure).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Surface measurement')).toBeVisible();
    const measurementType = page.locator('#measure-type');
    await measurementType.selectOption('angle');
    await expect(measurementType).toHaveValue('angle');
    await expect(page.getByText('Tap point A to begin the three-point angle.')).toBeVisible();
    await page.getByRole('button', { name: 'Clip', exact: true }).click();
    const axis = page.locator('#section-axis');
    await expect(axis).toBeVisible();
    for (const value of ['x', 'y', 'z']) {
      await axis.selectOption(value);
      await expect(axis).toHaveValue(value);
    }
    const offset = page.getByRole('slider', { name: 'Clip plane offset' });
    const maxOffset = await offset.getAttribute('max');
    await offset.evaluate((element) => {
      const range = element as HTMLInputElement;
      range.value = range.max;
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect
      .poll(async () => Number(await offset.inputValue()))
      .toBeCloseTo(Number(maxOffset), 10);
    await page.getByRole('button', { name: 'Centre plane' }).click();
    await expect(offset).toHaveValue('0');
    await page.getByRole('button', { name: 'Close clip plane' }).click();
  });

  test('supports fullscreen entry and exit without losing the viewer', async ({ page }) => {
    await page.goto('./');
    const viewer = page.getByRole('region', { name: '3D model viewport and drop target' });
    await page.getByRole('button', { name: 'Enter full screen' }).click();
    await expect.poll(() => viewer.evaluate((element) =>
      element.classList.contains('expanded') || document.fullscreenElement === element
    )).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => viewer.evaluate((element) =>
      !element.classList.contains('expanded') && document.fullscreenElement !== element
    )).toBe(true);
    await expect(viewer).toBeVisible();
  });

  test('groups mobile measurement and clipping controls in a collapsible bottom sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');

    const measure = page.getByRole('button', { name: 'Measure', exact: true });
    await expect(measure).toBeEnabled();
    await measure.click();

    const toolSheet = page.getByRole('region', { name: 'Active viewer tools' });
    await expect(toolSheet).toBeVisible();
    const measurementPanel = toolSheet.locator('.measurement-panel');
    await expect(measurementPanel).toBeVisible();
    const measurementControlHeights = await measurementPanel.locator('button, select').evaluateAll((controls) =>
      controls.map((control) => Number.parseFloat(getComputedStyle(control).minHeight))
    );
    expect(measurementControlHeights.length).toBeGreaterThan(0);
    expect(measurementControlHeights.every((height) => height >= 44)).toBe(true);
    const mobileMeasurementType = measurementPanel.locator('#measure-type');
    await mobileMeasurementType.selectOption('angle');
    await expect(mobileMeasurementType).toHaveValue('angle');
    const toggle = toolSheet.locator('button[aria-controls="mobile-tool-sheet-content"]');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAccessibleName('Collapse tools');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAccessibleName('Expand tools');
    await expect(toolSheet.getByText('Surface measurement')).toBeHidden();

    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toolSheet.getByText('Surface measurement')).toBeVisible();

    await page.getByRole('button', { name: 'Clip', exact: true }).click();
    const clippingPanel = toolSheet.locator('.clipping-panel');
    await expect(clippingPanel).toBeVisible();
    const clippingControls = await clippingPanel.locator('button, select, input[type="range"]').evaluateAll((controls) =>
      controls.map((control) => Number.parseFloat(getComputedStyle(control).minHeight))
    );
    expect(clippingControls.length).toBeGreaterThan(0);
    expect(clippingControls.every((height) => height >= 44)).toBe(true);
    const mobileAxis = clippingPanel.locator('#section-axis');
    await mobileAxis.selectOption('z');
    await expect(mobileAxis).toHaveValue('z');
    await expect(clippingPanel.getByRole('button', { name: 'Centre plane' })).toBeVisible();

    const sheetBounds = await toolSheet.boundingBox();
    const viewportBounds = await page.getByRole('region', { name: '3D model viewport and drop target' }).boundingBox();
    expect(sheetBounds).not.toBeNull();
    expect(viewportBounds).not.toBeNull();
    expect(sheetBounds!.x).toBeGreaterThanOrEqual(viewportBounds!.x);
    expect(sheetBounds!.x + sheetBounds!.width).toBeLessThanOrEqual(viewportBounds!.x + viewportBounds!.width);
    expect(sheetBounds!.y + sheetBounds!.height).toBeLessThanOrEqual(viewportBounds!.y + viewportBounds!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter((violation) =>
      violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(blocking.map(({ id, impact, description, nodes }) => ({
      id, impact, description, elements: nodes.map((node) => node.target)
    }))).toEqual([]);

    await page.setViewportSize({ width: 390, height: 667 });
    const shortSheet = await toolSheet.boundingBox();
    const shortViewport = await page.getByRole('region', { name: '3D model viewport and drop target' }).boundingBox();
    expect(shortSheet).not.toBeNull();
    expect(shortViewport).not.toBeNull();
    expect(shortSheet!.y + shortSheet!.height).toBeLessThanOrEqual(shortViewport!.y + shortViewport!.height);
  });

  test('separates narrow viewer controls and keeps the orbit hint clear', async ({ page }, testInfo) => {
    await page.goto('./');
    const viewport = page.getByRole('region', { name: '3D model viewport and drop target' });
    await expect(viewport).toBeVisible();

    const cameraControls = page.locator('.meshspace-camera-switcher');
    const specialistControls = page.locator('.meshspace-viewer-tools');
    const orbitHint = page.locator('.meshspace-orbit-hint');
    const actionControls = page.locator('.meshspace-viewer-actions');

    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(cameraControls).toBeVisible();
      await expect(specialistControls).toBeVisible();
      await expect(orbitHint).toBeVisible();
      await expect(actionControls).toBeVisible();

      const [cameraBounds, specialistBounds, hintBounds, actionBounds] = await Promise.all([
        cameraControls.boundingBox(),
        specialistControls.boundingBox(),
        orbitHint.boundingBox(),
        actionControls.boundingBox()
      ]);
      expect(cameraBounds, 'camera preset bounds').not.toBeNull();
      expect(specialistBounds, 'specialist tool bounds').not.toBeNull();
      expect(hintBounds, 'orbit hint bounds').not.toBeNull();
      expect(actionBounds, 'viewer action bounds').not.toBeNull();

      expect(cameraBounds!.y + cameraBounds!.height + 8).toBeLessThanOrEqual(specialistBounds!.y);
      expect(hintBounds!.y + hintBounds!.height + 8).toBeLessThanOrEqual(actionBounds!.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

      await page.screenshot({
        path: testInfo.outputPath(`responsive-viewer-controls-${width}.png`),
        animations: 'disabled'
      });
    }

    await page.getByRole('button', { name: 'Measure', exact: true }).click();
    await expect(orbitHint).toBeHidden();
    await expect(page.getByRole('region', { name: 'Active viewer tools' })).toBeVisible();
  });

  test('keeps the main workspace usable at a narrow mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByRole('region', { name: '3D model viewport and drop target' })).toBeVisible();
    const toolTargetHeights = await page.locator('.cad-control').evaluateAll((buttons) =>
      buttons.map((button) => Number.parseFloat(getComputedStyle(button).minHeight))
    );
    expect(toolTargetHeights.length).toBeGreaterThan(0);
    expect(toolTargetHeights.every((height) => height >= 44)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });

  test('imports OBJ geometry through the background worker', async ({ page }) => {
    await page.addInitScript(() => {
      const NativeWorker = window.Worker;
      Object.defineProperty(window, '__meshspaceWorkerStarted', {
        configurable: true,
        value: false,
        writable: true
      });
      Object.defineProperty(window, 'Worker', {
        configurable: true,
        value: class extends NativeWorker {
          constructor(url: string | URL, options?: WorkerOptions) {
            (window as Window & { __meshspaceWorkerStarted: boolean }).__meshspaceWorkerStarted = true;
            super(url, options);
          }
        }
      });
    });

    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'worker-quad.obj',
      mimeType: 'text/plain',
      buffer: Buffer.from('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n')
    });

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      (window as Window & { __meshspaceWorkerStarted?: boolean }).__meshspaceWorkerStarted
    )).toBe(true);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await openInspectPanel(page);
    await expect(page.getByText('Triangles', { exact: true }).locator('..')).toContainText('2');
  });

  test('keeps the current model when the background worker crashes', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, '__meshspaceWorkerTerminated', {
        configurable: true,
        value: false,
        writable: true
      });
      Object.defineProperty(window, 'Worker', {
        configurable: true,
        value: class {
          onmessage: ((event: MessageEvent) => void) | null = null;
          onerror: ((event: ErrorEvent) => void) | null = null;
          onmessageerror: ((event: MessageEvent) => void) | null = null;

          postMessage() {
            queueMicrotask(() => {
              this.onerror?.(new ErrorEvent('error', { message: 'Synthetic worker failure.' }));
            });
          }

          terminate() {
            (window as Window & { __meshspaceWorkerTerminated: boolean }).__meshspaceWorkerTerminated = true;
          }
        }
      });
    });

    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'worker-crash.obj',
      mimeType: 'text/plain',
      buffer: Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n')
    });

    await expect(page.getByRole('alert')).toContainText(/background model parser stopped unexpectedly/i);
    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      (window as Window & { __meshspaceWorkerTerminated?: boolean }).__meshspaceWorkerTerminated
    )).toBe(true);
  });

  test('a newer import cancels a pending worker and wins over the stale request', async ({ page }) => {
    await page.addInitScript(() => {
      const NativeWorker = window.Worker;
      let workerCount = 0;
      Object.defineProperty(window, '__meshspaceWorkerCount', {
        configurable: true,
        get: () => workerCount
      });
      Object.defineProperty(window, '__meshspaceFirstWorkerTerminated', {
        configurable: true,
        value: false,
        writable: true
      });
      Object.defineProperty(window, 'Worker', {
        configurable: true,
        value: class extends NativeWorker {
          private readonly workerIndex: number;

          constructor(url: string | URL, options?: WorkerOptions) {
            super(url, options);
            this.workerIndex = workerCount++;
          }

          postMessage(message: any, transfer?: Transferable[]) {
            if (this.workerIndex === 0) return;
            super.postMessage(message, transfer ?? []);
          }

          terminate() {
            if (this.workerIndex === 0) {
              (window as Window & { __meshspaceFirstWorkerTerminated: boolean }).__meshspaceFirstWorkerTerminated = true;
            }
            super.terminate();
          }
        }
      });
    });

    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'superseded.obj',
      mimeType: 'text/plain',
      buffer: Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n')
    });
    const importStatus = page.getByRole('status');
    await expect(importStatus).toHaveAttribute('aria-busy', 'true');
    await expect(importStatus).toContainText('Import stages are shown without inventing a percentage.');
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      (window as Window & { __meshspaceWorkerCount?: number }).__meshspaceWorkerCount
    )).toBe(1);

    await fileInput.setInputFiles({
      name: 'latest-worker.obj',
      mimeType: 'text/plain',
      buffer: Buffer.from('v 0 0 0\nv 2 0 0\nv 0 2 0\nf 1 2 3\n')
    });

    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect.poll(() => page.evaluate(() =>
      (window as Window & { __meshspaceFirstWorkerTerminated?: boolean }).__meshspaceFirstWorkerTerminated
    )).toBe(true);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('keeps the active model when an imported file fails validation', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'invalid.obj',
      mimeType: 'text/plain',
      buffer: Buffer.from('not a valid mesh')
    });

    await expect(page.getByRole('alert')).toContainText(/safe import limits|renderable mesh/i);
    await expect(page.getByTestId('active-model-name')).toBeVisible();
    await expect(page.getByRole('region', { name: '3D model viewport and drop target' })).toBeVisible();
  });


  test('imports a generated version-0 legacy EXT_meshopt_compression cube', async ({ page }) => {
    const fixturePath = process.env.MESHSPACE_MESHOPT_EXT_FIXTURE;
    test.skip(!fixturePath, 'The generated legacy EXT fixture is prepared by the CI workflow.');

    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath!);

    await expect(
      page.getByTestId('active-model-name')
    ).toBeVisible({ timeout: 20_000 });
    await openInspectPanel(page);
    const geometry = page.getByRole('region', { name: 'Model geometry' });
    await expect(geometry).toBeVisible();
    await expect(geometry.getByText('Vertices', { exact: true }).locator('..').locator('dd')).toHaveText('24');
    await expect(geometry.getByText('Triangles', { exact: true }).locator('..').locator('dd')).toHaveText('12');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });


  test('imports the pinned CC0 Khronos KHR_meshopt_compression regression model', async ({ page }) => {
    const fixturePath = process.env.MESHSPACE_MESHOPT_FIXTURE;
    test.skip(!fixturePath, 'The pinned Meshopt fixture is prepared by the CI workflow.');

    await page.goto('./');
    await expect(page.getByRole('button', { name: /Import a model/ })).toBeEnabled();
    await openMyModelsPanel(page);

    await page.locator('input[type="file"]').setInputFiles(fixturePath!);

    await expect(
      page.getByTestId('active-model-name')
    ).toBeVisible({ timeout: 20_000 });
    await openInspectPanel(page);
    await expect(page.getByRole('region', { name: 'Model geometry' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('captures responsive acceptance evidence at all documented widths', async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    await page.goto('./');
    const viewport = page.getByRole('region', { name: '3D model viewport and drop target' });
    const widths = [
      { width: 320, height: 740, label: 'mobile-320' },
      { width: 360, height: 780, label: 'mobile-360' },
      { width: 390, height: 844, label: 'mobile-390' },
      { width: 420, height: 900, label: 'mobile-420' },
      { width: 640, height: 900, label: 'compact-640' },
      { width: 768, height: 900, label: 'tablet-768' },
      { width: 1024, height: 900, label: 'tablet-1024' },
      { width: 1280, height: 960, label: 'desktop-1280' },
      { width: 1440, height: 1000, label: 'desktop-1440' },
      { width: 1728, height: 1100, label: 'wide-1728' }
    ];

    for (const { width, height, label } of widths) {
      await page.setViewportSize({ width, height });
      await expect(viewport).toBeVisible();
      await expect(viewport.locator('canvas[aria-label^="Interactive 3D model viewport"]')).toBeVisible();
      await openExplorePanel(page);
      await expect(page.getByRole('heading', { name: 'Preset models' })).toBeVisible();
      await openInspectPanel(page);
      await expect(page.getByRole('region', { name: 'Model geometry' })).toBeVisible();
      await openExplorePanel(page);

      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        canvas: document.querySelector('canvas[aria-label^="Interactive 3D model viewport"]')?.getBoundingClientRect().toJSON()
      }));
      expect(dimensions.documentWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewportWidth);
      const headerWidth = await page.locator('.meshspace-header').evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth
      }));
      expect(headerWidth.scrollWidth, `header overflow at ${width}px`).toBeLessThanOrEqual(headerWidth.clientWidth);
      const mainWidth = await page.locator('.meshspace-main').evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth
      }));
      expect(mainWidth.scrollWidth, `main workspace overflow at ${width}px`).toBeLessThanOrEqual(mainWidth.clientWidth);
      expect(dimensions.canvas).toBeTruthy();
      expect(dimensions.canvas!.width).toBeGreaterThan(0);
      expect(dimensions.canvas!.width).toBeLessThanOrEqual(width);

      await expect(page.getByRole('heading', { level: 1, name: '3D model viewer' })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: testInfo.outputPath(`responsive-${label}.png`),
        animations: 'disabled'
      });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const measure = page.getByRole('button', { name: 'Measure', exact: true });
    await measure.click();
    await expect(page.getByRole('region', { name: 'Active viewer tools' })).toBeVisible();
    await page.getByRole('button', { name: 'Clip', exact: true }).click();
    await expect(page.locator('.clipping-panel')).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath('responsive-mobile-measure-clip.png'),
      animations: 'disabled'
    });
  });

  test('truncates long imported model names without overflowing a narrow viewport', async ({ page }) => {
    const fileName = 'a-very-long-imported-model-name-that-must-not-push-workspace-controls-off-screen.glb';
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Import a model' })).toBeEnabled();

    await page.locator('input[type="file"]').setInputFiles({
      name: fileName,
      mimeType: 'model/gltf-binary',
      buffer: createTriangleGlb()
    });
    const activeModelName = page.getByTestId('active-model-name');
    await expect(activeModelName).toHaveText(fileName);
    await expect(page.getByText('Saved to this device. Your model is not uploaded.')).toBeVisible();

    await page.setViewportSize({ width: 320, height: 740 });
    const nameStyle = await activeModelName.evaluate((element) => ({
      overflow: getComputedStyle(element).overflow,
      textOverflow: getComputedStyle(element).textOverflow,
      whiteSpace: getComputedStyle(element).whiteSpace,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth
    }));
    expect(nameStyle.overflow).toBe('hidden');
    expect(nameStyle.textOverflow).toBe('ellipsis');
    expect(nameStyle.whiteSpace).toBe('nowrap');
    expect(nameStyle.scrollWidth).toBeGreaterThan(nameStyle.clientWidth);

    const widths = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      header: document.querySelector('.meshspace-header')!.scrollWidth,
      headerClient: document.querySelector('.meshspace-header')!.clientWidth
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
    expect(widths.header).toBeLessThanOrEqual(widths.headerClient);
  });

  test('supports touch navigation with usable primary hit targets @mobile', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'Touch acceptance runs in Pixel 7 mobile emulation.');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');

    const themeToggle = page.getByRole('button', { name: 'Choose appearance' });
    await expect(themeToggle).toBeVisible();
    const themeBounds = await themeToggle.boundingBox();
    expect(themeBounds?.width ?? 0).toBeGreaterThanOrEqual(24);
    expect(themeBounds?.height ?? 0).toBeGreaterThanOrEqual(24);
    await themeToggle.tap();
    await page.getByRole('button', { name: 'Light', exact: true }).tap();
    await expect(page.locator('.meshspace-app')).toHaveAttribute('data-theme', 'light');

    const navigation = page.getByRole('navigation', { name: 'Workspace panels' });
    for (const [name, heading, pressed] of [
      ['My models', 'Your models, close at hand.', 'My models'],
      ['Inspect', 'Model geometry', 'Inspect'],
      ['Explore', 'Preset models', 'Explore']
    ] as const) {
      const control = navigation.getByRole('button', { name, exact: true });
      const bounds = await control.boundingBox();
      expect(bounds?.width ?? 0, `${name} touch target width`).toBeGreaterThanOrEqual(24);
      expect(bounds?.height ?? 0, `${name} touch target height`).toBeGreaterThanOrEqual(24);
      await control.tap();
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      if (name === 'Inspect') {
        await expect(page.getByRole('region', { name: heading })).toBeVisible();
      } else {
        await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      }
    }

    const topCamera = page.getByRole('button', { name: 'Top', exact: true });
    const cameraBounds = await topCamera.boundingBox();
    expect(cameraBounds?.width ?? 0, 'Top camera touch target width').toBeGreaterThanOrEqual(24);
    expect(cameraBounds?.height ?? 0, 'Top camera touch target height').toBeGreaterThanOrEqual(24);
    await topCamera.tap();
    await expect(topCamera).toHaveAttribute('aria-pressed', 'true');

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('has no serious or critical automated accessibility violations', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-chromium', 'Pixel 7 runs a combined mobile layout and accessibility acceptance check.');
    await page.goto('./');
    await expect(page.getByText('6 of 32 shown', { exact: true })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter((violation) =>
      violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(blocking.map(({ id, impact, description, nodes }) => ({
      id, impact, description, elements: nodes.map((node) => node.target)
    }))).toEqual([]);
  });
  test('Pixel 7 mobile layout and accessibility acceptance @mobile', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'This acceptance check runs only in Pixel 7 emulation.');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await expect(page.getByText('6 of 32 shown', { exact: true })).toBeVisible();

    await expect(page).toHaveTitle(/MeshSpace/);
    await expect(page.getByTestId('active-model-name')).toBeVisible();

    const viewport = page.getByRole('region', { name: '3D model viewport and drop target' });
    await expect(viewport).toBeVisible();
    await expect(viewport.locator('canvas[aria-label^="Interactive 3D model viewport"]')).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter((violation) =>
      violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(blocking.map(({ id, impact, description, nodes }) => ({
      id, impact, description, elements: nodes.map((node) => node.target)
    }))).toEqual([]);
  });

});
