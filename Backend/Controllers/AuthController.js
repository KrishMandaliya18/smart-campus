const User = require('../Models/User'); 
const bcrypt = require('bcryptjs');
const Attendance = require('../Models/Attendance'); 
const jwt = require('jsonwebtoken');



exports.signup = async (req, res) => {
    try {
        const { name, email, password, role, enrollmentNumber, secretKey } = req.body;

        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: "User already exists" });

        let universityId;

        if (role === 'admin') {
            if (!secretKey || secretKey.trim() !== process.env.ADMIN_SECRET) {
                console.log("DEBUG: Admin Secret Check Failed", { received: secretKey, expected: process.env.ADMIN_SECRET });
                return res.status(403).json({ msg: "Invalid Secret Key for Admin" });
            }
            universityId = `ADM-${Math.floor(1000 + Math.random() * 9000)}`;
        } else if (role === 'hod') {
            if (!secretKey || secretKey.trim() !== process.env.HOD_SECRET) {
                return res.status(403).json({ msg: "Invalid Secret Key for HOD" });
            }
            universityId = `HOD-${Math.floor(1000 + Math.random() * 9000)}`;
        } else if (role === 'teacher') {
            if (!secretKey || secretKey.trim() !== process.env.TEACHER_SECRET) {
                return res.status(403).json({ msg: "Invalid Secret Key for Teacher" });
            }
            universityId = `TCH-${Math.floor(1000 + Math.random() * 9000)}`;
        } else {
            if (!enrollmentNumber || enrollmentNumber.trim() === "") {
                return res.status(400).json({ msg: "Enrollment Number is required for Students" });
            }
            universityId = enrollmentNumber;
        }

        const existingId = await User.findOne({ universityId });
        if (existingId) {
            return res.status(400).json({ msg: "This Enrollment Number is already registered" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        
        user = new User({
            name,
            email,
            password: hashedPassword,
            role,
            universityId,
            isLoggedIn: true, 
            lastActiveAt: new Date()
        });

        await user.save();

        
        if (global.io) {
            global.io.emit('statusChanged', { userId: user._id, isLoggedIn: true });
        }
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '7d' }
        );

        res.status(201).json({ 
            msg: "User registered successfully", 
            token,
            user: {
                id: user._id,
                name: user.name,
                role: user.role,
                email: user.email,
                universityId: user.universityId,
                isLoggedIn: true 
            }
        });

    } catch (err) {
        console.error("Signup Error:", err.message);
        res.status(500).json({ msg: "Server Error: " + err.message });
    }
};

exports.getStudents = async (req, res) => {
    try {
        
        const students = await User.find({ role: 'student' }).select('-password');
        res.json(students);
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};
        
exports.login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        const normalizedRole = role.toLowerCase(); 

        const user = await User.findOne({ email, role: normalizedRole });
        
        if (!user) {
            return res.status(400).json({ msg: "Invalid Credentials or Role" });
        }




if (user.isLoggedIn) {
            const now = new Date();
            const lastActive = new Date(user.lastActiveAt);
            const diffInMinutes = (now - lastActive) / 60000;

if (diffInMinutes < 15) {
                return res.status(400).json({ msg: "User already logged in on another device/tab." });
            }
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: "Invalid Credentials" });
        }


user.isLoggedIn = true;
user.lastActiveAt = new Date();
        await user.save();
        global.io.emit('statusChanged', { userId: user._id, isLoggedIn: true });

        const token = jwt.sign(
            { id: user._id, role: user.role }, 
            process.env.JWT_SECRET || 'secret', 
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                role: user.role,
                universityId: user.universityId
            }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
};


exports.heartbeat = async (req, res) => {
    try {
        const { userId } = req.body;
        if (!userId) return res.status(400).send("User ID required");

        await User.findByIdAndUpdate(userId, { 
            lastActiveAt: new Date() 
        });

        res.status(200).json({ status: "alive" });
    } catch (err) {
        res.status(500).send("Heartbeat error");
    }
};

