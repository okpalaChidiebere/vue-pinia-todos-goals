# Learning Pinia with Vue 3

A practical Todos and Goals application using Vue 3, Pinia, the Composition API and `goals-todos-api`. This guide assumes familiarity with React and Redux.

## 1. Getting started

```bash
npm create vue@latest
npm install
npm install pinia goals-todos-api
npm run dev
```

Select JavaScript for these examples. Vue Router is not required for this learning project.

### Project structure

```text
src/
├── components/
│   ├── Todos.vue
│   ├── Goals.vue
│   └── List.vue
├── stores/
│   ├── todos.js
│   ├── goals.js
│   └── shared.js
├── plugins/
│   ├── checker.js
│   └── logger.js
├── App.vue
└── main.js
```

## 2. Redux vs Pinia

| Redux | Pinia |
|---|---|
| createStore / configureStore | createPinia |
| Provider | app.use(pinia) |
| combineReducers | Independent named stores |
| Reducer state | state() or ref() |
| Selector | Getter / computed() |
| Action creator and dispatch | Store action method |
| Redux Thunk | Native async actions |
| useSelector | storeToRefs() or reactive store access |
| Middleware | Plugins, action wrappers, $onAction() |
| store.getState() | store.$state or pinia.state.value |

Redux reducers return new state without mutating existing state. Pinia permits direct reactive state mutation. No action-type constants or dispatch calls are required.

### main.js

```js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import checker from './plugins/checker';
import logger from './plugins/logger';

const app = createApp(App);
const pinia = createPinia();

pinia.use(checker);
pinia.use(logger);
app.use(pinia);
app.mount('#app');
```

Register plugins before creating stores. Stores are shared by components using the same Pinia instance.

## 3. Option Stores

An Option Store groups state, getters and actions. Use `this` to access the store from regular action methods (not arrow functions).

### stores/todos.js

```js
import { defineStore } from 'pinia';
import API from 'goals-todos-api';

export const useTodosStore = defineStore('todos', {
  state: () => ({ todos: [] }),

  getters: {
    completedCount: (state) => state.todos.filter(todo => todo.complete).length,
  },

  actions: {
    addTodo(todo) {
      this.todos.push(todo);
    },
    removeTodo(id) {
      this.todos = this.todos.filter(todo => todo.id !== id);
    },
    toggleTodo(id) {
      const todo = this.todos.find(todo => todo.id === id);
      if (todo) todo.complete = !todo.complete;
    },
    receiveTodos(data) {
      this.todos = data;
    },
    async handleAddTodo(name, cb) {
      try {
        const todo = await API.saveTodo(name);
        this.addTodo(todo);
        cb?.();
      } catch (error) {
        alert('There was an error. Try again.');
      }
    },
    async handleDeleteTodo(todo) {
      // Optimistic update: change the UI before the API responds.
      this.removeTodo(todo.id);
      try {
        await API.deleteTodo(todo.id);
      } catch (error) {
        // Rollback if the API fails.
        this.addTodo(todo);
        alert('An error occurred. Try again.');
      }
    },
    async handleToggle(id) {
      this.toggleTodo(id);
      try {
        await API.saveTodoToggle(id);
      } catch (error) {
        this.toggleTodo(id);
        alert('An error occurred. Try again.');
      }
    },
  },
});
```

`find()` returns a reference to the matching reactive object, not a copy. Mutating `todo.complete` updates the store and dependent UI. `filter()` creates a new array, so assign its result back to the state.

### stores/goals.js — Option Store alternative

```js
import { defineStore } from 'pinia';
import API from 'goals-todos-api';

export const useGoalsStore = defineStore('goals', {
  state: () => ({ goals: [] }),
  actions: {
    addGoal(goal) { this.goals.push(goal); },
    removeGoal(id) { this.goals = this.goals.filter(goal => goal.id !== id); },
    receiveGoals(data) { this.goals = data; },
    async handleAddGoal(name, cb) {
      try {
        const goal = await API.saveGoal(name);
        this.addGoal(goal);
        cb?.();
      } catch (error) {
        alert('There was an error. Try again.');
      }
    },
    async handleDeleteGoal(goal) {
      this.removeGoal(goal.id);
      try {
        await API.deleteGoal(goal.id);
      } catch (error) {
        this.addGoal(goal);
        alert('An error occurred. Try again.');
      }
    },
  },
});
```

