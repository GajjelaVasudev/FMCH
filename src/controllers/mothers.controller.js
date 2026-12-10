const mongoose = require('mongoose');
const { generateRecommendations } = require("../services/ai.service");
const { uploadImages_forURL } = require("../services/storage.service");
const motherModel = require('../models/mother.model');
const counsellingModel = require('../models/counselling.model');
const questionModel = require('../models/questions.model');


const VALID_RISK_LEVELS = ['low', 'medium', 'high'];
const VALID_TRIMESTERS = ['first', 'second', 'third'];
const VALID_PREGNANCY_STATUSES = ['pregnant', 'postpartum', 'not-pregnant'];

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getAssignedMothers(req, res) {
    try {
        const { search, risklevel, trimester, page = '1', limit = '20' } = req.query;

        if (risklevel && !VALID_RISK_LEVELS.includes(risklevel)) {
            return res.status(400).json({ message: 'Invalid risklevel filter' });
        }

        if (trimester && !VALID_TRIMESTERS.includes(trimester)) {
            return res.status(400).json({ message: 'Invalid trimester filter' });
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const filter = { assignedAWW: req.user.id };
        if (risklevel) filter.risklevel = risklevel;
        if (trimester) filter.trimester = trimester;
        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$or = [{ name: regex }, { village: regex }];
        }

        const [mothers, total] = await Promise.all([
            motherModel.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limitNum),
            motherModel.countDocuments(filter),
        ]);

        return res.status(200).json({
            message: 'Assigned mothers fetched successfully',
            data: mothers,
            count: mothers.length,
            total,
            page: pageNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum)),
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching assigned mothers',
            error: error.message,
        });
    }
}

async function createMother(req, res) {
    try {
        const {
            name,
            age,
            phoneNumber,
            village,
            pregnancyStatus,
            trimester,
            nextCounsellingDate,
            followUpRequired,
        } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ message: 'Mother name is required' });
        }

        const parsedAge = Number(age);
        if (!Number.isFinite(parsedAge) || parsedAge < 12 || parsedAge > 65) {
            return res.status(400).json({ message: 'Age must be a valid number between 12 and 65' });
        }

        if (!village || typeof village !== 'string' || !village.trim()) {
            return res.status(400).json({ message: 'Village is required' });
        }

        if (pregnancyStatus !== undefined && !VALID_PREGNANCY_STATUSES.includes(pregnancyStatus)) {
            return res.status(400).json({ message: 'Invalid pregnancyStatus value' });
        }

        if (trimester !== undefined && !VALID_TRIMESTERS.includes(trimester)) {
            return res.status(400).json({ message: 'Invalid trimester value' });
        }

        let parsedNextDate = null;
        if (nextCounsellingDate !== undefined && nextCounsellingDate !== null && nextCounsellingDate !== '') {
            parsedNextDate = new Date(nextCounsellingDate);
            if (isNaN(parsedNextDate.getTime())) {
                return res.status(400).json({ message: 'Invalid nextCounsellingDate' });
            }
        }

        const mother = await motherModel.create({
            name: name.trim(),
            age: parsedAge,
            phoneNumber: phoneNumber ? String(phoneNumber).trim() : undefined,
            village: village.trim(),
            pregnancyStatus: pregnancyStatus || 'pregnant',
            trimester: trimester || 'first',
            assignedAWW: req.user.id,
            nextCounsellingDate: parsedNextDate,
            followUpRequired: Boolean(followUpRequired),
        });

        return res.status(201).json({
            message: 'Mother registered successfully',
            mother,
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error registering mother',
            error: error.message,
        });
    }
}

async function updateMother(req, res) {
    const motherId = req.params.id;

    if (!motherId || !mongoose.Types.ObjectId.isValid(motherId)) {
        return res.status(400).json({ message: 'Invalid mother ID' });
    }

    try {
        const mother = await motherModel.findById(motherId);
        if (!mother) {
            return res.status(404).json({ message: 'Mother not found' });
        }

        if (!mother.assignedAWW || mother.assignedAWW.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to update this mother',
            });
        }

        const {
            name,
            age,
            phoneNumber,
            village,
            pregnancyStatus,
            trimester,
            nextCounsellingDate,
            followUpRequired,
        } = req.body;

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Mother name cannot be empty' });
            }
            mother.name = name.trim();
        }

        if (age !== undefined) {
            const parsedAge = Number(age);
            if (!Number.isFinite(parsedAge) || parsedAge < 12 || parsedAge > 65) {
                return res.status(400).json({ message: 'Age must be a valid number between 12 and 65' });
            }
            mother.age = parsedAge;
        }

        if (phoneNumber !== undefined) {
            mother.phoneNumber = phoneNumber ? String(phoneNumber).trim() : '';
        }

        if (village !== undefined) {
            if (typeof village !== 'string' || !village.trim()) {
                return res.status(400).json({ message: 'Village cannot be empty' });
            }
            mother.village = village.trim();
        }

        if (pregnancyStatus !== undefined) {
            if (!VALID_PREGNANCY_STATUSES.includes(pregnancyStatus)) {
                return res.status(400).json({ message: 'Invalid pregnancyStatus value' });
            }
            mother.pregnancyStatus = pregnancyStatus;
        }

        if (trimester !== undefined) {
            if (!VALID_TRIMESTERS.includes(trimester)) {
                return res.status(400).json({ message: 'Invalid trimester value' });
            }
            mother.trimester = trimester;
        }

        if (nextCounsellingDate !== undefined) {
            if (nextCounsellingDate === null || nextCounsellingDate === '') {
                mother.nextCounsellingDate = null;
            } else {
                const parsedDate = new Date(nextCounsellingDate);
                if (isNaN(parsedDate.getTime())) {
                    return res.status(400).json({ message: 'Invalid nextCounsellingDate' });
                }
                mother.nextCounsellingDate = parsedDate;
            }
        }

        if (followUpRequired !== undefined) {
            mother.followUpRequired = Boolean(followUpRequired);
        }

        await mother.save();

        return res.status(200).json({
            message: 'Mother updated successfully',
            mother,
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error updating mother',
            error: error.message,
        });
    }
}

