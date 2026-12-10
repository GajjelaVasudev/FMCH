const mongoose = require('mongoose')

const motherSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true,
            trim:true
        },
        age:{
            type: Number,
            required: true
        },
        phoneNumber:{
            type: String,
            trim: true
        },
        village: {
            type: String,
            trim: true,
            required: true

        },
        pregnancyStatus: {
        type: String,
        enum: [
        "pregnant",
        "postpartum",
        "not-pregnant"
        ] ,
        default: "pregnant"  
        },
        assignedAWW:{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'user' },
        trimester: {
            type: String,
            enum: ['first', 'second', 'third'],
            default: 'first'
        },
        risklevel: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'low'
        },
        nextCounsellingDate: {
            type: Date,
            default: null
    },
        followUpRequired:{
            type:Boolean,
            default:false
    }
},  
    {
    timestamps: true
    }
)

motherSchema.index({ assignedAWW: 1, nextCounsellingDate: 1 });
motherSchema.index({ assignedAWW: 1, risklevel: 1 });
motherSchema.index({ risklevel: 1 });

const motherModel = mongoose.model('mother', motherSchema);

module.exports = motherModel;