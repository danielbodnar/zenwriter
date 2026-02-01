<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import type { Editor } from "@tiptap/core";
  import { Button } from "$lib/components/ui/button";
  import { Card, CardContent } from "$lib/components/ui/card";
  import { Input } from "$lib/components/ui/input";
  import { Sparkles, Check, X, Loader2, ArrowRight } from "lucide-svelte";

  interface Props {
    /** Tiptap editor instance - available for context when making AI calls */
    editor: Editor;
    /** The text currently selected in the editor */
    selectedText: string;
    /** Position coordinates for the floating dialog */
    position: { x: number; y: number };
    /** Called when user accepts the AI suggestion */
    onAccept: (newText: string) => void;
    /** Called when user rejects the suggestion */
    onReject: () => void;
    /** Called when dialog should close */
    onClose: () => void;
  }

  // Destructure props - editor is available for AI context but not directly used in UI
  let { editor: _editor, selectedText, position, onAccept, onReject, onClose }: Props = $props();

  // State
  let instruction = $state("");
  let isLoading = $state(false);
  let suggestedText = $state("");
  let hasResponse = $state(false);
  let inputElement: HTMLInputElement | null = $state(null);
  let containerElement: HTMLDivElement | null = $state(null);

  // Computed position that stays within viewport bounds
  let adjustedPosition = $derived(() => {
    const padding = 16;
    const cardWidth = 400;
    const cardHeight = hasResponse ? 320 : 160;
    
    let x = position.x;
    let y = position.y + 8; // Offset below selection
    
    // Adjust horizontal position
    if (typeof window !== "undefined") {
      if (x + cardWidth > window.innerWidth - padding) {
        x = window.innerWidth - cardWidth - padding;
      }
      if (x < padding) {
        x = padding;
      }
      
      // Adjust vertical position
      if (y + cardHeight > window.innerHeight - padding) {
        y = position.y - cardHeight - 8; // Show above selection
      }
    }
    
    return { x, y };
  });

  // Handle keyboard events
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      
      if (hasResponse) {
        // Reset to input state
        suggestedText = "";
        hasResponse = false;
        instruction = "";
      } else {
        onClose();
      }
    } else if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      
      if (hasResponse) {
        handleAccept();
      } else if (instruction.trim()) {
        submitInstruction();
      }
    }
  }

  // Click outside to close
  function handleClickOutside(event: MouseEvent) {
    if (containerElement && !containerElement.contains(event.target as Node)) {
      onClose();
    }
  }

  async function submitInstruction() {
    if (!instruction.trim() || isLoading) return;
    
    isLoading = true;
    
    try {
      // TODO: Replace with actual AI call via Tauri command
      // Simulating streaming response for now
      const mockResponse = await simulateAIResponse(instruction, selectedText);
      
      suggestedText = mockResponse;
      hasResponse = true;
    } catch (error) {
      console.error("AI error:", error);
      suggestedText = "Error generating suggestion. Please try again.";
      hasResponse = true;
    } finally {
      isLoading = false;
    }
  }

  // Simulate AI streaming response (replace with real implementation)
  async function simulateAIResponse(userInstruction: string, text: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Simple transformations based on instruction keywords
    const lowerInstruction = userInstruction.toLowerCase();
    
    if (lowerInstruction.includes("shorter") || lowerInstruction.includes("concise")) {
      return text.split(" ").slice(0, Math.ceil(text.split(" ").length * 0.6)).join(" ") + "...";
    }
    
    if (lowerInstruction.includes("formal")) {
      return text.charAt(0).toUpperCase() + text.slice(1).replace(/!/g, ".").replace(/\?{2,}/g, "?");
    }
    
    if (lowerInstruction.includes("casual") || lowerInstruction.includes("friendly")) {
      return text.toLowerCase().replace(/\./g, "!").replace(/,/g, " -");
    }
    
    if (lowerInstruction.includes("expand") || lowerInstruction.includes("elaborate")) {
      return `${text} Furthermore, this point deserves additional consideration and context.`;
    }
    
    if (lowerInstruction.includes("fix") || lowerInstruction.includes("grammar")) {
      // Simple grammar "fix" simulation
      return text.charAt(0).toUpperCase() + text.slice(1).replace(/  +/g, " ").trim();
    }
    
    // Default: return slightly modified text
    return `[Revised] ${text}`;
  }

  function handleAccept() {
    if (suggestedText) {
      onAccept(suggestedText);
    }
  }

  function handleReject() {
    suggestedText = "";
    hasResponse = false;
    instruction = "";
    onReject();
  }

  onMount(() => {
    // Focus input on mount
    setTimeout(() => inputElement?.focus(), 50);
    
    // Add click outside listener
    document.addEventListener("mousedown", handleClickOutside);
  });

  onDestroy(() => {
    document.removeEventListener("mousedown", handleClickOutside);
  });
