const Agency = require('../models/Agency');
const PurchaseEntry = require('../models/PurchaseEntry');
const AgencyReturn = require('../models/AgencyReturn');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { sendEmail } = require('./userController');

// ── AGENCY MASTER CRUD ───────────────────────────────────────────────────────

exports.listAgencies = async (req, res) => {
  try {
    const agencies = await Agency.find({}).sort({ createdAt: -1 });
    res.json({ success: true, agencies });
  } catch (error) {
    console.error('Error listing agencies:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.createAgency = async (req, res) => {
  try {
    const { name, city, state, phone, email, categories, gstNumber, bankDetails } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, error: 'Agency name is required.' });
    }
    const agency = new Agency({
      name: String(name).trim(),
      city: city || '',
      state: state || '',
      phone: phone || '',
      email: email || '',
      categories: Array.isArray(categories)
        ? categories
        : String(categories || '').split(',').map(s => s.trim()).filter(Boolean),
      gstNumber: gstNumber || '',
      bankDetails: bankDetails || ''
    });
    await agency.save();
    res.json({ success: true, agency });
  } catch (error) {
    console.error('Error creating agency:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.updateAgency = async (req, res) => {
  try {
    const { id, name, city, state, phone, email, categories, gstNumber, bankDetails, isActive } = req.body;
    if (!id) return res.status(400).json({ success: false, error: 'Agency ID is required.' });

    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (city !== undefined) update.city = city;
    if (state !== undefined) update.state = state;
    if (phone !== undefined) update.phone = phone;
    if (email !== undefined) update.email = email;
    if (categories !== undefined) {
      update.categories = Array.isArray(categories)
        ? categories
        : String(categories).split(',').map(s => s.trim()).filter(Boolean);
    }
    if (gstNumber !== undefined) update.gstNumber = gstNumber;
    if (bankDetails !== undefined) update.bankDetails = bankDetails;
    if (typeof isActive === 'boolean') update.isActive = isActive;

    const agency = await Agency.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!agency) return res.status(404).json({ success: false, error: 'Agency not found.' });
    res.json({ success: true, agency });
  } catch (error) {
    console.error('Error updating agency:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.deleteAgency = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, error: 'Agency ID is required.' });
    await Agency.findByIdAndDelete(id);
    res.json({ success: true, message: 'Agency deleted.' });
  } catch (error) {
    console.error('Error deleting agency:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// POST /api/agencies/send-reorder-email — Sales Manager sends stock reorder email
exports.sendReorderEmail = async (req, res) => {
  try {
    const { agencyId, subject, message, items } = req.body;
    const agency = await Agency.findById(agencyId);
    if (!agency || !agency.email) {
      return res.status(400).json({ success: false, error: 'Agency email is missing.' });
    }

    const itemsRows = Array.isArray(items) && items.length > 0
      ? items.map(i => `<tr><td style="padding:8px;border:1px solid #e5e7eb;">${i.name}</td><td style="padding:8px;border:1px solid #e5e7eb;text-align:center;">${i.qty} pcs</td></tr>`).join('')
      : '';

    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
        <h2 style="color:#111827;margin-bottom:8px;">RamCart — Stock Reorder Request</h2>
        <p style="color:#4b5563;">Dear <strong>${agency.name}</strong>${agency.city ? ` (${agency.city})` : ''},</p>
        <p style="color:#374151;white-space:pre-line;">${message || 'Please arrange dispatch for the following items at your earliest convenience.'}</p>
        ${itemsRows ? `
          <table style="width:100%;border-collapse:collapse;margin:16px 0;">
            <thead><tr style="background:#f3f4f6;"><th style="padding:8px;border:1px solid #e5e7eb;text-align:left;">Product</th><th style="padding:8px;border:1px solid #e5e7eb;">Qty Requested</th></tr></thead>
            <tbody>${itemsRows}</tbody>
          </table>
        ` : ''}
        <p style="color:#6b7280;font-size:12px;margin-top:24px;">Sent by ${req.user.name || 'Sales Manager'} • RamCart Operations</p>
      </div>
    `;

    const mailRes = await sendEmail({
      to: agency.email,
      cc: 'bvhss20@gmail.com, ramtechnow@gmail.com',
      subject: subject || `Stock Reorder Request from RamCart`,
      html
    });

    if (!mailRes || !mailRes.success) {
      return res.status(500).json({ success: false, error: mailRes?.error || 'Failed to send email.' });
    }
    res.json({ success: true, message: `Reorder email sent to ${agency.email}` });
  } catch (error) {
    console.error('Error sending reorder email:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// ── LR & PURCHASE ENTRY ──────────────────────────────────────────────────────

exports.listPurchaseEntries = async (req, res) => {
  try {
    const entries = await PurchaseEntry.find({}).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, entries });
  } catch (error) {
    console.error('Error listing purchase entries:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.createPurchaseEntry = async (req, res) => {
  try {
    const {
      lrNumber,
      transportName,
      lrReceivedDate,
      packagesCount,
      agencyId,
      agencyName,
      invoiceNumber,
      invoiceDate,
      items,
      transportCost,
      notes
    } = req.body;

    if (!lrNumber || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'LR Number and at least one item are required.' });
    }

    let resolvedAgency = null;
    if (agencyId) {
      resolvedAgency = await Agency.findById(agencyId);
    }
    const finalAgencyName = resolvedAgency ? resolvedAgency.name : (agencyName || 'Direct Supplier');

    const count = await PurchaseEntry.countDocuments();
    const year = new Date().getFullYear();
    const entryNumber = `PE-${year}-${String(count + 1).padStart(4, '0')}`;

    const processedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const pid = Number(item.productId);
      const qty = Math.max(1, Number(item.qty) || 0);
      const purchasePrice = Math.max(0, Number(item.purchasePrice) || 0);
      const product = await Product.findOne({ id: pid });
      if (!product) {
        return res.status(404).json({ success: false, error: `Product ID ${pid} not found.` });
      }

      const lineTotal = qty * purchasePrice;
      totalAmount += lineTotal;

      // Update product stock, purchase_price, agency link, and vendor display
      product.stockCount = Number(product.stockCount || 0) + qty;
      product.available = product.stockCount > 0;
      if (purchasePrice > 0) {
        product.purchase_price = purchasePrice;
      }
      if (item.sellingPrice && Number(item.sellingPrice) > 0) {
        product.new_price = Number(item.sellingPrice);
      }
      if (resolvedAgency) {
        product.agencyId = resolvedAgency._id;
        product.vendor = resolvedAgency.name;
        if (resolvedAgency.city) product.origin_city = resolvedAgency.city;
        if (resolvedAgency.email) product.vendorEmail = resolvedAgency.email;
      } else if (finalAgencyName) {
        product.vendor = finalAgencyName;
      }

      // If variantColor specified and exists, increment that variant stock too
      if (item.variantColor && Array.isArray(product.variants) && product.variants.length > 0) {
        const vIdx = product.variants.findIndex(v => (v.color || '').toLowerCase() === String(item.variantColor).toLowerCase());
        if (vIdx >= 0) {
          product.variants[vIdx].stock = Number(product.variants[vIdx].stock || 0) + qty;
        }
      }

      await product.save();

      processedItems.push({
        productId: product.id,
        productName: product.name,
        qty,
        purchasePrice,
        sellingPrice: product.new_price,
        variantColor: item.variantColor || '',
        totalCost: lineTotal
      });
    }

    const entry = new PurchaseEntry({
      entryNumber,
      lrNumber: String(lrNumber).trim(),
      transportName: transportName || '',
      lrReceivedDate: lrReceivedDate ? new Date(lrReceivedDate) : new Date(),
      packagesCount: Number(packagesCount) || 1,
      lrStatus: 'Completed',
      agencyId: resolvedAgency ? resolvedAgency._id : null,
      agencyName: finalAgencyName,
      invoiceNumber: invoiceNumber || '',
      invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
      items: processedItems,
      totalAmount,
      transportCost: Number(transportCost) || 0,
      notes: notes || '',
      enteredBy: req.user.name || req.user.email || 'Purchase Entry'
    });

    await entry.save();

    res.json({ success: true, entry });
  } catch (error) {
    console.error('Error creating purchase entry:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// ── AGENCY RETURNS ───────────────────────────────────────────────────────────

exports.getAgencyUnsoldStock = async (req, res) => {
  try {
    const { agencyId } = req.params;
    const agency = await Agency.findById(agencyId);
    if (!agency) return res.status(404).json({ success: false, error: 'Agency not found.' });

    const products = await Product.find({
      $or: [
        { agencyId: agency._id },
        { vendor: { $regex: new RegExp(`^${agency.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
      ],
      stockCount: { $gt: 0 }
    }).sort({ name: 1 });

    res.json({ success: true, agency, products });
  } catch (error) {
    console.error('Error fetching agency stock:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.listAgencyReturns = async (req, res) => {
  try {
    const returns = await AgencyReturn.find({}).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, returns });
  } catch (error) {
    console.error('Error listing agency returns:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

exports.createAgencyReturn = async (req, res) => {
  try {
    const { agencyId, items, reason, authorisedBy } = req.body;
    if (!agencyId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Agency and at least one return item are required.' });
    }

    const agency = await Agency.findById(agencyId);
    if (!agency) return res.status(404).json({ success: false, error: 'Agency not found.' });

    const count = await AgencyReturn.countDocuments();
    const year = new Date().getFullYear();
    const returnNumber = `RN-${year}-${String(count + 1).padStart(4, '0')}`;

    const processedItems = [];
    let totalValue = 0;

    for (const item of items) {
      const pid = Number(item.productId);
      const qty = Math.max(1, Number(item.qty) || 0);
      const product = await Product.findOne({ id: pid });
      if (!product) {
        return res.status(404).json({ success: false, error: `Product ID ${pid} not found.` });
      }
      if (Number(product.stockCount || 0) < qty) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for ${product.name}. Available: ${product.stockCount}`
        });
      }

      const rate = Number(item.purchasePrice || product.purchase_price || product.new_price || 0);
      const lineValue = qty * rate;
      totalValue += lineValue;

      product.stockCount = Math.max(0, Number(product.stockCount || 0) - qty);
      product.available = product.stockCount > 0;
      await product.save();

      processedItems.push({
        productId: product.id,
        productName: product.name,
        qty,
        purchasePrice: rate,
        totalValue: lineValue
      });
    }

    const retDoc = new AgencyReturn({
      returnNumber,
      agencyId: agency._id,
      agencyName: agency.name,
      agencyCity: agency.city || '',
      agencyPhone: agency.phone || '',
      items: processedItems,
      totalValue,
      reason: reason || 'Slow moving / Season end',
      status: 'Returned',
      authorisedBy: authorisedBy || req.user.name || 'Sales Manager',
      createdBy: req.user.name || req.user.email || 'Purchase Entry'
    });

    await retDoc.save();
    res.json({ success: true, agencyReturn: retDoc });
  } catch (error) {
    console.error('Error creating agency return:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// ── PROFIT & 5% GST REPORT ───────────────────────────────────────────────────

exports.getProfitReport = async (req, res) => {
  try {
    const [products, orders, purchases] = await Promise.all([
      Product.find({}),
      Order.find({ status: { $ne: 'Cancelled' } }),
      PurchaseEntry.find({})
    ]);

    const productMap = new Map();
    products.forEach(p => productMap.set(Number(p.id), p));

    let totalRevenue = 0;
    let totalCogs = 0;
    let totalDiscount = 0;
    const categoryStats = {};
    const productSalesMap = {};

    for (const order of orders) {
      totalDiscount += Number(order.discountAmount || 0);
      const orderItems = Array.isArray(order.items) ? order.items : [];
      for (const item of orderItems) {
        const pid = Number(item.productId || item.id);
        const qty = Number(item.quantity || item.qty || 1);
        const sellPrice = Number(item.price || item.new_price || 0);
        const prod = productMap.get(pid);
        const purPrice = Number(prod?.purchase_price || 0);
        const cat = (prod?.category || 'other').toLowerCase();

        const rev = sellPrice * qty;
        const cogs = purPrice * qty;
        totalRevenue += rev;
        totalCogs += cogs;

        if (!categoryStats[cat]) {
          categoryStats[cat] = { category: cat, revenue: 0, cogs: 0, profit: 0, units: 0 };
        }
        categoryStats[cat].revenue += rev;
        categoryStats[cat].cogs += cogs;
        categoryStats[cat].profit += (rev - cogs);
        categoryStats[cat].units += qty;

        if (!productSalesMap[pid]) {
          productSalesMap[pid] = {
            productId: pid,
            name: item.name || prod?.name || `Product #${pid}`,
            vendor: prod?.vendor || 'RamCart Direct',
            unitsSold: 0,
            revenue: 0,
            cogs: 0,
            profit: 0,
            stockCount: prod?.stockCount || 0
          };
        }
        productSalesMap[pid].unitsSold += qty;
        productSalesMap[pid].revenue += rev;
        productSalesMap[pid].cogs += cogs;
        productSalesMap[pid].profit += (rev - cogs);
      }
    }

    const totalTransportCost = purchases.reduce((sum, p) => sum + Number(p.transportCost || 0), 0);
    const totalPurchaseSpend = purchases.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
    const netRevenue = Math.max(0, totalRevenue - totalDiscount);
    const grossProfit = netRevenue - totalCogs;
    const netProfit = grossProfit - totalTransportCost;

    // 5% GST inclusive breakdown
    const gstBaseAmount = Number((netRevenue / 1.05).toFixed(2));
    const gstTaxAmount = Number((netRevenue - gstBaseAmount).toFixed(2));
    const marginPercent = netRevenue > 0 ? Number(((grossProfit / netRevenue) * 100).toFixed(1)) : 0;

    const topProducts = Object.values(productSalesMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 15);

    const slowMovers = products
      .filter(p => Number(p.stockCount || 0) > 10 && (!productSalesMap[p.id] || productSalesMap[p.id].unitsSold <= 1))
      .slice(0, 15)
      .map(p => ({
        id: p.id,
        name: p.name,
        vendor: p.vendor || 'RamCart Direct',
        stockCount: p.stockCount,
        purchasePrice: p.purchase_price || 0,
        sellingPrice: p.new_price || 0,
        stockValue: (p.stockCount || 0) * (p.purchase_price || p.new_price || 0)
      }));

    res.json({
      success: true,
      summary: {
        totalOrders: orders.length,
        totalRevenue,
        totalDiscount,
        netRevenue,
        totalCogs,
        totalTransportCost,
        totalPurchaseSpend,
        grossProfit,
        netProfit,
        marginPercent,
        gstBaseAmount,
        gstTaxAmount
      },
      categories: Object.values(categoryStats),
      topProducts,
      slowMovers
    });
  } catch (error) {
    console.error('Error generating profit report:', error);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};
