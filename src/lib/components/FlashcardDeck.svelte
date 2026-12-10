<script lang="ts">
  import type { ColourLegendItem, Flashcard } from '$lib/types/flashcard';
  import AnswerRenderer from '$lib/components/AnswerRenderer.svelte';
  import {
    getThemeForColour,
    getCharacterPoseSrc,
    type CharacterPose
  } from '$lib/data/characters';
  import { ArrowLeft, ArrowRight, ChevronDown, RotateCcw, Shuffle } from 'lucide-svelte';

  type DeckPhase = 'idle' | 'transition-flip' | 'flip' | 'transition-left' | 'transition-right';

  let { cards: initialCards, legend = [] }: { cards: Flashcard[]; legend?: ColourLegendItem[] } =
    $props();

  let selectedChapter = $state<string>('ALL');
  let customOrder = $state<Flashcard[] | null>(null);
  let currentIndex = $state<number>(0);
  let phase = $state<DeckPhase>('idle');
  let isMenuOpen = $state<boolean>(false);

  let touchStartX = $state<number | null>(null);
  let touchStartY = $state<number | null>(null);
  let answerScrollEl = $state<HTMLDivElement | null>(null);
  let activeTimer: ReturnType<typeof setTimeout> | null = null;

  const chapters = $derived.by(() => Array.from(new Set(initialCards.map((c) => c.chapter))));

  const filteredCards = $derived.by(() =>
    selectedChapter === 'ALL'
      ? initialCards
      : initialCards.filter((c) => c.chapter === selectedChapter)
  );

  const deck = $derived(customOrder ?? filteredCards);

  $effect(() => {
    return () => clearPendingTimer();
  });

  const currentCard = $derived(deck[currentIndex] ?? null);
  const totalCards = $derived(deck.length);
  const progressValue = $derived(totalCards > 0 ? ((currentIndex + 1) / totalCards) * 100 : 0);
  const theme = $derived(
    currentCard
      ? getThemeForColour(currentCard.colour || currentCard.page)
      : getThemeForColour('Pink')
  );
  const isTransitioning = $derived(
    phase === 'transition-flip' || phase === 'transition-left' || phase === 'transition-right'
  );

  const activePose = $derived.by((): CharacterPose => {
    if (phase === 'transition-flip') return 'flip';
    if (phase === 'flip') return 'peek';
    if (phase === 'transition-left') return 'left';
    if (phase === 'transition-right') return 'right';
    return 'idle';
  });

  const stageHeightClass = $derived.by(() => {
    if (isTransitioning) return 'h-full';
    if (phase === 'flip') return theme.character ? 'h-[37%]' : 'h-[28%]';
    return 'h-[76%]';
  });

  const circleTransformClass = $derived.by(() => {
    if (phase === 'transition-flip') return 'translate-y-24 scale-110';
    if (phase === 'transition-left') return 'translate-y-20 -translate-x-10 scale-105';
    if (phase === 'transition-right') return 'translate-y-20 translate-x-10 scale-105';
    if (phase === 'flip') return 'scale-75';
    return 'translate-y-0 translate-x-0 scale-100';
  });

  // Preload adjacent cards' idle pose for instant Left/Right character transitions
  $effect(() => {
    if (typeof window === 'undefined') return;
    for (const idx of [currentIndex - 1, currentIndex + 1]) {
      const card = deck[idx];
      if (card) {
        const t = getThemeForColour(card.colour || card.page);
        if (t.character) {
          const img = new Image();
          img.src = getCharacterPoseSrc(t.character, 'idle');
        }
      }
    }
  });

  function clearPendingTimer() {
    if (activeTimer !== null) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
  }

  function toggleFlip() {
    if (!currentCard || isTransitioning) return;
    isMenuOpen = false;
    const targetPhase: DeckPhase = phase === 'flip' ? 'idle' : 'flip';
    phase = 'transition-flip';
    clearPendingTimer();
    activeTimer = setTimeout(() => {
      phase = targetPhase;
      activeTimer = null;
    }, 360);
  }

  function goNext() {
    if (currentIndex >= totalCards - 1 || isTransitioning) return;
    isMenuOpen = false;
    phase = 'transition-right';
    clearPendingTimer();
    activeTimer = setTimeout(() => {
      currentIndex += 1;
      phase = 'idle';
      activeTimer = null;
    }, 360);
  }

  function goBack() {
    if (currentIndex <= 0 || isTransitioning) return;
    isMenuOpen = false;
    phase = 'transition-left';
    clearPendingTimer();
    activeTimer = setTimeout(() => {
      currentIndex -= 1;
      phase = 'idle';
      activeTimer = null;
    }, 360);
  }

  function selectChapter(chapter: string) {
    clearPendingTimer();
    selectedChapter = chapter;
    customOrder = null;
    currentIndex = 0;
    phase = 'idle';
    isMenuOpen = false;
  }

  function shuffleDeck() {
    clearPendingTimer();
    const copy = [...filteredCards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    customOrder = copy;
    currentIndex = 0;
    phase = 'idle';
  }

  function resetDeck() {
    clearPendingTimer();
    selectedChapter = 'ALL';
    customOrder = null;
    currentIndex = 0;
    phase = 'idle';
  }

  function handleKeydown(event: KeyboardEvent) {
    if (
      event.target instanceof HTMLSelectElement ||
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goBack();
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (document.activeElement === document.body) {
        event.preventDefault();
        toggleFlip();
      }
    } else if (event.key === 'Escape' && isMenuOpen) {
      isMenuOpen = false;
    }
  }

  function handleTouchStart(event: TouchEvent) {
    const touch = event.changedTouches[0];
    if (!touch) return;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }

  function handleTouchEnd(event: TouchEvent) {
    if (touchStartX === null || touchStartY === null) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;

    if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 45) {
      if (deltaY > 0 && !isMenuOpen) {
        if (phase === 'flip' && answerScrollEl && answerScrollEl.scrollTop > 4) {
          return;
        }
        isMenuOpen = true;
      } else if (deltaY < 0 && isMenuOpen) {
        isMenuOpen = false;
      }
      return;
    }

    if (!isMenuOpen && Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) goNext();
      else goBack();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  role="region"
  aria-label="Flashcard deck"
  class="relative mx-auto flex h-dvh w-full max-w-[430px] select-none flex-col overflow-hidden bg-[#292524] sm:shadow-[0_0_60px_rgba(0,0,0,0.75)] sm:ring-1 sm:ring-white/10"
  ontouchstart={handleTouchStart}
  ontouchend={handleTouchEnd}
>
  <!-- Swipe Down Menu Backdrop -->
  {#if isMenuOpen}
    <button
      type="button"
      aria-label="Close menu"
      onclick={() => (isMenuOpen = false)}
      class="absolute inset-0 z-20 bg-black/50 backdrop-blur-[2px] transition-opacity"
    ></button>
  {/if}

  <!-- Swipe Down Menu Overlay -->
  <div
    class="absolute inset-x-0 top-0 z-30 flex flex-col items-center transition-transform duration-300 ease-out {isMenuOpen
      ? 'translate-y-0'
      : '-translate-y-[calc(100%-21px)]'}"
  >
    <div
      class="max-h-[82dvh] w-full overflow-y-auto overscroll-contain bg-[#292524] px-4 pb-4 pt-4 shadow-2xl"
    >
      <!-- Progress Bar -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-xs font-semibold text-white/90">
          <span>Progress</span>
          <span>
            {totalCards > 0 ? currentIndex + 1 : 0} / {totalCards} ({Math.round(progressValue)}%)
          </span>
        </div>
        <div class="h-4 w-full overflow-hidden rounded-full bg-[#fdf2f8]">
          <div
            class="h-full rounded-full bg-[#10b981] transition-all duration-300 ease-out"
            style="width: {progressValue}%"
          ></div>
        </div>
      </div>

      <!-- Chapter Selector, Shuffle & Restart -->
      <div class="mt-4 flex min-w-0 items-center gap-2.5">
        <div class="relative min-w-0 flex-1">
          <label for="chapter-select" class="sr-only">Filter by Chapter</label>
          <select
            id="chapter-select"
            value={selectedChapter}
            onchange={(e) => selectChapter((e.currentTarget as HTMLSelectElement).value)}
            class="h-[54px] w-full min-w-0 truncate appearance-none rounded-full border bg-white/10 pl-4 pr-10 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#10b981]"
            style="border-color: {theme.accent}66"
          >
            <option value="ALL" class="bg-[#292524] text-white">
              All Chapters ({initialCards.length})
            </option>
            {#each chapters as chapter}
              <option value={chapter} class="bg-[#292524] text-white">{chapter}</option>
            {/each}
          </select>
          <ChevronDown
            class="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/80"
          />
        </div>

        <button
          type="button"
          onclick={shuffleDeck}
          aria-label="Shuffle cards"
          title="Shuffle cards"
          class="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#10b981] text-white shadow-md transition-transform active:scale-95"
        >
          <Shuffle class="h-5 w-5" />
        </button>

        <button
          type="button"
          onclick={resetDeck}
          aria-label="Restart deck"
          title="Restart deck"
          class="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#0ea5e9] text-white shadow-md transition-transform active:scale-95"
        >
          <RotateCcw class="h-5 w-5" />
        </button>
      </div>

      <!-- Character & Colour Legend -->
      {#if legend.length > 0}
        <div class="mt-4 border-t border-white/10 pt-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-white/60">
              Character & Colour Legend
            </span>
            <span class="text-[11px] text-white/45">Tap to filter</span>
          </div>
          <div class="grid grid-cols-1 gap-1.5">
            {#each legend as item}
              {@const itemTheme = getThemeForColour(item.colour)}
              {@const isSelected = selectedChapter === item.topic}
              <button
                type="button"
                onclick={() => selectChapter(isSelected ? 'ALL' : item.topic)}
                class="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition-colors {isSelected
                  ? 'bg-white/15 ring-1 ring-white/25'
                  : 'bg-white/[0.04] hover:bg-white/10'}"
              >
                {#if itemTheme.character}
                  <div
                    class="h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20"
                    style="background-color: {itemTheme.pastelBg}"
                  >
                    <img
                      src={getCharacterPoseSrc(itemTheme.character, 'peek')}
                      alt={itemTheme.characterName ?? item.colour}
                      class="h-full w-full object-cover object-top"
                    />
                  </div>
                {:else}
                  <div
                    class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-white/20"
                    style="background-color: {itemTheme.pastelBg}"
                  >
                    <span
                      class="h-4 w-4 rounded-full shadow-sm"
                      style="background-color: {itemTheme.circleColor}"
                    ></span>
                  </div>
                {/if}
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 text-xs font-bold text-white">
                    <span>{item.colour}</span>
                    {#if itemTheme.characterName}
                      <span class="font-medium text-white/60">· {itemTheme.characterName}</span>
                    {/if}
                  </div>
                  <p class="truncate text-[11px] text-white/65">{item.topic}</p>
                </div>
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <!-- Top Notch / Pull Handle -->
    <button
      type="button"
      onclick={() => (isMenuOpen = !isMenuOpen)}
      aria-label={isMenuOpen ? 'Close menu' : 'Open chapters and controls menu'}
      class="flex h-[21px] w-[131px] items-center justify-center rounded-b-[16px] transition-colors duration-300 focus:outline-none"
      style="background-color: {isMenuOpen ? theme.accent : '#292524'}"
    >
      <span
        class="h-1 w-9 rounded-full transition-colors {isMenuOpen
          ? 'bg-white/70'
          : 'bg-white/25'}"
      ></span>
    </button>
  </div>

  <!-- Main Card Stage (774/874 of screen above bottom bar) -->
  <main class="relative flex flex-1 flex-col overflow-hidden">
    {#if currentCard}
      <!-- Pastel Character / Colored Circle Card -->
      <button
        type="button"
        onclick={toggleFlip}
        aria-label={phase === 'flip' ? 'Flip back to question' : 'Flip to reveal answer'}
        class="relative flex w-full shrink-0 items-center justify-center overflow-hidden rounded-b-[42px] transition-[height,background-color] duration-300 ease-out focus:outline-none {stageHeightClass}"
        style="background-color: {theme.pastelBg}"
      >
        {#if theme.character}
          {#each ['idle', 'flip', 'peek', 'left', 'right'] as pose (pose)}
            <img
              src={getCharacterPoseSrc(theme.character, pose as CharacterPose)}
              alt="{theme.characterName ?? theme.colourName} {pose}"
              draggable="false"
              class="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-100 {pose ===
              'peek'
                ? 'object-top'
                : 'object-bottom'} {activePose === pose ? 'opacity-100' : 'opacity-0'}"
            />
          {/each}
        {:else}
          <div
            class="flex items-center justify-center rounded-full bg-white/40 p-5 shadow-inner transition-transform duration-300 ease-out {circleTransformClass}"
          >
            <div
              class="flex h-36 w-36 items-center justify-center rounded-full shadow-lg ring-4 ring-white/40"
              style="background-color: {theme.circleColor}"
            >
              <span class="font-display text-xl tracking-wide text-white drop-shadow-sm">
                {theme.colourName}
              </span>
            </div>
          </div>
        {/if}
      </button>

      <!-- Dark Content Area below Character Card -->
      {#if phase === 'idle'}
        <div class="flex flex-1 flex-col items-center justify-center px-5 py-3 text-center">
          <button
            type="button"
            onclick={toggleFlip}
            class="w-full focus:outline-none"
            aria-label="Flip to reveal answer"
          >
            <h1
              class="font-display line-clamp-3 text-[clamp(1.35rem,6vw,2rem)] leading-tight text-white drop-shadow-sm"
            >
              {currentCard.question}
            </h1>
          </button>
        </div>
      {:else if phase === 'flip'}
        <div
          bind:this={answerScrollEl}
          class="flex min-h-0 flex-1 flex-col items-center overflow-y-auto overscroll-contain px-5 pb-5 pt-4 text-center"
        >
          <h2
            class="font-display mb-3 shrink-0 text-[clamp(1.05rem,4.5vw,1.5rem)] leading-snug text-white"
          >
            {currentCard.chapter}
          </h2>
          <AnswerRenderer answer={currentCard.answer} accent={theme.accent} />
        </div>
      {/if}
    {:else}
      <div class="flex flex-1 items-center justify-center px-6 text-center">
        <p class="text-sm text-white/70">No flashcards found for this selection.</p>
      </div>
    {/if}
  </main>

  <!-- Bottom Action Bar (402x100 in Figma) -->
  <footer class="flex h-[96px] shrink-0 items-center justify-between gap-4 bg-[#292524] px-4 pb-2">
    <button
      type="button"
      onclick={goBack}
      disabled={currentIndex === 0 || isTransitioning}
      aria-label="Previous card"
      class="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-[#0ea5e9] text-white shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
    >
      <ArrowLeft class="h-6 w-6" />
    </button>

    <button
      type="button"
      onclick={toggleFlip}
      disabled={!currentCard || isTransitioning}
      class="flex h-[66px] flex-1 max-w-[230px] items-center justify-center rounded-full bg-[#10b981] text-lg font-bold tracking-wide text-white shadow-lg transition-all active:scale-95 disabled:opacity-60"
    >
      Flip
    </button>

    <button
      type="button"
      onclick={goNext}
      disabled={currentIndex >= totalCards - 1 || isTransitioning}
      aria-label="Next card"
      class="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-[#0ea5e9] text-white shadow-lg transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
    >
      <ArrowRight class="h-6 w-6" />
    </button>
  </footer>
</div>

