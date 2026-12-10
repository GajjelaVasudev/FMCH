const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    questions:{
        type: String,
        required: true,
        trim: true
    },
    type:{
        type: String,
        enum: ['text', 'number', 'boolean'],
        required: true
    },
    active:{
        type: Boolean,
        default: true
    }
},{
    timestamps: true
})

const questionModel = mongoose.model('question', questionSchema);

module.exports = questionModel;