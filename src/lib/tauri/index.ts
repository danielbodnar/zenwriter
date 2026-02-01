/**
 * Tauri API Exports
 *
 * Centralizes all Tauri command wrappers for cleaner imports.
 */

// Document commands
export {
  saveDocument,
  loadDocument,
  listDocuments,
  deleteDocument,
  getLastDocument,
} from "./commands.js";

// Plugin bindings
export {
  // Core
  isTauri,
  
  // OS
  getOsInfo,
  type OsInfo,
  
  // Dialog
  openFileDialog,
  saveFileDialog,
  showMessage,
  askConfirmation,
  type OpenDialogOptions,
  type SaveDialogOptions,
  
  // Clipboard
  copyToClipboard,
  readFromClipboard,
  
  // Notification
  sendNotification,
  type NotificationOptions,
  
  // Shell
  openUrl,
  openPath,
  
  // Store
  storeGet,
  storeSet,
  storeDelete,
  storeKeys,
  
  // Global Shortcut
  registerGlobalShortcut,
  unregisterGlobalShortcut,
  
  // Process
  exitApp,
  restartApp,
  
  // CLI
  getCliMatches,
  type CliMatches,
  
  // Log
  logInfo,
  logWarn,
  logError,
  logDebug,
  
  // HTTP
  httpFetch,
  type HttpOptions,
  
  // Positioner
  moveWindow,
  type WindowPosition,
} from "./plugins.js";
