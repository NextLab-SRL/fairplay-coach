
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App as CapacitorApp } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Player, MatchState, MatchSettings, Team, MatchPreset, MatchRecord, MatchEvent } from './types';
import { INITIAL_TEAM, DEFAULT_PRESETS } from './constants';
import { loadAppData, saveAppData } from './storage';
import { generateDemoHistory } from './demoData';
import PlayerCard from './components/PlayerCard';
import SubstitutionModal from './components/SubstitutionModal';
import TeamManager from './components/TeamManager';
import PresetManager from './components/PresetManager';
import HistoryScreen from './components/HistoryScreen';
import ConfirmDialog from './components/ConfirmDialog';

import versionInfo from './version.json';
import { useTranslation } from 'react-i18next';

const App: React.FC = () => {
  const { t } = useTranslation();
  const [teams, setTeams] = useState<Team[]>([]);
  const [presets, setPresets] = useState<MatchPreset[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [settings, setSettings] = useState<MatchSettings>(DEFAULT_PRESETS[0].settings);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(DEFAULT_PRESETS[0].id);
  const [matchSeconds, setMatchSeconds] = useState(0); 
  const [periodSeconds, setPeriodSeconds] = useState(0);
  const [currentPeriod, setCurrentPeriod] = useState(1);
  const periodSecondsRef = useRef(0);
  useEffect(() => { periodSecondsRef.current = periodSeconds; }, [periodSeconds]);
  
  const [matchState, setMatchState] = useState<MatchState>(MatchState.SETUP);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [isAlerting, setIsAlerting] = useState(false);
  const [isAlarmMuted, setIsAlarmMuted] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [isPresetManagerOpen, setIsPresetManagerOpen] = useState(false);
  const [score, setScore] = useState({ us: 0, them: 0 });
  
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [currentMatchEvents, setCurrentMatchEvents] = useState<MatchEvent[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  
  const [confirmDialog, setConfirmDialog] = useState<{title: string, message: string, onConfirm: () => void} | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        await KeepAwake.keepAwake();
      } catch (e) {
        console.warn('KeepAwake not supported');
      }

      try {
        await LocalNotifications.requestPermissions();
      } catch (e) {
        console.warn('LocalNotifications not supported');
      }

      const data = await loadAppData();
      if (data) {
        if (data.teams && data.teams.length > 0) setTeams(data.teams);
        if (data.history) setHistory(data.history);
        
        const loadedPresets = (data.presets && data.presets.length > 0) ? data.presets : DEFAULT_PRESETS;
        setPresets(loadedPresets);
        
        if (data.settings) {
          setSettings(data.settings);
          const matchingPreset = loadedPresets.find(p => 
            p.settings.periodDuration === data.settings?.periodDuration && 
            p.settings.subInterval === data.settings?.subInterval &&
            p.settings.numberOfPeriods === data.settings?.numberOfPeriods
          );
          if (matchingPreset) setSelectedPresetId(matchingPreset.id);
        } else {
          setSettings(loadedPresets[0].settings);
          setSelectedPresetId(loadedPresets[0].id);
        }
      } else {
        setTeams([INITIAL_TEAM]);
        setPresets(DEFAULT_PRESETS);
        setSettings(DEFAULT_PRESETS[0].settings);
        setSelectedPresetId(DEFAULT_PRESETS[0].id);
        await saveAppData({ teams: [INITIAL_TEAM], presets: DEFAULT_PRESETS, settings: DEFAULT_PRESETS[0].settings });
      }
      
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        audioContextRef.current = ctx;
      } catch (err) {
        console.error('Failed to init audio context', err);
      }
    };
    initApp();
  }, []);

  useEffect(() => {
    if (teams.length > 0) {
      saveAppData({ teams, presets, settings, history });
    }
  }, [teams, presets, settings, history]);

  const playAlertSound = useCallback((type: 'soft' | 'hard' | 'finish' = 'soft') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      if (type === 'finish') {
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.5);
      } else {
        oscillator.frequency.setValueAtTime(type === 'hard' ? 880 : 440, audioCtx.currentTime);
      }
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.8);
    } catch (e) {}
  }, []);

  // Schedule all future notifications for the current period at once
  const scheduleGameNotifications = useCallback(async (currentPeriodSeconds: number) => {
    try {
      // 1. Cancel existing to avoid duplicates
      await LocalNotifications.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] });

      const now = new Date();
      const notifications = [];

      // 2. Calculate remaining time in period
      const remainingPeriodSeconds = settings.periodDuration - currentPeriodSeconds;
      
      // 3. Rotation Notification (Next rotation only)
      // If we are somewhat into the period, we need to find the NEXT rotation time
      // But for simplicity/robustness, let's just schedule the very next one if it's in the future.
      const rotationCycle = currentPeriodSeconds % settings.subInterval;
      const secondsToRotation = settings.subInterval - rotationCycle;

      // Schedule main rotation notification (15s before)
      if (secondsToRotation > 15) {
        notifications.push({
          id: 1,
          title: t('notifications.rotationTitle'),
          body: t('notifications.rotationBody', "Rotation dans 15 secondes !"),
          schedule: { at: new Date(now.getTime() + (secondsToRotation - 15) * 1000) },
          sound: 'rotation_alarm.wav'
        });

        if (settings.countdownAlerts) {
           // Alert at -10s
           notifications.push({
            id: 3,
            title: t('game.rotationImminent'),
            body: t('game.secondsremaining', { seconds: 10 }),
            schedule: { at: new Date(now.getTime() + (secondsToRotation - 10) * 1000) },
            sound: 'beep.wav' 
          });
          // Alert at -5s
          notifications.push({
            id: 4,
            title: t('game.rotationImminent'),
            body: t('game.secondsremaining', { seconds: 5 }),
            schedule: { at: new Date(now.getTime() + (secondsToRotation - 5) * 1000) },
            sound: 'beep.wav'
          });
        }
      }

      // 4. Period End Notification
      if (remainingPeriodSeconds > 15) {
        notifications.push({
          id: 2,
          title: t('notifications.periodEndTitle'),
          body: t('notifications.periodEndBody', "Fin de période dans 15 secondes !"),
          schedule: { at: new Date(now.getTime() + (remainingPeriodSeconds - 15) * 1000) },
          sound: 'whistle.wav'
        });
      }

      if (notifications.length > 0) {
        console.log('Scheduling notifications:', notifications);
        await LocalNotifications.schedule({ notifications });
      }
    } catch (e) {
      console.error('Failed to schedule notifications', e);
    }
  }, [settings, t]);

  const cancelGameNotifications = useCallback(async () => {
    try {
      // Cancel a wider range of potential IDs to be safe
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications });
      } else {
        // Fallback manual cancel if getPending is not supported/empty but we want to be sure
        await LocalNotifications.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] });
      }
    } catch (e) {
      console.warn('Failed to cancel notifications', e);
    }
  }, []);

  // Note: We no longer schedule immediately on PLAYING for foreground.
  // Instead, we only schedule when the app goes into the BACKGROUND.
  useEffect(() => {
    if (matchState !== MatchState.PLAYING) {
      cancelGameNotifications();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchState]); // Removed periodSeconds dependency! This is critical.

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    let lastTick = Date.now();

    if (matchState === MatchState.PLAYING) {
      lastTick = Date.now();
      interval = setInterval(() => {
        const now = Date.now();
        const delta = Math.floor((now - lastTick) / 1000);
        
        if (delta >= 1) {
          setMatchSeconds(prev => prev + delta);
          setPeriodSeconds(prev => prev + delta);
          setPlayers(prevPlayers => prevPlayers.map(p => 
            (p.onField && !p.isAbsent) ? { ...p, timePlayed: p.timePlayed + delta } : p
          ));
          lastTick = now - (now % 1000); // Try to keep aligned, or just now
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [matchState]);

  const unlockAudio = useCallback(() => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }
  }, []);

  const playForegroundAlarm = useCallback(() => {
    try {
      if (audioContextRef.current) {
        if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
        }
        const oscillator = audioContextRef.current.createOscillator();
        const gainNode = audioContextRef.current.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioContextRef.current.currentTime);
        
        // Emulate the 0.5s pulse
        gainNode.gain.setValueAtTime(1, audioContextRef.current.currentTime);
        gainNode.gain.setValueAtTime(1, audioContextRef.current.currentTime + 0.5);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.6);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContextRef.current.destination);
        oscillator.start();
        oscillator.stop(audioContextRef.current.currentTime + 0.6);
      }
    } catch (e) {
      console.error('Foreground synthetic alarm failed', e);
    }
  }, []);

  useEffect(() => {
    let alarmInterval: ReturnType<typeof setInterval>;
    if (isAlerting && matchState === MatchState.PLAYING && !isAlarmMuted) {
      
      playForegroundAlarm();
      
      alarmInterval = setInterval(() => {
        playForegroundAlarm();
        try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
      }, 1000);
    }
    return () => {
      clearInterval(alarmInterval);
    };
  }, [isAlerting, matchState, isAlarmMuted, playForegroundAlarm]);

  useEffect(() => {
    const listener = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive && matchState === MatchState.PLAYING) {
        // App going to background: we can't play HTML5 audio, schedule native OS notifications!
        scheduleGameNotifications(periodSecondsRef.current);
        LocalNotifications.schedule({
          notifications: [
            {
              id: 99,
              title: t('notifications.backgroundWarningTitle', 'Alarme de fond activée'),
              body: t('notifications.backgroundWarningBody', "La notification de rotation automatique fonctionnera même écran verrouillé."),
              schedule: { at: new Date(Date.now() + 1000) },
              sound: undefined
            }
          ]
        }).catch(console.error);
      } else if (isActive) {
        // App is back in foreground: clear native OS notifications so they don't overlap with our HTML5 audio!
        cancelGameNotifications();
      }
    });
    return () => {
      listener.then(l => l.remove()).catch(console.error);
    };
  }, [matchState, t]);

  useEffect(() => {
    if (matchSeconds === 0 || matchState !== MatchState.PLAYING) return;
    
    // Check Rotation Alert
    const rotationCycle = periodSeconds % settings.subInterval;
    const secondsToRotation = settings.subInterval - rotationCycle;
    
    // Alert Window: 15s before
    if (secondsToRotation <= 15 && secondsToRotation > 0) {
      if (!isAlerting) setIsAlerting(true);
      
      // Periodic alerts are handled by the new interval useEffect
    } else if (isAlerting && secondsToRotation > 15) {
       // Reset if we moved past the window (e.g. time adjustment) or rotation happened
       setIsAlerting(false);
       setIsAlarmMuted(false);
       if (matchState === MatchState.PLAYING && false) {
          // legacy code 
       }
    }
  }, [matchSeconds, periodSeconds, isAlerting, matchState, playAlertSound, settings, isAlarmMuted]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startNewMatch = (team: Team) => {
    unlockAudio();
    setActiveTeamId(team.id);
    setPlayers(team.players.map(p => ({ 
      ...p, 
      timePlayed: 0, 
      lastEntryTime: p.onField ? 0 : undefined,
      lastExitTime: p.onField ? undefined : 0,
      subCount: 0
    })));
    setMatchSeconds(0);
    setPeriodSeconds(0);
    setCurrentPeriod(1);
    setScore({ us: 0, them: 0 });
    setScore({ us: 0, them: 0 });
    setMatchState(MatchState.PAUSED); // Start in PAUSED state (Pre-match/Locker Room)
    setCurrentMatchEvents([{ type: 'PERIOD_START', matchTime: 0, period: 1 }]);
    setIsAlerting(false);
    setIsAlarmMuted(false);
  };

  const nextPeriod = () => {
    if (currentPeriod < settings.numberOfPeriods) {
      setConfirmDialog({
        title: t('game.confirmPeriodEndTitle'),
        message: t('game.confirmPeriodEndMessage'),
        onConfirm: () => {
          setCurrentPeriod(prev => prev + 1);
          setPeriodSeconds(0);
          setMatchState(MatchState.IDLE);
          setIsAlerting(false);
          setIsAlarmMuted(false);
          playAlertSound('soft');
        }
      });
    } else {
      setConfirmDialog({
        title: t('game.confirmFinishTitle'),
        message: t('game.confirmFinishMessage'),
        onConfirm: () => {
          finishMatch();
        }
      });
    }
  };

  const adjustMatchTime = (delta: number) => {
    unlockAudio();
    const newSeconds = Math.max(0, periodSeconds + delta);
    setPeriodSeconds(newSeconds);
    setMatchSeconds(prev => Math.max(0, prev + delta));
    
    // Native notifications should only be scheduled when entering the background.
    // If the user advances the time in the foreground, we rely entirely on the React JS loop!
  };

  const resetToSetup = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setConfirmDialog({
      title: t('game.quitTitle'),
      message: t('game.quitMessage'),
      onConfirm: () => {
        setMatchState(MatchState.SETUP);
        setActiveTeamId(null);
        setMatchSeconds(0);
        setPeriodSeconds(0);
        setIsAlerting(false);
        setIsAlarmMuted(false);
      }
    });
  };

  const deleteTeam = (id: string) => {
    setConfirmDialog({
      title: t('teamManager.deleteTeamTitle'),
      message: t('teamManager.deleteTeamMessage'),
      onConfirm: () => {
        setTeams(prev => prev.filter(t => t.id !== id));
      }
    });
  };

  const activePlayers = useMemo(() => players.filter(p => !p.isAbsent), [players]);
  const absentPlayers = useMemo(() => players.filter(p => p.isAbsent), [players]);
  const currentFieldCount = useMemo(() => activePlayers.filter(p => p.onField).length, [activePlayers]);
  const canJoinField = currentFieldCount < settings.maxPlayersOnField;
  
  const fieldPlayersSorted = useMemo(() => activePlayers.filter(p => p.onField && !p.isGK).sort((a, b) => {
    const aEntry = a.lastEntryTime ?? -1;
    const bEntry = b.lastEntryTime ?? -1;
    if (aEntry !== bEntry) return aEntry - bEntry;
    return b.timePlayed - a.timePlayed;
  }), [activePlayers]);
  const benchPlayersSorted = useMemo(() => activePlayers.filter(p => !p.onField).sort((a, b) => {
    const aExit = a.lastExitTime ?? -1;
    const bExit = b.lastExitTime ?? -1;
    if (aExit !== bExit) return aExit - bExit;
    return a.timePlayed - b.timePlayed;
  }), [activePlayers]);
  const gk = useMemo(() => activePlayers.find(p => p.isGK), [activePlayers]);
  
  const currentMatchTeam = teams.find(t => t.id === activeTeamId) || INITIAL_TEAM;

  const selectPreset = (preset: MatchPreset) => {
    setSettings(preset.settings);
    setSelectedPresetId(preset.id);
  };

  const formatDurationText = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (secs === 0) return `${mins} min`;
    if (mins === 0) return `${secs} s`;
    return `${mins} min ${secs}`;
  };

  const handleGoal = (team: 'us' | 'them', delta: number) => {
    setScore(prev => {
      const newScore = Math.max(0, prev[team] + delta);
      if (newScore !== prev[team] && delta > 0) {
        // Log Goal Event only on increment
        setCurrentMatchEvents(prevEvents => [...prevEvents, {
          type: 'GOAL',
          matchTime: matchSeconds,
          period: currentPeriod,
          description: team === 'us' ? `${t('game.goalUs')} (${newScore}-${prev.them})` : `${t('game.goalThem')} (${prev.us}-${newScore})`
        }]);
        playAlertSound('hard'); // Reuse sound for goal
      }
      return { ...prev, [team]: newScore };
    });
  };

  const finishMatch = () => {
    const finalEvent: MatchEvent = { type: 'PERIOD_END', matchTime: matchSeconds, period: currentPeriod };
    const allEvents = [...currentMatchEvents, finalEvent];
    
    // Create Match Record
    const record: MatchRecord = {
      id: `match-${Date.now()}`,
      date: new Date().toISOString(),
      teamName: teams.find(t => t.id === activeTeamId)?.name || t('game.unknownTeam'),
      duration: matchSeconds,
      finalScore: `${score.us}-${score.them}`,
      players: [...players], // Snapshot
      events: allEvents
    };
    
    setHistory(prev => [record, ...prev]);
    setMatchState(MatchState.FINISHED);
    playAlertSound('finish');
  };

  const quitMatch = () => {
    setMatchState(MatchState.SETUP);
    setActiveTeamId(null);
  };

  if (matchState === MatchState.SETUP) {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-6 pb-[calc(env(safe-area-inset-bottom)+5rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] flex flex-col max-w-lg mx-auto w-full">
        <div className="text-center mb-12 animate-in fade-in slide-in-from-top duration-700">
          <div className="w-24 h-24 bg-blue-600 rounded-[2rem] mx-auto flex items-center justify-center shadow-2xl mb-8 rotate-3"><i className="fas fa-whistle text-4xl"></i></div>
          <h1 className="text-4xl font-black uppercase tracking-tighter leading-none mb-4">{t('app.title')}</h1>
          <p className="text-slate-500 font-black uppercase text-[11px] tracking-[0.4em]">{t('app.subtitle')}</p>
        </div>

        <div className="space-y-10">
          <section>
            <div className="flex items-center justify-between mb-5 px-1">
              <h2 className="text-[11px] font-black uppercase text-slate-500 tracking-widest">{t('setup.teams')}</h2>
              <div className="flex gap-2">
                 <button onClick={() => setIsHistoryOpen(true)} className="text-xs font-black text-slate-500 uppercase tracking-widest bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700 active:scale-95 transition-transform">
                   <i className="fas fa-clock-rotate-left mr-1"></i> {t('app.history')}
                 </button>
                 <button onClick={() => {
                   const nextId = `team-${Date.now()}`;
                   setTeams([...teams, { id: nextId, name: t('setup.addTeam'), players: [] }]);
                   setEditingTeamId(nextId);
                 }} className="text-xs font-black text-blue-500 uppercase tracking-widest bg-blue-500/10 px-3 py-1.5 rounded-xl border border-blue-500/20 active:scale-95 transition-transform">
                   <i className="fas fa-plus mr-1"></i> {t('setup.addTeam')}
                 </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {teams.map(team => (
                <div key={team.id} className="relative bg-slate-800 rounded-3xl p-1 shadow-xl border border-slate-700 overflow-hidden">
                  <div className="flex items-center p-5">
                    <div className="flex-grow overflow-hidden pr-20">
                      <span className="block font-black text-xl truncate">{team.name}</span>
                      <span className="text-[10px] font-black text-slate-500 mt-1 block uppercase tracking-widest">
                        {team.players.filter(p => !p.isAbsent).length} {t('game.active')}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 ml-4 w-16">
                      <div className="flex gap-1 justify-between">
                        <button onClick={(e) => { e.stopPropagation(); setEditingTeamId(team.id); }} className="flex-1 h-7 bg-slate-700 rounded-lg flex items-center justify-center text-blue-400 border border-slate-600 shadow-md active:scale-95"><i className="fas fa-pen text-[9px]"></i></button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); deleteTeam(team.id); }} className="flex-1 h-7 bg-slate-700 rounded-lg flex items-center justify-center text-red-400 border border-slate-600 shadow-md active:bg-slate-600 active:scale-95"><i className="fas fa-trash-can text-[9px]"></i></button>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); startNewMatch(team); }} 
                        className="w-full h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                      >
                        <i className="fas fa-play text-white text-sm"></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
             <div className="flex items-center justify-between mb-5 px-1">
                <h2 className="text-[11px] font-black uppercase text-slate-500 tracking-widest">{t('setup.matchConfig')}</h2>
                <button onClick={() => setIsPresetManagerOpen(true)} className="text-xs font-black text-orange-500 uppercase tracking-widest bg-orange-500/10 px-3 py-1.5 rounded-xl border border-orange-500/20 active:scale-95"><i className="fas fa-sliders mr-1"></i> {t('app.setup')}</button>
             </div>
             
             <div className="grid grid-cols-1 gap-3">
                {presets.map(p => (
                  <button 
                    key={p.id} 
                    onClick={() => selectPreset(p)}
                    className={`flex items-center justify-between p-5 rounded-2xl border-2 transition-all active:scale-[0.98] ${selectedPresetId === p.id ? 'bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-500/10' : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-600'}`}
                  >
                    <div className="text-left">
                      <span className={`block font-black text-base uppercase tracking-tight ${selectedPresetId === p.id ? 'text-white' : ''}`}>{p.name}</span>
                      <span className={`text-[11px] font-bold opacity-60 block mt-1 ${selectedPresetId === p.id ? 'text-blue-300' : ''}`}>
                        {t('presetManager.presetDescription', { count: p.settings.numberOfPeriods, duration: formatDurationText(p.settings.periodDuration), rotation: formatDurationText(p.settings.subInterval) })}
                      </span>
                    </div>
                    {selectedPresetId === p.id && <i className="fas fa-check-circle text-blue-500 text-xl"></i>}
                  </button>
                ))}
             </div>
          </section>
        </div>

        {editingTeamId && <TeamManager team={teams.find(t => t.id === editingTeamId)!} onUpdateTeam={(updated) => setTeams(prev => prev.map(t => t.id === updated.id ? updated : t))} onClose={() => setEditingTeamId(null)} />}
        {isPresetManagerOpen && (
        <PresetManager 
           currentSettings={settings} 
           presets={presets} 
           onUpdateSettings={setSettings} 
           onUpdatePresets={setPresets} 
           onClose={() => setIsPresetManagerOpen(false)} 
        />
      )}

        {isHistoryOpen && (
          <HistoryScreen
            history={history}
            onClose={() => setIsHistoryOpen(false)}
            onDeleteMatch={(id) => setHistory(prev => prev.filter(m => m.id !== id))}
            onGenerateDemo={() => {
              const demoMatches = generateDemoHistory(teams[0]);
              setHistory(prev => [...prev, ...demoMatches]);
            }}
          />
        )}
        
        <div className="mt-auto pt-8 text-center text-[9px] font-black text-slate-700 uppercase tracking-widest opacity-60">
          FairPlay Coach v1.0.6 (build {versionInfo.hash} - {versionInfo.date})<br/>
          &copy; {new Date().getFullYear()} NextLab
        </div>

        <ConfirmDialog 
          isOpen={!!confirmDialog}
          title={confirmDialog?.title || ""}
          message={confirmDialog?.message || ""}
          onConfirm={confirmDialog?.onConfirm || (() => {})}
          onCancel={() => setConfirmDialog(null)}
        />
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 bg-slate-50 ${isAlerting ? 'alert-active' : ''}`}>
      <header 
        className="sticky top-0 bg-white shadow-xl z-50 p-4 border-b border-slate-100"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="w-12">
            <button onClick={resetToSetup} className="w-10 h-10 flex items-center justify-center bg-slate-100 text-slate-600 rounded-xl active:scale-90 transition-transform shadow-sm">
              <i className="fas fa-house text-base"></i>
            </button>
          </div>
          
          <div className="text-center relative flex-grow">
            <h1 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
               {t('game.timer')}
            </h1>
          </div>

          <div className="w-12 flex justify-end">
            {matchState !== MatchState.FINISHED ? (
              <button 
                onClick={() => {
                  unlockAudio();
                  setMatchState(matchState === MatchState.PLAYING ? MatchState.PAUSED : MatchState.PLAYING);
                }} 
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg active:scale-90 ${matchState === MatchState.PLAYING ? 'bg-orange-500' : 'bg-green-500'}`}
              >
                {matchState === MatchState.PLAYING ? (
                  <i key="pause" className="fas fa-pause text-lg"></i>
                ) : (
                  <i key="play" className="fas fa-play text-lg pl-1"></i>
                )}
              </button>
            ) : (
               <div className="w-12 h-12 bg-slate-200 rounded-xl flex items-center justify-center text-slate-400">
                 <i className="fas fa-flag-checkered text-lg"></i>
               </div>
            )}
          </div>
        </div>

        {/* Scoreboard Section */}
        <div className="text-center mb-6">
           <h1 className="text-xl font-black uppercase tracking-widest text-slate-500 mb-2">
             {t('app.period')} {currentPeriod}/{settings.numberOfPeriods}
           </h1>
           
           <div className="flex items-center justify-center gap-8 mb-4">
             <div className="flex flex-col items-center gap-2">
               <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">{t('game.us')}</span>
               <div className="flex items-center gap-2">
                 <button onClick={() => handleGoal('us', -1)} className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 active:bg-slate-200 flex items-center justify-center"><i className="fas fa-minus text-xs"></i></button>
                 <span className="text-4xl font-black text-slate-900 w-12 text-center">{score.us}</span>
                 <button onClick={() => handleGoal('us', 1)} className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 active:bg-blue-200 flex items-center justify-center shadow-sm"><i className="fas fa-plus text-xs"></i></button>
               </div>
             </div>
             <div className="h-10 w-px bg-slate-200"></div>
             <div className="flex flex-col items-center gap-2">
               <span className="text-[10px] font-black uppercase tracking-widest text-red-500">{t('game.them')}</span>
               <div className="flex items-center gap-2">
                 <button onClick={() => handleGoal('them', -1)} className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 active:bg-slate-200 flex items-center justify-center"><i className="fas fa-minus text-xs"></i></button>
                 <span className="text-4xl font-black text-slate-900 w-12 text-center">{score.them}</span>
                 <button onClick={() => handleGoal('them', 1)} className="w-8 h-8 rounded-full bg-red-100 text-red-600 active:bg-red-200 flex items-center justify-center shadow-sm"><i className="fas fa-plus text-xs"></i></button>
               </div>
             </div>
           </div>

           <div className="flex items-center justify-center gap-4">
              <button onClick={() => adjustMatchTime(-60)} className="text-slate-300 active:text-blue-500 px-2"><i className="fas fa-minus text-xs"></i></button>
              <span className={`text-5xl font-black font-mono tabular-nums leading-none ${periodSeconds >= settings.periodDuration ? 'text-red-600' : 'text-slate-900'}`}>
                {formatTime(periodSeconds)}
              </span>
              <button onClick={() => adjustMatchTime(60)} className="text-slate-300 active:text-blue-500 px-2"><i className="fas fa-plus text-xs"></i></button>
           </div>
           <p className="text-[10px] font-bold text-slate-400 uppercase mt-2">{t('app.totalTime')}: {formatTime(matchSeconds)}</p>
         </div>
        
        {matchState !== MatchState.FINISHED && (
          <div className="mt-4 flex justify-center">
            <button 
              onClick={nextPeriod}
              className="bg-slate-900 text-white px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-transform"
            >
              {currentPeriod < settings.numberOfPeriods ? t('app.finishPeriod') : t('app.finishMatch')}
            </button>
          </div>
        )}
      </header>

      <main className="flex-grow p-4 pb-32 max-w-lg mx-auto w-full">
        {matchState === MatchState.FINISHED && (
          <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] mb-8 text-center shadow-2xl animate-in zoom-in-95 duration-500 border-4 border-blue-600">
            <i className="fas fa-trophy text-amber-400 text-5xl mb-4"></i>
            <h2 className="text-2xl font-black uppercase mb-2">{t('game.matchFinished')}</h2>
            <p className="text-slate-400 font-bold mb-6">{t('game.congrats')}</p>
            <button onClick={() => setMatchState(MatchState.SETUP)} className="w-full py-4 bg-blue-600 rounded-2xl font-black uppercase tracking-widest active:scale-95">{t('game.backHome')}</button>
          </div>
        )}

        {isAlerting && matchState === MatchState.PLAYING && (
          <div className="bg-orange-600 text-white p-4 rounded-2xl mb-8 flex items-center gap-4 shadow-lg border-4 border-orange-400">
            <i className="fas fa-rotate text-2xl text-white animate-spin-slow"></i>
            <p className="font-black text-sm uppercase tracking-widest text-white flex-grow">{t('game.rotationRecommended')}</p>
            {!isAlarmMuted && (
              <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setIsAlarmMuted(true); 
                  LocalNotifications.cancel({ notifications: [{ id: 1 }] }).catch(console.error);
                }}
                className="bg-red-600 text-white px-4 py-2 rounded-xl font-black text-xs uppercase shadow-md active:scale-95 transition-transform"
              >
                {t('game.stopAlarm', 'STOP')}
              </button>
            )}
          </div>
        )}

        <section className="mb-10">
          <div className="mb-4 px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between">
            <span>{t('game.field')} ({currentFieldCount}/{settings.maxPlayersOnField})</span>
            {isAlerting && <span className="text-orange-500 animate-bounce">{t('game.exitQuestion')}</span>}
          </div>
          {gk && <PlayerCard player={gk} isSuggested={false} onSubRequest={setSelectedPlayerId} onAdjustTime={(id, d) => setPlayers(ps => ps.map(p => p.id === id ? {...p, timePlayed: Math.max(0, p.timePlayed+d)} : p))} matchSeconds={matchSeconds} />}
          {fieldPlayersSorted.map((p, index) => <PlayerCard key={p.id} player={p} subRank={index + 1} isSuggested={p.id === (fieldPlayersSorted[0]?.id || null) && isAlerting} onSubRequest={setSelectedPlayerId} onAdjustTime={(id, d) => setPlayers(ps => ps.map(p => p.id === id ? {...p, timePlayed: Math.max(0, p.timePlayed+d)} : p))} matchSeconds={matchSeconds} />)}
        </section>

        <section className="mb-10">
          <div className="mb-4 px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between">
            <span>{t('game.bench')} ({benchPlayersSorted.length})</span>
            {isAlerting && <span className="text-blue-500 animate-bounce">{t('game.entryQuestion')}</span>}
          </div>
          {benchPlayersSorted.map((p, index) => <PlayerCard key={p.id} player={p} subRank={index + 1} isSuggested={p.id === (benchPlayersSorted[0]?.id || null) && isAlerting} onSubRequest={setSelectedPlayerId} onAdjustTime={(id, d) => setPlayers(ps => ps.map(p => p.id === id ? {...p, timePlayed: Math.max(0, p.timePlayed+d)} : p))} matchSeconds={matchSeconds} />)}
        </section>

        {absentPlayers.length > 0 && <section className="mt-12 opacity-60">
          <div className="mb-4 px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('game.unavailableSection')} ({absentPlayers.length})</div>
          {absentPlayers.map(p => (
            <div key={p.id} className="flex items-center justify-between p-4 bg-slate-200/50 rounded-2xl mb-2 border border-slate-200">
              <span className="font-black text-sm text-slate-500">{p.name}</span>
              <button onClick={() => setPlayers(ps => ps.map(x => x.id === p.id ? {...x, isAbsent: false} : x))} className="text-[10px] font-black uppercase text-blue-600 bg-white px-3 py-1.5 rounded-lg border shadow-sm">{t('game.restore')}</button>
            </div>
          ))}
        </section>}
      </main>

      <SubstitutionModal player={players.find(p => p.id === selectedPlayerId) || null} canJoinField={canJoinField} onConfirm={() => {
        if (selectedPlayerId !== null) {
          setPlayers(prev => prev.map(p => {
             if (p.id === selectedPlayerId) {
                const isEntering = !p.onField;
                return { 
                  ...p, 
                  onField: !p.onField,
                  lastEntryTime: isEntering ? matchSeconds : (p.onField ? undefined : p.lastEntryTime),
                  lastExitTime: !isEntering ? matchSeconds : p.lastExitTime, // Set exit time if leaving
                  subCount: (p.subCount || 0) + 1
                };
             }
             return p;
          }));
          
          // Log Substitution Event
          const player = players.find(p => p.id === selectedPlayerId);
          if (player) {
            setCurrentMatchEvents(prev => [...prev, {
              type: 'SUBSTITUTION',
              matchTime: matchSeconds,
              period: currentPeriod,
              playerInId: !player.onField ? player.id : undefined,
              playerOutId: player.onField ? player.id : undefined,
              description: !player.onField ? t('game.entryOf', { name: player.name }) : t('game.exitOf', { name: player.name })
            }]);
          }

          setSelectedPlayerId(null);
        }
      }} onCancel={() => setSelectedPlayerId(null)} onToggleAbsent={() => {
        if (selectedPlayerId !== null) {
          setPlayers(prev => prev.map(p => p.id === selectedPlayerId ? { ...p, isAbsent: true, onField: false } : p));
          setSelectedPlayerId(null);
        }
      }} />

      <ConfirmDialog 
        isOpen={!!confirmDialog}
        title={confirmDialog?.title || ""}
        message={confirmDialog?.message || ""}
        onConfirm={confirmDialog?.onConfirm || (() => {})}
        onCancel={() => setConfirmDialog(null)}
      />
    </div>
  );
};
export default App;
