<script lang="ts">
  import FlashcardDeck from '$lib/components/FlashcardDeck.svelte';
  import flashcardsData from '$lib/data/flashcards.json';
  import type { Flashcard } from '$lib/types/flashcard';

  const cards: Flashcard[] = flashcardsData;
</script>

<FlashcardDeck {cards} />
