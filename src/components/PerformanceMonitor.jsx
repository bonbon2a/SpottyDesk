import React, { useState, useEffect } from 'react';
import { Cpu, Activity, HardDrive, Database, Clock, ArrowLeft } from 'lucide-react';

export default function PerformanceMonitor({ systemData, settings }) {
  const [cpuHistory, setCpuHistory] = useState(Array(30).fill(0));
  const [gpuHistory, setGpuHistory] = useState(Array(30).fill(0));
  const [ramHistory, setRamHistory] = useState(Array(30).fill(0));
  const [diskHistory, setDiskHistory] = useState(Array(30).fill(0));
  const [cpuTempHistory, setCpuTempHistory] = useState(Array(30).fill(30));
  const [gpuTempHistory, setGpuTempHistory] = useState(Array(30).fill(30));

  const { t, language } = settings;

  // Expanded block state: 'cpu', 'gpu', 'ram', 'disk' or null
  const [expandedBlock, setExpandedBlock] = useState(null);

  useEffect(() => {
    if (systemData) {
      setCpuHistory(prev => [...prev.slice(1), systemData.cpu || 0]);
      setGpuHistory(prev => [...prev.slice(1), systemData.gpu || 0]);
      setRamHistory(prev => [...prev.slice(1), systemData.ram || 0]);
      setDiskHistory(prev => [...prev.slice(1), systemData.diskPercentage || 0]);
      setCpuTempHistory(prev => [...prev.slice(1), systemData.cpuTemp || 35]);
      setGpuTempHistory(prev => [...prev.slice(1), systemData.gpuTemp || 35]);
    }
  }, [systemData]);

  // Clean, robust SVG path generation with explicit width and height parameters and protective margins
  const getPathData = (history, width, height, maxVal = 100) => {
    if (!history || history.length === 0) return '';
    const padding = 4; // Prevent line clipping at top/bottom boundaries
    const chartHeight = height - padding * 2;
    const points = history.map((val, index) => {
      const x = (index / (history.length - 1)) * width;
      const y = padding + chartHeight - (Math.min(maxVal, Math.max(0, val)) / maxVal) * chartHeight;
      return `${x},${y}`;
    });
    return `M ${points.join(' L ')}`;
  };

  const getAreaPathData = (history, width, height, maxVal = 100) => {
    if (!history || history.length === 0) return '';
    const padding = 4;
    const chartHeight = height - padding * 2;
    const points = history.map((val, index) => {
      const x = (index / (history.length - 1)) * width;
      const y = padding + chartHeight - (Math.min(maxVal, Math.max(0, val)) / maxVal) * chartHeight;
      return `${x},${y}`;
    });
    return `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;
  };

  const formatUptime = (seconds) => {
    if (!seconds) return '0s';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return language === 'en' ? `${hrs}h ${mins}m` : `${hrs}s ${mins}dk`;
  };

  // Auto-scale CPU/GPU limits to dynamically stretch low loads and make them visible
  const cpuMax = Math.max(15, ...cpuHistory);
  const gpuMax = Math.max(15, ...gpuHistory);

  // Render Fullscreen Expanded view of a specific block
  if (expandedBlock !== null) {
    let blockTitle = '';
    let blockSub = '';
    let blockValue = '';
    let blockUnit = '';
    let blockColor = '';
    let blockIcon = null;
    let blockHistory = [];
    let blockGradientId = '';
    let footerLeft = '';
    let footerRight = '';
    let blockMaxVal = 100;

    if (expandedBlock === 'cpu') {
      blockTitle = language === 'en' ? 'CPU (Processor) Performance' : 'CPU (İşlemci) Performansı';
      blockSub = systemData?.cpuModel || (language === 'en' ? 'Processor Detail' : 'İşlemci Detayı');
      blockValue = `${systemData?.cpu || 0}%`;
      blockUnit = `${systemData?.cpuTemp || 0}°C`;
      blockColor = '#22c55e'; // Green
      blockIcon = <Cpu className="w-6 h-6 text-[#22c55e]" />;
      blockHistory = cpuHistory;
      blockGradientId = 'cpuGradExpanded';
      blockMaxVal = cpuMax;
      footerLeft = language === 'en' ? `${systemData?.cores || 8} Cores (Logical)` : `${systemData?.cores || 8} Çekirdek (Mantıksal)`;
      footerRight = language === 'en' ? `Average Temp: ${Math.round(cpuTempHistory.reduce((a,b)=>a+b, 0) / 30)}°C` : `Ortalama Sıcaklık: ${Math.round(cpuTempHistory.reduce((a,b)=>a+b, 0) / 30)}°C`;
    } else if (expandedBlock === 'gpu') {
      blockTitle = language === 'en' ? 'GPU (Graphics) Performance' : 'GPU (Ekran Kartı) Performansı';
      blockSub = systemData?.gpuModel || (language === 'en' ? 'Graphics Card Detail' : 'Ekran Kartı Detayı');
      blockValue = `${systemData?.gpu || 0}%`;
      blockUnit = `${systemData?.gpuTemp || 0}°C`;
      blockColor = '#2dd4bf'; // Teal
      blockIcon = <Activity className="w-6 h-6 text-teal-400" />;
      blockHistory = gpuHistory;
      blockGradientId = 'gpuGradExpanded';
      blockMaxVal = gpuMax;
      footerLeft = language === 'en' ? `Architecture: ${systemData?.arch || 'x64'}` : `Mimari: ${systemData?.arch || 'x64'}`;
      footerRight = language === 'en' ? `Average Temp: ${Math.round(gpuTempHistory.reduce((a,b)=>a+b, 0) / 30)}°C` : `Ortalama Sıcaklık: ${Math.round(gpuTempHistory.reduce((a,b)=>a+b, 0) / 30)}°C`;
    } else if (expandedBlock === 'ram') {
      blockTitle = language === 'en' ? 'RAM (System Memory) Usage' : 'RAM (Sistem Belleği) Kullanımı';
      blockSub = language === 'en' ? 'System Active RAM Status' : 'Sistem Aktif RAM Durumu';
      blockValue = `${systemData?.ram || 0}%`;
      blockUnit = `${Math.round(((systemData?.ram || 0) / 100) * (systemData?.totalRam || 32))} / ${systemData?.totalRam || 32} GB`;
      blockColor = '#3b82f6'; // Blue
      blockIcon = <HardDrive className="w-6 h-6 text-blue-400" />;
      blockHistory = ramHistory;
      blockGradientId = 'ramGradExpanded';
      blockMaxVal = 100;
      footerLeft = language === 'en' ? `Total Capacity: ${systemData?.totalRam || 32} GB` : `Toplam Kapasite: ${systemData?.totalRam || 32} GB`;
      footerRight = language === 'en' ? `Free Space: ${Math.round((1 - ((systemData?.ram || 0) / 100)) * (systemData?.totalRam || 32))} GB` : `Boş Alan: ${Math.round((1 - ((systemData?.ram || 0) / 100)) * (systemData?.totalRam || 32))} GB`;
    } else if (expandedBlock === 'disk') {
      blockTitle = language === 'en' ? 'DISK (C: Drive) Storage' : 'DISK (C: Sürücüsü) Depolama';
      blockSub = language === 'en' ? 'C: Drive Usage Analysis' : 'C: Sürücüsü Kullanım Analizi';
      blockValue = `${systemData?.diskPercentage || 0}%`;
      blockUnit = `${Math.round(systemData?.diskTotal - systemData?.diskFree || 0)} / ${systemData?.diskTotal || 0} GB`;
      blockColor = '#a855f7'; // Purple
      blockIcon = <Database className="w-6 h-6 text-purple-400" />;
      blockHistory = diskHistory;
      blockGradientId = 'diskGradExpanded';
      blockMaxVal = 100;
      footerLeft = language === 'en' ? `Total Disk Space: ${systemData?.diskTotal || 0} GB` : `Toplam Disk Alanı: ${systemData?.diskTotal || 0} GB`;
      footerRight = language === 'en' ? `Available Free Space: ${systemData?.diskFree || 0} GB` : `Kullanılabilir Boş Alan: ${systemData?.diskFree || 0} GB`;
    }

    return (
      <div className="flex-grow flex flex-col p-3 md:p-6 overflow-hidden pb-6 z-10 w-full max-w-5xl mx-auto h-full animate-fade-in">
        {/* Fullscreen Header */}
        <header className="mb-4 flex items-center justify-between flex-shrink-0">
          <button 
            onClick={() => setExpandedBlock(null)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 active:scale-95 transition-all text-xs font-black text-white rounded-xl border border-white/5 cursor-pointer uppercase"
          >
            <ArrowLeft className="w-4 h-4 text-zinc-400" /> {t.perf.back}
          </button>
          <div className="relative glass-panel px-3 py-1 rounded-lg flex items-center gap-1.5 text-[8.5px] text-zinc-400 font-extrabold uppercase tracking-wider">
            <Clock className="w-3 h-3 text-teal-400" /> UPTIME: <span className="text-white">{formatUptime(systemData?.uptime)}</span>
          </div>
        </header>

        {/* Detailed Expanded Block Card */}
        <div className="flex-grow glass-panel p-6 rounded-2.5xl flex flex-col justify-between border border-white/5 relative overflow-hidden h-full">
          <div className="flex justify-between items-start flex-shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-3 bg-white/5 rounded-2xl flex-shrink-0">
                {blockIcon}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-white uppercase tracking-wider">{blockTitle}</h2>
                <span className="text-xs text-zinc-500 font-bold block mt-1 truncate">{blockSub}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-3xl font-black text-white">{blockValue}</span>
              <span className="text-xs font-extrabold block mt-1" style={{ color: blockColor }}>{blockUnit}</span>
            </div>
          </div>

          {/* SVG Graph - Expanded to fill screen with exact width and height coordinates */}
          <div className="relative w-full h-[180px] mt-6 flex items-end flex-grow min-h-[140px]">
            <svg className="w-full h-full" viewBox="0 0 450 180" preserveAspectRatio="none">
              <defs>
                <linearGradient id={blockGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={blockColor} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={blockColor} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={getAreaPathData(blockHistory, 450, 180, blockMaxVal)} fill={`url(#${blockGradientId})`} />
              <path d={getPathData(blockHistory, 450, 180, blockMaxVal)} fill="none" stroke={blockColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Footer Details */}
          <div className="flex justify-between items-center text-[10px] text-zinc-500 font-extrabold mt-6 border-t border-white/5 pt-3.5 flex-shrink-0">
            <span>{footerLeft.toUpperCase()}</span>
            <span className="text-white">{footerRight}</span>
          </div>
        </div>
      </div>
    );
  }

  // Normal 2x2 grid layout view
  return (
    <div className="flex-1 flex flex-col justify-start p-3 md:p-4 overflow-hidden pb-6 z-10 w-full max-w-5xl mx-auto h-full">
      {/* Header Info */}
      <header className="mb-3 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="font-display text-lg font-black text-white flex items-center gap-2">
            {t.perf.title} <span className="text-teal-400 font-extrabold">.</span>
          </h2>
          <p className="text-[10px] text-zinc-500 font-semibold mt-0.5">{t.perf.subtitle}</p>
        </div>
        <div className="relative glass-panel px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-[8.5px] text-zinc-400 font-extrabold uppercase tracking-wider">
          <Clock className="w-3 h-3 text-teal-400" /> UPTIME: <span className="text-white">{formatUptime(systemData?.uptime)}</span>
        </div>
      </header>

      {/* Main Gauges Grid - 2x2 Square layout to fit exactly on one screen */}
      <div className="grid grid-cols-2 gap-4 flex-grow min-h-0 mb-1">
        
        {/* Block 1: CPU */}
        <div 
          onClick={() => setExpandedBlock('cpu')}
          className="glass-panel p-3.5 rounded-2xl flex flex-col justify-between border border-white/5 hover:border-green-500/20 active:scale-98 transition-transform transition-colors duration-200 will-change-transform transform-gpu relative overflow-hidden group h-full cursor-pointer"
        >
          <div className="flex justify-between items-start flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 bg-green-500/10 text-[#22c55e] rounded-xl flex-shrink-0">
                <Cpu className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[11px] font-black text-white uppercase tracking-wider">{t.perf.cpu_title}</h3>
                <span className="text-[8px] text-zinc-500 font-extrabold truncate block mt-0.5" title={systemData?.cpuModel}>
                  {systemData?.cpuModel || (language === 'en' ? 'Processor' : 'İşlemci Detayı')}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-base font-black text-white">{systemData?.cpu || 0}%</span>
              <span className="text-[9px] text-[#22c55e] font-extrabold block mt-0.5">{systemData?.cpuTemp || 0}°C</span>
            </div>
          </div>

          {/* SVG Graph - Height expanded to 100px for high visibility */}
          <div className="relative w-full h-[100px] mt-2 flex items-end flex-grow min-h-[60px]">
            <svg className="w-full h-full" viewBox="0 0 320 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={getAreaPathData(cpuHistory, 320, 100, cpuMax)} fill="url(#cpuGrad)" />
              <path d={getPathData(cpuHistory, 320, 100, cpuMax)} fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex justify-between items-center text-[8.5px] text-zinc-500 font-extrabold mt-2 border-t border-white/5 pt-1.5 flex-shrink-0">
            <span>{systemData?.cores || 8} {t.perf.cores}</span>
            <span className="text-white font-black group-hover:text-green-400 transition-colors uppercase">{t.perf.fullscreen}</span>
          </div>
        </div>

        {/* Block 2: GPU */}
        <div 
          onClick={() => setExpandedBlock('gpu')}
          className="glass-panel p-3.5 rounded-2xl flex flex-col justify-between border border-white/5 hover:border-teal-500/20 active:scale-98 transition-transform transition-colors duration-200 will-change-transform transform-gpu relative overflow-hidden group h-full cursor-pointer"
        >
          <div className="flex justify-between items-start flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 bg-teal-500/10 text-teal-400 rounded-xl flex-shrink-0">
                <Activity className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[11px] font-black text-white uppercase tracking-wider">{t.perf.gpu_title}</h3>
                <span className="text-[8px] text-zinc-500 font-extrabold truncate block mt-0.5" title={systemData?.gpuModel}>
                  {systemData?.gpuModel || (language === 'en' ? 'Graphic Card' : 'Ekran Kartı Detayı')}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-base font-black text-white">{systemData?.gpu || 0}%</span>
              <span className="text-[9px] text-teal-400 font-extrabold block mt-0.5">{systemData?.gpuTemp || 0}°C</span>
            </div>
          </div>

          {/* SVG Graph - Height expanded to 100px for high visibility */}
          <div className="relative w-full h-[100px] mt-2 flex items-end flex-grow min-h-[60px]">
            <svg className="w-full h-full" viewBox="0 0 320 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="gpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={getAreaPathData(gpuHistory, 320, 100, gpuMax)} fill="url(#gpuGrad)" />
              <path d={getPathData(gpuHistory, 320, 100, gpuMax)} fill="none" stroke="#2dd4bf" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex justify-between items-center text-[8.5px] text-zinc-500 font-extrabold mt-2 border-t border-white/5 pt-1.5 flex-shrink-0">
            <span>{t.perf.architecture}: {systemData?.arch || 'x64'}</span>
            <span className="text-white font-black group-hover:text-teal-400 transition-colors uppercase">{t.perf.fullscreen}</span>
          </div>
        </div>

        {/* Block 3: RAM */}
        <div 
          onClick={() => setExpandedBlock('ram')}
          className="glass-panel p-3.5 rounded-2xl flex flex-col justify-between border border-white/5 hover:border-blue-500/20 active:scale-98 transition-transform transition-colors duration-200 will-change-transform transform-gpu relative overflow-hidden group h-full cursor-pointer"
        >
          <div className="flex justify-between items-start flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl flex-shrink-0">
                <HardDrive className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[11px] font-black text-white uppercase tracking-wider">{t.perf.ram_title}</h3>
                <span className="text-[8px] text-zinc-500 font-extrabold block mt-0.5">{language === 'en' ? 'System Memory Load' : 'Sistem Bellek Yükü'}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-base font-black text-white">{systemData?.ram || 0}%</span>
              <span className="text-[9px] text-blue-400 font-extrabold block mt-0.5">
                {Math.round(((systemData?.ram || 0) / 100) * (systemData?.totalRam || 32))} / {systemData?.totalRam || 32} GB
              </span>
            </div>
          </div>

          {/* SVG Graph - Height expanded to 100px for high visibility */}
          <div className="relative w-full h-[100px] mt-2 flex items-end flex-grow min-h-[60px]">
            <svg className="w-full h-full" viewBox="0 0 320 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={getAreaPathData(ramHistory, 320, 100, 100)} fill="url(#ramGrad)" />
              <path d={getPathData(ramHistory, 320, 100, 100)} fill="none" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex justify-between items-center text-[8.5px] text-zinc-500 font-extrabold mt-2 border-t border-white/5 pt-1.5 flex-shrink-0">
            <span>{t.perf.capacity}: {systemData?.totalRam || 32} GB</span>
            <span className="text-white font-black group-hover:text-blue-400 transition-colors uppercase">{t.perf.fullscreen}</span>
          </div>
        </div>

        {/* Block 4: STORAGE */}
        <div 
          onClick={() => setExpandedBlock('disk')}
          className="glass-panel p-3.5 rounded-2xl flex flex-col justify-between border border-white/5 hover:border-purple-500/20 active:scale-98 transition-transform transition-colors duration-200 will-change-transform transform-gpu relative overflow-hidden group h-full cursor-pointer"
        >
          <div className="flex justify-between items-start flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl flex-shrink-0">
                <Database className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[11px] font-black text-white uppercase tracking-wider">{t.perf.disk_title}</h3>
                <span className="text-[8px] text-zinc-500 font-extrabold block mt-0.5">{language === 'en' ? 'Local Storage Status' : 'Yerel Depolama Durumu'}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-base font-black text-white">{systemData?.diskPercentage || 0}%</span>
              <span className="text-[9px] text-purple-400 font-extrabold block mt-0.5">
                {Math.round(systemData?.diskTotal - systemData?.diskFree || 0)} / {systemData?.diskTotal || 0} GB
              </span>
            </div>
          </div>

          {/* SVG Graph - Height expanded to 100px for high visibility */}
          <div className="relative w-full h-[100px] mt-2 flex items-end flex-grow min-h-[60px]">
            <svg className="w-full h-full" viewBox="0 0 320 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="diskGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={getAreaPathData(diskHistory, 320, 100, 100)} fill="url(#diskGrad)" />
              <path d={getPathData(diskHistory, 320, 100, 100)} fill="none" stroke="#a855f7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex justify-between items-center text-[8.5px] text-zinc-500 font-extrabold mt-2 border-t border-white/5 pt-1.5 flex-shrink-0">
            <span>{t.perf.free}: {systemData?.diskFree || 0} GB</span>
            <span className="text-white font-black group-hover:text-purple-400 transition-colors uppercase">{t.perf.fullscreen}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
