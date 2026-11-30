const mongoose = require('mongoose');

const PurchaseEntrySchema = new mongoose.Schema({
  entryNumber: {
    type: String,
    required: true,
    unique: true
  },
  lrNumber: {
    type: String,
    required: true,
    trim: true
  },
  transportName: {
    type: String,
    default: '',
    trim: true
  },
  lrReceivedDate: {
    type: Date,
    default: Date.now
  },
  packagesCount: {
    type: Number,
    default: 1
  },
  lrStatus: {
    type: String,
    enum: ['Pending', 'Received', 'Completed'],
    default: 'Completed'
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
  invoiceNumber: {
    type: String,
    default: ''
  },
  invoiceDate: {
    type: Date,
    default: Date.now
  },
  items: [{
    productId: { type: Number, required: true },
    productName: { type: String, required: true },
    qty: { type: Number, required: true },
    purchasePrice: { type: Number, required: true },
    sellingPrice: { type: Number, default: 0 },
    variantColor: { type: String, default: '' },
    totalCost: { type: Number, required: true }
  }],
  totalAmount: {
    type: Number,
    default: 0
  },
  transportCost: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  enteredBy: {
    type: String,
    default: 'Purchase Entry'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('PurchaseEntry', PurchaseEntrySchema);
