/**
 * Ghost Text AI Suggestion Extension for Tiptap
 *
 * Displays AI-generated suggestion text in a lighter color after the cursor.
 * Users can accept suggestions with Tab or dismiss with Escape/continue typing.
 */

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { EditorView } from "@tiptap/pm/view";

// ============================================================================
// Types
// ============================================================================

/** Configuration options for the GhostText extension */
export interface GhostTextOptions {
  /** Debounce delay in ms before triggering suggestion (default: 500) */
  debounceMs: number;
  /** CSS class for the ghost text decoration (default: 'ghost-text') */
  className: string;
  /** Callback fired when suggestion should be fetched */
  onSuggestionRequest?: (context: SuggestionContext) => void;
}

/** Context provided when requesting a suggestion */
export interface SuggestionContext {
  /** Text content before the cursor */
  textBefore: string;
  /** Text content after the cursor */
  textAfter: string;
  /** Current cursor position */
  position: number;
  /** Full document text */
  fullText: string;
}

/** Plugin state for managing ghost text */
interface GhostTextState {
  /** Current suggestion text to display */
  suggestion: string | null;
  /** Position where the suggestion should appear */
  position: number | null;
  /** Whether suggestion is currently visible */
  isVisible: boolean;
}

// ============================================================================
// Plugin Key & State Management
// ============================================================================

export const ghostTextPluginKey = new PluginKey<GhostTextState>("ghostText");

/** Get the current ghost text state from editor */
function getGhostTextState(view: EditorView): GhostTextState | undefined {
  return ghostTextPluginKey.getState(view.state);
}

// ============================================================================
// Debounce Utility
// ============================================================================

function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number
): { call: (...args: Parameters<T>) => void; cancel: () => void } {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return {
    call: (...args: Parameters<T>) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        fn(...args);
        timeoutId = null;
      }, delay);
    },
    cancel: () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    },
  };
}

// ============================================================================
// Ghost Text Extension
// ============================================================================

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    ghostText: {
      /** Set the ghost text suggestion */
      setGhostSuggestion: (text: string) => ReturnType;
      /** Accept the current ghost suggestion */
      acceptGhostSuggestion: () => ReturnType;
      /** Dismiss the current ghost suggestion */
      dismissGhostSuggestion: () => ReturnType;
    };
  }
}

