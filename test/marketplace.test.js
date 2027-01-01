import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
const dir=mkdtempSync(join(tmpdir(),'quickshop-test-'));
process.env.QUICKSHOP_DATA_DIR=dir;
const {handler}=await import('../server.js');
const {db}=await import('../db.js');
const {generateProducts,groups}=await import('../catalog.js');
const {productArt}=await import('../art.js');
const session='11111111-1111-4111-8111-111111111111';
async function request(path,data) {
 const req=Readable.from(data===undefined?[]:[JSON.stringify(data)]);
 req.url=path;req.method=data===undefined?'GET':'POST';req.headers={cookie:'qs_session='+session};
 const result={status:200,headers:{},body:''};
 const res={setHeader(k,v){result.headers[k]=v;},writeHead(s,h){result.status=s;Object.assign(result.headers,h);},end(v){result.body=v;}};
 await handler(req,res);
 if(result.headers['Content-Type']==='application/json')result.body=JSON.parse(result.body);
 return result;
}
after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
test('catalog has 6,300 distinct products and valid demo prices',()=>{
 const products=generateProducts();
 assert.equal(products.length,6300);assert.equal(groups.length,21);
 assert.equal(new Set(products.map(p=>p.name)).size,6300);
 assert(products.every(p=>p.original>p.price&&p.price>0&&p.stock>=0&&p.rating<=5));
 assert.equal(db.prepare('SELECT count(*) n FROM products').get().n,6300);
});
test('search, filters and pagination return catalog records',async()=>{
 const r=await request('/api/products?category=TVs%20%26%20electronics&subcategory=Headphones&page=2&sort=price_asc');
 assert.equal(r.status,200);assert.equal(r.body.total,60);assert.equal(r.body.items.length,24);
 assert(r.body.items.every(p=>p.subcategory==='Headphones'));
 const s=await request('/api/products?q=Smartphone');assert.equal(s.body.total,60);
});
test('illustrations and variant information are available',async()=>{
 const p=(await request('/api/products/722')).body;
 assert.equal(p.colors.length,3);
 const art=await request('/art/722?color='+p.colors[1].index);
 assert.match(art.body,/<svg/);assert.match(productArt('Face serum',1),/<svg/);
});
test('wishlist, cart variants, quote and simulated checkout persist',async()=>{
 const wish=await request('/api/wishlist',{id:722});assert.deepEqual(wish.body.wishlist,[722]);
 const p=(await request('/api/products/722')).body;
 const added=await request('/api/cart',{id:722,quantity:2,color:p.colors[1].index});assert.equal(added.status,200);
 const quote=await request('/api/quote',{code:'DEMO10',method:'express'});
 assert.equal(quote.body.subtotal,p.price*2);assert.equal(quote.body.shipping,1499);
 assert.equal(quote.body.total,quote.body.subtotal-quote.body.discount+1499);
 const rejected=await request('/api/checkout',{name:'Demo',address:'Example',payment:'real card',method:'standard'});assert.equal(rejected.status,400);
 const order=await request('/api/checkout',{name:'Demo',address:'Example',payment:'card demo',method:'express',code:'DEMO10'});
 assert.equal(order.status,201);assert.equal(order.body.total,quote.body.total);
 assert.equal((await request('/api/state')).body.cart.length,0);
 assert.equal((await request('/api/orders')).body.length,1);
 assert.equal((await request('/api/products/722')).body.stock,p.stock-2);
});
test('size selection and stock limits are enforced',async()=>{
 const p=(await request('/api/products/902')).body;
 assert.equal((await request('/api/cart',{id:p.id})).status,400);
 assert.equal((await request('/api/cart',{id:p.id,size:'M',quantity:p.stock+1})).status,400);
 assert.equal((await request('/api/cart',{id:p.id,size:'M'})).status,200);
});
