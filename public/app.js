const paths={
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 heart:'<path d="M20.8 8.4c0 4.4-8.8 10-8.8 10S3.2 12.8 3.2 8.4a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
 cart:'<path d="M3 4h2l2.5 12h11l2-9H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-8 8-8s8 3 8 8"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>', right:'<path d="m9 5 7 7-7 7"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8Z"/>',
 truck:'<path d="M2 5h13v12H2z M15 9h4l3 4v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 shield:'<path d="m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z"/><path d="m8 12 3 3 5-6"/>',
 star:'<path d="m12 2 3 6.3 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.2l7-.9Z"/>',
 bag:'<path d="M4 8h16l-1 13H5z M8 9V6a4 4 0 0 1 8 0v3"/>',
 filter:'<path d="M3 6h18 M6 12h12 M9 18h6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||''}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+(n/100).toFixed(2);
const art=id=>'/art/'+id;
let meta,featured=[],state={cart:[],wishlist:[]},viewToken=0,searchTimer,toastTimer,activeParams=new URLSearchParams();
async function api(path,data){
 const r=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const v=await r.json();if(!r.ok)throw Error(v.error||'Request failed');return v;
}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);}
function go(route=''){location.hash=route?'#'+route:'#home';}
function catalog(params={}){const q=new URLSearchParams(params);go('catalog'+(q.size?'?'+q:''));}
function updateCounts(){
 const c=document.querySelector('#cartCount'),w=document.querySelector('#wishCount');
 if(c)c.textContent=state.cart.reduce((s,x)=>s+x.quantity,0);
 if(w)w.textContent=state.wishlist.length;
}
function header(){
 return `<div class="topbar"><div class="shell topinner"><span>${icon('truck')} Free demo shipping on orders over $75</span><span class="topright">Quickshop marketplace <i></i> Demo experience</span></div></div>
 <header><div class="shell head"><a class="brand" href="#home" aria-label="Quickshop home"><span class="brandmark">${icon('bag')}<b>ϟ</b></span>Quick<span>shop</span></a>
 <div class="searchwrap"><form id="searchForm" class="searchbox">${icon('search')}<input id="search" placeholder="Search products, brands and more" autocomplete="off" aria-label="Search products"><button>Search</button></form><div id="suggestions" class="suggestions" hidden></div></div>
 <div class="headactions"><button data-nav="orders" class="headaction">${icon('user')}<span>Orders</span></button><button data-nav="wishlist" class="headaction">${icon('heart')}<span>Saved <b id="wishCount">0</b></span></button><button data-nav="cart" class="headaction">${icon('cart')}<span>Cart <b id="cartCount">0</b></span></button></div></div>
 <nav class="nav"><div class="shell navinner"><button class="allcats" id="catToggle">${icon('grid')} All categories ${icon('chevron')}</button><a href="#home">Home</a><button data-cat="Phones & accessories">Electronics</button><button data-cat="Women’s fashion">Fashion</button><button data-cat="Home & kitchen">Home & living</button><button data-cat="Beauty & skincare">Beauty</button><button data-nav="catalog?sort=price_asc">Shop deals</button><span class="navend">${icon('shield')} Demo marketplace</span></div></nav>
 <div id="catMenu" class="catmenu shell" hidden>${meta.groups.map(g=>`<button data-cat="${esc(g.name)}">${esc(g.name)} ${icon('right')}</button>`).join('')}</div></header>`;
}
function footer(){return `<footer><div class="shell footgrid"><div><a class="brand footbrand" href="#home">Quick<span>shop</span></a><p>A curated marketplace for everyday discovery.</p></div><div><strong>Explore</strong><button data-nav="catalog">All products</button><button data-nav="wishlist">Saved items</button></div><div><strong>Shopping</strong><button data-nav="cart">Your cart</button><button data-nav="orders">Demo orders</button></div><div><strong>Demo information</strong><p>All prices, ratings, reviews, stock and transactions are fictional. No real payments are processed.</p></div></div><div class="shell footbottom">© Quickshop · Demonstration marketplace</div></footer>`;}
function card(p){
 const saved=state.wishlist.includes(p.id);
 return `<article class="product"><div class="productpic"><a href="#product/${p.id}"><img loading="lazy" src="${art(p.id)}" alt="${esc(p.subcategory)} illustration in ${esc(p.color)}"></a>
 <span class="discount">−${p.discount}%</span><button class="save ${saved?'saved':''}" data-save="${p.id}" aria-label="${saved?'Remove from':'Add to'} wishlist">${icon('heart')}</button></div>
 <div class="productbody"><div class="eyebrow">${esc(p.brand)} · ${esc(p.category)}</div><a class="pname" href="#product/${p.id}">${esc(p.name)}</a>
 <div class="rating">${icon('star','filled')} <b>${p.rating.toFixed(1)}</b> <span>(${p.reviewCount} demo)</span></div>
 <div class="prices"><strong>${money(p.price)}</strong><del>${money(p.original)}</del></div>
 <button class="add" data-add="${p.id}" ${p.stock?'':'disabled'}>${icon('cart')} ${p.stock?'Add to cart':'Out of stock'}</button></div></article>`;
}
function home(){
 const cats=[['Phones & accessories',2],['Computers & laptops',362],['TVs & electronics',722],['Women’s fashion',902],['Shoes & bags',1502],['Beauty & skincare',1802],['Furniture',2402],['Home appliances',6002]];
 return `<main class="shell home"><section class="promos"><div class="hero"><div class="herocopy"><span class="pill">${icon('bolt')} THE TECH EDIT</span><h1>Your everyday,<br><em>upgraded.</em></h1><p>Discover standout tech and smart essentials for a little less.</p><button class="primary" data-cat="TVs & electronics">Explore tech ${icon('right')}</button></div><img class="heroart" src="/hero.svg" alt="Illustrated orange headphones and smartphone"></div>
 <div class="sidepromo"><div><span class="sidekicker">CURATED COLLECTION</span><h2>The home edit</h2><button data-cat="Lighting & decorations">Explore collection ${icon('right')}</button></div><img src="/home.svg" alt="Illustrated table lamp"></div></section>
 <section class="section"><div class="sectionhead"><div><span class="kicker">BROWSE THE MARKET</span><h2>Shop by category</h2></div><button class="textlink" id="browseAll">All categories ${icon('right')}</button></div>
 <div class="catgrid">${cats.map(([name,id],i)=>`<button class="catcard" data-cat="${esc(name)}"><span class="catpic tone${i%4}"><img loading="lazy" src="${art(id)}" alt=""></span><b>${esc(name)}</b></button>`).join('')}</div></section>
 <section class="section"><div class="sectionhead"><div><span class="kicker orange">${icon('bolt')} CURATED SAVINGS</span><h2>Deals worth a look</h2></div><button class="textlink" data-nav="catalog?sort=popular">View all products ${icon('right')}</button></div>
 <div class="productgrid">${featured.slice(0,5).map(card).join('')}</div></section>
 <section class="section"><div class="sectionhead"><div><span class="kicker">MORE TO DISCOVER</span><h2>Everyday favorites</h2></div><button class="textlink" data-nav="catalog">Browse catalog ${icon('right')}</button></div><div class="productgrid">${featured.slice(5).map(card).join('')}</div></section>
 <div class="truststrip"><span>${icon('truck')} Demo delivery estimates</span><span>${icon('shield')} Simulated checkout</span><span>${icon('bag')} ${meta.count.toLocaleString()} catalog items</span></div></main>`;
}
function mount(content){document.querySelector('main')?.remove();document.querySelector('footer')?.remove();document.querySelector('#app').insertAdjacentHTML('beforeend',content+footer());updateCounts();}
async function listing(params,token){
 activeParams=new URLSearchParams(params);
 const q=activeParams;const data=await api('products?'+q);if(token!==viewToken)return;
 const title=q.get('category')|| (q.get('q')?'Search results':'Explore the catalog');
 const options=meta.groups.map(g=>`<option ${q.get('category')===g.name?'selected':''} value="${esc(g.name)}">${esc(g.name)}</option>`).join('');
 mount(`<main class="shell inner"><div class="crumb"><a href="#home">Home</a> / Catalog</div><div class="pagehead"><span class="kicker">QUICKSHOP MARKETPLACE</span><h1>${esc(title)}</h1><p>${data.total.toLocaleString()} demo products found</p></div>
 <div class="listing"><aside class="filters"><h3>${icon('filter')} Filters</h3><form id="filterForm"><label>Category<select name="category"><option value="">All categories</option>${options}</select></label>
 ${q.get('category')?`<label>Subcategory<select name="subcategory"><option value="">All subcategories</option>${(meta.groups.find(g=>g.name===q.get('category'))?.types||[]).map(t=>`<option ${q.get('subcategory')===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`:''}
 <label>Brand<input name="brand" placeholder="e.g. Aura" value="${esc(q.get('brand'))}"></label>
 <label>Minimum price<input name="min" type="number" min="0" step=".01" value="${esc(q.get('min'))}"></label><label>Maximum price<input name="max" type="number" min="0" step=".01" value="${esc(q.get('max'))}"></label>
 <label>Rating<select name="rating"><option value="">Any rating</option>${[4,4.5].map(v=>`<option value="${v}" ${q.get('rating')==v?'selected':''}>${v}+ stars</option>`).join('')}</select></label>
 <label class="check"><input type="checkbox" name="stock" value="1" ${q.get('stock')?'checked':''}> In stock only</label><button class="primary">Apply filters</button><button type="button" class="subtle" data-nav="catalog">Clear filters</button></form></aside>
 <div class="results"><div class="sortrow"><span>Showing ${data.items.length} of ${data.total.toLocaleString()}</span><label>Sort <select id="sort">${[['','Recommended'],['popular','Popularity'],['newest','Newest'],['price_asc','Price: low to high'],['price_desc','Price: high to low'],['rating','Top rated']].map(([v,t])=>`<option value="${v}" ${(q.get('sort')||'')===v?'selected':''}>${t}</option>`).join('')}</select></label></div>
 ${data.items.length?`<div class="productgrid resultgrid">${data.items.map(card).join('')}</div>`:'<div class="empty">No products match these filters. Try a broader search.</div>'}
 <div class="pagination"><button class="outline" data-page="${data.page-1}" ${data.page<=1?'disabled':''}>Previous</button><span>Page ${data.page} of ${Math.max(1,data.pages)}</span><button class="outline" data-page="${data.page+1}" ${data.page>=data.pages?'disabled':''}>Next</button></div></div></div></main>`);
}
async function detail(id,token){
 const p=await api('products/'+id,{});if(token!==viewToken)return;
 mount(`<main class="shell inner"><div class="crumb"><a href="#home">Home</a> / <button data-cat="${esc(p.category)}">${esc(p.category)}</button> / Product</div>
 <div class="detail"><div class="detailart"><img src="${art(p.id)}" alt="${esc(p.subcategory)} illustration"></div><div class="detailcopy">
 <span class="kicker">${esc(p.brand)} · DEMO PRODUCT</span><h1>${esc(p.name)}</h1>
 <div class="rating">${icon('star','filled')} <b>${p.rating.toFixed(1)}</b> <span>· ${p.reviewCount} demo ratings</span></div>
 <div class="prices bigprice"><strong>${money(p.price)}</strong><del>${money(p.original)}</del><span class="discount inline">−${p.discount}%</span></div>
 <p>${esc(p.description)}</p><p class="stock">${p.stock? p.stock+' units in demo stock':'Out of demo stock'}</p>
 <label>Available color<select id="detailColor" data-product="${p.id}">${p.colors.map(c=>`<option value="${c.index}">${esc(c.name)}</option>`).join('')}</select></label>
 ${p.sizes.length?`<label>Size <select id="detailSize">${p.sizes.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label>`:''}
 <div class="detailactions"><button class="primary" data-add="${p.id}" ${p.stock?'':'disabled'}>${icon('cart')} Add to cart</button><button class="outline" data-buy="${p.id}" ${p.stock?'':'disabled'}>Buy now</button><button class="outline" data-save="${p.id}">${icon('heart')} ${state.wishlist.includes(p.id)?'Saved':'Save'}</button></div>
 <div class="sellerbox"><b>Sold by</b> <button data-seller="${esc(p.seller)}">${esc(p.seller)}</button><p>${icon('truck')} Estimated demo delivery in ${p.delivery}–${p.delivery+2} days</p></div></div></div>
 <section class="section"><div class="sectionhead"><div><span class="kicker">DEMONSTRATION ONLY</span><h2>Sample reviews</h2></div></div>
 ${p.reviews.map(r=>`<div class="review"><b>${icon('star','filled')} ${r.rating.toFixed(1)} · ${esc(r.reviewer)}</b><p>${esc(r.body)}</p><small>Demonstration review · fictional</small></div>`).join('')}</section><div id="related"></div></main>`);
 const [related,viewed]=await Promise.all([api('products?'+new URLSearchParams({subcategory:p.subcategory})),api('viewed')]);
 const recent=await Promise.all(viewed.filter(x=>x!==p.id).slice(0,5).map(x=>api('products/'+x)));
 if(token!==viewToken)return;
 const section=(title,items)=>items.length?`<section class="section"><div class="sectionhead"><h2>${title}</h2></div><div class="productgrid">${items.map(card).join('')}</div></section>`:'';
 document.querySelector('#related').innerHTML=section('Related products',related.items.filter(x=>x.id!==p.id).slice(0,5))+section('Recently viewed',recent);
}
async function saved(token){
 const products=await Promise.all(state.wishlist.map(id=>api('products/'+id)));if(token!==viewToken)return;
 mount(`<main class="shell inner"><div class="pagehead"><span class="kicker">YOUR COLLECTION</span><h1>Saved items</h1></div>
 ${products.length?`<div class="productgrid">${products.map(card).join('')}</div>`:empty('Your saved collection is empty.')}</main>`);
}
function empty(message){return `<div class="empty"><h3>${esc(message)}</h3><button class="primary" data-nav="catalog">Explore products</button></div>`;}
function totals(q){return `<div class="totals"><p><span>Subtotal</span><b>${money(q.subtotal)}</b></p><p><span>Demo discount</span><b>−${money(q.discount)}</b></p><p><span>Delivery</span><b>${money(q.shipping)}</b></p><p class="total"><span>Total</span><b>${money(q.total)}</b></p></div>`;}
async function cartView(token){
 const q=await api('quote',{});if(token!==viewToken)return;
 mount(`<main class="shell inner"><div class="pagehead"><span class="kicker">SHOPPING BAG</span><h1>Your cart</h1></div>
 ${q.items.length?`<div class="checkoutgrid"><div class="cartlist">${q.items.map(r=>`<div class="cartrow"><img src="${art(r.product.id)}" alt=""><div><a class="pname" href="#product/${r.product.id}">${esc(r.product.name)}</a><p>${esc(r.size)} · ${money(r.product.price)}</p>
 <small>${esc(r.colorName)}</small><div class="qty"><button data-qty="-1" data-id="${r.product.id}" data-color="${r.color}" data-size="${esc(r.size)}" data-count="${r.quantity}">−</button><b>${r.quantity}</b><button data-qty="1" data-id="${r.product.id}" data-color="${r.color}" data-size="${esc(r.size)}" data-count="${r.quantity}">+</button></div></div><b>${money(r.product.price*r.quantity)}</b></div>`).join('')}</div>
 <aside class="summary"><h3>Order summary</h3>${totals(q)}<button class="primary full" data-nav="checkout">Demo checkout ${icon('right')}</button><small>All amounts are fictional.</small></aside></div>`:empty('Your cart is empty.')}</main>`);
}
async function checkout(token){
 const q=await api('quote',{});if(token!==viewToken)return;
 if(!q.items.length){mount(`<main class="shell inner">${empty('Your cart is empty.')}</main>`);return;}
 mount(`<main class="shell inner"><div class="pagehead"><span class="kicker">SIMULATED TRANSACTION</span><h1>Demo checkout</h1><p>No real payment will be collected. Use fictional delivery details.</p></div>
 <div class="checkoutgrid"><form id="checkoutForm" class="formpanel"><h3>Delivery details</h3><label>Demo name<input name="name" required maxlength="100" placeholder="Alex Morgan"></label>
 <label>Demo address<textarea name="address" required maxlength="300" placeholder="123 Example Street"></textarea></label>
 <label>Delivery method<select name="method"><option value="standard">Standard delivery</option><option value="express">Express · $14.99</option></select></label>
 <label>Simulated payment<select name="payment"><option>card demo</option><option>mobile money demo</option><option>cash on delivery demo</option></select></label>
 <label>Demo coupon (optional)<input name="code" placeholder="DEMO10"></label><button class="primary">Place demo order</button></form>
 <aside class="summary"><h3>Order summary</h3><div id="quoteTotals">${totals(q)}</div><small>Final totals are calculated by the demo server.</small></aside></div></main>`);
}
async function orders(token){
 const list=await api('orders');if(token!==viewToken)return;
 mount(`<main class="shell inner"><div class="pagehead"><span class="kicker">DEMO ACTIVITY</span><h1>Order history</h1></div>
 ${list.length?list.map(o=>`<div class="review"><h3>${esc(o.id)}</h3><p>${esc(o.status)} · ${esc(o.payment)} · ${money(o.total)}</p><small>${esc(new Date(o.created).toLocaleString())}</small><p>${o.items.map(r=>esc(r.product.name)+' × '+r.quantity).join('<br>')}</p></div>`).join(''):empty('No demo orders yet.')}</main>`);
}
async function render(){
 const token=++viewToken;document.querySelector('#catMenu').hidden=true;document.querySelector('#suggestions').hidden=true;
 const route=location.hash.slice(1)||'home';window.scrollTo(0,0);
 try{
  if(route==='home')mount(home());
  else if(route.startsWith('catalog'))await listing(route.split('?')[1]||'',token);
  else if(route.startsWith('product/'))await detail(route.split('/')[1],token);
  else if(route==='wishlist')await saved(token);
  else if(route==='cart')await cartView(token);
  else if(route==='checkout')await checkout(token);
  else if(route==='orders')await orders(token);
  else mount(`<main class="shell inner">${empty('Page not found.')}</main>`);
 }catch(e){if(token===viewToken)mount(`<main class="shell inner"><div class="empty">${esc(e.message)} <button class="outline" data-nav="home">Home</button></div></main>`);}
}
async function addItem(id,size,color){
 try{const result=await api('cart',{id,size,color});state.cart=result.cart;updateCounts();toast('Added to your demo cart');return true;}
 catch(e){toast(e.message);return false;}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='catToggle'){const menu=document.querySelector('#catMenu');menu.hidden=!menu.hidden;return;}
 if(b.id==='browseAll'){document.querySelector('#catMenu').hidden=false;window.scrollTo(0,0);return;}
 if(b.dataset.cat!==undefined){catalog({category:b.dataset.cat});return;}
 if(b.dataset.seller!==undefined){catalog({seller:b.dataset.seller});return;}
 if(b.dataset.nav!==undefined){go(b.dataset.nav);return;}
 if(b.dataset.save){try{const r=await api('wishlist',{id:Number(b.dataset.save)});state.wishlist=r.wishlist;updateCounts();b.classList.toggle('saved',state.wishlist.includes(Number(b.dataset.save)));toast(state.wishlist.includes(Number(b.dataset.save))?'Saved to wishlist':'Removed from wishlist');if(location.hash==='#wishlist')render();}catch(err){toast(err.message);}return;}
 if(b.dataset.add||b.dataset.buy){
  const buy=Boolean(b.dataset.buy);const id=Number(b.dataset.add||b.dataset.buy);const detailMatch=Number(document.querySelector('#detailColor')?.dataset.product)===id;let size=detailMatch?document.querySelector('#detailSize')?.value:undefined;
  if(!size){try{const p=await api('products/'+id);if(p.sizes.length){
   const dialog=document.createElement('dialog');dialog.innerHTML=`<form method="dialog"><h3>Choose a size</h3><label>Size<select>${p.sizes.map(s=>`<option>${esc(s)}</option>`).join('')}</select></label><div class="detailactions"><button value="cancel" class="outline">Cancel</button><button value="add" class="primary">Add to cart</button></div></form>`;
   document.body.append(dialog);dialog.showModal();dialog.addEventListener('close',async()=>{if(dialog.returnValue==='add'){const ok=await addItem(id,dialog.querySelector('select').value);if(ok&&buy)go('checkout');}dialog.remove();});return;
  }}catch(err){toast(err.message);return;}}
  const color=detailMatch?document.querySelector('#detailColor')?.value:undefined;
  const ok=await addItem(id,size||'',color===undefined?undefined:Number(color));if(ok&&buy)go('checkout');return;
 }
 if(b.dataset.page){const q=new URLSearchParams(activeParams);q.set('page',b.dataset.page);go('catalog?'+q);return;}
 if(b.dataset.qty){try{const r=await api('cart',{id:Number(b.dataset.id),size:b.dataset.size,color:Number(b.dataset.color),replace:true,quantity:Number(b.dataset.count)+Number(b.dataset.qty)});state.cart=r.cart;render();}catch(err){toast(err.message);}return;}
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='searchForm'){e.preventDefault();const q=document.querySelector('#search').value.trim();catalog(q?{q}:{});return;}
 if(e.target.id==='filterForm'){e.preventDefault();const q=new URLSearchParams();for(const [k,v] of new FormData(e.target))if(v)q.set(k,v);if(activeParams.get('q'))q.set('q',activeParams.get('q'));catalog(Object.fromEntries(q));return;}
 if(e.target.id==='checkoutForm'){
  e.preventDefault();const form=e.target;const b=Object.fromEntries(new FormData(form));b.code=b.code.trim().toUpperCase();
  try{const r=await api('checkout',b);state.cart=[];updateCounts();mount(`<main class="shell inner"><div class="empty success">${icon('shield')}<h1>Demo order confirmed</h1><p>Order ${esc(r.id)} · ${money(r.total)}</p><p>No real payment was processed.</p><button class="primary" data-nav="orders">View order history</button></div></main>`);}catch(err){toast(err.message);}return;
 }
});
document.addEventListener('change',async e=>{
 if(e.target.id==='detailColor'){document.querySelector('.detailart img').src=art(e.target.dataset.product)+'?color='+e.target.value;}
 if(e.target.id==='sort'){const q=new URLSearchParams(activeParams);q.set('sort',e.target.value);q.delete('page');go('catalog?'+q);}
 if(e.target.closest('#checkoutForm')){const b=Object.fromEntries(new FormData(document.querySelector('#checkoutForm')));b.code=b.code.trim().toUpperCase();try{const q=await api('quote',b);document.querySelector('#quoteTotals').innerHTML=totals(q);}catch(err){toast(err.message);}}
});
document.addEventListener('input',e=>{
 if(e.target.id!=='search')return;clearTimeout(searchTimer);const value=e.target.value.trim();const box=document.querySelector('#suggestions');
 if(value.length<2){box.hidden=true;return;}
 searchTimer=setTimeout(async()=>{try{const r=await api('products?q='+encodeURIComponent(value));if(document.querySelector('#search').value.trim()!==value)return;
 box.innerHTML=r.items.slice(0,5).map(p=>`<a href="#product/${p.id}"><img src="${art(p.id)}" alt="">${esc(p.name)}</a>`).join('')||'<p>No matching products</p>';box.hidden=false;
 }catch{box.hidden=true;}},200);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelector('#suggestions').hidden=true;document.querySelector('#catMenu').hidden=true;}});
window.addEventListener('hashchange',render);
try{
 [meta,featured,state]=await Promise.all([api('meta'),api('featured'),api('state')]);
 document.querySelector('#app').innerHTML=header();render();
}catch(e){document.querySelector('#app').textContent='Unable to load Quickshop. Please refresh.';}
