<script lang="ts">
  import FlashcardDeck from '$lib/components/FlashcardDeck.svelte';
  import flashcardsMarkdown from '$lib/data/flashcards.md?raw';
  import { parseFlashcardsMarkdown } from '$lib/data/parseFlashcards';

  const { cards, legend } = parseFlashcardsMarkdown(flashcardsMarkdown);
</script>

<FlashcardDeck {cards} {legend} />

