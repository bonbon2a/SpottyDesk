import React, { useState, useEffect, useRef } from 'react';
import { 
  Cpu, 
  HardDrive, 
  Clock, 
  LogOut, 
  Activity,
  Speaker,
  RefreshCw
} from 'lucide-react';

import HomeLauncher from './components/HomeLauncher';
import NavigationDock from './components/NavigationDock';
import SpotifyApp from './components/SpotifyApp';
import PerformanceMonitor from './components/PerformanceMonitor';
import StreamDeck from './components/StreamDeck';
import SystemControls from './components/SystemControls';
import locales from './locales';

// Get correct API endpoint location based on environment (dev port 5173 vs prod port 8899)
const getBackendUrl = (path) => {
  if (window.location.port === '5173') {
    return `http://${window.location.hostname}:8899${path}`;
  }
  return path;
};

// 1. Clock View Subcomponent
const ClockView = React.memo(function ClockView({ language }) {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const locale = language === 'en' ? 'en-US' : 'tr-TR';
      setTimeStr(now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }));
      setDateStr(now.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [language]);

  return (
    <div className="flex items-center gap-2 flex-shrink-0">
      <Clock className="w-4 h-4 text-[#22c55e] flex-shrink-0" />
      <span className="text-white font-extrabold text-[13px] sm:text-[14px] tracking-tight whitespace-nowrap">{timeStr}</span>
      <span className="text-zinc-500 font-extrabold text-[10px] sm:text-[11px] uppercase border-l border-white/10 pl-2 whitespace-nowrap">{dateStr}</span>
    </div>
  );
});

