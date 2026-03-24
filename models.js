// server/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  phone: String,
  avatar: String,
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  addresses: [{
    label: String,
    street: String,
    city: String,
    zipCode: String,
    isDefault: { type: Boolean, default: false },
  }],
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

module.exports = mongoose.model('User', userSchema);


// server/models/Order.js
const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  image: String,
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  size: String,
  toppings: [String],
  subtotal: Number,
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  guestInfo: {
    name: String,
    email: String,
    phone: String,
  },
  items: [orderItemSchema],
  shippingAddress: {
    name: String,
    street: { type: String, required: true },
    city: { type: String, required: true },
    zipCode: String,
    notes: String,
  },
  subtotal: { type: Number, required: true },
  shippingFee: { type: Number, default: 10000 },
  discount: { type: Number, default: 0 },
  promoCode: String,
  total: { type: Number, required: true },
  paymentMethod: {
    type: String,
    enum: ['credit_card', 'gopay', 'ovo', 'bank_transfer', 'cod', 'qris', 'indomaret'],
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  orderStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled'],
    default: 'pending',
  },
  estimatedDelivery: Date,
  deliveredAt: Date,
}, { timestamps: true });

orderSchema.pre('save', function(next) {
  if (!this.orderNumber) {
    this.orderNumber = 'WRK-' + Date.now().toString(36).toUpperCase();
  }
  next();
});

mongoose.model('Order', orderSchema);
