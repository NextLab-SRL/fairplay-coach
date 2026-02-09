
import React, { useState } from 'react';
import { MatchPreset, MatchSettings } from '../types';
import ConfirmDialog from './ConfirmDialog';
import { useTranslation } from 'react-i18next';

interface PresetManagerProps {
  currentSettings: MatchSettings;
  presets: MatchPreset[];
  onUpdateSettings: (settings: MatchSettings) => void;
  onUpdatePresets: (presets: MatchPreset[]) => void;
  onClose: () => void;
}

const PresetManager: React.FC<PresetManagerProps> = ({ 
  currentSettings, 
  presets, 
  onUpdateSettings, 
  onUpdatePresets, 
  onClose 
}) => {
  const { t } = useTranslation();
  const [newPresetName, setNewPresetName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const rotationMin = Math.floor(currentSettings.subInterval / 60);
  const rotationSec = currentSettings.subInterval % 60;

  const handleUpdateSetting = (key: keyof MatchSettings, value: number | boolean) => {
    onUpdateSettings({ ...currentSettings, [key]: value });
  };

  const handleSavePreset = () => {
    if (!newPresetName.trim()) return;
    const newPreset: MatchPreset = {
      id: `custom-${Date.now()}`,
      name: newPresetName.trim(),
      settings: { ...currentSettings }
    };
    onUpdatePresets([...presets, newPreset]);
    setNewPresetName('');
  };

  const handleRemovePreset = (id: string) => {
    onUpdatePresets(presets.filter(p => p.id !== id));
    setConfirmDeleteId(null);
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
      <header 
        className="bg-slate-900 text-white p-5 flex items-center justify-between shadow-lg"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}
      >
        <h2 className="font-black uppercase tracking-widest text-sm text-orange-400">{t('presetManager.title', 'Réglages des Matchs')}</h2>
        <button onClick={onClose} className="w-12 h-12 flex items-center justify-center bg-white/10 rounded-full"><i className="fas fa-times text-lg"></i></button>
      </header>

      <div className="flex-grow overflow-y-auto p-5 pb-32 space-y-10">
        <section className="space-y-8">
          <div>
            <label className="text-xs font-black text-slate-800 block mb-3 uppercase tracking-tighter text-center">{t('setup.numberOfPeriods')}</label>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map(n => (
                <button key={n} onClick={() => handleUpdateSetting('numberOfPeriods', n)} className={`py-4 rounded-2xl font-black ${currentSettings.numberOfPeriods === n ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400'}`}>{n}</button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('presetManager.countdownAlerts')}</label>
             <button 
               onClick={() => handleUpdateSetting('countdownAlerts', currentSettings.countdownAlerts ? 0 : 1)} // casting boolean to number hack for now, or update handleUpdateSetting signature
               className={`w-14 h-8 rounded-full transition-colors relative ${currentSettings.countdownAlerts ? 'bg-blue-600' : 'bg-slate-200'}`}
             >
               <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md transition-transform ${currentSettings.countdownAlerts ? 'translate-x-6' : 'translate-x-0'}`}></div>
             </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 text-center">
              <label className="text-[10px] font-black text-slate-400 block mb-2 uppercase tracking-widest">{t('setup.periodDuration')}</label>
              <input type="number" value={currentSettings.periodDuration / 60} onChange={(e) => handleUpdateSetting('periodDuration', (parseInt(e.target.value) || 0) * 60)} className="w-full bg-transparent font-black text-4xl text-blue-600 outline-none text-center" />
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 text-center">
              <label className="text-[10px] font-black text-slate-400 block mb-2 uppercase tracking-widest">{t('presetManager.rotation', 'Rotation (min:sec)')}</label>
              <div className="flex items-center justify-center gap-1 w-full overflow-hidden">
                <input type="number" value={rotationMin} onChange={(e) => handleUpdateSetting('subInterval', ((parseInt(e.target.value) || 0) * 60) + rotationSec)} className="w-[60px] bg-transparent font-black text-4xl text-orange-600 outline-none text-center shrink-0" />
                <span className="font-bold text-slate-300 text-3xl shrink-0">:</span>
                <input type="number" value={rotationSec} max={59} onChange={(e) => handleUpdateSetting('subInterval', (rotationMin * 60) + Math.min(59, parseInt(e.target.value) || 0))} className="w-[60px] bg-transparent font-black text-4xl text-orange-600 outline-none text-center shrink-0" />
              </div>
            </div>
          </div>

          <div className="bg-orange-50 p-5 rounded-3xl border-2 border-orange-100 flex items-center gap-3">
            <div className="flex-grow">
              <label className="text-xs font-black text-orange-900 block mb-2 uppercase tracking-tighter">{t('presetManager.savePreset', 'Enregistrer en Preset')}</label>
              <input type="text" value={newPresetName} onChange={(e) => setNewPresetName(e.target.value)} placeholder={t('presetManager.namePlaceholder', 'Nom...')} className="w-full p-3 bg-white border-2 border-orange-100 rounded-xl font-bold outline-none text-sm text-slate-800" />
            </div>
            <button onClick={handleSavePreset} disabled={!newPresetName.trim()} className="mt-6 w-14 h-14 shrink-0 bg-orange-600 text-white rounded-xl font-black shadow-lg flex items-center justify-center"><i className="fas fa-save text-xl"></i></button>
          </div>
        </section>

        <section>
          <h3 className="text-[10px] font-black uppercase text-slate-500 mb-4 px-2 tracking-widest">{t('presetManager.favorites', 'Mes Favoris')}</h3>
          <div className="space-y-3">
            {presets.map(p => (
              <div key={p.id} className="flex items-center justify-between p-5 bg-white rounded-3xl border-2 border-slate-100 shadow-sm relative group">
                <div className="flex-grow cursor-pointer" onClick={() => onUpdateSettings(p.settings)}>
                  <span className={`font-black block text-sm ${currentSettings.periodDuration === p.settings.periodDuration && currentSettings.subInterval === p.settings.subInterval ? 'text-blue-600' : 'text-slate-800'}`}>{p.name}</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{p.settings.numberOfPeriods}P × {p.settings.periodDuration / 60}' | Rot: {Math.floor(p.settings.subInterval / 60)}:{(p.settings.subInterval % 60).toString().padStart(2, '0')}</span>
                </div>
                <button 
                  type="button" 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmDeleteId(p.id); }} 
                  className="w-12 h-12 flex items-center justify-center text-slate-300 hover:text-red-500 bg-slate-50 rounded-full border border-slate-100 shadow-sm z-30 relative active:bg-red-50"
                >
                  <i className="fas fa-trash-can text-lg"></i>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <footer className="p-5 bg-white/90 border-t z-[2010] shadow-2xl"><button onClick={onClose} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl">{t('presetManager.validate', 'Valider les réglages')}</button></footer>
      
      <ConfirmDialog 
        isOpen={confirmDeleteId !== null}
        title={t('presetManager.deletePresetTitle', 'Supprimer le favori ?')}
        message={t('presetManager.deletePresetMessage', { name: presets.find(p => p.id === confirmDeleteId)?.name })}
        onConfirm={() => confirmDeleteId && handleRemovePreset(confirmDeleteId)}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
export default PresetManager;
