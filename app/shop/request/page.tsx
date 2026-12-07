import {RequestPart} from '../store';
export const metadata={title:'Request a machinery part'};
export default async function Page({searchParams}:{searchParams:Promise<{part?:string|string[]}>}){const {part}=await searchParams;return <div className="retailShop"><div className="partsMast"><div className="container partsUtility"><a href="/shop">← Back to parts store</a><a href="/">Engineering services</a></div></div><div className="container retailBody"><RequestPart part={typeof part==='string'?part.slice(0,200):''}/></div></div>}
