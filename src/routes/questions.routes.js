const express = require('express');
const router = express.Router();
const questionController = require('../controllers/question.controller');
const motherController = require('../controllers/mothers.controller');


router.get('/', questionController.getAllQuestions);
router.get("/test-ai", motherController.testAI);

module.exports = router;