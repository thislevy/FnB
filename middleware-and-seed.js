// server/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null;

    if (!token) return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'warunk_secret_key');
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) return res.status(401).json({ success: false, message: 'User tidak ditemukan' });
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Token tidak valid' });
  }
};


// server/middleware/adminAuth.js ──────────────────────────
// (export this as a separate file)
// module.exports = (req, res, next) => {
//   if (req.user?.role !== 'admin')
//     return res.status(403).json({ success: false, message: 'Akses admin saja' });
//   next();
// };


// server/seed.js ─────────────────────────────────────────
// Run: node server/seed.js
const mongoose = require('mongoose');
require('dotenv').config();

const seedProducts = [
  {
    name: 'Classic Smash Burger',
    description: 'Double smash patty, American cheese, caramelized onion, special sauce, toasted brioche bun. Pure perfection.',
    price: 58000,
    category: 'burger',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    badge: 'best',
    rating: 4.9,
    reviewCount: 320,
    isFeatured: true,
    prepTime: '15 min',
    sizes: [{ name: 'Regular', extraPrice: 0 }, { name: 'Large', extraPrice: 10000 }, { name: 'XL', extraPrice: 18000 }],
    toppings: [{ name: 'Extra Cheese', extraPrice: 5000 }, { name: 'Bacon', extraPrice: 10000 }, { name: 'Fried Egg', extraPrice: 5000 }],
    tags: ['bestseller', 'beef', 'smash'],
  },
  {
    name: 'Spicy Korean BBQ Burger',
    description: 'Beef patty dengan marinade gochujang, kimchi slaw, sriracha aioli, dan sesame bun. Berani pedas?',
    price: 68000,
    category: 'burger',
    image: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=600&q=80',
    badge: 'hot',
    rating: 4.8,
    reviewCount: 218,
    isFeatured: true,
    prepTime: '18 min',
    sizes: [{ name: 'Regular', extraPrice: 0 }, { name: 'Large', extraPrice: 10000 }],
    toppings: [{ name: 'Extra Kimchi', extraPrice: 5000 }, { name: 'Extra Spicy', extraPrice: 0 }],
    tags: ['spicy', 'korean', 'beef'],
  },
  {
    name: 'Thai Milk Tea Boba',
    description: 'Teh susu Thai premium dengan boba pearl yang chewy. Pilih level gula dan es sesuai selera.',
    price: 28000,
    category: 'drinks',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
    badge: 'new',
    rating: 4.7,
    reviewCount: 445,
    isFeatured: true,
    prepTime: '5 min',
    sizes: [{ name: 'M (400ml)', extraPrice: 0 }, { name: 'L (600ml)', extraPrice: 8000 }, { name: 'XL (700ml)', extraPrice: 12000 }],
    toppings: [{ name: 'Extra Boba', extraPrice: 5000 }, { name: 'Jelly', extraPrice: 4000 }],
    tags: ['boba', 'thai', 'milk-tea'],
  },
  {
    name: 'Matcha Lava Cake',
    description: 'Warm matcha cake dengan lava center yang meleleh. Disajikan dengan vanilla ice cream dan gold leaf garnish.',
    price: 45000,
    category: 'dessert',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80',
    badge: 'promo',
    rating: 4.9,
    reviewCount: 167,
    isFeatured: true,
    prepTime: '20 min',
    sizes: [{ name: '1 pcs', extraPrice: 0 }, { name: '2 pcs', extraPrice: 42000 }],
    toppings: [{ name: 'Vanilla Ice Cream', extraPrice: 8000 }, { name: 'Extra Sauce', extraPrice: 5000 }],
    tags: ['matcha', 'dessert', 'lava-cake'],
  },
  {
    name: 'Cold Brew Oat Latte',
    description: 'Cold brew concentrate dengan oat milk premium. Smooth, creamy, dan perfect caffeine kick.',
    price: 32000,
    category: 'coffee',
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80',
    badge: 'new',
    rating: 4.6,
    reviewCount: 154,
    isFeatured: false,
    prepTime: '5 min',
    sizes: [{ name: 'Regular', extraPrice: 0 }, { name: 'Large', extraPrice: 8000 }],
    toppings: [{ name: 'Extra Shot', extraPrice: 5000 }, { name: 'Vanilla Syrup', extraPrice: 3000 }],
    tags: ['coffee', 'cold-brew', 'oat-milk'],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/warunk');
  const Product = require('./models/Product');
  await Product.deleteMany({});
  await Product.insertMany(seedProducts);
  console.log('✅ Seeded', seedProducts.length, 'products');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
