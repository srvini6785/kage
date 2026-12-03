export const modeNames = {disabled:'Desativado',observe:'Observação',enforce:'Execução'};
const moduleNames = {setup:'Construtor',tickets:'Tickets',embeds:'Embeds',automod:'AutoMod Kage',antinuke:'Anti-nuke',levels:'Níveis e XP',economy:'Economia'};

export function describeModules(config) {
  const modes=Object.entries(config.settings.modules).map(([name,mode])=>(moduleNames[name] || name)+' · '+(modeNames[mode] || 'Indisponível'));
  return ['Configuração v'+config.version+(config.settings.paused?' · ações pausadas':''),...modes].join('\n');
}

export function savedModeMessage(state,requested,mode,version) {
  const config=state.config;
  if (config.version<version || config.settings.modules[requested]!==mode) {
    return 'O modo mudou durante a atualização. Confira a configuração atual antes de tentar novamente.';
  }
  const summary=(moduleNames[requested] || requested)+' em '+modeNames[mode]+' · configuração v'+config.version+'.';
  if (config.settings.paused) return summary+' As ações estão pausadas nas configurações do servidor.';
  if (!state.discordReady) return summary+' A conexão do bot ao Discord ainda não foi confirmada.';
  if (state.sync?.status === 'applied' && state.sync.appliedVersion === config.version) {
    const issue = state.sync.issues?.[requested]?.[0];
    return summary+' O bot confirmou a leitura desta versão.'+(issue ? ' '+issue.message : '');
  }
  if (state.sync?.status === 'offline') return summary+' Sincronização pendente. O bot está desconectado.';
  if (state.sync?.status === 'error') return summary+' O bot não conseguiu ler a versão salva. Confira o diagnóstico e atualize.';
  if (state.sync?.status === 'changed') return summary+' Existe uma versão mais recente. Atualize o painel.';
  return summary+' Confira a mesma versão com /kage neste servidor.';
}
