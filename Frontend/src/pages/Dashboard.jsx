import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { Clock, BookOpen, Bell, ArrowRight, CheckCircle, Download, Camera, User, X, ShieldCheck } from 'lucide-react';
import axios from 'axios';

const Dashboard = () => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState({ name: "Student Name", enrollment: "Enrollment No", branch: "Computer Science", term: "Term 6" });
  
  // States for Image & Modal
  const [profileImage, setProfileImage] = useState(null);
  const [isIDCardOpen, setIsIDCardOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    // GSAP Animation
    gsap.fromTo(".main-card", 
      { y: 30, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.15, ease: "power2.out" }
    );

    const fetchDashboardData = async () => {
      try {
        const userData = JSON.parse(sessionStorage.getItem('userInfo'));
        if (userData) {
          setStudentInfo({
            name: userData.name || "Student Name",
            enrollment: userData.enrollment || userData.universityId || "Enrollment No",
            branch: userData.branch || "Computer Science",
            term: userData.term || "Term 6"
          });
          if (userData.profileImage) {
            setProfileImage(userData.profileImage);
          }
        }
        
        if (userData?.universityId) {
          const res = await axios.get(`/api/attendance/${userData.universityId}`);
          setAttendanceData(res.data.data);
        }
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result);
        try {
          const userData = JSON.parse(sessionStorage.getItem('userInfo')) || {};
          userData.profileImage = reader.result;
          sessionStorage.setItem('userInfo', JSON.stringify(userData));
        } catch (error) {
          console.error("Failed to save image", error);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownloadIDCard = () => {
    const printContent = document.getElementById('id-card-print').innerHTML;
    
    document.body.innerHTML = `
      <div style="background-color: #0a0f1c; min-height: 100vh; display: flex; justify-content: center; align-items: center; padding: 40px;">
        ${printContent}
      </div>
    `;
    window.print();
    window.location.reload();
  };

  // --- 4 Month Semester Calculation Logic ---
  const semesterStats = useMemo(() => {
    if (attendanceData.length === 0) return { percentage: 0, color: "text-slate-500", bg: "bg-slate-500", status: "No Data" };
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const last4Months = [];
    for (let i = 0; i < 4; i++) {
      let m = currentMonth - i;
      let y = currentYear;
      if (m < 0) { m += 12; y -= 1; }
      last4Months.push({ month: m, year: y });
    }

    const filtered = attendanceData.filter(log => 
      last4Months.some(m => m.month === log.month && m.year === log.year)
    );

    const present = filtered.filter(l => l.status === "Present").length;
    const total = filtered.length;
    const perc = total > 0 ? Math.round((present / total) * 100) : 0;

    let colorConfig = { color: "text-rose-500", bg: "bg-rose-600", wave: "bg-rose-500/30", status: "Low Attendance" };
    if (perc >= 75) {
      colorConfig = { color: "text-emerald-500", bg: "bg-emerald-600", wave: "bg-emerald-500/30", status: "On Track" };
    } else if (perc >= 60) {
      colorConfig = { color: "text-amber-500", bg: "bg-amber-600", wave: "bg-amber-500/30", status: "Average" };
    }
    return { percentage: perc, ...colorConfig };
  }, [attendanceData]);

  return (
    <div className="space-y-8 lg:space-y-10 p-2 relative">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Student Profile Card */}
        <div className="main-card lg:col-span-2 bg-[#0a0f1c] p-8 lg:p-10 rounded-[2.5rem] border border-white/5 flex flex-col sm:flex-row items-center sm:items-start gap-8 shadow-2xl relative overflow-hidden group">
          <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />

          {/* Big Rectangle Profile Picture */}
          <div 
            onClick={() => fileInputRef.current.click()}
            className="w-36 h-48 bg-slate-900 rounded-2xl border border-white/10 flex flex-col items-center justify-center text-slate-500 relative overflow-hidden group/img cursor-pointer hover:border-emerald-500/40 transition-all flex-shrink-0 shadow-xl"
          >
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 p-4 text-center">
                <Camera size={32} className="text-slate-600 group-hover/img:text-emerald-500 transition-colors" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 group-hover/img:text-white">Upload Photo</span>
              </div>
            )}
            {profileImage && (
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                <Camera size={24} className="mb-1 text-emerald-400" />
                <span className="text-[9px] font-black uppercase tracking-widest">Change Photo</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="text-center sm:text-left flex-1 py-4">
            <h2 className="text-3xl lg:text-4xl font-black text-white tracking-tight mb-2">{studentInfo.name}</h2>
            <p className="text-sm font-bold text-slate-400 tracking-wide mb-5">{studentInfo.enrollment}</p>
            <div className="inline-flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-white/[0.03] border border-white/5 text-[10px] font-black text-slate-400 uppercase tracking-widest rounded-full">{studentInfo.term}</span>
              <span className="px-3 py-1 bg-white/[0.03] border border-white/5 text-[10px] font-black text-emerald-500 uppercase tracking-widest rounded-full">{studentInfo.branch}</span>
            </div>
          </div>
        </div>

        {/* Attendance Card */}
        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5 flex flex-col items-center justify-center text-center shadow-2xl">
          <h3 className="font-black text-slate-500 uppercase text-[10px] tracking-[0.3em] mb-6">Semester Attendance</h3>
          <div className={`relative w-28 h-28 lg:w-32 lg:h-32 bg-slate-900 rounded-full overflow-hidden border-4 border-slate-800 shadow-2xl ring-8 ${
            semesterStats.percentage >= 75 ? 'ring-emerald-500/5' : semesterStats.percentage >= 60 ? 'ring-amber-500/5' : 'ring-rose-500/5'
          }`}>
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <span className="text-xl lg:text-2xl font-black text-white">{semesterStats.percentage}%</span>
            </div>
            <motion.div initial={{ top: '100%' }} animate={{ top: `${100 - semesterStats.percentage}%` }} transition={{ duration: 2 }} className={`absolute inset-0 ${semesterStats.wave}`} />
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }} style={{ top: `${90 - semesterStats.percentage}%` }} className={`absolute left-[-50%] w-[200%] h-[200%] ${semesterStats.bg} rounded-[40%] opacity-80`} />
          </div>
          <p className={`text-[10px] ${semesterStats.color} mt-6 font-black uppercase tracking-widest`}>{semesterStats.status}</p>
          <p className="text-[9px] text-slate-600 mt-1 uppercase font-bold tracking-tighter">(Based on Last 4 Months)</p>
        </div>
      </div>

      {/* Schedule & Tasks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Today's Schedule */}
        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5">
          <div className="flex justify-between items-center mb-6">
             <h3 className="font-black text-white uppercase text-xs tracking-widest flex items-center gap-2"><Clock className="text-emerald-500" size={16} /> Today's Schedule</h3>
             <span className="text-[10px] text-slate-500 font-bold">14 March, 2026</span>
          </div>
          <div className="space-y-4">
             {[
               { time: "09:00 AM", subject: "Software Engineering", room: "Lab 204", color: "bg-blue-500" },
               { time: "11:30 AM", subject: "React Frameworks", room: "LH-01", color: "bg-emerald-500" },
               { time: "02:00 PM", subject: "Database Systems", room: "LH-05", color: "bg-amber-500" },
             ].map((item, i) => (
               <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-all">
                  <div className={`w-1 h-10 ${item.color} rounded-full`}></div>
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-white">{item.subject}</h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase">{item.room}</p>
                  </div>
                  <div className="text-right"><p className="text-xs font-black text-slate-300">{item.time}</p></div>
               </div>
             ))}
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5">
          <h3 className="font-black text-white uppercase text-xs tracking-widest mb-6 flex items-center gap-2"><BookOpen className="text-emerald-500" size={16} /> Pending Tasks</h3>
          <div className="space-y-4">
             {[
               { task: "Submit SE Project", due: "2 days left" },
               { task: "React UI Fixes", due: "5 days left" },
             ].map((item, i) => (
               <div key={i} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                 <div>
                   <h4 className="text-sm font-bold text-white">{item.task}</h4>
                   <p className="text-[10px] text-rose-500 font-black uppercase mt-1">{item.due}</p>
                 </div>
                 <button className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl hover:bg-emerald-500 transition-all"><ArrowRight size={16} /></button>
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="main-card bg-[#0a0f1c] p-6 rounded-[2rem] border border-white/5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
           {[
             { name: "ID Card", icon: <Download size={18} />, action: () => setIsIDCardOpen(true) },
             { name: "Syllabus", icon: <BookOpen size={18} />, action: () => {} },
             { name: "Leave", icon: <Bell size={18} />, action: () => {} },
             { name: "Results", icon: <CheckCircle size={18} />, action: () => {} },
           ].map((action, i) => (
             <button key={i} onClick={action.action} className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-slate-900 border border-white/5 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all group">
                <span className="text-slate-500 group-hover:text-emerald-500">{action.icon}</span>
                <span className="text-xs font-black text-slate-400 group-hover:text-white uppercase">{action.name}</span>
             </button>
           ))}
        </div>
      </div>

      {/* --- ID CARD MODAL POPUP --- */}
      {/* --- ID CARD MODAL POPUP --- */}
      <AnimatePresence>
        {isIDCardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-950 border border-white/10 rounded-[2.5rem] p-6 w-full max-w-sm relative flex flex-col items-center shadow-2xl pt-14" 
              // pt-14 add kiya taaki close button upar alag se space le aur details par overlap na kare
            >
              
              {/* CLEARLY VISIBLE CLOSE BUTTON */}
              <button 
                onClick={() => setIsIDCardOpen(false)} 
                className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-600 border border-rose-500/20 rounded-full text-rose-500 hover:text-white font-black text-[10px] uppercase tracking-widest transition-all duration-200 shadow-lg shadow-rose-950/20"
                title="Close Modal"
              >
                <X size={14} className="stroke-[3]" /> Close
              </button>

              {/* ID Card Wrapper for Downloading/Printing */}
              <div id="id-card-print" className="w-full flex flex-col items-center">
                <div className="w-full border border-white/10 rounded-[2rem] p-6 bg-gradient-to-b from-slate-900 via-[#0d1527] to-slate-950 shadow-inner flex flex-col items-center relative overflow-hidden text-center">
                  
                  {/* Glowing Top bar & College Name */}
                  <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-500 via-emerald-500 to-amber-500" />
                  
                  <h1 className="text-sm font-black tracking-[0.2em] uppercase text-white mt-2">UNIVERSITY COLLEGE</h1>
                  <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Faculty of Engineering & Tech</p>

                  <hr className="w-full border-white/5 my-4" />

                  {/* Center Student Photo */}
                  <div className="w-32 h-40 bg-slate-950 rounded-xl border-2 border-white/10 shadow-2xl overflow-hidden mb-4 flex items-center justify-center flex-shrink-0">
                    {profileImage ? (
                      <img src={profileImage} alt="ID Photo" className="w-full h-full object-cover" />
                    ) : (
                      <User size={48} className="text-slate-800" />
                    )}
                  </div>

                  {/* Student Credentials */}
                  <h2 className="text-xl font-black text-white tracking-tight leading-tight">{studentInfo.name}</h2>
                  <p className="text-xs font-black text-emerald-500 uppercase tracking-widest mt-1">{studentInfo.branch}</p>
                  
                  <div className="bg-white/[0.02] border border-white/5 w-full rounded-xl p-3 mt-4 space-y-1.5 text-left">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-500 font-bold uppercase">Enrollment:</span>
                      <span className="text-slate-300 font-black tracking-wider">{studentInfo.enrollment}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-500 font-bold uppercase">Status:</span>
                      <span className="text-emerald-400 font-black uppercase flex items-center gap-1">
                        <ShieldCheck size={12} /> Registered
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-500 font-bold uppercase">Academic Year:</span>
                      <span className="text-slate-300 font-black">2025-2026</span>
                    </div>
                  </div>

                  {/* Barcode Element */}
                  <div className="w-full h-6 mt-5 bg-white/[0.03] border border-white/5 rounded flex items-center justify-center gap-0.5 opacity-40 px-4">
                    {[...Array(24)].map((_, idx) => (
                      <div key={idx} className="bg-white h-4" style={{ width: `${Math.floor(Math.random() * 3) + 1}px` }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Download Button */}
              <button 
                onClick={handleDownloadIDCard} 
                className="mt-5 w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-xs tracking-wider p-4 rounded-xl shadow-lg transition-all"
              >
                <Download size={16} /> Download ID Card
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Dashboard;