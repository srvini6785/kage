import {snowflake,text,color,mediaUrl,key,templated,assetId} from './primitives.js';
export {snowflake,mediaUrl} from './primitives.js';
import {builderEmbedSchema} from './server-messages.js';
import {securityPolicySchema} from './security.js';
import {nativeRuleSchema} from './native-automod.js';
import {z} from 'zod';
import {PermissionFlagsBits} from 'discord.js';
import {channelName,categoryName,channelEmojis} from '../public/channel-layout.js';
const emoji=z.enum(channelEmojis).optional();
export const styleSchema=z.object({emoji:z.boolean(),separator:z.boolean()}).strict();
export const categorySchema=z.object({key,name:text(100).min(1).refine(s=>s===s.trim()&&!/[#<>@/\r\n\t]/u.test(s),'Use um nome sem menções ou barras.'),private:z.boolean().default(false),emoji}).strict();
export const channelSchema=z.object({key,name:text(100).min(1).refine(s=>!/[#<>@/\r\n\t]/u.test(s),'Nome de canal inválido.'),type:z.union([z.literal(0),z.literal(2),z.literal(5),z.literal(15)]),topic:text(1024).default(''),private:z.boolean().default(false),parentKey:key.or(z.literal('')).default(''),emoji}).strict().refine(c=>c.name===c.name.trim()&&(c.type===2||!/[\s]/u.test(c.name)&&c.name===c.name.toLowerCase()),{message:'Use minúsculas e hífens para canais de texto.',path:['name']});
export const roleSchema=z.object({presetId:z.string().max(30),name:text(100).min(1),color,position:z.number().int().min(1).max(249),hoist:z.boolean().default(false),permissions:z.array(z.enum(Object.keys(PermissionFlagsBits))).max(80).refine(a=>new Set(a).size===a.length,'Permissão duplicada.'),secondaryColor:color.or(z.literal('')).default(''),unicodeEmoji:z.string().max(16).default(''),clearIcon:z.boolean().default(false),iconAssetId:z.string().uuid().or(z.literal('')).default(''),riskConfirmation:text(100).default('')}).strict();
const link=z.string().max(2048).url().refine(s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname!=='localhost';}catch{return false;}},'Use um link HTTPS válido.');
const linkButton=z.object({label:text(80).min(1),url:link}).strict();
const section=z.object({text:templated(1000).min(1),thumbnail:mediaUrl.default(''),button:linkButton.optional()}).strict().refine(s=>!!s.thumbnail!==!!s.button,'Escolha uma miniatura ou botão para a seção.');
export const embedSchema=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('v1'),title:templated(256),description:templated(4096),color,channelId:snowflake.or(z.literal('')).default(''),fields:z.array(z.object({name:templated(256).min(1),value:templated(1024).min(1),inline:z.boolean().default(false)}).strict()).max(25).default([]),author:templated(256).default(''),footer:templated(2048).default(''),image:mediaUrl.default(''),thumbnail:mediaUrl.default(''),imageAssetId:assetId.default(''),thumbnailAssetId:assetId.default(''),buttons:z.array(linkButton).max(5).default([])}).strict().refine(e=>e.title.length+e.description.length>0,'Informe conteúdo.').refine(e=>e.title.length+e.description.length+e.author.length+e.footer.length+e.fields.reduce((n,f)=>n+f.name.length+f.value.length,0)<=6000,'Limite de 6000 caracteres.'),
 z.object({mode:z.literal('v2'),text:templated(4000).min(1),color,channelId:snowflake.or(z.literal('')).default(''),separator:z.boolean().default(true),image:mediaUrl.default(''),imageAssetId:assetId.default(''),sections:z.array(section).max(5).default([]),fileAssetIds:z.array(z.string().uuid()).max(5).default([])}).strict().refine(e=>e.text.length+e.sections.reduce((n,s)=>n+s.text.length,0)<=4000,'Limite de 4000 caracteres entre os textos V2.')
]);
export function validateStructure(d,ctx){const categories=d.categories||[],categoryKeys=new Set(categories.map(c=>c.key));for(const [label,items,namer]of [['categories',categories,categoryName],['channels',d.channels,channelName]]){const keys=new Set(),names=new Set();items.forEach((item,index)=>{if(keys.has(item.key))ctx.addIssue({code:'custom',path:[label,index,'key'],message:'Chave duplicada.'});keys.add(item.key);const name=namer(item,d.style);if(name.length>100)ctx.addIssue({code:'custom',path:[label,index,'name'],message:'Nome com decoração ultrapassa 100 caracteres.'});if(names.has(name.toLocaleLowerCase('pt-BR')))ctx.addIssue({code:'custom',path:[label,index,'name'],message:'Nome decorado duplicado.'});names.add(name.toLocaleLowerCase('pt-BR'));if(label==='channels'&&item.parentKey&&!categoryKeys.has(item.parentKey))ctx.addIssue({code:'custom',path:[label,index,'parentKey'],message:'Categoria não existe nesta estrutura.'});if(label==='channels'&&item.type===2&&item.topic)ctx.addIssue({code:'custom',path:[label,index,'topic'],message:'Canal de voz não aceita tópico neste editor.'});});}}
export const wizardSchema=z.object({step:z.number().int().min(1).max(4),templateId:z.string().regex(/^[a-z][a-z0-9-]{0,39}$/),templateVersion:z.number().int().min(1).max(999),style:styleSchema,categories:z.array(categorySchema).max(10).default([]),channels:z.array(channelSchema).max(40),roles:z.array(roleSchema).max(20),embeds:z.array(z.union([builderEmbedSchema,embedSchema])).max(10),security:z.object({automod:z.enum(['disabled','observe','enforce']),antinuke:z.enum(['disabled','observe']),policy:securityPolicySchema.optional(),nativeRules:z.array(z.object({rule:nativeRuleSchema,reason:text(400).min(3)}).strict()).max(10).default([])}).strict(),rules:z.array(text(1000)).max(30),language:z.literal('pt-BR'),timezone:z.string().max(80).refine(s=>{try{new Intl.DateTimeFormat('pt-BR',{timeZone:s});return true;}catch{return false;}},'Fuso inválido.')}).strict().superRefine(validateStructure);
export const versionedWizard=z.object({version:z.number().int().min(0),draft:wizardSchema}).strict();
export const confirmSchema=z.object({confirmation:z.string().min(1).max(100)}).strict();
const validationLocale=z.locales.pt().localeError;
export function parse(schema,input){
  const result=schema.safeParse(input,{error:validationLocale});
  if(result.success)return result.data;
  const fieldErrors=result.error.issues.map(issue=>({
    field:issue.path.join('.'),
    message:issue.code==='unrecognized_keys'?'Campo não permitido.':issue.message,
  }));
  const summary=fieldErrors.slice(0,5).map(issue=>issue.field?issue.field+': '+issue.message:issue.message).join('; ');
  throw Object.assign(new Error('Revise os campos indicados.'+(summary?' '+summary:'')),{
    code:'SCHEMA_INVALID',status:400,fieldErrors,
  });
}
