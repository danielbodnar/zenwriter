<script lang="ts">
  import { untrack } from "svelte";
  import type { ComponentType } from "svelte";
  import Heading1 from "lucide-svelte/icons/heading-1";
  import Heading2 from "lucide-svelte/icons/heading-2";
  import Heading3 from "lucide-svelte/icons/heading-3";
  import List from "lucide-svelte/icons/list";
  import ListOrdered from "lucide-svelte/icons/list-ordered";
  import Quote from "lucide-svelte/icons/quote";
  import Code2 from "lucide-svelte/icons/code-2";
  import Minus from "lucide-svelte/icons/minus";
  import { Card } from "$lib/components/ui/card";
  import { ScrollArea } from "$lib/components/ui/scroll-area";

  interface CommandItem {
    id: string;
    label: string;
    description: string;
    icon: ComponentType;
    keywords?: string[];
  }

  interface Props {
    position: { x: number; y: number };
    query: string;
    onSelect: (command: string) => void;
    onClose: () => void;
  }

  const { position, query, onSelect, onClose }: Props = $props();

  let selectedIndex = $state(0);
  let menuElement: HTMLElement | null = $state(null);

  const commands: CommandItem[] = [
    {
      id: "heading1",
      label: "Heading 1",
      description: "Large section heading",
      icon: Heading1,
      keywords: ["h1", "title", "big"],
    },
    {
      id: "heading2",
      label: "Heading 2",
      description: "Medium section heading",
      icon: Heading2,
      keywords: ["h2", "subtitle"],
    },
    {
      id: "heading3",
      label: "Heading 3",
      description: "Small section heading",
      icon: Heading3,
      keywords: ["h3", "subheading"],
    },
    {
      id: "bulletList",
      label: "Bullet List",
      description: "Create a simple bullet list",
      icon: List,
      keywords: ["ul", "unordered", "dots"],
    },
    {
      id: "orderedList",
      label: "Numbered List",
      description: "Create a numbered list",
      icon: ListOrdered,
      keywords: ["ol", "ordered", "numbers"],
    },
    {
      id: "blockquote",
      label: "Quote",
      description: "Capture a quote",
      icon: Quote,
      keywords: ["citation", "blockquote"],
    },
    {
      id: "codeBlock",
      label: "Code Block",
      description: "Display code snippet",
      icon: Code2,
      keywords: ["pre", "code", "snippet", "programming"],
    },
    {
      id: "horizontalRule",
      label: "Divider",
      description: "Visual separator",
      icon: Minus,
      keywords: ["hr", "line", "separator", "break"],
    },
  ];

  // Filter commands based on query (search label, description, and keywords)
  let filteredCommands = $derived.by(() => {
    const q = query.toLowerCase().trim();
    if (!q) return commands;

    return commands.filter((cmd) => {
      const labelMatch = cmd.label.toLowerCase().includes(q);
      const descMatch = cmd.description.toLowerCase().includes(q);
      const keywordMatch = cmd.keywords?.some((kw) => kw.includes(q)) ?? false;
      return labelMatch || descMatch || keywordMatch;
    });
  });

  // Reset selection when filtered commands change
  $effect(() => {
    // Access filteredCommands to create dependency
    const count = filteredCommands.length;
    untrack(() => {
      if (selectedIndex >= count) {
        selectedIndex = Math.max(0, count - 1);
      }
    });
  });

  // Handle keyboard navigation
  function handleKeyDown(event: KeyboardEvent) {
    const count = filteredCommands.length;
    if (count === 0 && event.key !== "Escape") return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        event.stopPropagation();
        selectedIndex = (selectedIndex + 1) % count;
        scrollToSelected();
        break;
      case "ArrowUp":
        event.preventDefault();
        event.stopPropagation();
        selectedIndex = (selectedIndex - 1 + count) % count;
        scrollToSelected();
        break;
      case "Enter": {
        event.preventDefault();
        event.stopPropagation();
        const selected = filteredCommands[selectedIndex];
        if (selected) {
          onSelect(selected.id);
        }
        break;
      }
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        onClose();
        break;
      case "Tab":
        event.preventDefault();
        event.stopPropagation();
        // Tab acts like ArrowDown for quick navigation
        selectedIndex = (selectedIndex + 1) % count;
        scrollToSelected();
        break;
    }
  }

  function scrollToSelected() {
    // Small delay to ensure DOM is updated
    requestAnimationFrame(() => {
      const selectedEl = menuElement?.querySelector(
        `[data-index="${selectedIndex}"]`
      );
      selectedEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  // Handle click outside
  function handleClickOutside(event: MouseEvent) {
    if (menuElement && !menuElement.contains(event.target as Node)) {
      onClose();
    }
  }

  // Setup and cleanup event listeners using $effect
  $effect(() => {
    // Use capture phase to intercept before editor handles keys
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  });

  // Focus management - auto focus menu on mount
  $effect(() => {
    if (menuElement) {
      menuElement.focus();
    }
  });

  function handleItemClick(commandId: string) {
    onSelect(commandId);
  }

  function handleItemMouseEnter(index: number) {
    selectedIndex = index;
  }
</script>

<Card
  bind:ref={menuElement}
  class="fixed z-50 w-72 overflow-hidden p-0 shadow-xl"
  style="left: {position.x}px; top: {position.y}px;"
  tabindex={-1}
  role="listbox"
  aria-label="Slash commands"
  aria-activedescendant={filteredCommands[selectedIndex]?.id}
>
  <div class="border-b border-border px-3 py-2">
    <span class="text-xs font-medium text-muted-foreground">Basic blocks</span>
  </div>

  <ScrollArea class="max-h-80" orientation="vertical">
    {#if filteredCommands.length === 0}
      <div class="px-3 py-8 text-center">
        <p class="text-sm text-muted-foreground">No commands found</p>
        <p class="mt-1 text-xs text-muted-foreground/70">
          Try a different search term
        </p>
      </div>
    {:else}
      <div class="p-1" role="group">
        {#each filteredCommands as command, index (command.id)}
          {@const Icon = command.icon}
          <button
            id={command.id}
            data-index={index}
            type="button"
            class="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors
                   {index === selectedIndex
              ? 'bg-accent text-accent-foreground'
              : 'hover:bg-accent/50'}"
            onclick={() => handleItemClick(command.id)}
            onmouseenter={() => handleItemMouseEnter(index)}
            role="option"
            aria-selected={index === selectedIndex}
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background"
            >
              <Icon class="h-5 w-5 text-muted-foreground" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-medium">{command.label}</div>
              <div class="truncate text-xs text-muted-foreground">
                {command.description}
              </div>
            </div>
          </button>
        {/each}
      </div>
    {/if}
  </ScrollArea>

  {#if filteredCommands.length > 0}
    <div
      class="flex items-center justify-between border-t border-border px-3 py-1.5"
    >
      <div class="flex gap-2 text-xs text-muted-foreground">
        <span class="flex items-center gap-1">
          <kbd class="rounded border border-border bg-muted px-1.5 py-0.5"
            >↑↓</kbd
          >
          <span>navigate</span>
        </span>
        <span class="flex items-center gap-1">
          <kbd class="rounded border border-border bg-muted px-1.5 py-0.5"
            >↵</kbd
          >
          <span>select</span>
        </span>
      </div>
      <span class="text-xs text-muted-foreground">
        {filteredCommands.length} command{filteredCommands.length !== 1
          ? "s"
          : ""}
      </span>
    </div>
  {/if}
</Card>
