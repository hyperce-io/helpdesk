<template>
  <div class="flex flex-col">
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg-medium text-ink-gray-9">{{ __("Sentiment") }}</div>
      </template>
      <template #right-header>
        <Button :label="__('Refresh')" @click="summaries.reload()" />
      </template>
    </LayoutHeader>
    <div class="w-full overflow-y-auto px-5 py-4">
      <p class="mb-4 text-p-sm text-ink-gray-5">
        {{ __("Social media comments on your stores' posts in the last {0} days, sorted by mood.", [DAYS]) }}
      </p>
      <div class="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div v-for="total in totals" :key="total.label" class="rounded-lg border border-outline-gray-2 p-4">
          <div class="text-sm text-ink-gray-5">{{ total.label }}</div>
          <div class="mt-1 text-2xl font-semibold" :class="total.color">{{ total.value }}</div>
        </div>
      </div>
      <div v-if="!rows.length" class="py-16 text-center text-ink-gray-5">
        {{ summaries.loading ? __("Loading…") : __("No social comments have been counted yet.") }}
      </div>
      <table v-else class="w-full text-left text-sm">
        <thead class="border-b border-outline-gray-2 text-ink-gray-5">
          <tr>
            <th v-for="column in columns" :key="column.key" class="py-2 pr-4 font-medium">{{ column.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.name" class="border-b border-outline-gray-1 text-ink-gray-8">
            <td v-for="column in columns" :key="column.key" class="py-2 pr-4">{{ row[column.key] ?? "—" }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { __ } from "@/translation";
import { Button, createListResource, usePageMeta } from "frappe-ui";
import { computed } from "vue";

// The doctype comes from an installed app's `helpdesk_boot` hook (window.social_sentiment).
const DAYS = 90;
const since = new Date(Date.now() - DAYS * 86400000).toISOString().slice(0, 10);

const columns = [
  { key: "day", label: __("Day") },
  { key: "company", label: __("Store") },
  { key: "platform", label: __("Platform") },
  { key: "comment_count", label: __("Comments") },
  { key: "positive_count", label: __("Positive") },
  { key: "neutral_count", label: __("Neutral") },
  { key: "negative_count", label: __("Negative") },
  { key: "average_score", label: __("Average Score") },
];

const summaries = createListResource({
  doctype: window.social_sentiment?.doctype,
  fields: ["name", ...columns.map((column) => column.key)],
  filters: { day: [">=", since] },
  orderBy: "day desc",
  pageLength: 500,
  auto: true,
});

const rows = computed(() => summaries.data || []);

const totals = computed(() => {
  const sum = (field: string) => rows.value.reduce((total, row) => total + (row[field] || 0), 0);
  return [
    { label: __("Comments"), value: sum("comment_count"), color: "text-ink-gray-9" },
    { label: __("Positive"), value: sum("positive_count"), color: "text-ink-green-3" },
    { label: __("Neutral"), value: sum("neutral_count"), color: "text-ink-gray-6" },
    { label: __("Negative"), value: sum("negative_count"), color: "text-ink-red-3" },
  ];
});

usePageMeta(() => ({ title: __("Sentiment") }));
</script>
