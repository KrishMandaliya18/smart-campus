const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subject: { type: String, required: true },
    fileName: { type: String, required: true }, 
    filePath: { type: String, required: true }, 
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    createdAt: { type: Date, default: Date.now },

}, {
    timestamps: true
    }
);

module.exports = mongoose.model('Assignment', assignmentSchema);