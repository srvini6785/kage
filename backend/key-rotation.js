import {createHash} from 'node:crypto';
import {seal,unseal,subkey} from './guards.js';
function entry(master){
  const key=subkey(master,'oauth-token');
  return {key,kid:createHash('sha256').update(key).digest('hex').slice(0,16)};
}
export function oauthKeyring(master,previous){
  const keys=[entry(master),...(previous?[entry(previous)]:[])];
  return {
    write:value=>'v1.'+keys[0].kid+'.'+seal(value,keys[0].key),
    read(token){
      if(typeof token!=='string')throw new Error('KAGE-OAUTH-KEY');
      const parts=token.split('.');
      if(parts.length===3&&parts[0]==='v1'){
        const k=keys.find(e=>e.kid===parts[1]);if(k)return unseal(parts[2],k.key);
      }else if(parts.length===1){
        for(const k of keys)try{return unseal(token,k.key);}catch{/* Token from an earlier deployment. */}
      }
      throw new Error('KAGE-OAUTH-KEY');
    }
  };
}
