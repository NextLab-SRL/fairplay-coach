
import React from 'react';
import { Player } from '../types';

interface PlayerCardProps {
  player: Player;
  isSuggested: boolean;
  onSubRequest: (id: number) => void;
  onAdjustTime: (id: number, delta: number) => void;
}

import { useTranslation } from 'react-i18next';

const PlayerCard: React.FC<PlayerCardProps & { matchSeconds?: number }> = ({ player, isSuggested, onSubRequest, onAdjustTime, matchSeconds }) => {
  const { t } = useTranslation();
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}'${secs.toString().padStart(2, '0')}`;
  };

  const getLastExitDisplay = () => {
    if (player.lastExitTime === undefined) return null;
    return `${t('player.lastExit')}: ${formatTime(player.lastExitTime)}`;
  };

  return (
    <div 
      className={`
        relative flex items-center justify-between p-3 mb-2 rounded-xl shadow-sm border-l-4 transition-all
        ${player.onField ? 'bg-white border-green-500' : 'bg-slate-100 border-slate-300 opacity-90'}
      `}
    >
      <div 
        className="flex-grow cursor-pointer flex items-center gap-3" 
        onClick={() => onSubRequest(player.id)}
      >
        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm
          ${player.onField ? 'bg-green-50 text-green-700' : 'bg-slate-200 text-slate-500'}`}>
          {player.number || '•'}
        </div>
        
        <div>
          <div className="flex items-center gap-2">
            <span className={`font-bold text-base ${player.onField ? 'text-slate-800' : 'text-slate-500'}`}>
              {player.name}
            </span>
            {isSuggested && (
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider ${player.onField ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                {player.onField ? t('player.out') : t('player.in')}
              </span>
            )}
            {player.isFixed && !player.isGK && (
              <i className="fas fa-thumbtack text-[10px] text-slate-300"></i>
            )}
          </div>
          <div className="flex items-center gap-2">
             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">
               {player.isGK ? t('player.goalkeeper') : player.onField ? t('player.onField') : t('player.onBench')}
             </p>
             {player.lastExitTime !== undefined && (
               <span className="text-[9px] font-black uppercase tracking-tight text-slate-500 bg-slate-200 px-1.5 rounded">
                 {t('player.lastExit')}: {formatTime(player.lastExitTime)}
               </span>
             )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex flex-col gap-0.5 mr-1">
          <button 
            onClick={() => onAdjustTime(player.id, 60)}
            className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 text-slate-400 rounded-md hover:bg-slate-50 active:scale-90 transition-transform shadow-xs"
          >
            <i className="fas fa-plus text-[9px]"></i>
          </button>
          <button 
            onClick={() => onAdjustTime(player.id, -60)}
            className="w-7 h-7 flex items-center justify-center bg-white border border-slate-200 text-slate-400 rounded-md hover:bg-slate-50 active:scale-90 transition-transform shadow-xs"
          >
            <i className="fas fa-minus text-[9px]"></i>
          </button>
        </div>

        <div 
          className="bg-slate-800 text-white font-mono font-bold px-2 py-1.5 rounded-lg min-w-[60px] text-center shadow-inner cursor-pointer text-sm"
          onClick={() => onSubRequest(player.id)}
        >
          {formatTime(player.timePlayed)}
        </div>
      </div>
    </div>
  );
};

export default PlayerCard;
