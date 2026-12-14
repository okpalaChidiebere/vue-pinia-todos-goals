<script setup>
import { onMounted } from "vue";
import { storeToRefs } from "pinia";

import Todos from "./components/Todos.vue";
import Goals from "./components/Goals.vue";

import { useSharedStore } from "./stores/shared";

const sharedStore = useSharedStore();

const { loading, error } = storeToRefs(sharedStore);

onMounted(async () => {
  await sharedStore.handleInitialData();
});
</script>

<template>
  <h3 v-if="loading">Loading...</h3>

  <div v-else-if="error">
    <p>{{ error }}</p>

    <button @click="sharedStore.handleInitialData()">Try again</button>
  </div>

  <div v-else>
    <Todos />
    <Goals />
  </div>
</template>
