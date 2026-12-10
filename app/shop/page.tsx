import {storefrontCatalogue,type Product} from '@/lib/shop/catalog';
import {sellerProfile,taxMode,type TaxMode} from '@/lib/shop/tax';
import Store from './store';
export const dynamic='force-dynamic';
export const metadata={title:'Online Parts Store',alternates:{canonical:'/shop'}};
export default async function Page(){let products:Product[]=[];let unavailable=false;let mode:TaxMode='reference';try{const result=await storefrontCatalogue();products=result.products;unavailable=result.unavailable;mode=taxMode(await sellerProfile())}catch{unavailable=true}return <Store products={products} unavailable={unavailable} mode={mode} depotCheckoutEnabled={process.env.NODE_ENV==="development" && process.env.SHOP_SANDBOX_BRIDGE==="true" && process.env.SHOP_CHECKOUT_ENABLED==="true" && process.env.SHOP_SUPABASE_URL==="http://127.0.0.1:54321" && process.env.SHOP_STRIPE_SECRET_KEY?.startsWith("sk_test_")===true}/>}