</script>

<div
  bind:this={containerElement}
  class="fixed z-50"
  style="left: {adjustedPosition().x}px; top: {adjustedPosition().y}px;"
  role="dialog"
  aria-label="Inline AI chat"
>
  <Card class="w-[400px] shadow-xl border-border/50 bg-card/95 backdrop-blur-sm">
    <CardContent class="p-3">
      <!-- Header -->
      <div class="flex items-center gap-2 mb-3">
        <div class="flex h-6 w-6 items-center justify-center rounded-md bg-ai-accent/20">
          <Sparkles class="h-3.5 w-3.5 text-ai-accent" />
        </div>
        <span class="text-sm font-medium">AI Edit</span>
        <div class="flex-1"></div>
        <kbd class="hidden sm:inline-flex h-5 items-center gap-1 rounded border border-border bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
          Esc
        </kbd>
      </div>

      <!-- Selected Text Preview -->
      <div class="mb-3 rounded-md bg-muted/50 p-2">
        <p class="text-xs text-muted-foreground mb-1">Selected text:</p>
        <p class="text-sm line-clamp-2">{selectedText}</p>
      </div>

      {#if !hasResponse}
        <!-- Instruction Input -->
        <div class="flex gap-2">
          <Input
            bind:ref={inputElement}
            bind:value={instruction}
            placeholder="What would you like to change?"
            class="flex-1 h-9 text-sm"
            disabled={isLoading}
            onkeydown={handleKeyDown}
          />
          <Button
            size="sm"
            class="h-9 px-3"
            disabled={!instruction.trim() || isLoading}
            onclick={submitInstruction}
          >
            {#if isLoading}
              <Loader2 class="h-4 w-4 animate-spin" />
            {:else}
              <ArrowRight class="h-4 w-4" />
            {/if}
          </Button>
        </div>

        <!-- Quick Actions -->
        <div class="flex flex-wrap gap-1.5 mt-2">
          {#each ["Make shorter", "Fix grammar", "Make formal", "Expand"] as action}
            <button
              class="px-2 py-1 text-xs rounded-md bg-muted hover:bg-muted/80 transition-colors"
              onclick={() => {
                instruction = action;
                submitInstruction();
              }}
              disabled={isLoading}
            >
              {action}
            </button>
          {/each}
        </div>
      {:else}
        <!-- Diff Preview -->
        <div class="space-y-3">
          <!-- Original -->
          <div class="rounded-md border border-destructive/20 bg-destructive/5 p-2">
            <p class="text-xs text-destructive mb-1 font-medium">Original:</p>
            <p class="text-sm line-through text-muted-foreground">{selectedText}</p>
          </div>

          <!-- Suggested -->
          <div class="rounded-md border border-green-500/20 bg-green-500/5 p-2">
            <p class="text-xs text-green-600 dark:text-green-400 mb-1 font-medium">Suggested:</p>
            <p class="text-sm">{suggestedText}</p>
          </div>

          <!-- Action Buttons -->
          <div class="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              class="flex-1 h-8 gap-1.5"
              onclick={handleReject}
            >
              <X class="h-3.5 w-3.5" />
              Reject
            </Button>
            <Button
              size="sm"
              class="flex-1 h-8 gap-1.5 bg-green-600 hover:bg-green-700 text-white"
              onclick={handleAccept}
            >
              <Check class="h-3.5 w-3.5" />
              Accept
            </Button>
          </div>

          <!-- Keyboard Hints -->
          <p class="text-center text-xs text-muted-foreground">
            <kbd class="rounded border border-border bg-muted px-1">Enter</kbd> to accept,
            <kbd class="rounded border border-border bg-muted px-1">Esc</kbd> to dismiss
          </p>
        </div>
      {/if}
    </CardContent>
  </Card>
</div>
