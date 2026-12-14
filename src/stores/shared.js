import { defineStore } from "pinia";
import { ref } from "vue";

import API from "goals-todos-api";

import { useTodosStore } from "./todos";
import { useGoalsStore } from "./goals";

export const useSharedStore = defineStore("shared", () => {
  // Access other stores
  const todosStore = useTodosStore();
  const goalsStore = useGoalsStore();

  // State
  const loading = ref(true);
  const error = ref(null);

  // Actions
  async function handleInitialData() {
    loading.value = true;
    error.value = null;

    try {
      const [todos, goals] = await Promise.all([
        API.fetchTodos(),
        API.fetchGoals(),
      ]);

      todosStore.receiveTodos(todos);
      goalsStore.receiveGoals(goals);
    } catch (err) {
      error.value = err.message || "Failed to load data";
    } finally {
      loading.value = false;
    }
  }

  return {
    loading,
    error,
    handleInitialData,
  };
});
