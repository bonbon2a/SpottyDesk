import React, { useState, useEffect } from 'react';
import { 
  Play, Pause, SkipForward, SkipBack, Volume2, Volume1, VolumeX,
  Calculator, Globe, Terminal, FileText, Code, Settings,
  Gamepad, Folder, Power, Monitor, Lock, Mail, Search,
  MessageSquare, Tv, Camera, Heart, Plus, HelpCircle
} from 'lucide-react';

const IconMap = {
  Play, Pause, SkipForward, SkipBack, Volume2, Volume1, VolumeX,
  Calculator, Globe, Terminal, FileText, Code, Settings,
  Gamepad, Folder, Power, Monitor, Lock, Mail, Search,
  MessageSquare, Tv, Camera, Heart, Plus, HelpCircle
};

export default function StreamDeck({ getBackendUrl, settings }) {
  const { t, language } = settings;

  const [shortcuts, setShortcuts] = useState([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({
    label: '',
    icon: 'Play',
    type: 'media',
    value: '',
    color: 'from-emerald-500 to-teal-600'
  });

  const availableIcons = [
    'Play', 'Pause', 'SkipForward', 'SkipBack', 'Volume2', 'Volume1', 'VolumeX',
    'Calculator', 'Globe', 'Terminal', 'FileText', 'Code', 'Settings',
    'Gamepad', 'Folder', 'Power', 'Monitor', 'Lock', 'Mail', 'Search',
    'MessageSquare', 'Tv', 'Camera', 'Heart'
  ];

  const availableColors = [
    { label: language === 'en' ? 'Green (Emerald)' : 'Yeşil (Emerald)', class: 'from-emerald-500 to-teal-600' },
    { label: language === 'en' ? 'Blue (Ocean)' : 'Mavi (Ocean)', class: 'from-cyan-500 to-blue-600' },
    { label: language === 'en' ? 'Red (Ruby)' : 'Kırmızı (Ruby)', class: 'from-red-500 to-rose-600' },
    { label: language === 'en' ? 'Orange (Amber)' : 'Turuncu (Amber)', class: 'from-amber-500 to-orange-600' },
    { label: language === 'en' ? 'Purple (Amethyst)' : 'Mor (Amethyst)', class: 'from-purple-500 to-indigo-600' },
    { label: language === 'en' ? 'Pink (Rose)' : 'Pembe (Rose)', class: 'from-pink-500 to-rose-600' },
    { label: language === 'en' ? 'Gray (Slate)' : 'Gri (Slate)', class: 'from-zinc-600 to-zinc-800' }
  ];

  const fetchShortcuts = async () => {
    try {
      const res = await fetch(getBackendUrl('/api/shortcuts'));
      if (res.ok) {
        const data = await res.json();
        // Pads array to have exactly 20 items for a neat 5x4 grid
        const items = [...data];
        while (items.length < 20) {
          items.push({
            id: 'empty_' + Math.random(),
            label: t.streamdeck.empty_slot,
            icon: 'Plus',
            type: 'empty',
            value: '',
            color: 'from-zinc-850 to-zinc-950 border-dashed border-white/10'
          });
        }
        setShortcuts(items);
      }
    } catch (e) {
      console.error('Error fetching shortcuts:', e);
    }
  };

  useEffect(() => {
    fetchShortcuts();
  }, [language]);

  const triggerShortcut = async (shortcut) => {
    if (isEditMode || shortcut.type === 'empty') return;
    try {
      await fetch(getBackendUrl('/api/shortcuts/trigger'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: shortcut.type, value: shortcut.value })
      });
    } catch (e) {
      console.error('Error triggering shortcut:', e);
    }
  };

  const handleEditClick = (shortcut, index) => {
    setEditingIndex(index);
    setEditForm({
      label: shortcut.type === 'empty' ? '' : shortcut.label,
      icon: shortcut.type === 'empty' ? 'Play' : shortcut.icon,
      type: shortcut.type === 'empty' ? 'media' : shortcut.type,
      value: shortcut.type === 'empty' ? '' : shortcut.value,
      color: shortcut.type === 'empty' ? 'from-emerald-500 to-teal-600' : shortcut.color
    });
  };

  const handleSave = async () => {
    const updated = [...shortcuts];
    // Create new object
    updated[editingIndex] = {
      id: shortcuts[editingIndex].id.startsWith('empty_') ? 'sc_' + Date.now() : shortcuts[editingIndex].id,
      label: editForm.label || (language === 'en' ? 'Shortcut' : 'Kısayol'),
      icon: editForm.icon,
      type: editForm.type,
      value: editForm.value,
      color: editForm.color
    };

    // Filter empty slots before saving to server
    const toSave = updated.filter(item => !item.id.startsWith('empty_'));

    try {
      const res = await fetch(getBackendUrl('/api/shortcuts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toSave)
      });
      if (res.ok) {
        setEditingIndex(null);
        fetchShortcuts();
      }
    } catch (e) {
      console.error('Error saving shortcuts:', e);
    }
  };

  const handleDelete = async () => {
    const updated = [...shortcuts];
    updated[editingIndex] = {
      id: 'empty_' + Math.random(),
      label: t.streamdeck.empty_slot,
      icon: 'Plus',
      type: 'empty',
      value: '',
      color: 'from-zinc-850 to-zinc-950 border-dashed border-white/10'
    };

    const toSave = updated.filter(item => !item.id.startsWith('empty_'));

    try {
      const res = await fetch(getBackendUrl('/api/shortcuts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toSave)
      });
      if (res.ok) {
        setEditingIndex(null);
        fetchShortcuts();
      }
    } catch (e) {
      console.error('Error deleting shortcut:', e);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-start p-4 md:p-6 overflow-y-auto scrollbar-hide pb-6 z-10 w-full max-w-5xl mx-auto">
      {/* Header controls */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl md:text-2.5xl font-black text-white flex items-center gap-2">
            {t.streamdeck.title} <span className="text-purple-400 font-extrabold">.</span>
          </h2>
          <p className="text-xs text-zinc-500 font-semibold mt-0.5">{t.streamdeck.subtitle}</p>
        </div>
        <button
          onClick={() => {
            setIsEditMode(!isEditMode);
            setEditingIndex(null);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold tracking-wider transition-all duration-300 active:scale-95 cursor-pointer uppercase ${
            isEditMode
              ? 'bg-purple-600 hover:bg-purple-500 text-white'
              : 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/5'
          }`}
        >
          {isEditMode ? t.streamdeck.done_shortcuts : t.streamdeck.edit_shortcuts}
        </button>
      </header>

      {/* Grid Keyboard Layout - Always 5 Columns */}
      <div className="grid grid-cols-5 gap-2.5">
        {shortcuts.map((shortcut, index) => {
          // Resolve Lucide Icon component dynamically
          const Icon = IconMap[shortcut.icon] || HelpCircle;
          const isEmpty = shortcut.type === 'empty';

          return (
            <button
              key={shortcut.id || index}
              onClick={() => {
                if (isEditMode) {
                  handleEditClick(shortcut, index);
                } else {
                  triggerShortcut(shortcut);
                }
              }}
              className={`relative h-[75px] rounded-xl p-2 flex flex-col justify-center items-center text-center transition-all duration-300 border border-transparent select-none cursor-pointer ${
                isEmpty
                  ? 'bg-zinc-950/40 border-dashed border-white/5 hover:border-zinc-700 text-zinc-600 hover:text-zinc-400'
                  : `acrylic-tile bg-gradient-to-br ${shortcut.color} text-white active:scale-95 active:brightness-90`
              } ${isEditMode ? 'hover:scale-[1.03] ring-2 ring-purple-500/30' : 'hover:scale-[1.02]'}`}
            >
              {/* Dynamic Icon */}
              <div className={`p-1.5 rounded-lg ${isEmpty ? 'bg-zinc-900/60' : 'bg-black/15'} mb-1`}>
                <Icon className={`w-4.5 h-4.5 ${isEmpty ? 'opacity-40 animate-pulse' : ''}`} />
              </div>

              {/* Label */}
              <span className="text-[9px] font-black tracking-wide truncate max-w-full leading-none">
                {shortcut.label}
              </span>

              {/* Edit Mode Badge */}
              {isEditMode && (
                <div className="absolute top-1 right-1 bg-black/60 text-[7px] font-extrabold uppercase px-1 py-0.5 rounded text-purple-300 border border-purple-500/20 backdrop-blur-md">
                  {t.streamdeck.edit_badge}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* EDIT MODAL OVERLAY */}
      {editingIndex !== null && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="relative w-full max-w-md glass-panel-glow p-5 rounded-2xl flex flex-col max-h-[90%] overflow-y-auto scrollbar-hide">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-white/5 pb-3 mb-4">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">{t.streamdeck.modal_title}</h3>
              <button 
                onClick={() => setEditingIndex(null)}
                className="text-zinc-500 hover:text-white font-bold text-xs"
              >
                {t.streamdeck.modal_cancel}
              </button>
            </div>

            {/* Form */}
            <div className="flex flex-col gap-4">
              {/* Label */}
              <div>
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-wider block mb-1">{t.streamdeck.modal_label}</label>
                <input 
                  type="text" 
                  value={editForm.label}
                  onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                  placeholder={t.streamdeck.modal_placeholder}
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-purple-500/50"
                />
              </div>

              {/* Type Selection */}
              <div>
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-wider block mb-1">{t.streamdeck.modal_type}</label>
                <select 
                  value={editForm.type}
                  onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-purple-500/50"
                >
                  <option value="media">{t.streamdeck.modal_type_media}</option>
                  <option value="command">{t.streamdeck.modal_type_command}</option>
                  <option value="keypress">{t.streamdeck.modal_type_keypress}</option>
                  <option value="url">{t.streamdeck.modal_type_url}</option>
                </select>
              </div>

              {/* Action Value */}
              <div>
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-wider block mb-1">
                  {t.streamdeck.modal_val}
                </label>
                <input 
                  type="text" 
                  value={editForm.value}
                  onChange={(e) => setEditForm({ ...editForm, value: e.target.value })}
                  placeholder={
                    editForm.type === 'media' 
                      ? (language === 'en' ? 'VK Code (e.g. 179 for Play/Pause)' : 'VK Kodu (Örn: Play/Pause için 179)') 
                      : editForm.type === 'command' 
                        ? (language === 'en' ? 'e.g. calc.exe or start chrome' : 'Örn: calc.exe veya start chrome') 
                        : editForm.type === 'keypress'
                          ? (language === 'en' ? 'e.g. ^c (Ctrl+C) or %{F4} (Alt+F4)' : 'Örn: ^c (Ctrl+C) veya %{F4} (Alt+F4)')
                          : (language === 'en' ? 'e.g. https://google.com' : 'Örn: https://google.com')
                  }
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-purple-500/50"
                />
                <span className="text-[8px] text-zinc-600 block mt-1.5">
                  {editForm.type === 'media' && (language === 'en' ? 'Media keys VK codes: 179 (Play/Pause), 176 (Next), 177 (Prev), 175 (Vol Up), 174 (Vol Down), 173 (Mute).' : 'Medya Tuşları VK kodları: 179 (Play/Pause), 176 (Next), 177 (Prev), 175 (Vol Up), 174 (Vol Down), 173 (Mute).')}
                  {editForm.type === 'keypress' && (language === 'en' ? 'PowerShell SendKeys syntax: ^ = Ctrl, % = Alt, + = Shift. Special keys are enclosed in braces: {ENTER}, {ESC}, {F1}-{F12}.' : 'PowerShell SendKeys syntax: ^ = Ctrl, % = Alt, + = Shift. Özel tuşlar süslü parantez içine alınır: {ENTER}, {ESC}, {F1}-{F12}.')}
                </span>
              </div>

              {/* Color Gradient Selection */}
              <div>
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-wider block mb-1">{t.streamdeck.modal_color}</label>
                <div className="grid grid-cols-2 gap-2">
                  {availableColors.map((color) => (
                    <button
                      key={color.class}
                      onClick={() => setEditForm({ ...editForm, color: color.class })}
                      className={`px-3 py-2 text-[10px] font-black rounded-lg text-white text-left transition-all border ${
                        editForm.color === color.class ? 'border-purple-500 ring-1 ring-purple-500/30' : 'border-white/5'
                      } bg-gradient-to-r ${color.class}`}
                    >
                      {color.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Icon selection */}
              <div>
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-wider block mb-1">{t.streamdeck.modal_icon}</label>
                <div className="grid grid-cols-6 gap-2 bg-zinc-950/80 p-2.5 rounded-xl border border-white/10 max-h-[140px] overflow-y-auto scrollbar-hide">
                  {availableIcons.map((ico) => {
                    const CurrentIcon = IconMap[ico] || HelpCircle;
                    return (
                      <button
                        key={ico}
                        onClick={() => setEditForm({ ...editForm, icon: ico })}
                        className={`p-2 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                          editForm.icon === ico 
                            ? 'bg-purple-600 text-white' 
                            : 'bg-white/5 text-zinc-500 hover:text-white'
                        }`}
                        title={ico}
                      >
                        <CurrentIcon className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-between items-center mt-6 pt-3 border-t border-white/5">
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-950/50 hover:bg-red-900/30 text-red-400 text-xs font-black rounded-xl cursor-pointer active:scale-95 transition-all border border-red-500/10"
              >
                {t.streamdeck.modal_delete}
              </button>
              
              <button
                onClick={handleSave}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-black rounded-xl cursor-pointer active:scale-95 transition-all"
              >
                {t.streamdeck.modal_save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
