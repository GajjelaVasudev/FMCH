const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const questionController = require('../controllers/question.controller');
const motherController = require('../controllers/mothers.controller');


router.get('/', authMiddleware.authAww, questionController.getAllQuestions);
router.get("/test-ai", authMiddleware.authAww, motherController.testAI);

module.exports = router;