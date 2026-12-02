import React, { useState, useEffect, useMemo } from 'react';
import { X, Ban, AlertTriangle, Check, Calendar, FileText, Sparkles, Sun, ShieldCheck, Briefcase, Wrench } from 'lucide-react';
import { Employee, WorkDay, DayConfig } from '../types';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn, getWorkDayUniqueKey, isColoniaCcspWorkDay } from '../lib/utils';

interface AdminForceCancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  selectedDayStr: string;
  dayConfig?: DayConfig;
  onConfirm: (employeeId: string, updatedWorkDays: WorkDay[]) => Promise<void> | void;
}

const QUICK_CANCEL_REASONS = [
  'Faltou na escala',
  'Desistiu após o fechamento',
  'Cancelamento em cima da hora',
  'Solicitado pelo colaborador'
];

export default function AdminForceCancelModal({
  isOpen,
  onClose,
  employee,
  selectedDayStr,
  dayConfig,
  onConfirm
}: AdminForceCancelModalProps) {
  const activeWorkDays = useMemo(() => {
    if (!employee || !selectedDayStr) return [];
    return (employee.workDays || []).filter(d => d.date === selectedDayStr && !d.isCancelled);
  }, [employee, selectedDayStr]);

  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && activeWorkDays.length > 0) {
      setSelectedKeys(
        activeWorkDays.map(wd => wd.id || getWorkDayUniqueKey(wd.date, wd.type, wd.partyId))
      );
      setReason('');
      setIsSaving(false);
    } else if (!isOpen) {
      setSelectedKeys([]);
      setReason('');
      setIsSaving(false);
    }
  }, [isOpen, employee?.id, selectedDayStr]);

  if (!isOpen || !employee || !selectedDayStr) return null;

  const formattedDate = (() => {
    try {
      return format(parseISO(`${selectedDayStr}T12:00:00`), "dd 'de' MMMM 'de' yyyy (EEEE)", { locale: ptBR });
    } catch {
      return selectedDayStr;
    }
  })();

  const toggleKey = (key: string) => {
    setSelectedKeys(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async () => {
    if (selectedKeys.length === 0 || isSaving) return;
    setIsSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const trimmedReason = reason.trim();

      const updatedWorkDays: WorkDay[] = (employee.workDays || []).map(wd => {
        if (wd.date !== selectedDayStr || wd.isCancelled) return wd;
        const wdKey = wd.id || getWorkDayUniqueKey(wd.date, wd.type, wd.partyId);
        if (!selectedKeys.includes(wdKey)) return wd;

        return {
          ...wd,
          isCancelled: true,
          cancelledAt: nowIso,
          cancellationViewed: true,
          cancellationDismissed: false,
          cancellationIgnored: false,
          cancelledByAdmin: true,
          ...(trimmedReason ? { cancellationReason: trimmedReason } : {})
        };
      });

      await onConfirm(employee.id, updatedWorkDays);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-brand-card border-2 border-rose-500/50 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Ban size={20} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-black text-brand-text truncate">
                  Registrar Falta / Cancelamento
                </h3>
                <p className="text-[11px] text-rose-400 font-bold uppercase tracking-wider truncate">
                  {employee.artisticName || employee.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-bg/70 transition-colors shrink-0"
              aria-label="Fechar"
            >
              <X size={18} />
            </button>
          </div>

          {/* Date Pill */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-bg/70 border border-brand-border/70 text-xs text-brand-text font-semibold capitalize">
            <Calendar size={14} className="text-brand-primary shrink-0" />
            <span>{formattedDate}</span>
          </div>

          {/* Shift Selection */}
          <div className="space-y-2">
            <label className="block text-[11px] font-black text-brand-muted uppercase tracking-wider">
              {activeWorkDays.length > 1
                ? 'Selecione os turnos para registrar falta/cancelamento:'
                : 'Turno que será marcado como cancelado:'}
            </label>
            <div className="space-y-1.5">
              {activeWorkDays.map((wd, idx) => {
                const key = wd.id || getWorkDayUniqueKey(wd.date, wd.type, wd.partyId);
                const isSelected = selectedKeys.includes(key);
                const isParty = wd.type === 'party';
                const isColonia = isColoniaCcspWorkDay(wd);
                const partyName = wd.partyName || dayConfig?.parties?.find(p => p.id === wd.partyId)?.name || 'Festa';
                const lowerName = partyName.toLowerCase();
                const isCoord = lowerName.includes('coordena');
                const isOffice = lowerName.includes('escritório') || lowerName.includes('escritorio');
                const isJanitor = lowerName.includes('zeladoria');

                const label = !isParty
                  ? 'Diária CCSP'
                  : isColonia
                    ? partyName
                    : isCoord
                      ? 'Coordenação'
                      : isOffice
                        ? 'Escritório'
                        : isJanitor
                          ? 'Zeladoria'
                          : partyName === 'Festa'
                            ? 'Festa'
                            : `Festa: ${partyName}`;

                return (
                  <button
                    key={`${key}_${idx}`}
                    type="button"
                    onClick={() => toggleKey(key)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition-all',
                      isSelected
                        ? 'bg-rose-500/15 border-rose-500/60 text-brand-text shadow-xs'
                        : 'bg-brand-bg/50 border-brand-border text-brand-muted hover:border-gray-500'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isColonia ? (
                        <Sun size={14} className="text-amber-300 shrink-0" />
                      ) : isCoord ? (
                        <ShieldCheck size={14} className="text-cyan-300 shrink-0" />
                      ) : isOffice ? (
                        <Briefcase size={14} className="text-blue-300 shrink-0" />
                      ) : isJanitor ? (
                        <Wrench size={14} className="text-zinc-300 shrink-0" />
                      ) : isParty ? (
                        <Sparkles size={14} className="text-brand-party shrink-0" />
                      ) : (
                        <span className="text-xs shrink-0">🏢</span>
                      )}
                      <div className="min-w-0">
                        <span className="block text-xs font-bold truncate">{label}</span>
                        {wd.shift && (
                          <span className="block text-[10px] text-brand-muted truncate">{wd.shift}</span>
                        )}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                        isSelected
                          ? 'bg-rose-500 border-rose-500 text-white'
                          : 'border-gray-600 bg-brand-bg/60'
                      )}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Reason */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-black text-brand-muted uppercase tracking-wider">
              <FileText size={12} />
              <span>Motivo (opcional)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CANCEL_REASONS.map(chip => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setReason(chip)}
                  className={cn(
                    'text-[10px] font-bold px-2 py-1 rounded-lg border transition-colors',
                    reason === chip
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                      : 'bg-brand-bg/60 border-brand-border text-brand-muted hover:text-brand-text hover:border-gray-500'
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Faltou nos dias 28 e 29..."
              className="w-full bg-brand-bg border border-brand-border rounded-xl px-3 py-2 text-xs text-brand-text focus:outline-none focus:border-rose-500 transition-colors"
            />
          </div>

          {/* Info Note */}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200/90 flex items-start gap-2 leading-relaxed">
            <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              Esta ação remove o(s) turno(s) do pagamento e contabiliza oficialmente no{' '}
              <strong className="text-amber-300">Ranking de Desistências</strong>. Se precisar desfazer depois, basta usar{' '}
              <em>Reverter Cancelamento</em> em Métricas.
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-brand-bg/70 border-t border-brand-border flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-brand-muted hover:text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedKeys.length === 0 || isSaving}
            className="flex-1 py-2.5 px-4 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black rounded-xl text-xs transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
          >
            <Ban size={14} />
            <span>{isSaving ? 'Salvando...' : 'Confirmar Falta'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
