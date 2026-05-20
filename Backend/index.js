require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./Routes/AuthRoute');
const attendanceRoutes = require('./Routes/AttendanceRoute');
const NoticeRoutes = require('./Routes/NoticeRoute');
const app = express();

app.use(cors());
app.use(express.json());


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
const http = require('http');
const { Server } = require('socket.io');


const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", 
        methods: ["GET", "POST"]
    }
});

global.io = io;

io.on('connection', (socket) => {
    console.log('Admin or Student Connected:', socket.id);
});


app.set('socketio', io);

app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);

app.use('/api/notices', NoticeRoutes);


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/assignments', require('./Routes/AssignmentRoutes'));
app.use('/api/fees', require('./Routes/FeeRoute'));

if (!process.env.MONGO_URI) {
    console.error("FATAL ERROR: MONGO_URI is not defined in .env file!");
    process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ DATABASE CONNECTED SUCCESSFULLY"))
    .catch(err => {
        console.error("❌ DATABASE CONNECTION FAILED!");
        console.error("Error Detail:", err.message);
    });

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));