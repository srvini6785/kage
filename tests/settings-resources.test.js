import test from 'node:test';
import assert from 'node:assert/strict';
import {updateSettings} from '../src/services.js';
import {defaults} from '../src/core/settings.js';
import {errorEnvelope} from '../backend/guards.js';

for(const [field,code] of [['tickets.categoryId',10003],['tickets.supportRoleId',10011],['logChannelId',50001]]) {
  test('Recurso indisponível destaca '+field+' antes de gravar',async()=>{
    const settings=defaults(), id='123456789012345678';
    if(field==='logChannelId') settings.logChannelId=id;
    else settings.tickets[field.split('.')[1]]=id;
    const manager={async fetch(value,options){
      assert.equal(value,id);
      assert.equal(options.force,true);
      throw Object.assign(new Error('indisponível'),{code});
    }};
    const ctx={actor:{id:'owner'},guild:{ownerId:'owner',channels:manager,roles:manager}};
    await assert.rejects(updateSettings(ctx,{version:1,settings}),error=>{
      assert.equal(error.status,400);
      assert.deepEqual(errorEnvelope(error,'request').fieldErrors,[{field,message:error.message}]);
      return true;
    });
  });
}
