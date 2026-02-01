<script lang="ts">
  import "../app.css";
  
  let { children } = $props();
</script>

<div class="h-full min-h-screen bg-background text-foreground">
  {@render children()}
</div>
