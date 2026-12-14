import { defineStore } from "pinia";
import { ref } from "vue";
import API from "goals-todos-api";

// Setup Store API
export const useGoalsStore = defineStore("goals", () => {
  // State
  const goals = ref([]);

  // ==========================================
  // State mutation actions
  // ==========================================

  function addGoal(goal) {
    goals.value.push(goal);
  }

  function removeGoal(id) {
    goals.value = goals.value.filter((goal) => goal.id !== id);
  }

  function receiveGoals(data) {
    goals.value = data;
  }

  // ==========================================
  // Asynchronous API actions
  // ==========================================

  async function handleAddGoal(name, cb) {
    try {
      // Save the goal through the API.
      const goal = await API.saveGoal(name);

      // Update the store after the API succeeds.
      addGoal(goal);

      // Execute the optional callback to clear the input.
      cb?.();
    } catch (error) {
      alert("There was an error. Try again.");
    }
  }

  async function handleDeleteGoal(goal) {
    // Optimistic update:
    // Remove the goal immediately without waiting for the API.
    removeGoal(goal.id);

    try {
      await API.deleteGoal(goal.id);
    } catch (error) {
      // Rollback:
      // Restore the goal if the API request fails.
      addGoal(goal);

      alert("An error occurred. Try again.");
    }
  }

  // Expose state and actions to components and other stores.
  return {
    // State
    goals,

    // State mutation actions
    addGoal,
    removeGoal,
    receiveGoals,

    // Asynchronous API actions
    handleAddGoal,
    handleDeleteGoal,
  };
});
