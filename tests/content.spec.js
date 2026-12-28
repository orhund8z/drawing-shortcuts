const { test, expect } = require('@playwright/test');
const { openDrawing } = require('./fixture');

const bar = (page) => page.locator('[aria-label="Drawing shortcuts"]');
const button = (page, name) => page.getByRole('button', { name, exact: true });

for (const width of [1400, 1000, 760]) {
  test(`topPanel_whenWindowIs${width}Wide_thenStaysCentredAfterAutosave`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDrawing(page);
    const before = await bar(page).boundingBox();
    await page.evaluate(() => { document.getElementById('saved').textContent = 'Auto-saved at 10:07:31 PM'; });
    await page.waitForTimeout(400);
    const after = await bar(page).boundingBox();
    expect(Math.abs(after.x + after.width / 2 - width / 2)).toBeLessThan(2);
    expect(after).toEqual(before);
    const saved = await page.locator('#saved').boundingBox();
    const apart = after.x + after.width <= saved.x || after.y >= saved.y + saved.height;
    expect(apart).toBe(true);
  });
}

test('shapeKey_whenPressed_thenGoogleToolIsPicked', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('r');
  await page.waitForTimeout(200);
  await d.drag(200, 200);
  expect(await d.shapes()).toMatchObject([{ kind: 'Rectangle' }]);
});

test('connectorKey_whenPressed_thenElbowConnectorIsPicked', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('c');
  await page.waitForTimeout(200);
  await d.drag(200, 200);
  expect(await d.shapes()).toMatchObject([{ kind: 'elbow-connector' }]);
});

test('lines_whenLastStyleDiffers_thenArrowAndConnectorPointForwardAndLineIsPlain', async ({ page }) => {
  const d = await openDrawing(page);
  await d.frame.evaluate(() => { window.ends.start = 'docs-icon-line-start-arrow-notch-20'; });
  const filled = 'docs-icon-line-end-arrow-filled-20';
  const plain = 'docs-icon-line-end-20';
  const expected = [];
  for (const [key, end] of [['c', filled], ['l', plain], ['a', filled]]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(200);
    await d.drag(200 + 150 * expected.length, 200);
    expected.push({ start: 'docs-icon-line-start-20', end });
    await expect.poll(d.shapes).toMatchObject(expected);
  }
});

for (const key of ['a', 'c', 'l']) {
  test(`line_whenDrawnWith_${key}_thenNextClickOnlyDeselects`, async ({ page }) => {
    const d = await openDrawing(page);
    await page.keyboard.press(key);
    await page.waitForTimeout(200);
    await d.drag(200, 200);
    await page.waitForTimeout(300);
    await expect(d.frame.locator('#selectButton')).toHaveClass(/checked/);
    await expect(d.frame.locator('#lineEndMenuButton')).toBeVisible(); // the new line is still selected
    await page.mouse.click(...d.at(600, 350));
    await page.waitForTimeout(300);
    expect(await d.shapes()).toHaveLength(1);
    await expect(d.frame.locator('#lineEndMenuButton')).toBeHidden();
  });
}

test('line_whenNativeLineIsPicked_thenItsStyleIsLeftAlone', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('c');
  await page.waitForTimeout(200);
  await d.frame.click('#lineMenuButton');
  await d.frame.click('.sketchy-icon-line');
  await d.drag(200, 200);
  await page.waitForTimeout(700);
  expect(await d.shapes()).toMatchObject([{ kind: 'line', end: 'docs-icon-line-end-20' }]);
});

test('help_whenOpenInSmallWindow_thenFitsOnScreen', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 640 });
  await openDrawing(page);
  await button(page, 'Help and settings (?)').click();
  const help = page.getByRole('region', { name: 'Drawing Shortcuts help' });
  await expect(help).toContainText('Connector');
  await expect(help.getByRole('link', { name: 'Report a problem' })).toHaveAttribute('href', /drawing-shortcuts\/issues$/);
  const box = await help.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(640);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
});

test('eraser_whenNativeToolIsPicked_thenNewShapeSurvives', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('e');
  await page.waitForTimeout(100);
  await d.frame.click('#textboxButton');
  await d.drag(200, 200);
  await page.waitForTimeout(300);
  expect(await d.shapes()).toHaveLength(1);
});

test('eraser_whenShapeIsClicked_thenShapeIsDeleted', async ({ page }) => {
  const d = await openDrawing(page);
  await d.frame.click('#textboxButton');
  await d.drag(200, 200);
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await page.waitForTimeout(100);
  await page.mouse.click(...d.at(240, 225));
  await expect.poll(async () => (await d.shapes()).length).toBe(0);
});

test('pendingComponent_whenNativeToolIsPicked_thenComponentIsNotDrawn', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('x');
  await page.keyboard.press('6');
  await d.frame.click('#textboxButton');
  await d.drag(200, 200);
  await page.waitForTimeout(500);
  expect(await d.shapes()).toMatchObject([{ kind: 'Text box' }]);
});

