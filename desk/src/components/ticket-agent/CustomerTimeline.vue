<template>
  <div class="px-5 border-t py-3">
    <p class="text-ink-gray-8 font-medium text-base mb-2">
      {{ __("Customer timeline") }}
    </p>
    <div v-if="timeline.data?.can_add_note" class="flex flex-col gap-2 mb-3">
      <Textarea
        v-model="note"
        :rows="2"
        :placeholder="__('Add a call note')"
      />
      <Button
        class="self-end"
        variant="subtle"
        :label="__('Add note')"
        :disabled="!note.trim()"
        :loading="addNote.loading"
        @click="addNote.submit({ ticket: ticketId, note })"
      />
    </div>
    <p v-if="timeline.loading" class="text-p-sm text-ink-gray-5">
      {{ __("Loading…") }}
    </p>
    <p
      v-else-if="!timeline.data?.entries?.length"
      class="text-p-sm text-ink-gray-5"
    >
      {{ __("Nothing yet") }}
    </p>
    <ul v-else>
      <li
        v-for="(entry, index) in timeline.data.entries"
        :key="index"
        class="py-2 border-b border-outline-gray-1 last:border-0"
      >
        <div class="flex justify-between gap-2 text-sm text-ink-gray-5">
          <span class="font-medium text-ink-gray-7">{{ entry.kind }}</span>
          <span>{{ formatDate(entry.at) }}</span>
        </div>
        <p class="text-p-sm text-ink-gray-8 break-words">
          <a
            v-if="entry.url"
            :href="entry.url"
            target="_blank"
            rel="noopener"
            class="hover:underline"
            >{{ entry.title }}</a
          >
          <span v-else>{{ entry.title }}</span>
        </p>
        <p
          v-if="entry.ticket || entry.by"
          class="text-sm text-ink-gray-5"
        >
          <span
            v-if="entry.ticket"
            class="cursor-pointer hover:underline"
            @click="openTicket(entry.ticket)"
            >#{{ entry.ticket }}</span
          >
          <span v-if="entry.by">{{ entry.by }}</span>
        </p>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { __ } from "@/translation";
import dayjs from "dayjs";
import { Button, createResource, Textarea, toast } from "frappe-ui";
import { ref } from "vue";

// Shown only when an installed app supplies `customer_timeline` through the helpdesk_boot hook.
const props = defineProps<{ ticketId: string }>();
const methods = window.customer_timeline!;
const note = ref("");

const timeline = createResource({
  url: methods.get,
  params: { ticket: props.ticketId },
  auto: true,
});

const addNote = createResource({
  url: methods.add_note,
  onSuccess: () => {
    note.value = "";
    timeline.reload();
  },
  onError: (error: { messages?: string[] }) =>
    toast.error(error.messages?.[0] || __("Could not add the note")),
});

function formatDate(date: string) {
  return dayjs(date).format(`${window.date_format.toUpperCase()} HH:mm`);
}

function openTicket(name: string) {
  window.open(`${window.location.origin}/helpdesk/tickets/${name}`, "_blank");
}
</script>
