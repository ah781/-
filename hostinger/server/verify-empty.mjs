// Read-only check for a NEW installation. Exits nonzero if sample content is present.
import assert from 'node:assert/strict';
import {pool,transaction} from './pool.mjs';
import {rpc} from './rpc.mjs';
import {rows} from './db.mjs';
try {
 await transaction(async db=>{
  const catalog=await rpc({db,user:null,perms:new Set()},'store_catalog');
  assert.equal(catalog.products.length,0);
  assert.equal(catalog.banks.length,0);
  assert.equal(catalog.acceptOrders,false);
  for(const table of ['products','bank_accounts']){
   const [row]=await rows(db,'SELECT COUNT(*) AS n FROM '+table);
   assert.equal(row.n,0);
  }
 });
 console.log('تأكدنا من قاعدة البيانات أن الكتالوج والبنوك فارغة والاستقبال متوقف');
}finally{await pool.end();}
