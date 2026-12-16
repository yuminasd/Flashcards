<script lang="ts">
  import { onMount } from 'svelte';
  import type { ColourLegendItem, Flashcard } from '$lib/types/flashcard';
  import AnswerRenderer from '$lib/components/AnswerRenderer.svelte';
  import {
    getThemeForColour,
    getCharacterPoseSrc,
    type CharacterPose
  } from '$lib/data/characters';
  import {
    loadRatingsFromCookie,
    saveRatingsToCookie,
    type CardRating,
    type RatingsMap
  } from '$lib/data/ratingsCookie';
  import {
    ArrowLeft,
    ArrowRight,
    Check,
    ChevronDown,
    ChevronRight,
    RotateCcw,
    RotateCw,
    Shuffle,
    Sparkles
  } from 'lucide-svelte';

  type DeckPhase = 'idle' | 'transition-flip' | 'flip' | 'transition-left' | 'transition-right';

  let { cards: initialCards, legend = [] }: { cards: Flashcard[]; legend?: ColourLegendItem[] } =
    $props();

  let selectedChapter = $state<string>('ALL');
  let customOrder = $state<Flashcard[] | null>(null);
  let currentIndex = $state<number>(0);
  let phase = $state<DeckPhase>('idle');
  let isMenuOpen = $state<boolean>(false);
  let expandedChapter = $state<string | null>(null);
  let ratings = $state<RatingsMap>({});
  let shuffleNotice = $state<string | null>(null);

  let touchStartX = $state<number | null>(null);
  let touchStartY = $state<number | null>(null);
  let answerScrollEl = $state<HTMLDivElement | null>(null);
  let activeTimer: ReturnType<typeof setTimeout> | null = null;

  onMount(() => {
    ratings = loadRatingsFromCookie();
  });

  const chapters = $derived.by(() => Array.from(new Set(initialCards.map((c) => c.chapter))));

  const extraChapters = $derived.by(() => {
    const legendTopics = new Set(legend.map((l) => l.topic));
    return chapters.filter((ch) => !legendTopics.has(ch));
  });

  const cardsByChapter = $derived.by(() => {
    const map = new Map<string, Flashcard[]>();
    for (const card of initialCards) {
      const list = map.get(card.chapter);
      if (list) list.push(card);
      else map.set(card.chapter, [card]);
    }
    return map;
  });

  const filteredCards = $derived.by(() =>
    selectedChapter === 'ALL'
      ? initialCards
      : initialCards.filter((c) => c.chapter === selectedChapter)
  );

  const deck = $derived(customOrder ?? filteredCards);
  const understoodCount = $derived(
    initialCards.filter((c) => ratings[c.id] === 'understood').length
  );
  const totalRatedCount = $derived(Object.keys(ratings).length);

  $effect(() => {
    return () => clearPendingTimer();
  });

  const currentCard = $derived(deck[currentIndex] ?? null);
  const currentRating = $derived(currentCard ? (ratings[currentCard.id] ?? null) : null);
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

  function setCardRating(cardId: number, rating: CardRating) {
    const next = { ...ratings };
    if (next[cardId] === rating) {
      delete next[cardId];
    } else {
      next[cardId] = rating;
    }
    ratings = next;
    saveRatingsToCookie(next);
    shuffleNotice = null;
  }

  function clearAllRatings() {
    ratings = {};
    saveRatingsToCookie({});
    shuffleNotice = null;
    if (customOrder && customOrder.length === 0) {
      customOrder = null;
      currentIndex = 0;
      phase = 'idle';
    }
  }

  function toggleChapterExpand(topic: string) {
    expandedChapter = expandedChapter === topic ? null : topic;
  }

  function jumpToCard(chapter: string, cardId: number) {
    clearPendingTimer();
    selectedChapter = chapter;
    customOrder = null;
    shuffleNotice = null;
    const list = cardsByChapter.get(chapter) ?? [];
    const idx = list.findIndex((c) => c.id === cardId);
    currentIndex = idx >= 0 ? idx : 0;
    phase = 'idle';
    isMenuOpen = false;
  }

  function selectChapter(chapter: string) {
    clearPendingTimer();
    selectedChapter = chapter;
    customOrder = null;
    shuffleNotice = null;
    currentIndex = 0;
    phase = 'idle';
    isMenuOpen = false;
  }

  function shuffleDeck() {
    clearPendingTimer();
    const pool = filteredCards.filter((c) => ratings[c.id] !== 'understood');
    if (pool.length === 0) {
      customOrder = [];
      currentIndex = 0;
      phase = 'idle';
      shuffleNotice = 'All cards here are Understood! Clear ratings or pick another chapter.';
      return;
    }
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    customOrder = copy;
    currentIndex = 0;
    phase = 'idle';
    shuffleNotice = null;
    isMenuOpen = false;
  }

  function resetDeck() {
    clearPendingTimer();
    selectedChapter = 'ALL';
    customOrder = null;
    shuffleNotice = null;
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
          <div class="flex items-center gap-2">
            <span>Progress</span>
            <span class="text-[11px] font-medium text-emerald-400">
              {understoodCount}/{initialCards.length} understood
            </span>
          </div>
          <div class="flex items-center gap-2">
            {#if totalRatedCount > 0}
              <button
                type="button"
                onclick={clearAllRatings}
                class="text-[11px] font-medium text-white/55 underline hover:text-white"
              >
                Clear
              </button>
            {/if}
            <span>
              {totalCards > 0 ? currentIndex + 1 : 0} / {totalCards} ({Math.round(progressValue)}%)
            </span>
          </div>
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
          aria-label="Shuffle un-understood cards"
          title="Shuffle (skips Understood cards)"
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

      {#if shuffleNotice}
        <p
          class="mt-2.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-200"
        >
          {shuffleNotice}
        </p>
      {/if}

      <!-- Character & Colour Legend with Expandable Chapter Cards -->
      {#if legend.length > 0}
        <div class="mt-4 border-t border-white/10 pt-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-white/60">
              Chapters & Character Legend
            </span>
            <span class="text-[11px] text-white/45">Tap chapter to view cards</span>
          </div>
          <div class="grid grid-cols-1 gap-1.5">
            {#each legend as item}
              {@const itemTheme = getThemeForColour(item.colour)}
              {@const isSelected = selectedChapter === item.topic}
              {@const isExpanded = expandedChapter === item.topic}
              {@const chapterCards = cardsByChapter.get(item.topic) ?? []}
              {@const chapterUnderstood = chapterCards.filter((c) => ratings[c.id] === 'understood').length}
              <div
                class="overflow-hidden rounded-xl transition-colors {isSelected
                  ? 'bg-white/15 ring-1 ring-white/25'
                  : 'bg-white/[0.04]'}"
              >
                <div class="flex items-center gap-1.5 pr-2">
                  <button
                    type="button"
                    onclick={() => toggleChapterExpand(item.topic)}
                    class="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left transition-colors hover:bg-white/[0.05]"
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
                          <span class="truncate font-medium text-white/60">· {itemTheme.characterName}</span>
                        {/if}
                        <span class="ml-auto shrink-0 text-[10px] font-semibold text-white/55">
                          {chapterUnderstood}/{chapterCards.length}
                        </span>
                      </div>
                      <p class="truncate text-[11px] text-white/65">{item.topic}</p>
                    </div>
                    <ChevronRight
                      class="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 {isExpanded ? 'rotate-90' : ''}"
                    />
                  </button>

                  <button
                    type="button"
                    onclick={() => selectChapter(isSelected ? 'ALL' : item.topic)}
                    class="shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors {isSelected
                      ? 'bg-[#10b981] text-white'
                      : 'bg-white/10 text-white/75 hover:bg-white/20'}"
                  >
                    {isSelected ? 'Active' : 'Study'}
                  </button>
                </div>

                {#if isExpanded && chapterCards.length > 0}
                  <div class="space-y-1 border-t border-white/10 bg-black/20 px-2.5 py-2">
                    {#each chapterCards as c}
                      {@const r = ratings[c.id]}
                      <button
                        type="button"
                        onclick={() => jumpToCard(item.topic, c.id)}
                        class="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors {currentCard?.id === c.id
                          ? 'bg-white/15 font-semibold text-white'
                          : 'text-white/80 hover:bg-white/10'}"
                      >
                        <span class="w-6 shrink-0 text-[11px] font-bold text-white/45">#{c.id}</span>
                        <span class="min-w-0 flex-1 truncate">{c.question}</span>
                        {#if r === 'understood'}
                          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10b981]/20 text-[#34d399]" title="Understood">
                            <Check class="h-3 w-3" />
                          </span>
                        {:else if r === 'review'}
                          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300" title="Need Review">
                            <RotateCw class="h-3 w-3" />
                          </span>
                        {:else}
                          <span class="h-2 w-2 shrink-0 rounded-full bg-white/20"></span>
                        {/if}
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>
            {/each}
            {#each extraChapters as chapter}
              {@const isSelected = selectedChapter === chapter}
              {@const isExpanded = expandedChapter === chapter}
              {@const chapterCards = cardsByChapter.get(chapter) ?? []}
              {@const chapterUnderstood = chapterCards.filter((c) => ratings[c.id] === 'understood').length}
              <div
                class="overflow-hidden rounded-xl transition-colors {isSelected
                  ? 'bg-white/15 ring-1 ring-white/25'
                  : 'bg-white/[0.04]'}"
              >
                <div class="flex items-center gap-1.5 pr-2">
                  <button
                    type="button"
                    onclick={() => toggleChapterExpand(chapter)}
                    class="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left transition-colors hover:bg-white/[0.05]"
                  >
                    <div
                      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ring-1 {chapter.startsWith(
                        'BONUS'
                      )
                        ? 'bg-amber-400/20 text-amber-300 ring-amber-400/40'
                        : 'bg-white/10 text-white ring-white/20'}"
                    >
                      {#if chapter.startsWith('BONUS')}
                        <Sparkles class="h-4 w-4" />
                      {:else}
                        Mix
                      {/if}
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5 text-xs font-bold text-white">
                        <span>{chapter.startsWith('BONUS') ? 'BONUS Gap Pack' : 'Mixed Topics'}</span>
                        <span class="ml-auto shrink-0 text-[10px] font-semibold text-white/55">
                          {chapterUnderstood}/{chapterCards.length}
                        </span>
                      </div>
                      <p class="truncate text-[11px] text-white/65">{chapter}</p>
                    </div>
                    <ChevronRight
                      class="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 {isExpanded ? 'rotate-90' : ''}"
                    />
                  </button>

                  <button
                    type="button"
                    onclick={() => selectChapter(isSelected ? 'ALL' : chapter)}
                    class="shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors {isSelected
                      ? 'bg-[#10b981] text-white'
                      : 'bg-white/10 text-white/75 hover:bg-white/20'}"
                  >
                    {isSelected ? 'Active' : 'Study'}
                  </button>
                </div>

                {#if isExpanded && chapterCards.length > 0}
                  <div class="space-y-1 border-t border-white/10 bg-black/20 px-2.5 py-2">
                    {#each chapterCards as c}
                      {@const r = ratings[c.id]}
                      <button
                        type="button"
                        onclick={() => jumpToCard(chapter, c.id)}
                        class="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors {currentCard?.id === c.id
                          ? 'bg-white/15 font-semibold text-white'
                          : 'text-white/80 hover:bg-white/10'}"
                      >
                        <span class="w-6 shrink-0 text-[11px] font-bold text-white/45">#{c.id}</span>
                        {#if c.isBonus}
                          <span
                            class="shrink-0 rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-300"
                          >
                            Bonus
                          </span>
                        {/if}
                        <span class="min-w-0 flex-1 truncate">{c.question}</span>
                        {#if r === 'understood'}
                          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10b981]/20 text-[#34d399]" title="Understood">
                            <Check class="h-3 w-3" />
                          </span>
                        {:else if r === 'review'}
                          <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300" title="Need Review">
                            <RotateCw class="h-3 w-3" />
                          </span>
                        {:else}
                          <span class="h-2 w-2 shrink-0 rounded-full bg-white/20"></span>
                        {/if}
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>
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
              class="flex h-36 w-36 items-center justify-center rounded-full shadow-lg ring-4 {theme.circleColor ===
              '#ffffff'
                ? 'ring-slate-400/50'
                : 'ring-white/40'}"
              style="background-color: {theme.circleColor}"
            >
              <span
                class="font-display text-xl tracking-wide drop-shadow-sm {theme.circleColor ===
                '#ffffff'
                  ? 'text-[#292524]'
                  : 'text-white'}"
              >
                {theme.colourName}
              </span>
            </div>
          </div>
        {/if}
      </button>

      <!-- Dark Content Area below Character Card -->
      {#if phase === 'idle'}
        <div class="flex flex-1 flex-col items-center justify-center px-5 py-3 text-center">
          {#if currentCard.isBonus || currentRating}
            <div class="mb-1.5 flex flex-wrap items-center justify-center gap-1.5">
              {#if currentCard.isBonus}
                <span
                  class="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300"
                >
                  <Sparkles class="h-3 w-3" />
                  Bonus
                </span>
              {/if}
              {#if currentRating === 'understood'}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-[#10b981]/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300"
                >
                  <Check class="h-3 w-3" />
                  Understood
                </span>
              {:else if currentRating === 'review'}
                <span
                  class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300"
                >
                  <RotateCw class="h-3 w-3" />
                  Need Review
                </span>
              {/if}
            </div>
          {/if}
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
          <div class="mb-1.5 flex flex-wrap items-center justify-center gap-1.5 shrink-0">
            {#if currentCard.isBonus}
              <span
                class="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300"
              >
                <Sparkles class="h-3 w-3" />
                Bonus
              </span>
            {/if}
            <span
              class="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide"
              style="background-color: {theme.badgeBg}; color: {theme.badgeText}"
            >
              {currentCard.chapter}
            </span>
          </div>
          <h2
            class="font-display mb-3 shrink-0 text-[clamp(1.2rem,5.2vw,1.65rem)] leading-tight text-white"
          >
            {currentCard.question}
          </h2>

          <!-- 2-Level Understanding Rating -->
          <div class="mb-3.5 grid w-full shrink-0 grid-cols-2 gap-2">
            <button
              type="button"
              onclick={() => setCardRating(currentCard.id, 'review')}
              class="flex h-10 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-all active:scale-95 {currentRating ===
              'review'
                ? 'border-amber-400 bg-amber-500/25 text-amber-200 shadow-sm'
                : 'border-white/15 bg-white/[0.05] text-white/75 hover:bg-white/10'}"
            >
              <RotateCw class="h-3.5 w-3.5" />
              Need Review
            </button>

            <button
              type="button"
              onclick={() => setCardRating(currentCard.id, 'understood')}
              class="flex h-10 items-center justify-center gap-1.5 rounded-full border text-xs font-bold transition-all active:scale-95 {currentRating ===
              'understood'
                ? 'border-[#10b981] bg-[#10b981]/25 text-emerald-200 shadow-sm'
                : 'border-white/15 bg-white/[0.05] text-white/75 hover:bg-white/10'}"
            >
              <Check class="h-3.5 w-3.5" />
              Understood
            </button>
          </div>

          <AnswerRenderer answer={currentCard.answer} accent={theme.accent} />
        </div>
      {/if}
    {:else}
      <div class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        {#if filteredCards.length > 0 && customOrder !== null && customOrder.length === 0}
          <p class="font-display text-2xl text-white">All Caught Up!</p>
          <p class="text-sm text-white/75">
            Every card in this selection is marked Understood, so Shuffle skipped them.
          </p>
          <div class="mt-2 flex items-center gap-2.5">
            <button
              type="button"
              onclick={() => {
                customOrder = null;
                currentIndex = 0;
                shuffleNotice = null;
              }}
              class="rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              Show All ({filteredCards.length})
            </button>
            <button
              type="button"
              onclick={clearAllRatings}
              class="rounded-full bg-[#10b981] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              Clear Ratings
            </button>
          </div>
        {:else}
          <p class="text-sm text-white/70">No flashcards found for this selection.</p>
        {/if}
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

