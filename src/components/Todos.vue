<script setup>
import { ref } from "vue";
import { storeToRefs } from "pinia";
import List from "./List.vue";
import { useTodosStore } from "../stores/todos";

const todosStore = useTodosStore();

const { todos } = storeToRefs(todosStore);

const todoInput = ref("");

const addItem = () => {
  todosStore.handleAddTodo(todoInput.value, () => {
    todoInput.value = "";
  });
};

const removeItem = async (todo) => {
  const success = await todosStore.handleDeleteTodo(todo);

  if (success) {
    console.log("Todo successfully deleted");
  } else {
    alert("An error occurred. Try again.");
    console.log("Todo deletion failed");
  }
};

const toggleItem = (id) => {
  todosStore.handleToggle(id);
};
</script>

<template>
  <div>
    <h1>Todo List</h1>

    <input type="text" placeholder="Add Todo" v-model="todoInput" />

    <button @click="addItem">Add Todo</button>

    <List :items="todos" @remove="removeItem" @toggle="toggleItem" />
  </div>
</template>
