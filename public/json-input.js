// Keep engine diagnostics out of responses. Some engines include input fragments.
export function parseJsonInput(source,field='json'){
  const text=source.replace(/^\uFEFF/,'');
  try{return JSON.parse(text);}catch(error){
    const reason=String(error.message);
    const at=reason.match(/\bposition (\d+)\b/i);
    const coordinates=reason.match(/line (\d+)(?:\s+|,\s*)column (\d+)/i);
    const offset=at?Number(at[1]):/end of (json input|data)/i.test(reason)?text.length:null;
    let location='';
    if(coordinates) location=' na linha '+coordinates[1]+', coluna '+coordinates[2];
    else if(offset!==null){
      const lines=text.slice(0,offset).split(/\r\n|\r|\n/);
      location=' na linha '+lines.length+', coluna '+(lines.at(-1).length+1);
    }
    const message='JSON inválido'+location+'. Confira aspas duplas, vírgulas e o fechamento de chaves e colchetes.';
    throw Object.assign(new Error(message),{code:'SCHEMA_INVALID',status:400,fieldErrors:[{field,message}]});
  }
}
