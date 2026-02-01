/**
 * Document Store
 *
 * Reactive document management using Svelte 5 runes with
 * auto-save functionality and persistence layer integration.
 */

import {
  saveDocument as persistDocument,
  loadDocument as fetchDocument,
  listDocuments as fetchDocuments,
  deleteDocument as removeDocument,
  getLastDocument,
} from "$lib/tauri/commands.js";

// ============================================================================
// Types
// ============================================================================

/** Document entity */
export interface Document {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Save status for UI feedback */
export type SaveStatus = "idle" | "saving" | "saved" | "error";

// ============================================================================
// Utilities
// ============================================================================

/** Generate a unique document ID */
function generateId(): string {
  return crypto.randomUUID();
}

/** Create a debounced function */
function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  ms: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, ms);
  };
}

// ============================================================================
// Store Factory
// ============================================================================

/**
 * Creates a document store instance with reactive state
 */
function createDocumentStore() {
  // Reactive state using Svelte 5 runes
  let currentDocument = $state<Document | null>(null);
  let documents = $state<Document[]>([]);
  let isLoading = $state(false);
  let saveStatus = $state<SaveStatus>("idle");
  let lastSavedContent = $state<string>("");
  let error = $state<string | null>(null);

  // Derived state
  const isDirty = $derived(
    currentDocument !== null && currentDocument.content !== lastSavedContent
  );

  const isSaving = $derived(saveStatus === "saving");

  const documentCount = $derived(documents.length);

  // Auto-save timeout reference
  let autoSaveTimeout: ReturnType<typeof setTimeout> | null = null;

  // ============================================================================
  // Internal Methods
  // ============================================================================

  /** Persist the current document to storage */
  async function persistCurrentDocument(): Promise<boolean> {
    if (!currentDocument) return false;

    saveStatus = "saving";
    error = null;

    const result = await persistDocument({
      ...currentDocument,
      updatedAt: new Date(),
    });

    if (result.ok) {
      saveStatus = "saved";
      lastSavedContent = currentDocument.content;

      // Update the document in the list
      const index = documents.findIndex((d) => d.id === currentDocument!.id);
      if (index >= 0) {
        documents[index] = { ...currentDocument, updatedAt: new Date() };
      } else {
        documents = [...documents, { ...currentDocument, updatedAt: new Date() }];
      }

      // Reset to idle after showing "saved" briefly
      setTimeout(() => {
        if (saveStatus === "saved") {
          saveStatus = "idle";
        }
      }, 2000);

      return true;
    }

    saveStatus = "error";
    error = result.error.message;
    return false;
  }

  /** Schedule an auto-save */
  function scheduleAutoSave(): void {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    autoSaveTimeout = setTimeout(() => {
      if (isDirty) {
        persistCurrentDocument();
      }
      autoSaveTimeout = null;
    }, 2000);
  }

  // ============================================================================
  // Public API
  // ============================================================================

  return {
    // Getters for reactive state
    get currentDocument() {
      return currentDocument;
    },
    get documents() {
      return documents;
    },
    get isLoading() {
      return isLoading;
    },
    get isDirty() {
      return isDirty;
    },
    get isSaving() {
      return isSaving;
    },
    get saveStatus() {
      return saveStatus;
    },
    get error() {
      return error;
    },
    get documentCount() {
      return documentCount;
    },

    /**
     * Create a new document and set it as current
     */
    createDocument(): Document {
      const now = new Date();
      const doc: Document = {
        id: generateId(),
        title: "Untitled",
        content: "",
        createdAt: now,
        updatedAt: now,
      };

      currentDocument = doc;
      lastSavedContent = "";
      saveStatus = "idle";
      error = null;

      // Auto-save new documents
      scheduleAutoSave();

      return doc;
    },

    /**
     * Load a document by ID and set it as current
     */
    async loadDocument(id: string): Promise<void> {
      isLoading = true;
      error = null;

      const result = await fetchDocument(id);

      if (result.ok && result.value) {
        currentDocument = result.value;
        lastSavedContent = result.value.content;
        saveStatus = "idle";
      } else if (!result.ok) {
        error = result.error.message;
      } else {
        error = "Document not found";
      }

      isLoading = false;
    },

    /**
     * Save the current document immediately
     */
    async saveDocument(): Promise<void> {
      if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = null;
      }
      await persistCurrentDocument();
    },

    /**
     * Update the current document's content
     */
    updateContent(content: string): void {
      if (!currentDocument) return;

      currentDocument = {
        ...currentDocument,
        content,
        updatedAt: new Date(),
      };

      scheduleAutoSave();
    },

    /**
     * Update the current document's title
     */
    updateTitle(title: string): void {
      if (!currentDocument) return;

      currentDocument = {
        ...currentDocument,
        title,
        updatedAt: new Date(),
      };

      scheduleAutoSave();
    },

    /**
     * Load all documents from storage
     */
    async listDocuments(): Promise<Document[]> {
      isLoading = true;
      error = null;

      const result = await fetchDocuments();

      if (result.ok) {
        documents = result.value;
      } else {
        error = result.error.message;
      }

      isLoading = false;
      return documents;
    },

    /**
     * Delete a document by ID
     */
    async deleteDocument(id: string): Promise<boolean> {
      error = null;

      const result = await removeDocument(id);

      if (result.ok) {
        documents = documents.filter((d) => d.id !== id);

        // Clear current document if it was deleted
        if (currentDocument?.id === id) {
          currentDocument = null;
          lastSavedContent = "";
          saveStatus = "idle";
        }

        return true;
      }

      error = result.error.message;
      return false;
    },

    /**
     * Initialize the store by loading documents and optionally
     * restoring the last edited document
     */
    async initialize(restoreLastDocument = true): Promise<void> {
      await this.listDocuments();

      if (restoreLastDocument) {
        const result = await getLastDocument();
        if (result.ok && result.value) {
          await this.loadDocument(result.value.id);
        } else if (documents.length === 0) {
          // Create a new document if none exist
          this.createDocument();
        }
      }
    },

    /**
     * Clear the current document without deleting it
     */
    clearCurrentDocument(): void {
      if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = null;
      }
      currentDocument = null;
      lastSavedContent = "";
      saveStatus = "idle";
      error = null;
    },

    /**
     * Clear any error state
     */
    clearError(): void {
      error = null;
    },
  };
}

// ============================================================================
// Singleton Export
// ============================================================================

/** Global document store instance */
export const documentStore = createDocumentStore();
