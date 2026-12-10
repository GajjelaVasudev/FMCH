const mongoose = require('mongoose');
const userModel = require('../models/users.model');
const motherModel = require('../models/mother.model');
const counsellingModel = require('../models/counselling.model');

const VALID_RISK_LEVELS = ['low', 'medium', 'high'];
const VALID_TRIMESTERS = ['first', 'second', 'third'];
const VALID_SESSION_STATUSES = ['completed', 'in_progress', 'pending'];

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getAllMothers(req, res) {
    try {
        const {
            search,
            risklevel,
            trimester,
            awwId,
            page = '1',
            limit = '20',
            sortBy = 'createdAt',
            sortOrder = 'desc',
        } = req.query;

        if (risklevel && !VALID_RISK_LEVELS.includes(risklevel)) {
            return res.status(400).json({ message: 'Invalid risklevel filter' });
        }

        if (trimester && !VALID_TRIMESTERS.includes(trimester)) {
            return res.status(400).json({ message: 'Invalid trimester filter' });
        }

        if (awwId && !mongoose.Types.ObjectId.isValid(awwId)) {
            return res.status(400).json({ message: 'Invalid awwId filter' });
        }

        const filter = {};
        if (risklevel) filter.risklevel = risklevel;
        if (trimester) filter.trimester = trimester;
        if (awwId) filter.assignedAWW = awwId;
        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$or = [{ name: regex }, { village: regex }];
        }

        const allowedSortFields = ['createdAt', 'name', 'risklevel', 'nextCounsellingDate'];
        const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
        const direction = sortOrder === 'asc' ? 1 : -1;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [mothers, total] = await Promise.all([
            motherModel
                .find(filter)
                .populate('assignedAWW', 'username email phoneNumber')
                .sort({ [sortField]: direction })
                .skip(skip)
                .limit(limitNum),
            motherModel.countDocuments(filter),
        ]);

        return res.status(200).json({
            message: 'Mothers fetched successfully',
            data: mothers,
            count: mothers.length,
            total,
            page: pageNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum)),
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching mothers',
            error: error.message,
        });
    }
}

async function getHighRiskMothers(req, res) {
    try {
        const highRiskMothers = await motherModel
            .find({ risklevel: 'high' })
            .populate('assignedAWW', 'username email phoneNumber');

        res.status(200).json({
            message: 'High risk mothers fetched successfully',
            data: highRiskMothers,
            count: highRiskMothers.length,
        });
    } catch (error) {
        res.status(500).json({
            message: 'Error fetching high risk mothers',
            error: error.message,
        });
    }
}


async function getDashboardData(req, res){
    try {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);

        const [
            totalMothers,
            highRiskMothers,
            lowRiskMothers,
            mediumRiskMothers,
            completedSessions,
            sessionsToday,
            pendingSessions,
            totalAwws,
        ] = await Promise.all([
            motherModel.countDocuments(),
            motherModel.countDocuments({ risklevel: 'high' }),
            motherModel.countDocuments({ risklevel: 'low' }),
            motherModel.countDocuments({ risklevel: 'medium' }),
            counsellingModel.countDocuments({ counsellingDate: { $gte: start, $lte: end }, status: 'completed' }),
            counsellingModel.countDocuments({ counsellingDate: { $gte: start, $lte: end } }),
            counsellingModel.countDocuments({ counsellingDate: { $gte: start, $lte: end }, status: { $in: ['pending', 'in_progress'] } }),
            userModel.countDocuments({ role: 'aww', isActive: { $ne: false } }),
        ]);

        return res.status(200).json({
            message: 'Dashboard data fetched successfully',
            data: {
                totalMothers,
                highRiskMothers,
                lowRiskMothers,
                mediumRiskMothers,
                completedSessions,
                sessionsToday,
                pendingSessions,
                totalAwws,
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching dashboard data',
            error: error.message,
        });
    }
}

async function getSessions(req, res){
    try {
        const { status, risklevel, search, page = '1', limit = '20' } = req.query;

        if (status && !VALID_SESSION_STATUSES.includes(status)) {
            return res.status(400).json({ message: 'Invalid session status filter' });
        }

        if (risklevel && !VALID_RISK_LEVELS.includes(risklevel)) {
            return res.status(400).json({ message: 'Invalid risklevel filter' });
        }

        const filter = {};
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        let sessions = await counsellingModel.find(filter)
            .populate("motherId", "name age village risklevel")
            .populate("awwId", "username email phoneNumber")
            .sort({ counsellingDate: -1, createdAt: -1 });

        if (risklevel) {
            sessions = sessions.filter((s) => s.motherId && s.motherId.risklevel === risklevel);
        }

        if (search && String(search).trim()) {
            const q = String(search).trim().toLowerCase();
            sessions = sessions.filter((s) => {
                const mName = s.motherId?.name?.toLowerCase() || '';
                const mVillage = s.motherId?.village?.toLowerCase() || '';
                const aName = s.awwId?.username?.toLowerCase() || '';
                return mName.includes(q) || mVillage.includes(q) || aName.includes(q);
            });
        }

        const total = sessions.length;
        const paginated = sessions.slice(skip, skip + limitNum);

        return res.status(200).json({
            message: 'Sessions fetched successfully',
            data: paginated,
            count: paginated.length,
            total,
            page: pageNum,
            totalPages: Math.max(1, Math.ceil(total / limitNum)),
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching sessions',
            error: error.message,
        });
    }
}

