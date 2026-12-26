const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    conversationId: { type: String, required: true, unique: true, index: true },
    rating: {
        type: String,
        required: true,
        enum: ['very_helpful', 'helpful', 'average', 'not_helpful', 'poor']
    },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
    submittedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('ChatFeedback', schema);
