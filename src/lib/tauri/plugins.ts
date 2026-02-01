/**
 * TypeScript bindings for Tauri plugins
 * 
 * These provide type-safe access to all installed Tauri plugins.
 * Falls back gracefully when running in web preview mode.
 */

// Check if running in Tauri
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI__" in window;
}

// ============================================================================
// OS Plugin
// ============================================================================

export interface OsInfo {
  platform: string;
  version: string;
  osType: string;
  arch: string;
  family: string;
  hostname: string;
  locale: string | null;
}

export async function getOsInfo(): Promise<OsInfo> {
  if (!isTauri()) {
    return {
      platform: navigator.platform || "web",
      version: "unknown",
      osType: "web",
      arch: "unknown",
      family: "web",
      hostname: "localhost",
      locale: navigator.language,
    };
  }

  const { platform, version, type, arch, family, hostname, locale } = await import(
    "@tauri-apps/plugin-os"
  );

  return {
    platform: await platform(),
    version: await version(),
    osType: await type(),
    arch: await arch(),
    family: await family() ?? "unknown",
    hostname: await hostname() ?? "unknown",
    locale: await locale(),
  };
}

// ============================================================================
// Dialog Plugin
// ============================================================================

export interface OpenDialogOptions {
  title?: string;
  defaultPath?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
  multiple?: boolean;
  directory?: boolean;
}

export interface SaveDialogOptions {
  title?: string;
  defaultPath?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
}

export async function openFileDialog(
  options: OpenDialogOptions = {}
): Promise<string | string[] | null> {
  if (!isTauri()) {
    // Web fallback - use file input
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.multiple = options.multiple ?? false;
      if (options.filters?.length) {
        input.accept = options.filters
          .flatMap((f) => f.extensions.map((e) => `.${e}`))
          .join(",");
      }
      input.onchange = () => {
        const files = input.files;
        if (!files?.length) {
          resolve(null);
          return;
        }
        if (options.multiple) {
          resolve(Array.from(files).map((f) => f.name));
        } else {
          resolve(files[0].name);
        }
      };
      input.click();
    });
  }

  const { open } = await import("@tauri-apps/plugin-dialog");
  return open(options);
}

export async function saveFileDialog(
  options: SaveDialogOptions = {}
): Promise<string | null> {
  if (!isTauri()) {
    const filename = prompt("Save as:", options.defaultPath || "document.txt");
    return filename;
  }

  const { save } = await import("@tauri-apps/plugin-dialog");
  return save(options);
}

export async function showMessage(
  message: string,
  options: { title?: string; kind?: "info" | "warning" | "error" } = {}
): Promise<void> {
  if (!isTauri()) {
    alert(`${options.title ? options.title + "\n\n" : ""}${message}`);
    return;
  }

  const { message: showMsg } = await import("@tauri-apps/plugin-dialog");
  await showMsg(message, options);
}

export async function askConfirmation(
  message: string,
  options: { title?: string; kind?: "info" | "warning" | "error" } = {}
): Promise<boolean> {
  if (!isTauri()) {
    return confirm(`${options.title ? options.title + "\n\n" : ""}${message}`);
  }

  const { ask } = await import("@tauri-apps/plugin-dialog");
  return ask(message, options);
}

// ============================================================================
// Clipboard Plugin
// ============================================================================

export async function copyToClipboard(text: string): Promise<void> {
  if (!isTauri()) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const { writeText } = await import("@tauri-apps/plugin-clipboard-manager");
  await writeText(text);
}

export async function readFromClipboard(): Promise<string> {
  if (!isTauri()) {
    return navigator.clipboard.readText();
  }

  const { readText } = await import("@tauri-apps/plugin-clipboard-manager");
  return readText();
}

// ============================================================================
// Notification Plugin
// ============================================================================

export interface NotificationOptions {
  title: string;
  body?: string;
  icon?: string;
}

