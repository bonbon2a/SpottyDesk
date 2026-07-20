import React, { useState, useEffect, useRef } from 'react';
import { FileText, Save, CheckCircle, RefreshCw, Edit3, XCircle, Mic, MicOff } from 'lucide-react';

export default function QuickNotes({ getBackendUrl, setGlobalNotesData }) {
  const [notes, setNotes] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(''); // 'saved', 'saving', ''
  const [isListening, setIsListening] = useState(false);
  const saveTimeoutRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const recognitionRef = useRef(null);

  const fetchNotes = async () => {
    try {
      const res = await fetch(getBackendUrl('/api/notes'));
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || '');
        if (setGlobalNotesData) {
          setGlobalNotesData(data);
        }
      }
    } catch (e) {
      console.error('Error fetching notes:', e);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  // Poll for live note updates when NOT in edit mode and NOT listening to voice
  useEffect(() => {
    if (!isEditing && !isListening) {
      pollIntervalRef.current = setInterval(fetchNotes, 2000);
    } else {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    }
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [isEditing, isListening]);

  const saveNotes = async (content) => {
    setSaveStatus('saving');
    setIsSaving(true);
    try {
      const res = await fetch(getBackendUrl('/api/notes'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: content })
      });
      if (res.ok) {
        setSaveStatus('saved');
        if (setGlobalNotesData) {
          setGlobalNotesData({ notes: content });
        }
        setTimeout(() => setSaveStatus(''), 2000);
      }
    } catch (e) {
      console.error('Error saving notes:', e);
      setSaveStatus('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    setNotes(val);
    
    // Auto-save debounce (1s)
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    setSaveStatus('saving');
    saveTimeoutRef.current = setTimeout(() => {
      saveNotes(val);
    }, 1000);
  };

  const handleSaveClick = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveNotes(notes);
    setIsEditing(false);
  };

  // HTML5 Web Speech API Voice Typing Functionality
  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Tarayıcınız sesle yazma özelliğini desteklemiyor. Lütfen Chrome, Safari, Edge veya Android WebView kullanın.');
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = 'tr-TR';
    rec.continuous = false;
    rec.interimResults = false;

    rec.onstart = () => {
      setIsListening(true);
    };

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        setNotes(prev => {
          const updated = prev.trim() ? prev + ' ' + transcript : transcript;
          saveNotes(updated); // Direct auto-save
          return updated;
        });
      }
    };

    rec.onerror = (e) => {
      console.error('Speech recognition error:', e.error);
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  return (
    <div className="flex-1 flex flex-col justify-start p-3 md:p-6 overflow-hidden pb-6 z-10 w-full max-w-5xl mx-auto h-full">
      {/* Header controls */}
      <header className="mb-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg md:text-2.2xl font-black text-white flex items-center gap-2">
            Hızlı Not Defteri <span className="text-amber-400 font-extrabold">.</span>
          </h2>
          <p className="text-[11px] text-zinc-500 font-semibold mt-0.5">Sesle yazma ve canlı senkronize PC notları.</p>
        </div>

        {/* Save Status & Action */}
        <div className="flex items-center gap-2">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-[9px] text-zinc-400 font-bold uppercase tracking-wider mr-2">
              <RefreshCw className="w-3 h-3 animate-spin text-amber-400" /> Kaydediliyor...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-[9px] text-green-400 font-bold uppercase tracking-wider mr-2 animate-pulse">
              <CheckCircle className="w-3 h-3" /> Kaydedildi
            </span>
          )}

          {/* Voice Typing Microphone Button */}
          <button
            onClick={toggleListening}
            className={`p-2 rounded-xl text-[10px] font-extrabold tracking-wider transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center gap-1 border uppercase ${
              isListening
                ? 'bg-red-500/15 text-red-500 border-red-500/30 animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                : 'bg-zinc-800 text-zinc-300 hover:text-white border-white/5'
            }`}
            title={isListening ? "Dinlemeyi Durdur" : "Sesle Not Yaz (Türkçe)"}
          >
            {isListening ? (
              <>
                <Mic className="w-4 h-4 text-red-500" /> Dinliyor...
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-zinc-400" /> Sesle Yaz
              </>
            )}
          </button>

          {isEditing ? (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  fetchNotes();
                  setIsEditing(false);
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-[10px] font-extrabold tracking-wider transition-all duration-300 active:scale-95 cursor-pointer uppercase"
              >
                <XCircle className="w-3.5 h-3.5" /> İptal
              </button>
              <button
                onClick={handleSaveClick}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 text-black disabled:text-zinc-600 rounded-xl text-[10px] font-extrabold tracking-wider transition-all duration-300 active:scale-95 cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.2)] uppercase"
              >
                <Save className="w-3.5 h-3.5" /> Tamam
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-xl text-[10px] font-extrabold tracking-wider transition-all duration-300 active:scale-95 cursor-pointer uppercase"
            >
              <Edit3 className="w-3.5 h-3.5" /> Düzenle
            </button>
          )}
        </div>
      </header>

      {/* Editor Panel / Read Container */}
      <div className="flex-1 flex flex-col min-h-0 relative">
        {isEditing ? (
          <textarea
            value={notes}
            onChange={handleNotesChange}
            placeholder="Buraya notlarınızı yazın... Sesle Yaz butonunu kullanarak Türkçe konuşarak da not ekleyebilirsiniz."
            className="flex-grow w-full p-5 bg-zinc-950/60 border border-white/5 rounded-2.5xl text-xs sm:text-sm leading-relaxed text-zinc-200 outline-none focus:border-amber-500/20 shadow-2xl resize-none font-sans font-medium h-full"
            autoFocus
          />
        ) : (
          <div 
            onClick={() => setIsEditing(true)}
            className="flex-grow w-full p-6 bg-zinc-950/40 border border-white/5 rounded-2.5xl text-xs sm:text-sm leading-relaxed text-zinc-300 shadow-2xl overflow-y-auto scrollbar-hide font-sans font-medium whitespace-pre-wrap text-left cursor-pointer hover:bg-zinc-950/60 transition-colors h-full"
          >
            {notes.trim() ? (
              notes
            ) : (
              <span className="text-zinc-600 italic block py-4 select-none">
                Not defteri boş. Düzenlemek ve PC klavyenizden yazmak için buraya dokunun veya yukarıdaki Sesle Yaz butonunu kullanın.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
