const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
    {
    username: {
        type: String,
        required: true,
        unique: true, 
        trim: true //to avoid spaces in the username which gets stored in the database
    },
    email: {
        type: String,
        unique: true,
        required: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
   phoneNumber: {
        type: String,
        trim: true
    },
    role: {
        type: String,
        default: "aww",
        enum: ['aww', 'admin']
    },
    assignedVillages: {
        type: String,
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    }


},{
    timestamps: true
})

userSchema.index({ role: 1, isActive: 1 });


const userModel = mongoose.model('user', userSchema)



module.exports = userModel 