<template>
  <div class="bg-surface-950 text-surface-100 min-h-screen font-sans">
    <CompanionToolbar />
    <main class="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <nav role="tablist" :aria-label="t('companion.event_guides')" class="flex flex-wrap gap-2">
        <button
          v-for="entry in guides"
          :key="entry.id"
          type="button"
          role="tab"
          :data-testid="'event-guide-tab-' + entry.id"
          :aria-selected="activeGuideId === entry.id"
          class="rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
          :class="
            activeGuideId === entry.id
              ? 'border-primary-500 bg-primary-950/60 text-primary-200'
              : 'border-surface-700 bg-surface-900 text-surface-300 hover:border-surface-500 hover:text-surface-100'
          "
          @click="activeGuideId = entry.id"
        >
          {{ entry.tabLabel }}
        </button>
      </nav>
      <header>
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-xl font-semibold">{{ activeGuide.title }}</h1>
          <span
            v-if="activeGuide.badge"
            class="border-surface-600 bg-surface-800 text-surface-200 rounded-full border px-2.5 py-0.5 text-xs"
          >
            {{ activeGuide.badge }}
          </span>
        </div>
        <p class="text-surface-400 mt-2 text-sm">{{ t('companion.events_checked', { date: activeGuide.checkedAt }) }}</p>
      </header>
      <p class="border-surface-700 bg-surface-900 rounded-lg border p-4 text-sm leading-relaxed">{{ activeGuide.scope }}</p>
      <section v-if="activeGuide.highlights?.length" data-testid="event-guide-highlights" class="grid gap-3 sm:grid-cols-2">
        <div
          v-for="highlight in activeGuide.highlights"
          :key="highlight.title"
          class="border-surface-700 bg-surface-900/80 rounded-lg border p-3.5"
        >
          <h2 class="text-primary-300 text-sm font-semibold">{{ highlight.title }}</h2>
          <p class="text-surface-300 mt-1.5 text-xs leading-relaxed">{{ highlight.body }}</p>
        </div>
      </section>
      <article v-for="task in activeGuide.tasks" :key="task.slug" data-testid="event-guide-task" class="border-surface-700 bg-surface-900 rounded-lg border p-4">
        <h2 class="text-primary-300 font-semibold">{{ task.name }}</h2>
        <p class="text-surface-300 mt-1 text-sm">{{ task.trader }} · {{ task.maps }}</p>
        <p v-if="task.prerequisite" class="text-surface-400 mt-2 text-sm">{{ t('companion.events_prerequisite') }}：{{ task.prerequisite }}</p>
        <ol class="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          <li v-for="objective in task.objectives" :key="objective">{{ objective }}</li>
        </ol>
        <p v-for="note in task.notes" :key="note" class="text-surface-300 mt-3 text-sm leading-relaxed">{{ note }}</p>
        <a :href="task.source" target="_blank" rel="noopener noreferrer" class="text-primary-400 mt-3 inline-block text-sm hover:underline">{{ t('companion.events_source') }}</a>
      </article>
    </main>
  </div>
</template>
<script setup lang="ts">
  import eventCatalog from '@/data/companionEvents.json';
  import halloweenGuide from '@/data/companionHalloween2026.json';
  interface EventGuideHighlight {
    title: string;
    body: string;
  }
  interface EventGuideTask {
    slug: string;
    name: string;
    trader: string;
    maps: string;
    prerequisite: string;
    objectives: string[];
    notes: string[];
    source: string;
  }
  interface EventGuideSection {
    id: string;
    tabLabel: string;
    badge?: string;
    title: string;
    checkedAt: string;
    scope: string;
    highlights?: EventGuideHighlight[];
    tasks: EventGuideTask[];
  }
  definePageMeta({ layout: false });
  const { t } = useI18n();
  const guides: EventGuideSection[] = [
    ...(eventCatalog.guides as EventGuideSection[]),
    {
      id: 'halloween-2026',
      tabLabel: '归档 · 2026 万圣节',
      badge: '已结束归档',
      ...halloweenGuide,
    },
  ];
  const activeGuideId = ref(guides[0]!.id);
  const activeGuide = computed(() => guides.find((entry) => entry.id === activeGuideId.value) ?? guides[0]!);
</script>