async function getAllAWWs(req, res){
    try {
        const { search } = req.query;
        const filter = { role: 'aww' };
        if (search && String(search).trim()) {
            const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
            filter.$or = [{ username: regex }, { email: regex }, { assignedVillages: regex }];
        }

        const [awws, motherCounts] = await Promise.all([
            userModel.find(filter, "-password").sort({ createdAt: -1 }),
            motherModel.aggregate([
                { $match: { assignedAWW: { $ne: null } } },
                { $group: { _id: '$assignedAWW', count: { $sum: 1 } } },
            ]),
        ]);

        const countMap = new Map(motherCounts.map((c) => [c._id.toString(), c.count]));
        const enriched = awws.map((aww) => ({
            ...aww.toObject(),
            assignedMotherCount: countMap.get(aww._id.toString()) || 0,
        }));

        return res.status(200).json({
            message: 'AWWs fetched successfully',
            awws: enriched,
            count: enriched.length
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching AWWs',
            error: error.message,
        });
    }
}

async function getAWWById(req, res) {
    const awwId = req.params.id;
    if (!awwId || !mongoose.Types.ObjectId.isValid(awwId)) {
        return res.status(400).json({ message: 'Invalid AWW ID' });
    }

    try {
        const aww = await userModel.findOne({ _id: awwId, role: 'aww' }, '-password');
        if (!aww) {
            return res.status(404).json({ message: 'AWW not found' });
        }

        const [assignedMotherCount, totalSessions, completedSessions] = await Promise.all([
            motherModel.countDocuments({ assignedAWW: awwId }),
            counsellingModel.countDocuments({ awwId }),
            counsellingModel.countDocuments({ awwId, status: 'completed' }),
        ]);

        return res.status(200).json({
            message: 'AWW fetched successfully',
            aww: {
                ...aww.toObject(),
                assignedMotherCount,
                totalSessions,
                completedSessions,
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching AWW',
            error: error.message,
        });
    }
}

async function updateAWW(req, res) {
    const awwId = req.params.id;
    if (!awwId || !mongoose.Types.ObjectId.isValid(awwId)) {
        return res.status(400).json({ message: 'Invalid AWW ID' });
    }

    if (req.body.role !== undefined) {
        return res.status(403).json({ message: 'Role changes are not permitted through this endpoint' });
    }

    try {
        const aww = await userModel.findOne({ _id: awwId, role: 'aww' }, '-password');
        if (!aww) {
            return res.status(404).json({ message: 'AWW not found' });
        }

        const { phoneNumber, assignedVillages, isActive } = req.body;

        if (phoneNumber !== undefined) {
            aww.phoneNumber = phoneNumber ? String(phoneNumber).trim() : '';
        }
        if (assignedVillages !== undefined) {
            aww.assignedVillages = assignedVillages ? String(assignedVillages).trim() : '';
        }
        if (isActive !== undefined) {
            if (typeof isActive !== 'boolean') {
                return res.status(400).json({ message: 'isActive must be a boolean' });
            }
            aww.isActive = isActive;
        }

        await aww.save();

        return res.status(200).json({
            message: 'AWW updated successfully',
            aww,
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error updating AWW',
            error: error.message,
        });
    }
}

async function getawwPerformance(req, res){
    try {
        const performanceData = await counsellingModel.aggregate([
            {
                $group: {
                    _id: "$awwId",
                    totalSessions: { $sum: 1 },
                    completedSessions: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
                    pendingSessions: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
                    inProgressSessions: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "awwDetails"
                }
            },
            { $unwind: "$awwDetails" },
            {
                $match: {
                    "awwDetails.role": "aww",
                    "awwDetails.isActive": { $ne: false }
                }
            },
            {
                $project: {
                    _id: 0,
                    awwId: "$_id",
                    name: "$awwDetails.username",
                    email: "$awwDetails.email",
                    totalSessions: 1,
                    completedSessions: 1,
                    pendingSessions: 1,
                    inProgressSessions: 1,
                    completionRate: {
                        $cond: [
                            { $gt: ["$totalSessions", 0] },
                            { $round: [{ $multiply: [{ $divide: ["$completedSessions", "$totalSessions"] }, 100] }, 0] },
                            0
                        ]
                    }
                }
            },
            {
                $sort: { totalSessions: -1 }
            }
        ]);

        return res.status(200).json({
            message: 'AWW performance data fetched successfully',
            data: performanceData
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error fetching AWW performance data',
            error: error.message,
        });
    }
}

module.exports = { getAllMothers, getHighRiskMothers, getDashboardData, getSessions, getAllAWWs, getAWWById, updateAWW, getawwPerformance };