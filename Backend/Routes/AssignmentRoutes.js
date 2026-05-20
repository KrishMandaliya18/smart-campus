const express = require('express');
const router = express.Router();
const { uploadAssignment, getAssignments, deleteAssignment } = require('../Controllers/AssignmentController');
const upload = require('../Middleware/multer');
const { protect, isAdmin } = require('../Middleware/auth'); 

router.post('/upload', protect, isAdmin, upload.single('file'), uploadAssignment);

router.get('/all', protect, getAssignments);

router.delete('/delete/:id', protect, isAdmin, deleteAssignment);

module.exports = router;