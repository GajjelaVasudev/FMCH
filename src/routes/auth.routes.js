const express = require('express');
const router = express.Router()
const authController = require('../controllers/auth.controller')
const authMiddleware = require('../middleware/auth.middleware')

router.post('/register', authController.registerUser)
router.post('/login', authController.LoginUser)
router.post('/logout', authController.logoutUser)
router.get('/me', authMiddleware.authAny, authController.getCurrentUser)

module.exports = router;