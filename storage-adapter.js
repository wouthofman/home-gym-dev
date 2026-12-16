/* Provider-neutral boundary. No cloud provider is enabled in P03.2. */
const StorageAdapter = (() => {
  function create(local) {
    if (!local || typeof local.load !== 'function' || typeof local.save !== 'function') throw new TypeError('Invalid local provider');
    let pending = Promise.resolve();
    return Object.freeze({
      load: async () => { await pending; return local.load(); },
      save: state => {
        const snapshot = structuredClone(state);
        const operation = pending.then(() => local.save(snapshot));
        pending = operation.catch(() => {});
        return operation;
      },
      status: () => Object.freeze({local: 'IndexedDB', cloud: 'disabled', lastSync: null})
    });
  }
  return Object.freeze({create});
})();
const AppStorage = StorageAdapter.create(P01Storage);
