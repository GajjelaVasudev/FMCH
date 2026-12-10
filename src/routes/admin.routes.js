const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');


router.get('/high-risk-mothers', adminController.getHighRiskMothers);
router.get('/dashboard', adminController.getDashboardData);
router.get('/sessions', adminController.getSessions);
router.get('/awws', adminController.getAllAWWs);
router.get('/aww-performance', adminController.getawwPerformance);


module.exports = router;