## 4. Setup Stores

Setup Stores use Composition API primitives. `ref()` represents state, `computed()` represents getters, and returned functions become actions.

### stores/goals.js — Setup Store alternative

Use this **instead of**, not alongside, the Option Store with the same ID.

```js
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import API from 'goals-todos-api';

export const useGoalsStore = defineStore('goals', () => {
  const goals = ref([]);
  const goalCount = computed(() => goals.value.length);

  function addGoal(goal) {
    goals.value.push(goal);
  }
  function removeGoal(id) {
    goals.value = goals.value.filter(goal => goal.id !== id);
  }
  function receiveGoals(data) {
    goals.value = data;
  }
  async function handleAddGoal(name, cb) {
    try {
      const goal = await API.saveGoal(name);
      addGoal(goal);
      cb?.();
    } catch (error) {
      alert('There was an error. Try again.');
    }
  }
  async function handleDeleteGoal(goal) {
    removeGoal(goal.id);
    try {
      await API.deleteGoal(goal.id);
    } catch (error) {
      addGoal(goal);
      alert('An error occurred. Try again.');
    }
  }
  return {
    goals, goalCount, addGoal, removeGoal, receiveGoals,
    handleAddGoal, handleDeleteGoal,
  };
});
```

| Option Store | Setup Store |
|---|---|
| state: () => ({ goals: [] }) | const goals = ref([]) |
| this.goals | goals.value |
| getters | computed() |
| this.addGoal(goal) | addGoal(goal) |
| Automatic exposure | Explicit return object |

Both are valid and can coexist in one app. Return all reactive state from a Setup Store for proper Pinia integration. Option Stores provide `$reset()` automatically; Setup Stores need a custom reset action.

## 5. Consuming stores and preserving reactivity

```js
const goalsStore = useGoalsStore();
const { goals } = storeToRefs(goalsStore);
const { handleDeleteGoal } = goalsStore;
```

Use `storeToRefs()` when destructuring reactive state and getters. Actions can be destructured directly. Alternatively, use `goalsStore.goals` directly. Inside JavaScript, refs require `.value`; templates normally unwrap top-level refs automatically. Pinia also unwraps refs accessed directly through the store.

Avoid `const { goals } = goalsStore` for reactive state: it may stop tracking replacements of the array.

### components/Goals.vue

```vue
<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useGoalsStore } from '../stores/goals';
import List from './List.vue';

const goalsStore = useGoalsStore();
const { goals } = storeToRefs(goalsStore);
const goalInput = ref('');

const addItem = () => {
  goalsStore.handleAddGoal(goalInput.value, () => {
    goalInput.value = '';
  });
};
const removeItem = (goal) => goalsStore.handleDeleteGoal(goal);
</script>

<template>
  <h1>Goals</h1>
  <form @submit.prevent="addItem">
    <input v-model="goalInput" placeholder="Add Goal" />
    <button type="submit">Add Goal</button>
  </form>
  <List :items="goals" @remove="removeItem" />
</template>
```

### components/Todos.vue

```vue
<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useTodosStore } from '../stores/todos';
import List from './List.vue';

const todosStore = useTodosStore();
const { todos } = storeToRefs(todosStore);
const todoInput = ref('');
const addItem = () => {
  todosStore.handleAddTodo(todoInput.value, () => {
    todoInput.value = '';
  });
};
const removeItem = (todo) => todosStore.handleDeleteTodo(todo);
const toggleItem = (id) => todosStore.handleToggle(id);
</script>

<template>
  <h1>Todos</h1>
  <form @submit.prevent="addItem">
    <input v-model="todoInput" placeholder="Add Todo" />
    <button type="submit">Add Todo</button>
  </form>
  <List :items="todos" @remove="removeItem" @toggle="toggleItem" />
</template>
```