export async function sendNotification(
  options: NotificationOptions
): Promise<void> {
  if (!isTauri()) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(options.title, { body: options.body, icon: options.icon });
    } else if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        new Notification(options.title, { body: options.body, icon: options.icon });
      }
    }
    return;
  }

  const {
    isPermissionGranted,
    requestPermission,
    sendNotification: notify,
  } = await import("@tauri-apps/plugin-notification");

  let permissionGranted = await isPermissionGranted();
  if (!permissionGranted) {
    const permission = await requestPermission();
    permissionGranted = permission === "granted";
  }

  if (permissionGranted) {
    await notify(options);
  }
}

// ============================================================================
// Shell Plugin
// ============================================================================

export async function openUrl(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, "_blank");
    return;
  }

  const { open } = await import("@tauri-apps/plugin-shell");
  await open(url);
}

export async function openPath(path: string): Promise<void> {
  if (!isTauri()) {
    console.warn("Cannot open path in web mode:", path);
    return;
  }

  const { open } = await import("@tauri-apps/plugin-shell");
  await open(path);
}

// ============================================================================
// Store Plugin (persistent key-value storage)
// ============================================================================

let storeInstance: Awaited<ReturnType<typeof import("@tauri-apps/plugin-store").Store.load>> | null = null;

async function getStore() {
  if (!isTauri()) return null;
  
  if (!storeInstance) {
    const { Store } = await import("@tauri-apps/plugin-store");
    storeInstance = await Store.load("zen-writer-store.json");
  }
  return storeInstance;
}

export async function storeGet<T>(key: string): Promise<T | null> {
  if (!isTauri()) {
    const value = localStorage.getItem(`zen-store:${key}`);
    return value ? JSON.parse(value) : null;
  }

  const store = await getStore();
  const value = await store?.get<T>(key);
  return value !== undefined ? value : null;
}

export async function storeSet<T>(key: string, value: T): Promise<void> {
  if (!isTauri()) {
    localStorage.setItem(`zen-store:${key}`, JSON.stringify(value));
    return;
  }

  const store = await getStore();
  await store?.set(key, value);
  await store?.save();
}

export async function storeDelete(key: string): Promise<void> {
  if (!isTauri()) {
    localStorage.removeItem(`zen-store:${key}`);
    return;
  }

  const store = await getStore();
  await store?.delete(key);
  await store?.save();
}

export async function storeKeys(): Promise<string[]> {
  if (!isTauri()) {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith("zen-store:"))
      .map((k) => k.replace("zen-store:", ""));
  }

  const store = await getStore();
  return store?.keys() ?? [];
}

// ============================================================================
// Global Shortcut Plugin
// ============================================================================

type ShortcutHandler = () => void;
const shortcutHandlers = new Map<string, ShortcutHandler>();

export async function registerGlobalShortcut(
  shortcut: string,
  handler: ShortcutHandler
): Promise<void> {
  if (!isTauri()) {
    // Web fallback - use document keydown
    const keyHandler = (e: KeyboardEvent) => {
      const parts = shortcut.toLowerCase().split("+");
      const key = parts[parts.length - 1];
      const needsMeta = parts.includes("cmd") || parts.includes("meta");
      const needsCtrl = parts.includes("ctrl");
      const needsShift = parts.includes("shift");
      const needsAlt = parts.includes("alt");

      if (
        e.key.toLowerCase() === key &&
        e.metaKey === needsMeta &&
        e.ctrlKey === needsCtrl &&
        e.shiftKey === needsShift &&
        e.altKey === needsAlt
      ) {
        e.preventDefault();
        handler();
      }
    };
    document.addEventListener("keydown", keyHandler);
    shortcutHandlers.set(shortcut, handler);
    return;
  }

  const { register } = await import("@tauri-apps/plugin-global-shortcut");
  await register(shortcut, handler);
  shortcutHandlers.set(shortcut, handler);
}

export async function unregisterGlobalShortcut(shortcut: string): Promise<void> {
  if (!isTauri()) {
    shortcutHandlers.delete(shortcut);
    return;
  }

  const { unregister } = await import("@tauri-apps/plugin-global-shortcut");
  await unregister(shortcut);
  shortcutHandlers.delete(shortcut);
}

// ============================================================================
// Process Plugin
// ============================================================================

