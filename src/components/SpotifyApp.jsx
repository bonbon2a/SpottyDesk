import React, { useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Shuffle, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  SlidersHorizontal, 
  Wifi, 
  Music,
  Heart,
  Speaker
} from 'lucide-react';
import ProgressBar from './../App.jsx'; // Wait, let's keep ProgressBar, QueueList and VolumeControl in this component or import them if they are exported, or just write them locally inside SpotifyApp.jsx so we have absolute self-containment!
// Yes, writing them inside SpotifyApp.jsx is extremely clean because that makes this file fully self-contained!

// 1. Progress Bar Subcomponent
const LocalProgressBar = React.memo(function LocalProgressBar({
  externalProgressMs,
  durationMs,
  isPlaying,
  activeSession,
  onSeek
}) {
  const [progressMs, setProgressMs] = React.useState(externalProgressMs);
  const isDraggingProgress = useRef(false);
  const latestProgressMs = useRef(externalProgressMs);
  const progressSliderRef = useRef(null);

  React.useEffect(() => {
    if (!isDraggingProgress.current) {
      setProgressMs(externalProgressMs);
      latestProgressMs.current = externalProgressMs;
    }
  }, [externalProgressMs]);

  React.useEffect(() => {
    let timer = null;
    if (isPlaying && activeSession) {
      timer = setInterval(() => {
        if (!isDraggingProgress.current) {
          setProgressMs(prev => {
            const next = prev >= durationMs ? prev : prev + 1000;
            latestProgressMs.current = next;
            return next;
          });
        }
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, activeSession, durationMs]);

  const formatTime = (ms) => {
    const secs = ms / 1000;
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleProgressStart = (e) => {
    isDraggingProgress.current = true;
    handleProgressMove(e);
    window.addEventListener('mousemove', handleProgressMove);
    window.addEventListener('mouseup', handleProgressEnd);
    window.addEventListener('touchmove', handleProgressMove, { passive: false });
    window.addEventListener('touchend', handleProgressEnd);
  };

  const handleProgressMove = (e) => {
    if (!isDraggingProgress.current || !progressSliderRef.current) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const rect = progressSliderRef.current.getBoundingClientRect();
    let percentage = (clientX - rect.left) / rect.width;
    percentage = Math.max(0, Math.min(1, percentage));
    const val = Math.floor(percentage * durationMs);
    setProgressMs(val);
    latestProgressMs.current = val;
  };

  const handleProgressEnd = async () => {
    isDraggingProgress.current = false;
    window.removeEventListener('mousemove', handleProgressMove);
    window.removeEventListener('mouseup', handleProgressEnd);
    window.removeEventListener('touchmove', handleProgressMove);
    window.removeEventListener('touchend', handleProgressEnd);
    
    if (onSeek) {
      await onSeek(latestProgressMs.current);
    }
  };

  return (
    <div className="w-full mt-4 mb-2 px-2 flex-shrink-0">
      <div 
        ref={progressSliderRef}
        onMouseDown={handleProgressStart}
        onTouchStart={handleProgressStart}
        className="relative w-full h-5 flex items-center cursor-pointer group slider-container"
      >
        <div className="w-full h-1.5 bg-white/10 rounded-full slider-track-bg" />
        
        <div 
          className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-green-400 shadow-[0_0_8px_rgba(34,197,94,0.4)] top-1/2 -translate-y-1/2"
          style={{ width: `${(progressMs / durationMs) * 100}%` }}
        />
        
        <div 
          className="absolute w-4 h-4 rounded-full bg-[#22c55e] border-2 border-white shadow-[0_0_6px_rgba(34,197,94,0.6)] slider-thumb top-1/2 transition-transform duration-200"
          style={{ 
            left: `calc(${(progressMs / durationMs) * 100}% - 8px)`,
            transform: isDraggingProgress.current ? 'translateY(-50%) scale(1.25)' : 'translateY(-50%) scale(1)'
          }}
        />
      </div>

      <div className="flex justify-between text-[10.5px] font-extrabold text-zinc-500 mt-1 font-mono">
        <span>{formatTime(progressMs)}</span>
        <span>{formatTime(durationMs)}</span>
      </div>
    </div>
  );
});

// 2. Queue List Subcomponent
const LocalQueueList = React.memo(function LocalQueueList({ queue, onPlayQueueIndex, t, language }) {
  return (
    <div className="flex-grow overflow-y-auto flex flex-col gap-2 scrollbar-hide min-h-0">
      {queue.length > 0 ? (
        queue.map((song, idx) => (
          <button 
            key={song.id || idx}
            onClick={() => onPlayQueueIndex(idx)}
            className="flex items-center gap-3 w-full p-2.5 rounded-xl bg-white/0 hover:bg-white/5 text-left transition-all active:scale-95 group border border-transparent hover:border-white/5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg overflow-hidden flex-shrink-0 border border-white/5 shadow-md">
              <img 
                src={song.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=80&q=80'} 
                alt={song.name} 
                className="w-full h-full object-cover" 
              />
            </div>
            
            <div className="flex-grow min-w-0">
              <h3 className="text-[11.5px] sm:text-[12.5px] font-bold text-white truncate group-hover:text-[#22c55e] transition-colors leading-snug">
                {song.name}
              </h3>
              <p className="text-[9.5px] sm:text-[10.5px] text-zinc-500 font-semibold truncate leading-none mt-1">
                {song.artists?.[0]?.name || (language === 'en' ? 'Unknown' : 'Bilinmeyen')}
              </p>
            </div>
          </button>
        ))
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center text-center text-zinc-600 px-2 py-4">
          <Music className="w-6 h-6 mb-1 opacity-30 animate-pulse" />
          <span className="text-[11px] font-bold">{t.spotify.queue_empty}</span>
        </div>
      )}
    </div>
  );
});

// 3. Volume Control Subcomponent
const LocalVolumeControl = React.memo(function LocalVolumeControl({
  externalVolume,
  isMuted,
  onMuteToggle,
  onVolumeChange,
  t,
  language
}) {
  const [showVolumePopover, setShowVolumePopover] = React.useState(false);
  const [localVolume, setLocalVolume] = React.useState(externalVolume);
  const isDraggingVolume = useRef(false);
  const latestVolume = useRef(externalVolume);
  const popoverRef = useRef(null);
  const volumeSliderRef = useRef(null);

  React.useEffect(() => {
    if (!isDraggingVolume.current) {
      setLocalVolume(externalVolume);
      latestVolume.current = externalVolume;
    }
  }, [externalVolume]);

  React.useEffect(() => {
    const handleOutsideClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        if (!isDraggingVolume.current) {
          setShowVolumePopover(false);
        }
      }
    };
    if (showVolumePopover) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showVolumePopover]);

  const handleVolumeStart = (e) => {
    isDraggingVolume.current = true;
    handleVolumeMove(e);
    window.addEventListener('mousemove', handleVolumeMove);
    window.addEventListener('mouseup', handleVolumeEnd);
    window.addEventListener('touchmove', handleVolumeMove, { passive: false });
    window.addEventListener('touchend', handleVolumeEnd);
  };

  const handleVolumeMove = (e) => {
    if (!isDraggingVolume.current || !volumeSliderRef.current) return;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = volumeSliderRef.current.getBoundingClientRect();
    
    let percentage = (rect.bottom - clientY) / rect.height;
    percentage = Math.max(0, Math.min(1, percentage));
    setLocalVolume(percentage);
    latestVolume.current = percentage;
  };

  const handleVolumeEnd = async () => {
    isDraggingVolume.current = false;
    window.removeEventListener('mousemove', handleVolumeMove);
    window.removeEventListener('mouseup', handleVolumeEnd);
    window.removeEventListener('touchmove', handleVolumeMove);
    window.removeEventListener('touchend', handleVolumeEnd);
    
    if (onVolumeChange) {
      await onVolumeChange(latestVolume.current);
    }
  };

  return (
    <div ref={popoverRef} className="relative">
      <button 
        onClick={() => setShowVolumePopover(prev => !prev)}
        className={`p-2.5 rounded-xl transition-all active:scale-90 border border-transparent cursor-pointer ${
          showVolumePopover 
            ? 'text-[#22c55e] bg-green-500/10 border-green-500/10' 
            : 'text-zinc-500 hover:text-white hover:bg-white/5'
        }`}
        title={t.spotify.control_volume}
      >
        {isMuted || localVolume === 0 ? <VolumeX className="w-5.5 h-5.5 text-[#22c55e]" /> : <Volume2 className="w-5.5 h-5.5" />}
      </button>

      {showVolumePopover && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3.5 w-12 h-44 bg-zinc-950/95 border border-white/10 rounded-2xl p-2.5 flex flex-col items-center justify-between shadow-2xl z-50 animate-fade-in-up">
          <button 
            onClick={onMuteToggle}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white active:scale-90 transition-colors cursor-pointer"
            title={isMuted ? (language === 'en' ? 'Unmute' : 'Sesi Aç') : (language === 'en' ? 'Mute' : 'Sesi Kapat')}
          >
            {isMuted || localVolume === 0 ? <VolumeX className="w-4.5 h-4.5 text-[#22c55e]" /> : <Volume2 className="w-4.5 h-4.5 text-zinc-400" />}
          </button>

          <div 
            ref={volumeSliderRef}
            onMouseDown={handleVolumeStart}
            onTouchStart={handleVolumeStart}
            className="relative w-4 flex-grow flex items-center justify-center cursor-pointer rounded-lg mt-2.5 mb-1.5"
            style={{ height: '80px' }}
          >
            <div className="w-1.5 h-full bg-white/10 rounded-full" />
            <div 
              className="absolute bottom-0 w-1.5 rounded-full bg-[#22c55e] shadow-[0_0_6px_#10b981]"
              style={{ height: `${localVolume * 100}%` }}
            />
            <div 
              className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-2xl transition-transform duration-200"
              style={{ 
                bottom: `calc(${localVolume * 100}% - 7px)`,
                transform: isDraggingVolume.current ? 'scale(1.2)' : 'scale(1)'
              }}
            />
          </div>

          <span className="text-[9px] font-mono font-extrabold text-zinc-400 mt-1 flex-shrink-0">
            {Math.round(localVolume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
});

export default function SpotifyApp({
  token,
  activeSession,
  songTitle,
  artistName,
  albumCover,
  isPlaying,
  externalProgressMs,
  durationMs,
  volume,
  shuffle,
  repeat,
  deviceName,
  queue,
  isLiked,
  trackId,
  isMuted,
  devicesList,
  showDeviceOverlay,
  isFetchingDevices,
  setShowDeviceOverlay,
  fetchDevices,
  switchDevice,
  handlePlayPause,
  handleNext,
  handlePrev,
  handleShuffle,
  handleRepeat,
  playQueueIndex,
  handleLoginRedirect,
  pollPlayerState,
  handleSeek,
  handleVolumeChange,
  toggleMute,
  toggleLike,
  settings
}) {
  const { t, language } = settings;
  const titleContainerRef = useRef(null);
  const titleTextRef = useRef(null);
  const [isTitleOverflowing, setIsTitleOverflowing] = React.useState(false);

  const artistContainerRef = useRef(null);
  const artistTextRef = useRef(null);
  const [isArtistOverflowing, setIsArtistOverflowing] = React.useState(false);

  const touchStart = useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    const checkOverflow = () => {
      if (titleContainerRef.current && titleTextRef.current) {
        const containerWidth = titleContainerRef.current.clientWidth;
        const textWidth = titleTextRef.current.scrollWidth;
        setIsTitleOverflowing(textWidth > containerWidth);
      }
    };
    const timer = setTimeout(checkOverflow, 150);
    window.addEventListener('resize', checkOverflow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkOverflow);
    };
  }, [songTitle]);

  React.useEffect(() => {
    const checkOverflow = () => {
      if (artistContainerRef.current && artistTextRef.current) {
        const containerWidth = artistContainerRef.current.clientWidth;
        const textWidth = artistTextRef.current.scrollWidth;
        setIsArtistOverflowing(textWidth > containerWidth);
      }
    };
    const timer = setTimeout(checkOverflow, 150);
    window.addEventListener('resize', checkOverflow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkOverflow);
    };
  }, [artistName]);

  const handleCoverTouchStart = (e) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleCoverTouchEnd = (e) => {
    const touch = e.changedTouches[0];
    const diffX = touch.clientX - touchStart.current.x;
    const diffY = touch.clientY - touchStart.current.y;
    
    if (Math.abs(diffX) > 50 && Math.abs(diffY) < 35) {
      if (diffX > 0) {
        handlePrev();
      } else {
        handleNext();
      }
    }
  };

  const lastTap = useRef(0);
  const handleCoverTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 250) {
      handlePlayPause();
    }
    lastTap.current = now;
  };

  if (!token) {
    return (
      <section className="flex-1 h-full flex flex-col items-center justify-center p-4">
        <div className="relative w-full max-w-sm glass-panel p-6 rounded-2xl flex flex-col items-center justify-center text-center">
          <h1 className="text-sm font-bold text-white mb-2">{t.spotify.no_login_title}</h1>
          <p className="text-xs text-zinc-400 mb-5 leading-relaxed font-semibold">
            {t.spotify.no_login_desc}
          </p>
          <button onClick={handleLoginRedirect} className="px-6 py-2.5 bg-green-500 hover:bg-green-400 text-black font-extrabold rounded-xl text-xs cursor-pointer active:scale-95 transition-all">{t.spotify.login_button}</button>
        </div>
      </section>
    );
  }

  if (!activeSession) {
    return (
      <section className="flex-1 h-full flex flex-col items-center justify-center p-4">
        <div className="relative w-full max-w-sm glass-panel p-6 rounded-2xl flex flex-col items-center justify-center text-center">
          <h1 className="text-sm font-bold text-white mb-2">{t.spotify.no_session_title}</h1>
          <p className="text-xs text-zinc-400 mb-5 leading-relaxed font-semibold">
            {t.spotify.no_session_desc}
          </p>
          <button onClick={pollPlayerState} className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white font-extrabold rounded-xl text-xs cursor-pointer active:scale-95 transition-all">{t.spotify.refresh_button}</button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex-1 flex flex-row gap-3 overflow-hidden min-h-0 p-1 md:p-3 pb-6 max-w-6xl mx-auto w-full z-10">
      {/* COLUMN 1: NOW PLAYING */}
      <section className="relative w-[58%] h-full flex flex-col justify-between glass-panel rounded-2.5xl p-5 overflow-hidden">
        
        {/* Row 1: Cover + Title */}
        <div className="flex items-center gap-4 flex-1 min-h-0">
          
          <div 
            onMouseDown={handleCoverTap}
            onTouchStart={handleCoverTouchStart}
            onTouchEnd={handleCoverTouchEnd}
            className="relative aspect-square w-22 h-22 sm:w-26 sm:h-26 flex-shrink-0 rounded-2xl overflow-hidden shadow-2xl border border-white/5 cursor-pointer group"
          >
            {albumCover ? (
              <img 
                src={albumCover} 
                alt={songTitle} 
                className={`w-full h-full object-cover transform transition-all duration-500 ${isPlaying ? 'scale-100' : 'scale-[0.97] opacity-80'}`}
              />
            ) : (
              <div className="w-full h-full bg-zinc-950 flex items-center justify-center">
                <Music className="w-8 h-8 text-zinc-700 animate-pulse" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              {isPlaying ? <Pause className="w-6 h-6 text-white" /> : <Play className="w-6 h-6 text-white" />}
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center min-w-0 text-left">
            <div className="flex items-center justify-between w-full pr-1 gap-2">
              <div className="min-w-0 flex-1 overflow-hidden pr-2">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className="text-[7.5px] font-extrabold text-[#22c55e] uppercase tracking-widest leading-none bg-green-500/10 px-1 py-0.5 rounded text-glow-green border border-green-500/10">{t.spotify.active_sound}</span>
                </div>

                {/* Song Title (Marquee) */}
                <div ref={titleContainerRef} className="w-full overflow-hidden whitespace-nowrap relative">
                  {isTitleOverflowing ? (
                    <div className="flex gap-8 w-max" style={{ '--marquee-gap': '2rem' }}>
                      <h1 ref={titleTextRef} className="animate-marquee-loop text-[18px] sm:text-[22px] font-extrabold text-white tracking-tight leading-tight text-glow-white flex-shrink-0">
                        {songTitle}
                      </h1>
                      <h1 className="animate-marquee-loop text-[18px] sm:text-[22px] font-extrabold text-white tracking-tight leading-tight text-glow-white flex-shrink-0" aria-hidden="true">
                        {songTitle}
                      </h1>
                    </div>
                  ) : (
                    <h1 ref={titleTextRef} className="text-[18px] sm:text-[22px] font-extrabold text-white tracking-tight leading-tight text-glow-white truncate">
                      {songTitle}
                    </h1>
                  )}
                </div>

                {/* Artist Name (Marquee) */}
                <div ref={artistContainerRef} className="w-full overflow-hidden whitespace-nowrap relative mt-1">
                  {isArtistOverflowing ? (
                    <div className="flex gap-6 w-max" style={{ '--marquee-gap': '1.5rem' }}>
                      <p ref={artistTextRef} className="animate-marquee-loop text-[13px] text-zinc-400 font-semibold leading-normal flex-shrink-0">
                        {artistName}
                      </p>
                      <p className="animate-marquee-loop text-[13px] text-zinc-400 font-semibold leading-normal flex-shrink-0" aria-hidden="true">
                        {artistName}
                      </p>
                    </div>
                  ) : (
                    <p ref={artistTextRef} className="text-[13px] text-zinc-400 font-semibold truncate leading-normal">
                      {artistName}
                    </p>
                  )}
                </div>
              </div>

              {/* Like (Heart) Button */}
              <button 
                onClick={() => toggleLike(trackId)}
                className={`p-2.5 rounded-xl transition-all duration-300 active:scale-80 flex-shrink-0 cursor-pointer ${
                  isLiked 
                    ? 'text-[#22c55e] drop-shadow-[0_0_8px_rgba(34,197,94,0.4)] fill-current' 
                    : 'text-zinc-500 hover:text-white hover:bg-white/5'
                }`}
                title={isLiked ? t.spotify.liked_songs_remove : t.spotify.liked_songs_add}
              >
                <Heart className={`w-6 h-6 transition-transform duration-300 ${isLiked ? 'scale-110' : 'scale-100'}`} />
              </button>
            </div>
          </div>

        </div>

        {/* Row 2: Progress Seek Slider */}
        <LocalProgressBar 
          externalProgressMs={externalProgressMs}
          durationMs={durationMs}
          isPlaying={isPlaying}
          activeSession={activeSession}
          onSeek={handleSeek}
        />

        {/* Row 3: Playback Controls & Volume */}
        <div className="flex items-center justify-between gap-3 mt-3.5 border-t border-white/5 pt-3.5 flex-shrink-0">
          
          <div className="flex items-center gap-3">
            <button 
              onClick={handleShuffle}
              className={`p-2.5 rounded-xl transition-colors active:scale-90 cursor-pointer ${
                shuffle ? 'text-[#22c55e] bg-green-500/10 border border-green-500/10' : 'text-zinc-500 hover:text-white'
              }`}
              title={t.spotify.control_shuffle}
            >
              <Shuffle className="w-5.5 h-5.5" />
            </button>

            <button 
              onClick={handlePrev}
              className="p-2.5 rounded-xl text-zinc-300 hover:text-white active:scale-85 transition-all cursor-pointer"
              title={t.spotify.control_prev}
            >
              <SkipBack className="w-6 h-6 fill-current" />
            </button>

            <button 
              onClick={handlePlayPause}
              className="p-3.5 rounded-full bg-white text-black hover:scale-105 active:scale-85 shadow-2xl transition-all flex items-center justify-center cursor-pointer"
              title={isPlaying ? t.spotify.control_pause : t.spotify.control_play}
            >
              {isPlaying ? (
                <Pause className="w-6.5 h-6.5 fill-current text-zinc-950" />
              ) : (
                <Play className="w-6.5 h-6.5 fill-current text-zinc-950 translate-x-0.5" />
              )}
            </button>

            <button 
              onClick={handleNext}
              className="p-2.5 rounded-xl text-zinc-300 hover:text-white active:scale-85 transition-all cursor-pointer"
              title={t.spotify.control_next}
            >
              <SkipForward className="w-6 h-6 fill-current" />
            </button>

            <button 
              onClick={handleRepeat}
              className={`p-2.5 rounded-xl transition-colors active:scale-90 cursor-pointer ${
                repeat !== 'off' ? 'text-[#22c55e] bg-green-500/10 border border-green-500/10' : 'text-zinc-500 hover:text-white'
              }`}
              title={t.spotify.control_repeat}
            >
              <RotateCcw className="w-5.5 h-5.5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                fetchDevices();
                setShowDeviceOverlay(true);
              }}
              className="p-2.5 rounded-xl text-zinc-500 hover:text-white hover:bg-white/5 active:scale-90 transition-all border border-transparent hover:border-white/5 cursor-pointer"
              title={t.spotify.control_device}
            >
              <Speaker className="w-5.5 h-5.5" />
            </button>

            <LocalVolumeControl
              externalVolume={volume}
              isMuted={isMuted}
              onMuteToggle={toggleMute}
              onVolumeChange={handleVolumeChange}
              t={t}
              language={language}
            />
          </div>

        </div>

      </section>

      {/* COLUMN 2: QUEUE */}
      <aside className="relative w-[42%] h-full glass-panel rounded-2.5xl p-4 flex flex-col overflow-hidden">
        <h2 className="text-[12px] sm:text-[13px] font-extrabold text-white mb-3 tracking-wider flex items-center gap-1.5 flex-shrink-0 uppercase border-b border-white/5 pb-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#22c55e]" />
          {t.spotify.queue_title}
        </h2>
        
        <LocalQueueList queue={queue} onPlayQueueIndex={playQueueIndex} t={t} language={language} />
      </aside>

      {/* DEVICE SELECTOR OVERLAY */}
      {showDeviceOverlay && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm glass-panel-glow p-4 rounded-xl flex flex-col max-h-[80%]">
            <div className="flex justify-between items-center border-b border-white/5 pb-2.5 mb-2.5 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Speaker className="w-4.5 h-4.5 text-[#22c55e] animate-pulse" />
                <h3 className="text-white font-extrabold text-xs uppercase tracking-wider">{t.spotify.device_selector_title}</h3>
              </div>
              <button 
                onClick={() => setShowDeviceOverlay(false)}
                className="px-2.5 py-1 rounded-md text-[10px] bg-white/5 text-zinc-400 hover:text-white font-bold cursor-pointer"
              >
                {t.spotify.device_selector_close}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 scrollbar-hide min-h-0">
              {isFetchingDevices ? (
                <div className="flex-grow flex flex-col justify-center items-center py-6">
                  <RefreshCw className="w-5 h-5 text-green-500 animate-spin" />
                  <span className="text-[9px] text-zinc-500 font-bold mt-1">{t.spotify.device_scanning}</span>
                </div>
              ) : devicesList.length > 0 ? (
                devicesList.map((device) => (
                  <button
                    key={device.id}
                    onClick={() => switchDevice(device.id)}
                    className="flex items-center justify-between w-full p-2.5 rounded-lg hover:bg-white/5 text-left transition-all active:scale-98 group border border-transparent hover:border-white/5 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full ${device.is_active ? 'bg-emerald-500 animate-pulse shadow-[0_0_6px_#10b981]' : 'bg-zinc-600'}`} />
                      <div className="truncate text-left">
                        <span className={`text-xs font-bold ${device.is_active ? 'text-[#22c55e]' : 'text-zinc-300'}`}>
                          {device.name}
                        </span>
                        <span className="text-[8.5px] text-zinc-500 font-bold block uppercase mt-0.5">
                          {device.type}
                        </span>
                      </div>
                    </div>
                    {device.is_active && (
                      <span className="text-[8.5px] font-extrabold text-[#22c55e] uppercase bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/10">{t.spotify.device_active_badge}</span>
                    )}
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-zinc-500 text-center px-4">
                  <Wifi className="w-6 h-6 mb-1 text-zinc-600" />
                  <span className="text-[10px] font-bold leading-normal">{t.spotify.device_not_found}</span>
                  <button onClick={fetchDevices} className="mt-3 px-3 py-1.5 bg-white/5 border border-white/5 rounded-lg text-[9px] font-extrabold text-white cursor-pointer">{t.spotify.refresh_button}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
