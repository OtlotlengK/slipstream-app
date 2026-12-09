import { createClient } from '@supabase/supabase-js';
const URL=Deno.env.get('SUPABASE_URL')!; const SERVICE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin=createClient(URL,SERVICE);
function out(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}})}
Deno.serve(async(req)=>{
 if(req.method!=='POST') return out({error:'method_not_allowed'},405);
 try{
  const auth=req.headers.get('Authorization'); if(!auth?.startsWith('Bearer ')) return out({error:'not_authenticated'},401);
  const jwt=auth.slice(7); const {data:{user},error:ue}=await admin.auth.getUser(jwt); if(ue||!user) return out({error:'not_authenticated'},401);
  const body=await req.json().catch(()=>({})); const id=String(body?.invoice_id||''); if(!/^[0-9a-f-]{36}$/i.test(id)) return out({error:'invalid_invoice_id'},400);
  const {data:inv,error}=await admin.from('invoices').select('id,invoice_no,customer_name,total,status,pop_path,payment_submitted_at').eq('id',id).eq('merchant_id',user.id).maybeSingle();
  if(error||!inv) return out({error:'invoice_not_found'},404); if(inv.status!=='payment_submitted'||!inv.pop_path) return out({error:'pop_not_available'},409);
  const {data:signed,error:se}=await admin.storage.from('pop-files').createSignedUrl(inv.pop_path,300); if(se||!signed?.signedUrl) return out({error:'pop_unavailable'},500);
  return out({ok:true,invoice:{id:inv.id,invoice_no:inv.invoice_no,customer_name:inv.customer_name,total:inv.total,status:inv.status,payment_submitted_at:inv.payment_submitted_at},signed_url:signed.signedUrl,expires_in:300});
 }catch{return out({error:'request_failed'},400)}
});