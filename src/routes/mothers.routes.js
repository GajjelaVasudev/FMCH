const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const motherController = require('../controllers/mothers.controller')
const router = express.Router()
const multer = require('multer')

const upload = multer({ storage: multer.memoryStorage() })

router.get('/todays-visits', authMiddleware.authAww , motherController.getTodaysVisits)
router.get('/:id', authMiddleware.authAww , motherController.getMotherById) 
router.post('/sessions', authMiddleware.authAww, motherController.createSession)
router.patch('/sessions/:id/complete', authMiddleware.authAww, motherController.completeSession)
router.post('/sessions/:id/upload', authMiddleware.authAww, upload.array('images', 5), motherController.uploadImages)




module.exports = router;