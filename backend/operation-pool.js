// The queue in MongoDB owns deferred work. A busy guild leaves its jobs queued.
const pools = new WeakMap();
export function operationPool(client) {
  if (!pools.has(client)) pools.set(client, createPool());
  return pools.get(client);
}

export function createPool(limit = 4) {
  const active = new Map();
  let stopped = false;
  return {
    busyGuilds: () => [...active.keys()],
    async run(guildId, task) {
      if (stopped || active.has(guildId) || active.size >= limit) return false;
      const work = Promise.resolve().then(task);
      active.set(guildId, work);
      try {
        return await work;
      } finally {
        active.delete(guildId);
      }
    },
    async drain() {
      stopped = true;
      await Promise.allSettled(active.values());
    }
  };
}
