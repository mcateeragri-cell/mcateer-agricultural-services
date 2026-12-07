import {agricoreCatalogue} from './agricore';
import {db} from './db';
export type ShippingOption={id:string;name:string;price:number;carrier:string;speed:string};
export function postcode(value:unknown,country:unknown='GB'){const p=typeof value==='string'?value.toUpperCase().replace(/\s/g,''):'';if(country==='IE'){if(!/^(?:[AC-FHKNPRTV-Y]\d{2}|D6W)[0-9AC-FHKNPRTV-Y]{4}$/.test(p))throw Error('Enter a valid Eircode');}else if(country!=='GB'||!/^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(p)||/^(IM|GY|JE)/.test(p))throw Error('Enter a supported UK postcode');return p;}
export function addressMatches(address:any,order:any){try{return address?.country===(order.delivery_country||'GB')&&postcode(address.postal_code,address.country)===order.delivery_postcode}catch{return false}}
export async function shippingOptions(items:{id:string;quantity:number;price:number}[],destination:unknown,country:unknown='GB'):Promise<ShippingOption[]>{
 const p=postcode(destination,country);const zone=country==='IE'?'ROI':p.startsWith('BT')?'NI':/^(HS|IV|KW|ZE|PA|PH|KA|AB|TR)/.test(p)?'remote':'GB';
 const local=items.filter(i=>!i.id.startsWith('agricore:'));
 const remote=items.some(i=>i.id.startsWith('agricore:'));
 const rows:any[]=local.length?await db(`shop_products?id=in.(${local.map(i=>i.id).join(',')})&select=id,weight_kg,length_cm,width_cm,height_cm,shipping_class`):[];
 if(remote){for(const r of await agricoreCatalogue())rows.push({...r,id:`agricore:${r.id}`,shipping_class:'parcel'});}
 const result:ShippingOption[]=[];let weight=0,length=0,width=0,height=0;let valid=true;
 for(const i of items){const r=rows.find((x:any)=>x.id===i.id);if(!r||!['parcel','heavy'].includes(r.shipping_class)||![r.weight_kg,r.length_cm,r.width_cm,r.height_cm].every(x=>Number(x)>0)){valid=false;continue;}weight+=Number(r.weight_kg)*i.quantity;const dims=[Number(r.length_cm),Number(r.width_cm),Number(r.height_cm)].sort((a,b)=>b-a);length=Math.max(length,dims[0]);width=Math.max(width,dims[1]);height+=dims[2]*i.quantity;}
 if(!valid)return result;
 const rates=await db(`shop_shipping_rates?active=eq.true&zone=eq.${zone}&order=price_pence`);
 const subtotal=items.reduce((s,i)=>s+i.price*i.quantity,0);
 for(const r of rates){const chargeWeight=r.volumetric_divisor?Math.max(weight,length*width*height/r.volumetric_divisor):weight;if(chargeWeight>r.max_kg||length>r.max_length_cm||width>r.max_width_cm||height>r.max_height_cm)continue;const price=r.free_above_pence!=null&&subtotal>=r.free_above_pence?0:r.price_pence;result.push({id:r.id,name:r.name,carrier:r.carrier,speed:r.speed,price});}
 return result;
}
