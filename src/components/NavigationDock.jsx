import React, { useState, useEffect, useRef } from 'react';
import { Home, Music, Cpu, Grid, Power, ChevronUp } from 'lucide-react';

export default function NavigationDock({ activeTab, setActiveTab, settings }) {
  const [isVisible, setIsVisible] = useState(false);
  const hideTimeoutRef = useRef(null);

  const { t } = settings;

  const navItems = [
    { id: 'home', label: t.tabs.home, icon: Home },
    { id: 'spotify', label: t.tabs.spotify, icon: Music },
    { id: 'perf', label: t.tabs.perf, icon: Cpu },
    { id: 'streamdeck', label: t.tabs.streamdeck, icon: Grid },
    { id: 'system', label: t.tabs.system, icon: Power },
  ];

  const showDock = () => {
    setIsVisible(true);
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
  };

  const startHideTimeout = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    hideTimeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 2500); // Auto-hide after 2.5 seconds of inactivity
  };

  useEffect(() => {
    // Show dock initially on load to guide the user, then hide it
    setIsVisible(true);
    startHideTimeout();
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, []);

  const handleTabClick = (id) => {
    setActiveTab(id);
    setIsVisible(false); // Hide dock immediately on tab switch
  };

  return (
    <>
      {/* Bottom Invisible Trigger Zone (detects mouse hover or touches at the bottom) */}
      <div 
        className="fixed bottom-0 left-0 right-0 h-8 z-40"
        onMouseEnter={showDock}
        onTouchStart={showDock}
      />

      {/* iOS-Style Home Indicator / Slide-up Handle (visible when dock is hidden) */}
      <div 
        className={`fixed bottom-2 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1 cursor-pointer transition-all duration-300 ${
          isVisible ? 'opacity-0 pointer-events-none translate-y-4' : 'opacity-80 hover:opacity-100 translate-y-0'
        }`}
        onMouseEnter={showDock}
        onClick={showDock}
        onTouchStart={showDock}
      >
        <ChevronUp className="w-4 h-4 text-zinc-500 animate-bounce" />
        <div className="w-12 h-1 bg-white/20 rounded-full" />
      </div>

      {/* Slide-up Dock menu */}
      <nav 
        onMouseEnter={showDock}
        onMouseLeave={startHideTimeout}
        className={`glass-panel-glow fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 p-2 rounded-2xl transition-all duration-500 ease-out ${
          isVisible 
            ? 'translate-y-0 opacity-100 scale-100' 
            : 'translate-y-28 opacity-0 scale-95 pointer-events-none'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`relative flex items-center justify-center p-3 rounded-xl transition-all duration-300 group cursor-pointer active:scale-90 ${
                isActive 
                  ? 'bg-white/10 text-[#22c55e] scale-110 shadow-[0_0_12px_rgba(34,197,94,0.2)]' 
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={item.label}
            >
              <Icon className="w-5.5 h-5.5" />
              
              {/* Tooltip */}
              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white bg-zinc-900 border border-white/5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap shadow-xl">
                {item.label}
              </span>

              {/* Active Indicator Dot */}
              {isActive && (
                <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
