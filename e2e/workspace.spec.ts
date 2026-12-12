import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('MeshSpace workspace', () => {
  test('renders the interactive model and core workspace controls', async ({ page }) => {
    await page.goto('./');
    await expect(page).toHaveTitle(/MeshSpace/);
    await expect(page.getByRole('heading', { level: 1, name: 'Wrapped Gold Bangle' })).toBeVisible();
    const viewport = page.getByRole('region', { name: '3D model viewport and drop target' });
    await expect(viewport).toBeVisible();
    await expect(viewport.locator('canvas[aria-label^="Interactive 3D model viewport"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Top', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Front', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Right', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enter full screen' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your models, close at hand.' })).toBeVisible();
  });

  test('switches camera presets and CAD view accessibly', async ({ page }) => {
    await page.goto('./');
    const top = page.getByRole('button', { name: 'Top', exact: true });
    await top.click();
    await expect(top).toHaveAttribute('aria-pressed', 'true');
    const front = page.getByRole('button', { name: 'Front', exact: true });
    await front.click();
    await expect(front).toHaveAttribute('aria-pressed', 'true');
    const cad = page.getByRole('button', { name: 'CAD', exact: true });
    await cad.click();
    await expect(page.getByRole('button', { name: 'CAD on', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('DETAIL triple wraps', { exact: true })).toBeVisible();
  });

  test('opens measurement and clipping tools with axis controls', async ({ page }) => {
    await page.goto('./');
    const measure = page.getByRole('button', { name: 'Measure', exact: true });
    await measure.click();
    await expect(measure).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Surface measurement')).toBeVisible();
    await page.getByRole('button', { name: 'Clip', exact: true }).click();
    const axis = page.locator('#section-axis');
    await expect(axis).toBeVisible();
    for (const value of ['x', 'y', 'z']) {
      await axis.selectOption(value);
      await expect(axis).toHaveValue(value);
    }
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

  test('keeps the main workspace usable at a narrow mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1, name: 'Wrapped Gold Bangle' })).toBeVisible();
    await expect(page.getByRole('region', { name: '3D model viewport and drop target' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });

  test('has no serious or critical automated accessibility violations', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-chromium', 'Pixel 7 runs a combined mobile layout and accessibility acceptance check.');
    await page.goto('./');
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

    await expect(page).toHaveTitle(/MeshSpace/);
    await expect(page.getByRole('heading', { level: 1, name: 'Wrapped Gold Bangle' })).toBeVisible();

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
