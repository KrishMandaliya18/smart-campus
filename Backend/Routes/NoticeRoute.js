const express = require('express');
const router = express.Router();
const { protect, isStaff } = require('../Middleware/auth');
const { createNotice, getNotices, deleteNotice, updateNotice } = require('../Controllers/NoticeController');


router.post('/add', protect, isStaff, createNotice);

router.get('/all', getNotices);


router.delete('/:id', deleteNotice);

router.put('/:id', updateNotice);

module.exports =  router;