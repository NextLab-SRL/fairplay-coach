
import React, { useState } from 'react';
import { Player, Team } from '../types';
import ConfirmDialog from './ConfirmDialog';

interface TeamManagerProps {
  team: Team;
  onUpdateTeam: (team: Team) => void;
  onClose: () => void;
}

import { useTranslation } from 'react-i18next';

const TeamManager: React.FC<TeamManagerProps> = ({ team, onUpdateTeam, onClose }) => {
  const { t } = useTranslation();
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editNumber, setEditNumber] = useState('');

  const handleAddPlayer = () => {
    if (!newName.trim()) return;
    const nextId = team.players.length > 0 ? Math.max(...team.players.map(p => p.id)) + 1 : 1;
    onUpdateTeam({ ...team, players: [...team.players, {
      id: nextId, name: newName.trim(), number: newNumber.trim(), timePlayed: 0, onField: false, isGK: false, isFixed: false, isAbsent: false
    }] });
    setNewName(''); setNewNumber('');
  };

  const handleRemovePlayer = (id: number) => {
    onUpdateTeam({ ...team, players: team.players.filter(p => p.id !== id) });
    setConfirmDeleteId(null);
  };

  const startEditPlayer = (p: Player) => {
    setEditingPlayerId(p.id);
    setEditName(p.name);
    setEditNumber(p.number || '');
  };

  const saveEditPlayer = () => {
    if (!editName.trim() || editingPlayerId === null) return;
    onUpdateTeam({ ...team, players: team.players.map(p => 
      p.id === editingPlayerId ? { ...p, name: editName.trim(), number: editNumber.trim() } : p
    )});
    setEditingPlayerId(null);
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
      <header 
        className="bg-slate-900 text-white p-5 flex items-center justify-between shadow-lg"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}
      >
        <div className="flex-grow pr-4">
          <h2 className="font-black uppercase tracking-widest text-[10px] text-blue-400 mb-1">{t('teamManager.title', 'Éditeur d\'Équipe')}</h2>
          <input 
            type="text" 
            value={team.name} 
            onChange={(e) => onUpdateTeam({ ...team, name: e.target.value })} 
            placeholder={t('teamManager.teamNamePlaceholder', 'Nom de l\'équipe...')}
            className="bg-transparent border-b border-white/20 text-xl font-black outline-none w-full text-white placeholder:text-white/30" 
          />
        </div>
        <button onClick={onClose} className="w-12 h-12 flex items-center justify-center bg-white/10 rounded-full flex-shrink-0 active:scale-90 transition-transform">
          <i className="fas fa-times text-lg"></i>
        </button>
      </header>

      <div className="flex-grow overflow-y-auto p-5 pb-32 space-y-8">
        <section className="bg-slate-50 p-5 rounded-[2rem] border-2 border-slate-100 shadow-inner">
          <h3 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest"><i className="fas fa-user-plus mr-2"></i>{t('teamManager.newPlayer', 'Nouveau Joueur')}</h3>
          <div className="flex gap-2">
            <input type="text" maxLength={3} value={newNumber} onChange={(e) => setNewNumber(e.target.value)} placeholder="#" className="w-14 p-3 rounded-2xl border-2 border-slate-200 font-black text-center text-slate-800 outline-none focus:border-blue-500 text-sm" />
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('teamManager.playerNamePlaceholder', 'Nom du joueur...')} className="flex-grow min-w-0 p-3 rounded-2xl border-2 border-slate-200 font-black text-slate-800 outline-none focus:border-blue-500 text-sm" />
            <button onClick={handleAddPlayer} className="w-12 flex-shrink-0 bg-blue-600 text-white rounded-2xl font-black shadow-lg active:scale-95 transition-transform flex items-center justify-center"><i className="fas fa-plus"></i></button>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-[10px] font-black uppercase text-slate-400 mb-2 px-2 tracking-widest">{t('teamManager.roster', 'Effectif')} ({team.players.length})</h3>
          {team.players.map(p => (
            <div key={p.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-sm relative overflow-hidden">
              {editingPlayerId === p.id ? (
                <div className="flex items-center gap-2 w-full animate-in fade-in zoom-in-95 duration-200">
                  <input type="text" maxLength={3} value={editNumber} onChange={(e) => setEditNumber(e.target.value)} placeholder="#" className="w-12 p-2 rounded-xl border-2 border-slate-200 font-black text-center text-slate-800 outline-none focus:border-blue-500 text-sm" />
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder={t('teamManager.playerNamePlaceholder', 'Nom du joueur...')} className="flex-grow min-w-0 p-2 rounded-xl border-2 border-slate-200 font-black text-slate-800 outline-none focus:border-blue-500 text-sm" />
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={saveEditPlayer} className="w-10 h-10 flex items-center justify-center bg-green-500 text-white rounded-xl shadow-md active:scale-95 transition-transform"><i className="fas fa-check"></i></button>
                    <button onClick={() => setEditingPlayerId(null)} className="w-10 h-10 flex items-center justify-center bg-slate-100 text-slate-500 rounded-xl active:bg-slate-200 transition-colors"><i className="fas fa-times"></i></button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 flex-1 min-w-0 mr-2">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-black text-xs bg-blue-50 text-blue-600">
                      {p.number || '•'}
                    </div>
                    <span className="font-black text-slate-900 text-sm truncate flex-1">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 z-30 relative">
                    <button onClick={() => onUpdateTeam({...team, players: team.players.map(x => x.id === p.id ? {...x, isGK: !x.isGK, isFixed: !x.isGK} : x)})} className={`w-10 h-10 flex items-center justify-center rounded-xl text-xs font-black transition-colors ${p.isGK ? 'bg-amber-100 text-amber-600' : 'bg-slate-50 text-slate-300'}`} title={t('player.goalkeeper')}>
                      <i className="fas fa-shield-halved"></i>
                    </button>
                    <button onClick={() => onUpdateTeam({...team, players: team.players.map(x => x.id === p.id ? {...x, isAbsent: !x.isAbsent} : x)})} className={`w-10 h-10 flex items-center justify-center rounded-xl text-xs font-black transition-colors ${p.isAbsent ? 'bg-red-500 text-white' : 'bg-slate-50 text-slate-300'}`} title={t('game.absent')}>
                      <i className="fas fa-user-slash"></i>
                    </button>
                    <div className="h-6 w-px bg-slate-200 mx-1"></div>
                    <button 
                      type="button" 
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); startEditPlayer(p); }} 
                      className="w-10 h-10 flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100 shadow-sm active:bg-blue-50 active:text-blue-500 transition-all"
                    >
                      <i className="fas fa-pen text-sm"></i>
                    </button>
                    <button 
                      type="button" 
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmDeleteId(p.id); }} 
                      className="w-10 h-10 flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl ml-1 border border-slate-100 shadow-sm active:bg-red-50 active:text-red-500 transition-all"
                    >
                      <i className="fas fa-trash-can text-sm"></i>
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {team.players.length === 0 && (
            <div className="text-center py-10 opacity-30">
               <i className="fas fa-users text-4xl mb-3"></i>
               <p className="text-xs font-black uppercase tracking-widest">{t('teamManager.noPlayers')}</p>
            </div>
          )}
        </section>
      </div>
      <footer className="p-5 bg-white/90 border-t z-[2010] shadow-2xl">
        <button onClick={onClose} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-transform">
          {t('teamManager.saveAndClose', 'Enregistrer & Fermer')}
        </button>
      </footer>
      
      <ConfirmDialog 
        isOpen={confirmDeleteId !== null}
        title={t('teamManager.deletePlayerTitle')}
        message={t('teamManager.deletePlayerMessage', { name: team.players.find(p => p.id === confirmDeleteId)?.name })}
        onConfirm={() => confirmDeleteId && handleRemovePlayer(confirmDeleteId)}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
};
export default TeamManager;
