import React, { useState, useEffect, useRef } from 'react';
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
  LogOut, 
  SlidersHorizontal, 
  Wifi, 
  Cpu, 
  HardDrive, 
  Clock, 
  Music,
  Heart,
  Activity,
  Speaker
} from 'lucide-react';

// Get correct API endpoint location based on environment (dev port 5173 vs prod port 8899)
const getBackendUrl = (path) => {
  if (window.location.port === '5173') {
    return `http://localhost:8899${path}`;
  }
  return path;
};

export default function App() {
  // Auth state from backend
  const [token, setToken] = useState(null);
  const [activeSession, setActiveSession] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Playback state (synced with Spotify)
  const [songTitle, setSongTitle] = useState('Oynatılmıyor');
  const [artistName, setArtistName] = useState('Bilinmeyen Sanatçı');
  const [albumName, setAlbumName] = useState('');
  const [albumCover, setAlbumCover] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressMs, setProgressMs] = useState(0);
  const [durationMs, setDurationMs] = useState(1);
  const [volume, setVolume] = useState(0.7); // 0 to 1
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off', 'track', 'context'
  const [deviceName, setDeviceName] = useState('');
  const [queue, setQueue] = useState([]);

  // Heart button liked state & Track ID state
  const [trackId, setTrackId] = useState('');
  const [isLiked, setIsLiked] = useState(false);

  // Spotify Device Selector State
  const [devicesList, setDevicesList] = useState([]);
  const [showDeviceOverlay, setShowDeviceOverlay] = useState(false);
  const [isFetchingDevices, setIsFetchingDevices] = useState(false);

  // Volume Popover State
  const [showVolumePopover, setShowVolumePopover] = useState(false);
  const popoverRef = useRef(null);

  // Marquee text states and refs
  const titleContainerRef = useRef(null);
  const titleTextRef = useRef(null);
  const [isTitleOverflowing, setIsTitleOverflowing] = useState(false);

  const artistContainerRef = useRef(null);
  const artistTextRef = useRef(null);
  const [isArtistOverflowing, setIsArtistOverflowing] = useState(false);

  // Top Status Bar States
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  // Background Crossfade layers (AMOLED vanishing into black)
  const [bgLayer1, setBgLayer1] = useState('radial-gradient(circle at 20% 35%, rgba(34, 197, 94, 0.15) 0%, #000000 70%)');
  const [bgLayer2, setBgLayer2] = useState('');
  const [activeLayer, setActiveLayer] = useState(1);
  const activeLayerRef = useRef(1);
  const bgLayer1Ref = useRef('radial-gradient(circle at 20% 35%, rgba(34, 197, 94, 0.15) 0%, #000000 70%)');
  const bgLayer2Ref = useRef('');

  // PC Performance Telemetry (CPU load, CPU temp, RAM, GPU load, GPU temp)
  const [pcStats, setPcStats] = useState({
    cpu: 0,
    cpuTemp: 0,
    ram: 0,
    gpu: 0,
    gpuTemp: 0,
    uptime: 0,
    platform: 'win32',
    hostname: 'Bilgisayarım'
  });

  // Mute volume backup
  const [isMuted, setIsMuted] = useState(false);
  const [preMuteVolume, setPreMuteVolume] = useState(0.7);

  // Refs for drag and gestures
  const progressSliderRef = useRef(null);
  const volumeSliderRef = useRef(null);
  const isDraggingProgress = useRef(false);
  const isDraggingVolume = useRef(false);
  const lastTrackUri = useRef('');
  const touchStart = useRef({ x: 0, y: 0 });
  const latestProgressMs = useRef(0);
  const latestVolume = useRef(0.7);

  // Fetch active token on mount
  const checkBackendAuth = async () => {
    try {
      const response = await fetch(getBackendUrl('/api/token'));
      const data = await response.json();
      if (data.token) {
        setToken(data.token);
      } else {
        setToken(null);
      }
    } catch (e) {
      console.error("Failed to fetch token from backend:", e);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkBackendAuth();
  }, []);

  // Time and Date Updater
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
      setDateStr(now.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Poll PC Hardware Telemetry
  useEffect(() => {
    const fetchPcStats = async () => {
      try {
        const res = await fetch(getBackendUrl('/api/system'));
        if (res.ok) {
          const data = await res.json();
          setPcStats(data);
        }
      } catch (e) {
        console.error("Error fetching hardware telemetry:", e);
      }
    };
    
    fetchPcStats();
    const interval = setInterval(fetchPcStats, 1500);
    return () => clearInterval(interval);
  }, []);

  // Close Volume Popover when clicking outside
  useEffect(() => {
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

  // Check title text overflow for marquee animation
  useEffect(() => {
    const checkOverflow = () => {
      if (titleContainerRef.current && titleTextRef.current) {
        const containerWidth = titleContainerRef.current.clientWidth;
        const textWidth = titleTextRef.current.scrollWidth;
        setIsTitleOverflowing(textWidth > containerWidth);
      }
    };
    
    // Check after DOM updates
    const timer = setTimeout(checkOverflow, 150);
    window.addEventListener('resize', checkOverflow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkOverflow);
    };
  }, [songTitle]);

  // Check artist text overflow for marquee animation
  useEffect(() => {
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

  // Spotify API Fetch Helper
  const spotifyFetch = async (endpoint, method = 'GET', body = null) => {
    let activeToken = token;
    try {
      const tokenRes = await fetch(getBackendUrl('/api/token'));
      const tokenData = await tokenRes.json();
      if (tokenData.token) {
        activeToken = tokenData.token;
        setToken(activeToken);
      } else {
        setToken(null);
        return { error: 'unauthorized' };
      }
    } catch (e) {
      return { error: 'unauthorized' };
    }

    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${activeToken}`,
        'Content-Type': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(`https://api.spotify.com/v1${endpoint}`, options);
      if (response.status === 204) return { status: 204 };
      if (response.status === 401) {
        setToken(null);
        return { error: 'unauthorized' };
      }
      if (!response.ok) return { error: response.status };
      return await response.json();
    } catch (e) {
      return { error: 'network_error' };
    }
  };

  // Check if current track is saved/liked in Spotify library
  const checkIsLiked = async (id) => {
    if (!id) return;
    try {
      const data = await spotifyFetch(`/me/tracks/contains?ids=${id}`);
      if (Array.isArray(data) && data.length > 0) {
        setIsLiked(data[0]);
      }
    } catch (e) {
      console.error("Error checking saved track status:", e);
    }
  };

  // Toggle saved status (like / unlike)
  const toggleLike = async (id) => {
    if (!id) return;
    const nextLiked = !isLiked;
    setIsLiked(nextLiked); // Optimistic UI update
    try {
      const method = nextLiked ? 'PUT' : 'DELETE';
      await spotifyFetch(`/me/tracks?ids=${id}`, method);
    } catch (e) {
      console.error("Error updating saved track status:", e);
      setIsLiked(!nextLiked); // Revert on failure
    }
  };

  // Extract border colors from album art to match the background gradient
  const extractCoverColor = (imageUrl, callback) => {
    if (!imageUrl) {
      callback('radial-gradient(circle at 20% 35%, rgba(34, 197, 94, 0.15) 0%, #000000 70%)');
      return;
    }
    const img = new Image();
    img.crossOrigin = "Anonymous"; // Enable CORS for Spotify CDN
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 10;
        canvas.height = 10;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 10, 10);
        
        const imgData = ctx.getImageData(0, 0, 10, 10).data;
        let r = 0, g = 0, b = 0, count = 0;
        
        // Sample border pixels (top, bottom, left, right edges)
        for (let x = 0; x < 10; x++) {
          // Top border
          let idx = x * 4;
          r += imgData[idx]; g += imgData[idx+1]; b += imgData[idx+2]; count++;
          // Bottom border
          idx = (90 + x) * 4;
          r += imgData[idx]; g += imgData[idx+1]; b += imgData[idx+2]; count++;
        }
        for (let y = 1; y < 9; y++) {
          // Left border
          let idx = (y * 10) * 4;
          r += imgData[idx]; g += imgData[idx+1]; b += imgData[idx+2]; count++;
          // Right border
          idx = (y * 10 + 9) * 4;
          r += imgData[idx]; g += imgData[idx+1]; b += imgData[idx+2]; count++;
        }
        
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
        
        // Create radial gradient centered behind artwork
        const gradient = `radial-gradient(circle at 20% 35%, rgba(${r}, ${g}, ${b}, 0.28) 0%, #000000 75%)`;
        callback(gradient);
      } catch (e) {
        console.error("Failed to extract colors:", e);
        callback('radial-gradient(circle at 20% 35%, rgba(34, 197, 94, 0.15) 0%, #000000 70%)');
      }
    };
    img.onerror = () => {
      callback('radial-gradient(circle at 20% 35%, rgba(34, 197, 94, 0.15) 0%, #000000 70%)');
    };
    img.src = imageUrl;
  };

  // Poll Playback State
  const pollPlayerState = async () => {
    if (!token) return;

    const data = await spotifyFetch('/me/player');
    if (data.error) {
      if (data.error === 'unauthorized') {
        setToken(null);
      }
      setActiveSession(false);
      return;
    }
    
    if (data.status === 204 || !data.item) {
      setActiveSession(false);
      return;
    }

    setActiveSession(true);
    setIsPlaying(data.is_playing);
    setDurationMs(data.item.duration_ms);
    setSongTitle(data.item.name);
    setArtistName(data.item.artists.map(a => a.name).join(', '));
    setAlbumName(data.item.album.name);
    setShuffle(data.shuffle_state);
    setRepeat(data.repeat_state);
    setTrackId(data.item.id);
    
    if (data.device) {
      setDeviceName(data.device.name);
      if (!isDraggingVolume.current) {
        setVolume(data.device.volume_percent / 100);
        latestVolume.current = data.device.volume_percent / 100;
      }
    }

    if (!isDraggingProgress.current) {
      setProgressMs(data.progress_ms);
      latestProgressMs.current = data.progress_ms;
    }

    const currentCover = data.item.album.images?.[0]?.url || '';
    setAlbumCover(currentCover);

    if (data.item.uri !== lastTrackUri.current) {
      lastTrackUri.current = data.item.uri;
      fetchQueue();
      checkIsLiked(data.item.id);

      // Asynchronously extract actual cover border colors and transition
      extractCoverColor(currentCover, (newGradient) => {
        if (activeLayerRef.current === 1) {
          bgLayer2Ref.current = newGradient;
          setBgLayer2(newGradient);
          activeLayerRef.current = 2;
          setActiveLayer(2);
        } else {
          bgLayer1Ref.current = newGradient;
          setBgLayer1(newGradient);
          activeLayerRef.current = 1;
          setActiveLayer(1);
        }
      });
    }
  };

  // Fetch Spotify Queue
  const fetchQueue = async () => {
    const data = await spotifyFetch('/me/player/queue');
    if (data && data.queue) {
      setQueue(data.queue.slice(0, 5));
    }
  };

  // Fetch Spotify Available Devices
  const fetchDevices = async () => {
    setIsFetchingDevices(true);
    try {
      const data = await spotifyFetch('/me/player/devices');
      if (data && data.devices) {
        setDevicesList(data.devices);
      }
    } catch (e) {
      console.error("Error fetching devices:", e);
    } finally {
      setIsFetchingDevices(false);
    }
  };

  // Switch Spotify Playback active device
  const switchDevice = async (id) => {
    try {
      await spotifyFetch('/me/player', 'PUT', { device_ids: [id] });
      // Optimistic update of active device name in header
      const targetDevice = devicesList.find(d => d.id === id);
      if (targetDevice) {
        setDeviceName(targetDevice.name);
      }
      setTimeout(pollPlayerState, 450);
    } catch (e) {
      console.error("Error switching playback device:", e);
    }
    setShowDeviceOverlay(false);
  };

  // Polling setup
  useEffect(() => {
    if (!token) return;
    pollPlayerState();
    const interval = setInterval(pollPlayerState, 1500);
    return () => clearInterval(interval);
  }, [token]);

  // Smooth local progression timer (interpolates between API polls)
  useEffect(() => {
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

  // Playback Control Handlers
  const handlePlayPause = async () => {
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    await spotifyFetch(`/me/player/${nextPlaying ? 'play' : 'pause'}`, 'PUT');
    setTimeout(pollPlayerState, 300);
  };

  const handleNext = async () => {
    await spotifyFetch('/me/player/next', 'POST');
    setTimeout(pollPlayerState, 400);
  };

  const handlePrev = async () => {
    await spotifyFetch('/me/player/previous', 'POST');
    setTimeout(pollPlayerState, 400);
  };

  const handleShuffle = async () => {
    const nextShuffle = !shuffle;
    setShuffle(nextShuffle);
    await spotifyFetch(`/me/player/shuffle?state=${nextShuffle}`, 'PUT');
  };

  const handleRepeat = async () => {
    let nextRepeat = 'off';
    if (repeat === 'off') nextRepeat = 'track';
    else if (repeat === 'track') nextRepeat = 'context';
    
    setRepeat(nextRepeat);
    await spotifyFetch(`/me/player/repeat?state=${nextRepeat}`, 'PUT');
  };

  const playQueueIndex = async (index) => {
    try {
      const skips = index + 1;
      for (let i = 0; i < skips; i++) {
        await spotifyFetch('/me/player/next', 'POST');
        if (i < skips - 1) {
          await new Promise(resolve => setTimeout(resolve, 150));
        }
      }
    } catch (e) {
      console.error("Error skipping to queue item:", e);
    }
    setTimeout(pollPlayerState, 400);
  };

  const handleLoginRedirect = () => {
    window.location.href = getBackendUrl('/login');
  };

  const handleLogout = async () => {
    try {
      await fetch(getBackendUrl('/api/logout'), { method: 'POST' });
    } catch (e) {}
    setToken(null);
  };

  // Draggable Progress Handler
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
    
    await spotifyFetch(`/me/player/seek?position_ms=${latestProgressMs.current}`, 'PUT');
    setTimeout(pollPlayerState, 300);
  };

  // Draggable Volume Handler (Vertical)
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
    
    // Vertical coordinate logic: bottom of the popover track is 0, top is 1
    let percentage = (rect.bottom - clientY) / rect.height;
    percentage = Math.max(0, Math.min(1, percentage));
    setVolume(percentage);
    latestVolume.current = percentage;
    if (percentage > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleVolumeEnd = async () => {
    isDraggingVolume.current = false;
    window.removeEventListener('mousemove', handleVolumeMove);
    window.removeEventListener('mouseup', handleVolumeEnd);
    window.removeEventListener('touchmove', handleVolumeMove);
    window.removeEventListener('touchend', handleVolumeEnd);
    
    const volumePercent = Math.round(latestVolume.current * 100);
    await spotifyFetch(`/me/player/volume?volume_percent=${volumePercent}`, 'PUT');
  };

  const toggleMute = async () => {
    if (isMuted) {
      setVolume(preMuteVolume);
      latestVolume.current = preMuteVolume;
      setIsMuted(false);
      await spotifyFetch(`/me/player/volume?volume_percent=${Math.round(preMuteVolume * 100)}`, 'PUT');
    } else {
      setPreMuteVolume(volume);
      setVolume(0);
      latestVolume.current = 0;
      setIsMuted(true);
      await spotifyFetch(`/me/player/volume?volume_percent=0`, 'PUT');
    }
  };

  // Cover Touch Gestures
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
        handlePrev(); // Swipe Right -> Previous Track
      } else {
        handleNext(); // Swipe Left -> Next Track
      }
    }
  };

  const lastTap = useRef(0);
  const handleCoverTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 250) {
      handlePlayPause(); // Double Tap -> Play/Pause
    }
    lastTap.current = now;
  };

  const formatTime = (ms) => {
    const secs = ms / 1000;
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col justify-center items-center bg-black">
        <RefreshCw className="w-6 h-6 text-green-500 animate-spin" />
        <span className="text-zinc-500 mt-4 font-semibold text-xs tracking-wider">Masaüstü Companion Kuruluyor...</span>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black text-[#f4f4f5] flex flex-col select-none p-3 gap-2.5 font-sans">
      
      {/* BACKGROUND CROSSFADE LAYERS (Vanish into black, centered behind album cover) */}
      <div 
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-in-out z-0 pointer-events-none"
        style={{ 
          background: bgLayer1,
          opacity: activeLayer === 1 ? 1 : 0 
        }} 
      />
      <div 
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-in-out z-0 pointer-events-none"
        style={{ 
          background: bgLayer2,
          opacity: activeLayer === 2 ? 1 : 0 
        }} 
      />

      {/* TOP HEADER STATUS BAR (Clock, Spotify connection, and expanded PC/GPU Telemetry) */}
      <header className="relative z-10 w-full h-10 flex items-center justify-between px-3 bg-zinc-950/60 backdrop-blur-xl border border-white/5 rounded-xl flex-shrink-0">
        
        {/* Left: Time & Date */}
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#22c55e]" />
          <span className="text-white font-extrabold text-[13px] sm:text-[14px] tracking-tight">{timeStr}</span>
          <span className="text-zinc-500 font-extrabold text-[10px] sm:text-[11px] uppercase border-l border-white/10 pl-2">{dateStr}</span>
        </div>

        {/* Center: Spotify playback info (Interactive Device Selector Trigger) */}
        <button 
          onClick={() => {
            fetchDevices();
            setShowDeviceOverlay(true);
          }}
          className="hidden sm:flex items-center gap-1.5 text-[10px] sm:text-[11px] text-zinc-400 hover:text-[#22c55e] font-semibold max-w-[260px] truncate transition-colors active:scale-95 cursor-pointer bg-transparent border-none outline-none"
          title="Çalma Cihazını Değiştir"
        >
          {deviceName ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping flex-shrink-0" />
              <span className="truncate">{deviceName} üzerinden çalınıyor</span>
            </>
          ) : (
            <span>Cihaz seçin</span>
          )}
        </button>

        {/* Right: Comprehensive Telemetry stats */}
        <div className="flex items-center gap-3">
          
          {/* CPU Stats */}
          <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400">
            <Cpu className="w-3.5 h-3.5 text-[#22c55e] flex-shrink-0" />
            <span className="text-zinc-500">CPU:</span>
            <span className="text-white">{pcStats.cpu}%</span>
            <span className="text-[#22c55e] border-l border-white/10 pl-1.5 ml-1">{pcStats.cpuTemp}°C</span>
          </div>

          {/* GPU Stats */}
          <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400 border-l border-white/10 pl-3">
            <Activity className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
            <span className="text-zinc-500">GPU:</span>
            <span className="text-white">{pcStats.gpu || 0}%</span>
            <span className="text-teal-400 border-l border-white/10 pl-1.5 ml-1">{pcStats.gpuTemp || 0}°C</span>
          </div>

          {/* RAM Stats */}
          <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400 border-l border-white/10 pl-3">
            <HardDrive className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
            <span className="text-zinc-500">RAM:</span>
            <span className="text-white">{pcStats.ram}%</span>
          </div>

          {/* Logout option */}
          <button 
            onClick={handleLogout}
            className="text-zinc-500 hover:text-red-400 p-0.5 ml-1.5 transition-colors flex-shrink-0"
            title="Çıkış Yap"
          >
            <LogOut className="w-4 h-4" />
          </button>

        </div>

      </header>

      {/* MAIN VIEW AREA (Player + Queue side-by-side) */}
      <main className="relative z-10 flex-1 flex flex-row gap-3 overflow-hidden min-h-0">
        
        {!token ? (
          <section className="flex-1 h-full flex flex-col items-center justify-center">
            <div className="w-full max-w-sm glass-panel p-6 rounded-2xl flex flex-col items-center justify-center text-center">
              <h1 className="text-sm font-bold text-white mb-2">Giriş Yapılmadı</h1>
              <button onClick={handleLoginRedirect} className="px-4 py-2 bg-green-500 text-black font-bold rounded-lg text-xs">Giriş Yap</button>
            </div>
          </section>
        ) : !activeSession ? (
          <section className="flex-1 h-full flex flex-col items-center justify-center">
            <div className="w-full max-w-sm glass-panel p-6 rounded-2xl flex flex-col items-center justify-center text-center">
              <h1 className="text-sm font-bold text-white mb-2">Aktif Oturum Yok</h1>
              <button onClick={pollPlayerState} className="px-4 py-2 bg-white/10 text-white font-bold rounded-lg text-xs">Yenile</button>
            </div>
          </section>
        ) : (
          <>
            {/* COLUMN 1: SPOTIFY NOW PLAYING (58% Width) */}
            <section className="w-[58%] h-full flex flex-col justify-between glass-panel rounded-2xl p-4 overflow-hidden">
              
              {/* Row 1: Album Artwork + Details */}
              <div className="flex items-center gap-4 flex-1 min-h-0">
                
                {/* Album Cover Art (Touch Gestures) */}
                <div 
                  onMouseDown={handleCoverTap}
                  onTouchStart={handleCoverTouchStart}
                  onTouchEnd={handleCoverTouchEnd}
                  className="relative aspect-square w-26 h-26 sm:w-28 sm:h-28 flex-shrink-0 rounded-xl overflow-hidden shadow-2xl border border-white/5 cursor-pointer group"
                  title="Çift Tık: Duraklat | Kaydır: Geç"
                >
                  {albumCover ? (
                    <img 
                      src={albumCover} 
                      alt={songTitle} 
                      className={`w-full h-full object-cover transform transition-all duration-500 ${isPlaying ? 'scale-100' : 'scale-[0.97] opacity-80'}`}
                    />
                  ) : (
                    <div className="w-full h-full bg-zinc-950 flex items-center justify-center">
                      <Music className="w-7 h-7 text-zinc-700 animate-pulse" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    {isPlaying ? <Pause className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white" />}
                  </div>
                </div>

                {/* Track Details */}
                <div className="flex-1 flex flex-col justify-center min-w-0 text-left">
                  
                  <div className="flex items-center justify-between w-full pr-1 gap-2">
                    <div className="min-w-0 flex-1">
                      
                      {/* Active Badge */}
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[7.5px] font-extrabold text-[#22c55e] uppercase tracking-widest leading-none bg-green-500/10 px-1 py-0.5 rounded text-glow-green border border-green-500/10">AKTİF SES</span>
                      </div>

                      {/* Clean sliding song title (marquee when overflowing) */}
                      <div 
                        ref={titleContainerRef} 
                        className="w-full overflow-hidden whitespace-nowrap relative"
                      >
                        {isTitleOverflowing ? (
                          <div className="flex gap-8 w-max" style={{ '--marquee-gap': '2rem' }}>
                            <h1 
                              ref={titleTextRef}
                              className="animate-marquee-loop text-[18px] sm:text-[20px] font-extrabold text-white tracking-tight leading-tight text-glow-white flex-shrink-0"
                            >
                              {songTitle}
                            </h1>
                            <h1 className="animate-marquee-loop text-[18px] sm:text-[20px] font-extrabold text-white tracking-tight leading-tight text-glow-white flex-shrink-0" aria-hidden="true">
                              {songTitle}
                            </h1>
                          </div>
                        ) : (
                          <h1 
                            ref={titleTextRef}
                            className="text-[18px] sm:text-[20px] font-extrabold text-white tracking-tight leading-tight text-glow-white truncate"
                          >
                            {songTitle}
                          </h1>
                        )}
                      </div>

                      {/* Clean sliding artist name (marquee when overflowing) */}
                      <div 
                        ref={artistContainerRef} 
                        className="w-full overflow-hidden whitespace-nowrap relative mt-0.5"
                      >
                        {isArtistOverflowing ? (
                          <div className="flex gap-6 w-max" style={{ '--marquee-gap': '1.5rem' }}>
                            <p 
                              ref={artistTextRef}
                              className="animate-marquee-loop text-[13px] text-zinc-400 font-semibold leading-normal flex-shrink-0"
                            >
                              {artistName}
                            </p>
                            <p className="animate-marquee-loop text-[13px] text-zinc-400 font-semibold leading-normal flex-shrink-0" aria-hidden="true">
                              {artistName}
                            </p>
                          </div>
                        ) : (
                          <p 
                            ref={artistTextRef}
                            className="text-[13px] text-zinc-400 font-semibold truncate leading-normal"
                          >
                            {artistName}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Spotify Like (Heart) Button */}
                    <button 
                      onClick={() => toggleLike(trackId)}
                      className={`p-2 rounded-xl transition-all duration-300 active:scale-80 flex-shrink-0 ${
                        isLiked 
                          ? 'text-[#22c55e] drop-shadow-[0_0_8px_rgba(34,197,94,0.4)] fill-current' 
                          : 'text-zinc-500 hover:text-white hover:bg-white/5'
                      }`}
                      title={isLiked ? "Kitaplıktan Kaldır" : "Kitaplığa Ekle"}
                    >
                      <Heart className={`w-5.5 h-5.5 transition-transform duration-300 ${isLiked ? 'scale-110' : 'scale-100'}`} />
                    </button>
                  </div>

                </div>

              </div>

              {/* Row 2: Progress Seek Slider */}
              <div className="w-full py-1 mt-auto flex-shrink-0">
                <div 
                  ref={progressSliderRef}
                  onMouseDown={handleProgressStart}
                  onTouchStart={handleProgressStart}
                  className="relative w-full h-5 flex items-center cursor-pointer group slider-container"
                >
                  <div className="w-full h-1.5 bg-white/5 rounded-full" />
                  
                  <div 
                    className="absolute left-0 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-green-400 shadow-[0_0_8px_rgba(34,197,94,0.4)]"
                    style={{ width: `${(progressMs / durationMs) * 100}%` }}
                  />
                  
                  <div 
                    className="absolute w-4 h-4 rounded-full bg-white shadow-2xl slider-thumb transition-transform duration-200"
                    style={{ 
                      left: `calc(${(progressMs / durationMs) * 100}% - 8px)`,
                      transform: isDraggingProgress.current ? 'scale(1.25)' : 'scale(1)'
                    }}
                  />
                </div>

                <div className="flex justify-between text-[10.5px] font-extrabold text-zinc-500 mt-1 font-mono">
                  <span>{formatTime(progressMs)}</span>
                  <span>{formatTime(durationMs)}</span>
                </div>
              </div>

              {/* Row 3: Playback Controls & Volume Slider */}
              <div className="flex items-center justify-between gap-3 mt-1 border-t border-white/5 pt-2.5 flex-shrink-0">
                
                {/* Control Action Buttons */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleShuffle}
                    className={`p-2.5 rounded-xl transition-colors active:scale-90 ${
                      shuffle ? 'text-[#22c55e] bg-green-500/10 border border-green-500/10' : 'text-zinc-500 hover:text-white'
                    }`}
                    title="Karıştır"
                  >
                    <Shuffle className="w-5.5 h-5.5" />
                  </button>

                  <button 
                    onClick={handlePrev}
                    className="p-2.5 rounded-xl text-zinc-300 hover:text-white active:scale-85 transition-all"
                    title="Önceki Şarkı"
                  >
                    <SkipBack className="w-6 h-6 fill-current" />
                  </button>

                  <button 
                    onClick={handlePlayPause}
                    className="p-3.5 rounded-full bg-white text-black hover:scale-105 active:scale-85 shadow-2xl transition-all flex items-center justify-center"
                    title={isPlaying ? "Durdur" : "Oynat"}
                  >
                    {isPlaying ? (
                      <Pause className="w-6.5 h-6.5 fill-current text-zinc-950" />
                    ) : (
                      <Play className="w-6.5 h-6.5 fill-current text-zinc-950 translate-x-0.5" />
                    )}
                  </button>

                  <button 
                    onClick={handleNext}
                    className="p-2.5 rounded-xl text-zinc-300 hover:text-white active:scale-85 transition-all"
                    title="Sonraki Şarkı"
                  >
                    <SkipForward className="w-6 h-6 fill-current" />
                  </button>

                  <button 
                    onClick={handleRepeat}
                    className={`p-2.5 rounded-xl transition-colors active:scale-90 ${
                      repeat !== 'off' ? 'text-[#22c55e] bg-green-500/10 border border-green-500/10' : 'text-zinc-500 hover:text-white'
                    }`}
                    title="Tekrarla"
                  >
                    <RotateCcw className="w-5.5 h-5.5" />
                  </button>
                </div>

                {/* Spotify Devices & Popover Volume controls */}
                <div className="flex items-center gap-3">
                  
                  {/* Spotify Device Selector Trigger Button */}
                  <button 
                    onClick={() => {
                      fetchDevices();
                      setShowDeviceOverlay(true);
                    }}
                    className="p-2.5 rounded-xl text-zinc-500 hover:text-white hover:bg-white/5 active:scale-90 transition-all border border-transparent hover:border-white/5"
                    title="Cihaz Seçici (Spotify Connect)"
                  >
                    <Speaker className="w-5.5 h-5.5" />
                  </button>

                  {/* Vertical Pop-up Volume Slider Control */}
                  <div ref={popoverRef} className="relative">
                    <button 
                      onClick={() => setShowVolumePopover(prev => !prev)}
                      className={`p-2.5 rounded-xl transition-all active:scale-90 border border-transparent ${
                        showVolumePopover 
                          ? 'text-[#22c55e] bg-green-500/10 border-green-500/10' 
                          : 'text-zinc-500 hover:text-white hover:bg-white/5'
                      }`}
                      title="Ses Kontrolü"
                    >
                      {isMuted || volume === 0 ? <VolumeX className="w-5.5 h-5.5 text-[#22c55e]" /> : <Volume2 className="w-5.5 h-5.5" />}
                    </button>

                    {/* Vertical Volume Popover Bubble */}
                    {showVolumePopover && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3.5 w-12 h-44 bg-zinc-950/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-2.5 flex flex-col items-center justify-between shadow-2xl z-50 animate-fade-in-up">
                        
                        {/* Mute toggle button inside popover */}
                        <button 
                          onClick={toggleMute}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-white active:scale-90 transition-colors"
                          title={isMuted ? "Sesi Aç" : "Sesi Kapat"}
                        >
                          {isMuted || volume === 0 ? <VolumeX className="w-4.5 h-4.5 text-[#22c55e]" /> : <Volume2 className="w-4.5 h-4.5 text-zinc-400" />}
                        </button>

                        {/* Vertical Slider Track */}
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
                            style={{ height: `${volume * 100}%` }}
                          />
                          <div 
                            className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-2xl transition-transform duration-200"
                            style={{ 
                              bottom: `calc(${volume * 100}% - 7px)`,
                              transform: isDraggingVolume.current ? 'scale(1.2)' : 'scale(1)'
                            }}
                          />
                        </div>

                        {/* Numeric Volume indicator */}
                        <span className="text-[9px] font-mono font-extrabold text-zinc-400 mt-1 flex-shrink-0">
                          {Math.round(volume * 100)}%
                        </span>

                      </div>
                    )}
                  </div>

                </div>

              </div>

            </section>

            {/* COLUMN 2: SPOTIFY QUEUE CARD (42% Width) */}
            <aside className="w-[42%] h-full glass-panel rounded-2xl p-3.5 flex flex-col overflow-hidden">
              
              {/* Header */}
              <h2 className="text-[12px] sm:text-[13px] font-extrabold text-white mb-2.5 tracking-wider flex items-center gap-1.5 flex-shrink-0 uppercase border-b border-white/5 pb-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#22c55e]" />
                Sıradaki Parçalar
              </h2>
              
              <div className="flex-grow overflow-y-auto flex flex-col gap-2 scrollbar-hide min-h-0">
                {queue.length > 0 ? (
                  queue.map((song, idx) => (
                    <button 
                      key={song.id || idx}
                      onClick={() => playQueueIndex(idx)}
                      className="flex items-center gap-3 w-full p-2.5 rounded-xl bg-white/0 hover:bg-white/5 text-left transition-all active:scale-95 group border border-transparent hover:border-white/5"
                    >
                      {/* Queue Item Mini Cover */}
                      <div className="w-9 h-9 rounded-lg overflow-hidden flex-shrink-0 border border-white/5 shadow-md">
                        <img 
                          src={song.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=80&q=80'} 
                          alt={song.name} 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                      
                      {/* Queue Item Meta */}
                      <div className="flex-grow min-w-0">
                        <h3 className="text-[11.5px] sm:text-[12.5px] font-bold text-white truncate group-hover:text-[#22c55e] transition-colors leading-snug">
                          {song.name}
                        </h3>
                        <p className="text-[9.5px] sm:text-[10.5px] text-zinc-500 font-semibold truncate leading-none mt-1">
                          {song.artists?.[0]?.name || 'Bilinmeyen'}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="flex-grow flex flex-col items-center justify-center text-center text-zinc-600 px-2 py-4">
                    <Music className="w-6 h-6 mb-1 opacity-30 animate-pulse" />
                    <span className="text-[11px] font-bold">Sıra boş durumda.</span>
                  </div>
                )}
              </div>

            </aside>
          </>
        )}

      </main>

      {/* FLOATING SPOTIFY DEVICE SELECTOR OVERLAY */}
      {showDeviceOverlay && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-2xl z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm glass-panel-glow p-4 rounded-xl flex flex-col max-h-[80%]">
            
            {/* Header */}
            <div className="flex justify-between items-center border-b border-white/5 pb-2.5 mb-2.5 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Speaker className="w-4.5 h-4.5 text-[#22c55e] animate-pulse" />
                <h3 className="text-white font-extrabold text-xs uppercase tracking-wider">Cihaz Seçici</h3>
              </div>
              <button 
                onClick={() => setShowDeviceOverlay(false)}
                className="px-2.5 py-1 rounded-md text-[10px] bg-white/5 text-zinc-400 hover:text-white font-bold"
              >
                Kapat
              </button>
            </div>

            {/* Device list */}
            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 scrollbar-hide min-h-0">
              {isFetchingDevices ? (
                <div className="flex-grow flex flex-col justify-center items-center py-6">
                  <RefreshCw className="w-5 h-5 text-green-500 animate-spin" />
                  <span className="text-[9px] text-zinc-500 font-bold mt-1">Cihazlar taranıyor...</span>
                </div>
              ) : devicesList.length > 0 ? (
                devicesList.map((device) => (
                  <button
                    key={device.id}
                    onClick={() => switchDevice(device.id)}
                    className="flex items-center justify-between w-full p-2.5 rounded-lg hover:bg-white/5 text-left transition-all active:scale-98 group border border-transparent hover:border-white/5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full ${device.is_active ? 'bg-emerald-500 animate-pulse shadow-[0_0_6px_#10b981]' : 'bg-zinc-600'}`} />
                      <div className="truncate">
                        <span className={`text-xs font-bold ${device.is_active ? 'text-[#22c55e]' : 'text-zinc-300'}`}>
                          {device.name}
                        </span>
                        <span className="text-[8.5px] text-zinc-500 font-bold block uppercase mt-0.5">
                          {device.type}
                        </span>
                      </div>
                    </div>
                    {device.is_active && (
                      <span className="text-[8.5px] font-extrabold text-[#22c55e] uppercase bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/10">Aktif</span>
                    )}
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-zinc-500 text-center px-4">
                  <Wifi className="w-6 h-6 mb-1 text-zinc-600" />
                  <span className="text-[10px] font-bold leading-normal">Aktif Spotify cihazı bulunamadı. Lütfen bir cihazda Spotify açın ve listeyi yenileyin.</span>
                  <button onClick={fetchDevices} className="mt-3 px-3 py-1.5 bg-white/5 border border-white/5 rounded-lg text-[9px] font-extrabold text-white">Yenile</button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