export const GhostText = Extension.create<GhostTextOptions>({
  name: "ghostText",

  addOptions() {
    return {
      debounceMs: 500,
      className: "ghost-text",
      onSuggestionRequest: undefined,
    };
  },

  addCommands() {
    return {
      setGhostSuggestion:
        (text: string) =>
        ({ view, tr }) => {
          const { selection } = tr;
          const position = selection.from;

          view.dispatch(
            tr.setMeta(ghostTextPluginKey, {
              type: "SET_SUGGESTION",
              suggestion: text,
              position,
            })
          );

          return true;
        },

      acceptGhostSuggestion:
        () =>
        ({ view, tr, chain }) => {
          const state = getGhostTextState(view);
          if (!state?.suggestion || !state.isVisible) {
            return false;
          }

          // Insert the suggestion text at current position
          chain()
            .insertContent(state.suggestion)
            .setMeta(ghostTextPluginKey, { type: "DISMISS" })
            .run();

          return true;
        },

      dismissGhostSuggestion:
        () =>
        ({ view, tr }) => {
          const state = getGhostTextState(view);
          if (!state?.isVisible) {
            return false;
          }

          view.dispatch(tr.setMeta(ghostTextPluginKey, { type: "DISMISS" }));

          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        const view = editor.view;
        const state = getGhostTextState(view);

        if (state?.suggestion && state.isVisible) {
          return editor.commands.acceptGhostSuggestion();
        }

        return false;
      },

      Escape: ({ editor }) => {
        const view = editor.view;
        const state = getGhostTextState(view);

        if (state?.isVisible) {
          return editor.commands.dismissGhostSuggestion();
        }

        return false;
      },
    };
  },

  addProseMirrorPlugins() {
    const extension = this;
    const { debounceMs, className, onSuggestionRequest } = this.options;

    // Create debounced suggestion request
    const debouncedRequest = debounce((view: EditorView) => {
      if (!onSuggestionRequest) return;

      const { state } = view;
      const { selection, doc } = state;
      const { from } = selection;

      // Get text context for AI
      const fullText = doc.textContent;
      const textBefore = doc.textBetween(0, from, " ");
      const textAfter = doc.textBetween(from, doc.content.size, " ");

      onSuggestionRequest({
        textBefore,
        textAfter,
        position: from,
        fullText,
      });
    }, debounceMs);

    return [
      new Plugin<GhostTextState>({
        key: ghostTextPluginKey,

        state: {
          init(): GhostTextState {
            return {
              suggestion: null,
              position: null,
              isVisible: false,
            };
          },

          apply(tr, value): GhostTextState {
            const meta = tr.getMeta(ghostTextPluginKey);

            if (meta?.type === "SET_SUGGESTION") {
              return {
                suggestion: meta.suggestion,
                position: meta.position,
                isVisible: true,
              };
            }

            if (meta?.type === "DISMISS") {
              return {
                suggestion: null,
                position: null,
                isVisible: false,
              };
            }

            // If document changed (user is typing), dismiss suggestion
            if (tr.docChanged && value.isVisible) {
              return {
                suggestion: null,
                position: null,
                isVisible: false,
              };
            }

            // Update position if selection moved
            if (tr.selectionSet && value.isVisible) {
              return {
                ...value,
                position: tr.selection.from,
              };
            }

            return value;
          },
        },

        props: {
          decorations(state) {
            const pluginState = this.getState(state);

            if (
              !pluginState?.suggestion ||
              !pluginState.isVisible ||
              pluginState.position === null
            ) {
              return DecorationSet.empty;
            }

            // Create a widget decoration that displays ghost text after cursor
            const widget = Decoration.widget(
              pluginState.position,
              () => {
                const span = document.createElement("span");
                span.className = className;
                span.textContent = pluginState.suggestion;
                span.setAttribute("data-ghost-text", "true");
                // Inline styles as fallback
                span.style.cssText = `
                  color: var(--color-ghost, #9ca3af);
                  font-style: italic;
                  pointer-events: none;
                  user-select: none;
                `;
                return span;
              },
              {
                side: 1, // Place after the cursor position
                key: "ghost-text-widget",
              }
            );

            return DecorationSet.create(state.doc, [widget]);
          },

          handleKeyDown(view, event) {
            // Cancel pending suggestion request on any keypress
            debouncedRequest.cancel();

            // Don't trigger suggestions for modifier keys, arrows, etc.
            const ignoredKeys = [
              "Tab",
              "Escape",
              "Shift",
              "Control",
              "Alt",
              "Meta",
              "ArrowUp",
              "ArrowDown",
              "ArrowLeft",
              "ArrowRight",
              "Home",
              "End",
              "PageUp",
              "PageDown",
            ];

            if (!ignoredKeys.includes(event.key)) {
              // Schedule new suggestion request after typing pause
              debouncedRequest.call(view);
            }

            return false;
          },
        },

        view() {
          return {
            destroy() {
              debouncedRequest.cancel();
            },
          };
        },
      }),
    ];
  },
});

// ============================================================================
// External API for Parent Components
// ============================================================================

/** Reference to the editor for external trigger */
let editorRef: {
  commands: {
    setGhostSuggestion: (text: string) => boolean;
    dismissGhostSuggestion: () => boolean;
  };
} | null = null;

/**
 * Register the editor instance for external ghost text control.
 * Call this from ZenEditor after editor creation.
 */
export function registerGhostTextEditor(
  editor: typeof editorRef
): () => void {
  editorRef = editor;
  return () => {
    editorRef = null;
  };
}

/**
 * Trigger a ghost text suggestion from outside the extension.
 * Parent components can call this to display AI-generated suggestions.
 *
 * @param text - The suggestion text to display
 * @returns true if successful, false if editor not registered
 *
 * @example
 * ```ts
 * // In your AI response handler:
 * triggerGhostSuggestion("the completed sentence...");
 * ```
 */
export function triggerGhostSuggestion(text: string): boolean {
  if (!editorRef) {
    console.warn(
      "[GhostText] Editor not registered. Call registerGhostTextEditor first."
    );
    return false;
  }

  return editorRef.commands.setGhostSuggestion(text);
}

/**
 * Dismiss any currently displayed ghost suggestion.
 *
 * @returns true if successful, false if editor not registered
 */
export function dismissGhostSuggestion(): boolean {
  if (!editorRef) {
    return false;
  }

  return editorRef.commands.dismissGhostSuggestion();
}

export default GhostText;
