import { defineStore } from "pinia";
import API from "goals-todos-api";

// Option Store API method
export const useTodosStore = defineStore("todos", {
  state: () => ({
    todos: [],
  }),

  actions: {
    // State mutation methods

    addTodo(todo) {
      this.todos.push(todo);
    },

    removeTodo(id) {
      this.todos = this.todos.filter((todo) => todo.id !== id);
    },

    toggleTodo(id) {
      const todo = this.todos.find((todo) => todo.id === id);

      if (todo) {
        todo.complete = !todo.complete;
      }
    },

    receiveTodos(data) {
      this.todos = data;
    },

    // Asynchronous API methods

    async handleAddTodo(name, cb) {
      try {
        const todo = await API.saveTodo(name);

        this.addTodo(todo);

        cb?.();
      } catch (error) {
        alert("There was an error. Try again.");
      }
    },

    async handleDeleteTodo(todo) {
      // Optimistic update
      this.removeTodo(todo.id);

      try {
        await API.deleteTodo(todo.id);

        return true;
      } catch (error) {
        // Rollback
        this.addTodo(todo);

        return false;
      }
    },

    async handleToggle(id) {
      // Optimistic update
      this.toggleTodo(id);

      try {
        await API.saveTodoToggle(id);
      } catch (error) {
        // Rollback
        this.toggleTodo(id);

        alert("An error occurred. Try again.");
      }
    },
  },
});
