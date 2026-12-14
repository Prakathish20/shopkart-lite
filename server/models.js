const { Schema, model, models } = require('mongoose');
const id = (ref) => ({ type: Schema.Types.ObjectId, ref });
const User = models.User || model('User', new Schema({
  name: String, email: { type: String, unique: true }, password: String,
  role: { type: String, default: 'user' }
}));
const Product = models.Product || model('Product', new Schema({
  name: String, price: Number, image: String, description: String
}));
const Order = models.Order || model('Order', new Schema({
  user: id('User'),
  items: [{ product: id('Product'), name: String, price: Number, qty: Number }],
  total: Number
}, { timestamps: true }));
module.exports = { User, Product, Order };
