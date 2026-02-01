<script lang="ts">
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from "$lib/components/ui/sheet";
  import { ScrollArea } from "$lib/components/ui/scroll-area";
  import { Button } from "$lib/components/ui/button";
  import { Sparkles, Send, X, FileText, Wand2 } from "lucide-svelte";
  import ChatThread from "./ChatThread.svelte";
  import ChatInput from "./ChatInput.svelte";

  interface Props {
    isOpen: boolean;
    documentContent: string;
    onClose: () => void;
  }

  let { isOpen, documentContent, onClose }: Props = $props();

  // Chat state
  interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
  }

  let messages = $state<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hi! I'm your writing assistant. I can help you improve your text, suggest ideas, analyze your document, or answer questions about writing. How can I help you today?",
      timestamp: new Date(),
    },
  ]);

  let inputValue = $state("");
  let isLoading = $state(false);

  async function sendMessage() {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: inputValue,
      timestamp: new Date(),
    };

    messages = [...messages, userMessage];
    const currentInput = inputValue;
    inputValue = "";
    isLoading = true;

    try {
      // TODO: Implement actual AI call via Tauri command
      // For now, simulate a response
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `I received your message: "${currentInput}"\n\nThis is a placeholder response. In the full implementation, I'll be powered by Claude Opus 4.5 and will be able to:\n\n- Analyze your document\n- Suggest improvements\n- Help with tone and style\n- Answer writing questions\n\nDocument context: ${documentContent.length} characters.`,
        timestamp: new Date(),
      };

      messages = [...messages, assistantMessage];
    } catch (error) {
      console.error("AI error:", error);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      };
      messages = [...messages, errorMessage];
    } finally {
      isLoading = false;
    }
  }

  // Quick actions
  function analyzeDocument() {
    inputValue = "Please analyze my document and provide feedback on clarity, tone, and structure.";
    sendMessage();
  }

  function suggestImprovements() {
    inputValue = "What improvements would you suggest for this text?";
    sendMessage();
  }
</script>

<Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
  <SheetContent 
    class="ai-sidebar-enter flex w-[400px] flex-col p-0 sm:max-w-[400px] border-l border-border/50 bg-background/95 backdrop-blur-xl"
  >
    <SheetHeader class="border-b border-border/50 px-4 py-3 bg-gradient-to-b from-muted/30 to-transparent">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-ai-accent/15 ring-1 ring-ai-accent/20">
            <Sparkles class="h-4 w-4 text-ai-accent" />
          </div>
          <div class="flex flex-col">
            <SheetTitle class="text-sm font-medium">AI Assistant</SheetTitle>
            <span class="text-[10px] text-muted-foreground">Powered by Claude</span>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          class="h-8 w-8 p-0 hover:bg-muted/80 transition-colors" 
          onclick={onClose}
        >
          <X class="h-4 w-4" />
        </Button>
      </div>
    </SheetHeader>

    <!-- Quick Actions -->
    <div class="flex gap-2 border-b border-border/50 px-4 py-3 bg-muted/20">
      <Button
        variant="outline"
        size="sm"
        class="h-8 gap-1.5 text-xs flex-1 bg-background/50 hover:bg-background transition-colors"
        onclick={analyzeDocument}
      >
        <FileText class="h-3.5 w-3.5 text-muted-foreground" />
        Analyze
      </Button>
      <Button
        variant="outline"
        size="sm"
        class="h-8 gap-1.5 text-xs flex-1 bg-background/50 hover:bg-background transition-colors"
        onclick={suggestImprovements}
      >
        <Wand2 class="h-3.5 w-3.5 text-muted-foreground" />
        Improve
      </Button>
    </div>

    <!-- Chat Messages -->
    <ScrollArea class="flex-1 px-4">
      <ChatThread {messages} {isLoading} />
    </ScrollArea>

    <!-- Input Area -->
    <div class="border-t border-border/50 p-4 bg-gradient-to-t from-muted/20 to-transparent">
      <ChatInput
        bind:value={inputValue}
        {isLoading}
        onSubmit={sendMessage}
      />
    </div>
  </SheetContent>
</Sheet>

<style>
  /* Slide-in animation is defined in app.css */
</style>
