import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Check,
  RotateCcw,
  EyeOff,
  Plus,
  Calendar,
  Sparkles,
  User,
  Phone,
  Cake,
  Clock
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PartyDetails, RetentionFollowUpRecord, RetentionFollowUpStatus } from '../types';
import {
  buildRetentionWhatsAppMessage,
  findReturningPartyCandidates,
  ReturningClientCandidate
} from '../lib/partyRetention';
import { cn, formatCurrency, formatPhoneBR } from '../lib/utils';

interface PartyRetentionCardProps {
  allParties: PartyDetails[];
  followUps: Record<string, RetentionFollowUpRecord>;
  onUpdateFollowUp: (followupKey: string, status: RetentionFollowUpStatus) => Promise<void>;
  onCreatePartyFromCandidate: (prefill: Partial<PartyDetails>) => void;
}

const WINDOW_OPTIONS = [30, 45, 60, 90];

export default function PartyRetentionCard({
  allParties,
  followUps,
  onUpdateFollowUp,
  onCreatePartyFromCandidate
}: PartyRetentionCardProps) {
  const [windowDays, setWindowDays] = useState<number>(60);
  const [eventTypeFilter, setEventTypeFilter] = useState<'all' | 'birthdays'>('all');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'contacted' | 'dismissed' | 'all'>('pending');
  const [isExpanded, setIsExpanded] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const candidates = useMemo(
    () => findReturningPartyCandidates(allParties, followUps, windowDays, eventTypeFilter),
    [allParties, followUps, windowDays, eventTypeFilter]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let contacted = 0;
    let dismissed = 0;
    candidates.forEach(c => {
      if (c.status === 'contacted') contacted++;
      else if (c.status === 'dismissed') dismissed++;
      else pending++;
    });
    return { pending, contacted, dismissed, all: candidates.length };
  }, [candidates]);

  const visibleCandidates = useMemo(() => {
    if (statusFilter === 'all') return candidates;
    return candidates.filter(c => c.status === statusFilter);
  }, [candidates, statusFilter]);

  const handleStatusChange = async (candidate: ReturningClientCandidate, nextStatus: RetentionFollowUpStatus) => {
    setSavingKey(candidate.followupKey);
    try {
      await onUpdateFollowUp(candidate.followupKey, nextStatus);
    } finally {
      setSavingKey(null);
    }
  };

  const getCountdownBadge = (daysUntil: number) => {
    if (daysUntil === 0) {
      return (
        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 animate-pulse">
          É hoje!
        </span>
      );
    }
    if (daysUntil <= 15) {
      return (
        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
          <Clock size={10} />
          <span>Em {daysUntil} {daysUntil === 1 ? 'dia' : 'dias'}</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-1">
        <Clock size={10} />
        <span>Em {daysUntil} dias</span>
      </span>
    );
  };

  const formatShortAdmin = (emailOrName?: string) => {
    if (!emailOrName) return '';
    return emailOrName.includes('@') ? emailOrName.split('@')[0] : emailOrName;
  };

  return (
    <div className={cn(
      "rounded-2xl border overflow-hidden transition-colors",
      counts.pending > 0
        ? "bg-gradient-to-br from-amber-500/10 via-brand-card to-brand-card border-amber-500/30"
        : "bg-brand-card border-brand-border"
    )}>
      {/* Header */}
      <button
        type="button"
        onClick={() => setIsExpanded(prev => !prev)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-brand-bg/30 transition-colors"
      >
        <div className="flex items-center gap-2.5 text-left min-w-0">
          <div className={cn(
            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
            counts.pending > 0
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              : "bg-brand-bg text-brand-muted border border-brand-border"
          )}>
            <Bell size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-brand-text">
                Clientes para Retorno
              </span>
              {counts.pending > 0 ? (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  {counts.pending} {counts.pending === 1 ? 'aguardando contato' : 'aguardando contato'}
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                  Em dia
                </span>
              )}
              {counts.contacted > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/25">
                  {counts.contacted} {counts.contacted === 1 ? 'contatada' : 'contatadas'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-brand-muted truncate mt-0.5">
              Festas de ciclos anteriores que fazem aniversário nos próximos {windowDays} dias e ainda não fecharam este ano.
            </p>
          </div>
        </div>
        {isExpanded ? <ChevronUp size={16} className="text-brand-muted shrink-0" /> : <ChevronDown size={16} className="text-brand-muted shrink-0" />}
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 border-t border-brand-border/60 space-y-3.5">
          {/* Controls Strip */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {/* Status filter tabs */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5 md:pb-0">
              <button
                type="button"
                onClick={() => setStatusFilter('pending')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                  statusFilter === 'pending'
                    ? "bg-amber-400 text-slate-950"
                    : "bg-brand-bg text-brand-muted hover:text-brand-text"
                )}
              >
                Pendentes ({counts.pending})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('contacted')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                  statusFilter === 'contacted'
                    ? "bg-blue-500 text-white"
                    : "bg-brand-bg text-brand-muted hover:text-brand-text"
                )}
              >
                Já chamei ({counts.contacted})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('dismissed')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                  statusFilter === 'dismissed'
                    ? "bg-slate-600 text-white"
                    : "bg-brand-bg text-brand-muted hover:text-brand-text"
                )}
              >
                Ignorados ({counts.dismissed})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                  statusFilter === 'all'
                    ? "bg-brand-primary text-slate-950"
                    : "bg-brand-bg text-brand-muted hover:text-brand-text"
                )}
              >
                Todos ({counts.all})
              </button>
            </div>

            {/* Lead window + event type */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-brand-bg border border-brand-border rounded-lg p-0.5">
                {WINDOW_OPTIONS.map(days => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setWindowDays(days)}
                    className={cn(
                      "px-2 py-1 rounded-md text-[10px] font-black transition-all",
                      windowDays === days
                        ? "bg-brand-primary text-slate-950"
                        : "text-brand-muted hover:text-brand-text"
                    )}
                    title={`Mostrar aniversários nos próximos ${days} dias`}
                  >
                    {days}d
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-brand-bg border border-brand-border rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setEventTypeFilter('all')}
                  className={cn(
                    "px-2 py-1 rounded-md text-[10px] font-bold transition-all",
                    eventTypeFilter === 'all'
                      ? "bg-brand-party/25 text-brand-party"
                      : "text-brand-muted hover:text-brand-text"
                  )}
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setEventTypeFilter('birthdays')}
                  className={cn(
                    "px-2 py-1 rounded-md text-[10px] font-bold transition-all",
                    eventTypeFilter === 'birthdays'
                      ? "bg-brand-party/25 text-brand-party"
                      : "text-brand-muted hover:text-brand-text"
                  )}
                >
                  Aniversários
                </button>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {visibleCandidates.length === 0 ? (
            <div className="p-5 rounded-xl bg-brand-bg/40 border border-dashed border-brand-border text-center">
              <p className="text-xs font-bold text-brand-text">
                {candidates.length === 0
                  ? `Nenhum cliente de festas anteriores com aniversário nos próximos ${windowDays} dias sem reserva neste ano.`
                  : 'Nenhum cliente neste filtro de status.'}
              </p>
              <p className="text-[11px] text-brand-muted mt-1">
                {candidates.length === 0
                  ? 'Conforme festas passadas estiverem cadastradas na Central de Festas, os alertas aparecerão aqui automaticamente.'
                  : 'Troque o filtro acima para visualizar outros contatos.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleCandidates.map(candidate => {
                const { sourceParty, projectedDate, daysUntil, projectedAge, status, followupKey } = candidate;
                const cleanPhone = (sourceParty.contractorPhone || '').replace(/\D/g, '');
                const waMessage = buildRetentionWhatsAppMessage(candidate);
                const waUrl = cleanPhone.length >= 10
                  ? `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(waMessage)}`
                  : null;
                const isBusy = savingKey === followupKey;
                const contactLabel = (sourceParty.motherName || sourceParty.contractorName || '').trim() || 'Cliente';

                return (
                  <div
                    key={followupKey}
                    className={cn(
                      "rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-all",
                      status === 'contacted'
                        ? "bg-blue-500/10 border-blue-500/30"
                        : status === 'dismissed'
                          ? "bg-brand-bg/40 border-brand-border opacity-70"
                          : "bg-brand-bg/70 border-amber-500/25 hover:border-amber-400/50"
                    )}
                  >
                    <div className="space-y-2">
                      {/* Top pills */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        {getCountdownBadge(daysUntil)}
                        <span className="text-[10px] font-bold text-brand-muted flex items-center gap-1">
                          <Calendar size={10} />
                          <span>{format(parseISO(projectedDate), "dd 'de' MMM", { locale: ptBR })}</span>
                        </span>
                      </div>

                      {/* Title */}
                      <div>
                        {sourceParty.birthdayPersonName ? (
                          <h4 className="text-sm font-black text-brand-text flex items-center gap-1.5 leading-snug">
                            <Cake size={14} className="text-pink-400 shrink-0" />
                            <span className="truncate">
                              {sourceParty.birthdayPersonName}
                              {projectedAge ? ` faz ${projectedAge} anos` : ''}
                            </span>
                          </h4>
                        ) : (
                          <h4 className="text-sm font-black text-brand-text leading-snug truncate">
                            {sourceParty.name}
                          </h4>
                        )}

                        <p className="text-xs text-brand-muted flex items-center gap-1.5 mt-1 truncate">
                          <User size={12} className="text-brand-primary shrink-0" />
                          <span className="truncate">{contactLabel}</span>
                        </p>
                        {sourceParty.contractorPhone && (
                          <p className="text-[11px] text-brand-muted flex items-center gap-1.5 mt-0.5 font-mono">
                            <Phone size={11} className="text-emerald-400 shrink-0" />
                            <span>{formatPhoneBR(sourceParty.contractorPhone)}</span>
                          </p>
                        )}
                      </div>

                      {/* Last year summary (Admin-only) */}
                      <div className="p-2 rounded-lg bg-brand-card/70 border border-brand-border/70 text-[11px] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-brand-muted font-medium">
                            Última festa: {format(parseISO(sourceParty.date), 'dd/MM/yyyy')}
                          </span>
                          {sourceParty.totalPrice && sourceParty.totalPrice > 0 ? (
                            <span className="font-black text-emerald-400 shrink-0">
                              {formatCurrency(sourceParty.totalPrice)}
                            </span>
                          ) : null}
                        </div>
                        {sourceParty.services && sourceParty.services.length > 0 && (
                          <p className="text-[10px] text-brand-muted flex items-start gap-1 leading-tight">
                            <Sparkles size={10} className="text-brand-party shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{sourceParty.services.join(', ')}</span>
                          </p>
                        )}
                        {sourceParty.theme && (
                          <p className="text-[10px] text-brand-muted truncate">
                            Tema anterior: <span className="text-brand-text font-semibold">{sourceParty.theme}</span>
                          </p>
                        )}
                      </div>

                      {/* Contact status info */}
                      {status !== 'pending' && candidate.updatedAt && (
                        <p className={cn(
                          "text-[10px] font-bold",
                          status === 'contacted' ? "text-blue-300" : "text-slate-400"
                        )}>
                          {status === 'contacted' ? '✓ Contatada' : 'Ignorado neste ano'}
                          {candidate.updatedBy ? ` por ${formatShortAdmin(candidate.updatedBy)}` : ''}
                          {' • '}
                          {format(parseISO(candidate.updatedAt), 'dd/MM')}
                        </p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col gap-1.5 pt-2 border-t border-brand-border/50">
                      <div className="grid grid-cols-2 gap-1.5">
                        {waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 text-[11px] font-black flex items-center justify-center gap-1 transition-all"
                            title="Abrir WhatsApp com mensagem pronta personalizada"
                          >
                            <MessageCircle size={13} />
                            <span>WhatsApp</span>
                          </a>
                        ) : (
                          <span
                            className="px-2.5 py-2 rounded-lg bg-brand-bg border border-brand-border text-brand-muted text-[10px] font-bold flex items-center justify-center"
                            title="Sem telefone cadastrado na festa anterior"
                          >
                            Sem telefone
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onCreatePartyFromCandidate(candidate.prefillData)}
                          className="px-2.5 py-2 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 transition-all"
                          title="Abrir cadastro de nova festa já preenchido com os dados desta cliente"
                        >
                          <Plus size={13} />
                          <span>Nova Festa</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {status !== 'contacted' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(candidate, 'contacted')}
                            className="flex-1 px-2 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500 text-blue-300 hover:text-white border border-blue-500/30 text-[10px] font-black flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                          >
                            <Check size={12} />
                            <span>Marcar "Já chamei"</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(candidate, 'pending')}
                            className="flex-1 px-2 py-1.5 rounded-lg bg-brand-card hover:bg-slate-700 text-brand-muted hover:text-white border border-brand-border text-[10px] font-bold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                          >
                            <RotateCcw size={11} />
                            <span>Voltar p/ pendente</span>
                          </button>
                        )}

                        {status !== 'dismissed' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(candidate, 'dismissed')}
                            className="px-2 py-1.5 rounded-lg bg-brand-card hover:bg-slate-700 text-brand-muted hover:text-white border border-brand-border text-[10px] font-bold flex items-center justify-center transition-all disabled:opacity-50"
                            title="Ignorar alerta deste cliente neste ano"
                          >
                            <EyeOff size={12} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(candidate, 'pending')}
                            className="px-2 py-1.5 rounded-lg bg-brand-card hover:bg-slate-700 text-brand-muted hover:text-white border border-brand-border text-[10px] font-bold flex items-center justify-center transition-all disabled:opacity-50"
                            title="Restaurar alerta"
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
