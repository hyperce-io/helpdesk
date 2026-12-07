<template>
  <div class="flex min-h-screen justify-center bg-surface-gray-1 px-4">
    <div
      class="mt-10 h-fit w-full max-w-lg rounded-xl border border-outline-gray-2 bg-surface-white p-8 text-center shadow-sm"
    >
      <h1 class="mb-2 text-lg font-semibold text-ink-gray-9">
        {{ __("Not authorized") }}
      </h1>
      <p class="text-sm text-ink-gray-6">
        {{ __("You don't have access to Helpdesk as {0}.", [sessionUser]) }}
      </p>
      <div class="mt-5 flex justify-center">
        <Button
          variant="solid"
          :label="__('Sign in as someone else')"
          @click="authStore.logout()"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import { __ } from "@/translation";
import { Button } from "frappe-ui";

const authStore = useAuthStore();
const sessionUser = window.session_user;
</script>