## 6. Component communication: defineProps vs defineEmits

**Props down, events up** is the conventional Vue pattern. Both function props and emitted events are valid, but they express different contracts.

| Syntax | Meaning |
|---|---|
| `:items="goals"` | Bind a JavaScript value to a prop (v-bind) |
| `:remove="removeItem"` | Pass a function as a prop |
| `@remove="removeItem"` | Register a custom event listener (v-on) |
| `@click="handler"` | Register a click listener |
| `v-model="input"` | Two-way binding |

### Recommended: events for user interactions

#### components/List.vue

```vue
<script setup>
const props = defineProps({
  items: { type: Array, required: true },
});
const emit = defineEmits(['remove', 'toggle']);
</script>

<template>
  <ul>
    <li v-for="item in props.items" :key="item.id">
      <span
        @click="emit('toggle', item.id)"
        :style="{ textDecoration: item.complete ? 'line-through' : 'none' }"
      >{{ item.name }}</span>
      <button @click="emit('remove', item)">X</button>
    </li>
  </ul>
</template>
```

When the child emits `remove` with `item`, the parent handler receives that item. The child does not need to know about Pinia or the API. If Goals does not listen to `toggle`, emitting it has no effect. Custom component events do not bubble through ancestor components like DOM events.

```vue
<!-- Goals.vue -->
<List :items="goals" @remove="removeItem" />
<!-- Todos.vue -->
<List :items="todos" @remove="removeItem" @toggle="toggleItem" />
```

Use events for remove, toggle, submit, close, select, and other notifications. An emitted event does not provide the listener's return value to the child. Event listeners can be async, but `emit()` does not await their completion.

### Alternative: function props

```vue
<script setup>
const props = defineProps({
  items: { type: Array, required: true },
  remove: { type: Function, required: true },
  toggle: { type: Function, required: false },
});
</script>

<template>
  <ul>
    <li v-for="item in props.items" :key="item.id">
      <span @click="props.toggle?.(item.id)"
        :style="{ textDecoration: item.complete ? 'line-through' : 'none' }"
      >{{ item.name }}</span>
      <button @click="props.remove(item)">X</button>
    </li>
  </ul>
</template>
```

```vue
<List :items="goals" :remove="removeItem" />
<List :items="todos" :remove="removeItem" :toggle="toggleItem" />
```

Use function props when the parent supplies behavior that the child must execute, particularly when the child needs a return value or must await completion.

```vue
<InputField :validate="validateEmail" />
```

```js
// Inside InputField.vue
const props = defineProps({ validate: { type: Function, required: true } });
const isValid = props.validate('user@example.com');
```

Other examples: custom formatting, sorting, filtering, or an async save callback that the child awaits before closing a dialog.

| Question | Events | Function props |
|---|---|---|
| Parent syntax | @remove="removeItem" | :remove="removeItem" |
| Child declaration | defineEmits(['remove']) | defineProps({ remove: Function }) |
| Invocation | emit('remove', item) | props.remove(item) |
| Optional listener | No guard needed | Guard optional function |
| Need return value | No | Yes |
| Vue DevTools custom event inspection | Supported | Not a custom event |
| Preferred for notifications | Yes | Valid alternative |

Do not mix `@remove` with a prop named `remove`: the event listener is not that prop. Vue internally represents listeners with names such as `onRemove`, but declaring and emitting events is clearer for this use case.

### React comparison

```jsx
<List items={todos} onRemove={removeItem} />
```

```vue
<List :items="todos" @remove="removeItem" />
```

React commonly passes callbacks as props. Vue commonly declares events for the same parent-child notification pattern.

### Two-way binding

For editable values, use `v-model` and `defineModel()` (Vue 3.4+).

```vue
<!-- Parent -->
<InputField v-model="name" />
```