test('components_whenPlacedFast_thenEachGetsItsOwnLabelAndFill', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('x');
  await page.keyboard.press('6');
  await page.mouse.click(...d.at(200, 200));
  await page.keyboard.press('2');
  await page.mouse.click(...d.at(500, 200));
  await page.keyboard.press('1');
  await page.mouse.click(...d.at(800, 200));
  await expect.poll(async () => (await d.shapes()).map((s) => s.text)).toEqual(['Service', 'DNS', 'User']);
  expect((await d.shapes()).map((s) => s.fill)).toEqual(['rgb(207, 226, 243)', 'rgb(217, 210, 233)', 'rgb(243, 243, 243)']);
});

test('component_whenKeyIsPressedTwice_thenKeepsPlacingUntilEscape', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('x');
  await page.keyboard.press('6');
  await page.waitForTimeout(100);
  await page.keyboard.press('6');
  await page.waitForTimeout(100);
  await page.mouse.click(...d.at(200, 200));
  await page.mouse.click(...d.at(500, 200));
  await expect.poll(async () => (await d.shapes()).map((s) => s.text)).toEqual(['Service', 'Service']);
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await page.mouse.click(...d.at(800, 200));
  await page.waitForTimeout(500);
  expect(await d.shapes()).toHaveLength(2);
});

test('component_whenDragFails_thenOldSelectionIsUntouchedAndErrorIsShown', async ({ page }) => {
  const d = await openDrawing(page);
  await d.frame.click('#textboxButton');
  await d.drag(200, 200); // stays selected
  await d.frame.evaluate(() => { window.brokenDrag = true; });
  await page.keyboard.press('x');
  await page.keyboard.press('6');
  await page.mouse.click(...d.at(600, 300));
  await expect(page.getByRole('status')).toContainText('new shape not found');
  expect(await d.shapes()).toMatchObject([{ kind: 'Text box', text: '', fill: '' }]);
});

test('shape_whenLabelIsMissingInEnglish_thenShowsErrorAndClosesMenu', async ({ page }) => {
  const d = await openDrawing(page, { labels: {} });
  await page.keyboard.press('r');
  await expect(page.getByRole('status')).toContainText('Rectangle not found');
  await expect(d.frame.locator('.goog-menu, .pal')).toHaveCount(0);
});

test('shape_whenUiIsNotEnglish_thenPositionIsUsed', async ({ page }) => {
  const d = await openDrawing(page, { lang: 'tr', labels: { 0: 'Dikdörtgen' } });
  await page.keyboard.press('r');
  await page.waitForTimeout(200);
  await d.drag(200, 200);
  expect(await d.shapes()).toMatchObject([{ kind: 'Dikdörtgen' }]);
});

test('digit_whenLayoutIsAzerty_thenPhysicalKeyPicksComponent', async ({ page }) => {
  const d = await openDrawing(page);
  await page.keyboard.press('x');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '§', code: 'Digit6', text: '§' });
  await page.mouse.click(...d.at(300, 300));
  await expect.poll(async () => (await d.shapes()).map((s) => s.text)).toEqual(['Service']);
});

test('help_whenShortcutsAreTurnedOff_thenKeysReachGoogleUntilTurnedOn', async ({ page }) => {
  const d = await openDrawing(page);
  await button(page, 'Help and settings (?)').click();
  await page.getByRole('button', { name: 'Turn shortcuts off' }).click();
  await expect(bar(page)).toHaveCount(0);
  await page.keyboard.press('r');
  await page.waitForTimeout(200);
  await d.drag(200, 200);
  expect(await d.shapes()).toHaveLength(0);
  if (process.env.SHOT_OFF) await page.screenshot({ path: process.env.SHOT_OFF, clip: { x: 0, y: 0, width: 1400, height: 140 } });
  await page.getByRole('switch', { name: 'Drawing Shortcuts' }).click();
  await expect(button(page, 'Rectangle (R)')).toBeVisible();
  await expect(page.getByRole('switch')).toHaveCount(0);
});

for (const width of [1400, 760, 420]) {
  test(`offSwitch_whenWindowIs${width}Wide_thenSitsOnTheRightWithoutOverlap`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDrawing(page);
    await button(page, 'Help and settings (?)').click();
    await page.getByRole('button', { name: 'Turn shortcuts off' }).click();
    await page.evaluate(() => { document.getElementById('saved').textContent = 'Auto-saved at 10:07:31 PM'; });
    await page.waitForTimeout(400);
    const box = await page.getByRole('switch').boundingBox();
    const saved = await page.locator('#saved').boundingBox();
    const edge = box.x + box.width; // right beside the autosave text, or at the right edge below the header
    expect(Math.min(Math.abs(saved.x - edge), Math.abs(width - edge))).toBeLessThan(60);
    expect(box.x + box.width <= saved.x || box.y >= saved.y + saved.height).toBe(true);
  });
}
