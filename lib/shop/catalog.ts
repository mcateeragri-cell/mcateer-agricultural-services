import {db,configured} from './db';
import {agricoreCatalogue} from './agricore';

export type Product={
  id:string;
  source?:'agricore';
  weight_kg?:number|null; length_cm?:number|null; width_cm?:number|null; height_cm?:number|null;
  sku:string;
  name:string;
  category:string;
  manufacturer:string;
  compatibility:string;
  description:string;
  image:string;
  stock:number;
  price:number
};

export async function catalogue():Promise<Product[]>{
  if(!configured())return [];

  const rows=await db('shop_products?active=eq.true&select=*,shop_suppliers(markup,active)&order=name&limit=1000');

  return rows.filter((r:any)=>r.shop_suppliers?.active!==false).map((r:any)=>({
    id:r.id,
    sku:r.sku,
    name:r.name,
    category:r.category,
    manufacturer:r.manufacturer,
    compatibility:r.compatibility,
    description:r.description,
    image:r.image,
    stock:r.stock,
    price:Math.round(r.trade_pence*(1+Number(r.markup??r.shop_suppliers?.markup??30)/100)*1.2)
  }));
}

// Public browsing only. Never use this function for checkout or stock mutations.
export async function storefrontCatalogue():Promise<{products:Product[];unavailable:boolean}>{
  const local=await catalogue();
  if(process.env.SHOP_AGRICORE_PUBLIC_ENABLED!=='true')return {products:local,unavailable:false};
  try{
    const remote=await agricoreCatalogue();
    const keys=new Set(remote.map(p=>p.sku.trim().toLowerCase()));
    const own:Product[]=remote.map(p=>({...p,id:`agricore:${p.id}`,source:'agricore',category:p.category||'Other',manufacturer:p.manufacturer,compatibility:p.compatibility,description:p.description,image:p.image}));
    const products=[...local.filter(p=>!keys.has(p.sku.trim().toLowerCase())),...own];
    const brands=['JCB','John Deere','New Holland','Massey Ferguson','Case IH','Fendt'];
    const canonical=new Map(brands.map(b=>[b.toLowerCase(),b]));
    return {products:products.map(p=>({...p,name:p.name.charAt(0).toUpperCase()+p.name.slice(1),manufacturer:canonical.get(p.manufacturer.trim().toLowerCase())??p.manufacturer.trim(),category:p.category.trim().toLowerCase()==='filters'?'Filters & servicing':p.category})),unavailable:false};
  }catch{return {products:local,unavailable:true};}
}
