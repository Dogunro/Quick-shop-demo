import {db} from './db.js';
console.log('Catalog products:',db.prepare('SELECT count(*) AS n FROM products').get().n);
