/**
 * Tauri API Exports
 *
 * Centralizes all Tauri command wrappers for cleaner imports.
 */

export {
  saveDocument,
  loadDocument,
  listDocuments,
  deleteDocument,
  getLastDocument,
} from "./commands.js";
