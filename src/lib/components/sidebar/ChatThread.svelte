<script lang="ts">
  import { Sparkles, User } from "lucide-svelte";

  interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
  }

  interface Props {
    messages: Message[];
    isLoading: boolean;
  }

  let { messages, isLoading }: Props = $props();

  function formatTime(date: Date): string {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
</script>

<div class="flex flex-col gap-4 py-4">
  {#each messages as message, index (message.id)}
    <div 
      class="chat-message-enter flex gap-3 {message.role === 'user' ? 'flex-row-reverse' : ''}"
      style="animation-delay: {index * 50}ms"
    >
      <!-- Avatar -->
      <div
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-105
               {message.role === 'user' 
                 ? 'bg-primary text-primary-foreground ring-1 ring-primary/20' 
                 : 'bg-gradient-to-br from-ai-accent/30 to-ai-accent/10 text-ai-accent ring-1 ring-ai-accent/20'}"
      >
        {#if message.role === "assistant"}
          <Sparkles class="h-4 w-4" />
        {:else}
          <User class="h-4 w-4" />
        {/if}
      </div>

      <!-- Message Content -->
      <div
        class="flex max-w-[85%] flex-col gap-1.5
               {message.role === 'user' ? 'items-end' : 'items-start'}"
      >
        <div
          class="rounded-2xl px-4 py-2.5 text-sm shadow-sm
                 {message.role === 'user'
                   ? 'bg-primary text-primary-foreground rounded-br-md'
                   : 'bg-muted/80 backdrop-blur-sm rounded-bl-md border border-border/30'}"
        >
          <p class="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
        <span class="text-[10px] text-muted-foreground/70 px-1">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  {/each}

  {#if isLoading}
    <div class="chat-message-enter flex gap-3">
      <!-- Avatar with pulse animation -->
      <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ai-accent/30 to-ai-accent/10 text-ai-accent ring-1 ring-ai-accent/20">
        <Sparkles class="h-4 w-4 animate-pulse" />
      </div>
      
      <!-- Typing indicator -->
      <div class="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-muted/80 backdrop-blur-sm border border-border/30 px-4 py-3 shadow-sm">
        <div class="typing-dot h-2 w-2 rounded-full bg-ai-accent/60"></div>
        <div class="typing-dot h-2 w-2 rounded-full bg-ai-accent/60"></div>
        <div class="typing-dot h-2 w-2 rounded-full bg-ai-accent/60"></div>
      </div>
    </div>
  {/if}
</div>

<style>
  /* Animation classes defined in app.css */
  
  .typing-dot {
    animation: typing-dot 1.4s ease-in-out infinite;
  }
  
  .typing-dot:nth-child(2) {
    animation-delay: 0.2s;
  }
  
  .typing-dot:nth-child(3) {
    animation-delay: 0.4s;
  }
  
  @keyframes typing-dot {
    0%, 60%, 100% {
      transform: translateY(0);
      opacity: 0.4;
    }
    30% {
      transform: translateY(-4px);
      opacity: 1;
    }
  }
</style>
