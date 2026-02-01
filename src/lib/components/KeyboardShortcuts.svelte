<script lang="ts">
  import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle,
    DialogDescription 
  } from "$lib/components/ui/dialog";
  import { Keyboard } from "lucide-svelte";

  interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }

  let { open, onOpenChange }: Props = $props();

  interface ShortcutGroup {
    title: string;
    shortcuts: Array<{
      keys: string[];
      description: string;
    }>;
  }

  const shortcutGroups: ShortcutGroup[] = [
    {
      title: "Editor",
      shortcuts: [
        { keys: ["/"], description: "Open slash command menu" },
        { keys: ["Cmd", "K"], description: "AI chat with selection" },
        { keys: ["Tab"], description: "Accept ghost suggestion" },
        { keys: ["Esc"], description: "Dismiss suggestion/menu" },
      ],
    },
    {
      title: "Formatting",
      shortcuts: [
        { keys: ["Cmd", "B"], description: "Bold" },
        { keys: ["Cmd", "I"], description: "Italic" },
        { keys: ["Cmd", "U"], description: "Underline" },
        { keys: ["Cmd", "Shift", "X"], description: "Strikethrough" },
        { keys: ["Cmd", "E"], description: "Inline code" },
      ],
    },
    {
      title: "View",
      shortcuts: [
        { keys: ["Cmd", "\\"], description: "Toggle AI sidebar" },
        { keys: ["Cmd", "."], description: "Toggle zen mode" },
        { keys: ["?"], description: "Show keyboard shortcuts" },
      ],
    },
    {
      title: "Navigation",
      shortcuts: [
        { keys: ["Cmd", "Z"], description: "Undo" },
        { keys: ["Cmd", "Shift", "Z"], description: "Redo" },
        { keys: ["Cmd", "A"], description: "Select all" },
      ],
    },
  ];

  // Format key for display (handle platform differences)
  function formatKey(key: string): string {
    // In a real app, you'd detect the platform
    const isMac = typeof navigator !== "undefined" && navigator.platform.includes("Mac");
    
    if (key === "Cmd") return isMac ? "⌘" : "Ctrl";
    if (key === "Shift") return isMac ? "⇧" : "Shift";
    if (key === "Alt") return isMac ? "⌥" : "Alt";
    if (key === "Ctrl") return isMac ? "⌃" : "Ctrl";
    if (key === "Tab") return "⇥";
    if (key === "Esc") return "⎋";
    if (key === "Enter") return "↵";
    
    return key;
  }
</script>

<Dialog {open} {onOpenChange}>
  <DialogContent class="max-w-2xl max-h-[85vh] overflow-hidden">
    <DialogHeader>
      <div class="flex items-center gap-2">
        <Keyboard class="h-5 w-5 text-muted-foreground" />
        <DialogTitle>Keyboard Shortcuts</DialogTitle>
      </div>
      <DialogDescription>
        Master these shortcuts to write faster and stay in flow.
      </DialogDescription>
    </DialogHeader>

    <div class="grid gap-6 py-4 overflow-y-auto max-h-[calc(85vh-10rem)] pr-2">
      {#each shortcutGroups as group}
        <div class="space-y-3">
          <h3 class="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            {group.title}
          </h3>
          <div class="space-y-2">
            {#each group.shortcuts as shortcut}
              <div class="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50 transition-colors">
                <span class="text-sm text-foreground">
                  {shortcut.description}
                </span>
                <div class="shortcut-key-combo flex items-center gap-1">
                  {#each shortcut.keys as key, index}
                    <kbd class="shortcut-key">
                      {formatKey(key)}
                    </kbd>
                    {#if index < shortcut.keys.length - 1}
                      <span class="text-muted-foreground text-xs">+</span>
                    {/if}
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>

    <div class="pt-4 border-t border-border">
      <p class="text-xs text-muted-foreground text-center">
        Press <kbd class="shortcut-key text-[10px] mx-1">?</kbd> anywhere to toggle this dialog
      </p>
    </div>
  </DialogContent>
</Dialog>

<style>
  .shortcut-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 24px;
    padding: 0 6px;
    font-size: 11px;
    font-weight: 500;
    font-family: ui-monospace, SFMono-Regular, monospace;
    background: var(--color-muted);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  }
</style>
