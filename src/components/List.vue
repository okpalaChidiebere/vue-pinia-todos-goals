<script setup>
defineProps({
  items: {
    type: Array,
    required: true,
  },
});

const emit = defineEmits(["remove", "toggle"]);
</script>

<template>
  <ul>
    <li v-for="item in items" :key="item.id">
      <span
        @click="emit('toggle', item.id)"
        :style="{
          textDecoration: item.complete ? 'line-through' : 'none',
        }"
      >
        {{ item.name }}
      </span>

      <button @click="emit('remove', item)">X</button>
    </li>
  </ul>
</template>
