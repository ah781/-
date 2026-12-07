import { afterEach, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/mariadb/client';
afterEach(()=>vi.unstubAllGlobals());
it('reports a failed mutation instead of a success',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({error:'مرفوض'}),{status:403})));
 const result=await supabase.from('products').update({active:false}).eq('id','x').select('id').single();
 expect(result.data).toBeNull();expect(result.error?.message).toBe('مرفوض');
});
it('sends stock changes to the same-origin API',async()=>{
 const send=vi.fn(async()=>new Response(JSON.stringify({data:[{id:'m'}]})));
 vi.stubGlobal('fetch',send);
 await supabase.from('stock_movements').insert({product_id:'p',type:'in',delta:5,note:'استلام'});
 expect(send).toHaveBeenCalledWith('/api/admin/query',expect.objectContaining({method:'POST',body:expect.stringContaining('"delta":5')}));
});
