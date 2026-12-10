const questionModel = require('../models/questions.model');

async function getAllQuestions(req, res){
    try{
        const questions = await questionModel.find({ active: true });
        res.status(200).json(questions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = { getAllQuestions }