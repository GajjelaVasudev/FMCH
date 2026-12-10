const mongoose = require('mongoose');
const { generateRecommendations } = require("../services/ai.service");
const { uploadImages_forURL } = require("../services/storage.service");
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

    if(!motherId){
        return res.status(400).json({
            message: 'Mother ID is required'
        })
    }

    if(!mongoose.Types.ObjectId.isValid(motherId)){
        return res.status(400).json({
            message: 'Invalid mother ID'
        })
    }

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
    const { motherId, counsellingDate } = req.body;

    if(!motherId){
        return res.status(400).json({
            message: 'Mother ID is required'
        })
    }

    if(!mongoose.Types.ObjectId.isValid(motherId)){
        return res.status(400).json({
            message: 'Invalid mother ID'
        })
    }

    const parsedCounsellingDate = counsellingDate !== undefined ? new Date(counsellingDate) : new Date();

    if(isNaN(parsedCounsellingDate.getTime())){
        return res.status(400).json({
            message: 'Invalid counsellingDate'
        })
    }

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
            counsellingDate: parsedCounsellingDate,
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

    if(!mongoose.Types.ObjectId.isValid(sessionId)){
        return res.status(400).json({
            message: 'Invalid session ID'
        })
    }

    const { responses, notes } = req.body;

    if(!Array.isArray(responses) || responses.length === 0){
        return res.status(400).json({
            message: 'Responses are required and must be a non-empty array'
        })
    }

    try{
        const session = await counsellingModel.findById(sessionId);

        if(!session){
            return res.status(404).json({
                message: 'Session not found'
            })
        }

        if(session.awwId.toString() !== req.user.id){
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to complete this session'
            })
        }

        if(session.status === 'completed'){
            return res.status(400).json({
                message: 'Session is already completed'
            })
        }

        const mother = await motherModel.findById(session.motherId);

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            })
        }

        for(const response of responses){
            if(!response || !response.questionId || response.answer === undefined || response.answer === null || String(response.answer).trim() === ''){
                return res.status(400).json({
                    message: 'Each response must include a valid questionId and answer'
                })
            }

            if(!mongoose.Types.ObjectId.isValid(response.questionId)){
                return res.status(400).json({
                    message: 'Invalid question ID: ' + response.questionId
                })
            }
        }

        const uniqueQuestionIds = [...new Set(responses.map(r => String(r.questionId)))];
        const questions = await questionModel.find({ _id: { $in: uniqueQuestionIds } });
        const questionMap = new Map(questions.map(q => [q._id.toString(), q]));

        const aiResponses = [];

        for(const response of responses){
            const question = questionMap.get(String(response.questionId));
            if(!question){
                return res.status(404).json({
                    message: 'Question not found: ' + response.questionId
                })
            }

            aiResponses.push({
                question: question.questions,
                answer: response.answer
            })
        }

        let aiResult;
        try{
            aiResult = await generateRecommendations({
                age: mother.age,
                trimester: mother.trimester,
                pregnancyStatus: mother.pregnancyStatus,
                responses: aiResponses
            });
        }catch(aiError){
            return res.status(502).json({
                message: 'Failed to generate AI recommendations. Session was not marked as completed.',
                error: aiError.message
            })
        }

        const normalizedRisk = typeof aiResult?.riskLevel === 'string' ? aiResult.riskLevel.toLowerCase() : '';
        const followUpDays = Number(aiResult?.followUpDays);

        if(!['low', 'medium', 'high'].includes(normalizedRisk) || !Array.isArray(aiResult?.recommendations) || !Number.isFinite(followUpDays) || followUpDays < 0){
            return res.status(502).json({
                message: 'Invalid AI recommendation format. Session was not marked as completed.'
            })
        }

        session.responses = responses;
        if(notes !== undefined){
            session.notes = notes;
        }
        session.recommendations = JSON.stringify(aiResult.recommendations);
        session.status = 'completed';
        session.completedAt = new Date();

        mother.risklevel = normalizedRisk;
        mother.followUpRequired = normalizedRisk === 'medium' || normalizedRisk === 'high';

        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + followUpDays);
        mother.nextCounsellingDate = nextDate;

        await session.save();
        await mother.save();

        return res.status(200).json({
            message: 'Counselling session completed successfully',
            session,
            aiResult
        });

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

        if(!sessionId){
            return res.status(400).json({
                message: 'Session ID is required'
            })
        }

        if(!mongoose.Types.ObjectId.isValid(sessionId)){
            return res.status(400).json({
                message: 'Invalid session ID'
            })
        }

        if(!Array.isArray(files) || files.length === 0){
            return res.status(400).json({
                message: 'No files uploaded'
            })
        }

        const MAX_FILES = 5;
        const MAX_FILE_SIZE = 5 * 1024 * 1024;
        const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

        if(files.length > MAX_FILES){
            return res.status(400).json({
                message: `Maximum ${MAX_FILES} images allowed per upload`
            })
        }

        for(const file of files){
            if(!file.mimetype || !ALLOWED_MIME_TYPES.includes(file.mimetype)){
                return res.status(400).json({
                    message: 'Invalid file type. Only JPEG, PNG, and WEBP images are allowed'
                })
            }
            if(file.size > MAX_FILE_SIZE){
                return res.status(400).json({
                    message: 'Each image must be 5MB or smaller'
                })
            }
            if(!file.buffer){
                return res.status(400).json({
                    message: 'Invalid file data'
                })
            }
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

            if(!result || !result.url){
                throw new Error('Image upload did not return a valid URL');
            }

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