import { test, expect } from '@playwright/test';

test('create, filter, search, complete, reload and delete tasks on desktop and mobile', async ({ page }, testInfo) => {
  const prefix = 'UI検証-' + Date.now();
  const title = prefix + ' 小さな一歩を進める';
  const unsafeTitle = prefix + ' <img src=x onerror="window.injected=true">';
  const ids: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto('./');
    await expect(page.locator('#connection-label')).toHaveText('同期済み');
    await page.getByRole('textbox', { name: '新しいタスク', exact: true }).fill(title);
    const created = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/todos'));
    await page.getByRole('button', { name: '追加する', exact: true }).click();
    ids.push((await (await created).json()).id);
    await expect(page.locator('.task-title').filter({ hasText: title })).toBeVisible();
    await expect(page.locator('#new-title')).toHaveValue('');
    await expect(page.locator('#new-title')).toBeFocused();
    await page.getByRole('textbox', { name: '新しいタスク', exact: true }).fill(unsafeTitle);
    const second = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/todos'));
    await page.getByRole('button', { name: '追加する', exact: true }).click();
    ids.push((await (await second).json()).id);
    await expect(page.locator('.task-title').filter({ hasText: unsafeTitle })).toBeVisible();
    expect(await page.evaluate(() => 'injected' in window)).toBe(false);
    await page.getByRole('checkbox', { name: title + ' を完了にする', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: title + ' を未完了にする', exact: true })).toBeChecked();
    await page.locator('[data-filter="completed"]').click();
    await expect(page.locator('.task-title').filter({ hasText: title })).toBeVisible();
    await expect(page.locator('.task-title').filter({ hasText: unsafeTitle })).toHaveCount(0);
    await page.locator('[data-filter="active"]').click();
    await expect(page.locator('.task-title').filter({ hasText: title })).toHaveCount(0);
    await page.locator('[data-filter="all"]').click();
    await page.getByRole('searchbox', { name: 'タスクを検索', exact: true }).fill(prefix);
    await expect(page.locator('.task')).toHaveCount(2);
    await page.screenshot({ path: '.local/ui-desktop.png', fullPage: true });
    await page.getByRole('searchbox').fill(prefix + ' 該当なし');
    await expect(page.locator('#empty-title')).toHaveText('一致するタスクがありません');
    await page.reload();
    await expect(page.getByRole('checkbox', { name: title + ' を未完了にする', exact: true })).toBeChecked();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('searchbox').fill(prefix);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: '.local/ui-mobile.png', fullPage: true });
    await page.getByRole('button', { name: title + ' を削除', exact: true }).click();
    await expect(page.locator('.task-title').filter({ hasText: title })).toHaveCount(0);
    await page.getByRole('button', { name: unsafeTitle + ' を削除', exact: true }).click();
    await expect(page.locator('.task-title').filter({ hasText: unsafeTitle })).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    for (const id of ids) await fetch(new URL('todos/' + id, String(testInfo.project.use.baseURL)), { method: 'DELETE' });
  }
});

test('load failure can be retried and failed saves preserve input', async ({ page }) => {
  await page.route('**/todos', (route) => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('タスクを読み込めませんでした');
  await expect(page.locator('#connection-label')).toHaveText('未接続');
  await page.unroute('**/todos');
  await page.getByRole('button', { name: 'タスクを再読み込み', exact: true }).click();
  await expect(page.locator('#connection-label')).toHaveText('同期済み');
  await expect(page.getByRole('alert')).toBeHidden();
  await page.route('**/todos', (route) => route.request().method() === 'POST' ? route.fulfill({ status: 503, body: '{}' }) : route.continue());
  await page.locator('#new-title').fill('失敗しても消えない入力');
  await page.getByRole('button', { name: '追加する', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('変更を保存できませんでした');
  await expect(page.locator('#new-title')).toHaveValue('失敗しても消えない入力');
  await expect(page.locator('#add-button')).toBeEnabled();
});
