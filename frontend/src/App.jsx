import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Camera, Settings, Activity, Clock, Car, Bike, Truck, Globe, Copy, Check, ExternalLink } from 'lucide-react';
import Stream from './components/Stream';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [slotCodes, setSlotCodes] = useState({});
  const [copied, setCopied] = useState({});
  const [settingsForm, setSettingsForm] = useState({
    base_green_time: 20,
    max_green_time: 120,
    weight_car: 1.5,
    weight_bike: 0.5,
    weight_rickshaw: 1.2
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/stats');
        const data = await res.json();
        setStats(data);
        if(!showSettings) setSettingsForm(data.settings);
        
        // Pre-fetch codes for empty slots
        const activeCount = Object.keys(data.lanes).length;
        if (activeCount < 4) {
          for (let i = 0; i < 4; i++) {
            if (!slotCodes[i]) {
               const codeRes = await fetch('http://localhost:8000/api/get_code');
               const codeData = await codeRes.json();
               setSlotCodes(prev => ({...prev, [i]: codeData.code}));
            }
          }
        }
      } catch (err) {}
    };
    const interval = setInterval(fetchStats, 1000);
    return () => clearInterval(interval);
  }, [showSettings, slotCodes]);

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopied({...copied, [id]: true});
    setTimeout(() => setCopied(prev => ({...prev, [id]: false})), 2000);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await fetch('http://localhost:8000/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsForm)
    });
    setShowSettings(false);
  };

  const activeLanes = stats ? Object.entries(stats.lanes) : [];
  const displayLanes = [...activeLanes];
  while (displayLanes.length < 4) {
    displayLanes.push([`empty-${displayLanes.length}`, null]);
  }

  return (
    <div className="min-h-screen bg-surface p-8 fade-in-up">
      <header className="flex justify-between items-center mb-10 border-b pb-6 bg-white/80 backdrop-blur-md sticky top-0 z-10 px-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3 tracking-tighter">
            <Globe className="text-accent w-8 h-8 animate-pulse"/> 
            TRAFFIC CENTER
          </h1>
          <p className="text-secondary text-[10px] uppercase font-black tracking-[0.2em] ml-11">AI Distributed Management</p>
        </div>
        <div className="flex gap-4">
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="w-5 h-5"/> {showSettings ? "Dashboard" : "Settings"}
          </button>
        </div>
      </header>

      {showSettings ? (
        <div className="max-w-2xl mx-auto card fade-in-up shadow-xl !border-t-4 !border-t-accent">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 font-black uppercase tracking-tight"><Settings/> Configuration</h2>
          <form className="space-y-6" onSubmit={handleSaveSettings}>
             <div className="grid grid-cols-2 gap-6">
               <div className="bg-surface p-4 rounded-xl">
                 <label className="block text-[10px] font-black uppercase text-secondary mb-2">Base Green Time (s)</label>
                 <input type="number" name="base_green_time" value={settingsForm.base_green_time} onChange={(e) => setSettingsForm({...settingsForm, base_green_time: e.target.value})} className="w-full bg-white border rounded-lg p-3 text-2xl font-bold outline-none focus:ring-2 focus:ring-accent"/>
               </div>
               <div className="bg-surface p-4 rounded-xl">
                 <label className="block text-[10px] font-black uppercase text-secondary mb-2">Max Green Time (s)</label>
                 <input type="number" name="max_green_time" value={settingsForm.max_green_time} onChange={(e) => setSettingsForm({...settingsForm, max_green_time: e.target.value})} className="w-full bg-white border rounded-lg p-3 text-2xl font-bold outline-none focus:ring-2 focus:ring-accent"/>
               </div>
             </div>
             <h3 className="text-lg font-black uppercase tracking-widest pt-4 border-t text-secondary">Density Weights</h3>
             <div className="grid grid-cols-3 gap-6">
               <div className="bg-surface p-4 rounded-xl">
                 <label className="text-xs font-bold flex items-center gap-1 mb-2 font-black uppercase"><Car className="w-4 h-4"/> Car</label>
                 <input type="number" step="0.1" name="weight_car" value={settingsForm.weight_car} onChange={(e) => setSettingsForm({...settingsForm, weight_car: e.target.value})} className="w-full bg-white border rounded-lg p-2 font-black outline-none focus:ring-1 focus:ring-accent"/>
               </div>
               <div className="bg-surface p-4 rounded-xl">
                 <label className="text-xs font-bold flex items-center gap-1 mb-2 font-black uppercase"><Bike className="w-4 h-4"/> Bike</label>
                 <input type="number" step="0.1" name="weight_bike" value={settingsForm.weight_bike} onChange={(e) => setSettingsForm({...settingsForm, weight_bike: e.target.value})} className="w-full bg-white border rounded-lg p-2 font-black outline-none focus:ring-1 focus:ring-accent"/>
               </div>
               <div className="bg-surface p-4 rounded-xl">
                 <label className="text-xs font-bold flex items-center gap-1 mb-2 font-black uppercase"><Truck className="w-4 h-4"/> Heavy</label>
                 <input type="number" step="0.1" name="weight_rickshaw" value={settingsForm.weight_rickshaw} onChange={(e) => setSettingsForm({...settingsForm, weight_rickshaw: e.target.value})} className="w-full bg-white border rounded-lg p-2 font-black outline-none focus:ring-1 focus:ring-accent"/>
               </div>
             </div>
             <div className="pt-6 flex justify-end">
               <button type="submit" className="btn-primary !px-12 !py-4 font-black uppercase tracking-widest shadow-xl">Apply Changes</button>
             </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {displayLanes.map(([id, lane], index) => (
            <div key={id} className={`card space-y-4 relative overflow-hidden group border-2 ${stats?.signal.active_lane === id ? 'border-accent shadow-premium shadow-accent/5' : 'border-gray-100'}`}>
              <div className="flex justify-between items-center mb-2">
                <h2 className={`text-xl font-black uppercase tracking-tight ${!lane ? 'text-secondary/20' : 'text-primary'}`}>
                  {lane ? lane.name : `SLOT ${index + 1}`}
                </h2>
                {lane ? (
                   <div className={`px-4 py-1 rounded-full text-[10px] font-black flex items-center gap-2 transition-transform ${stats?.signal.active_lane === id ? 'bg-green-500 text-white scale-110' : 'bg-red-500 text-white opacity-40'}`}>
                    <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
                    {stats?.signal.active_lane === id ? 'ACTIVE' : 'WAITING'}
                  </div>
                ) : (
                  <div className="bg-surface px-3 py-1 rounded-full text-[10px] font-black text-secondary/40 tracking-widest uppercase border border-gray-100">Vacant</div>
                )}
              </div>
              
              <div className="bg-surface rounded-2xl aspect-video overflow-hidden border-2 border-dashed border-gray-100 flex items-center justify-center group-hover:border-accent/40 transition-all duration-300 relative bg-dots">
                {lane?.frame ? (
                  <img src={`data:image/jpeg;base64,${lane.frame}`} alt="Lane Feed" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center w-full px-8 py-6">
                    {slotCodes[index] ? (
                      <div className="fade-in-up">
                        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-secondary mb-4 opacity-60">Pairing Code</p>
                        <h3 className="text-5xl font-black tracking-[0.2em] text-primary mb-8">{slotCodes[index]}</h3>
                        <div className="flex gap-3 justify-center">
                          <button 
                            onClick={() => copyToClipboard(slotCodes[index], `code-${index}`)}
                            className="bg-white px-5 py-3 rounded-xl border-2 font-black text-[10px] uppercase flex items-center gap-2 hover:bg-surface transition-all active:scale-95"
                          >
                            {copied[`code-${index}`] ? <Check className="w-3 h-3 text-green-600"/> : <Copy className="w-3 h-3"/>}
                            {copied[`code-${index}`] ? <span className="text-green-600">Copied</span> : <span>Copy Code</span>}
                          </button>
                          <button 
                            onClick={() => copyToClipboard(`${window.location.origin}/stream?code=${slotCodes[index]}`, `link-${index}`)}
                            className="bg-accent text-white px-5 py-3 rounded-xl font-black text-[10px] uppercase flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-accent/20 active:scale-95"
                          >
                            {copied[`link-${index}`] ? <Check className="w-3 h-3"/> : <ExternalLink className="w-3 h-3"/>}
                            {copied[`link-${index}`] ? <span>Ready!</span> : <span>Direct Link</span>}
                          </button>
                        </div>
                      </div>
                    ) : (
                       <div className="animate-pulse text-secondary/20 flex flex-col items-center">
                        <Camera className="w-12 h-12 mb-4 opacity-5" />
                        <p className="text-[10px] font-black uppercase tracking-[0.3em]">Connecting to AWS-S3 Relay...</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {lane && (
                <div className="grid grid-cols-4 gap-4 px-1">
                   <div className="bg-surface p-4 rounded-2xl border border-gray-100 flex flex-col items-center shadow-sm">
                     <Car className="w-4 h-4 text-secondary mb-2 opacity-50"/>
                     <span className="font-black text-2xl">{lane.density.active_cars}</span>
                   </div>
                   <div className="bg-surface p-4 rounded-2xl border border-gray-100 flex flex-col items-center shadow-sm">
                     <Bike className="w-4 h-4 text-secondary mb-2 opacity-50"/>
                     <span className="font-black text-2xl">{lane.density.active_bikes}</span>
                   </div>
                   <div className="bg-surface p-4 rounded-2xl border border-gray-100 flex flex-col items-center shadow-sm">
                     <Truck className="w-4 h-4 text-secondary mb-2 opacity-50"/>
                     <span className="font-black text-2xl">{lane.density.active_rickshaws}</span>
                   </div>
                   <div className="bg-primary p-4 rounded-2xl flex flex-col items-center text-white shadow-xl">
                     <span className="text-[8px] font-black uppercase mb-1 tracking-widest text-white/40">Vehicle Load</span>
                     <span className="font-black text-2xl">{lane.density.total}</span>
                   </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!showSettings && stats?.signal.active_lane && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 group z-50">
           <div className={`shadow-premium rounded-[2.5rem] px-14 py-6 border-[12px] flex items-center gap-8 bg-white transition-all duration-500
                ${stats.signal.time_remaining_sec <= 5 ? 'border-amber-400 scale-110 shadow-amber-200' : 'border-primary shadow-primary/5'}
           `}>
             <Clock className={`w-8 h-8 ${stats.signal.time_remaining_sec <= 5 ? 'text-amber-500' : 'text-primary'}`}/>
             <div className="text-center border-l-2 pl-8 border-gray-100">
                <p className="text-[10px] font-black text-secondary tracking-[0.5em] uppercase mb-1">Signal TTL</p>
                <p className="text-6xl font-black text-primary leading-none lining-nums tracking-tighter">{stats.signal.time_remaining_sec}s</p>
             </div>
           </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/stream" element={<Stream />} />
      </Routes>
    </Router>
  );
}
