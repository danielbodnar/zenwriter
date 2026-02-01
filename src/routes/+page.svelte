<script lang="ts">
  import { onMount } from "svelte";
  import ZenEditor from "$lib/components/editor/ZenEditor.svelte";
  import AISidebar from "$lib/components/sidebar/AISidebar.svelte";
  import KeyboardShortcuts from "$lib/components/KeyboardShortcuts.svelte";
  import { Button } from "$lib/components/ui/button";
  import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  } from "$lib/components/ui/tooltip";
  import {
    PanelRightClose,
    PanelRightOpen,
    Focus,
    Maximize2,
    Save,
    FileText,
    Plus,
    Check,
    Loader2,
    AlertCircle,
    Keyboard,
  } from "lucide-svelte";
  import { documentStore } from "$lib/stores/document.svelte.js";

  // Local UI State
  let sidebarOpen = $state(false);
  let zenMode = $state(false);
  let focusMode = $state(false);
  let showDocumentList = $state(false);
  let showShortcuts = $state(false);
  let wordCount = $state(0);

  // Reactive references to store state
  const currentDocument = $derived(documentStore.currentDocument);
  const documents = $derived(documentStore.documents);
  const isDirty = $derived(documentStore.isDirty);
  const saveStatus = $derived(documentStore.saveStatus);
  const isLoading = $derived(documentStore.isLoading);

  // Derived values for UI
  const saveIndicatorIcon = $derived.by(() => {
    switch (saveStatus) {
      case "saving":
        return "saving";
      case "saved":
        return "saved";
      case "error":
        return "error";
      default:
        return isDirty ? "dirty" : "idle";
    }
  });

  const documentTitle = $derived(currentDocument?.title ?? "Untitled");

  // Format word count with thousands separator
  const formattedWordCount = $derived(
    wordCount.toLocaleString("en-US")
  );

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
  }

  function toggleZenMode() {
    zenMode = !zenMode;
    if (zenMode) {
      sidebarOpen = false;
    }
  }

  function toggleFocusMode() {
    focusMode = !focusMode;
  }

  function handleEditorUpdate(html: string) {
    documentStore.updateContent(html);
  }

  function handleWordCountChange(count: number) {
    wordCount = count;
  }

  function handleTitleChange(event: Event) {
    const target = event.target as HTMLInputElement;
    documentStore.updateTitle(target.value);
  }

  async function handleSave() {
    await documentStore.saveDocument();
  }

  function handleNewDocument() {
    documentStore.createDocument();
    showDocumentList = false;
  }

  async function handleSelectDocument(id: string) {
    await documentStore.loadDocument(id);
    showDocumentList = false;
  }

  // Keyboard shortcuts
  function handleKeydown(event: KeyboardEvent) {
    // ? to show shortcuts (when not typing in an input)
    if (event.key === "?" && !isEditableTarget(event.target)) {
      event.preventDefault();
      showShortcuts = !showShortcuts;
    }
    // Cmd+\ to toggle sidebar
    if (event.metaKey && event.key === "\\") {
      event.preventDefault();
      toggleSidebar();
    }
    // Cmd+. to toggle zen mode
    if (event.metaKey && event.key === ".") {
      event.preventDefault();
      toggleZenMode();
    }
    // Cmd+S to save
    if (event.metaKey && event.key === "s") {
      event.preventDefault();
      handleSave();
    }
    // Cmd+N to create new document
    if (event.metaKey && event.key === "n") {
      event.preventDefault();
      handleNewDocument();
    }
  }

  // Helper to check if target is an editable element
  function isEditableTarget(target: EventTarget | null): boolean {
    if (!target) return false;
    const element = target as HTMLElement;
    return (
      element.tagName === "INPUT" ||
      element.tagName === "TEXTAREA" ||
      element.isContentEditable ||
      element.closest(".ProseMirror") !== null
    );
  }

  // Initialize store on mount
  onMount(() => {
    documentStore.initialize();
  });
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class="flex h-full {zenMode ? 'zen-mode' : ''} {focusMode ? 'focus-mode' : ''}"
>
  <!-- Main Editor Area -->
  <main class="relative flex-1 overflow-hidden">
    <!-- Toolbar (hidden in zen mode until hover) -->
    <header
      class="toolbar fixed left-0 right-0 top-0 z-40 flex items-center justify-between border-b border-border bg-background/80 px-4 py-2 backdrop-blur-sm transition-all duration-300"
      class:opacity-0={zenMode}
      class:hover:opacity-100={zenMode}
      class:-translate-y-full={zenMode}
      class:hover:translate-y-0={zenMode}
    >
      <div class="flex items-center gap-3">
        <!-- Document selector -->
        <div class="relative">
          <Button
            variant="ghost"
            size="sm"
            class="flex items-center gap-2 px-2"
            onclick={() => (showDocumentList = !showDocumentList)}
          >
            <FileText class="h-4 w-4" />
            <input
              type="text"
              value={documentTitle}
              onchange={handleTitleChange}
              onclick={(e) => e.stopPropagation()}
              class="w-40 bg-transparent font-serif text-sm font-medium outline-none placeholder:text-muted-foreground"
              placeholder="Untitled"
            />
          </Button>

          <!-- Document list dropdown -->
          {#if showDocumentList}
            <div
              class="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-background p-2 shadow-lg"
            >
              <div class="mb-2 flex items-center justify-between px-2">
                <span class="text-xs font-medium text-muted-foreground"
                  >Documents</span
                >
                <Button
                  variant="ghost"
                  size="sm"
                  class="h-6 w-6 p-0"
                  onclick={handleNewDocument}
                >
                  <Plus class="h-3 w-3" />
                </Button>
              </div>
              <div class="max-h-64 overflow-y-auto">
                {#each documents as doc (doc.id)}
                  <button
                    class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted {doc.id ===
                    currentDocument?.id
                      ? 'bg-muted'
                      : ''}"
                    onclick={() => handleSelectDocument(doc.id)}
                  >
                    <FileText class="h-3 w-3 text-muted-foreground" />
                    <span class="flex-1 truncate">{doc.title || "Untitled"}</span>
                    {#if doc.id === currentDocument?.id}
                      <Check class="h-3 w-3 text-primary" />
                    {/if}
                  </button>
                {/each}
                {#if documents.length === 0}
                  <p class="px-2 py-4 text-center text-xs text-muted-foreground">
                    No documents yet
                  </p>
                {/if}
              </div>
            </div>
          {/if}
        </div>

        <!-- Save status indicator -->
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          {#if saveIndicatorIcon === "saving"}
            <Loader2 class="h-3 w-3 animate-spin" />
            <span>Saving...</span>
          {:else if saveIndicatorIcon === "saved"}
            <Check class="h-3 w-3 text-green-500" />
            <span class="text-green-500">Saved</span>
          {:else if saveIndicatorIcon === "error"}
            <AlertCircle class="h-3 w-3 text-destructive" />
            <span class="text-destructive">Error</span>
          {:else if saveIndicatorIcon === "dirty"}
            <span class="h-2 w-2 rounded-full bg-yellow-500"></span>
            <span>Unsaved changes</span>
          {:else}
            <span class="h-2 w-2 rounded-full bg-muted-foreground/30"></span>
          {/if}
        </div>
      </div>

      <div class="flex items-center gap-1">
        <!-- Word count -->
        <div class="word-count mr-3 flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-muted/50 transition-colors cursor-default">
          <span class="text-xs text-muted-foreground">
            {formattedWordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
        </div>

        <!-- Save button -->
        <Tooltip>
          <TooltipTrigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="sm"
                class="h-8 w-8 p-0"
                onclick={handleSave}
                disabled={!isDirty || saveStatus === "saving"}
              >
                <Save
                  class="h-4 w-4 {isDirty ? 'text-primary' : 'text-muted-foreground'}"
                />
              </Button>
            {/snippet}
          </TooltipTrigger>
          <TooltipContent>
            <p>Save <kbd class="ml-1 text-xs opacity-60">Cmd+S</kbd></p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="sm"
                class="h-8 w-8 p-0"
                onclick={toggleFocusMode}
              >
                <Focus class="h-4 w-4 {focusMode ? 'text-primary' : ''}" />
              </Button>
            {/snippet}
          </TooltipTrigger>
          <TooltipContent>
            <p>Focus Mode</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="sm"
                class="h-8 w-8 p-0"
                onclick={toggleZenMode}
              >
                <Maximize2 class="h-4 w-4 {zenMode ? 'text-primary' : ''}" />
              </Button>
            {/snippet}
          </TooltipTrigger>
          <TooltipContent>
            <p>Zen Mode <kbd class="ml-1 text-xs opacity-60">Cmd+.</kbd></p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="sm"
                class="h-8 w-8 p-0"
                onclick={() => showShortcuts = true}
              >
                <Keyboard class="h-4 w-4" />
              </Button>
            {/snippet}
          </TooltipTrigger>
          <TooltipContent>
            <p>Shortcuts <kbd class="ml-1 text-xs opacity-60">?</kbd></p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger>
            {#snippet child({ props })}
              <Button
                {...props}
                variant="ghost"
                size="sm"
                class="h-8 w-8 p-0"
                onclick={toggleSidebar}
              >
                {#if sidebarOpen}
                  <PanelRightClose class="h-4 w-4" />
                {:else}
                  <PanelRightOpen class="h-4 w-4" />
                {/if}
              </Button>
            {/snippet}
          </TooltipTrigger>
          <TooltipContent>
            <p>AI Assistant <kbd class="ml-1 text-xs opacity-60">Cmd+\</kbd></p>
          </TooltipContent>
        </Tooltip>
      </div>
    </header>

    <!-- Editor Content -->
    <div class="h-full overflow-auto pt-14">
      {#if isLoading}
        <div class="flex h-full items-center justify-center">
          <Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      {:else if currentDocument}
        <ZenEditor
          content={currentDocument.content}
          placeholder="Begin typing or press / for commands..."
          onUpdate={handleEditorUpdate}
          onWordCountChange={handleWordCountChange}
          {focusMode}
        />
      {:else}
        <div class="flex h-full flex-col items-center justify-center gap-4">
          <FileText class="h-12 w-12 text-muted-foreground" />
          <p class="text-muted-foreground">No document selected</p>
          <Button onclick={handleNewDocument}>
            <Plus class="mr-2 h-4 w-4" />
            New Document
          </Button>
        </div>
      {/if}
    </div>

    <!-- Zen Mode Footer (visible in zen mode) -->
    {#if zenMode && currentDocument}
      <footer 
        class="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-center py-4 opacity-0 hover:opacity-100 transition-opacity duration-300"
      >
        <div class="flex items-center gap-4 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 px-4 py-2 shadow-lg">
          <span class="text-xs text-muted-foreground tabular-nums">
            {formattedWordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
          <span class="h-3 w-px bg-border"></span>
          <button 
            class="text-xs text-muted-foreground hover:text-foreground transition-colors"
            onclick={toggleZenMode}
          >
            Exit Zen
          </button>
        </div>
      </footer>
    {/if}
  </main>

  <!-- AI Sidebar -->
  <AISidebar
    isOpen={sidebarOpen}
    documentContent={currentDocument?.content ?? ""}
    onClose={() => (sidebarOpen = false)}
  />
</div>

<!-- Keyboard Shortcuts Dialog -->
<KeyboardShortcuts 
  open={showShortcuts} 
  onOpenChange={(open) => showShortcuts = open} 
/>

<!-- Close document list when clicking outside -->
{#if showDocumentList}
  <button
    class="fixed inset-0 z-40"
    onclick={() => (showDocumentList = false)}
    aria-label="Close document list"
  ></button>
{/if}
