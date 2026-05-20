const express = require('express');
const router = express.Router();
const { 
    signup, 
    login, 
    logout, 
    forceLogout, 
    getAllStudents, 
    getStudents,
    updateStudentByAdmin, 
    deleteStudentByAdmin, 
    getUserProfile, 
    updateUserProfile 
} = require('../Controllers/AuthController');

const { protect, isAdmin } = require('../Middleware/auth');

router.post('/signup', signup);
router.get('/students', getStudents); 
router.post('/login', login);
router.post('/logout', protect, logout);
router.post('/force-logout', forceLogout); 
router.get('/profile', protect, getUserProfile);
router.put('/profile/update', protect, updateUserProfile);


router.get('/all-students', protect, isAdmin, getAllStudents);

router.put('/update-student/:id', protect, isAdmin, updateStudentByAdmin);

router.delete('/delete-student/:id', protect, isAdmin, deleteStudentByAdmin);

module.exports = router;