```vue
<!-- InputField.vue -->
<script setup>
const model = defineModel();
</script>
<template><input v-model="model" /></template>
```

This is shorthand for a `modelValue` prop and `update:modelValue` event. Use named models for multiple independent values. Do not mutate parent-owned props directly.

## 7. Shared store and global initial loading

### stores/shared.js

```js
import { defineStore } from 'pinia';
import { ref } from 'vue';
import API from 'goals-todos-api';
import { useTodosStore } from './todos';
import { useGoalsStore } from './goals';

export const useSharedStore = defineStore('shared', () => {
  const todosStore = useTodosStore();
  const goalsStore = useGoalsStore();
  const loading = ref(true);
  const error = ref(null);

  async function handleInitialData() {
    loading.value = true;
    error.value = null;
    try {
      const [todos, goals] = await Promise.all([
        API.fetchTodos(), API.fetchGoals(),
      ]);
      todosStore.receiveTodos(todos);
      goalsStore.receiveGoals(goals);
    } catch (err) {
      error.value = err?.message || 'Failed to load data';
    } finally {
      loading.value = false;
    }
  }
  return { loading, error, handleInitialData };
});
```

This replaces the Redux shared `RECEIVE_DATA` action and loading reducer. Loading is already global: any component can access the shared store. It represents initialization, not every network operation. `Promise.all()` rejects if either request fails; it does not cancel the other request.

### App.vue

```vue
<script setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useSharedStore } from './stores/shared';
import Todos from './components/Todos.vue';
import Goals from './components/Goals.vue';

const sharedStore = useSharedStore();
const { loading, error } = storeToRefs(sharedStore);
onMounted(() => sharedStore.handleInitialData());
</script>

<template>
  <h3 v-if="loading">Loading...</h3>
  <div v-else-if="error">
    <p>{{ error }}</p>
    <button @click="sharedStore.handleInitialData()">Try Again</button>
  </div>
  <template v-else>
    <Todos />
    <Goals />
  </template>
</template>
```

### Optional: global loading for concurrent operations

A single boolean can become false prematurely when overlapping requests finish at different times. For general operation tracking, use a counter.

```js
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useLoadingStore = defineStore('loading', () => {
  const pendingRequests = ref(0);
  const loading = computed(() => pendingRequests.value > 0);
  async function track(operation) {
    pendingRequests.value++;
    try {
      return await operation();
    } finally {
      pendingRequests.value--;
    }
  }
  return { pendingRequests, loading, track };
});
```

Example: `await loadingStore.track(() => API.fetchTodos())`. This starts idle, so keep the separate initial-loading flag for startup. Prefer local indicators for individual add/delete operations rather than hiding the whole application.

## 8. Plugins: replacing Redux middleware

Pinia plugins receive context containing the store and Pinia instance. They can extend stores, wrap actions, and subscribe to action execution. They are not an exact equivalent of Redux's next(action) pipeline.

### plugins/checker.js

```js
const checker = ({ store }) => {
  const actionsToCheck = {
    todos: 'handleAddTodo',
    goals: 'handleAddGoal',
  };
  const actionName = actionsToCheck[store.$id];
  if (!actionName) return;
  const originalAction = store[actionName];
  if (typeof originalAction !== 'function') return;

  store[actionName] = function (name, ...args) {
    // Reject prohibited names before the API is called.
    if (typeof name !== 'string' || name.toLowerCase().includes('bitcoin')) {
      alert("Nope. That's a bad idea.");
      return;
    }
    // Preserve the original action context and forward its arguments.
    return originalAction.call(store, name, ...args);
  };
};
export default checker;
```

This intentionally validates before persistence, unlike the original Redux checker which intercepted the add action after the API call. This is a learning example, not a security boundary. Direct state mutations or local Setup Store function calls can bypass the wrapper.

### plugins/logger.js

