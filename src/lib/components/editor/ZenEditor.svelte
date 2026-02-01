<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { Editor } from "@tiptap/core";
  import StarterKit from "@tiptap/starter-kit";
  import Placeholder from "@tiptap/extension-placeholder";
  import Typography from "@tiptap/extension-typography";
  import Link from "@tiptap/extension-link";
  import Underline from "@tiptap/extension-underline";
  import BubbleMenuExt from "@tiptap/extension-bubble-menu";
  
  import BubbleMenu from "./BubbleMenu.svelte";
  import SlashMenu from "./SlashMenu.svelte";
  import InlineChat from "./InlineChat.svelte";
  import { 
    GhostText, 
    registerGhostTextEditor,
    type SuggestionContext 
  } from "$lib/extensions/ghost-text";

  // Props
  let {
    content = "",
    placeholder = "Start writing...",
    onUpdate = (_html: string) => {},
    onWordCountChange = (_count: number) => {},
    onSuggestionRequest = (_context: SuggestionContext) => {},
    focusMode = false,
    ghostTextDebounceMs = 500,
    class: className = "",
  } = $props();

  // State
  let editorElement: HTMLElement | null = $state(null);
  let bubbleMenuElement: HTMLElement | null = $state(null);
  let editor: Editor | null = $state(null);
  let isEditorReady = $state(false);

  // Slash menu state
  let showSlashMenu = $state(false);
  let slashMenuPosition = $state({ x: 0, y: 0 });
  let slashQuery = $state("");

  // Inline chat state
  let showInlineChat = $state(false);
  let inlineChatPosition = $state({ x: 0, y: 0 });
  let selectedTextForChat = $state("");
  let selectionFrom = $state(0);
  let selectionTo = $state(0);

  // Ghost text cleanup function
  let unregisterGhostText: (() => void) | null = null;

  // Calculate word count from text
  function calculateWordCount(text: string): number {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(word => word.length > 0).length;
  }

  // Update focus classes on nodes
  function updateFocusClasses() {
    if (!editor || !focusMode || !editorElement) return;

    const { from } = editor.state.selection;
    const proseMirror = editorElement.querySelector('.ProseMirror');
    
    if (!proseMirror) return;

    // Remove existing focus classes
    proseMirror.querySelectorAll('.focus-active, .focus-dimmed').forEach(el => {
      el.classList.remove('focus-active', 'focus-dimmed');
    });

    // Find which top-level node contains the cursor
    let activeIndex = -1;

    editor.state.doc.forEach((node, offset, index) => {
      if (from >= offset && from <= offset + node.nodeSize) {
        activeIndex = index;
      }
    });

    // Apply classes to children
    const children = Array.from(proseMirror.children);
    children.forEach((child, index) => {
      if (index === activeIndex) {
        child.classList.add('focus-active');
      } else {
        child.classList.add('focus-dimmed');
      }
    });
  }

  // Clear focus classes
  function clearFocusClasses() {
    if (!editorElement) return;
    const proseMirror = editorElement.querySelector('.ProseMirror');
    if (proseMirror) {
      proseMirror.querySelectorAll('.focus-active, .focus-dimmed').forEach(el => {
        el.classList.remove('focus-active', 'focus-dimmed');
      });
    }
  }

  // Effect to handle focus mode changes
  $effect(() => {
    if (editor && focusMode) {
      updateFocusClasses();
    } else if (editor && !focusMode) {
      clearFocusClasses();
    }
  });

  onMount(() => {
    if (!editorElement) return;

    editor = new Editor({
      element: editorElement,
      extensions: [
        StarterKit.configure({
          heading: {
            levels: [1, 2, 3],
          },
          codeBlock: {
            HTMLAttributes: {
              class: "bg-muted rounded-lg p-4 font-mono text-sm",
            },
          },
        }),
        Placeholder.configure({
          placeholder,
          emptyEditorClass: "is-editor-empty",
        }),
        Typography,
        Link.configure({
          openOnClick: false,
          HTMLAttributes: {
            class: "text-primary underline underline-offset-2",
          },
        }),
        Underline,
        BubbleMenuExt.configure({
          element: bubbleMenuElement!,
        }),
        GhostText.configure({
          debounceMs: ghostTextDebounceMs,
          className: "ghost-text",
          onSuggestionRequest: (ctx: SuggestionContext) => onSuggestionRequest(ctx),
        }),
      ],
      content,
      editorProps: {
        attributes: {
          class: "prose-zen outline-none min-h-[calc(100vh-8rem)] p-8 max-w-3xl mx-auto",
        },
        handleKeyDown: (view, event) => {
          // Handle Cmd+K (or Ctrl+K) for inline chat with selection
          if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
            const { from, to, empty } = view.state.selection;
            
            if (!empty) {
              event.preventDefault();
              const text = view.state.doc.textBetween(from, to, " ");
              const coords = view.coordsAtPos(from);
              
              selectedTextForChat = text;
              selectionFrom = from;
              selectionTo = to;
              inlineChatPosition = { x: coords.left, y: coords.bottom };
              showInlineChat = true;
              
              return true;
            }
          }

          // Handle slash command trigger
          if (event.key === "/" && !showSlashMenu) {
            const { from } = view.state.selection;
            const coords = view.coordsAtPos(from);
            slashMenuPosition = { x: coords.left, y: coords.bottom + 8 };
            showSlashMenu = true;
            slashQuery = "";
            return false;
          }
          
          // Close slash menu on escape
          if (event.key === "Escape" && showSlashMenu) {
            showSlashMenu = false;
            return true;
          }

          // Close inline chat on escape (handled in InlineChat component, but also here as fallback)
          if (event.key === "Escape" && showInlineChat) {
            showInlineChat = false;
            return true;
          }
          
          return false;
        },
      },
      onUpdate: ({ editor }) => {
        const html = editor.getHTML();
        const text = editor.getText();
        onUpdate(html);
        onWordCountChange(calculateWordCount(text));

        // Update focus classes on content change
        if (focusMode) {
          requestAnimationFrame(updateFocusClasses);
        }
      },
      onSelectionUpdate: () => {
        // Update focus classes when selection changes
        if (focusMode) {
          requestAnimationFrame(updateFocusClasses);
        }
      },
      onCreate: ({ editor }) => {
        isEditorReady = true;
        
        // Initial word count
        const text = editor.getText();
        onWordCountChange(calculateWordCount(text));
        
        // Register editor for external ghost text control
        unregisterGhostText = registerGhostTextEditor(editor);
      },
    });
  });

  onDestroy(() => {
    // Cleanup ghost text registration
    unregisterGhostText?.();
    editor?.destroy();
  });

  // Handle slash menu command execution
  function executeSlashCommand(command: string) {
    if (!editor) return;
    
    // Delete the "/" character
    const { from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from: from - 1 - slashQuery.length, to: from }).run();
    
    switch (command) {
      case "heading1":
        editor.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case "heading2":
        editor.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case "heading3":
        editor.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      case "bulletList":
        editor.chain().focus().toggleBulletList().run();
        break;
      case "orderedList":
        editor.chain().focus().toggleOrderedList().run();
        break;
      case "blockquote":
        editor.chain().focus().toggleBlockquote().run();
        break;
      case "codeBlock":
        editor.chain().focus().toggleCodeBlock().run();
        break;
      case "horizontalRule":
        editor.chain().focus().setHorizontalRule().run();
        break;
    }
    
    showSlashMenu = false;
  }

  // Handle inline chat accept - replace selected text with new text
  function handleInlineChatAccept(newText: string) {
    if (!editor) return;
    
    editor
      .chain()
      .focus()
      .deleteRange({ from: selectionFrom, to: selectionTo })
      .insertContentAt(selectionFrom, newText)
      .run();
    
    showInlineChat = false;
    selectedTextForChat = "";
  }

  // Handle inline chat reject - close without changes
  function handleInlineChatReject() {
    showInlineChat = false;
    editor?.commands.focus();
  }

  // Handle inline chat close
  function handleInlineChatClose() {
    showInlineChat = false;
    editor?.commands.focus();
  }

  // Export editor instance for parent components
  export function getEditor() {
    return editor;
  }
