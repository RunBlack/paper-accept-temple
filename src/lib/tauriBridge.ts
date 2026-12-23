// Safe runtime bridge between Web browser and Tauri v2 desktop container.

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window;
}

export async function toggleTauriMiniMode(enabled: boolean): Promise<boolean> {
  if (!isTauriRuntime()) {
    return enabled;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('set_mini_widget_mode', { enabled });
  } catch (err) {
    console.warn('[TauriBridge] set_mini_widget_mode fallback:', err);
    return enabled;
  }
}

export async function setTauriAlwaysOnTop(alwaysOnTop: boolean): Promise<boolean> {
  if (!isTauriRuntime()) {
    return alwaysOnTop;
  }
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('set_always_on_top', { alwaysOnTop });
  } catch (err) {
    console.warn('[TauriBridge] set_always_on_top fallback:', err);
    return alwaysOnTop;
  }
}
