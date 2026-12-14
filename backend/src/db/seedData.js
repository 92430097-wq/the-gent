/**
 * Sample data inserted the first time the server starts on an empty database.
 * Image URLs point to Unsplash; if one ever breaks, the frontend shows a
 * styled placeholder instead of a broken image.
 */

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;

export const categories = [
  { name: 'Shirts', description: 'Dress shirts, casual shirts and polos for every occasion.' },
  { name: 'Pants', description: 'Chinos, jeans and tailored trousers with a sharp fit.' },
  { name: 'Jackets', description: 'Blazers, leather jackets and coats for layering in style.' },
  { name: 'Shoes', description: 'Leather boots, loafers and sneakers built to last.' },
  { name: 'Accessories', description: 'Watches, belts, wallets and the finishing touches.' },
];

// `category` refers to a category name above; it is resolved to an id when seeding.
export const products = [
  // ----- Shirts -----
  {
    name: 'Classic Oxford Shirt',
    description: 'A timeless button-down Oxford shirt in soft breathable cotton. Perfect for the office or a smart-casual weekend.',
    price: 49.99, stock: 40, sizes: 'S,M,L,XL', category: 'Shirts',
    image_url: img('photo-1602810318383-e386cc2a3ccf'),
  },
  {
    name: 'Linen Summer Shirt',
    description: 'Lightweight beige linen shirt with a relaxed fit that keeps you cool on warm days.',
    price: 44.5, stock: 25, sizes: 'S,M,L,XL', category: 'Shirts',
    image_url: img('photo-1596755094514-f87e34085b2c'),
  },
  {
    name: 'Slim Fit Polo',
    description: 'Piqué cotton polo in deep brown with a slim modern cut and ribbed collar.',
    price: 34.99, stock: 3, sizes: 'S,M,L', category: 'Shirts',
    image_url: img('photo-1586363104862-3a5e2ab60d99'),
  },

  // ----- Pants -----
  {
    name: 'Tailored Chino Pants',
    description: 'Stretch cotton chinos in sand beige. Tailored through the leg for a clean silhouette.',
    price: 59.0, stock: 30, sizes: '30,32,34,36', category: 'Pants',
    image_url: img('photo-1473966968600-fa801b869a1a'),
  },
  {
    name: 'Dark Wash Denim Jeans',
    description: 'Straight-leg selvedge denim in a rich dark wash that ages beautifully.',
    price: 69.99, stock: 22, sizes: '30,32,34,36', category: 'Pants',
    image_url: img('photo-1542272604-787c3835535d'),
  },
  {
    name: 'Wool Dress Trousers',
    description: 'Fine wool trousers with a pressed crease. Pair with a blazer for formal events.',
    price: 89.0, stock: 12, sizes: '30,32,34,36', category: 'Pants',
    image_url: img('photo-1594938298603-c8148c4dae35'),
  },

  // ----- Jackets -----
  {
    name: 'Brown Leather Jacket',
    description: 'Genuine leather biker jacket in cognac brown with a quilted lining.',
    price: 199.0, stock: 8, sizes: 'M,L,XL', category: 'Jackets',
    image_url: img('photo-1551028719-00167b16eac5'),
  },
  {
    name: 'Camel Wool Overcoat',
    description: 'Double-breasted overcoat in camel wool blend. A winter essential.',
    price: 229.0, stock: 6, sizes: 'M,L,XL', category: 'Jackets',
    image_url: img('photo-1539533018447-63fcce2678e3'),
  },
  {
    name: 'Tweed Blazer',
    description: 'Heritage tweed blazer with elbow patches and a structured shoulder.',
    price: 149.0, stock: 10, sizes: 'S,M,L,XL', category: 'Jackets',
    image_url: img('photo-1507679799987-c73779587ccf'),
  },

  // ----- Shoes -----
  {
    name: 'Chelsea Leather Boots',
    description: 'Hand-finished suede Chelsea boots with elastic side panels and a durable sole.',
    price: 139.0, stock: 15, sizes: '40,41,42,43,44', category: 'Shoes',
    image_url: img('photo-1638247025967-b4e38f787b76'),
  },
  {
    name: 'Penny Loafers',
    description: 'Polished brown leather loafers. Effortless with chinos or suit trousers.',
    price: 119.0, stock: 2, sizes: '40,41,42,43,44', category: 'Shoes',
    image_url: img('photo-1614252235316-8c857d38b5f4'),
  },
  {
    name: 'Minimal White Sneakers',
    description: 'Clean leather sneakers with a cushioned insole for all-day comfort.',
    price: 89.99, stock: 35, sizes: '40,41,42,43,44,45', category: 'Shoes',
    image_url: img('photo-1549298916-b41d501d3772'),
  },

  // ----- Accessories -----
  {
    name: 'Leather Strap Watch',
    description: 'Minimalist analog watch with a brown leather strap and gold-tone case.',
    price: 159.0, stock: 9, sizes: '', category: 'Accessories',
    image_url: img('photo-1524592094714-0f0654e20314'),
  },
  {
    name: 'Full-Grain Leather Belt',
    description: 'Durable full-grain leather belt with a brushed brass buckle.',
    price: 39.0, stock: 50, sizes: '32,34,36,38', category: 'Accessories',
    image_url: img('photo-1624222247344-550fb60583dc'),
  },
  {
    name: 'Bifold Leather Wallet',
    description: 'Slim bifold wallet with six card slots, crafted from vegetable-tanned leather.',
    price: 45.0, stock: 0, sizes: '', category: 'Accessories',
    image_url: img('photo-1627123424574-724758594e93'),
  },
];
