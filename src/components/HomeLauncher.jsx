import React, { useState, useEffect } from 'react';
import { Music } from 'lucide-react';

export default function HomeLauncher({ setActiveTab, spotifyData, settings }) {
  const [time, setTime] = useState(new Date());
  const [greeting, setGreeting] = useState('Merhaba');
  const { t } = settings;

  useEffect(() => {
    // Update time every second
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    // Calculate greeting based on hour
    const hrs = new Date().getHours();
    if (hrs < 6) setGreeting(t.home.greeting_night);
    else if (hrs < 12) setGreeting(t.home.greeting_morning);
    else if (hrs < 18) setGreeting(t.home.greeting_afternoon);
    else setGreeting(t.home.greeting_evening);

    return () => clearInterval(timer);
  }, [t]);

  // Format hours and minutes with leading zero
  const formatTime = (tVal) => {
    const hrs = tVal.getHours().toString().padStart(2, '0');
    const mins = tVal.getMinutes().toString().padStart(2, '0');
    const secs = tVal.getSeconds().toString().padStart(2, '0');
    return { hrs, mins, secs };
  };

  const { hrs, mins, secs } = formatTime(time);

  // Format date
  const formatDate = (dateObj) => {
    const locale = settings.language === 'en' ? 'en-US' : 'tr-TR';
    return dateObj.toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const hasTrack = spotifyData?.activeSession && spotifyData?.songTitle;

  return (
    <div className="flex-1 flex flex-col justify-center items-center p-4 text-center h-full w-full select-none relative overflow-hidden animate-fade-in">

      {/* Ambient liquid blobs drifting behind the glass */}
      <div className="liquid-blob animate-blob-1 w-[260px] h-[260px] bg-emerald-500 top-[12%] left-[18%]" />
      <div className="liquid-blob animate-blob-2 w-[220px] h-[220px] bg-teal-400 bottom-[10%] right-[16%]" />

      {/* Greeting */}
      <span className="text-zinc-500 text-[9px] sm:text-[11px] font-black uppercase tracking-[0.35em] mb-2 sm:mb-3 select-none z-10">
        {greeting}
      </span>

      {/* Large Digital Clock — Google Sans font, solid premium white */}
      <div className="flex items-center justify-center font-google-sans tracking-tight select-none tabular-nums z-10 my-2">
        <span className="text-7xl sm:text-8xl md:text-[115px] font-black text-white leading-none">{hrs}</span>
        <span className="text-5xl sm:text-6xl md:text-[80px] text-[#22c55e]/60 animate-pulse px-1.5 sm:px-2.5 -translate-y-2 font-light leading-none">:</span>
        <span className="text-7xl sm:text-8xl md:text-[115px] font-black text-white leading-none">{mins}</span>
        <span className="text-xl sm:text-2xl md:text-[28px] text-[#22c55e] font-black ml-3 self-end mb-2 tabular-nums font-mono leading-none">
          {secs}
        </span>
      </div>

      {/* Full Date */}
      <div className="text-zinc-400 text-[9px] sm:text-[11px] font-black uppercase tracking-[0.3em] mt-3 sm:mt-4 border-t border-white/5 pt-2.5 px-6 z-10">
        {formatDate(time)}
      </div>

      {/* Now Playing acrylic pill — tap to open the Spotify screen */}
      {hasTrack && (
        <button
          onClick={() => setActiveTab && setActiveTab('spotify')}
          className="glass-panel acrylic-tile z-10 mt-3.5 sm:mt-5 flex items-center gap-3 pl-1.5 pr-5 py-1.5 rounded-full cursor-pointer active:scale-95 transition-transform max-w-[320px]"
          title={t.home.open_spotify}
        >
          <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border border-white/10 shadow-lg">
            {spotifyData.albumCover ? (
              <img src={spotifyData.albumCover} alt="" className={`w-full h-full object-cover ${spotifyData.isPlaying ? '' : 'opacity-60'}`} />
            ) : (
              <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                <Music className="w-4 h-4 text-zinc-600" />
              </div>
            )}
          </div>
          <div className="min-w-0 text-left">
            <span className="text-[11px] font-bold text-white truncate block leading-tight">
              {spotifyData.songTitle}
            </span>
            <span className="text-[9px] font-semibold text-zinc-400 truncate block leading-tight mt-0.5">
              {spotifyData.artistName}
            </span>
          </div>
          {spotifyData.isPlaying && (
            <div className="flex items-end gap-[2px] h-3.5 ml-1 flex-shrink-0">
              <span className="visualizer-bar w-[2.5px] h-full bg-[#22c55e] rounded-full" />
              <span className="visualizer-bar w-[2.5px] h-full bg-[#22c55e] rounded-full" />
              <span className="visualizer-bar w-[2.5px] h-full bg-[#22c55e] rounded-full" />
            </div>
          )}
        </button>
      )}

    </div>
  );
}
