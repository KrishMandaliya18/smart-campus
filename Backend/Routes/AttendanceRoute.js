const express = require('express');
const router = express.Router();
const attendanceController = require('../Controllers/AttendanceController');

router.post('/toggle', attendanceController.toggleAttendance);


router.get('/:universityId', attendanceController.getStudentAttendance);

module.exports = router;