import {db,configured} from './db';

export type Product={
  id:string;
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
