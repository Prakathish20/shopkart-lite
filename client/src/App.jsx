import { useEffect, useState } from 'react';
import { api } from './api.js';

const saved = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export default function App() {
  const [view, setView] = useState('shop');
  const [auth, setAuth] = useState(saved('auth', null)); // { token, user }
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({}); // { productId: qty }
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [item, setItem] = useState({ name: '', price: '', image: '' });
  const [isRegister, setIsRegister] = useState(false);
  const token = auth?.token;
  const isAdmin = auth?.user.role === 'admin';

  const run = async (fn) => { try { setMsg(''); await fn(); } catch (e) { setMsg(e.message); } };
  const loadProducts = () => run(async () => setProducts(await api('/products')));
  useEffect(() => { loadProducts(); }, []);
  useEffect(() => { localStorage.setItem('auth', JSON.stringify(auth)); }, [auth]);

  const submitAuth = (e) => { e.preventDefault(); run(async () => {
    setAuth(await api(isRegister ? '/register' : '/login', { method: 'POST', body: form }));
    setView('shop');
  }); };
  const addProduct = (e) => { e.preventDefault(); run(async () => {
    await api('/products', { method: 'POST', token, body: { ...item, price: Number(item.price) } });
    setItem({ name: '', price: '', image: '' }); loadProducts();
  }); };
  const removeProduct = (id) => run(async () => { await api('/products/' + id, { method: 'DELETE', token }); loadProducts(); });
  const add = (id, n = 1) => setCart((c) => { const q = (c[id] || 0) + n; const x = { ...c }; q > 0 ? (x[id] = q) : delete x[id]; return x; });
  const lines = products.filter((p) => cart[p._id]);
  const total = lines.reduce((s, p) => s + p.price * cart[p._id], 0);
  const placeOrder = () => run(async () => {
    if (!token) { setView('login'); throw new Error('Login to place your order'); }
    await api('/orders', { method: 'POST', token, body: { items: lines.map((p) => ({ product: p._id, qty: cart[p._id] })) } });
    setCart({}); setMsg('Order placed'); openOrders();
  });
  const openOrders = () => run(async () => { setOrders(await api('/orders/mine', { token })); setView('orders'); });
  const logout = () => { setAuth(null); setOrders([]); setView('shop'); };

  return (
    <div className="app">
      <header>
        <h1 onClick={() => setView('shop')}>ShopKart Lite</h1>
        <nav>
          <button onClick={() => setView('shop')}>Shop</button>
          <button onClick={() => setView('cart')}>Cart ({Object.keys(cart).length})</button>
          {token && <button onClick={openOrders}>My orders</button>}
          {isAdmin && <button onClick={() => setView('admin')}>Admin</button>}
          {token ? <button onClick={logout}>Logout ({auth.user.name})</button> : <button onClick={() => setView('login')}>Login</button>}
        </nav>
      </header>
      {msg && <p className="msg">{msg}</p>}

      {view === 'shop' && (products.length ? <div className="grid">
        {products.map((p) => (
          <div className="card" key={p._id}>
            {p.image && <img src={p.image} alt={p.name} />}
            <h3>{p.name}</h3><p className="price">₹{p.price}</p>
            <button onClick={() => add(p._id)}>Add to cart</button>
            {isAdmin && <button className="ghost" onClick={() => removeProduct(p._id)}>Delete</button>}
          </div>))}
      </div> : <p>No products yet. Login as admin and add some from the Admin tab.</p>)}

      {view === 'cart' && (lines.length ? <div>
        {lines.map((p) => (
          <div className="row" key={p._id}>
            <span>{p.name} × {cart[p._id]}</span><span>₹{p.price * cart[p._id]}</span>
            <span><button onClick={() => add(p._id, -1)}>−</button><button onClick={() => add(p._id)}>+</button></span>
          </div>))}
        <h3>Total: ₹{total}</h3>
        <button onClick={placeOrder}>Place order</button>
      </div> : <p>Your cart is empty.</p>)}

      {view === 'orders' && (orders.length ? orders.map((o) => (
        <div className="row" key={o._id}>
          <span>{new Date(o.createdAt).toLocaleString()}</span>
          <span>{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</span><b>₹{o.total}</b>
        </div>)) : <p>No orders yet.</p>)}

      {view === 'login' && (
        <form onSubmit={submitAuth}>
          <h2>{isRegister ? 'Create account' : 'Login'}</h2>
          {isRegister && <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
          <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button>{isRegister ? 'Register' : 'Login'}</button>
          <button type="button" className="ghost" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'I already have an account' : 'Create an account'}
          </button>
        </form>)}

      {view === 'admin' && isAdmin && (
        <form onSubmit={addProduct}>
          <h2>Add product</h2>
          <input placeholder="Name" value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} required />
          <input placeholder="Price" type="number" value={item.price} onChange={(e) => setItem({ ...item, price: e.target.value })} required />
          <input placeholder="Image URL (optional)" value={item.image} onChange={(e) => setItem({ ...item, image: e.target.value })} />
          <button>Add product</button>
        </form>)}
    </div>
  );
}
