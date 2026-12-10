const userModel = require('../models/users.model');
const motherModel = require('../models/mother.model');
const counsellingModel = require('../models/counselling.model');


async function getHighRiskMothers(req, res) {
    try {
        const highRiskMothers = await motherModel.find({ risklevel: 'high' }).populate('assignedAWW', 'name email phoneNumber');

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
    const totalMothers = await motherModel.countDocuments();
    const highRiskMothers = await motherModel.countDocuments({ risklevel: 'high' });
    const lowRiskMothers = await motherModel.countDocuments({ risklevel: 'low' });
    const mediumRiskMothers = await motherModel.countDocuments({ risklevel: 'medium' });

    const start = new Date()
    start.setHours(0, 0, 0, 0);
    const end = new Date()
    end.setHours(23, 59, 59, 999);

    const completedSessions = await counsellingModel.countDocuments({counsellingDate: {$gte: start, $lte: end}, sessionCompleted: true});


    const sessionsToday = await counsellingModel.countDocuments({counsellingDate: {$gte: start, $lte: end}});
    const pendingSessions = await counsellingModel.countDocuments({counsellingDate: {$gte: start, $lte: end}, status: {$in: ['pending', 'in_progress']}});

    res.status(200).json({
        message: 'Dashboard data fetched successfully',
        data: {
            totalMothers,
            highRiskMothers,
            lowRiskMothers,
            mediumRiskMothers,
            completedSessions,
            sessionsToday,
            pendingSessions
        }
    });
}

async function getSessions(req, res){
    const sessions = await counsellingModel.find()
            .populate("motherId", "name age Village risklevel")
            .populate("awwId", "username email phoneNumber")
    res.status(200).json({
        message: 'Sessions fetched successfully',
        data: sessions, 
        count: sessions.length
    })
}

async function getAllAWWs(req, res){
    const awws = await userModel.find({ role: 'aww'}, "-password");
    //-password is used to exclude the password field from the result

    res.status(200).json({
        message: 'AWWs fetched successfully',
        awws,
        count: awws.length
    })

}

async function getawwPerformance(req, res){
    const awws = await userModel.find({ role: 'aww'}, "-password");
    const performanceData = await counsellingModel.aggregate([
        { $group: {
            _id: "$awwId",
            totalSessions: { $sum: 1 },
            completedSessions: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
            pendingSessions: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
            inProgressSessions: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } }
        }

    },
    { $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "awwDetails"
    }},

    { $unwind: "$awwDetails" },
    {
    $project: {
        _id: 0,
        name: "$awwDetails.username",
        email: "$awwDetails.email",
        totalSessions: 1,
        completedSessions: 1,
        pendingSessions: 1,
        inProgressSessions: 1
    }
},
{
    $sort: { totalSessions: -1 } // Sort by total sessions in descending order
}
]);


    res.status(200).json({
        message: 'AWW performance data fetched successfully',
        data: performanceData
    });
}
module.exports = { getHighRiskMothers, getDashboardData, getSessions, getAllAWWs, getawwPerformance };