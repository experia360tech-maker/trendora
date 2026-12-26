export type CatalogProduct = {
  id:number; slug:string; sku?:string; name:string; brand:string; price:number; oldPrice:number;
  rating:number; reviewCount:number; category:string; subcategory:string; color:string;
  colors:string[]; sizes:string[]; image:string; images:string[]; tag?:string;
  stock:number; discount:number; description:string; material:string; care:string;
  popularity:number; isNew:boolean; occasion:string;
  variantOptions?:{id:number;size:string;color:string;stock:number}[];
};