```js
const logger = ({ store }) => {
  store.$onAction(({ name, args, after, onError }) => {
    console.group(`${store.$id}/${name}`);
    console.log('The action:', { store: store.$id, name, args });
    console.groupEnd();

    after((result) => {
      console.group(`${store.$id}/${name} - Completed`);
      console.log('The new state:', store.$state);
      console.log('The result:', result);
      console.groupEnd();
    });

    onError((error) => {
      console.group(`${store.$id}/${name} - Failed`);
      console.error('The error:', error);
      console.groupEnd();
    });
  });
};
export default logger;
```

`after()` runs when an action returns or its Promise resolves. `onError()` runs for thrown errors or rejected Promises, not errors caught and swallowed inside an action. A blocked checker action does not reach the original action subscription.

### Why four log groups?

Option Store `handleToggle()` calls `this.toggleTodo()`, so both actions are observed:

```text
todos/handleToggle
todos/toggleTodo
todos/toggleTodo - Completed
todos/handleToggle - Completed
```

A Setup Store calling a local `toggleTodo()` function normally produces only the outer action's two log groups. Neither pattern implies duplicate mutations. On API failure, a rollback can cause another mutation.

### Action results

An action without `return` produces `undefined`. Actions can return objects, booleans or other values. Async actions return Promises; the logger receives the resolved value.

```js
async handleDeleteGoal(goal) {
  this.removeGoal(goal.id);
  try {
    await API.deleteGoal(goal.id);
    return true;
  } catch (error) {
    this.addGoal(goal);
    return false;
  }
}
```

A returned `false` is still a normally completed action. Use `throw` if the caller should handle a rejection. If adopting a return-value contract, make the checker return a compatible value when blocking the action.

### Observing state mutations

```js
store.$subscribe((mutation, state) => {
  console.log(mutation.type);
  console.log(JSON.parse(JSON.stringify(state)));
}, { flush: 'sync' });
```

This observes state changes rather than action invocations. JSON snapshots are suitable for this app's plain serializable data; they are not a general-purpose cloning solution. Browser consoles may display live reactive objects at a later state. For all registered store state, use `pinia.state.value`.

## 9. Useful Pinia APIs

| API | Purpose |
|---|---|
| defineStore | Define a named store |
| storeToRefs | Extract reactive state and getters |
| store.$state | Access store state |
| store.$patch | Group or apply state changes |
| store.$subscribe | Observe state mutations |
| store.$onAction | Observe action lifecycle |
| store.$reset | Reset Option Store state |
| pinia.use | Register a plugin |

```js
todosStore.$patch({ todos: [] });
```

## 10. Learning exercises and limitations

1. Convert the Todos Option Store into a Setup Store using `ref()` and `computed()`.
2. Add getters for completed and incomplete Todos.
3. Compare `storeToRefs()` with direct store access.
4. Add a Goal containing `bitcoin` and verify that the checker blocks it before persistence.
5. Observe the logger during successful and failed API requests.
6. Return a boolean from a delete action and inspect it in the component.
7. Convert List from emitted events to function props, then back again.
8. Simulate overlapping loading operations with the optional counter store.

The examples preserve the original learning-project behavior: failed deletes restore items at the end of the array; overlapping optimistic operations may race; callback errors inside the add action's try block may be reported as API failures. Production code should address these issues, validate input, avoid duplicate requests, and avoid logging sensitive payloads. These examples are based on the discussed app, not a tested checkout of the repository. The optional getter and counter examples are extensions, not required changes.

## 11. Official documentation

- [Pinia introduction](https://pinia.vuejs.org/introduction.html)
- [Defining stores](https://pinia.vuejs.org/core-concepts/)
- [State](https://pinia.vuejs.org/core-concepts/state.html)
- [Getters](https://pinia.vuejs.org/core-concepts/getters.html)
- [Actions](https://pinia.vuejs.org/core-concepts/actions.html)
- [Plugins](https://pinia.vuejs.org/core-concepts/plugins.html)
- [Vue props](https://vuejs.org/guide/components/props.html)
- [Vue component events](https://vuejs.org/guide/components/events.html)
- [Vue component v-model](https://vuejs.org/guide/components/v-model.html)
