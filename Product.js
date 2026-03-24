// server/models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['burger', 'drinks', 'dessert', 'snack', 'coffee', 'healthy', 'pizza'],
  },
  image: { type: String, required: true },
  images: [String],
  badge: { type: String, enum: ['hot', 'new', 'promo', 'best', null], default: null },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  sizes: [{
    name: String,
    extraPrice: { type: Number, default: 0 },
  }],
  toppings: [{
    name: String,
    extraPrice: { type: Number, default: 0 },
  }],
  isAvailable: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  stock: { type: Number, default: 100 },
  prepTime: { type: String, default: '15 min' },
  calories: Number,
  tags: [String],
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1, isAvailable: 1 });

module.exports = mongoose.model('Product', productSchema);
