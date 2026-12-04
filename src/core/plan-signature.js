import {createHmac,hkdfSync,randomBytes,timingSafeEqual} from 'node:crypto';

// Unit fixtures use a per-process volatile key. The integrated entry point sets a durable key before connecting.
let key=randomBytes(32);
export function configurePlanSigning(master){
  if(typeof master!=='string'||master.length<32)throw new Error('KAGE-PLAN-KEY');
  key=Buffer.from(hkdfSync('sha256',master,'kage-v1','plan-hmac',32));
}
function canonical(value){
  return JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
export function signPlan(p){
  const immutable={id:p.id,kind:p.kind,guildId:p.guildId,actorId:p.actorId,configVersion:p.configVersion,
    expiresAt:new Date(p.expiresAt).toISOString(),payload:p.payload};
  return createHmac('sha256',key).update(canonical(immutable)).digest('hex');
}
export function signedPlan(p){return {...p,sig:signPlan(p)};}
export function validPlanSignature(p){
  if(!p||typeof p.sig!=='string'||!/^[0-9a-f]{64}$/.test(p.sig)||!Number.isFinite(+new Date(p.expiresAt)))return false;
  return timingSafeEqual(Buffer.from(p.sig,'hex'),Buffer.from(signPlan(p),'hex'));
}
