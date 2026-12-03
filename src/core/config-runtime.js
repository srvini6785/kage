import {settingsSchema} from './settings.js';
import {KageError} from './policy.js';

export function createConfigRuntime(client, loadConfig) {
  const applied = new Map();
  const available = id => client.isReady() && client.guilds.cache.has(id) && client.guilds.cache.get(id)?.available !== false;
  async function read(guildId) {
    if (!available(guildId)) throw new KageError('KAGE-GATEWAY','O bot está desconectado deste servidor.',503);
    const before = applied.get(guildId);
    const row = await loadConfig(guildId);
    if (!available(guildId)) throw new KageError('KAGE-GATEWAY','O servidor perdeu a conexão.',503);
    if (row?.guildId !== guildId || !Number.isSafeInteger(row.version) || row.version < 1)
      throw new KageError('KAGE-CONFIG','Configuração indisponível para este servidor.',503);
    const latest = applied.get(guildId);
    if (latest && latest.version > row.version) {
      if (latest !== before) return structuredClone(latest);
      throw new KageError('KAGE-CONFIG','A versão persistida é anterior à lida pelo bot.',503);
    }
    if (latest?.version === row.version) return structuredClone(latest);
    const parsed = settingsSchema.safeParse(row.settings);
    if (!parsed.success) throw new KageError('KAGE-CONFIG','O bot não conseguiu aplicar a configuração.',503);
    const snapshot = {guildId, version:row.version, settings:parsed.data};
    applied.set(guildId,snapshot);
    return structuredClone(snapshot);
  }
  async function check(guildId,savedVersion) {
    try {
      const snapshot = await read(guildId);
      return {status:snapshot.version === savedVersion ? 'applied':'changed', savedVersion, appliedVersion:snapshot.version};
    } catch (error) {
      return {status:error.code === 'KAGE-GATEWAY' ? 'offline':'error', savedVersion, appliedVersion:null};
    }
  }
  return {read,check,forget:id=>applied.delete(id)};
}
