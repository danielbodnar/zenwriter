<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Send, Loader2 } from "lucide-svelte";

  interface Props {
    value: string;
    isLoading: boolean;
    onSubmit: () => void;
  }

  let { value = $bindable(), isLoading, onSubmit }: Props = $props();

  let textareaElement: HTMLTextAreaElement | null = $state(null);
  let isFocused = $state(false);

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  // Auto-resize textarea
  $effect(() => {
    if (textareaElement) {
      textareaElement.style.height = "auto";
      textareaElement.style.height = `${Math.min(textareaElement.scrollHeight, 150)}px`;
    }
  });
</script>

<div class="flex flex-col gap-2">
  <div 
    class="relative flex items-end gap-2 rounded-xl border transition-all duration-200 
           {isFocused ? 'border-ai-accent/50 ring-2 ring-ai-accent/20 bg-background' : 'border-input bg-muted/30'}"
  >
    <textarea
      bind:this={textareaElement}
      bind:value
      placeholder="Ask about your document..."
      class="min-h-[44px] flex-1 resize-none bg-transparent px-3 py-3 text-sm outline-none placeholder:text-muted-foreground/60"
      rows="1"
      disabled={isLoading}
      onkeydown={handleKeydown}
      onfocus={() => isFocused = true}
      onblur={() => isFocused = false}
    ></textarea>

    <Button
      size="sm"
      class="m-1.5 h-8 w-8 shrink-0 p-0 rounded-lg transition-all duration-200 
             {value.trim() && !isLoading ? 'bg-ai-accent hover:bg-ai-accent/90 text-white' : ''}"
      disabled={!value.trim() || isLoading}
      onclick={onSubmit}
    >
      {#if isLoading}
        <Loader2 class="h-4 w-4 animate-spin" />
      {:else}
        <Send class="h-4 w-4" />
      {/if}
    </Button>
  </div>

  <p class="text-center text-[10px] text-muted-foreground/60">
    <kbd class="rounded border border-border/50 bg-muted/50 px-1 text-[9px]">Enter</kbd> to send
    <span class="mx-1">·</span>
    <kbd class="rounded border border-border/50 bg-muted/50 px-1 text-[9px]">Shift+Enter</kbd> new line
  </p>
</div>
