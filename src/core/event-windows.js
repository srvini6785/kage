export function spamWindowKey(guildId, userId) {
  return guildId + ':' + userId;
}

export function countsAuditEntry(entry, botId, roleUpdate) {
  if (!entry.executorId || !entry.targetId || entry.executorId === botId) return false;
  if (entry.action !== roleUpdate) return true;
  return (entry.changes || []).some(change => change.key === 'permissions' && change.old !== change.new);
}
