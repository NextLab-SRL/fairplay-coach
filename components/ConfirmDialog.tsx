
import React from 'react';
import { useTranslation } from 'react-i18next';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  danger?: boolean;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ 
  isOpen, title, message, onConfirm, onCancel, confirmText, danger = true 
}) => {
  const { t } = useTranslation();
  if (!isOpen) return null;
  
  const actualConfirmText = confirmText || t('modal.confirm', 'Confirmer');
  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center transform animate-in zoom-in-95 duration-200">
        <div className={`w-16 h-16 mx-auto mb-6 flex items-center justify-center rounded-full ${danger ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
          <i className={`fas ${danger ? 'fa-trash-can' : 'fa-circle-question'} text-2xl`}></i>
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
        <p className="text-slate-500 mb-8">{message}</p>
        <div className="grid grid-cols-2 gap-4">
          <button onClick={onCancel} className="py-4 rounded-2xl font-bold bg-slate-100 text-slate-600 active:scale-95 transition-all">{t('modal.cancel', 'Annuler')}</button>
          <button 
            onClick={(e) => { 
              e.stopPropagation();
              onConfirm(); 
              onCancel(); 
            }} 
            className={`py-4 rounded-2xl font-bold text-white shadow-lg active:scale-95 transition-all ${danger ? 'bg-red-500 shadow-red-200' : 'bg-blue-600 shadow-blue-200'}`}
          >
            {actualConfirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
