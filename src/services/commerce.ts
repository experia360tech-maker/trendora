import { api, dataOf, rowsOf } from '../api';

export type MarketplaceAddress={id:string;firstName:string;lastName:string;email:string;phone:string;pin:string;line1:string;line2:string;landmark:string;city:string;state:string;country:string;type:'Home'|'Work'|'Other';isDefault:boolean};
export type MarketplaceOrder={id:string;createdAt:string;items:{productId:number;qty:number;size:string;color?:string}[];total:number;paymentMethod:string;address:MarketplaceAddress;status:string;coupon?:string};
const addressFromApi=(v:any):MarketplaceAddress=>{const parts=String(v.full_name||'').split(' ');return{id:String(v.id),firstName:parts.shift()||'',lastName:parts.join(' '),email:v.email||'',phone:v.phone||'',pin:v.postal_code||'',line1:v.address_line1||'',line2:v.address_line2||'',landmark:v.landmark||'',city:v.city||'',state:v.state||'',country:v.country||'India',type:v.label||'Home',isDefault:!!v.is_default}};
const orderFromApi=(v:any):MarketplaceOrder=>({id:String(v.id),createdAt:v.created_at||'',items:(v.vendor_orders||[]).flatMap((part:any)=>(part.items||[]).map((i:any)=>({productId:Number(i.product_id),qty:Number(i.quantity),size:i.variant_label||'',color:''}))),total:Number(v.total||v.grand_total||0),paymentMethod:v.payment_method||'',address:addressFromApi(v.address||{}),status:v.status||'pending',coupon:v.coupon?.code});
export const commerceService={
 async estimateDelivery(_pin:string){return{serviceable:false,date:null as string|null}},
 async serviceability(_pin:string){return false},
 async validateCoupon(code:string,_subtotal:number){try{const quote=dataOf<any>(await api(`/checkout?coupon_code=${encodeURIComponent(code)}`));const valid=!!quote?.coupon;return{valid,discount:Number(quote?.discount_total||0),message:valid?'Coupon applied.':'Coupon is invalid or unavailable.'}}catch(e){return{valid:false,discount:0,message:e instanceof Error?e.message:'Coupon could not be checked.'}}},
 async simulatePayment(method:string,_shouldFail=false){return{success:method==='Cash on delivery',method,message:method==='Cash on delivery'?'Cash on delivery selected.':'Online payment is not available for this API.'}},
 async createOrder(order:Omit<MarketplaceOrder,'id'|'createdAt'>){const response=await api<any>('/orders',{method:'POST',body:JSON.stringify({address_id:Number(order.address.id),payment_method:'cod',...(order.coupon?{coupon_code:order.coupon}:{})})});return orderFromApi(dataOf(response))},
 async saveAddress(address:MarketplaceAddress){const body={label:address.type,full_name:`${address.firstName} ${address.lastName}`.trim(),phone:address.phone,address_line1:address.line1,address_line2:address.line2,landmark:address.landmark,city:address.city,state:address.state,postal_code:address.pin,country:address.country||'India',is_default:address.isDefault};const response=address.id?await api<any>(`/addresses/${address.id}`,{method:'PUT',body:JSON.stringify(body)}):await api<any>('/addresses',{method:'POST',body:JSON.stringify(body)});return addressFromApi(dataOf(response))},
 async getAddresses():Promise<MarketplaceAddress[]>{return rowsOf<any>(await api('/addresses')).map(addressFromApi)},
 async requestReturn(input:Record<string,string>){if(!input.orderItemId)throw new Error('Select a delivered order item before requesting a return.');return dataOf<any>(await api('/returns',{method:'POST',body:JSON.stringify({order_item_id:Number(input.orderItemId),reason:input.reason||'Customer return request'})}))},
 async trackOrder(orderId:string){const order=orderFromApi(dataOf<any>(await api(`/orders/${orderId}`)));return{order,events:[] as {label:string;complete:boolean;date:string|null}[]}},
 async createSupportTicket(_input:{subject:string;message:string}){throw new Error('Support tickets are not provided by the Marketplace API.')},
 async getRefunds(){return rowsOf<any>(await api('/returns'))},
 async coupons(){return[] as {code:string;discount:string;minimum:number;expires:string}[]},
 async giftCard(){throw new Error('Gift cards are not provided by the Marketplace API.')},
};