// 2. Telemetry View Subcomponent
const TelemetryView = React.memo(function TelemetryView({ pcStats, onLogout, t }) {
  return (
    <div className="flex items-center gap-3 flex-shrink-0">
      {/* CPU Stats */}
      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400 whitespace-nowrap">
        <Cpu className="w-3.5 h-3.5 text-[#22c55e] flex-shrink-0" />
        <span className="text-zinc-500">CPU:</span>
        <span className="text-white">{pcStats.cpu}%</span>
        <span className="text-[#22c55e] border-l border-white/10 pl-1.5 ml-1">{pcStats.cpuTemp}°C</span>
      </div>

      {/* GPU Stats */}
      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400 border-l border-white/10 pl-3 whitespace-nowrap">
        <Activity className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
        <span className="text-zinc-500">GPU:</span>
        <span className="text-white">{pcStats.gpu || 0}%</span>
        <span className="text-teal-400 border-l border-white/10 pl-1.5 ml-1">{pcStats.gpuTemp || 0}°C</span>
      </div>

      {/* RAM Stats */}
      <div className="flex items-center gap-1 text-[10.5px] sm:text-[11.5px] font-extrabold font-mono text-zinc-400 border-l border-white/10 pl-3 whitespace-nowrap">
        <HardDrive className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
        <span className="text-zinc-500">RAM:</span>
        <span className="text-white">{pcStats.ram}%</span>
      </div>

      {/* Logout option */}
      <button 
        onClick={onLogout}
        className="text-zinc-500 hover:text-red-400 p-0.5 ml-1.5 transition-colors flex-shrink-0 cursor-pointer"
        title={t.header.logout}
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
});

export default function App() {
  // Client preferences states
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('language');
    return (saved === 'tr' || saved === 'en') ? saved : 'tr';
  });
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'dark';
  });
  const [lowPerformanceMode, setLowPerformanceMode] = useState(() => localStorage.getItem('lowPerformanceMode') === 'true');
  const [uiScale, setUiScale] = useState(() => localStorage.getItem('uiScale') || '100');

  const changeLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  };
  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };
  const changeLowPerformanceMode = (val) => {
    setLowPerformanceMode(val);
    localStorage.setItem('lowPerformanceMode', val ? 'true' : 'false');
  };
  const changeUiScale = (val) => {
    setUiScale(val);
    localStorage.setItem('uiScale', val);
  };

  const t = locales[language] || locales.tr;

  // Background Crossfade layers (AMOLED vanishing into black or Light ending in slate)
  const getInitialBgGradient = () => {
    const endColor = theme === 'light' ? '#f1f5f9' : '#000000';
    const opacity = theme === 'light' ? '0.08' : '0.05';
    return `radial-gradient(circle at 20% 35%, rgba(34, 197, 94, ${opacity}) 0%, ${endColor} 70%)`;
  };

  // Navigation Routing State
  const [activeTab, setActiveTab] = useState('home');

  // Shared Notes Preview State
  const [notesData, setNotesData] = useState({ notes: '' });

  // Auth state from backend
  const [token, setToken] = useState(null);
  const [activeSession, setActiveSession] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Playback state (synced with Spotify)
  const [songTitle, setSongTitle] = useState(() => (localStorage.getItem('language') || 'tr') === 'en' ? 'Not Playing' : 'Oynatılmıyor');
  const [artistName, setArtistName] = useState(() => (localStorage.getItem('language') || 'tr') === 'en' ? 'Unknown Artist' : 'Bilinmeyen Sanatçı');
  const [albumCover, setAlbumCover] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [externalProgressMs, setExternalProgressMs] = useState(0);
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

  const [bgLayer1, setBgLayer1] = useState(getInitialBgGradient);
  const [bgLayer2, setBgLayer2] = useState('');
  const [activeLayer, setActiveLayer] = useState(1);
  const activeLayerRef = useRef(1);
  const bgLayer1Ref = useRef(getInitialBgGradient());
  const bgLayer2Ref = useRef('');

  // Mute volume backup
  const [isMuted, setIsMuted] = useState(false);
  const [preMuteVolume, setPreMuteVolume] = useState(0.7);

  const lastTrackUri = useRef('');

  // Touch Swipe navigation refs (must be declared before any early return to keep hook order stable)
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const [pcStats, setPcStats] = useState({
    cpu: 0,
    cpuTemp: 0,
    ram: 0,
    gpu: 0,
    gpuTemp: 0,
    uptime: 0,
    platform: 'win32',
    hostname: 'Bilgisayarım',
    cpuModel: '',
    gpuModel: '',
    totalRam: 32,
    diskFree: 0,
    diskTotal: 0,
    diskPercentage: 0
  });

  // Fetch telemetry specs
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
    const interval = setInterval(fetchPcStats, lowPerformanceMode ? 4000 : 1500);
    return () => clearInterval(interval);
  }, [lowPerformanceMode]);

  // Fetch initial notes preview
  useEffect(() => {
    const fetchNotesPreview = async () => {
      try {
        const res = await fetch(getBackendUrl('/api/notes'));
        if (res.ok) {
          const data = await res.json();
          setNotesData(data);
        }
      } catch {}
    };
    fetchNotesPreview();
  }, []);

  // Fetch active token on mount
  const checkBackendAuth = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
    }, 3000); // 3 second timeout - never stay black forever

    try {
      const response = await fetch(getBackendUrl('/api/token'), { signal: controller.signal });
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
      clearTimeout(timeout);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkBackendAuth();
  }, []);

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
    } catch {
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
    } catch {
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
    const endColor = theme === 'light' ? '#f1f5f9' : '#000000';
    const defaultOpacity = theme === 'light' ? '0.08' : '0.05';
    if (lowPerformanceMode || !imageUrl) {
      callback(`radial-gradient(circle at 20% 35%, rgba(34, 197, 94, ${defaultOpacity}) 0%, ${endColor} 70%)`);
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
        const opacity = theme === 'light' ? 0.15 : 0.08;
        const gradient = `radial-gradient(circle at 20% 35%, rgba(${r}, ${g}, ${b}, ${opacity}) 0%, ${endColor} 75%)`;
        callback(gradient);
      } catch (e) {
        console.error("Failed to extract colors:", e);
        callback(`radial-gradient(circle at 20% 35%, rgba(34, 197, 94, ${defaultOpacity}) 0%, ${endColor} 70%)`);
      }
    };
    img.onerror = () => {
      callback(`radial-gradient(circle at 20% 35%, rgba(34, 197, 94, ${defaultOpacity}) 0%, ${endColor} 70%)`);
    };
    img.src = imageUrl;
  };

  // Re-trigger color extraction on theme or performance mode toggle
  useEffect(() => {
    if (albumCover) {
      extractCoverColor(albumCover, (newGradient) => {
        if (activeLayerRef.current === 1) {
          setBgLayer1(newGradient);
          bgLayer1Ref.current = newGradient;
        } else {
          setBgLayer2(newGradient);
          bgLayer2Ref.current = newGradient;
        }
      });
    } else {
      const endColor = theme === 'light' ? '#f1f5f9' : '#000000';
      const opacity = theme === 'light' ? '0.08' : '0.05';
      const defaultGrad = `radial-gradient(circle at 20% 35%, rgba(34, 197, 94, ${opacity}) 0%, ${endColor} 70%)`;
      if (activeLayerRef.current === 1) {
        setBgLayer1(defaultGrad);
        bgLayer1Ref.current = defaultGrad;
      } else {
        setBgLayer2(defaultGrad);
        bgLayer2Ref.current = defaultGrad;
      }
    }
  }, [theme, lowPerformanceMode, albumCover]);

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
    setShuffle(data.shuffle_state);
    setRepeat(data.repeat_state);
    setTrackId(data.item.id);
    
    if (data.device) {
      setDeviceName(data.device.name);
      setVolume(data.device.volume_percent / 100);
    }

    setExternalProgressMs(data.progress_ms);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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
    } catch {}
    setToken(null);
  };

  const handleSeek = async (seekMs) => {
    await spotifyFetch(`/me/player/seek?position_ms=${seekMs}`, 'PUT');
    setTimeout(pollPlayerState, 300);
  };

  const handleVolumeChange = async (newVol) => {
    setVolume(newVol);
    const volumePercent = Math.round(newVol * 100);
    await spotifyFetch(`/me/player/volume?volume_percent=${volumePercent}`, 'PUT');
  };

  const toggleMute = async () => {
    if (isMuted) {
      setVolume(preMuteVolume);
      setIsMuted(false);
      await spotifyFetch(`/me/player/volume?volume_percent=${Math.round(preMuteVolume * 100)}`, 'PUT');
    } else {
      setPreMuteVolume(volume);
      setVolume(0);
      setIsMuted(true);
      await spotifyFetch(`/me/player/volume?volume_percent=0`, 'PUT');
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col justify-center items-center bg-black">
        <RefreshCw className="w-6 h-6 text-[#22c55e] animate-spin" />
        <span className="text-zinc-500 mt-4 font-semibold text-xs tracking-wider">{t.common.loading}</span>
      </div>
    );
  }

  // settingsProps
  const settingsProps = {
    language,
    setLanguage: changeLanguage,
    theme,
    setTheme: changeTheme,
    lowPerformanceMode,
    setLowPerformanceMode: changeLowPerformanceMode,
    uiScale,
    setUiScale: changeUiScale,
    t
  };

  // Grouped Spotify states/functions to pass as a single prop
  const spotifyProps = {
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
    toggleLike
  };

  // Touch Swipe navigation handling
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    // Safety checks: do not swipe tabs when using sliders or ranges.
    // Buttons and vertical scroll areas stay swipeable — the horizontal-dominance
    // and 60px distance checks below already filter out taps and vertical scrolls.
    const target = e.target;
    if (
      target.closest('.slider-container') ||
      target.closest('input[type="range"]') ||
      target.closest('a')
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    const diffY = touchStartY.current - e.changedTouches[0].clientY;
    const minSwipeDistance = 60; // in px

    // Verify it is a horizontal swipe and not a vertical scroll
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > minSwipeDistance) {
      const tabOrder = ['home', 'spotify', 'perf', 'streamdeck', 'system'];
      const currentIndex = tabOrder.indexOf(activeTab);

      if (diffX > 0) {
        // Swiped Left -> Go to Next Tab
        if (currentIndex < tabOrder.length - 1) {
          setActiveTab(tabOrder[currentIndex + 1]);
        }
      } else {
        // Swiped Right -> Go to Previous Tab
        if (currentIndex > 0) {
          setActiveTab(tabOrder[currentIndex - 1]);
        }
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const scalePercent = parseFloat(uiScale) / 100;

  return (
    <div 
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative w-screen h-screen overflow-hidden ${theme === 'light' ? 'theme-light' : 'theme-dark'} ${lowPerformanceMode ? 'low-perf' : ''} text-[#f4f4f5] flex flex-col select-none p-3 gap-2.5 font-sans`}
      style={{
        zoom: scalePercent,
        WebkitZoom: scalePercent
      }}
    >
      
      {/* BACKGROUND CROSSFADE LAYERS (Vanish into black) */}
      <div 
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-in-out z-0 pointer-events-none bg-fade-layer"
        style={{ 
          background: bgLayer1,
          opacity: activeLayer === 1 ? 1 : 0 
        }} 
      />
      <div 
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-in-out z-0 pointer-events-none bg-fade-layer"
        style={{ 
          background: bgLayer2,
          opacity: activeLayer === 2 ? 1 : 0 
        }} 
      />

      {/* TOP HEADER STATUS BAR */}
      <header className="glass-panel relative z-10 w-full h-10 flex items-center justify-between px-3 rounded-2xl flex-shrink-0">
        
        {/* Left: Clock */}
        <ClockView language={language} />

        {/* Center: Spotify active device shortcut */}
        <button 
          onClick={() => {
            if (activeTab !== 'spotify') {
              setActiveTab('spotify');
            } else {
              fetchDevices();
              setShowDeviceOverlay(true);
            }
          }}
          className="hidden sm:flex items-center gap-1.5 text-[10px] sm:text-[11px] text-zinc-400 hover:text-[#22c55e] font-semibold max-w-[260px] truncate transition-colors active:scale-95 cursor-pointer bg-transparent border-none outline-none"
          title={language === 'en' ? "Open Spotify View / Change Device" : "Spotify Görünümünü Aç / Cihaz Değiştir"}
        >
          {deviceName ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping flex-shrink-0" />
              <span className="truncate">{language === 'en' ? `Playing on ${deviceName}` : `${deviceName} üzerinden çalınıyor`}</span>
            </>
          ) : (
            <span>{t.header.no_active_device}</span>
          )}
        </button>

        {/* Right: Hardware preview summary */}
        <TelemetryView pcStats={pcStats} onLogout={handleLogout} t={t} />

      </header>

      {/* DYNAMIC SCREEN ROUTING */}
      <div className="flex-1 relative flex flex-col overflow-hidden min-h-0">
        {activeTab === 'home' && (
          <HomeLauncher 
            setActiveTab={setActiveTab} 
            spotifyData={spotifyProps} 
            systemData={pcStats} 
            notesData={notesData} 
            settings={settingsProps}
          />
        )}
        
        {activeTab === 'spotify' && (
          <SpotifyApp {...spotifyProps} settings={settingsProps} />
        )}

        {activeTab === 'perf' && (
          <PerformanceMonitor systemData={pcStats} settings={settingsProps} />
        )}

        {activeTab === 'streamdeck' && (
          <StreamDeck getBackendUrl={getBackendUrl} settings={settingsProps} />
        )}

        {activeTab === 'system' && (
          <SystemControls getBackendUrl={getBackendUrl} settings={settingsProps} />
        )}
      </div>

      {/* DOCK NAVIGATION BAR */}
      <NavigationDock activeTab={activeTab} setActiveTab={setActiveTab} settings={settingsProps} />

    </div>
  );
}