exports.getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');

        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User nahi mila' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};


exports.updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (user) {
         
            user.name = req.body.name || user.name;
            user.email = req.body.email || user.email;
            
            user.universityId = req.body.universityId || user.universityId;
            
            if (req.body.password && req.body.password.trim() !== "") {
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(req.body.password, salt);
            }

            const updatedUser = await user.save();

            res.json({
                _id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                role: updatedUser.role,
                universityId: updatedUser.universityId,
                message: "Profile successfully update ho gayi!"
            });
        } else {
            res.status(404).json({ message: 'User nahi mila' });
        }
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: "Email pehle se register hai" });
        }
        res.status(500).json({ message: 'Update fail ho gaya', error: error.message });
    }
};


exports.getAllStudents = async (req, res) => {
    try {
        const students = await User.find({ role: 'student' }).select('-password');
        res.status(200).json({ success: true, data: students });
    } catch (error) {
        res.status(500).json({ success: false, message: "Data fetch fail", error: error.message });
    }
};


exports.updateStudentByAdmin = async (req, res) => {
    try {
        const { name, email, universityId, password } = req.body;

        
        if (password && password.trim() !== "" && password.length < 6) {
            return res.status(400).json({ message: "Password kam se kam 6 characters ka hona chahiye!" });
        }

        
        if (universityId) {
            const existingStudent = await User.findOne({ universityId });
           
            if (existingStudent && existingStudent._id.toString() !== req.params.id) {
                return res.status(400).json({ message: "Ye University ID pehle se kisi aur student ko assigned hai!" });
            }
        }

        const user = await User.findById(req.params.id);

        if (user) {
            user.name = name || user.name;
            user.email = email || user.email;
            user.universityId = universityId || user.universityId;

            if (password && password.trim() !== "") {
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(password, salt);
            }

            await user.save();
            res.json({ message: "Student updated successfully!" });
        } else {
            res.status(404).json({ message: 'Student nahi mila' });
        }
    } catch (error) {
    
        if (error.code === 11000) {
            return res.status(400).json({ message: "Duplicate data: Ye ID ya Email pehle se exist karta hai!" });
        }
        res.status(500).json({ message: 'Update fail', error: error.message });
    }
};



exports.deleteStudentByAdmin = async (req, res) => {
  try {
    const studentId = req.params.id;


    const student = await User.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const universityId = student.universityId;

    
    await Attendance.deleteMany({ universityId: universityId });

  
    await User.findByIdAndDelete(studentId);

    res.json({ success: true, message: 'Student and their attendance record removed permanently' });
  } catch (error) {
    res.status(500).json({ message: "Server Error: " + error.message });
  }
};


exports.logout = async (req, res) => {
    try {
        const userId = req.user.id; 
        await User.findByIdAndUpdate(userId, { 
            isLoggedIn: false,
            lastActiveAt: new Date()
             
        });
        
        if (global.io) {
            global.io.emit('statusChanged', { userId: userId, isLoggedIn: false });
        }
        
        res.json({ msg: "Logged out successfully" });
    } catch (err) {
        console.error(err.message);
        res.status(500).send("Server Error");
    }
};

exports.logoutOnClose = async (req, res) => {
    try {
        const { email } = req.body;
        if (email) {
        
            await User.findOneAndUpdate(
                { email: email }, 
                { isLoggedIn: false, lastActiveAt: new Date() }
            );
        }
        res.status(200).send("Status updated");
    } catch (err) {
        console.error("Tab close logout error:", err);
        res.status(500).send("Error");
    }
};
exports.forceLogout = async (req, res) => {
    try {
        const { userId } = req.body;
        if (userId) {
            await User.findByIdAndUpdate(userId, { isLoggedIn: false });
        }
        res.json({ msg: "Status Reset" });
    } catch (err) {
        res.status(500).send("Server Error");
    }
};