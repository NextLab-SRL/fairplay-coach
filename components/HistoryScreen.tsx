
import React, { useState } from 'react';
import { MatchRecord, MatchEvent } from '../types';

interface HistoryScreenProps {
  history: MatchRecord[];
  onClose: () => void;
  onDeleteMatch: (id: string) => void;
  onGenerateDemo?: () => void;
}

import { useTranslation } from 'react-i18next';

const HistoryScreen: React.FC<HistoryScreenProps> = ({ history, onClose, onDeleteMatch, onGenerateDemo }) => {
  const { t } = useTranslation();
  const [selectedMatch, setSelectedMatch] = useState<MatchRecord | null>(null);

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString(undefined, {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getEventIcon = (type: MatchEvent['type']) => {
    switch (type) {
      case 'SUBSTITUTION': return 'fa-right-left text-blue-500';
      case 'PERIOD_START': return 'fa-whistle text-green-500';
      case 'PERIOD_END': return 'fa-flag-checkered text-red-500';
      case 'GOAL': return 'fa-futbol text-orange-500';
      default: return 'fa-circle text-slate-300';
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-50 flex flex-col animate-in slide-in-from-bottom duration-300">
      <header 
        className="bg-slate-900 text-white p-5 flex items-center justify-between shadow-lg"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}
      >
        {selectedMatch ? (
          <button onClick={() => setSelectedMatch(null)} className="w-10 h-10 flex items-center justify-center bg-white/10 rounded-full active:scale-90 transition-transform">
            <i className="fas fa-arrow-left"></i>
          </button>
        ) : (
          <div className="w-10"></div>
        )}
        <h2 className="font-black uppercase tracking-widest text-sm text-slate-200">
          {selectedMatch ? t('history.details', 'Détails du Match') : t('history.title')}
        </h2>
        <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-white/10 rounded-full active:scale-90 transition-transform">
          <i className="fas fa-times"></i>
        </button>
      </header>

      <div className="flex-grow overflow-y-auto p-5">
        {!selectedMatch ? (
          <div className="space-y-4">
            {history.length === 0 && (
              <div className="text-center py-20 opacity-40">
                <i className="fas fa-clock-rotate-left text-4xl mb-4 text-slate-300"></i>
                <p className="font-black text-slate-400 uppercase tracking-widest">{t('history.noMatches')}</p>
                {onGenerateDemo && (
                  <button onClick={onGenerateDemo} className="mt-4 px-4 py-2 bg-slate-200 text-slate-500 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-300">
                    {t('setup.generateDemo')}
                  </button>
                )}
              </div>
            )}
            {history.map(match => (
              <div key={match.id} className="bg-white p-5 rounded-3xl border-2 border-slate-100 shadow-sm flex items-center justify-between active:scale-[0.98] transition-all" onClick={() => setSelectedMatch(match)}>
                <div>
                  <h3 className="font-black text-slate-900 text-lg">{match.teamName}</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-1">
                    {formatDate(match.date)}
                  </p>
                  <span className="inline-block mt-2 bg-blue-50 text-blue-600 text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-wider">
                    <i className="fas fa-stopwatch mr-1"></i> {formatDuration(match.duration)}
                  </span>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteMatch(match.id); }}
                  className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-red-500 bg-slate-50 rounded-full active:bg-red-50 transition-colors"
                >
                  <i className="fas fa-trash-can"></i>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-8 pb-10">
            {/* Header Info */}
            <section className="bg-white p-5 rounded-3xl border-2 border-slate-100 shadow-sm text-center">
              <h1 className="font-black text-2xl text-slate-900 mb-1">{selectedMatch.teamName}</h1>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{formatDate(selectedMatch.date)}</p>
              <div className="mt-4 inline-flex items-center bg-slate-900 text-white px-4 py-2 rounded-xl font-black text-sm shadow-lg">
                <i className="fas fa-stopwatch mr-2 text-blue-400"></i> {formatDuration(selectedMatch.duration)}
              </div>
            </section>

            {/* Timeline */}
            <section>
              <h3 className="text-[10px] font-black uppercase text-slate-400 mb-4 px-2 tracking-widest">{t('history.timeline')}</h3>
              <div className="relative pl-6 border-l-2 border-slate-200 space-y-6 ml-3">
                {selectedMatch.events.map((event, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-[31px] w-4 h-4 rounded-full bg-white border-4 border-slate-200"></div>
                    <div className="flex items-start gap-4">
                      <div className="mt-0.5">
                        <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded block w-12 text-center">
                          {formatDuration(event.matchTime)}
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex-grow">
                         <div className="flex items-center gap-2 mb-1">
                           <i className={`fas ${getEventIcon(event.type)}`}></i>
                           <span className="text-xs font-black uppercase tracking-tight text-slate-700">
                             {event.type === 'PERIOD_START' ? t('game.periodStart', { period: event.period }) : 
                              event.type === 'PERIOD_END' ? t('game.periodEnd', { period: event.period }) : 
                              event.type}
                           </span>
                         </div>
                         {event.description && <p className="text-sm font-bold text-slate-600">{event.description}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Player Stats */}
            <section>
              <h3 className="text-[10px] font-black uppercase text-slate-400 mb-4 px-2 tracking-widest">{t('history.finalTime')}</h3>
              <div className="grid grid-cols-1 gap-2">
                {selectedMatch.players.sort((a,b) => b.timePlayed - a.timePlayed).map(p => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100 shadow-sm text-sm">
                    <span className="font-bold text-slate-700 gap-2 flex items-center">
                      <span className="inline-block w-6 text-center font-black text-slate-300 text-xs">{p.number}</span>
                      {p.name}
                    </span>
                    <span className="font-mono font-black text-slate-900 bg-slate-100 px-2 py-1 rounded">
                      {formatDuration(p.timePlayed)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryScreen;
