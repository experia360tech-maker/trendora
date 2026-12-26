export type PriceLine={price:number;oldPrice:number;qty:number};
export type PriceBreakdown={mrp:number;productDiscount:number;subtotal:number;couponDiscount:number;shipping:number;tax:number;total:number};
export function calculatePricing(lines:PriceLine[],couponCode=''):PriceBreakdown{
 const mrp=lines.reduce((n,x)=>n+x.oldPrice*x.qty,0),subtotal=lines.reduce((n,x)=>n+x.price*x.qty,0),productDiscount=mrp-subtotal;
 const couponDiscount=0;
 const shipping=subtotal===0||subtotal-couponDiscount>=2499?0:99,tax=0,total=Math.max(0,subtotal-couponDiscount+shipping+tax);
 return {mrp,productDiscount,subtotal,couponDiscount,shipping,tax,total};
}
