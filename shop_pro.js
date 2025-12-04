/*
shop-pro.js
Simple single-file Node.js + Express e-commerce demo (frontend + backend)

How to use:
1. Save this file as `shop-pro.js` in an empty folder.
2. Open a terminal in that folder and run:
   npm init -y
   npm install express
3. Start the app:
   node shop-pro.js
4. Open http://localhost:3000 in your browser.

This single file will create a small JSON database file `db.json` in the same folder on first run.
It exposes a minimal REST API and serves an all-in-one HTML page (frontend) you can push to GitHub.

Note: This is intended as a simple demo. For production, split into multiple files, add authentication,
use a real database, and sanitize inputs.
*/

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize DB if missing
function initDB() {
  if (!fs.existsSync(DB_FILE)) {
    const sample = {
      products: [
        { id: 1, title: 'Wireless Headphones', price: 1299, image: '', description: 'Comfortable over-ear wireless headphones.' },
        { id: 2, title: 'Smart Watch', price: 2399, image: '', description: 'Track fitness and notifications.' },
        { id: 3, title: 'Portable Charger', price: 899, image: '', description: '10,000 mAh power bank.' }
      ],
      cart: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(sample, null, 2));
    console.log('Created db.json with sample products');
  }
}

function readDB() {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed reading DB:', e);
    return { products: [], cart: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

initDB();

// Serve frontend
app.get('/', (req, res) => {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Shop-Pro</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;margin:0;padding:0;background:#f6f7fb}
    header{background:#0b74de;color:white;padding:16px 24px}
    .container{max-width:1000px;margin:20px auto;padding:0 16px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
    .card{background:white;padding:12px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.08)}
    .card img{width:100%;height:140px;object-fit:cover;border-radius:6px}
    .btn{display:inline-block;padding:8px 12px;border-radius:6px;border:0;cursor:pointer}
    .btn-primary{background:#0b74de;color:white}
    .btn-ghost{background:transparent;border:1px solid #ddd}
    form .row{display:flex;gap:8px}
    footer{padding:24px;text-align:center;color:#666}
    .topbar{display:flex;justify-content:space-between;align-items:center}
  </style>
</head>
<body>
  <header>
    <div class="container topbar">
      <h1 style="margin:0;font-size:20px">Shop-Pro</h1>
      <div>
        <button id="view-cart" class="btn btn-ghost">Cart (<span id="cart-count">0</span>)</button>
      </div>
    </div>
  </header>

  <main class="container">
    <section>
      <h2>Products</h2>
      <div id="products" class="grid"></div>
    </section>

    <section style="margin-top:28px">
      <h2>Add Product (Admin)</h2>
      <form id="add-product-form" class="card">
        <div style="display:flex;gap:8px;flex-direction:column">
          <input name="title" placeholder="Title" required />
          <input name="price" placeholder="Price (INR)" type="number" required />
          <input name="image" placeholder="Image URL (optional)" />
          <textarea name="description" placeholder="Short description"></textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">Add Product</button>
          </div>
        </div>
      </form>
    </section>

    <section id="cart-modal" style="display:none;margin-top:28px">
      <h2>Cart</h2>
      <div id="cart-items"></div>
      <div style="margin-top:12px">
        <strong>Total: ₹<span id="cart-total">0</span></strong>
        <div style="margin-top:8px">
          <button id="checkout" class="btn btn-primary">Checkout</button>
          <button id="close-cart" class="btn btn-ghost">Close</button>
        </div>
      </div>
    </section>
  </main>

  <footer>
    © Shop-Pro - Demo Store
  </footer>

<script>
async function fetchJSON(url, opts){
  const res = await fetch(url, opts);
  if(!res.ok){
    const txt = await res.text();
    throw new Error(txt || res.statusText);
  }
  return res.json();
}

async function loadProducts(){
  const products = await fetchJSON('/api/products');
  const container = document.getElementById('products');
  container.innerHTML = '';
  products.forEach(p => {
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <div style="height:140px;overflow:hidden;margin-bottom:8px">
        <img src="${p.image || 'https://via.placeholder.com/400x200?text=Shop-Pro'}" alt="${p.title}" />
      </div>
      <h3 style="margin:0">${p.title}</h3>
      <p style="margin:6px 0">${p.description || ''}</p>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>₹${p.price}</strong>
        <div>
          <button class="btn btn-primary" onclick="addToCart(${p.id})">Add</button>
        </div>
      </div>
    `;
    container.appendChild(div);
  });
}

async function addToCart(productId){
  await fetchJSON('/api/cart', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({productId})});
  updateCartCount();
  alert('Added to cart');
}

async function updateCartCount(){
  const cart = await fetchJSON('/api/cart');
  document.getElementById('cart-count').innerText = cart.reduce((s,i)=>s+i.quantity,0);
}

async function openCart(){
  const cart = await fetchJSON('/api/cart');
  const el = document.getElementById('cart-modal');
  const itemsEl = document.getElementById('cart-items');
  itemsEl.innerHTML = '';
  let total = 0;
  cart.forEach(item => {
    total += item.product.price * item.quantity;
    const row = document.createElement('div');
    row.className = 'card';
    row.style.display = 'flex';
    row.style.justifyContent = 'space-between';
    row.style.alignItems = 'center';
    row.style.marginBottom = '8px';
    row.innerHTML = `
      <div>
        <strong>${item.product.title}</strong><br>
        ₹${item.product.price} x ${item.quantity}
      </div>
      <div>
        <button class="btn btn-ghost" onclick="removeFromCart(${item.product.id})">Remove</button>
      </div>
    `;
    itemsEl.appendChild(row);
  });
  document.getElementById('cart-total').innerText = total;
  el.style.display = 'block';
}

async function removeFromCart(productId){
  await fetchJSON('/api/cart/' + productId, {method:'DELETE'});
  openCart();
  updateCartCount();
}

async function checkout(){
  await fetchJSON('/api/checkout', {method:'POST'});
  alert('Order placed — thank you!');
  document.getElementById('cart-modal').style.display = 'none';
  updateCartCount();
}

// Add product form
document.getElementById('add-product-form').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = { title: fd.get('title'), price: Number(fd.get('price')), image: fd.get('image'), description: fd.get('description') };
  await fetchJSON('/api/products', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  e.target.reset();
  loadProducts();
});

// Buttons
document.getElementById('view-cart').addEventListener('click', ()=>{
  openCart();
});

document.getElementById('close-cart').addEventListener('click', ()=>{
  document.getElementById('cart-modal').style.display = 'none';
});

document.getElementById('checkout').addEventListener('click', ()=>{
  checkout();
});

// Boot
loadProducts();
updateCartCount();
</script>
</body>
</html>`;
  res.send(html);
});

// API: products
app.get('/api/products', (req, res) => {
  const db = readDB();
  res.json(db.products);
});

app.post('/api/products', (req, res) => {
  const { title, price, image, description } = req.body;
  if (!title || !price) return res.status(400).send('title and price required');
  const db = readDB();
  const id = db.products.reduce((m,p)=>Math.max(m,p.id||0),0)+1;
  const prod = { id, title, price: Number(price), image: image||'', description: description||'' };
  db.products.push(prod);
  writeDB(db);
  res.json(prod);
});

// API: cart
app.get('/api/cart', (req, res) => {
  const db = readDB();
  // return cart with product details
  const items = db.cart.map(ci => {
    const product = db.products.find(p => p.id === ci.productId);
    return { product, quantity: ci.quantity };
  });
  res.json(items);
});

app.post('/api/cart', (req, res) => {
  const { productId } = req.body;
  if (!productId) return res.status(400).send('productId required');
  const db = readDB();
  const product = db.products.find(p => p.id === Number(productId));
  if (!product) return res.status(404).send('product not found');
  const item = db.cart.find(c => c.productId === product.id);
  if (item) item.quantity += 1; else db.cart.push({ productId: product.id, quantity: 1 });
  writeDB(db);
  res.json({ ok: true });
});

app.delete('/api/cart/:productId', (req, res) => {
  const pid = Number(req.params.productId);
  const db = readDB();
  db.cart = db.cart.filter(c => c.productId !== pid);
  writeDB(db);
  res.json({ ok: true });
});

app.post('/api/checkout', (req, res) => {
  const db = readDB();
  // In real app, process payment & orders. Here we clear the cart and pretend order placed.
  db.cart = [];
  writeDB(db);
  res.json({ ok: true, message: 'order placed' });
});

// Start
app.listen(PORT, () => {
  console.log(`Shop-Pro running on http://localhost:${PORT}`);
});
