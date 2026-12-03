import {moduleInfo} from './data.js';
import {pageAllowed} from './navigation.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const number = value => new Intl.NumberFormat('pt-BR').format(value);

export function overviewWorkspace(data, {mode, stateBadge, activity}) {
  const status = syncSummary(data,mode);
  const modules = data.config.settings.modules;
  const executing = Object.values(modules).filter(value => value === 'enforce').length;
  const observing = Object.values(modules).filter(value => value === 'observe').length;
  const openTickets = data.tickets.filter(ticket => ['open','opening','uncertain'].includes(ticket.state)).length;
  const review = data.logs.filter(log => ['review','uncertain'].includes(log.result)).length;
  const tools = [
    ['builder','layout','Construtor de servidores','Do primeiro canal à última regra. Tudo em um projeto.','Abrir projeto'],
    ['security','shield','Segurança','Proteções, regras nativas e respostas a incidentes.','Gerenciar'],
    ['composer','message','Editor de embeds','Crie mensagens v1 e V2 com prévia antes de publicar.','Criar mensagem'],
    ['tickets','ticket','Central de atendimento','Organize os tickets e acompanhe cada conversa.','Ver tickets']
  ].filter(([page]) => pageAllowed(data.scopes, page));
  const metrics = [
    ['Membros',number(data.guild.memberCount),'users','na comunidade'],
    ['Modo execução',executing,'bolt','módulos configurados'],
    ['Em observação',observing,'shield','módulos sem sanção automática'],
    ['Tickets abertos',openTickets,'ticket','aguardando a equipe']
  ];
  const builderAllowed = pageAllowed(data.scopes, 'builder');
  const securityAllowed = pageAllowed(data.scopes, 'security');
  const auditAllowed = pageAllowed(data.scopes, 'logs');
  const settingsAllowed = pageAllowed(data.scopes, 'settings');
  const connection = mode === 'demo' ? 'Explorando em demonstração' : data.discordReady ? 'Conectado ao Discord' : 'Conexão indisponível';
  return `<section class="overview-welcome" aria-labelledby="welcome-title">
    <div class="overview-intro"><span class="overview-eyebrow">SINCRONIZAÇÃO DO BOT</span>
      <h2 id="welcome-title">${escape(status.title)}</h2>
      <p>${escape(status.detail)}</p>
      <div class="overview-hero-actions">${builderAllowed ? `<a class="button primary" href="#builder">${icon('layout')}Abrir construtor${icon('arrow')}</a>` : ''}${securityAllowed ? '<a class="button ghost" href="#security">Revisar segurança</a>' : ''}</div>
      <div class="overview-connection"><span class="dot ${mode === 'demo' || !data.discordReady ? 'orange' : 'green'}"></span>${connection}<span class="overview-version">Configuração v${data.config.version}</span></div>
    </div>
    <div class="overview-server" aria-label="Resumo do servidor">
      <div class="overview-server-top"><span class="overview-server-icon">${icon('users')}</span><span><strong>${escape(data.guild.name)}</strong><small>Canais de texto visíveis</small></span></div>
      <div class="overview-channel-list">${data.channels.filter(channel => channel.type === 0).slice(0,3).map(channel => `<div><span aria-hidden="true">#</span>${escape(channel.name)}<span class="channel-line" aria-hidden="true"></span></div>`).join('') || '<p>Nenhum canal de texto disponível.</p>'}</div>
      <div class="overview-server-bottom">${icon('layout')}${escape(data.channels.length)} canais visíveis · ${escape(data.roles.length)} cargos disponíveis</div>
    </div>
  </section>
  ${syncIssues(data.sync)}
  <dl class="overview-metrics" aria-label="Resumo da comunidade${mode === 'demo' ? ' com dados ilustrativos' : ''}">${metrics.map(([label,value,ico,note]) => `<div><dt>${label}${icon(ico)}</dt><dd>${value}<small>${note}</small></dd></div>`).join('')}</dl>
  ${review && auditAllowed ? `<a class="overview-review" href="#logs">${icon('history')}<span><strong>${review === 1 ? '1 registro precisa' : review + ' registros precisam'} de revisão</strong><small>Confira os resultados sinalizados na amostra de atividades.</small></span>${icon('arrow')}</a>` : ''}
  <div class="workspace-overview"><section class="panel"><div class="panel-heading"><div><h2>Ferramentas do servidor</h2></div><span class="count-label">${tools.length} ferramentas</span></div>
    <div class="workspace-tools">${tools.map(([page,ico,title,description,label]) => `<a class="workspace-tool" href="#${page}"><span class="workspace-tool-icon">${icon(ico)}</span><span><strong>${title}</strong><small>${description}</small></span><span class="workspace-tool-action">${label}${icon('arrow')}</span></a>`).join('')}</div>
  </section><section class="panel overview-activity"><div class="panel-heading"><div><h2>Atividade recente</h2><p>${mode === 'demo' ? 'Exemplos para explorar o painel.' : 'Últimas ações disponíveis neste servidor.'}</p></div>${auditAllowed ? '<a class="text-link" href="#logs">Ver tudo</a>' : ''}</div><div class="activity-list">${activity}</div></section></div>
  <section class="panel workspace-module-status"><div class="panel-heading"><div><h2>Estado dos módulos</h2><p>Os modos salvos continuam sujeitos às permissões do Discord.</p></div>${settingsAllowed ? '<a class="text-link" href="#settings">Configurar modos</a>' : ''}</div><div class="workspace-module-list">${Object.entries(moduleInfo).map(([key,module]) => `<div><span>${icon(module.icon)}${module.name}</span>${stateBadge(modules[key])}</div>`).join('')}</div></section>`;
}
export function syncSummary(data,mode) {
  if (mode === 'demo') return {title:'Demonstração local',detail:'As alterações desta demonstração ficam no navegador.'};
  const sync = data.sync;
  const version = data.config.version;
  if (!data.discordReady || sync?.status === 'offline') return {title:'Bot desconectado',detail:'Confira o Gateway e atualize o painel depois da reconexão.'};
  if (sync?.status === 'changed') return {title:'Configuração alterada',detail:'O bot leu a versão '+sync.appliedVersion+'. Atualize o painel antes de editar.'};
  if (sync?.status === 'error') return {title:'Erro de sincronização',detail:'O bot não validou a configuração. Confira o banco e atualize o painel.'};
  if (sync?.status !== 'applied' || sync.appliedVersion !== version) return {title:'Aguardando o bot',detail:'A leitura da versão salva ainda precisa de confirmação.'};
  if (data.config.settings.paused) return {title:'Ações pausadas',detail:'O bot leu a versão '+version+'. Retome as ações em Configurações.'};
  return {title:'Versão '+version+' sincronizada',detail:'O bot confirmou a leitura da configuração deste servidor.'};
}

function syncIssues(sync) {
  const issues = Object.entries(sync?.issues || {}).flatMap(([key,list]) =>
    list.map(item => '<li><strong>'+escape(moduleInfo[key]?.name || key)+'</strong> · '+escape(item.message)+'</li>')
  );
  return issues.length ? '<section class="sync-issues"><h2>O que precisa de atenção</h2><ul>'+issues.join('')+'</ul></section>' : '';
}
