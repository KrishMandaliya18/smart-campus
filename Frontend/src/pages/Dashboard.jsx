import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { Clock, BookOpen, ArrowRight, CheckCircle, Download, Camera, User, X, ShieldCheck, CalendarRange, CreditCard } from 'lucide-react';
import axios from 'axios';

const Dashboard = () => {
  const navigate = useNavigate();
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentInfo, setStudentInfo] = useState({ name: "Student Name", enrollment: "Enrollment No", branch: "Computer Application", term: "Term 6" });
  
  // Modals & Dynamic State Toggles
  const [profileImage, setProfileImage] = useState(null);
  const [isIDCardOpen, setIsIDCardOpen] = useState(false);
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);
  
  // Dynamic persisted check for payment validation state
  const [isFeesPending, setIsFeesPending] = useState(() => {
    const savedStatus = localStorage.getItem('feesPaymentStatus');
    return savedStatus === 'Paid' ? false : true;
  });
  
  // --- STRICT AUTOMATIC TODAY ROUTINE DISPATCHER ---
  const currentDay = useMemo(() => {
    const daysArray = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDayIndex = new Date().getDay();
    return currentDayIndex === 0 ? "Monday" : daysArray[currentDayIndex];
  }, []);

  const fileInputRef = useRef(null);
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  // --- MASTER TIMETABLE MATRIX ---
  const weeklySchedule = {
    Monday: [
      { time: "09:00 AM - 11:00 AM", duration: "2 Hours", type: "Lab", subject: "React Frameworks Practical", room: "Lab 204", color: "bg-emerald-500" },
      { time: "11:00 AM - 12:00 PM", duration: "1 Hour", type: "Lecture", subject: "Software Engineering", room: "LH-02", color: "bg-blue-500" },
      { time: "01:00 PM - 02:00 PM", duration: "1 Hour", type: "Library", subject: "Self Study / Research", room: "Central Library", color: "bg-indigo-500" }
    ],
    Tuesday: [
      { time: "09:00 AM - 11:00 AM", duration: "2 Hours", type: "Lab", subject: "Database Management Lab", room: "Lab 102", color: "bg-amber-500" },
      { time: "11:00 AM - 12:00 PM", duration: "1 Hour", type: "Lecture", subject: "Compiler Design", room: "LH-01", color: "bg-purple-500" },
      { time: "01:00 PM - 02:00 PM", duration: "1 Hour", type: "Library", subject: "Digital Reference Reading", room: "Library Hall B", color: "bg-indigo-500" }
    ],
    Wednesday: [
      { time: "09:00 AM - 10:00 AM", duration: "1 Hour", type: "Lecture", subject: "Computer Networks", room: "LH-03", color: "bg-cyan-500" },
      { time: "10:00 AM - 12:00 PM", duration: "2 Hours", type: "Lab", subject: "Web Development Project", room: "Lab 204", color: "bg-pink-500" },
      { time: "01:00 PM - 03:00 PM", duration: "2 Hours", type: "Seminar", subject: "Aptitude Training", room: "Auditorium", color: "bg-teal-500" }
    ],
    Thursday: [
      { time: "09:00 AM - 10:00 AM", duration: "1 Hour", type: "Lecture", subject: "Compiler Design", room: "LH-01", color: "bg-purple-500" },
      { time: "10:00 AM - 11:00 AM", duration: "1 Hour", type: "Lecture", subject: "Computer Networks", room: "LH-03", color: "bg-cyan-500" },
      { time: "11:00 AM - 12:00 PM", duration: "1 Hour", type: "Library", subject: "Journal Access", room: "Central Library", color: "bg-indigo-500" }
    ],
    Friday: [
      { time: "09:00 AM - 11:00 AM", duration: "2 Hours", type: "Lab", subject: "Network Security Exercises", room: "Network Lab", color: "bg-rose-500" },
      { time: "11:00 AM - 12:00 PM", duration: "1 Hour", type: "Lecture", subject: "React Frameworks", room: "LH-01", color: "bg-emerald-500" },
      { time: "01:00 PM - 02:00 PM", duration: "1 Hour", type: "Sports", subject: "Fitness & Indoor Games", room: "Sports Complex", color: "bg-violet-500" }
    ],
    Saturday: [
      { time: "09:00 AM - 11:00 AM", duration: "2 Hours", type: "Review", subject: "Project Iteration Review", room: "Lab 204", color: "bg-teal-600" },
      { time: "11:00 AM - 01:00 PM", duration: "2 Hours", type: "Lecture", subject: "Industrial Expert Lecture", room: "Seminar Hall", color: "bg-violet-600" },
      { time: "01:30 PM - 02:30 PM", duration: "1 Hour", type: "Library", subject: "Weekly Documentation", room: "Central Library", color: "bg-indigo-500" }
    ]
  };

  useEffect(() => {
    gsap.fromTo(".main-card", 
      { y: 30, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.12, ease: "power2.out" }
    );

    const fetchDashboardData = async () => {
      try {
        const userData = JSON.parse(sessionStorage.getItem('userInfo'));
        let loggedInEnrollment = "";
        
        if (userData) {
          loggedInEnrollment = (userData.enrollment || userData.universityId || "").toString().trim();
          setStudentInfo({
            name: userData.name || "Student Name",
            enrollment: loggedInEnrollment || "Enrollment No",
            branch: userData.branch || "Computer Application",
            term: userData.term || "Term 6"
          });
          
          const savedImage = localStorage.getItem(`profileImage_${loggedInEnrollment}`);
          if (savedImage) setProfileImage(savedImage);
        }
        
        if (userData?.universityId) {
          const res = await axios.get(`/api/attendance/${userData.universityId}`);
          setAttendanceData(res.data.data || []);
        }
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [token]);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file && file.size <= 2 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result;
        setProfileImage(base64Data);
        const userData = JSON.parse(sessionStorage.getItem('userInfo')) || {};
        const currentStudentId = userData.enrollment || userData.universityId || "default";
        localStorage.setItem(`profileImage_${currentStudentId}`, base64Data);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownloadIDCard = () => {
    const printContent = document.getElementById('id-card-print').innerHTML;
    document.body.innerHTML = `<div style="background-color: #020617; min-height: 100vh; display: flex; justify-content: center; align-items: center; padding: 40px;">${printContent}</div>`;
    window.print();
    window.location.reload();
  };

  const handleFeePaymentRedirect = () => {
    navigate('/overview/studentdashboard/fees'); 
  };

  const semesterStats = useMemo(() => {
  if (!attendanceData || attendanceData.length === 0) {
    return { 
      percentage: 0, 
      color: "text-rose-500", 
      bg: "bg-rose-600", 
      wave: "bg-rose-500/30", 
      status: "No Records Found", 
      ring: "ring-rose-500/5" 
    };
  }

  const present = attendanceData.filter(l => l.status === "Present").length;
  const perc = Math.round((present / attendanceData.length) * 100) || 0;

  if (perc >= 75) {
    return { percentage: perc, color: "text-emerald-500", bg: "bg-emerald-600", wave: "bg-emerald-500/30", status: "On Track", ring: "ring-emerald-500/5" };
  } else if (perc >= 60) {
    return { percentage: perc, color: "text-amber-500", bg: "bg-amber-600", wave: "bg-amber-500/30", status: "Average Warning", ring: "ring-amber-500/5" };
  } else {
    return { percentage: perc, color: "text-rose-500", bg: "bg-rose-600", wave: "bg-rose-500/30", status: "Critical Attendance", ring: "ring-rose-500/5" };
  }
}, [attendanceData]);

  return (
    <div className="space-y-8 lg:space-y-10 p-2 relative bg-[#020617] min-h-screen text-slate-200">
      
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="main-card lg:col-span-2 bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5 flex flex-col sm:flex-row items-center sm:items-start gap-8 shadow-2xl">
          <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
          
          <div 
            onClick={() => fileInputRef.current.click()} 
            className="w-36 h-48 bg-slate-900 rounded-2xl border border-white/10 flex flex-col items-center justify-center text-slate-500 relative overflow-hidden cursor-pointer hover:border-indigo-500/40 transition-all flex-shrink-0 shadow-xl group"
          >
            {profileImage ? (
              <>
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity duration-200">
                  <Camera size={24} className="mb-1 text-indigo-400" />
                  <span className="text-[10px] font-black uppercase tracking-wider">Change Photo</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center transition-colors duration-200 group-hover:text-slate-300">
                <Camera size={32} className="text-slate-600 group-hover:text-indigo-400 transition-colors" />
                <span className="text-[10px] font-black uppercase tracking-wider">Upload Photo</span>
              </div>
            )}
          </div>

          <div className="text-center sm:text-left flex-1 py-4">
            <h2 className="text-3xl lg:text-4xl font-black text-white tracking-tight mb-2">{studentInfo.name}</h2>
            <p className="text-sm font-bold text-slate-400 tracking-wide mb-5">Enrolment Id : {studentInfo.enrollment}</p>
            <div className="inline-flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-white/[0.03] border border-white/5 text-[10px] font-black text-orange-400 uppercase tracking-widest rounded-full">{studentInfo.term}</span>
              <span className="px-3 py-1 bg-white/[0.03] border border-white/5 text-[10px] font-black text-yellow-500 uppercase tracking-widest rounded-full">{studentInfo.branch}</span>
            </div>
          </div>
        </div>

        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5 flex flex-col items-center justify-center text-center shadow-2xl">
          <h3 className="font-black text-slate-500 uppercase text-[10px] tracking-[0.3em] mb-6">Semester Attendance</h3>
          <div className={`relative w-28 h-28 bg-slate-900 rounded-full overflow-hidden border-4 border-slate-800 ring-8 ${semesterStats.ring} transition-all duration-300`}>
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <span className="text-xl font-black text-white">{semesterStats.percentage}%</span>
            </div>
            <motion.div initial={{ top: '100%' }} animate={{ top: `${100 - semesterStats.percentage}%` }} transition={{ duration: 1.5 }} className={`absolute inset-0 ${semesterStats.wave}`} />
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }} style={{ top: `${92 - semesterStats.percentage}%` }} className={`absolute left-[-50%] w-[200%] h-[200%] ${semesterStats.bg} rounded-[42%] opacity-40`} />
          </div>
          <p className={`text-[10px] ${semesterStats.color} mt-6 font-black uppercase tracking-widest transition-colors duration-300`}>
            {semesterStats.status}
          </p>
        </div>
      </div>

      {" "}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5 flex flex-col">
          <div className="flex items-center justify-between mb-6">
             <h3 className="font-black text-white uppercase text-xs tracking-widest flex items-center gap-2">
               <CalendarRange className="text-emerald-500" size={16} /> Today's Matrix ({currentDay})
             </h3>
             <span className="px-3 py-1 text-[9px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg uppercase tracking-wider animate-pulse">Running Session</span>
          </div>

          <div className="space-y-4 flex-1">
             {weeklySchedule[currentDay] && weeklySchedule[currentDay].slice(0, 3).map((item, i) => (
                 <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] transition-all">
                    <div className={`w-1 h-12 ${item.color} rounded-full`}></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white">{item.subject}</h4>
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-white/5 text-slate-400 border border-white/5">{item.type}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-[10px] text-slate-500 font-bold uppercase">{item.room}</p>
                        <span className="text-[9px] font-black text-emerald-500/80 bg-emerald-500/5 px-1.5 py-0.2 rounded">{item.duration}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-slate-300 bg-slate-950/50 px-2.5 py-1.5 rounded-lg border border-white/5 font-mono">{item.time}</p>
                    </div>
                 </div>
               ))}
          </div>
        </div>

        <div className="main-card bg-[#0a0f1c] p-8 rounded-[2.5rem] border border-white/5 flex flex-col justify-between">
          <div>
            <h3 className="font-black text-white uppercase text-xs tracking-widest mb-6 flex items-center gap-2">
              <CreditCard className="text-amber-500" size={16} /> Pending Tasks
            </h3>
            
            <AnimatePresence mode="wait">
              {isFeesPending ? (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">Action Required</span>
                    <h4 className="text-sm font-black text-white mt-2">Term 6 Academic College Fees</h4>
                    <p className="text-[10px] text-slate-400 mt-1 font-medium">Kindly submit your semester fees otherwise charges late fees charged</p>
                  </div>
                  <button onClick={handleFeePaymentRedirect} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg flex-shrink-0">
                    Pay Now <ArrowRight size={14} />
                  </button>
                </motion.div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex items-center gap-3 text-emerald-400">
                  <CheckCircle size={20} className="shrink-0" />
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider">No Outstanding Dues</h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">Account verified. Clearance issued across all campus billing modules.</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="mt-6 border-t border-white/5 pt-4 text-center sm:text-left"><p className="text-[10px] text-slate-600 font-bold uppercase tracking-tight">For billing concerns, reach finance registrar wing direct.</p></div>
        </div>
      </div>

      <div className="main-card bg-[#0a0f1c] p-6 rounded-[2rem] border border-white/5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={() => setIsIDCardOpen(true)} className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-slate-900 border border-white/5 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all group">
             <span className="text-slate-500 group-hover:text-emerald-500"><Download size={18} /></span>
             <span className="text-xs font-black text-slate-400 group-hover:text-white uppercase tracking-wider">ID Card</span>
          </button>
          <button onClick={() => setIsSyllabusOpen(true)} className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-slate-900 border border-white/5 hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all group">
             <span className="text-slate-500 group-hover:text-emerald-500"><BookOpen size={18} /></span>
             <span className="text-xs font-black text-slate-400 group-hover:text-white uppercase tracking-wider">Syllabus / Master Table</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isSyllabusOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-slate-950 border border-white/10 rounded-[2.5rem] w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden text-left">
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20"><CalendarRange size={20} /></div>
                  <div>
                    <h2 className="text-lg font-black text-white uppercase tracking-tight">Full Weekly Timetable Matrix</h2>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Complete Academic Schedule (Mon - Sat)</p>
                  </div>
                </div>
                <button onClick={() => setIsSyllabusOpen(false)} className="p-2 bg-slate-900 text-slate-400 hover:text-white border border-white/5 rounded-full"><X size={16} /></button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-6 bg-slate-950/50">
                {Object.entries(weeklySchedule).map(([dayName, daySlots]) => (
                  <div key={dayName} className="space-y-2">
                    <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest pl-1 mb-2 border-l-2 border-indigo-500/50">{dayName}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {daySlots.map((slot, index) => (
                        <div key={index} className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 flex flex-col justify-between gap-2 hover:border-white/10 transition-colors">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="text-xs font-bold text-white leading-tight">{slot.subject}</h4>
                              <span className="px-1.5 py-0.5 rounded text-[7px] font-black uppercase bg-white/5 text-slate-400 shrink-0">{slot.type}</span>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-1 uppercase font-medium">{slot.room} • {slot.duration}</p>
                          </div>
                          <span className="text-[10px] font-mono font-black text-slate-300 bg-slate-950 px-2 py-1 rounded border border-white/[0.03] text-center self-start w-full">
                            {slot.time.split(" - ")[0]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isIDCardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="w-full max-w-[350px] relative flex flex-col">
              
              <div className="flex justify-end mb-2 mr-1">
                <button 
                  onClick={() => setIsIDCardOpen(false)} 
                  className="flex items-center gap-1 text-[11px] font-black text-[#e05353] hover:text-rose-400 transition-colors uppercase tracking-widest bg-transparent border-none outline-none cursor-pointer"
                >
                  <X size={12} className="stroke-[4]" /> Close
                </button>
              </div>

              <div id="id-card-print" className="w-full">
                <div className="w-full bg-[#0d1c33] border border-white/10 rounded-[1.8rem] p-6 flex flex-col items-center relative overflow-hidden text-center shadow-[0_20px_40px_-10px_rgba(0,0,0,0.6)]">
                  <div className="absolute top-0 inset-x-0 h-[4px] bg-gradient-to-r from-[#1e7fff] via-[#1ae293] to-[#ff991f]" />
                  <h1 className="text-sm font-black tracking-[0.14em] text-white mt-2 uppercase">SMART AI CAMPUS</h1>
                  <p className="text-[8px] text-[#8ea5cc] font-extrabold uppercase tracking-[0.1em] mt-0.5"></p>Student
                  <div className="w-full h-[1px] bg-white/10 my-4" />
                  <div className="w-[115px] h-[135px] bg-[#071121] rounded-xl border border-white/10 overflow-hidden flex items-center justify-center shrink-0 mb-4 shadow-inner">
                    {profileImage ? <img src={profileImage} alt="Profile Card" className="w-full h-full object-cover" /> : <User size={40} className="text-slate-700" />}
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tight leading-none lowercase first-letter:uppercase">{studentInfo.name}</h2>
                  <p className="text-[11px] font-black text-[#00cbd1] uppercase tracking-[0.12em] mt-1.5">{studentInfo.branch}</p>
                  <div className="bg-[#091526] border border-white/5 w-full rounded-xl p-4 mt-4 space-y-2.5 text-left text-[10px]">
                    <div className="flex justify-between items-center"><span className="text-[#647c9d] font-bold uppercase tracking-wide">Enrollment:</span><span className="text-slate-200 font-black tracking-wider">{studentInfo.enrollment}</span></div>
                    <div className="flex justify-between items-center"><span className="text-[#647c9d] font-bold uppercase tracking-wide">Status:</span><span className="text-[#2be29c] font-black uppercase flex items-center gap-1 tracking-wide text-[9px]"><ShieldCheck size={11} className="fill-[#2be29c]/5" /> Registered</span></div>
                    <div className="flex justify-between items-center"><span className="text-[#647c9d] font-bold uppercase tracking-wide">Academic Year:</span><span className="text-slate-200 font-black tracking-wider">2023-2026</span></div>
                  </div>
                  <div className="w-full flex justify-center mt-5">
                    <div className="w-full max-w-[140px] h-[22px] bg-white/[0.02] border border-white/5 rounded-md flex items-center justify-between px-3 opacity-30 shrink-0">
                      {[...Array(20)].map((_, idx) => (
                        <div key={idx} className="bg-white h-3 rounded-sm" style={{ width: idx % 3 === 0 ? '3px' : idx % 4 === 0 ? '1px' : '2px' }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full">
                <button 
                  onClick={handleDownloadIDCard} 
                  className="mt-3 w-full flex items-center justify-center gap-2 bg-[#2be29c] hover:bg-[#20c083] text-[#052418] font-black uppercase text-[11px] tracking-widest py-3.5 rounded-xl shadow-xl transition-all border-none outline-none cursor-pointer"
                >
                  <Download size={13} className="stroke-[3.5]" /> Download ID Card
                </button>
              </div>

            </div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Dashboard;