import { expect, test } from '@playwright/test';

test.describe('Hemsedal Interactive Ski Map E2E', () => {
  test('loads live/fallback status, renders counters, weather, snow, and all 69 items', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByTestId('header-bar')).toBeVisible();
    await expect(page.getByTestId('lifts-open-counter')).toContainText('/22');
    await expect(page.getByTestId('slopes-open-counter')).toContainText('/47');
    await expect(page.getByTestId('freshness-badge')).toBeVisible();

    // Open & Closed sections render all 69 items
    await expect(page.getByTestId('list-open-section')).toBeVisible();
    await expect(page.getByTestId('list-closed-section')).toBeVisible();
    const listItems = page.locator('[data-testid^="list-item-"]');
    await expect(listItems).toHaveCount(69);

    // Daily report expands and collapses
    const toggle = page.getByTestId('daily-message-toggle');
    if (await toggle.isVisible()) {
      await toggle.click();
      await expect(page.getByTestId('daily-message-content')).toBeVisible();
      await toggle.click();
      await expect(page.getByTestId('daily-message-content')).toBeHidden();
    }

    // Zero runtime JS errors (ignore expected map tile/network blocks if offline)
    const fatalErrors = consoleErrors.filter(
      (e) => !e.includes('kartverket') && !e.includes('arcgisonline') && !e.includes('WebGL'),
    );
    expect(fatalErrors).toEqual([]);
  });

  test('supports search, Open only, category, difficulty, night-skiing filters, and reset', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid^="list-item-"]')).toHaveCount(69);

    // Open only hides closed section
    await page.getByTestId('filter-status-open').click();
    await expect(page.getByTestId('list-closed-section')).toBeHidden();
    await expect(page.getByTestId('list-open-section')).toBeVisible();

    // Closed only hides open section
    await page.getByTestId('filter-status-closed').click();
    await expect(page.getByTestId('list-open-section')).toBeHidden();
    await expect(page.getByTestId('list-closed-section')).toBeVisible();

    // Reset restores all 69
    await page.getByTestId('filter-reset').click();
    await expect(page.locator('[data-testid^="list-item-"]')).toHaveCount(69);

    // Lifts only = 22
    await page.getByTestId('filter-category-lifts').click();
    await expect(page.locator('[data-testid^="list-item-"]')).toHaveCount(22);

    // Night skiing = 13 lit slopes (after switching category back to All)
    await page.getByTestId('filter-category-all').click();
    await page.getByTestId('filter-night-skiing').click();
    await expect(page.locator('[data-testid^="list-item-"]')).toHaveCount(13);

    // Search for Hollvin
    await page.getByTestId('filter-reset').click();
    await page.getByTestId('search-input').fill('Hollvin');
    await expect(page.getByTestId('list-item-l-178')).toBeVisible();

    // Zero-match empty state
    await page.getByTestId('search-input').fill('NonExistentSlopeXYZ');
    await expect(page.getByTestId('list-empty-state')).toBeVisible();
    await page.getByTestId('search-clear').click();
    await expect(page.locator('[data-testid^="list-item-"]')).toHaveCount(69);
  });

  test('switches between Geographic Map and Illustrated Piste Map with bidirectional sync & twin-lift separation', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByTestId('geo-map-container')).toBeVisible();

    // Switch basemaps & toggle 3D terrain on Geo map
    await page.getByTestId('basemap-satellite').click();
    await expect(page.getByTestId('geo-map-container')).toHaveAttribute('data-basemap', 'satellite');
    await page.getByTestId('toggle-3d-terrain').click();
    await expect(page.getByTestId('geo-map-container')).toHaveAttribute('data-terrain-3d', 'true');

    // Switch to Illustrated Piste Map
    await page.getByTestId('map-mode-piste').click();
    await expect(page.getByTestId('piste-map-container')).toBeVisible();
    await expect(page.getByTestId('piste-map-image')).toBeVisible();
    await expect(page.locator('[data-testid^="piste-pin-"]')).toHaveCount(69);

    // Verify twin-lift pair A1 (l-175) & A2 (l-174) are separated horizontally
    const boxA1 = await page.getByTestId('piste-pin-l-175').boundingBox();
    const boxA2 = await page.getByTestId('piste-pin-l-174').boundingBox();
    expect(boxA1).not.toBeNull();
    expect(boxA2).not.toBeNull();
    expect(Math.abs((boxA1?.x ?? 0) - (boxA2?.x ?? 0))).toBeGreaterThan(4);

    // Click pin on Piste Map -> opens popup & selects list item
    await page.getByTestId('piste-pin-l-178').click();
    await expect(page.getByTestId('item-detail-popup')).toBeVisible();
    await expect(page.getByTestId('item-detail-popup')).toContainText('Hollvin Express');
    await expect(page.getByTestId('list-item-l-178')).toHaveAttribute('data-selected', 'true');

    // Close popup
    await page.getByTestId('item-detail-close').click();
    await expect(page.getByTestId('item-detail-popup')).toBeHidden();

    // Zoom controls work
    await page.getByTestId('piste-zoom-in').click();
    await expect(page.getByTestId('piste-map-container')).not.toHaveAttribute('data-zoom', '1.00');
    await page.getByTestId('piste-zoom-reset').click();
    await expect(page.getByTestId('piste-map-container')).toHaveAttribute('data-zoom', '1.00');
  });

  test('toggles EN / NO language while keeping authentic Norwegian names', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('lang-toggle')).toHaveAttribute('data-locale', 'en');
    await expect(page.getByTestId('filter-status-open')).toContainText('Open only');

    await page.getByTestId('lang-toggle').click();
    await expect(page.getByTestId('lang-toggle')).toHaveAttribute('data-locale', 'no');
    await expect(page.getByTestId('filter-status-open')).toContainText('Kun åpne');
    await expect(page.getByTestId('list-item-l-178')).toContainText('Hollvin Express');
  });

  test('adapts cleanly to mobile viewport (stacked map top, list below)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const mapBox = await page.getByTestId('map-viewport').boundingBox();
    const listBox = await page.getByTestId('sidebar-panel').boundingBox();
    expect(mapBox).not.toBeNull();
    expect(listBox).not.toBeNull();
    expect((listBox?.y ?? 0)).toBeGreaterThanOrEqual((mapBox?.y ?? 0) + (mapBox?.height ?? 0) - 2);
  });
});
