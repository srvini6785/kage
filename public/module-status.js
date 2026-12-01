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
  return summary+' Confira a mesma versão com /kage neste servidor.';
}
