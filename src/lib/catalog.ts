export type Product = { name:string; slug:string; category:string; imageUrl?:string|null; variants:{weight:string;price:number}[] };
export const products: Product[] = [
 {name:'Chicken Boneless',slug:'chicken-boneless',category:'Regular Pickles',variants:[{weight:'250g',price:225},{weight:'500g',price:450},{weight:'1kg',price:900}]},
 {name:'Chicken With Bone',slug:'chicken-with-bone',category:'Regular Pickles',variants:[{weight:'250g',price:175},{weight:'500g',price:350},{weight:'1kg',price:700}]},
 {name:'Mutton Boneless',slug:'mutton-boneless',category:'Regular Pickles',variants:[{weight:'250g',price:625},{weight:'500g',price:1250},{weight:'1kg',price:2500}]},
 {name:'Mutton With Bone',slug:'mutton-with-bone',category:'Regular Pickles',variants:[{weight:'250g',price:500},{weight:'500g',price:1000},{weight:'1kg',price:2000}]},
 {name:'Prawns',slug:'prawns',category:'Regular Pickles',variants:[{weight:'250g',price:375},{weight:'500g',price:750},{weight:'1kg',price:1500}]},
 {name:'Gongura Chicken Boneless',slug:'gongura-chicken-boneless',category:'Gongura Pickles',variants:[{weight:'250g',price:250},{weight:'500g',price:500},{weight:'1kg',price:1000}]},
 {name:'Gongura Chicken With Bone',slug:'gongura-chicken-with-bone',category:'Gongura Pickles',variants:[{weight:'250g',price:200},{weight:'500g',price:400},{weight:'1kg',price:800}]},
 {name:'Gongura Mutton With Bone',slug:'gongura-mutton-with-bone',category:'Gongura Pickles',variants:[{weight:'250g',price:525},{weight:'500g',price:1050},{weight:'1kg',price:2100}]},
 {name:'Gongura Mutton Boneless',slug:'gongura-mutton-boneless',category:'Gongura Pickles',variants:[{weight:'250g',price:650},{weight:'500g',price:1300},{weight:'1kg',price:2600}]},
 {name:'Gongura Prawns',slug:'gongura-prawns',category:'Gongura Pickles',variants:[{weight:'250g',price:400},{weight:'500g',price:800},{weight:'1kg',price:1600}]}
];
export const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
