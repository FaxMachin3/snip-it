import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('isolated renderer retains validated snippet persistence', async () => {
  const userData = await mkdtemp(join(tmpdir(), 'snip-it-security-'));
  const app = await electron.launch({ args: ['.', `--user-data-dir=${userData}`] });
  try {
    const page = await app.firstWindow();
    await expect(page).toHaveTitle('Snip It');
    await page.waitForFunction(() => !!window.snipIt);
    const isolation = await page.evaluate(() => ({
      require: typeof (window as any).require,
      process: typeof (window as any).process,
      invoke: typeof (window.snipIt as any).invoke,
    }));
    expect(isolation).toEqual({require:'undefined',process:'undefined',invoke:'undefined'});
    const preferences = await app.evaluate(({BrowserWindow}) => {
      const p = BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();
      return {nodeIntegration:p.nodeIntegration,contextIsolation:p.contextIsolation,sandbox:p.sandbox};
    });
    expect(preferences).toEqual({nodeIntegration:false,contextIsolation:true,sandbox:true});
    await page.waitForFunction(async () => (await window.snipIt.getStore()) !== null);
    const saved = await page.evaluate(() => window.snipIt.getStore());
    const rejected = await page.evaluate(async () => {
      try { await window.snipIt.setStore('{"malformed":true}'); return false; }
      catch { return true; }
    });
    expect(rejected).toBe(true);
    expect(await page.evaluate(() => window.snipIt.getStore())).toBe(saved);
    // Exercise snippet creation through the actual UI and ensure it survives reload.
    await page.getByPlaceholder('* e.g. Add two number').fill('Security regression snippet');
    await page.getByPlaceholder('* e.g. Takes in two number as input and returns the summation of them').fill('Persisted without renderer Node access');
    await page.getByRole('button', {name:'Add',exact:true}).click();
    await expect.poll(async () => page.evaluate(async () => JSON.parse((await window.snipIt.getStore())!).languages.some((l:any) => l.snippets.some((s:any) => s.title === 'Security regression snippet')))).toBe(true);
    await page.reload();
    await expect(page.getByText('Security regression snippet',{exact:true})).toBeVisible();
  } finally {
    await app.close();
    await rm(userData,{recursive:true,force:true});
  }
});
