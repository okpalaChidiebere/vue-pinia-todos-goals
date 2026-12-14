// Pinia passes a context object to every registered plugin.
// We destructure the store from that context.
const logger = ({ store }) => {
  // $onAction() subscribes to actions executed on this store.
  // This callback runs before the action is executed.
  store.$onAction(({ name, args, after, onError }) => {
    // name: The name of the action being executed.
    // args: An array containing the arguments passed to the action.
    // after: Registers a callback that runs after the action succeeds.
    // onError: Registers a callback that runs if the action throws
    // an error or returns a rejected Promise.

    console.group(`${store.$id}/${name}`);

    console.log("The action: ", {
      store: store.$id,
      name,
      args,
    });

    console.groupEnd();

    // This callback executes after the action has completed.
    // If the action is asynchronous, Pinia waits for its
    // returned Promise to resolve.
    after((result) => {
      console.group(`${store.$id}/${name} - Completed`);

      // $state contains the current state of this store.
      // This is similar to store.getState() in Redux,
      // except it only contains this particular store's state.
      console.log("The new state: ", store.$state);

      // Log the value returned by the action. Both async and non async actions if it returns any value
      console.log("The result: ", result);

      console.groupEnd();
    });

    // This callback executes if the action throws an error
    // or returns a rejected Promise.
    onError((error) => {
      console.group(`${store.$id}/${name} - Failed`);

      console.error("The error: ", error);

      console.groupEnd();
    });
  });
};

export default logger;
