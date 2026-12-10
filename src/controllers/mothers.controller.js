const { generateRecommendations } = require("../services/ai.service");
const motherModel = require('../models/mother.model');
const counsellingModel = require('../models/counselling.model');
const questionModel = require('../models/questions.model');


async function getTodaysVisits(req, res) {
    try{
        const visits = await motherModel.find({
        assignedAWW: req.user.id,
        nextCounsellingDate: {
            $gte: new Date().setHours(0, 0, 0, 0),
            $lte: new Date().setHours(23, 59, 59, 999)
        }

    })

    res.status(200).json({
        message: 'Todays visits fetched successfully',
        data: visits,
        count: visits.length,
    })
    }catch (error) {
        res.status(500).json({
            message: 'Error fetching todays visits',
            error: error.message
        })
    }
}


async function getMotherById(req, res) {
    const motherId = req.params.id;
    try{
        const mother = await motherModel.findById(motherId)
                                        .populate('assignedAWW', 'name email phoneNumber')

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            })
        }

        return res.status(200).json({
            message: 'Mother fetched successfully',
            mother
        })
    }
    catch (error) {
        return res.status(500).json({
            message: 'Error fetching mother',
            error: error.message
        })
    }
}

async function createSession(req, res){
    const { motherId } = req.body;

    try{
        const mother = await motherModel.findById(motherId);

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            });
        }

        const activeSession = await counsellingModel.findOne({
        motherId,
        status: "in_progress"
            });

        if (activeSession) {
            return res.status(400).json({
                message: "An active counselling session already exists."
            });
        }

        const counsellingSession = await counsellingModel.create({
            motherId: motherId,
            awwId: req.user.id,
            status: 'in_progress',
            startedAt: new Date(),
        });

        return res.status(201).json({
            message: 'Counselling session created successfully',
            session: counsellingSession
        });


        
    }catch(error){
        return res.status(500).json({
            message: 'Error creating counselling session',
            error: error.message
        })
    }


}

async function completeSession(req, res){

    const sessionId = req.params.id;

    if(!sessionId){
        return res.status(400).json({
            message: 'Session ID is required'
        })
    }

    const { responses, notes } = req.body;

    try{
        const session = await counsellingModel.findById(sessionId);

        if(!session){
            return res.status(404).json({
                message: 'Session not found'
            })
        }

        if (responses) {
        session.responses = responses;
        }
        if (notes) {
        session.notes = notes;
        }
        await session.save();

        const mother = await motherModel.findById(session.motherId);

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            })
        };
        const aiResponses = [];

        for(const response of responses){
            const question = await questionModel.findById(response.questionId);
            aiResponses.push({
                question: question.question,
                answer: response.answer
            })
        }

        const aiResult = await generateRecommendations({
        age: mother.age,
        trimester: mother.trimester,
        pregnancyStatus: mother.pregnancyStatus,
        responses: aiResponses
        });

        console.log(aiResult);

    
    }catch(error){
        return res.status(500).json({
            message: 'Error completing session',
            error: error.message
        })
    }

}

async function uploadImages(req, res){
    
    try{
        const sessionId = req.params.id;
        const files = req.files;

        if(!files || files.length === 0){
            return res.status(400).json({
                message: 'No files uploaded'
            })
        }

        const session = await counsellingModel.findById(sessionId);

        if(!session){
            return res.status(404).json({
                message: 'Session not found'
            })
        }

        const uploadedImageUrls = [];

        for(const file of files){
            const result = await uploadImages_forURL(file.buffer.toString("base64"));

            uploadedImageUrls.push(result.url);
        }

        session.images.push(...uploadedImageUrls);
        await session.save();


        return res.status(200).json({
            message: 'Images uploaded successfully',
            images: uploadedImageUrls
        })


    }catch(error){
        return res.status(500).json({
            message: 'Error uploading images',
            error: error.message
        })
    }

}

async function testAI(req, res) {

    try {

        const result = await generateRecommendations({
            age: 24,
            trimester: "second",
            pregnancyStatus: "pregnant",
            responses: [
                {
                    question: "What is your current weight (kg)?",
                    answer: "52"
                },
                {
                    question: "Do you have high blood pressure (BP)?",
                    answer: "Yes"
                },
                {
                    question: "Are you eating healthy meals regularly?",
                    answer: "No"
                },
                {
                    question: "Are you attending regular pregnancy checkups?",
                    answer: "Yes"
                }
            ]
        });

        return res.json(result);

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            error: err.message
        });

    }

}


module.exports = { getTodaysVisits, getMotherById, createSession, completeSession, uploadImages, testAI }