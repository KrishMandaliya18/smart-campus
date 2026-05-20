const express = require('express');
const router = express.Router();
const { uploadAssignment, getAssignments, deleteAssignment } = require('../Controllers/AssignmentController');
const upload = require('../Middleware/multer');
const { protect, isAdmin } = require('../Middleware/auth'); 

// Admin upload karega (Ab isme automatic payload interceptor set hai)
router.post('/upload', protect, isAdmin, upload.single('file'), uploadAssignment);

// Student aur Admin dono fetch karenge (Lekin Controller automatic dynamic filter laga dega)
router.get('/all', protect, getAssignments);

// Admin record eliminate karega
router.delete('/delete/:id', protect, isAdmin, deleteAssignment);

module.exports = router;