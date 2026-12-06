export function trustedRenderer(event: Electron.IpcMainInvokeEvent, win: Electron.BrowserWindow | null, expected: string) {
  if (!win || win.isDestroyed() || event.sender !== win.webContents ||
      !event.senderFrame || event.senderFrame !== win.webContents.mainFrame) throw new Error('Untrusted IPC sender');
  const actual = new URL(event.senderFrame.url);
  const allowed = new URL(expected);
  actual.hash = ''; allowed.hash = '';
  if (actual.href !== allowed.href) throw new Error('Untrusted IPC origin');
}

export function validateStore(payload: unknown): string {
  if (typeof payload !== 'string' || payload.length > 5 * 1024 * 1024) throw new Error('Invalid store payload');
  const state = JSON.parse(payload);
  const text = (value: unknown) => typeof value === 'string';
  const snippet = (s: any) => s && text(s.id) && text(s.title) && text(s.description) && text(s.code);
  if (!state || !Array.isArray(state.languages) || state.languages.length > 100 ||
      !state.languages.every((l: any) => l && text(l.id) && text(l.language) && text(l.defaultCode) &&
        Array.isArray(l.snippets) && l.snippets.length <= 10000 && l.snippets.every(snippet)) ||
      !state.selectedLanguage || !state.languages.some((l: any) => l.id === state.selectedLanguage.id) ||
      (state.selectedSnippet !== null && !snippet(state.selectedSnippet)) ||
      !['ADD', 'VIEW', 'MODIFY'].includes(state.crudMode)) throw new Error('Invalid store state');
  return payload;
}
