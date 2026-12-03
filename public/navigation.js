export const navigationItems=[
 ['overview','Visão geral','grid'],['builder','Construtor de servidores','layout'],
 ['_','Administração'],['security','Segurança','shield'],['moderation','Moderação','shield'],['composer','Editor de embeds','message'],
 ['_','Comunidade'],['tickets','Tickets','ticket'],['levels','Níveis e XP','chart'],['economy','Economia','coins'],['schedules','Agendamentos','history'],
 ['_','Servidor'],['logs','Atividades','history'],['backups','Backups','download'],['governance','Equipe e acessos','users'],['settings','Configurações','settings'],
 ['_','Conta'],['profile','Minha conta','users'],['documents','Documentos','book']
];
export const legacyPages=['wizard','roles','setup','embeds'];
export function canonicalPage(page){return ({wizard:'builder',roles:'builder',setup:'builder',embeds:'composer'})[page]||page;}
export function pageScope(page){return ({builder:'structure',wizard:'structure',setup:'structure',security:'security',automod:'security',antinuke:'security',roles:'roles',composer:'messages',embeds:'messages',moderation:'moderation',tickets:'moderation',backups:'backups',schedules:'schedules',logs:'audit',settings:'settings',governance:'audit'})[page]||'view';}
export function pageAllowed(scopes,page){if(!scopes)return true;if(['profile','home','about','invite','support','documents','help'].includes(page)||page.startsWith('legal-'))return true;if(canonicalPage(page)==='builder')return scopes.includes('structure')||scopes.includes('roles');return scopes.includes(pageScope(page));}

const searchHints = {
 diagnostics:'saude diagnóstico gateway banco heartbeat fila intents permissões',incidents:'incidente investigar conter recuperar timeline evidências',appeals:'apelar recursos punição revisão','appeal-review':'revisar recursos apelações','legal-editor':'documentos legais termos privacidade cookies editar publicar',
 builder:'assistente templates categorias canais cargos permissões mensagens projeto',
 security:'automod anti-raid anti-nuke proteção regras verificação emergência',
 moderation:'moderar banir expulsar timeout punições advertências',
 composer:'embeds mensagens editor v1 v2 publicar anúncios',
 schedules:'agenda agendar eventos mensagens horário',
 governance:'equipe permissões delegar acesso',
 backups:'backup restaurar recuperação rollback',
 profile:'perfil conta privacidade dados preferências',
 help:'suporte documentação ajuda'
};
const normalizeSearch = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
export function searchDestinations(scopes, query = '') {
 const words = normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
 return [...navigationItems,['help','Ajuda e documentação','book']]
  .filter(([page]) => page !== '_' && pageAllowed(scopes,page))
  .filter(([page,title]) => words.every(word => normalizeSearch(title+' '+(searchHints[page]||'')).includes(word)));
}
