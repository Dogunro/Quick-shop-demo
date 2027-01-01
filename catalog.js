export const groups = [
  ['Phones & accessories', ['Smartphone','Wireless earbuds','Power bank','Phone case','Charging stand']],
  ['Computers & laptops', ['Laptop','Wireless mouse','Mechanical keyboard','Monitor','USB hub']],
  ['TVs & electronics', ['Smart TV','Bluetooth speaker','Headphones','Digital camera','Game controller']],
  ['Women’s fashion', ['Knit sweater','Blouse','Midi dress','Denim jacket','Tote bag']],
  ['Men’s fashion', ['Oxford shirt','Hoodie','Chinos','Polo shirt','Bomber jacket']],
  ['Shoes & bags', ['Sneakers','Leather boots','Crossbody bag','Backpack','Loafers']],
  ['Beauty & skincare', ['Face serum','Moisturizer','Lip tint','Sunscreen','Hair oil']],
  ['Home & kitchen', ['Ceramic mug','Cookware pot','Cutting board','Dinner set','Storage jar']],
  ['Furniture', ['Lounge chair','Side table','Sofa','Bookshelf','Desk chair']],
  ['Groceries & beverages', ['Coffee beans','Green tea','Granola','Orange juice','Olive oil']],
  ['Baby products', ['Baby blanket','Feeding bottle','Baby bib','Soft rattle','Baby carrier']],
  ['Toys & games', ['Building blocks','Board game','Puzzle set','Plush bear','Toy car']],
  ['Sports & fitness', ['Dumbbells','Yoga mat','Water bottle','Resistance bands','Fitness watch']],
  ['Automotive accessories', ['Car charger','Dashboard holder','Car vacuum','Seat cushion','Boot organizer']],
  ['Books & stationery', ['Notebook','Fountain pen','Planner','Art sketchbook','Desk journal']],
  ['Pet supplies', ['Pet bed','Pet bowl','Pet harness','Chew toy','Grooming brush']],
  ['Tools & hardware', ['Tool kit','Cordless drill','Measuring tape','Work gloves','Screwdriver set']],
  ['Lighting & decorations', ['Table lamp','Pendant light','Wall clock','Candle','Decor vase']],
  ['Travel accessories', ['Suitcase','Travel pouch','Neck pillow','Luggage organizer','Passport cover']],
  ['Garden supplies', ['Watering can','Plant pot','Garden gloves','Pruning shears','Seed kit']],
  ['Home appliances', ['Air fryer','Blender','Coffee maker','Electric kettle','Toaster']]
];
const series = ['Aura','Vista','Nova','Studio','Atlas','Forma','Haven','Pulse','Bloom','Terra','Metro','Solace'];
export const colors = ['Midnight','Sand','Slate','Terracotta','Ivory','Forest','Cobalt','Rose'];
const finishes = ['Essential','Plus','Signature','Select','Pro'];
export const palette = ['#24354d','#caa77d','#657789','#c56b48','#e0d7c4','#49735b','#426bb5','#be8190'];
const sellers = ['Northline Supply','Copper & Co.','Urban Circuit','Haven House','Fieldcraft Goods','Everyday Atelier','Brightwell Retail','Atlas Mercantile','Oakline Studio','Coast & Carry','Wellform Market','Juniper Trading'];
export function generateProducts() {
  let id = 0;
  const out = [];
  groups.forEach(([category, types], ci) => types.forEach((type, ti) => {
    for (let n=0;n<60;n++) {
      id++;
      const color = (n+ti+ci)%colors.length;
      const base = [38,55,42,24,27,34,12,10,75,8,15,12,18,16,7,12,24,20,25,12,35][ci];
      const price = Math.round((base*(1+ti*.19)+n*.73)*100);
      const discount = [10,15,20,25,30][(n+ti)%5];
      const name = `${series[n%12]} ${type} ${finishes[Math.floor(n/12)]}`;
      out.push({id, name, category, subcategory:type, seller:sellers[(ci+ti+n)%sellers.length],
        brand:series[n%12], price, original:Math.round(price/(1-discount/100)), discount,
        color:colors[color], colorIndex:color, sizes:[3,4,5,10,12].includes(ci)?['S','M','L','XL']:[],
        stock: n%17===0?0:8+(id*13)%140, rating: 3.8+((id*7)%13)/10,
        reviewCount: 12+(id*23)%480, delivery: 2+id%5,
        description:`The ${name} brings thoughtful design to everyday use. Finished in ${colors[color].toLowerCase()}, this ${type.toLowerCase()} is part of the ${series[n%12]} collection. Carefully selected materials and a practical design make it a versatile choice.`
      });
    }
  }));
  return out;
}
