import React, { useState } from 'react';
import { Power, RotateCcw, Moon, Lock, AlertTriangle, Settings } from 'lucide-react';

export default function SystemControls({ getBackendUrl, settings }) {
  const { 
    t = {}, 
    language = 'tr', 
    theme = 'dark', 
    setTheme = () => {}, 
    setLanguage = () => {}, 
    lowPerformanceMode = false, 
    setLowPerformanceMode = () => {},
    uiScale = '100',
    setUiScale = () => {}
  } = settings || {};

  const systemLoc = t.system || {};
  const settingsLoc = t.settings || {};

  const [confirmAction, setConfirmAction] = useState(null); // 'sleep', 'restart', 'shutdown'

  const executePowerAction = async (action) => {
    try {
      await fetch(getBackendUrl('/api/system/power'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
    } catch (e) {
      console.error('Error executing power action:', e);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    await executePowerAction(confirmAction);
    setConfirmAction(null);
  };

  const handleLockAction = async () => {
    // Lock computer does not need confirmation because it does not lose any unsaved work
    await executePowerAction('lock');
  };

  const getConfirmActionName = () => {
    if (confirmAction === 'sleep') return systemLoc.confirm_action_sleep || 'uyku moduna almak';
    if (confirmAction === 'restart') return systemLoc.confirm_action_restart || 'yeniden başlatmak';
    return systemLoc.confirm_action_shutdown || 'kapatmak';
  };

  const confirmDesc = (systemLoc.confirm_desc || 'Bilgisayarınızı %ACTION% istediğinizden emin misiniz?').replace('%ACTION%', getConfirmActionName());

  return (
    <div className="flex-1 flex flex-col justify-start sm:justify-center items-center p-3 sm:p-5 overflow-y-auto scrollbar-hide pb-16 w-full max-w-4xl mx-auto h-full">
      
      {/* 2-Column Grid: Side-by-Side on screens >= 640px (sm), stacked vertically on smaller screens */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full items-stretch">
        
        {/* Card 1: PC Power Controls */}
        <div className="glass-panel p-4.5 rounded-2.5xl flex flex-col justify-between border border-white/5 w-full shadow-2xl relative overflow-hidden">
          {/* Header */}
          <header className="mb-3 text-center border-b border-white/5 pb-2">
            <div className="mx-auto w-8 h-8 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mb-1.5">
              <Power className="w-4.5 h-4.5" />
            </div>
            <h2 className="font-display text-[12.5px] font-black text-white uppercase tracking-wider">
              {systemLoc.title || 'Sistem Güç Kontrolü'} <span className="text-red-400 font-extrabold">.</span>
            </h2>
            <p className="text-[8.5px] text-zinc-500 font-semibold mt-0.5">{systemLoc.subtitle || 'Windows oturum ve güç durumları.'}</p>
          </header>

          {/* 1x4 Compact Row Grid of Actions */}
          <div className="grid grid-cols-4 gap-2 my-1.5">
            {/* Lock Computer */}
            <button
              onClick={handleLockAction}
              className="acrylic-tile p-1.5 bg-purple-500/10 hover:bg-purple-500/15 border border-purple-500/10 text-purple-400 hover:text-purple-300 rounded-xl transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1 h-[70px]"
              title={language === 'en' ? 'Lock PC' : 'Bilgisayarı Kilitle'}
            >
              <Lock className="w-5 h-5" />
              <span className="text-[7.5px] font-black uppercase tracking-wider">{systemLoc.lock || 'KİLİTLE'}</span>
            </button>

            {/* Sleep Mode */}
            <button
              onClick={() => setConfirmAction('sleep')}
              className="acrylic-tile p-1.5 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/10 text-blue-400 hover:text-blue-300 rounded-xl transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1 h-[70px]"
              title={language === 'en' ? 'Sleep PC' : 'Bilgisayarı Uyut'}
            >
              <Moon className="w-5 h-5" />
              <span className="text-[7.5px] font-black uppercase tracking-wider">{systemLoc.sleep || 'UYKU'}</span>
            </button>

            {/* Restart */}
            <button
              onClick={() => setConfirmAction('restart')}
              className="acrylic-tile p-1.5 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/10 text-amber-400 hover:text-amber-300 rounded-xl transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1 h-[70px]"
              title={language === 'en' ? 'Restart PC' : 'Bilgisayarı Yeniden Başlat'}
            >
              <RotateCcw className="w-5 h-5" />
              <span className="text-[7.5px] font-black uppercase tracking-wider">{systemLoc.restart || 'RESTART'}</span>
            </button>

            {/* Shutdown */}
            <button
              onClick={() => setConfirmAction('shutdown')}
              className="acrylic-tile p-1.5 bg-red-500/10 hover:bg-red-500/15 border border-red-500/10 text-red-400 hover:text-red-300 rounded-xl transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center gap-1 h-[70px]"
              title={language === 'en' ? 'Shut Down PC' : 'Bilgisayarı Kapat'}
            >
              <Power className="w-5 h-5" />
              <span className="text-[7.5px] font-black uppercase tracking-wider">{systemLoc.shutdown || 'KAPAT'}</span>
            </button>
          </div>

          {/* Footer info text */}
          <div className="text-[7.5px] text-zinc-600 font-extrabold text-center uppercase tracking-widest mt-3.5 border-t border-white/5 pt-2">
            {systemLoc.footer || 'GÜVENLİ ERİŞİM VE GÜÇ YÖNETİMİ'}
          </div>
        </div>

        {/* Card 2: Device Preferences */}
        <div className="glass-panel p-4.5 rounded-2.5xl flex flex-col justify-between border border-white/5 w-full shadow-2xl relative overflow-hidden">
          {/* Header */}
          <header className="mb-3 text-center border-b border-white/5 pb-2">
            <div className="mx-auto w-8 h-8 bg-green-500/10 text-green-400 rounded-full flex items-center justify-center mb-1.5">
              <Settings className="w-4.5 h-4.5" />
            </div>
            <h2 className="font-display text-[12.5px] font-black text-white uppercase tracking-wider">
              {settingsLoc.title || 'Cihaz Ayarları'} <span className="text-green-400 font-extrabold">.</span>
            </h2>
            <p className="text-[8.5px] text-zinc-500 font-semibold mt-0.5">{settingsLoc.subtitle || 'Yerel ekran tercihleri.'}</p>
          </header>

          {/* Inputs Column */}
          <div className="flex flex-col gap-3 my-1 text-left flex-grow justify-center">
            {/* Dil / Language Selection */}
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-white uppercase tracking-wider">{settingsLoc.lang_label || 'Dil / Language'}</span>
                <span className="text-[8px] text-zinc-500 font-bold mt-0.5">{language === 'en' ? 'Interface language' : 'Arayüz dili'}</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setLanguage('tr')}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-extrabold transition-all border cursor-pointer ${
                    language === 'tr'
                      ? 'bg-green-500/10 text-[#22c55e] border-green-500/20'
                      : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white'
                  }`}
                >
                  Türkçe
                </button>
                <button
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-extrabold transition-all border cursor-pointer ${
                    language === 'en'
                      ? 'bg-green-500/10 text-[#22c55e] border-green-500/20'
                      : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Tema / Theme Selection */}
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-white uppercase tracking-wider">{settingsLoc.theme_label || 'Tema / Theme'}</span>
                <span className="text-[8px] text-zinc-500 font-bold mt-0.5">{language === 'en' ? 'Visual color mode' : 'Görünüm rengi'}</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setTheme('dark')}
                  className={`px-2.5 py-1.5 rounded-lg text-[9.5px] font-extrabold transition-all border cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-green-500/10 text-[#22c55e] border-green-500/20'
                      : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white'
                  }`}
                >
                  {settingsLoc.theme_dark || 'Dark'}
                </button>
                <button
                  onClick={() => setTheme('light')}
                  className={`px-2.5 py-1.5 rounded-lg text-[9.5px] font-extrabold transition-all border cursor-pointer ${
                    theme === 'light'
                      ? 'bg-green-500/10 text-[#22c55e] border-green-500/20'
                      : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white'
                  }`}
                >
                  {settingsLoc.theme_light || 'Light'}
                </button>
              </div>
            </div>

            {/* Arayüz Ölçeği / Interface Scale */}
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-white uppercase tracking-wider">{settingsLoc.scale_label || 'Arayüz Ölçeği'}</span>
                <span className="text-[8px] text-zinc-500 font-bold mt-0.5">{language === 'en' ? 'Interface size' : 'Arayüz boyutu'}</span>
              </div>
              <div className="flex gap-1">
                {['100', '125', '150', '175'].map((scaleVal) => (
                  <button
                    key={scaleVal}
                    onClick={() => setUiScale(scaleVal)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-extrabold transition-all border cursor-pointer ${
                      uiScale === scaleVal
                        ? 'bg-green-500/10 text-[#22c55e] border-green-500/20'
                        : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white'
                    }`}
                  >
                    {scaleVal}%
                  </button>
                ))}
              </div>
            </div>

            {/* Optimizasyon / Performance Mode */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-white uppercase tracking-wider">{settingsLoc.low_perf_title || 'Düşük Performans Modu'}</span>
                  <span className="text-[8px] text-zinc-500 font-bold mt-0.5">{settingsLoc.low_perf_label || 'Optimizasyon'}</span>
                </div>
                <button
                  onClick={() => setLowPerformanceMode(!lowPerformanceMode)}
                  className={`px-3 py-1 rounded-lg text-[9px] font-extrabold transition-all border cursor-pointer ${
                    lowPerformanceMode
                      ? 'bg-green-500/15 text-[#22c55e] border-green-500/30'
                      : 'bg-zinc-850 text-zinc-400 border-white/5 hover:text-white'
                  }`}
                >
                  {lowPerformanceMode ? (language === 'en' ? 'ACTIVE' : 'AKTİF') : (language === 'en' ? 'INACTIVE' : 'PASİF')}
                </button>
              </div>
              <p className="text-[7.5px] text-zinc-500 font-semibold leading-relaxed mt-0.5">
                {settingsLoc.low_perf_desc || 'Performans modu açıklaması.'}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* CONFIRMATION OVERLAY MODAL */}
      {confirmAction && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm glass-panel-glow p-6 rounded-2xl flex flex-col items-center text-center">
            <div className="p-3 bg-red-500/10 text-red-400 rounded-2xl mb-4">
              <AlertTriangle className="w-8 h-8" />
            </div>
            
            <h3 className="text-sm font-black text-white uppercase tracking-wider mb-2">{systemLoc.confirm_title || 'Eylem Onayı'}</h3>
            <p className="text-xs text-zinc-400 leading-relaxed font-semibold mb-6">
              {confirmDesc}
            </p>

            <div className="flex gap-3 w-full">
              <button 
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-extrabold text-xs rounded-xl cursor-pointer active:scale-95 transition-all uppercase"
              >
                {systemLoc.confirm_no || 'Vazgeç'}
              </button>
              <button 
                onClick={handleConfirmAction}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs rounded-xl cursor-pointer active:scale-95 transition-all uppercase"
              >
                {systemLoc.confirm_yes || 'Onayla'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
