
import React from 'react';
import { Player } from '../types';

interface SubstitutionModalProps {
  player: Player | null;
  canJoinField: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onToggleAbsent?: () => void;
}

import { useTranslation } from 'react-i18next';

const SubstitutionModal: React.FC<SubstitutionModalProps> = ({ player, canJoinField, onConfirm, onCancel, onToggleAbsent }) => {
  const { t } = useTranslation();
  if (!player) return null;

  const isEntering = !player.onField;
  const isBlocked = isEntering && !canJoinField;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center transform animate-in zoom-in-95 duration-200">
        <div className={`w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-full 
          ${isBlocked ? 'bg-amber-100 text-amber-600' : (player.onField ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600')}`}>
          <i className={`fas ${isBlocked ? 'fa-triangle-exclamation' : (player.onField ? 'fa-arrow-right-from-bracket' : 'fa-arrow-right-to-bracket')} text-2xl`}></i>
        </div>
        
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          {isBlocked ? t('modal.quotaReached', 'Quota atteint') : (player.onField ? t('modal.subOutTitle', 'Sortir {{name}} ?', { name: player.name }) : t('modal.subInTitle', 'Faire entrer {{name}} ?', { name: player.name }))}
        </h3>
        
        <p className="text-slate-500 mb-8">
          {isBlocked 
            ? t('modal.quotaMessage', 'Il y a déjà 8 joueurs sur le terrain. Vous devez d\'abord sortir un joueur.')
            : (player.onField 
              ? t('modal.subOutMessage', 'Le joueur rejoindra le banc et son temps de jeu sera suspendu.') 
              : t('modal.subInMessage', 'Le joueur entrera sur le terrain et son temps de jeu reprendra.'))
          }
        </p>

        <div className="space-y-3">
          <div className={`grid ${isBlocked ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
            <button 
              onClick={onCancel}
              className="py-4 rounded-2xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 active:scale-95 transition-all"
            >
              {isBlocked ? t('modal.understood', 'Compris') : t('modal.cancel', 'Annuler')}
            </button>
            {!isBlocked && (
              <button 
                onClick={onConfirm}
                className={`py-4 rounded-2xl font-bold text-white shadow-lg active:scale-95 transition-all ${player.onField ? 'bg-red-500 hover:bg-red-600 shadow-red-200' : 'bg-green-500 hover:bg-green-600 shadow-green-200'}`}
              >
                {t('modal.confirm', 'Confirmer')}
              </button>
            )}
          </div>

          {onToggleAbsent && (
            <button 
              onClick={onToggleAbsent}
              className="w-full py-4 rounded-2xl font-bold bg-red-50 text-red-600 border border-red-100 active:scale-95 transition-all text-sm uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <i className="fas fa-user-slash"></i>
              {t('modal.unavailable', 'Indisponible (Blessure / Rouge)')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubstitutionModal;
