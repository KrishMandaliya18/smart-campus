const Fee = require('../Models/Fee');
const FeePayment = require('../Models/FeePayment');
const User = require('../Models/User');
const crypto = require('crypto');
const Razorpay = require('razorpay');


const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});


exports.createFee = async (req, res) => {
    console.log("DEBUG: createFee called with body:", req.body);
    try {
        const { title, description, amount, dueDate, feeType, applicableStudents } = req.body;
        
        if (!title || !amount || !dueDate) {
            return res.status(400).json({ msg: "Title, amount, and dueDate are required" });
        }

        const fee = new Fee({
            title,
            description,
            amount,
            dueDate,
            feeType: feeType || 'tuition',
            applicableStudents: applicableStudents || [],
            createdBy: req.user.id
        });
        
        await fee.save();
        res.status(201).json({ msg: "Fee structure created successfully", fee });
    } catch (err) {
        console.error("Create Fee Error:", err);
        res.status(500).json({ msg: "Server Error: " + err.message });
    }
};


exports.getFees = async (req, res) => {
    try {
        const studentId = req.user.id;
        
       
        const fees = await Fee.find({
            isActive: true,
            $or: [
                { applicableStudents: { $size: 0 } }, 
                { applicableStudents: studentId }     
            ]
        }).sort({ dueDate: 1 });

        
        const feesWithStatus = await Promise.all(fees.map(async (fee) => {
            const payment = await FeePayment.findOne({ feeId: fee._id, studentId });
            return {
                ...fee.toObject(),
                paymentStatus: payment?.status || 'pending',
                paymentId: payment?._id
            };
        }));

        res.json(feesWithStatus);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};


exports.getAllFees = async (req, res) => {
    console.log("DEBUG: getAllFees called");
    try {
        const fees = await Fee.find().populate('createdBy', 'name').sort({ dueDate: 1 });
        res.json(fees);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

exports.createRazorpayOrder = async (req, res) => {
    try {
        const { feeId } = req.body;
        const studentId = req.user.id;

        
        const fee = await Fee.findById(feeId);
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

        
        const existingPayment = await FeePayment.findOne({ feeId, studentId, status: 'paid' });
        if (existingPayment) {
            return res.status(400).json({ msg: "Fee already paid" });
        }

        
        const options = {
            amount: Math.round(fee.amount * 100), 
            currency: 'INR',
            receipt: `rcpt_${feeId.toString().slice(-10)}_${studentId.toString().slice(-10)}`,
            notes: {
                feeId: feeId.toString(),
                studentId: studentId.toString(),
                title: fee.title
            }
        };

        console.log("DEBUG: Creating Razorpay order with options:", options);
        const order = await razorpay.orders.create(options);
        console.log("DEBUG: Razorpay order created:", order.id);

        
        let payment = await FeePayment.findOne({ feeId, studentId });
        if (!payment) {
            payment = new FeePayment({
                feeId,
                studentId,
                amount: fee.amount,
                paymentMethod: 'razorpay',
                status: 'pending'
            });
        }

        payment.razorpayOrderId = order.id;
        await payment.save();

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            key: process.env.RAZORPAY_KEY_ID,
            paymentId: payment._id
        });
    } catch (err) {
        console.error("Razorpay Order Error:", err);
        res.status(500).json({ msg: "Error creating order: " + err.message });
    }
};


exports.verifyRazorpayPayment = async (req, res) => {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature, feeId } = req.body;
        const studentId = req.user.id;

     
        const body = razorpayOrderId + '|' + razorpayPaymentId;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest('hex');

        if (expectedSignature !== razorpaySignature) {
            return res.status(400).json({ msg: "Payment verification failed" });
        }

       
        const payment = await FeePayment.findOne({ feeId, studentId, razorpayOrderId });
        if (!payment) {
            return res.status(404).json({ msg: "Payment record not found" });
        }

        payment.status = 'paid';
        payment.razorpayPaymentId = razorpayPaymentId;
        payment.razorpaySignature = razorpaySignature;
        payment.paidAt = new Date();
        await payment.save();

        res.json({ msg: "Payment verified successfully", payment });
    } catch (err) {
        console.error("Payment Verification Error:", err);
        res.status(500).json({ msg: "Server Error: " + err.message });
    }
};


exports.getMyPayments = async (req, res) => {
    try {
        const payments = await FeePayment.find({ studentId: req.user.id })
            .populate('feeId', 'title amount dueDate')
            .sort({ createdAt: -1 });
        res.json(payments);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};


exports.getPayments = async (req, res) => {
    try {
        const payments = await FeePayment.find()
            .populate('feeId', 'title amount')
            .populate('studentId', 'name universityId email')
            .sort({ createdAt: -1 });
        res.json(payments);
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

exports.getPaymentStats = async (req, res) => {
    try {
        const totalFees = await Fee.countDocuments();
        const totalPayments = await FeePayment.countDocuments();
        const paidPayments = await FeePayment.countDocuments({ status: 'paid' });
        const pendingPayments = await FeePayment.countDocuments({ status: 'pending' });
        const totalAmount = await FeePayment.aggregate([
            { $match: { status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        res.json({
            totalFees,
            totalPayments,
            paidPayments,
            pendingPayments,
            totalAmountCollected: totalAmount[0]?.total || 0
        });
    } catch (err) {
        res.status(500).json({ msg: "Server Error" });
    }
};

exports.getFeeStudentStatus = async (req, res) => {
    try {
        const { feeId } = req.params;
        
        const fee = await Fee.findById(feeId);
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

        const students = await User.find({ role: 'student' }).select('name universityId email');

        const payments = await FeePayment.find({ feeId });

        const statusReport = students.map(student => {
            const payment = payments.find(p => p.studentId.toString() === student._id.toString());
            return {
                studentId: student._id,
                name: student.name,
                universityId: student.universityId,
                email: student.email,
                status: payment ? payment.status : 'unpaid',
                paymentId: payment ? payment._id : null,
                paidAt: payment ? payment.paidAt : null
            };
        });

        res.json(statusReport);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};


exports.deleteFee = async (req, res) => {
    try {
        const { id } = req.params;
        const fee = await Fee.findById(id);
        
        if (!fee) return res.status(404).json({ msg: "Fee not found" });

       
        await Fee.findByIdAndDelete(id);
        
        

        res.json({ msg: "Fee structure deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server Error" });
    }
};
