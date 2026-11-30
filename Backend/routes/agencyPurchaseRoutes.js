const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/agencyPurchaseController');
const { fetchAdmin, requireRole } = require('../middleware/auth');

// Agency Master
router.get('/api/agencies', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.listAgencies);
router.post('/api/agencies/create', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.createAgency);
router.post('/api/agencies/update', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.updateAgency);
router.post('/api/agencies/delete', fetchAdmin, requireRole('admin'), ctrl.deleteAgency);
router.post('/api/agencies/send-reorder-email', fetchAdmin, requireRole('admin', 'sales_manager'), ctrl.sendReorderEmail);

// LR & Purchase Entry
router.get('/api/purchase/entries', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.listPurchaseEntries);
router.post('/api/purchase/create', fetchAdmin, requireRole('admin', 'purchase_entry'), ctrl.createPurchaseEntry);

// Agency Returns
router.get('/api/agency-returns/stock/:agencyId', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.getAgencyUnsoldStock);
router.get('/api/agency-returns', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.listAgencyReturns);
router.post('/api/agency-returns/create', fetchAdmin, requireRole('admin', 'sales_manager', 'purchase_entry'), ctrl.createAgencyReturn);

// Profit & GST Report
router.get('/api/admin/profit-report', fetchAdmin, requireRole('admin', 'sales_manager'), ctrl.getProfitReport);

module.exports = router;
