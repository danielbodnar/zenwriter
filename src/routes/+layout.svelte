<script lang="ts">
  import "../app.css";
  import { TooltipProvider } from "$lib/components/ui/tooltip";
  
  let { children } = $props();
</script>

<TooltipProvider>
  <div class="h-full min-h-screen bg-background text-foreground">
    {@render children()}
  </div>
</TooltipProvider>
