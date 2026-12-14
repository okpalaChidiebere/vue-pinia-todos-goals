import { createApp } from "vue";
import { createPinia } from "pinia";

import App from "./App.vue";
import "./style.css";

import checker from "./plugins/checker";
import logger from "./plugins/logger";

const pinia = createPinia();
const app = createApp(App);

// Register middleware-like plugins.
pinia.use(checker);
pinia.use(logger);

app.use(pinia);

app.mount("#app");
