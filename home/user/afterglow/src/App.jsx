import React, { useState } from 'react';
import { 
  Sun, Home, Archive, Inbox, BarChart2, Star, Search, 
  Twitter, Instagram, Globe, Calendar, MapPin, Award, 
  Paperclip, X, Mail, CheckCircle2, AlertCircle, Edit3, 
  Clock, Check, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

export default function App() {
  // Form State
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [email, setEmail] = useState('');
  const [activePill, setActivePill] = useState('1 min'); // Set to 1 min by default for easy testing
  const [customNum, setCustomNum] = useState('');
  const [customUnit, setCustomUnit] = useState('months');
  
  // UI State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [calculatedDate, setCalculatedDate] = useState('');

  const quickPills = ['1 min', '1 hour', '1 day', '1 week', '1 month', '6 months', '1 year', '2 years'];

  // File Handling
  const handleFileDrop = (e) => {
    e.preventDefault();
    handleNewFiles(Array.from(e.dataTransfer.files));
  };

  const handleFileSelect = (e) => {
    handleNewFiles(Array.from(e.target.files));
  };

  const handleNewFiles = (newFiles) => {
    const currentSize = files.reduce((acc, f) => acc + f.size, 0);
    const newSize = newFiles.reduce((acc, f) => acc + f.size, 0);
    
    if (currentSize + newSize > 25 * 1024 * 1024) {
      showError("Maximum file size is 25MB total.");
      return;
    }
    setFiles([...files, ...newFiles]);
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const showError = (msg) => {
    setErrorToast(msg);
    setTimeout(() => setErrorToast(''), 4000);
  };

  // Submit Logic
  const getFutureDateObject = () => {
    const now = new Date();
    let multiplier = 1;
    let unit = 'minute';

    if (activePill && activePill !== 'Custom') {
      const parts = activePill.split(' ');
      multiplier = parseInt(parts[0]);
      unit = parts[1];
    } else if (customNum) {
      multiplier = parseInt(customNum);
      unit = customUnit;
    }

    if (unit.startsWith('min')) now.setMinutes(now.getMinutes() + multiplier);
    else if (unit.startsWith('hour')) now.setHours(now.getHours() + multiplier);
    else if (unit.startsWith('day')) now.setDate(now.getDate() + multiplier);
    else if (unit.startsWith('week')) now.setDate(now.getDate() + multiplier * 7);
    else if (unit.startsWith('month')) now.setMonth(now.getMonth() + multiplier);
    else if (unit.startsWith('year')) now.setFullYear(now.getFullYear() + multiplier);

    return now;
  };

  const handleSeal = async () => {
    if (!message.trim()) return showError("Please write a message to your future self.");
    if (!email.trim() || !email.includes('@')) return showError("Please enter a valid delivery email.");
    if (activePill === 'Custom' && (!customNum || parseInt(customNum) < 1)) return showError("Please enter a valid custom time.");

    setIsSubmitting(true);

    try {
      const sendAtDate = getFutureDateObject();
      const sendAtIso = sendAtDate.toISOString();
      
      const formData = new FormData();
      formData.append('message', message);
      formData.append('targetEmail', email);
      formData.append('sendAt', sendAtIso);
      
      files.forEach(f => formData.append('attachments', f));

      const response = await fetch('/api/messages', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error("Failed to seal capsule securely. Try again.");
      }

      setCalculatedDate(sendAtDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
      setIsSuccess(true);
      triggerConfetti();
    } catch (err) {
      showError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#FFD93D', '#2D6BFF', '#FF6B6B'] });
      confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#FFD93D', '#2D6BFF', '#FF6B6B'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  };

  const resetForm = () => {
    setIsSuccess(false);
    setMessage('');
    setFiles([]);
    setEmail('');
    setActivePill('1 min');
    setCustomNum('');
  };

  const renderStars = (filled) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star key={i} size={16} className={i < filled ? 'fill-ag-sunny-yellow text-ag-sunny-yellow' : 'fill-gray-200 text-gray-200'} />
    ));
  };

  return (
    <div className="min-h-screen bg-ag-electric-blue flex font-sans text-gray-800 overflow-hidden selection:bg-ag-sunny-yellow selection:text-black">
      
      {/* LEFT SIDEBAR */}
      <nav className="w-20 md:w-28 flex flex-col items-center py-6 shrink-0 z-10 relative">
        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-ag-electric-blue shadow-lg mb-10">
          <Sun size={28} strokeWidth={3} />
        </div>
        
        <div className="flex flex-col gap-6 flex-1 w-full">
          {[
            { icon: Home, label: 'Home', active: true },
            { icon: Archive, label: 'Capsules', active: false },
            { icon: Inbox, label: 'Inbox', active: false, badge: true },
            { icon: BarChart2, label: 'Stats', active: false }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-2 group cursor-pointer">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center relative transition-all duration-300 ${item.active ? 'bg-white text-ag-electric-blue shadow-md' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                <item.icon size={22} strokeWidth={2.5} />
                {item.badge && <span className="absolute top-0 right-0 w-3 h-3 bg-ag-coral-red rounded-full border-2 border-ag-electric-blue"></span>}
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${item.active ? 'text-white' : 'text-white/60 group-hover:text-white'}`}>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Premium Block */}
        <div className="mt-auto group cursor-pointer flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-ag-sunny-yellow flex items-center justify-center text-black shadow-lg shadow-ag-sunny-yellow/30 group-hover:scale-110 transition-transform">
            <Star size={24} className="fill-black" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-ag-sunny-yellow mt-2">Premium</span>
        </div>
      </nav>

      {/* RIGHT WRAPPER */}
      <div className="flex-1 flex flex-col h-screen py-4 pr-4 md:py-6 md:pr-6 relative">
        
        {/* TOP RIGHT AUTH CORNER */}
        <div className="flex justify-end items-center gap-4 mb-4 z-20">
          <div className="hidden md:block text-right mr-4">
            <p className="text-sm text-white/80 font-medium">Create an account to truly seal your messages</p>
          </div>
          <button className="text-white font-bold hover:text-white/80 transition">Log In</button>
          <button className="bg-ag-sunny-yellow text-black px-6 py-2.5 rounded-full font-extrabold hover:bg-yellow-300 transition shadow-lg shadow-black/10">Sign Up</button>
        </div>

        {/* MAIN WHITE CONTAINER */}
        <div className="bg-white rounded-[2rem] flex-1 shadow-2xl flex flex-col overflow-y-auto relative">
          
          {/* HERO BANNER */}
          <div className="h-40 md:h-52 bg-gradient-to-r from-blue-500 to-ag-electric-blue shrink-0 relative overflow-hidden flex items-start justify-between p-6 md:p-8">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]"></div>
            
            <div className="relative z-10 w-full max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/60" size={18} />
              <input type="text" placeholder="Search your capsules" className="w-full bg-white/10 hover:bg-white/20 focus:bg-white/20 border border-white/20 text-white placeholder-white/60 rounded-full py-2.5 pl-12 pr-4 outline-none font-medium transition backdrop-blur-sm" />
            </div>

            <div className="relative z-10 flex gap-3 hidden sm:flex">
              {[Twitter, Instagram, Globe].map((Icon, i) => (
                <button key={i} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white backdrop-blur-sm transition">
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </div>

          {/* TWO COLUMN CONTENT */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 px-6 md:px-10 pb-10 -mt-16 relative z-20">
            
            {/* LEFT PROFILE CARD */}
            <div className="xl:col-span-4 flex flex-col gap-6">
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100 relative group hover:shadow-2xl transition-shadow duration-300">
                <div className="w-24 h-24 rounded-full bg-gray-200 border-4 border-white shadow-md mx-auto -mt-16 overflow-hidden relative">
                  <img src="https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=E8F0FF" alt="Avatar" className="w-full h-full object-cover" />
                  <div className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                </div>
                
                <div className="text-center mt-4 mb-6">
                  <h2 className="text-2xl font-extrabold text-gray-900">Your Name</h2>
                  <p className="text-sm font-bold text-ag-electric-blue uppercase tracking-wider mt-1">Time Traveler</p>
                </div>

                <div className="flex gap-4 mb-8">
                  <div className="flex-1 bg-gray-50 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-black text-gray-900">23</p>
                    <p className="text-xs font-bold text-gray-500 uppercase mt-1">Sealed</p>
                  </div>
                  <div className="flex-1 bg-gray-50 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-black text-gray-900">5</p>
                    <p className="text-xs font-bold text-gray-500 uppercase mt-1">Received</p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button className="w-full bg-ag-electric-blue text-white font-bold py-3.5 rounded-full hover:bg-blue-700 transition flex items-center justify-center gap-2 shadow-md shadow-blue-500/20">
                    <Edit3 size={18} /> Write New
                  </button>
                  <button className="w-full bg-white border-2 border-gray-200 text-gray-700 font-bold py-3 rounded-full hover:border-gray-300 hover:bg-gray-50 transition flex items-center justify-center gap-2">
                    <Inbox size={18} /> Open Inbox
                  </button>
                </div>
              </motion.div>

              {/* Current Capsule */}
              <div className="bg-white rounded-3xl p-6 shadow-md border border-gray-100 flex flex-col gap-4">
                <h3 className="font-extrabold text-gray-900 flex items-center gap-2">
                  <Clock size={18} className="text-ag-electric-blue"/> Current Capsule
                </h3>
                <div className="bg-ag-soft-blue p-4 rounded-2xl hover:scale-[1.02] transition-transform cursor-pointer">
                  <h4 className="font-bold text-ag-electric-blue">Letter to 2026 self</h4>
                  <p className="text-sm font-semibold text-blue-600/60 mt-1 flex items-center gap-1"><Check size={14}/> Sealed Jan 2025</p>
                </div>
              </div>
            </div>

            {/* RIGHT MAIN CONTENT */}
            <div className="xl:col-span-8 flex flex-col gap-6 pt-4 xl:pt-20">
              
              <div className="flex flex-wrap gap-6 items-center text-sm font-bold text-gray-400 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <div className="flex items-center gap-2"><Calendar size={16} className="text-ag-electric-blue" /> Member since Feb 2025</div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-300 hidden sm:block"></div>
                <div className="flex items-center gap-2"><MapPin size={16} className="text-ag-electric-blue" /> Earth, 2025</div>
                <div className="w-1.5 h-1.5 rounded-full bg-gray-300 hidden sm:block"></div>
                <div className="flex items-center gap-2"><Award size={16} className="text-ag-electric-blue" /> 12 Glows delivered</div>
              </div>

              {/* COMPOSE & DELIVERY GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* COMPOSE CARD */}
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} 
                  className="bg-ag-sunny-yellow rounded-3xl p-6 shadow-lg border border-yellow-300 flex flex-col hover:shadow-xl transition-shadow">
                  <h3 className="text-xl font-extrabold text-black mb-4 flex items-center gap-2">
                    <Edit3 size={20} /> Compose a new message
                  </h3>
                  
                  <div className="flex-1 flex flex-col bg-white/60 rounded-2xl border border-yellow-400 focus-within:bg-white focus-within:border-black transition-colors overflow-hidden"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleFileDrop}>
                    <textarea 
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Dear future me, I hope..."
                      className="w-full flex-1 min-h-[200px] p-5 bg-transparent resize-none outline-none text-black font-medium placeholder-black/40"
                    />
                    
                    {files.length > 0 && (
                      <div className="px-5 pb-3 flex flex-wrap gap-2">
                        {files.map((f, i) => (
                          <div key={i} className="bg-black/5 px-3 py-1.5 rounded-full flex items-center gap-2 text-xs font-bold text-black">
                            <span className="max-w-[100px] truncate">{f.name}</span>
                            <button onClick={() => removeFile(i)} className="hover:text-ag-coral-red"><X size={14}/></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <label className="cursor-pointer bg-black text-white px-4 py-2.5 rounded-full text-sm font-bold hover:bg-gray-800 transition flex items-center gap-2 shadow-md shadow-black/10">
                      <Paperclip size={16} /> Attach Files
                      <input type="file" multiple className="hidden" onChange={handleFileSelect} accept="image/*,.pdf,.doc,.docx" />
                    </label>
                    <span className="text-xs font-bold text-black/50 text-right leading-tight">Max 25MB.<br/>Images, PDFs, docs.</span>
                  </div>
                </motion.div>

                {/* DELIVERY CARD */}
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} 
                  className="bg-ag-soft-blue rounded-3xl p-6 shadow-lg border border-blue-100 flex flex-col hover:shadow-xl transition-shadow">
                  <h3 className="text-xl font-extrabold text-ag-electric-blue mb-4 flex items-center gap-2">
                    <Clock size={20} /> When should it reach you?
                  </h3>
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    {quickPills.map(p => (
                      <button 
                        key={p} 
                        onClick={() => { setActivePill(p); setCustomNum(''); }}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all duration-200 ${activePill === p ? 'bg-ag-electric-blue text-white shadow-md' : 'bg-white text-blue-600 hover:bg-blue-50 border border-blue-100'}`}
                      >
                        {p}
                      </button>
                    ))}
                    <button 
                      onClick={() => setActivePill('Custom')}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all duration-200 ${activePill === 'Custom' ? 'bg-ag-electric-blue text-white shadow-md' : 'bg-white text-blue-600 hover:bg-blue-50 border border-blue-100'}`}
                    >
                      Custom
                    </button>
                  </div>

                  {activePill === 'Custom' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex gap-2 mb-6">
                      <input 
                        type="number" min="1" 
                        value={customNum} onChange={(e) => setCustomNum(e.target.value)}
                        placeholder="e.g. 5" 
                        className="w-20 px-4 py-3 rounded-xl bg-white border border-blue-100 outline-none focus:ring-2 focus:ring-ag-electric-blue font-bold text-ag-electric-blue text-center"
                      />
                      <select 
                        value={customUnit} onChange={(e) => setCustomUnit(e.target.value)}
                        className="flex-1 px-4 py-3 rounded-xl bg-white border border-blue-100 outline-none focus:ring-2 focus:ring-ag-electric-blue font-bold text-ag-electric-blue appearance-none"
                      >
                        <option value="minutes">Minutes</option>
                        <option value="hours">Hours</option>
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                      </select>
                    </motion.div>
                  )}

                  <div className="mt-auto flex flex-col gap-4">
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-ag-electric-blue/50">
                        <Mail size={18} />
                      </div>
                      <input 
                        type="email" 
                        value={email} onChange={(e) => setEmail(e.target.value)}
                        placeholder="Deliver to... (Email)"
                        className="w-full pl-11 pr-4 py-4 rounded-2xl bg-white border border-blue-100 outline-none focus:ring-2 focus:ring-ag-electric-blue font-bold placeholder-blue-300 text-ag-electric-blue"
                      />
                    </div>

                    <button 
                      onClick={handleSeal}
                      disabled={isSubmitting}
                      className="w-full bg-ag-electric-blue text-white py-4 rounded-2xl font-black text-lg hover:bg-blue-700 transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 hover:-translate-y-1 active:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle2 size={20} />} 
                      {isSubmitting ? 'Sealing...' : 'Seal Capsule'}
                    </button>
                  </div>
                </motion.div>

              </div>

              {/* STATS CARD */}
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} 
                className="bg-white rounded-3xl p-6 shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
                <h3 className="text-lg font-extrabold text-gray-900 mb-6 flex items-center gap-2">
                  <BarChart2 size={20} className="text-ag-electric-blue" /> Your Stats
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-4">
                  {[
                    { label: 'Consistency', score: 4 },
                    { label: 'Word Count', score: 3 },
                    { label: 'Mystery Level', score: 5 },
                    { label: 'Time Traveler', score: 4 }
                  ].map((stat, i) => (
                    <div key={i} className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-xl border border-gray-100">
                      <span className="font-bold text-gray-600 text-sm">{stat.label}</span>
                      <div className="flex gap-1">
                        {renderStars(stat.score)}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

            </div>
          </div>
        </div>
      </div>

      {/* ERROR TOAST */}
      <AnimatePresence>
        {errorToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }} 
            animate={{ opacity: 1, y: 0, scale: 1 }} 
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-ag-coral-red text-white px-6 py-4 rounded-2xl font-bold shadow-2xl z-50 flex items-center gap-3 border-2 border-white/20"
          >
            <AlertCircle size={20} strokeWidth={3} /> {errorToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS MODAL */}
      <AnimatePresence>
        {isSuccess && (
          <div className="fixed inset-0 bg-ag-electric-blue/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 20 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              className="bg-white rounded-[2rem] p-8 md:p-10 max-w-sm w-full text-center shadow-2xl border-4 border-ag-soft-blue"
            >
              <div className="w-20 h-20 bg-ag-sunny-yellow rounded-full flex items-center justify-center text-black mx-auto mb-6 shadow-xl shadow-yellow-400/40">
                <CheckCircle2 size={40} strokeWidth={3} />
              </div>
              <h2 className="text-3xl font-black mb-3 text-gray-900">Capsule Sealed.</h2>
              <p className="text-gray-500 font-bold mb-8">
                It will reach you on <br/>
                <span className="text-ag-electric-blue text-lg mt-2 inline-block bg-ag-soft-blue px-4 py-2 rounded-xl">{calculatedDate}</span>
              </p>
              <button 
                onClick={resetForm}
                className="w-full bg-gray-100 text-gray-700 py-3.5 rounded-full font-bold hover:bg-gray-200 transition"
              >
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}