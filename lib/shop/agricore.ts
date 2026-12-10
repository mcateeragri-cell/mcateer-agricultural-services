function positive(v:unknown):number|null { const n=Number(v); return Number.isFinite(n)&&n>0?n:null; }
export async function agricoreCatalogue(){
 const token=process.env.SHOP_AGRICORE_TOKEN;
 if(!token||token.length<32)throw Error('Integration not configured');
 const response=await fetch(process.env.AGRICORE_CATALOGUE_URL || 'https://getagricore.com/api/store/catalogue',{headers:{Authorization:`Bearer ${token}`},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Catalogue unavailable');
 const rows:unknown=await response.json();
 if(!Array.isArray(rows)||rows.length>1000)throw Error('Invalid catalogue');
 return rows.map((r:any)=>{if(!r||typeof r.id!=='string'||typeof r.sku!=='string'||typeof r.name!=='string'||!Number.isSafeInteger(r.stock)||r.stock<0||!Number.isSafeInteger(r.price)||r.price<=0)throw Error('Invalid part');return {weight_kg:positive(r.weight_kg),length_cm:positive(r.length_cm),width_cm:positive(r.width_cm),height_cm:positive(r.height_cm),id:r.id,sku:r.sku,name:r.name,stock:r.stock,price:r.price,category:typeof r.category==='string'?r.category:'Other',manufacturer:typeof r.manufacturer==='string'?r.manufacturer:'',compatibility:typeof r.compatibility==='string'?r.compatibility:'',description:typeof r.description==='string'?r.description:'',image:typeof r.image==='string'&&/^https:\/\//i.test(r.image)?r.image:''};});
}

