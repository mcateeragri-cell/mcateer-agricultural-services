import {RequestPart} from '../store';
export const metadata={title:'Request a machinery part'};
export default function Page(){return <div className="retailShop"><div className="partsMast"><div className="container partsUtility"><a href="/shop">← Back to parts store</a><a href="/">Engineering services</a></div></div><div className="container retailBody"><RequestPart/></div></div>}
