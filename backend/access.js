import {GuildAccess} from './models.js';
import {accessSchema,dashboardScopes} from '../bot-shared/access.js';
import {parse} from '../bot-shared/schemas.js';
import {requireThat} from '../src/core/policy.js';
import {audit} from '../src/services.js';
const routeScopes = new Map([
  ['settings','settings'], ['config','settings'], ['security','security'], ['members','security'],
  ['moderation','moderation'], ['punishments','moderation'], ['embeds','messages'], ['publications','messages'],
  ['assets','messages'], ['wizard','structure'], ['templates','structure'], ['structure','structure'],
  ['roles','roles'], ['backup','backups'], ['backups','backups'], ['restore','backups'],
  ['rollback','backups'], ['schedules','schedules'], ['audit-logs','audit'], ['metrics','audit'],
  ['observability','audit'], ['logging','audit'], ['state','view'], ['operations','view'],
  ['tickets','view'], ['plans','owner'], ['access','owner']
]);
export function routeScope(path) {
  const value = String(path || '').toLowerCase();
  if (!value.startsWith('/') || value.includes('%') || value.split('/').some(part => part === '..' || part === '.')) return 'owner';
  const segment = value.split('/').filter(Boolean)[0];
  return routeScopes.get(segment) || 'owner';
}
export function allowedScopes(ctx,policy){if(ctx.actor.id===ctx.guild.ownerId||ctx.actor.permissions?.has('ManageGuild'))return [...dashboardScopes];const delegated=[...new Set(policy?.grants?.filter(g=>ctx.actor.roles.cache.has(g.roleId)).flatMap(g=>g.scopes)||[])];return delegated.length?[...new Set(['view',...delegated])]:[];}
export function dashboardConfig(ctx){const current=ctx.config.settings;if(ctx.dashboardScopes?.some(s=>['settings','security'].includes(s)))return {guildId:ctx.guild.id,version:ctx.config.version,settings:current};return {version:ctx.config.version,settings:{modules:current.modules,paused:current.paused,auditRetentionDays:current.auditRetentionDays,tickets:{retentionDays:current.tickets?.retentionDays},levels:{xpPerMessage:current.levels?.xpPerMessage,cooldownSeconds:current.levels?.cooldownSeconds},economy:{dailyAmount:current.economy?.dailyAmount}}};}
export async function authorizeDashboard(ctx,path,{access=GuildAccess}={}){const normalized=String(path||'').toLowerCase(),policy=ctx.actor.id===ctx.guild.ownerId||ctx.actor.permissions?.has('ManageGuild')?null:await access.findOne({guildId:ctx.guild.id}).lean(),scopes=allowedScopes(ctx,policy);requireThat(scopes.includes(routeScope(normalized)) || (routeScope(normalized) === 'owner' && (ctx.actor.id === ctx.guild.ownerId || ctx.actor.permissions?.has('ManageGuild'))),'GUILD_FORBIDDEN','Acesso indisponível neste servidor.');return scopes;}
export async function saveAccess(ctx,input,{access=GuildAccess,auditFn=audit}={}){requireThat(ctx.actor.id===ctx.guild.ownerId,'PERMISSION_MISSING','Somente o proprietário pode delegar acesso ao painel.');const p=parse(accessSchema,input);for(const g of p.grants){const r=await ctx.guild.roles.fetch(g.roleId);requireThat(r&&r.id!==ctx.guild.id&&!r.managed,'SCHEMA_INVALID','Cargo de delegação inválido.',400);}let row;if(p.version===0){try{row=await access.create({guildId:ctx.guild.id,version:1,grants:p.grants});}catch(e){if(e.code===11000)requireThat(false,'CONFLICT_VERSION','Delegação já existe.',409);throw e;}}else row=await access.findOneAndUpdate({guildId:ctx.guild.id,version:p.version},{$set:{grants:p.grants},$inc:{version:1}},{new:true});requireThat(row,'CONFLICT_VERSION','Delegação mudou.',409);await auditFn(ctx,'access.delegate','confirmed');return {kind:'access',version:row.version};}
