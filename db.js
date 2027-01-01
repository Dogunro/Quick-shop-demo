import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {generateProducts,colors} from './catalog.js';
const root=dirname(fileURLToPath(import.meta.url));
const dataDir=process.env.QUICKSHOP_DATA_DIR||join(root,'data');
mkdirSync(dataDir,{recursive:true});
export const db=new DatabaseSync(join(dataDir,'quickshop.sqlite'));
db.exec(`
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, subcategory TEXT NOT NULL, seller TEXT NOT NULL, brand TEXT NOT NULL, price INTEGER NOT NULL, original INTEGER NOT NULL, discount INTEGER NOT NULL, color TEXT NOT NULL, colorIndex INTEGER NOT NULL, sizes TEXT NOT NULL, stock INTEGER NOT NULL, rating REAL NOT NULL, reviewCount INTEGER NOT NULL, delivery INTEGER NOT NULL, description TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS idx_category ON products(category,subcategory);
 CREATE INDEX IF NOT EXISTS idx_price ON products(price);
 CREATE TABLE IF NOT EXISTS cart(session TEXT, product INTEGER, quantity INTEGER NOT NULL, size TEXT NOT NULL DEFAULT '', PRIMARY KEY(session,product,size));
 CREATE TABLE IF NOT EXISTS cart_items(session TEXT, product INTEGER, quantity INTEGER NOT NULL, size TEXT NOT NULL DEFAULT '', color INTEGER NOT NULL, PRIMARY KEY(session,product,size,color));
 CREATE TABLE IF NOT EXISTS wishlist(session TEXT, product INTEGER, PRIMARY KEY(session,product));
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, session TEXT, created TEXT, status TEXT, payment TEXT, address TEXT, subtotal INTEGER, shipping INTEGER, discount INTEGER, total INTEGER, items TEXT);
 CREATE TABLE IF NOT EXISTS viewed(session TEXT, product INTEGER, viewed TEXT, PRIMARY KEY(session,product));
 CREATE TABLE IF NOT EXISTS demo_reviews(id INTEGER PRIMARY KEY, product INTEGER NOT NULL, reviewer TEXT NOT NULL, rating REAL NOT NULL, body TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS idx_reviews_product ON demo_reviews(product);
`);
if (!db.prepare('SELECT count(*) AS n FROM products').get().n) {
 const insert=db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
 db.exec('BEGIN');
 try {
  for (const p of generateProducts()) insert.run(p.id,p.name,p.category,p.subcategory,p.seller,p.brand,p.price,p.original,p.discount,p.color,p.colorIndex,JSON.stringify(p.sizes),p.stock,p.rating,p.reviewCount,p.delivery,p.description);
  db.exec('COMMIT');
 } catch(e) { db.exec('ROLLBACK'); throw e; }
}
if(!db.prepare('SELECT count(*) n FROM demo_reviews').get().n){
 const insert=db.prepare('INSERT INTO demo_reviews(product,reviewer,rating,body) VALUES(?,?,?,?)');
 const reviewers=['Alex M.','Jordan T.','Sam R.','Taylor K.','Casey L.','Morgan D.'];
 db.exec('BEGIN');
 try{
  for(const p of db.prepare('SELECT id,subcategory,color,rating FROM products').all()){
   const type=p.subcategory.toLowerCase();
   const notes=[
    `The ${p.color.toLowerCase()} finish on this ${type} looks lovely in person. The design feels well considered.`,
    `I chose this ${type} for everyday use. The details are practical and the demo delivery was on time.`,
    `The ${type} matches the description. I like the clean finish and would consider this collection again.`
   ];
   notes.forEach((note,i)=>insert.run(p.id,reviewers[(p.id+i)%reviewers.length],Math.max(1,Math.min(5,Math.round(p.rating)+(i===1?-1:0))),note));
  }
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
export const unpack=p=>p?{...p,sizes:JSON.parse(p.sizes),colors:[0,2,4].map(n=>{const index=(p.colorIndex+n)%colors.length;return {index,name:colors[index]};})}:null;
