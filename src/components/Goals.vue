<script setup>
import { ref } from "vue";
import { storeToRefs } from "pinia";
import List from "./List.vue";
import { useGoalsStore } from "../stores/goals";

const goalsStore = useGoalsStore();

const { goals } = storeToRefs(goalsStore);

const goalInput = ref("");

const addItem = () => {
  goalsStore.handleAddGoal(goalInput.value, () => {
    goalInput.value = "";
  });
};

const removeItem = (goal) => {
  goalsStore.handleDeleteGoal(goal);
};
</script>

<template>
  <div>
    <h1>Goals</h1>

    <form @submit.prevent="addItem">
      <input type="text" placeholder="Add Goal" v-model="goalInput" />

      <button type="submit">Add Goal</button>
    </form>

    <List :items="goals" @remove="removeItem" />
  </div>
</template>
