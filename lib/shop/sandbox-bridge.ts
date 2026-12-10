import 'server-only';
import {db} from './db';
import {addressMatches} from './shipping';
function config(){
 const token=process.env.SHOP_AGRICORE_TOKEN||'';
 const catalogue=new URL(process.env.AGRICORE_CATALOGUE_URL||'');
 const origin=new URL(process.env.SHOP_SANDBOX_ORIGIN||'');
 const database=new URL(process.env.SHOP_SUPABASE_URL||'');
 if(process.env.SHOP_HOSTED_SANDBOX!=='true'||process.env.VERCEL_ENV==='production'||token.length<32||token==='agricore-local-v57b-integration-test-only-2026'||[catalogue,origin,database].some(u=>u.protocol!=='https:'||u.username||u.password)||catalogue.pathname!=='/api/store/catalogue'||!process.env.SHOP_STRIPE_SECRET_KEY?.startsWith('sk_test_')||!process.env.SHOP_STRIPE_WEBHOOK_SECRET?.startsWith('whsec_'))throw Error('Hosted sandbox only');
 return {token,endpoint:new URL('/api/store/reservations',catalogue).href};
}
export function sandboxGuard(){config();}
async function remote(body:unknown){const {token,endpoint}=config();const r=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('AgriCore operation requires review');const result=await r.json();if(!result.ok)throw Error('AgriCore operation requires review');return result;}
async function stock(action:string,order_id:string,lines?:unknown){await remote({action,order_id,lines});}
async function patch(id:string,body:unknown){await db(`shop_orders?id=eq.${id}`,'PATCH',body);}
export async function reserveOrder(id:string,items:{id:string;quantity:number}[]){await patch(id,{bridge_state:'reserve_requested'});await stock('reserve',id,items.map(i=>({stock_item_id:i.id.slice(9),quantity:i.quantity})));await patch(id,{bridge_state:'reserved'});}
export async function stripeCreate(id:string,form:URLSearchParams){sandboxGuard();await patch(id,{bridge_state:'session_requested'});const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:`Bearer ${process.env.SHOP_STRIPE_SECRET_KEY}`,'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':id},body:form,signal:AbortSignal.timeout(20000),redirect:'error'});const s=await r.json();if(!r.ok)console.error("Stripe checkout error", {status:r.status,type:s.error?.type,code:s.error?.code,param:s.error?.param,message:s.error?.message});if(!r.ok||!s.url||s.livemode!==false||!s.id?.startsWith('cs_test_'))throw Error('Session requires reconciliation');await patch(id,{stripe_session:s.id,bridge_state:'session_created'});return s;}
export async function settleEvent(event:any){sandboxGuard();if(event.livemode!==false)throw Error('Not sandbox');if(!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired','checkout.session.async_payment_failed'].includes(event.type))return;const s=event.data?.object;const id=s?.metadata?.order_id;if(typeof id!=='string'||! /^[0-9a-f-]{36}$/i.test(id)||!s.id?.startsWith('cs_test_'))throw Error('Invalid session');const [o]=await db(`shop_orders?id=eq.${id}`);if(!o||o.stripe_session!==s.id||o.total_pence!==s.amount_total||s.currency!=='gbp'||!Array.isArray(o.items)||!o.items.every((i:any)=>i.id.startsWith('agricore:')))throw Error('Order mismatch');if(o.status==='expired'&&event.type==='checkout.session.expired')return;if(o.status!=='pending'&&!o.invoice_id)throw Error('Order requires reconciliation');
// Retrieve current Stripe state rather than trusting event ordering.
const response=await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(s.id)}`,{headers:{Authorization:`Bearer ${process.env.SHOP_STRIPE_SECRET_KEY}`},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Stripe unavailable');const current=await response.json();if(current.livemode!==false||current.metadata?.order_id!==id||current.amount_total!==o.total_pence||current.currency!=='gbp')throw Error('Session mismatch');
if(current.payment_status==='paid'){
const address=current.collected_information?.shipping_details??current.shipping_details;
const customer=current.customer_details;

if(typeof current.payment_intent!=='string'||!current.payment_intent.startsWith('pi_')||!customer?.email)throw Error('Payment details missing');

const billing=customer.address;
const billingText=billing?[billing.line1,billing.line2,billing.city,billing.state,billing.postal_code,billing.country].filter(Boolean).join(', '):'';

const result=await remote({action:'settle',order_id:id,session:s.id,intent:current.payment_intent,name:customer.name||'Online customer',email:customer.email,billing:billingText,shipping:address??null,review:!addressMatches(address?.address,o),payload:{items:o.items,tax_snapshot:o.tax_snapshot,total_pence:o.total_pence,delivery_pence:o.delivery_pence,delivery_service:o.delivery_service}});
const invoice=result.invoice_id;
if(typeof invoice!=='string'||! /^[0-9a-f-]{36}$/i.test(invoice))throw Error('Invoice settlement requires review');
await db(`shop_orders?id=eq.${id}&status=eq.pending`,'PATCH',{invoice_id:invoice,status:addressMatches(address?.address,o)?'paid':'paid_stock_review',bridge_state:'issued',shipping:address??null});

}else if(o.status==='pending'&&current.status==='expired'&&current.payment_status==='unpaid'){await stock('release',id);await db(`shop_orders?id=eq.${id}&status=eq.pending`,'PATCH',{status:'expired',bridge_state:'released'});}else if(event.type==='checkout.session.async_payment_failed'){throw Error('Manual review required');}}