export async function exitApp(code: number = 0): Promise<void> {
  if (!isTauri()) {
    window.close();
    return;
  }

  const { exit } = await import("@tauri-apps/plugin-process");
  await exit(code);
}

export async function restartApp(): Promise<void> {
  if (!isTauri()) {
    window.location.reload();
    return;
  }

  const { relaunch } = await import("@tauri-apps/plugin-process");
  await relaunch();
}

// ============================================================================
// CLI Plugin
// ============================================================================

export interface CliMatches {
  args: Record<string, { value: string | boolean | string[] | null; occurrences: number }>;
  subcommand: { name: string; matches: CliMatches } | null;
}

export async function getCliMatches(): Promise<CliMatches | null> {
  if (!isTauri()) {
    // Parse URL search params as CLI args in web mode
    const params = new URLSearchParams(window.location.search);
    const args: CliMatches["args"] = {};
    params.forEach((value, key) => {
      args[key] = { value, occurrences: 1 };
    });
    return { args, subcommand: null };
  }

  const { getMatches } = await import("@tauri-apps/plugin-cli");
  return getMatches();
}

// ============================================================================
// Log Plugin
// ============================================================================

export async function logInfo(message: string): Promise<void> {
  console.info(message);
  if (!isTauri()) return;

  const { info } = await import("@tauri-apps/plugin-log");
  await info(message);
}

export async function logWarn(message: string): Promise<void> {
  console.warn(message);
  if (!isTauri()) return;

  const { warn } = await import("@tauri-apps/plugin-log");
  await warn(message);
}

export async function logError(message: string): Promise<void> {
  console.error(message);
  if (!isTauri()) return;

  const { error } = await import("@tauri-apps/plugin-log");
  await error(message);
}

export async function logDebug(message: string): Promise<void> {
  console.debug(message);
  if (!isTauri()) return;

  const { debug } = await import("@tauri-apps/plugin-log");
  await debug(message);
}

// ============================================================================
// HTTP Plugin
// ============================================================================

export interface HttpOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  body?: string | object;
  timeout?: number;
}

export async function httpFetch<T = unknown>(
  url: string,
  options: HttpOptions = {}
): Promise<{ data: T; status: number; headers: Record<string, string> }> {
  // Use native fetch for both Tauri and web (Tauri http plugin uses fetch API)
  const body = options.body
    ? typeof options.body === "string"
      ? options.body
      : JSON.stringify(options.body)
    : undefined;

  const headers = options.headers ?? {};
  if (options.body && typeof options.body === "object") {
    headers["Content-Type"] = "application/json";
  }

  const controller = new AbortController();
  const timeoutId = options.timeout
    ? setTimeout(() => controller.abort(), options.timeout)
    : undefined;

  try {
    const response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body,
      signal: controller.signal,
    });

    const data = await response.json();
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    return { data: data as T, status: response.status, headers: responseHeaders };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

// ============================================================================
// Positioner Plugin
// ============================================================================

export type WindowPosition =
  | "TopLeft"
  | "TopRight"
  | "BottomLeft"
  | "BottomRight"
  | "TopCenter"
  | "BottomCenter"
  | "LeftCenter"
  | "RightCenter"
  | "Center"
  | "TrayLeft"
  | "TrayBottomLeft"
  | "TrayRight"
  | "TrayBottomRight"
  | "TrayCenter"
  | "TrayBottomCenter";

export async function moveWindow(position: WindowPosition): Promise<void> {
  if (!isTauri()) {
    console.warn("Window positioning not available in web mode");
    return;
  }

  const { moveWindow: move } = await import("@tauri-apps/plugin-positioner");
  // Position enum mapping
  const positionMap: Record<WindowPosition, number> = {
    TopLeft: 0,
    TopRight: 1,
    BottomLeft: 2,
    BottomRight: 3,
    TopCenter: 4,
    BottomCenter: 5,
    LeftCenter: 6,
    RightCenter: 7,
    Center: 8,
    TrayLeft: 9,
    TrayBottomLeft: 10,
    TrayRight: 11,
    TrayBottomRight: 12,
    TrayCenter: 13,
    TrayBottomCenter: 14,
  };
  await move(positionMap[position]);
}
