import React, { useState, useEffect, useRef } from 'react';
import { UploadCloud, FileText, Trash2, PlusCircle, ClipboardList, Calendar, Eye, Award } from 'lucide-react';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
// Import xlsx to read Excel sheets on frontend
import * as XLSX from 'xlsx';

const UploadNotes = () => {
  // Added Result option in categories
  const categories = [
    { name: 'Assignments', icon: <ClipboardList size={18} /> },
    { name: 'Time Table', icon: <Calendar size={18} /> },
    { name: 'Result', icon: <Award size={18} /> },
  ];

  const [activeCategory, setActiveCategory] = useState('Assignments');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  
  // Current Logged-in Student Info for local filtering if needed
  const currentUser = JSON.parse(sessionStorage.getItem('userInfo')) || {};

  const fetchMaterials = async () => {
    try {
      const response = await axios.get('/api/assignments/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMaterials(response.data);
    } catch (error) {
      console.error("Error fetching materials", error);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  // Handler for reading and uploading files
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Excel Specific Processing for Result Category
    if (activeCategory === 'Result') {
      const fileExtension = file.name.split('.').pop().toLowerCase();
      if (fileExtension !== 'xlsx' && fileExtension !== 'xls' && fileExtension !== 'csv') {
        toast.error("Please upload only Excel files (.xlsx, .xls, .csv) for results!", { theme: "dark" });
        event.target.value = null;
        return;
      }
      
      // Reading excel structure before pushing to DB
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          
          console.log("Parsed Excel Data structure:", jsonData);
          // Standard check to ensure table headers match enrollment filtering requirements
          if(jsonData.length > 0 && !jsonData[0].hasOwnProperty('enrollment')) {
            toast.warn("Excel sheet must contain an 'enrollment' column!", { theme: "dark" });
          }
        } catch (err) {
          console.error("Excel tracking conversion error", err);
        }
      };
      reader.readAsArrayBuffer(file);
    }

    // Standard Form Data payload for backend
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name); 
    formData.append('subject', activeCategory); // Categories act as targets

    try {
      setLoading(true);
      const response = await axios.post('/api/assignments/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      
      if(response.data.newAssignment) {
          setMaterials([response.data.newAssignment, ...materials]);
      } else {
          fetchMaterials();
      }
      toast.success(`${file.name} successfully deployed under ${activeCategory}!`, {
        position: "top-right",
        autoClose: 3000,
        theme: "dark",
      });
    } catch (error) {
      toast.error("Upload process failed!", { position: "top-right", theme: "dark" });
    } finally {
      setLoading(false);
      event.target.value = null;
    }
  };

  const handleDeleteClick = (id) => {
    toast.warn(
      ({ closeToast }) => (
        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-black uppercase tracking-widest text-white">Confirm Delete Action?</p>
          <div className="flex gap-2">
            <button 
              onClick={() => { executeDelete(id); closeToast(); }}
              className="bg-rose-500 text-white px-4 py-1.5 rounded-lg text-[9px] font-black uppercase"
            >
              Yes, Delete
            </button>
            <button onClick={closeToast} className="bg-slate-700 text-white px-4 py-1.5 rounded-lg text-[9px] font-black uppercase">
              Cancel
            </button>
          </div>
        </div>
      ),
      { position: "top-center", autoClose: false, closeOnClick: false, draggable: false, theme: "dark" }
    );
  };

  const executeDelete = async (id) => {
    try {
      await axios.delete(`/api/assignments/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMaterials(materials.filter(m => m._id !== id));
      toast.info("Record safely eliminated", { position: "top-right", autoClose: 2000, theme: "dark" });
    } catch (error) {
      toast.error("Deletion execution halted.", { theme: "dark" });
    }
  };

  // Filtering Logic: If admin uploads globally, frontend separates by subject category.
  // Student view container filter will map student's sessionStorage data matching their layout profile.
  const filteredMaterials = materials.filter(m => m.subject === activeCategory);

  return (
    <div className="h-full flex flex-col space-y-6 font-sans p-2 overflow-hidden">
      <ToastContainer />
        
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase">
          Material <span className="text-emerald-500 text-3xl">Hub</span>
        </h2>
        
        {/* Navigation Categories Tabs Wrapper */}
        <div className="flex gap-2 p-1 bg-slate-900/80 rounded-2xl border border-white/5 shadow-2xl">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setActiveCategory(cat.name)}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black transition-all ${
                activeCategory === cat.name 
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                : 'text-slate-500 hover:text-white'
              }`}
            >
              {cat.icon} {cat.name.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
        
        {/* Left Interactive Zone: Upload Drop Box Container */}
        <div className="flex flex-col space-y-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept={activeCategory === 'Result' ? ".xlsx,.xls,.csv" : ".pdf,.docx,.pptx,.jpg,.png"}
          />
          <div 
            onClick={() => !loading && fileInputRef.current.click()}
            className={`flex-1 bg-slate-900/40 border-2 border-dashed border-slate-800 rounded-[2.5rem] flex flex-col items-center justify-center hover:border-emerald-500/40 transition-all group cursor-pointer shadow-inner min-h-[300px] ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="w-24 h-24 bg-emerald-500/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-emerald-500/10">
              <UploadCloud size={48} className={loading ? "animate-bounce text-emerald-500" : "text-emerald-500/80"} />
            </div>
            <h3 className="text-lg font-black text-white uppercase tracking-tighter">
              {loading ? 'Processing Document...' : `Upload ${activeCategory}`}
            </h3>
            <p className="text-slate-600 text-[10px] mt-2 font-bold uppercase tracking-widest leading-none">
              {activeCategory === 'Result' ? 'Excel sheets containing Student Enrollment parameters' : 'PDF, DOCX, PPT, Image formats up to 50MB'}
            </p>
            <div className="mt-8 px-10 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs flex items-center gap-2 shadow-2xl transition-all active:scale-95">
              <PlusCircle size={16} /> ADD {activeCategory.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Right Active System Container Display */}
        <div className="bg-[#0a0f1c]/60 rounded-[2.5rem] border border-white/5 flex flex-col overflow-hidden backdrop-blur-xl shadow-2xl">
          <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
            <h4 className="font-black text-white uppercase tracking-widest text-[11px] italic">Recent {activeCategory} logs</h4>
            <span className="text-[9px] font-black text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-lg uppercase tracking-widest">
              {filteredMaterials.length} Entry(s)
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
            {filteredMaterials.length > 0 ? (
              <div className="grid gap-3">
                {filteredMaterials.map((file) => (
                  <div key={file._id} className="flex items-center justify-between p-4 bg-white/[0.03] border border-white/5 rounded-2xl hover:bg-white/[0.06] transition-all group border-l-2 border-l-transparent hover:border-l-emerald-500">
                    <div className="flex items-center gap-4 overflow-hidden">
                      <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-black text-white truncate leading-none mb-1">{file.title || file.name}</p>
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight">
                          {new Date(file.createdAt).toLocaleDateString()} • {new Date(file.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' , hour12: true})}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 shrink-0">
                      <a 
                        href={`http://localhost:5000/${file.filePath}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="p-2 text-slate-500 hover:text-emerald-500 transition-colors"
                      >
                        <Eye size={18} />
                      </a>
                      <button 
                        onClick={() => handleDeleteClick(file._id)}
                        className="p-2 text-slate-500 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center opacity-30 italic">
                <FileText size={48} className="text-slate-600 mb-4" />
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-600">No {activeCategory} records available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadNotes;