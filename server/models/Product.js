const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: null },
    image: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    badge: { type: String, default: '' },
    calories: { type: Number, default: null },
    available: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    showInSides: { type: Boolean, default: false },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
