require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const connect = require('./db');
const { User, Product, Order } = require('./models');

const app = express();
app.use(cors());
app.use(express.json());

// Catch errors from async routes
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(500).json({ message: e.message }));
// Connect to MongoDB before every request
app.use(async (req, res, next) => {
  try { await connect(); next(); } catch (e) { console.error(e.message); res.status(500).json({ message: 'Database connection failed' }); }
});

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ message: 'Please login first' }); }
};
const admin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin only' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
  if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
  const role = email === process.env.ADMIN_EMAIL ? 'admin' : 'user';
  const u = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(u), user: { name, email, role } });
}));

app.post('/api/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: req.body.email });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  res.json({ token: sign(u), user: { name: u.name, email: u.email, role: u.role } });
}));

app.get('/api/products', wrap(async (req, res) => res.json(await Product.find().sort({ _id: -1 }))));
app.post('/api/products', auth, admin, wrap(async (req, res) => res.status(201).json(await Product.create(req.body))));
app.put('/api/products/:id', auth, admin, wrap(async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true }))));
app.delete('/api/products/:id', auth, admin, wrap(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
}));

// Price is read from the DB, never trusted from the browser
app.post('/api/orders', auth, wrap(async (req, res) => {
  const items = [];
  for (const { product, qty } of req.body.items || []) {
    const p = await Product.findById(product);
    if (p && qty > 0) items.push({ product: p._id, name: p.name, price: p.price, qty });
  }
  if (!items.length) return res.status(400).json({ message: 'Cart is empty' });
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  res.status(201).json(await Order.create({ user: req.user.id, items, total }));
}));
app.get('/api/orders/mine', auth, wrap(async (req, res) =>
  res.json(await Order.find({ user: req.user.id }).sort({ _id: -1 }))));

module.exports = app;
