import {catalogue} from '@/lib/shop/catalog';
import Store from './store';
export const dynamic='force-dynamic';
export const metadata={title:'Online Parts Store',alternates:{canonical:'/shop'}};
export default async function Page(){let products:Awaited<ReturnType<typeof catalogue>>=[];let unavailable=false;try{products=await catalogue()}catch{unavailable=true}return <Store products={products} unavailable={unavailable}/>}
