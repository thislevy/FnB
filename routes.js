// server/routes/products.js
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const multer = require('multer');
const path = require('path');

// Multer config for image upload
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /jpeg|jpg|png|webp/.test(file.mimetype);
    cb(ok ? null : new Error('Only images allowed'), ok);
  },
});

// GET /api/products — list with filters
router.get('/', async (req, res) => {
  try {
    const { category, search, sort, page = 1, limit = 12, featured } = req.query;
    const query = { isAvailable: true };

    if (category && category !== 'all') query.category = category;
    if (featured === 'true') query.isFeatured = true;
    if (search) query.$text = { $search: search };

    let sortObj = {};
    if (sort === 'price-asc') sortObj = { price: 1 };
    else if (sort === 'price-desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1 };
    else if (sort === 'popular') sortObj = { reviewCount: -1 };
    else sortObj = { createdAt: -1 };

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(+limit),
      Product.countDocuments(query),
    ]);

    res.json({
      success: true,
      products,
      pagination: { total, page: +page, pages: Math.ceil(total / limit), limit: +limit },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/products — admin only
router.post('/', [auth, adminAuth, upload.single('image')], async (req, res) => {
  try {
    const data = req.body;
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const product = await Product.create(data);
    res.status(201).json({ success: true, product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/products/:id — admin only
router.put('/:id', [auth, adminAuth, upload.single('image')], async (req, res) => {
  try {
    const data = req.body;
    if (req.file) data.image = `/uploads/${req.file.filename}`;
    const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    res.json({ success: true, product });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/products/:id — admin only
router.delete('/:id', [auth, adminAuth], async (req, res) => {
  try {
    await Product.findByIdAndUpdate(req.params.id, { isAvailable: false });
    res.json({ success: true, message: 'Produk dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;


// ── server/routes/orders.js ─────────────────────────────
const orderRouter = express.Router();
const Order = require('../models/Order');

// POST /api/orders
orderRouter.post('/', async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, promoCode, guestInfo } = req.body;

    if (!items?.length) return res.status(400).json({ success: false, message: 'Keranjang kosong' });

    // Recalculate totals server-side
    const productIds = items.map(i => i.product);
    const products = await Product.find({ _id: { $in: productIds } });
    let subtotal = 0;

    const orderItems = items.map(item => {
      const product = products.find(p => p._id.toString() === item.product);
      if (!product) throw new Error(`Produk tidak ditemukan: ${item.product}`);
      const price = product.price;
      const subtotalItem = price * item.quantity;
      subtotal += subtotalItem;
      return { product: product._id, name: product.name, image: product.image, price, quantity: item.quantity, size: item.size, toppings: item.toppings, subtotal: subtotalItem };
    });

    const shippingFee = 10000;
    let discount = 0;
    const promoCodes = { WARUNK10: 0.10, COBA20: 0.20, NEWUSER: 0.15 };
    if (promoCode && promoCodes[promoCode.toUpperCase()]) {
      discount = Math.round(subtotal * promoCodes[promoCode.toUpperCase()]);
    }
    const total = subtotal + shippingFee - discount;

    const order = await Order.create({
      user: req.user?.id,
      guestInfo,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingFee,
      discount,
      promoCode,
      total,
      paymentMethod,
      estimatedDelivery: new Date(Date.now() + 45 * 60 * 1000),
    });

    res.status(201).json({ success: true, order: { _id: order._id, orderNumber: order.orderNumber, total, estimatedDelivery: order.estimatedDelivery } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/orders (user orders)
orderRouter.get('/', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).populate('items.product', 'name image');
    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/orders/:id
orderRouter.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/orders/:id/status (admin)
orderRouter.patch('/:id/status', [auth, adminAuth], async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const order = await Order.findByIdAndUpdate(req.params.id, { orderStatus }, { new: true });
    res.json({ success: true, order });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

const orderExports = orderRouter;
module.exports = { productsRouter: router, ordersRouter: orderExports };
