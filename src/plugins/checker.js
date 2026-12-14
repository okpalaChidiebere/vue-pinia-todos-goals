// Pinia passes a context object to every registered plugin.
// We destructure the store from that context.
// This plugin is executed whenever a new Pinia store is created.
const checker = ({ store }) => {
  // Map each store ID to the action we want to intercept.
  // The keys correspond to the IDs specified in defineStore().
  // The values correspond to the action names in those stores.
  const actionsToCheck = {
    todos: "handleAddTodo",
    goals: "handleAddGoal",
  };

  // Every Pinia store has a unique $id.
  // For example, defineStore("todos", ...) has a $id of "todos".
  //
  // If the current store is "todos", actionName becomes "handleAddTodo".
  // If the current store is "goals", actionName becomes "handleAddGoal".
  const actionName = actionsToCheck[store.$id];

  // If the current store is not listed in actionsToCheck,
  // exit the plugin without modifying the store.
  if (!actionName) return;

  // Store a reference to the original action before replacing it.
  //
  // For example:
  // store[actionName] is equivalent to store.handleAddTodo
  // when actionName is "handleAddTodo".
  //
  // We need this reference so that we can execute the original
  // action after our validation has passed.
  const originalAction = store[actionName];

  // Make sure the action exists and is actually a function.
  // If it does not exist, exit the plugin.
  if (typeof originalAction !== "function") return;

  // Replace the original store action with a wrapper function.
  //
  // Whenever a component calls store.handleAddTodo() or
  // store.handleAddGoal(), this wrapper executes first.
  //
  // "name" represents the first argument passed to the action.
  // "...args" collects any remaining arguments into an array,
  // including the callback function used to clear the input.
  store[actionName] = function (name, ...args) {
    // Convert the name to lowercase so that the validation
    // is case-insensitive.
    //
    // This blocks "bitcoin", "Bitcoin", "BITCOIN", etc.
    if (name.toLowerCase().includes("bitcoin")) {
      // Display an alert and exit the wrapper function.
      // The original action will not be executed.
      //
      // This prevents both the API request and the store update.
      return alert("Nope. That's a bad idea.");
    }

    // If validation passes, execute the original action.
    //
    // .call() allows us to explicitly specify the value of "this"
    // when invoking a function.
    //
    // We pass "store" as the first argument to preserve the
    // store context, particularly when using an Option Store.
    //
    // We then forward "name" and all the remaining arguments
    // to the original action using the spread operator.
    //
    // Returning the result also preserves the original action's
    // return value, including its Promise if it is asynchronous.
    //
    // This serves a similar purpose to next(action)
    // in Redux middleware.
    return originalAction.call(store, name, ...args);
  };
};

export default checker;
