const mongoose = require('mongoose');

const AgencyReturnSchema = new mongoose.Schema({
  returnNumber: {
    type: String,
    required: true,
    unique: true
  },
  agencyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agency',
    default: null
  },
  agencyName: {
    type: String,
    required: true
  },
  agencyCity: {
    type: String,
    default: ''
  },
  agencyPhone: {
    type: String,
    default: ''
  },
  items: [{
    productId: { type: Number, required: true },
    productName: { type: String, required: true },
    qty: { type: Number, required: true },
    purchasePrice: { type: Number, required: true },
    totalValue: { type: Number, required: true }
  }],
  totalValue: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    default: 'Slow moving / Season end'
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Returned'],
    default: 'Returned'
  },
  authorisedBy: {
    type: String,
    default: 'Sales Manager'
  },
  createdBy: {
    type: String,
    default: 'Purchase Entry'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AgencyReturn', AgencyReturnSchema);
