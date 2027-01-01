import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {db,unpack} from './db.js';
import {groups,colors} from './catalog.js';
import {productArt} from './art.js';
const root=dirname(fileURLToPath(import.meta.url));
const get=id=>unpack(db.prepare('SELECT * FROM products WHERE id=?').get(id));
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
async function body(req) {
 let s=''; for await (const chunk of req) {s+=chunk;if(s.length>16000) throw fail('Request too large');}
 try{return JSON.parse(s||'{}');}catch{throw fail('Invalid request');}
}
function cart(session) {
 return db.prepare('SELECT * FROM cart_items WHERE session=?').all(session).map(r=>({...r,colorName:colors[r.color],product:get(r.product)})).filter(r=>r.product);
}
function quote(session,code='',method='standard') {
 const items=cart(session);
 const subtotal=items.reduce((s,r)=>s+r.product.price*r.quantity,0);
 const discount=code==='DEMO10'?Math.round(subtotal*.1):0;
 const shipping=subtotal===0?0:method==='express'?1499:subtotal>=7500?0:599;
 return {items,subtotal,discount,shipping,total:subtotal-discount+shipping};
}
export async function handler(req,res){
 try {
 const url=new URL(req.url,'http://localhost'); const path=url.pathname;
 let session=(req.headers.cookie||'').match(/(?:^|; )qs_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
 if(!session){session=randomUUID();res.setHeader('Set-Cookie',`qs_session=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);}
 if(path.startsWith('/art/')) {
  const p=get(Number(path.split('/')[2])); if(!p) throw fail('Product not found',404);
  const requested=Number(url.searchParams.get('color'));const color=url.searchParams.has('color')&&p.colors.some(c=>c.index===requested)?requested:p.colorIndex;
  res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=86400'});return res.end(productArt(p.subcategory,color));
 }
 if(path==='/api/meta') return json(res,200,{groups:groups.map(([name,types])=>({name,types})),count:db.prepare('SELECT count(*) n FROM products').get().n});
 if(path==='/api/featured') {
  const ids=[722,2,362,2402,1802,302,5102,1082,3902,4802];
  return json(res,200,ids.map(get).filter(Boolean));
 }
 if(path==='/api/products' && req.method==='GET') {
  const q=url.searchParams;const where=[];const args=[];
  for(const [key,col] of [['category','category'],['subcategory','subcategory'],['brand','brand'],['seller','seller']]) if(q.get(key)){where.push(col+'=?');args.push(q.get(key));}
  if(q.get('q')){where.push('(name LIKE ? OR category LIKE ? OR brand LIKE ?)');const term='%'+q.get('q').slice(0,100)+'%';args.push(term,term,term);}
  for(const [key,expr] of [['min','price>=?'],['max','price<=?'],['rating','rating>=?']]) if(q.has(key)&&Number.isFinite(Number(q.get(key)))){where.push(expr);args.push(key==='rating'?Number(q.get(key)):Math.round(Number(q.get(key))*100));}
  if(q.get('stock')==='1') where.push('stock>0');
  const clause=where.length?' WHERE '+where.join(' AND '):'';
  const order={price_asc:'price ASC',price_desc:'price DESC',rating:'rating DESC',newest:'id DESC',popular:'reviewCount DESC'}[q.get('sort')]||'id ASC';
  const page=Math.max(1,Math.min(10000,Number(q.get('page'))||1));const limit=24;
  const total=db.prepare('SELECT count(*) n FROM products'+clause).get(...args).n;
  const items=db.prepare('SELECT * FROM products'+clause+' ORDER BY '+order+', id ASC LIMIT ? OFFSET ?').all(...args,limit,(page-1)*limit).map(unpack);
  return json(res,200,{items,total,page,pages:Math.ceil(total/limit)});
 }
 if(/^\/api\/products\/\d+$/.test(path)){
  const p=get(Number(path.split('/').pop()));if(!p)throw fail('Product not found',404);
  if(req.method==='POST') db.prepare('INSERT OR REPLACE INTO viewed VALUES(?,?,?)').run(session,p.id,new Date().toISOString());
  p.reviews=db.prepare('SELECT reviewer,rating,body FROM demo_reviews WHERE product=? ORDER BY id LIMIT 3').all(p.id);
  return json(res,200,p);
 }
 if(path==='/api/state' && req.method==='GET') return json(res,200,{cart:cart(session),wishlist:db.prepare('SELECT product FROM wishlist WHERE session=?').all(session).map(r=>r.product)});
 if(path==='/api/cart' && req.method==='POST') {
  const b=await body(req),p=get(Number(b.id));if(!p)throw fail('Product not found',404);
  const size=String(b.size||'');if(p.sizes.length&&!p.sizes.includes(size))throw fail('Choose a size');
  const color=b.color===undefined?p.colorIndex:Number(b.color);
  if(!p.colors.some(c=>c.index===color))throw fail('Choose an available color');
  const old=db.prepare('SELECT quantity FROM cart_items WHERE session=? AND product=? AND size=? AND color=?').get(session,p.id,size,color)?.quantity||0;
  const quantity=b.replace?Number(b.quantity):old+Number(b.quantity||1);
  const other=db.prepare('SELECT coalesce(sum(quantity),0) n FROM cart_items WHERE session=? AND product=? AND NOT(size=? AND color=?)').get(session,p.id,size,color).n;
  if(!Number.isInteger(quantity)||quantity<0||quantity+other>p.stock)throw fail('Requested quantity exceeds available demo stock');
  if(quantity===0)db.prepare('DELETE FROM cart_items WHERE session=? AND product=? AND size=? AND color=?').run(session,p.id,size,color);
  else db.prepare('INSERT OR REPLACE INTO cart_items VALUES(?,?,?,?,?)').run(session,p.id,quantity,size,color);
  return json(res,200,{cart:cart(session)});
 }
 if(path==='/api/wishlist' && req.method==='POST'){
  const b=await body(req),p=get(Number(b.id));if(!p)throw fail('Product not found',404);
  const exists=db.prepare('SELECT 1 FROM wishlist WHERE session=? AND product=?').get(session,p.id);
  if(exists)db.prepare('DELETE FROM wishlist WHERE session=? AND product=?').run(session,p.id);
  else db.prepare('INSERT INTO wishlist VALUES(?,?)').run(session,p.id);
  return json(res,200,{wishlist:db.prepare('SELECT product FROM wishlist WHERE session=?').all(session).map(r=>r.product)});
 }
 if(path==='/api/quote' && req.method==='POST'){
  const b=await body(req);return json(res,200,quote(session,b.code,b.method));
 }
 if(path==='/api/checkout' && req.method==='POST'){
  const b=await body(req);
  if(!String(b.name||'').trim()||!String(b.address||'').trim())throw fail('Enter a name and delivery address');
  if(!['card demo','mobile money demo','cash on delivery demo'].includes(b.payment))throw fail('Select a demo payment method');
  if(!['standard','express'].includes(b.method))throw fail('Select a delivery method');
  if(b.code && b.code!=='DEMO10')throw fail('Unknown demo coupon');
  db.exec('BEGIN IMMEDIATE');
  try {
   const q=quote(session,b.code,b.method);if(!q.items.length)throw fail('Your cart is empty');
   for(const item of q.items){
    const r=db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?').run(item.quantity,item.product.id,item.quantity);
    if(!r.changes)throw fail('An item is out of stock');
   }
   const id='QS-'+randomUUID().slice(0,8).toUpperCase();
   const record={id,created:new Date().toISOString(),status:'Confirmed (demo)',payment:b.payment,...q};
   db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,session,record.created,record.status,b.payment,JSON.stringify({name:b.name,address:b.address,method:b.method}),q.subtotal,q.shipping,q.discount,q.total,JSON.stringify(q.items));
   db.prepare('DELETE FROM cart_items WHERE session=?').run(session);db.exec('COMMIT');return json(res,201,record);
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 if(path==='/api/orders' && req.method==='GET') return json(res,200,db.prepare('SELECT id,created,status,payment,total,items FROM orders WHERE session=? ORDER BY created DESC').all(session).map(r=>({...r,items:JSON.parse(r.items)})));
 if(path==='/api/viewed') return json(res,200,db.prepare('SELECT product FROM viewed WHERE session=? ORDER BY viewed DESC LIMIT 12').all(session).map(r=>r.product));
 if(path.startsWith('/api/')) throw fail('Endpoint not found',404);
 const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/hero.svg':'hero.svg','/home.svg':'home.svg'};
 const file=files[path];if(!file)throw fail('Page not found',404);
 const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'};
 res.writeHead(200,{'Content-Type':types[file.split('.').pop()]});res.end(await readFile(join(root,'public',file)));
 }catch(e){json(res,e.status||500,{error:e.status?e.message:'Something went wrong'});if(!e.status)console.error(e);}
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]){
 const server=http.createServer(handler);
 const port=process.env.PORT===undefined?3000:Number(process.env.PORT);
 server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Quickshop running at http://127.0.0.1:'+server.address().port));
}