async function getFollowUps(req, res) {
    try {
        const { search, status = 'all' } = req.query;
        const validStatuses = ['all', 'overdue', 'due_today', 'upcoming'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid follow-up status filter' });
        }

        const filter = {
            assignedAWW: req.user.id,
            $or: [{ followUpRequired: true }, { nextCounsellingDate: { $ne: null } }],
        };

        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$and = [{ $or: [{ name: regex }, { village: regex }] }];
        }

        const mothers = await motherModel.find(filter).sort({ nextCounsellingDate: 1 });
        const motherIds = mothers.map((m) => m._id);

        const latestCompletedSessions = motherIds.length
            ? await counsellingModel
                  .find({ motherId: { $in: motherIds }, awwId: req.user.id, status: 'completed' })
                  .sort({ completedAt: -1 })
                  .select('motherId completedAt counsellingDate')
            : [];

        const latestSessionByMother = new Map();
        for (const sess of latestCompletedSessions) {
            const key = sess.motherId.toString();
            if (!latestSessionByMother.has(key)) {
                latestSessionByMother.set(key, sess);
            }
        }

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        const items = [];
        for (const mother of mothers) {
            const nextDate = mother.nextCounsellingDate ? new Date(mother.nextCounsellingDate) : null;
            let followUpStatus = 'upcoming';

            if (!nextDate) {
                if (!mother.followUpRequired) continue;
                followUpStatus = 'due_today';
            } else if (nextDate < startOfToday) {
                followUpStatus = 'overdue';
            } else if (nextDate <= endOfToday) {
                followUpStatus = 'due_today';
            } else {
                followUpStatus = 'upcoming';
            }

            if (status !== 'all' && followUpStatus !== status) {
                continue;
            }

            const isUrgent =
                mother.risklevel === 'high' ||
                followUpStatus === 'overdue' ||
                (mother.followUpRequired && followUpStatus === 'due_today');

            const lastSession = latestSessionByMother.get(mother._id.toString());

            items.push({
                _id: mother._id,
                name: mother.name,
                age: mother.age,
                village: mother.village,
                phoneNumber: mother.phoneNumber,
                trimester: mother.trimester,
                risklevel: mother.risklevel,
                followUpRequired: mother.followUpRequired,
                nextCounsellingDate: mother.nextCounsellingDate,
                followUpStatus,
                urgency: isUrgent ? 'urgent' : 'routine',
                lastSessionDate: lastSession ? lastSession.completedAt || lastSession.counsellingDate : null,
            });
        }

        return res.status(200).json({
            message: 'Follow-ups fetched successfully',
            data: items,
            count: items.length,
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching follow-ups',
            error: error.message,
        });
    }
}

async function getMotherSessions(req, res) {
    const motherId = req.params.id;
    const { page = '1', limit = '20' } = req.query;

    if (!motherId || !mongoose.Types.ObjectId.isValid(motherId)) {
        return res.status(400).json({ message: 'Invalid mother ID' });
    }

    try {
        const mother = await motherModel.findById(motherId).select('assignedAWW');
        if (!mother) {
            return res.status(404).json({ message: 'Mother not found' });
        }

        if (mother.assignedAWW && mother.assignedAWW.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to view sessions for this mother',
            });
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [sessions, total] = await Promise.all([
            counsellingModel
                .find({ motherId })
                .sort({ counsellingDate: -1, createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            counsellingModel.countDocuments({ motherId }),
        ]);

        return res.status(200).json({
            message: 'Counselling history fetched successfully',
            data: sessions,
            count: sessions.length,
            total,
            page: pageNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum)),
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching counselling history',
            error: error.message,
        });
    }
}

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
                                        .populate('assignedAWW', 'username email phoneNumber')

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            })
        }

        if(mother.assignedAWW && mother.assignedAWW._id.toString() !== req.user.id){
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to view this mother'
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

        if(mother.assignedAWW && mother.assignedAWW.toString() !== req.user.id){
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to start a session for this mother'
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
                message: 'Forbidden: You are not authorized to upload images to this session'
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
                question: question.questions || question.question || '',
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

        if(session.awwId.toString() !== req.user.id){
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to upload images to this session'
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


async function getActiveSession(req, res){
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
        const mother = await motherModel.findById(motherId);

        if(!mother){
            return res.status(404).json({
                message: 'Mother not found'
            })
        }

        if(mother.assignedAWW && mother.assignedAWW.toString() !== req.user.id){
            return res.status(403).json({
                message: 'Forbidden: You are not authorized to access this mother\'s session'
            })
        }

        const activeSession = await counsellingModel.findOne({
            motherId,
            awwId: req.user.id,
            status: 'in_progress'
        });

        if(!activeSession){
            return res.status(404).json({
                message: 'No active counselling session found'
            })
        }

        return res.status(200).json({
            message: 'Active counselling session fetched successfully',
            session: activeSession
        })
    }catch(error){
        return res.status(500).json({
            message: 'Error fetching active session',
            error: error.message
        })
    }
}

module.exports = { getTodaysVisits, getAssignedMothers, createMother, updateMother, getFollowUps, getMotherSessions, getMotherById, createSession, getActiveSession, completeSession, uploadImages, testAI }