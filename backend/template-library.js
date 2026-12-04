import {randomUUID} from 'node:crypto';
import {Router} from 'express';
import {z} from 'zod';
import {LibraryEntry} from './models.js';
import {importTemplate} from '../bot-shared/templates.js';
import {parse} from '../bot-shared/schemas.js';
import {KageError} from '../src/core/policy.js';
import {audit} from '../src/services.js';

const label=z.string().trim().min(1).max(80).regex(/^[^\u0000-\u001f\u007f]+$/u);
const group=label.max(40).or(z.literal(''));
const version=z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const content=z.object({name:label,category:group,template:z.object({}).passthrough()}).strict();
const patch=content.partial().extend({version}).strict().refine(x=>x.name!==undefined||x.category!==undefined||x.template!==undefined,'Selecione uma alteração.');
const revision=z.object({version,revision:version}).strict();
const remove=z.object({version,confirm:z.literal(true)}).strict();
const maxEntries=40,historyLimit=10;
const summary=row=>({id:row.id,name:row.name,category:row.category,version:row.version,updatedAt:row.updatedAt});
const detail=row=>({...summary(row),template:row.template,history:(row.history||[]).map(h=>({version:h.version,name:h.name,category:h.category,at:h.at}))});
const missing=()=>new KageError('KAGE-TEMPLATE','Modelo indisponível neste servidor.',404);
const conflict=()=>new KageError('CONFLICT_VERSION','O modelo mudou. Atualize a biblioteca antes de tentar novamente.',409);
const snapshot=row=>({version:row.version,name:row.name,category:row.category,template:row.template,at:row.updatedAt});
const validated=(value,name)=>importTemplate(JSON.stringify({...value,name}));

export function templateLibrary(model=LibraryEntry,record=audit) {
  const key=(ctx,id)=>({guildId:ctx.guild.id,id:parse(z.string().uuid(),id)});
  async function read(ctx,id) {
    const row=await model.findOne(key(ctx,id)).lean();
    if(!row)throw missing();
    return row;
  }
  async function commit(ctx,row,value,action){
    await record(ctx,action,'requested');
    const next=await model.findOneAndUpdate({...key(ctx,row.id),version:row.version},{
      $set:{...value,actorId:ctx.actor.id},$inc:{version:1},
      $push:{history:{$each:[snapshot(row)],$slice:-historyLimit}}
    },{new:true}).lean();
    if(!next)throw conflict();
    await record(ctx,action,'confirmed');
    return detail(next);
  }
  return {
    async list(ctx){
      return (await model.find({guildId:ctx.guild.id}).select('id name category version updatedAt -_id').sort({updatedAt:-1,id:1}).limit(maxEntries).lean()).map(summary);
    },
    async get(ctx,id){return detail(await read(ctx,id));},
    async revision(ctx,id,n){
      const row=await read(ctx,id);
      if(n===row.version)return snapshot(row);
      const historical=row.history.find(h=>h.version===n);
      if(!historical)throw missing();
      return {version:historical.version,name:historical.name,category:historical.category,at:historical.at,template:historical.template};
    },
    async create(ctx,input){
      const v=parse(content,input),template=validated(v.template,v.name);
      const used=new Set((await model.find({guildId:ctx.guild.id}).select('slot -_id').limit(maxEntries).lean()).map(row=>row.slot));
      await record(ctx,'template.library.create','requested');
      const id=randomUUID();
      for(let slot=0;slot<maxEntries;slot++){
        if(used.has(slot))continue;
        let row;
        try{row=await model.create({guildId:ctx.guild.id,id,slot,version:1,name:v.name,category:v.category,template,actorId:ctx.actor.id,history:[]});}
        catch(error){if(error.code===11000)continue;throw error;}
        await record(ctx,'template.library.create','confirmed');
        return detail(row);
      }
      throw new KageError('KAGE-TEMPLATE-LIMIT','A biblioteca comporta 40 modelos por servidor.',409);
    },
    async edit(ctx,id,input){
      const v=parse(patch,input),row=await read(ctx,id);
      if(row.version!==v.version)throw conflict();
      const name=v.name??row.name;
      return commit(ctx,row,{name,category:v.category??row.category,template:validated(v.template??row.template,name)},'template.library.edit');
    },
    async restore(ctx,id,input){
      const v=parse(revision,input),row=await read(ctx,id);
      if(row.version!==v.version)throw conflict();
      const old=row.history.find(h=>h.version===v.revision);
      if(!old)throw missing();
      return commit(ctx,row,{name:old.name,category:old.category,template:validated(old.template,old.name)},'template.library.restore');
    },
    async delete(ctx,id,input){
      const v=parse(remove,input);
      await record(ctx,'template.library.delete','requested');
      const result=await model.deleteOne({...key(ctx,id),version:v.version});
      if(!result.deletedCount)throw conflict();
      await record(ctx,'template.library.delete','confirmed');
      return {deleted:true};
    }
  };
}

export function libraryRoutes(service=templateLibrary()) {
  const r=Router({mergeParams:true});
  const handle=(fn,status=200)=>async(req,res,next)=>{try{res.status(status).json(await fn(req));}catch(e){next(e);}};
  r.get('/',handle(req=>service.list(req.kage)));
  r.post('/',handle(req=>service.create(req.kage,req.body),201));
  r.get('/:id',handle(req=>service.get(req.kage,req.params.id)));
  r.patch('/:id',handle(req=>service.edit(req.kage,req.params.id,req.body)));
  r.get('/:id/versions/:version',handle(req=>service.revision(req.kage,req.params.id,parse(version,Number(req.params.version)))));
  r.post('/:id/restore',handle(req=>service.restore(req.kage,req.params.id,req.body)));
  r.delete('/:id',handle(req=>service.delete(req.kage,req.params.id,req.body)));
  return r;
}