</script>

<div class="relative flex-1 {className}">
  <!-- Bubble Menu (selection toolbar) -->
  <div bind:this={bubbleMenuElement} class="z-50">
    {#if editor && isEditorReady}
      <BubbleMenu {editor} />
    {/if}
  </div>

  <!-- Main Editor Content -->
  <div
    bind:this={editorElement}
    class="editor-content"
  ></div>

  <!-- Slash Menu -->
  {#if showSlashMenu}
    <SlashMenu
      position={slashMenuPosition}
      query={slashQuery}
      onSelect={executeSlashCommand}
      onClose={() => (showSlashMenu = false)}
    />
  {/if}

  <!-- Inline Chat (Cmd+K with selection) -->
  {#if showInlineChat && editor}
    <InlineChat
      {editor}
      selectedText={selectedTextForChat}
      position={inlineChatPosition}
      onAccept={handleInlineChatAccept}
      onReject={handleInlineChatReject}
      onClose={handleInlineChatClose}
    />
  {/if}
</div>

<style>
  :global(.is-editor-empty:first-child::before) {
    content: attr(data-placeholder);
    float: left;
    pointer-events: none;
    height: 0;
    color: var(--color-muted-foreground);
  }

  :global(.ProseMirror) {
    outline: none;
  }

  :global(.ProseMirror p.is-editor-empty:first-child::before) {
    content: attr(data-placeholder);
    float: left;
    pointer-events: none;
    height: 0;
    color: var(--color-muted-foreground);
  }

  /* Focus mode transitions for child elements */
  :global(.ProseMirror > *) {
    transition: opacity 0.3s ease-out, transform 0.3s ease-out;
  }

  :global(.ProseMirror > .focus-dimmed) {
    opacity: 0.35;
  }

  :global(.ProseMirror > .focus-active) {
    opacity: 1;
    transform: scale(1.002);
  }
</style>
