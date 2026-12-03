import { overviewWorkspace } from './overview-ui.js';
import { resourceSelect, bindResourcePickers } from './resource-picker.js';
import {modeNames,savedModeMessage} from './module-status.js';
import {showFeedback,clearFeedback} from './validation-feedback.js';
import {navigationItems,canonicalPage,legacyPages,pageScope,pageAllowed,searchDestinations} from './navigation.js';
import { api } from './api.js';
import { extension } from './extended.js';
import { moduleInfo, actionNames } from './data.js';

const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, cls = '') => '<svg class="icon ' + cls + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const num = n => new Intl.NumberFormat('pt-BR').format(n);
const time = value => { const mins = Math.max(0, Math.floor((Date.now() - new Date(value)) / 60000)); return mins < 1 ? 'agora' : mins < 60 ? mins + ' min' : mins < 1440 ? Math.floor(mins / 60) + ' h' : Math.floor(mins / 1440) + ' d'; };
const date = value => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const labels = { ...modeNames, degraded: 'Limitado' };
const stateBadge = state => '<span class="badge ' + esc(state) + '"><span class="dot"></span>' + (labels[state] || esc(state)) + '</span>';
const resultLabel = r => ({ confirmed: 'Confirmado', observed: 'Observado', review: 'Revisão', started: 'Iniciado', requested: 'Solicitado', uncertain: 'Revisar estado', simulated: 'Simulado' }[r] || r);
let guilds = [], currentId, data, page = 'overview', template = 'community', pendingPlan = null;
let toastTimer;
let announcedRoute, loginMessage = '';
const notice = () => api.mode === 'demo' ? '<div class="demo-notice">' + icon('layout') + '<span>Ambiente de demonstração · dados ilustrativos. Suas alterações ficam neste navegador.</span></div>' : data?.config.settings.paused ? '<div class="demo-notice">' + icon('pause') + '<span>As ações administrativas do Kage estão pausadas neste servidor.</span></div>' : '';
function toast(message) { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 5500); }
function announceRoute(label, key = label) {
  const status = $('#route-status');
  if (!status || key === announcedRoute) return;
  announcedRoute = key;
  status.textContent = 'Conteúdo atualizado: ' + label + '.';
}
function dialog(title, body) { $('#dialog-title').textContent = title; $('#dialog-body').innerHTML = body; $('#dialog').showModal(); }
function closeDialog() { $('#dialog').close(); }
function heading(title, subtitle, actions = '') { return '<div class="page-heading"><div><div class="workspace-context">Servidor</div><h1>' + title + '</h1><p class="subtitle">' + subtitle + '</p></div><div class="heading-actions">' + actions + '</div></div>'; }
function button(text, action, primary = false, ico = '') { return '<button class="button' + (primary ? ' primary' : '') + '" data-action="' + action + '">' + (ico ? icon(ico) : '') + text + '</button>'; }
function stateSelect(module) { const selected = data.config.settings.modules[module]; return '<div class="field"><label for="module-mode">Modo do módulo</label><select id="module-mode" name="mode">' + ['disabled', 'observe', 'enforce'].map(s => '<option value="' + s + '"' + (api.mode==='live' && api.messageContent===false && ['levels','automod'].includes(module) && s!=='disabled' && s!==selected?' disabled':'') + (s === selected ? ' selected' : '') + '>' + labels[s] + '</option>').join('') + '</select><small>Observação registra sinais. Execução permite os efeitos descritos nas regras do módulo.</small>'+(api.mode==='live' && api.messageContent===false && ['levels','automod'].includes(module)?'<small>A ativação requer a intent de conteúdo de mensagens no bot e no portal do Discord.</small>':'')+'</div>'; }
function field(label, name, value, hint = '', min = 1, max = 1000) { return '<div class="field"><label for="field-' + name + '">' + label + '</label><input id="field-' + name + '" name="' + name + '" type="number" required min="' + min + '" max="' + max + '" value="' + esc(value) + '">' + (hint ? '<small>' + hint + '</small>' : '') + '</div>'; }
function channelSelect(label, name, selected, category = false) {
  const options = data.channels.filter(channel => channel.type === (category ? 4 : 0));
  return resourceSelect({name, label, selected, options, kind: category ? 'category' : 'channel'});
}
function roleSelect() {
  return resourceSelect({name: 'supportRoleId', label: 'Cargo de atendimento', selected: data.config.settings.tickets.supportRoleId, options: data.roles, kind: 'role', hint: 'Este cargo e os administradores podem acessar os tickets.'});
}
function metric(label, value, ico, note, trend = '') { return '<div class="metric"><div class="metric-top"><span>' + label + '</span>' + icon(ico, 'metric-icon') + '</div><div class="metric-main"><span class="metric-value">' + value + '</span>' + (trend ? '<span class="metric-trend">' + trend + '</span>' : '') + '</div><div class="metric-note">' + note + '</div></div>'; }
function moduleCard(key) {
  const m = moduleInfo[key], state = data.config.settings.modules[key];
  return '<article class="module-card"><div class="module-card-head"><span class="module-icon">' + icon(m.icon) + '</span>' + stateBadge(state) + '</div><h3>' + m.name + '</h3><p>' + m.desc + '</p><div class="module-bottom"><small>' + m.note + '</small><button class="module-open" data-nav="' + key + '">Configurar' + icon('arrow') + '</button></div></article>';
}
function logRows(logs, compact = false) {
  if(!logs.length) return '<div class="empty">' + icon('history') + '<div>Nenhuma atividade registrada por enquanto.</div></div>';
  if(compact) return logs.slice(0, 4).map(l => '<div class="activity-row"><span class="activity-symbol ' + (l.action.includes('ticket') ? 'ticket' : l.result === 'confirmed' ? 'check' : '') + '">' + icon(l.action.includes('ticket') ? 'ticket' : l.action.includes('config') ? 'settings' : 'shield') + '</span><div class="activity-text"><strong>' + esc(actionNames[l.action] || l.action) + '</strong><p>' + esc(l.actorId || 'Sistema') + ' · ' + esc(resultLabel(l.result)) + '</p></div><span class="activity-time">' + time(l.createdAt) + '</span></div>').join('');
  return '<div class="table-wrap"><table><thead><tr><th>Evento</th><th>Operador</th><th>Estado</th><th>Quando</th></tr></thead><tbody>' + logs.map(l => '<tr><td><strong>' + esc(actionNames[l.action] || l.action) + '</strong><small>Ref. ' + esc(String(l.id ?? '').slice(0, 20)) + '</small></td><td>' + esc(l.actorId || 'Sistema') + '</td><td>' + stateBadge(l.result === 'uncertain' ? 'degraded' : l.result === 'observed' || l.result === 'review' ? 'observe' : 'enforce').replace(labels[l.result === 'uncertain' ? 'degraded' : l.result === 'observed' || l.result === 'review' ? 'observe' : 'enforce'], esc(resultLabel(l.result))) + '</td><td>' + date(l.createdAt) + '</td></tr>').join('') + '</tbody></table></div>';
}
function chart() {
  const demo = api.mode === 'demo';
  const counts = Array(7).fill(0), names = [];
  for(let i = 6; i >= 0; i--) { const day = new Date(); day.setDate(day.getDate() - i); names.push(new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(day).replace('.', '')); }
  for(const l of data.logs) { const days = Math.floor((Date.now() - new Date(l.createdAt)) / 86400000); if(days >= 0 && days < 7) counts[6-days]++; }
  const values = demo ? [18, 34, 24, 48, 38, 62, 55] : counts;
  const max = Math.max(1, ...values), points = values.map((v, i) => [18 + i * 47, 108 - v / max * 80]);
  const line = points.map((p, i) => (i ? 'L' : 'M') + p.join(',')).join(' ');
  return '<div class="chart-wrap"><div class="chart-summary"><strong>' + num(values.reduce((a,b) => a+b,0)) + '</strong><span>' + (demo ? 'eventos ilustrativos' : 'eventos carregados · até 60') + '</span></div><svg class="chart" viewBox="0 0 320 135" role="img" aria-label="Eventos registrados nos últimos sete dias"><defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f26a21" stop-opacity=".22"/><stop offset="100%" stop-color="#f26a21" stop-opacity="0"/></linearGradient></defs>' + [28, 68, 108].map(y => '<path d="M15 ' + y + 'H310" stroke="#352b33" stroke-width=".6" stroke-dasharray="3 4"/>').join('') + '<path d="' + line + ' L300,112 L18,112Z" fill="url(#chart-fill)"/><path d="' + line + '" fill="none" stroke="#f28c4d" stroke-width="2" stroke-linejoin="round"/>' + points.map((p,i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.5" fill="#f5a16d"/><text x="' + p[0] + '" y="132" text-anchor="middle">' + names[i] + '</text>').join('') + '</svg><div class="chart-legend"><span class="dot orange"></span>' + (demo ? 'Atividade de exemplo · 7 dias' : 'Amostra dos registros recentes') + '</div></div>';
}
function heroArt() { return '<svg class="hero-art" viewBox="0 0 280 280" aria-hidden="true"><circle class="orbit" cx="140" cy="140" r="109"/><circle class="orbit" cx="140" cy="140" r="88"/><path d="M140 17v246M17 140h246" stroke="#ce8d5340" stroke-dasharray="2 7"/><path d="m140 40 77 43v90l-77 51-77-51V83z" fill="#221d1b" stroke="#94613d"/><path d="m140 53 65 37v76l-65 43-65-43V90z" fill="#38291f" stroke="#b68049"/><path d="m91 89 34 22 15-13 15 13 34-22-9 61-40 37-40-37z" fill="#dd8a49"/><path d="m91 89 34 22-25 39zm98 0-34 22 25 39z" fill="#f5b377"/><path d="m100 150 25-39 15 14 15-14 25 39-40 37z" fill="#342621"/><path d="m110 138 23 8-11 9zm60 0-23 8 11 9z" fill="#ffcb8d"/><path d="m131 165 9-7 9 7-9 10z" fill="#cb8751"/><path d="m96 70 6-9 5 9-5 8zM211 189l4-7 4 7-4 6z" fill="#daaa75"/><circle cx="48" cy="116" r="3" fill="#e9ad74"/><circle cx="224" cy="68" r="2" fill="#e9ad74"/></svg>'; }
function overview() {
  return heading('Visão geral', esc(data.guild.name)) + notice()
    + overviewWorkspace(data, {mode:api.mode, stateBadge, activity: logRows(data.logs, true)});
}
function moduleAside(key) { const m = moduleInfo[key]; return '<aside class="panel"><div class="panel-heading"><h2>Como funciona</h2></div><div class="detail-list"><div class="big-icon">' + icon(m.icon) + '</div><h3>' + m.name + '</h3><p>' + m.detail + '</p><h3>O servidor é o limite</h3><p>Configurações, registros e dados pertencem a este servidor. A troca de servidor carrega outra configuração.</p><h3>Você escolhe o ritmo</h3><p>Comece em observação. Revise os resultados e habilite a execução quando a regra estiver ajustada.</p>' + (['automod','antinuke'].includes(key) ? '<div class="notice">' + (key === 'automod' ? 'Esta base usa regras de flood e menções. Não há classificador de IA ativo.' : 'O anti-nuke desta base detecta e alerta. Não remove cargos nem aplica banimentos automáticos.') + '</div>' : '') + '</div></aside>'; }
function modulePage(key) {
  const m = moduleInfo[key], s = data.config.settings[key];
  if(data.scopes&&!data.scopes.includes('settings'))return heading(m.name,m.desc,stateBadge(data.config.settings.modules[key]))+notice()+'<section class="panel"><div class="form-body"><h2>Consulta do módulo</h2><p>Seu acesso permite consultar este servidor. A configuração exige acesso às Configurações.</p></div>'+(['levels','economy'].includes(key)?ranking():'<div class="form-body"><p>'+esc(m.detail)+'</p></div>')+'</section>';
  let fields = stateSelect(key);
  if(key === 'automod') fields += '<div class="form-row">' + field('Mensagens por janela', 'maxMessages', s.maxMessages, 'Acima deste limite, registrar sinal de flood.', 3, 30) + field('Janela em segundos', 'windowSeconds', s.windowSeconds, '', 3, 60) + '</div>' + field('Limite de menções', 'maxMentions', s.maxMentions, 'Menções de usuários e cargos. @everyone também é sinalizado.', 3, 30) + '<div class="setting-row"><div><h3>Remover mensagens sinalizadas</h3><p>Somente em execução, com Gerenciar mensagens. Membros que gerenciam mensagens são excluídos dessa remoção.</p></div><button type="button" class="toggle" role="switch" aria-label="Remover spam" aria-checked="' + s.deleteSpam + '" data-toggle="deleteSpam"><span></span></button><input type="hidden" name="deleteSpam" value="' + s.deleteSpam + '"></div>';
  if(key === 'antinuke') fields += '<div class="form-row">' + field('Eventos para gerar alerta', 'threshold', s.threshold, 'Por operador e tipo de ação.', 3, 30) + field('Janela em segundos', 'windowSeconds', s.windowSeconds, '', 10, 300) + '</div>' + channelSelect('Canal privado de alertas', 'logChannelId', data.config.settings.logChannelId) + '<div class="notice">Monitora exclusões de canais/cargos, bans, kicks, alterações de cargos e webhooks registrados no Audit Log. Entradas sem autor, alvo ou horário válido são descartadas.</div>';
  if(key === 'levels') fields += '<div class="form-row">' + field('XP por mensagem válida', 'xpPerMessage', s.xpPerMessage, '', 1, 100) + field('Intervalo mínimo em segundos', 'cooldownSeconds', s.cooldownSeconds, 'Mensagens repetidas e bots não geram XP.', 15, 300) + '</div><div class="notice">O nível usa o XP acumulado, sem zerar excedentes: nível = piso de √(XP ÷ 100). O progresso é independente por servidor.</div>';
  if(key === 'economy') fields += field('Recompensa diária', 'dailyAmount', s.dailyAmount, 'Coletada com /diario, uma vez a cada 24 horas.', 1, 10000) + '<div class="notice">Moedas virtuais para participação na comunidade. Não representam dinheiro, investimento ou promessa de renda. Transferências e loja não estão implementadas nesta base.</div>';
  return heading(m.name, m.desc, stateBadge(data.config.settings.modules[key])) + notice() + '<div class="form-layout"><section class="panel"><div class="panel-heading"><h2>Configuração do módulo</h2><span class="count-label">v' + data.config.version + '</span></div><form class="form-body" data-form="module" data-module="' + key + '">' + fields + '<div class="form-actions"><button class="button primary" type="submit">' + icon('check') + 'Salvar configuração</button></div></form></section>' + moduleAside(key) + '</div>' + (key === 'levels' ? '<section class="panel page-section" style="margin-top:22px"><div class="panel-heading"><h2>Quem faz a comunidade acontecer</h2><span class="count-label">Top 20</span></div>' + ranking() + '</section>' : '');
}
function ranking() { return data.profiles.length ? '<div class="table-wrap"><table><thead><tr><th>Posição</th><th>Membro</th><th>Nível</th><th>XP acumulado</th><th>Moedas virtuais</th></tr></thead><tbody>' + data.profiles.map((p,i) => '<tr><td class="' + (i === 0 ? 'rank-first' : '') + '">' + String(i+1).padStart(2,'0') + '</td><td><div class="member-cell"><span class="rank-avatar">' + esc(String(p.userId ?? '').slice(0,2).toUpperCase()) + '</span><strong>' + esc(p.userId) + '</strong></div></td><td>' + p.level + '</td><td>' + num(p.xp) + '<div class="progress"><span style="width:' + Math.min(100, (p.xp / ((p.level+1)**2*100))*100) + '%"></span></div></td><td>' + num(p.wallet) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">Ainda não há progresso registrado neste servidor.</div>'; }
function ticketsPage() {
  const open = data.tickets.filter(t => t.state === 'open').length, closed = data.tickets.filter(t => t.state === 'closed').length;
  return heading('Tickets', 'Acompanhe o atendimento da sua comunidade com cuidado e privacidade.', (!data.scopes||data.scopes.includes('settings')?button('Configurar tickets', 'ticket-settings', true, 'settings'):'')) + notice() + '<div class="stat-band">' + metric('Em atendimento', num(open), 'ticket', 'Tickets abertos visíveis a você') + metric('Encerrados', num(closed), 'check', 'Dentro do prazo de retenção') + metric('Retenção configurada', data.config.settings.tickets.retentionDays + ' dias', 'history', 'Após o encerramento do ticket') + '</div><div class="search-row"><input id="ticket-search" type="search" placeholder="Buscar ticket ou membro…" aria-label="Buscar ticket"><select id="ticket-filter" aria-label="Filtrar estado"><option value="all">Todos os estados</option><option value="open">Abertos</option><option value="closed">Encerrados</option><option value="uncertain">Revisão pendente</option></select><span class="count-label">' + stateBadge(data.config.settings.modules.tickets) + '</span></div><section class="panel"><div class="panel-heading"><h2>Central de atendimento</h2><span class="count-label">/ticket abrir</span></div><div id="ticket-table">' + ticketTable(data.tickets) + '</div></section><div class="info-strip">' + icon('shield') + '<p>Somente tickets do seu escopo aparecem aqui. A transcrição exporta até 100 mensagens e omite anexos. Abrir e encerrar atendimentos acontece pelos comandos do Discord.</p></div>';
}
function ticketTable(rows) { return rows.length ? '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Membro</th><th>Estado</th><th>Aberto em</th><th>Histórico</th></tr></thead><tbody>' + rows.map(t => '<tr><td><strong>#' + esc(t.displayId || t.id.slice(0,8)) + '</strong><small>Atendimento privado</small></td><td>' + esc(t.ownerId) + '</td><td>' + '<span class="badge ' + (t.state === 'closed' ? 'disabled' : t.state === 'uncertain' ? 'observe' : '') + '"><span class="dot"></span>' + ({ open: 'Aberto', closed: 'Encerrado', opening: 'Criando', closing: 'Encerrando', uncertain: 'Revisão', failed: 'Falhou' }[t.state] || esc(t.state)) + '</span></td><td>' + date(t.createdAt) + '</td><td><button class="button small ghost" data-transcript="' + esc(t.id) + '" aria-label="Exportar transcrição do ticket ' + esc(t.displayId || t.id) + '">' + icon('download') + 'Exportar</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">' + icon('ticket') + '<div>Nenhum ticket encontrado neste filtro.</div></div>'; }
function ticketSettings() { const s = data.config.settings.tickets; dialog('Configurar atendimento', '<form data-form="module" data-module="tickets">' + stateSelect('tickets') + roleSelect() + channelSelect('Categoria dos tickets', 'categoryId', s.categoryId, true) + '<div class="form-row">' + field('Tickets abertos por pessoa', 'maxOpen', s.maxOpen, '', 1, 5) + field('Retenção após fechar · dias', 'retentionDays', s.retentionDays, '', 1, 90) + '</div><div class="notice">O prazo remove o canal fechado e seu registro quando a rotina de limpeza confirmar a exclusão. Falhas conservam o registro para revisão.</div><div class="form-actions"><button class="button primary" type="submit">Salvar configuração</button></div></form>'); }
function embedsPage() { return heading('Uma mensagem. Sua identidade.', 'Prepare anúncios claros, confira a prévia e escolha onde publicar.', stateBadge(data.config.settings.modules.embeds)) + notice() + '<div class="form-layout"><section class="panel"><div class="panel-heading"><h2>Editor de mensagens</h2></div><form class="form-body" data-form="embed">' + '<div class="field"><label for="embed-title">Título</label><input id="embed-title" name="title" maxlength="200" required value="Tem novidade na comunidade ✦"></div><div class="field"><label for="embed-description">Descrição</label><textarea id="embed-description" name="description" maxlength="1800" required>Este é o nosso espaço para criar, conversar e ir além.\n\nFique de olho nos próximos anúncios. O melhor acontece quando todo mundo participa.</textarea></div>' + channelSelect('Canal de publicação', 'channelId', data.channels.find(c => c.name === 'avisos')?.id || '') + '<div class="form-actions"><button class="button primary" type="submit">Gerar prévia ' + icon('arrow') + '</button></div></form></section><section class="panel"><div class="panel-heading"><h2>Prévia no Discord</h2><span class="count-label">EMBED</span></div><div class="embed-preview-wrap"><div class="discord-author"><img src="./mark.svg" alt=""><strong>Kage</strong><span class="bot-tag">APP</span><small>agora</small></div><div class="embed-preview"><h3 id="preview-title">Tem novidade na comunidade ✦</h3><p id="preview-description">Este é o nosso espaço para criar, conversar e ir além.\n\nFique de olho nos próximos anúncios. O melhor acontece quando todo mundo participa.</p><small>Kage</small></div></div><div class="detail-list"><p>Sem menções automáticas. O envio usa a cor oficial do Kage e exige confirmação.</p><button class="text-link" data-action="module-state" data-module="embeds">Alterar modo do módulo ↗</button></div></section></div>'; }
const templates = { community: { name: 'Comunidade', desc: 'Um começo organizado para conversar e se conectar.', category: 'KAGE · Comunidade', channels: ['boas-vindas','regras','conversa','midia'] }, support: { name: 'Suporte', desc: 'Informações e caminhos claros para pedir ajuda.', category: 'KAGE · Suporte', channels: ['como-pedir-ajuda','avisos','feedback'] }, gaming: { name: 'Gaming', desc: 'Encontre seu grupo e compartilhe as melhores jogadas.', category: 'KAGE · Gaming', channels: ['regras','geral','procurando-grupo','clipes'] } };
function setupPage() { const t = templates[template]; return heading('Todo grande servidor começa aqui.', 'Escolha uma estrutura. Revise cada canal antes de criar.', stateBadge(data.config.settings.modules.setup)) + notice() + '<div class="template-grid">' + Object.entries(templates).map(([k,v]) => '<button class="template ' + (k === template ? 'selected' : '') + '" data-template="' + k + '" aria-pressed="' + (k === template) + '">' + icon(k === 'support' ? 'ticket' : k === 'gaming' ? 'bolt' : 'users') + '<strong>' + v.name + '</strong><p>' + v.desc + '</p></button>').join('') + '</div><div class="form-layout"><section class="panel"><div class="panel-heading"><h2>Sua estrutura, antes de existir</h2><span class="count-label">' + t.channels.length + ' canais</span></div><div class="form-body"><div class="channel-tree"><strong>⌄ ' + t.category + '</strong>' + t.channels.map(c => '<p><span>#</span>' + c + '</p>').join('') + '</div><div class="notice">Cria uma categoria e seus canais. Usa as permissões herdadas do servidor e preserva os canais existentes. Não cria cargos de Administrador.</div><div class="form-actions">' + button('Gerar plano', 'setup-preview', true, 'layout') + '</div></div></section><aside class="panel"><div class="panel-heading"><h2>Você vê. Você confirma.</h2></div><div class="detail-list"><h3>1. Escolha o modelo</h3><p>Organização inicial para sua comunidade, suporte ou grupo de jogos.</p><h3>2. Revise os efeitos</h3><p>O plano lista a categoria e os canais que serão criados. Ele expira em cinco minutos.</p><h3>3. Confirme a criação</h3><p>O Kage confere suas permissões novamente. Falhas parciais ficam registradas para revisão.</p><button class="text-link" data-action="module-state" data-module="setup">Alterar modo do módulo ↗</button></div></aside></div>'; }
function settingsPage() { const s = data.config.settings; return heading('Configurações', 'Preferências gerais e controles de segurança deste servidor.') + notice() + '<div class="form-layout"><section class="panel"><div class="panel-heading"><h2>Configuração do servidor</h2><span class="count-label">v' + data.config.version + '</span></div><form class="form-body" data-form="settings"><div class="field"><label for="settings-guild-name">Servidor selecionado</label><input id="settings-guild-name" value="' + esc(data.guild.name) + '" readonly></div>' + channelSelect('Canal privado de logs e alertas', 'logChannelId', s.logChannelId) + field('Retenção de auditoria · dias', 'auditRetentionDays', s.auditRetentionDays, 'Prazo operacional configurável. Alinhe à política publicada da comunidade.', 1, 90) + '<div class="setting-row"><div><h3>Pausar ações do Kage</h3><p>Bloqueia novos efeitos dos módulos neste servidor. Preserva configurações e auditoria.</p></div><button class="toggle" type="button" role="switch" aria-label="Pausar ações do Kage" aria-checked="' + s.paused + '" data-toggle="paused"><span></span></button><input type="hidden" name="paused" value="' + s.paused + '"></div><div class="form-actions"><button class="button primary" type="submit">Salvar preferências</button></div></form></section><aside class="panel"><div class="panel-heading"><div><h2>Modos dos módulos</h2><p>Confira esta versão no Discord com /kage.</p></div><span class="count-label">v' + data.config.version + '</span></div><div class="detail-list">' + Object.entries(moduleInfo).map(([k,m]) => '<div class="setting-row"><div><h3>' + m.name + '</h3>' + stateBadge(s.modules[k]) + '</div><button class="icon-button" data-action="module-state" data-module="' + k + '" aria-label="Configurar modo de ' + m.name + '">' + icon('settings') + '</button></div>').join('') + '</div></aside></div>' + (api.mode === 'demo' ? '<section class="panel" style="margin-top:22px"><div class="panel-heading"><div><h2>Recomeçar a exploração</h2><p>Restaura apenas os dados de demonstração deste servidor neste navegador.</p></div>' + button('Restaurar demo', 'reset') + '</div></section>' : ''); }
function helpPage(){return heading('Ajuda','Como organizar e administrar este servidor.')+'<section class="panel"><div class="form-body help-content"><h2>Construtor de servidores</h2><p>O projeto reúne estrutura, cargos, mensagens de texto e imagem e segurança em quatro etapas. Revise as alterações antes de aplicar.</p><h3>Ferramentas completas</h3><p>Segurança e Editor de embeds também funcionam de forma independente. O editor completo inclui os componentes avançados de v1/V2.</p><h3>Operações e recuperação</h3><p>O histórico mostra resultados por item. Uma operação incerta precisa ser conferida antes de repetir; Backups contém recuperação e reconciliação.</p><h3>Documentação</h3><p><a href="#documents">Documentos e políticas</a> · <a href="#support">Suporte</a></p><p>Feito por Marcos Vinicius. Apoio e direcionamento: SVR Company.</p></div></section>';}
function logsPage() { return heading('Atividades', 'Acompanhe decisões, resultados e operações que precisam de revisão.', button('Exportar registros', 'export-logs', false, 'download')) + notice() + '<div class="search-row"><input id="log-search" type="search" placeholder="Buscar evento, operador ou referência…" aria-label="Buscar registros"><select id="log-filter" aria-label="Estado do evento"><option value="all">Todos os estados</option><option value="confirmed">Confirmados</option><option value="observed">Observados</option><option value="review">Para revisão</option><option value="uncertain">Sem confirmação</option><option value="simulated">Simulados</option></select><span class="count-label">Até 60 registros recentes</span></div><section class="panel"><div class="panel-heading"><h2>Histórico de atividades</h2><span class="count-label">' + data.config.settings.auditRetentionDays + ' dias de retenção</span></div><div id="log-table">' + logRows(data.logs) + '</div></section>'; }
const navItems=navigationItems;
function navigation() {
  $('#navigation').innerHTML = navItems.filter(([key])=>key==='_'||pageAllowed(data.scopes,key)).map(([key,label,ico]) => key === '_' ? '<div class="nav-label">' + label + '</div>' : '<a href="#' + key + '" class="nav-item' + (key === page ? ' active' : '') + '"' + (key === page ? ' aria-current="page"' : '') + '>' + icon(ico) + '<span>' + label + '</span>' + (key === 'tickets' ? '<span class="nav-number">' + data.tickets.filter(t => t.state === 'open').length + '</span>' : key === 'setup' ? '<span class="new-badge">BETA</span>' : '') + '</a>').join('');
}
function unknownSection() { return '<section class="panel" role="alert"><div class="form-body"><h1>Seção não encontrada</h1><p>Esta página não existe neste painel.</p><a class="button" href="#overview">Voltar à visão geral</a></div></section>'; }
function closeNavigation(restoreFocus=false){
 const wasOpen=$('#sidebar').classList.contains('open');
 $('#sidebar').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');
 $('#navigation-backdrop').hidden=true;document.body.classList.remove('navigation-open');
 document.querySelector('.shell').inert=false;
 if(restoreFocus&&wasOpen)$('#menu-toggle').focus?.();
}
function openNavigation(){
 $('#sidebar').classList.add('open');$('#menu-toggle').setAttribute('aria-expanded','true');
 $('#navigation-backdrop').hidden=false;document.body.classList.add('navigation-open');
 document.querySelector('.shell').inert=true;
 ($('#navigation [aria-current="page"]')||$('#server-switch')).focus?.();
}
function searchResults(query=''){
 const results=searchDestinations(data?.scopes,query);
 $('#search-results').innerHTML=results.length?results.map(([key,label,ico])=>'<a class="workspace-search-result" href="#'+key+'" data-search-destination="'+key+'">'+icon(ico)+'<span>'+esc(label)+'</span>'+icon('arrow')+'</a>').join(''):'<p class="search-empty">Nenhuma seção encontrada. Tente outro nome.</p>';
 $('#search-count').textContent=results.length===1?'1 seção disponível':results.length+' seções disponíveis';
}
function openSearch(){
 if($('#dialog').open||!data)return;
 closeNavigation();
 dialog('Ir para uma seção','<div class="workspace-search-field">'+icon('search')+'<input id="workspace-search-input" type="search" placeholder="Busque por canais, cargos, segurança…" aria-label="Buscar seção" aria-controls="search-results" autocomplete="off"></div><p class="search-help">Encontre uma ferramenta disponível para seu acesso.</p><p id="search-count" class="visually-hidden" role="status"></p><nav id="search-results" class="workspace-search-results" aria-label="Resultados da busca"></nav><p class="search-keyboard-hint">Tab para navegar <span>Esc para fechar</span></p>');
 searchResults();$('#workspace-search-input').focus?.();
}
function shellLabels(){
  document.body.classList.toggle('auth-shell',!data);
  const demo=api.mode==='demo',ready=data?.discordReady??api.discordReady,account=api.user?.username||(demo?'Marcos Vinicius':'Kage');
  $('#connection-label').textContent=demo?'Ambiente de demonstração':ready?'Conectado ao Discord':'Conexão indisponível';
  $('#mode-pill').textContent=demo?'Demonstração':api.mode==='unavailable'?'Conexão não confirmada':api.user?'Conta conectada':'Entre com Discord';
  $('#sidebar-guild').textContent=data?.guild.name||'Nenhum servidor selecionado';
  $('#server-switch').disabled=!guilds.length;
  if(!data)$('#navigation').innerHTML=api.user?'<a class="nav-item" href="#overview">Abrir painel</a><a class="nav-item" href="#documents">Documentos</a>':'<a class="nav-item" href="#home">Início</a><a class="nav-item" href="#documents">Documentos</a>';
  $('#account-name').textContent=account;
  $('#account-role').textContent=demo?'Conta de demonstração':api.user?'Conta conectada':'Não conectado';
  const initial=account.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase();
  document.querySelectorAll('.avatar').forEach(a=>a.textContent=initial);
}
function render() {
  try { renderPage(); }
  catch (error) { renderFallback(error); }
}
function renderFallback() {
  const main = $('#main');
  if (!main) return;
  const section = document.createElement('section');
  section.className = 'panel'; section.setAttribute('role', 'alert');
  const body = document.createElement('div'); body.className = 'form-body';
  const title = document.createElement('h1'); title.textContent = 'Não foi possível exibir esta seção';
  const note = document.createElement('p'); note.textContent = 'Tente atualizar a página ou voltar à visão geral.';
  const back = document.createElement('a'); back.className = 'button'; back.href = '#overview'; back.textContent = 'Voltar à visão geral';
  body.append(title, note, back); section.append(body); main.replaceChildren(section);
  if (data) { shellLabels(); navigation(); }
}
function renderPage() {
  closeNavigation();
  if(api.mode==='live'&&api.user&&['home','login'].includes(page)){if(!data){void init();return;}page='overview';window.history.replaceState(null,'',location.pathname+location.search+'#overview');}
  if(api.mode==='live'&&!api.user&&(!extension.isPublic(page)||page==='profile'))page='login';
  if(!extension.isPublic(page)&&!data)return;
  if(data?.scopes&&!pageAllowed(data.scopes,page)){announceRoute('Acesso indisponível',page);$('#main').innerHTML='<section class="panel"><div class="form-body"><h1>Acesso indisponível</h1><p>O proprietário pode revisar seus acessos nesta seção.</p><a href="#overview">Voltar</a></div></section>';return;}
  const extra=extension.render(page,{api,id:currentId,data,redraw:render,toast,download});
  if(extension.isPublic(page)){const label=['home','login'].includes(page)?'Entrar':'Informações';document.title='Kage · '+label;$('#main').innerHTML=extra;if(['home','login'].includes(page)&&loginMessage&&!api.user){const alert=document.createElement('p');alert.className='notice';alert.setAttribute('role','alert');alert.textContent=loginMessage;$('#main').prepend(alert);}$('#breadcrumb-page').textContent='Kage';shellLabels();if(data)navigation();announceRoute(label,page);return;}
  const pages = { overview, tickets: ticketsPage, embeds: embedsPage, setup: setupPage, settings: settingsPage, logs: logsPage, help: helpPage };
  $('#main').innerHTML=extra!==null?extra:pages[page]?pages[page]():moduleInfo[page]?modulePage(page):unknownSection();
  const label = navItems.find(x => x[0] === page)?.[1] || 'Conheça o Kage';
  $('#breadcrumb-page').textContent = label;
  $('#sidebar-guild').textContent = data.guild.name;
  closeNavigation();
  shellLabels();
  navigation();
  document.title = 'Kage · ' + $('#breadcrumb-page').textContent;
  announceRoute(label,page);
}
let loadSequence=0;
function loadFailure(error){
  data=undefined;pendingPlan=null;extension.reset();
  if(error.status===401||error.code==='AUTH_REQUIRED'){api.user=null;api.csrf='';guilds=[];loginMessage=error.message;page='login';render();return;}
  $('#main').innerHTML='<div class="login"><img src="./mark.svg" alt=""><h1>Não foi possível abrir o painel.</h1><p role="alert">'+esc(error.message)+'</p><button class="button primary" id="retry-connect">Tentar novamente</button> <a class="button" href="./auth/login">Entrar novamente com Discord</a></div>';
  shellLabels();$('#connection-label').textContent='Estado não confirmado';
}
async function reload(){const sequence=++loadSequence,id=currentId;try{const next=await api.state(id);if(sequence!==loadSequence||id!==currentId)return;data=next;render();return next;}catch(e){if(sequence===loadSequence&&id===currentId)loadFailure(e);throw e;}}
function go(key) { location.hash = key; if(page === key) render(); }
function modeDialog(key) { dialog('Modo · ' + moduleInfo[key].name, '<form data-form="module-state" data-module="' + key + '">' + stateSelect(key) + '<p>' + moduleInfo[key].detail + '</p><div class="form-actions"><button class="button primary" type="submit">Salvar modo</button></div></form>'); }
function showPlan(plan) {
  pendingPlan = plan;
  const desc = plan.kind === 'setup' ? '<div class="channel-tree"><strong>' + esc(plan.payload.category) + '</strong>' + plan.payload.channels.map(c => '<p># ' + esc(c) + '</p>').join('') + '</div><p>Serão criados uma categoria e ' + plan.payload.channels.length + ' canais. Os canais existentes serão preservados.</p>' : '<div class="embed-preview" style="margin-left:0"><h3>' + esc(plan.payload.title) + '</h3><p>' + esc(plan.payload.description) + '</p></div><p>Destino: # ' + esc(data.channels.find(c => c.id === plan.payload.channelId)?.name || plan.payload.channelId) + '</p>';
  dialog('Revise antes de confirmar', desc + '<div class="notice">' + (api.mode === 'demo' ? 'Simulação local: nenhuma mudança será enviada ao Discord.' : 'A confirmação executará este plano no servidor selecionado. Revise o destino e os efeitos.') + ' O plano expira em cinco minutos.</div><div class="form-actions"><button class="button" data-action="close-dialog">Cancelar</button><button class="button primary" data-action="confirm-plan">' + (api.mode === 'demo' ? 'Confirmar simulação' : 'Confirmar execução') + '</button></div>');
}
async function action(name, el) {
  if(['logs','settings'].includes(name)) return go(name);
  if(name === 'ticket-settings') return ticketSettings();
  if(name === 'module-state') return modeDialog(el.dataset.module);
  if(name === 'close-dialog') return closeDialog();
  if(name === 'setup-preview') { const t = templates[template]; return showPlan(await api.plan(currentId, 'setup', { template, category: t.category, channels: t.channels })); }
  if(name === 'confirm-plan') {
    const plan = pendingPlan;
    if(!plan) return;
    el.disabled = true;
    try { const result = await api.confirm(currentId, plan); closeDialog(); pendingPlan = null; await reload(); toast(result.message); }
    catch(e) { el.disabled = false; throw e; }
    return;
  }
  if(name === 'reset') return dialog('Restaurar demonstração?', '<p>Isso apaga as suas alterações de demonstração de <strong>' + esc(data.guild.name) + '</strong> neste navegador e recupera os exemplos iniciais.</p><div class="form-actions">' + button('Cancelar','close-dialog') + button('Restaurar','confirm-reset',true) + '</div>');
  if(name === 'confirm-reset') { api.reset(currentId); closeDialog(); await reload(); return toast('Demonstração restaurada para este servidor.'); }
  if(name === 'export-logs') return download('kage-atividades' + (api.mode === 'demo' ? '-demo' : '') + '.json', JSON.stringify({ mode: api.mode, guild: data.guild.id, exportedAt: new Date().toISOString(), logs: data.logs }, null, 2), 'application/json');
}
function download(name, body, mime) { const url = URL.createObjectURL(new Blob([body], { type: mime })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
document.addEventListener('click', async e => {
  const target = e.target.closest('button,[data-nav]');
  if(!target) return;
  try {
    if(target.dataset.nav) return go(target.dataset.nav);
    if(target.dataset.action) return await action(target.dataset.action, target);
    if(target.dataset.template) { template = target.dataset.template; return render(); }
    if(target.dataset.toggle) { const active = target.getAttribute('aria-checked') !== 'true'; target.setAttribute('aria-checked', String(active)); target.parentElement.querySelector('input[name="' + target.dataset.toggle + '"]').value = String(active); return; }
    if(target.dataset.guild) { await extension.flush();extension.reset();data=undefined;$('#main').innerHTML='<p role="status">Carregando servidor selecionado…</p>';currentId = target.dataset.guild; try { sessionStorage.setItem('kage:guild', currentId); } catch {} closeDialog(); await reload(); return; }
    if(target.dataset.transcript) {
      const t = data.tickets.find(t => t.id === target.dataset.transcript);
      if(api.mode === 'demo') { download('kage-transcricao-demo.html', '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"><title>Demonstração Kage</title><h1>Transcrição de demonstração</h1><p>Ticket ' + esc(t.displayId) + ' · participante fictício: ' + esc(t.ownerId) + '</p><p>Nenhuma conversa real foi acessada.</p></html>', 'text/html'); toast('Exemplo de transcrição exportado.'); }
      else { const res = await fetch('./api/guilds/' + currentId + '/tickets/' + encodeURIComponent(t.id) + '/transcript'); if(!res.ok) throw new Error('Transcrição indisponível no seu escopo.'); download('kage-transcricao.html', await res.text(), 'text/html'); }
    }
  } catch(err) { toast(err.message || 'Não foi possível concluir.'); }
});
document.addEventListener('submit', async e => {
  const form = e.target.closest('[data-form]'); if(!form) return; e.preventDefault();
  const submit = form.querySelector('[type=submit]'); if(form.getAttribute('aria-busy')==='true') return;
  form.setAttribute('aria-busy','true');
  if(submit) submit.disabled = true;
  try {
    const f = Object.fromEntries(new FormData(form));
    clearFeedback(form.querySelector('.validation-feedback'));
    if(form.dataset.form === 'embed') return showPlan(await api.plan(currentId, 'embed', f));
    const settings = structuredClone(data.config.settings), module = form.dataset.module;
    if(module) settings.modules[module] = f.mode;
    if(form.dataset.form === 'module') {
      for(const [k,v] of Object.entries(f)) {
        if(k === 'mode') continue;
        if(k === 'logChannelId') settings.logChannelId = v;
        else if(k === 'deleteSpam') settings[module][k] = v === 'true';
        else settings[module][k] = ['categoryId','supportRoleId'].includes(k) ? v : Number(v);
      }
    }
    if(form.dataset.form === 'settings') { settings.logChannelId = f.logChannelId; settings.auditRetentionDays = Number(f.auditRetentionDays); settings.paused = f.paused === 'true'; }
    const guildId=currentId;
    const saved=await api.save(guildId,data.config.version,settings);
    if(currentId!==guildId)return;
    closeDialog();
    let confirmed;
    try { confirmed=await reload(); }
    catch {
      if(currentId===guildId) toast('Configuração salva. Recarregue o painel para conferir se o bot aplicou a mudança.');
      return;
    }
    if(!confirmed || currentId!==guildId)return;
    const message=module?savedModeMessage(confirmed,module,f.mode,saved.version):'Preferências salvas para '+confirmed.guild.name+'.';
    toast(api.mode==='demo'?'Configuração salva nesta demonstração.':message);
  } catch(err) {
    if (!form.isConnected) {toast(err.message);return;}
    let feedback=form.querySelector('.validation-feedback');
    if(!feedback){
      feedback=document.createElement('div');
      feedback.id='form-feedback-'+(form.dataset.module || form.dataset.form);
      feedback.className='validation-feedback';
      feedback.tabIndex=-1;
      feedback.setAttribute('role','alert');
      form.prepend(feedback);
    }
    showFeedback(feedback,err,{root:form,focus:true});
  }
  finally { form.removeAttribute('aria-busy'); if(submit) submit.disabled = false; }
});
document.addEventListener('input', e => {
  if(e.target.id === 'embed-title') $('#preview-title').textContent = e.target.value;
  if(e.target.id === 'embed-description') $('#preview-description').textContent = e.target.value;
  if(['ticket-search','ticket-filter'].includes(e.target.id)) { const q = $('#ticket-search').value.toLowerCase(), filter = $('#ticket-filter').value; $('#ticket-table').innerHTML = ticketTable(data.tickets.filter(t => (filter === 'all' || t.state === filter) && (t.id + ' ' + t.ownerId + ' ' + t.displayId).toLowerCase().includes(q))); }
  if(['log-search','log-filter'].includes(e.target.id)) { const q = $('#log-search').value.toLowerCase(), filter = $('#log-filter').value; $('#log-table').innerHTML = logRows(data.logs.filter(l => (filter === 'all' || l.result === filter) && (l.action + ' ' + l.actorId + ' ' + l.id + ' ' + (actionNames[l.action] || '')).toLowerCase().includes(q))); }
});
$('#dialog-close').addEventListener('click', closeDialog);
$('#dialog').addEventListener('click', e => { if(e.target === $('#dialog')) { const r = e.target.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(); } });
$('#menu-toggle').addEventListener('click',()=>$('#sidebar').classList.contains('open')?closeNavigation(true):openNavigation());
$('#sidebar-close').addEventListener('click',()=>closeNavigation(true));
$('#navigation-backdrop').addEventListener('click',()=>closeNavigation(true));
$('#workspace-search').addEventListener('click',openSearch);
window.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&data){e.preventDefault();openSearch();}
 if(e.key==='Tab'&&$('#sidebar').classList.contains('open')){
  const items=[...$('#sidebar').querySelectorAll('a[href],button:not([disabled])')].filter(el=>el.getClientRects?.().length);
  const first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }
});
window.addEventListener('resize',()=>{if(window.innerWidth>1080)closeNavigation();});
document.addEventListener('input',e=>{if(e.target.id==='workspace-search-input')searchResults(e.target.value);});
document.addEventListener('click',e=>{if(e.target.closest('[data-search-destination]'))closeDialog();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sidebar').classList.contains('open')){e.preventDefault();closeNavigation(true);}});
$('#refresh').addEventListener('click', async () => { $('#refresh').classList.add('spinner'); try { if(data) await reload(); else if(await init()===false)return; toast('Dados atualizados.'); } catch(e) { toast(e.message); } finally { $('#refresh').classList.remove('spinner'); } });
$('#server-switch').addEventListener('click', () => { if(!guilds.length) return; dialog('Escolha seu servidor', '<p>Cada servidor tem suas próprias configurações e registros.</p>' + guilds.map(g => '<button class="server-option" data-guild="' + esc(g.id) + '"><span class="server-avatar">' + esc(g.name[0]) + '</span><span><strong>' + esc(g.name) + '</strong><br><small>' + num(g.memberCount) + ' membros' + (g.id === currentId ? ' · selecionado' : '') + '</small></span></button>').join('')); });
$('#account').addEventListener('click', () => api.mode === 'demo' ? dialog('Conta de demonstração', '<p>Você está explorando dados ilustrativos. Nenhuma conta do Discord foi conectada.</p><p>A versão instalada do bot usa login pelo Discord e verifica as permissões de cada servidor.</p>' + button('Conhecer a base','close-dialog')) : api.user?dialog('Conta conectada', '<p>Conectado como ' + esc(api.user.username) + '.</p><div class="form-actions"><a class="button primary" href="#overview">Abrir painel</a><button class="button" id="logout">Sair da conta</button></div>'):dialog('Entre com Discord','<p>Nenhuma conta está conectada.</p><a class="button primary" href="./auth/login">Entrar com Discord</a>'));
document.addEventListener('click', e => { if(e.target.closest('#logout')) api.logout().catch(err => toast(err.message)); });
window.addEventListener('hashchange', () => { const key = location.hash.slice(1); if(key==='roles')extension.openBuilder(2);page = [...navItems.map(x=>x[0]),...legacyPages,'automod','antinuke','help',...extension.pages].includes(key) && key !== '_' ? canonicalPage(key) : 'overview'; if(data||extension.isPublic(page)){render();$('#main').focus?.({preventScroll:true});window.scrollTo({top:0});}else{void init();} });
window.addEventListener('storage', e => { if(e.key === 'kage:demo:v1:' + currentId) toast('A configuração mudou em outra aba. Atualize para carregar a nova versão.'); });
let initializing;
function init(){if(!initializing)initializing=initialize().finally(()=>{initializing=null;});return initializing;}
async function initialize() {
  data=undefined;guilds=[];currentId=undefined;pendingPlan=null;++loadSequence;extension.reset();
  $('#main').textContent='Carregando sua sessão e seus servidores…';
  const failure=new URLSearchParams(location.search).get('falha');
  if(failure){loginMessage=failure==='KAGE-OAUTH-STATE'?'A sessão de login expirou ou não pôde ser recuperada. Entre novamente com Discord.':failure==='KAGE-DATABASE'?'Não foi possível salvar sua sessão. Tente entrar novamente em instantes.':'O Discord não concluiu a autorização. Entre novamente e autorize o acesso.';window.history.replaceState(null,'',location.pathname+location.hash);}
  try {
    await api.init();
    shellLabels();
    if(api.preferencesError)toast(api.preferencesError);
    if(failure&&!api.user){page='login';render();return;}
    if(api.mode==='live'&&api.user&&['home','login'].includes(location.hash.slice(1)))window.history.replaceState(null,'',location.pathname+'#overview');
    const publicKey=location.hash.slice(1);if(extension.isPublic(publicKey)&&(publicKey!=='profile'||api.user)){page=publicKey;render();return;}
    if(api.mode==='live'&&!api.user){page='login';render();return;}
    guilds = await api.guilds();
    if(!guilds.length) { $('#main').innerHTML = '<div class="login"><img src="./mark.svg" alt=""><h1>Nenhum servidor disponível para esta conta.</h1><p>Seu login foi concluído. Para aparecer aqui, o Kage precisa estar no servidor e você precisa ser proprietário, ter Gerenciar servidor ou receber acesso delegado.</p><a class="button primary" href="./invite">Adicionar Kage ao servidor</a> <button class="button" id="retry-connect">Atualizar servidores</button> <button class="button" id="logout">Trocar conta</button></div>'; shellLabels(); return; }
    let saved; try { saved = sessionStorage.getItem('kage:guild'); } catch {}
    currentId = guilds.some(g=>g.id === saved) ? saved : guilds[0].id;
    const key = location.hash.slice(1); if(key==='roles')extension.openBuilder(2);page = [...navItems.map(x=>x[0]),...legacyPages,'automod','antinuke','help',...extension.pages].includes(key) && key !== '_' ? canonicalPage(key) : 'overview';
    await reload();
  } catch(e) { loadFailure(e);return false; }
}
document.addEventListener('click', e=>{ if(e.target.closest('#retry-connect')) init(); });
document.querySelector('.skip-link').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); });
bindResourcePickers(document);
extension.bind();
try{document.documentElement.dataset.theme=(localStorage.getItem('kage:optional-preferences')==='true'?localStorage.getItem('kage:theme'):null)||'dark';}catch{}
document.querySelector('#theme-toggle').addEventListener('click',async()=>{const theme=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=theme;try{if(localStorage.getItem('kage:optional-preferences')==='true')localStorage.setItem('kage:theme',theme);}catch{}if(api.mode==='live'&&api.user)try{await api.request('me','PUT',{theme,language:'pt-BR',timezone:'America/Sao_Paulo'});}catch(e){toast(e.message);}});
$('#year').textContent = new Date().getFullYear();
await init();
