<script lang="ts">
  import type { Editor } from "@tiptap/core";
  import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Code,
    Link,
    Sparkles,
  } from "lucide-svelte";
  import { Button } from "$lib/components/ui/button";
  import { Separator } from "$lib/components/ui/separator";
  import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    TooltipProvider,
  } from "$lib/components/ui/tooltip";

  interface Props {
    editor: Editor;
    onAITrigger?: (selection: string) => void;
  }

  const { editor, onAITrigger }: Props = $props();

  function toggleBold() {
    editor.chain().focus().toggleBold().run();
  }

  function toggleItalic() {
    editor.chain().focus().toggleItalic().run();
  }

  function toggleUnderline() {
    editor.chain().focus().toggleUnderline().run();
  }

  function toggleStrike() {
    editor.chain().focus().toggleStrike().run();
  }

  function toggleCode() {
    editor.chain().focus().toggleCode().run();
  }

  function setLink() {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("URL", previousUrl);

    if (url === null) return;

    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function triggerAI() {
    const selection = editor.state.doc.textBetween(
      editor.state.selection.from,
      editor.state.selection.to,
      " "
    );

    if (onAITrigger) {
      onAITrigger(selection);
    } else {
      // Dispatch custom event for AI inline chat
      const event = new CustomEvent("zen:ai-inline", {
        detail: { selection },
        bubbles: true,
      });
      document.dispatchEvent(event);
    }
  }

  // Check if formatting marks are active
  const isBold = $derived(editor.isActive("bold"));
  const isItalic = $derived(editor.isActive("italic"));
  const isUnderline = $derived(editor.isActive("underline"));
  const isStrike = $derived(editor.isActive("strike"));
  const isCode = $derived(editor.isActive("code"));
  const isLink = $derived(editor.isActive("link"));
</script>

<TooltipProvider delayDuration={200}>
  <div
    class="flex items-center gap-0.5 rounded-lg border border-border bg-popover p-1 shadow-lg backdrop-blur-sm"
    role="toolbar"
    aria-label="Text formatting"
  >
    <!-- Bold -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isBold ? "bg-accent text-accent-foreground" : ""}
            onclick={toggleBold}
            aria-pressed={isBold}
          >
            <Bold class="h-4 w-4" />
            <span class="sr-only">Bold</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Bold <kbd class="ml-1 text-xs opacity-60">⌘B</kbd></p>
      </TooltipContent>
    </Tooltip>

    <!-- Italic -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isItalic ? "bg-accent text-accent-foreground" : ""}
            onclick={toggleItalic}
            aria-pressed={isItalic}
          >
            <Italic class="h-4 w-4" />
            <span class="sr-only">Italic</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Italic <kbd class="ml-1 text-xs opacity-60">⌘I</kbd></p>
      </TooltipContent>
    </Tooltip>

    <!-- Underline -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isUnderline ? "bg-accent text-accent-foreground" : ""}
            onclick={toggleUnderline}
            aria-pressed={isUnderline}
          >
            <Underline class="h-4 w-4" />
            <span class="sr-only">Underline</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Underline <kbd class="ml-1 text-xs opacity-60">⌘U</kbd></p>
      </TooltipContent>
    </Tooltip>

    <!-- Strikethrough -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isStrike ? "bg-accent text-accent-foreground" : ""}
            onclick={toggleStrike}
            aria-pressed={isStrike}
          >
            <Strikethrough class="h-4 w-4" />
            <span class="sr-only">Strikethrough</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Strikethrough</p>
      </TooltipContent>
    </Tooltip>

    <!-- Code -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isCode ? "bg-accent text-accent-foreground" : ""}
            onclick={toggleCode}
            aria-pressed={isCode}
          >
            <Code class="h-4 w-4" />
            <span class="sr-only">Code</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Code <kbd class="ml-1 text-xs opacity-60">⌘E</kbd></p>
      </TooltipContent>
    </Tooltip>

    <!-- Link -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="icon-sm"
            class={isLink ? "bg-accent text-accent-foreground" : ""}
            onclick={setLink}
            aria-pressed={isLink}
          >
            <Link class="h-4 w-4" />
            <span class="sr-only">Add Link</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Add Link <kbd class="ml-1 text-xs opacity-60">⌘K</kbd></p>
      </TooltipContent>
    </Tooltip>

    <Separator orientation="vertical" class="mx-1 h-6" />

    <!-- AI Button -->
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="ghost"
            size="sm"
            class="h-8 gap-1.5 px-2 text-violet-500 hover:text-violet-600 hover:bg-violet-500/10"
            onclick={triggerAI}
          >
            <Sparkles class="h-4 w-4" />
            <span class="text-xs font-medium">AI</span>
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>
        <p>Ask AI <kbd class="ml-1 text-xs opacity-60">⌘J</kbd></p>
      </TooltipContent>
    </Tooltip>
  </div>
</TooltipProvider>
