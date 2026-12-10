const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const adminController = require('../controllers/admin.controller');


router.get('/high-risk-mothers', authMiddleware.authAdmin, adminController.getHighRiskMothers);
router.get('/dashboard', authMiddleware.authAdmin, adminController.getDashboardData);
router.get('/sessions', authMiddleware.authAdmin, adminController.getSessions);
router.get('/awws', authMiddleware.authAdmin, adminController.getAllAWWs);
router.get('/aww-performance', authMiddleware.authAdmin, adminController.getawwPerformance);


module.exports = router;