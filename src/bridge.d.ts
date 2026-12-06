interface Window {
  snipIt: {
    getStore(): Promise<string | null>;
    setStore(value: string): Promise<void>;
    checkUpdate(): Promise<null | { error: { message: string } }>;
    startDownload(): Promise<void>;
    quitAndInstall(): Promise<void>;
    onUpdateAvailable(callback: (value: VersionInfo) => void): () => void;
    onUpdateError(callback: (value: ErrorType) => void): () => void;
    onDownloadProgress(callback: (value: import('electron-updater').ProgressInfo) => void): () => void;
    onUpdateDownloaded(callback: () => void): () => void;
  };
}
