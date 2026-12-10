const mongoose = require('mongoose');

const counsellingSchema = new mongoose.Schema({
    motherId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'mother',
        required: true
    },
    awwId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    counsellingDate: {
        type: Date,
        required: true
    },
    status:{
        type: String,
        enum: ['completed','in_progress', 'pending'],
        default: 'pending'
    },
    responses: [
    {
        questionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "question",
            required: true
        },
        answer: {
            type: String,
            required: true
        }
    }
],
    recommendations: {
        type: String,
        trim: true
    },
    notes: {
        type: String
    },
    startedAt: {
        type: Date,
        default: Date.now
    },
    completedAt:{
        type: Date,
        default: null
    },
    images: [
        {
            type: String
        }
    ]
},{
    timestamps: true
});

counsellingSchema.index({ motherId: 1, status: 1 });
counsellingSchema.index({ awwId: 1, status: 1, counsellingDate: -1 });

const counsellingModel = mongoose.model('counselling', counsellingSchema);

module.exports = counsellingModel;