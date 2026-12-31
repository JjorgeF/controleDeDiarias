import React, { useState, useMemo } from 'react';
import { 
  PartyPopper, 
  Plus, 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  CheckSquare, 
  CalendarPlus, 
  MessageCircle, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Users, 
  Edit3, 
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Baby,
  CreditCard,
  Check,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  X,
  LogOut
} from 'lucide-react';
import { 
  format, 
  parseISO, 
  addMonths, 
  subMonths, 
  isSameMonth, 
  differenceInCalendarDays, 
  isToday,
  isTomorrow
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PartyDetails, DayConfig, Employee, RetentionFollowUpRecord, RetentionFollowUpStatus } from '../types';
import { buildGoogleCalendarUrl, buildWhatsAppBriefing, getAssignedEmployeesWithEmail } from '../lib/googleCalendarHelper';
import {
  CalendarAuthError,
  CalendarSyncResult,
  clearCalendarAccessToken,
  connectGoogleCalendar,
  deletePartyFromGoogleCalendar,
  hasCalendarAccessToken,
  upsertPartyInGoogleCalendar
} from '../lib/googleCalendarSync';
import PartyModal from './PartyModal';
import PartyRetentionCard from './PartyRetentionCard';
import { cn, formatCurrency, formatPhoneBR } from '../lib/utils';

interface PartyManagementViewProps {
  parties: PartyDetails[];
  dayConfigs: Record<string, DayConfig>;
  employees: Employee[];
  currentMonth: Date;
  setCurrentMonth: (date: Date) => void;
  onSaveParty: (party: PartyDetails, assignedEmployeeIds?: string[]) => Promise<void>;
  onDeleteParty: (partyId: string, date: string) => Promise<void>;
  availableServices?: string[];
  onUpdateServicesCatalog?: (services: string[]) => Promise<void>;
  retentionFollowUps?: Record<string, RetentionFollowUpRecord>;
  onUpdateRetentionFollowUp?: (followupKey: string, status: RetentionFollowUpStatus) => Promise<void>;
}

const getPaymentSummary = (party: PartyDetails) => {
  const installments = party.installments || [];
  const totalContract = party.totalPrice !== undefined && party.totalPrice !== null ? Number(party.totalPrice) : 0;
  const installmentsTotal = installments.reduce((acc, i) => acc + (Number(i.amount) || 0), 0);
  const effectiveTotal = totalContract > 0 ? totalContract : installmentsTotal;
  const paidAmount = installments.filter(i => i.isPaid).reduce((acc, i) => acc + (Number(i.amount) || 0), 0);
  const paidCount = installments.filter(i => i.isPaid).length;
  const totalCount = installments.length;
  const pendingAmount = Math.max(0, effectiveTotal - paidAmount);
  const isFullyPaid = effectiveTotal > 0 && (totalCount > 0 ? paidCount === totalCount && pendingAmount <= 0.05 : false);
  const isPartiallyPaid = paidAmount > 0 && !isFullyPaid;
  const hasPendingPayment = (totalCount > 0 && paidCount < totalCount) || (effectiveTotal > 0 && !isFullyPaid);

  return {
    effectiveTotal,
    paidAmount,
    pendingAmount,
    paidCount,
    totalCount,
    isFullyPaid,
    isPartiallyPaid,
    hasPendingPayment
  };
};

export default function PartyManagementView({
  parties,
  dayConfigs,
  employees,
  currentMonth,
  setCurrentMonth,
  onSaveParty,
  onDeleteParty,
  availableServices,
  onUpdateServicesCatalog,
  retentionFollowUps = {},
  onUpdateRetentionFollowUp
}: PartyManagementViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'upcoming' | 'missing_team' | 'pending_checklist' | 'pending_payment'>('all');
  const [selectedParty, setSelectedParty] = useState<PartyDetails | null>(null);
  const [prefillParty, setPrefillParty] = useState<Partial<PartyDetails> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedPartyId, setCopiedPartyId] = useState<string | null>(null);
  const [showSalesChart, setShowSalesChart] = useState(true);
  const [isCalendarConnected, setIsCalendarConnected] = useState<boolean>(() => hasCalendarAccessToken());
  const [isConnectingCalendar, setIsConnectingCalendar] = useState(false);
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [bulkSyncConfirmOpen, setBulkSyncConfirmOpen] = useState(false);
  const [calendarNotice, setCalendarNotice] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);

  // Synthesize unified parties list from both party_events collection and dayConfigs
  const allUnifiedParties = useMemo(() => {
    const map = new Map<string, PartyDetails>();

    parties.forEach(p => {
      const key = `${p.date}_${p.partyId || p.id}`;
      map.set(key, p);
    });

    Object.entries(dayConfigs).forEach(([dateStr, config]) => {
      const partyList = config.parties && config.parties.length > 0
        ? config.parties
        : (config.isParty ? [{ id: 'default_party', name: 'Festa', time: config.partyTime }] : []);

      partyList.forEach(p => {
        const key = `${dateStr}_${p.id}`;
        if (!map.has(key)) {
          const assignedEmps = employees.filter(emp => 
            emp.workDays?.some(d => d.date === dateStr && d.type === 'party' && (d.partyId === p.id || d.partyName === p.name))
          ).map(e => e.id);

          map.set(key, {
            id: key,
            partyId: p.id,
            date: dateStr,
            name: p.name || 'Festa',
            time: p.time || config.partyTime || '14:00',
            location: 'CCSP',
            eventType: 'Aniversário Infantil',
            assignedEmployeeIds: assignedEmps,
            services: ['Recreação Completa'],
            checklist: []
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      const dateA = a.date + (a.time || '00:00');
      const dateB = b.date + (b.time || '00:00');
      return dateA.localeCompare(dateB);
    });
  }, [parties, dayConfigs, employees]);

  // Filter parties by month and search
  const filteredParties = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const today = new Date();

    return allUnifiedParties.filter(party => {
      let partyDate: Date;
      try {
        partyDate = parseISO(party.date);
      } catch {
        return false;
      }

      const inSelectedMonth = isSameMonth(partyDate, currentMonth);
      if (!inSelectedMonth && filterType !== 'upcoming') return false;

      if (filterType === 'upcoming') {
        const daysDiff = differenceInCalendarDays(partyDate, today);
        if (daysDiff < 0) return false;
      } else if (filterType === 'missing_team') {
        const assigned = party.assignedEmployeeIds || [];
        if (assigned.length > 0) return false;
      } else if (filterType === 'pending_checklist') {
        const list = party.checklist || [];
        const hasUnchecked = list.length === 0 || list.some(i => !i.checked);
        if (!hasUnchecked) return false;
      } else if (filterType === 'pending_payment') {
        const payment = getPaymentSummary(party);
        if (!payment.hasPendingPayment) return false;
      }

      if (query) {
        const matchName = (party.name || '').toLowerCase().includes(query);
        const matchContractor = (party.contractorName || '').toLowerCase().includes(query);
        const matchDoc = (party.contractorDocument || '').toLowerCase().includes(query);
        const matchMother = (party.motherName || '').toLowerCase().includes(query);
        const matchLocation = (party.location || '').toLowerCase().includes(query);
        const matchBirthday = (party.birthdayPersonName || '').toLowerCase().includes(query);
        const matchTheme = (party.theme || '').toLowerCase().includes(query);
        const matchServices = (party.services || []).some(s => s.toLowerCase().includes(query));
        return matchName || matchContractor || matchDoc || matchMother || matchLocation || matchBirthday || matchTheme || matchServices;
      }

      return true;
    });
  }, [allUnifiedParties, currentMonth, searchQuery, filterType]);

  // Parties happening in the selected month (by event date)
  const monthParties = useMemo(() => {
    return allUnifiedParties.filter(p => {
      try {
        return isSameMonth(parseISO(p.date), currentMonth);
      } catch {
        return false;
      }
    });
  }, [allUnifiedParties, currentMonth]);

  // Sales closed in the selected month (by saleDate — independent of event date)
  const monthSales = useMemo(() => {
    return allUnifiedParties.filter(p => {
      if (!p.saleDate) return false;
      try {
        return isSameMonth(parseISO(p.saleDate), currentMonth);
      } catch {
        return false;
      }
    });
  }, [allUnifiedParties, currentMonth]);

  // Last 6 months sales series based strictly on saleDate
  const salesByMonthSeries = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, idx) => subMonths(currentMonth, 5 - idx));
    return months.map(m => {
      const closed = allUnifiedParties.filter(p => {
        if (!p.saleDate) return false;
        try {
          return isSameMonth(parseISO(p.saleDate), m);
        } catch {
          return false;
        }
      });
      const revenue = closed.reduce((acc, p) => acc + (Number(p.totalPrice) || 0), 0);
      return {
        month: m,
        key: format(m, 'yyyy-MM'),
        label: format(m, 'MMM/yy', { locale: ptBR }),
        count: closed.length,
        revenue,
        isCurrent: isSameMonth(m, currentMonth)
      };
    });
  }, [allUnifiedParties, currentMonth]);

  const maxSalesCount = Math.max(1, ...salesByMonthSeries.map(s => s.count));
  const totalPartiesWithoutSaleDate = useMemo(
    () => allUnifiedParties.filter(p => !p.saleDate).length,
    [allUnifiedParties]
  );

  const stats = useMemo(() => {
    const total = monthParties.length;
    const missingTeam = monthParties.filter(p => !p.assignedEmployeeIds || p.assignedEmployeeIds.length === 0).length;
    const completedChecklists = monthParties.filter(p => p.checklist && p.checklist.length > 0 && p.checklist.every(i => i.checked)).length;
    const salesCount = monthSales.length;
    const salesRevenue = monthSales.reduce((acc, p) => acc + (Number(p.totalPrice) || 0), 0);
    const pendingReceivable = monthParties.reduce((acc, p) => acc + getPaymentSummary(p).pendingAmount, 0);
    const receivedMonth = monthParties.reduce((acc, p) => acc + getPaymentSummary(p).paidAmount, 0);
    
    const today = new Date();
    const upcoming = allUnifiedParties.find(p => {
      try {
        return differenceInCalendarDays(parseISO(p.date), today) >= 0;
      } catch {
        return false;
      }
    });

    return {
      total,
      missingTeam,
      completedChecklists,
      salesCount,
      salesRevenue,
      pendingReceivable,
      receivedMonth,
      nextUpcoming: upcoming
    };
  }, [monthParties, monthSales, allUnifiedParties]);

  const handleCopyWhatsApp = (party: PartyDetails) => {
    const assignedEmps = employees.filter(e => (party.assignedEmployeeIds || []).includes(e.id));
    const text = buildWhatsAppBriefing(party, assignedEmps);
    navigator.clipboard.writeText(text);
    setCopiedPartyId(party.id);
    setTimeout(() => setCopiedPartyId(null), 2500);
  };

  const getRelativeDayBadge = (dateStr: string) => {
    try {
      const partyDate = parseISO(dateStr);
      if (isToday(partyDate)) {
        return <span className="bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider animate-pulse">Hoje</span>;
      }
      if (isTomorrow(partyDate)) {
        return <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider">Amanhã</span>;
      }
      const daysDiff = differenceInCalendarDays(partyDate, new Date());
      if (daysDiff > 0 && daysDiff <= 7) {
        return <span className="bg-brand-party/20 text-brand-party border border-brand-party/30 px-2 py-0.5 rounded-md text-[10px] font-bold">Em {daysDiff} dias</span>;
      }
      if (daysDiff < 0) {
        return <span className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md text-[10px] font-bold">Realizado</span>;
      }
      return null;
    } catch {
      return null;
    }
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* Top Banner & Statistics */}
      <div className="bg-gradient-to-br from-brand-party/40 via-brand-card to-brand-card border border-brand-party/30 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-party/20 border border-brand-party/40 flex items-center justify-center text-brand-party shrink-0 shadow-lg">
              <PartyPopper size={28} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-brand-text flex items-center gap-2 flex-wrap">
                <span>Central de Festas & Eventos</span>
                <span className="text-xs px-2.5 py-0.5 bg-brand-party/20 text-brand-party border border-brand-party/40 rounded-full font-extrabold">
                  {monthParties.length} {monthParties.length === 1 ? 'evento' : 'eventos'}
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-brand-muted mt-0.5">
                Cadastro confidencial de clientes, vendas, parcelamentos, serviços e equipe escalada.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedParty(null);
              setPrefillParty(null);
              setIsModalOpen(true);
            }}
            className="w-full sm:w-auto px-5 py-3 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 font-black rounded-xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 shrink-0 group"
          >
            <Plus size={18} className="group-hover:rotate-90 transition-transform duration-200" />
            <span>Cadastrar Nova Festa</span>
          </button>
        </div>

        {/* Quick KPI Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-6 pt-4 border-t border-brand-border/60">
          <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl">
            <p className="text-[11px] font-bold text-brand-muted capitalize">Eventos ({format(currentMonth, 'MMMM', { locale: ptBR })})</p>
            <p className="text-xl font-black text-brand-text mt-0.5">{stats.total}</p>
            <p className="text-[10px] text-brand-muted mt-0.5">Por data da festa</p>
          </div>

          <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl">
            <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1 capitalize">
              <TrendingUp size={12} />
              <span>Vendas ({format(currentMonth, 'MMMM', { locale: ptBR })})</span>
            </p>
            <p className="text-xl font-black text-emerald-400 mt-0.5">
              {stats.salesCount} <span className="text-xs font-bold text-emerald-300/80">{stats.salesCount === 1 ? 'venda' : 'vendas'}</span>
            </p>
            <p className="text-[10px] text-emerald-300/90 font-bold mt-0.5">
              {stats.salesRevenue > 0 ? formatCurrency(stats.salesRevenue) : 'Por data da venda'}
            </p>
          </div>

          <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl">
            <p className="text-[11px] font-bold text-brand-muted">A Receber (Eventos)</p>
            <p className={cn("text-base sm:text-lg font-black mt-0.5", stats.pendingReceivable > 0 ? "text-amber-400" : "text-emerald-400")}>
              {formatCurrency(stats.pendingReceivable)}
            </p>
            <p className="text-[10px] text-emerald-400/80 mt-0.5">
              Recebido: {formatCurrency(stats.receivedMonth)}
            </p>
          </div>

          <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl">
            <p className="text-[11px] font-bold text-brand-muted">Sem Equipe Definida</p>
            <p className={cn("text-xl font-black mt-0.5", stats.missingTeam > 0 ? "text-amber-400" : "text-emerald-400")}>
              {stats.missingTeam}
            </p>
            <p className="text-[10px] text-brand-muted mt-0.5">
              Checklists: {stats.completedChecklists}/{stats.total}
            </p>
          </div>

          <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl col-span-2 lg:col-span-1">
            <p className="text-[11px] font-bold text-brand-muted">Próxima Festa</p>
            <p className="text-xs font-black text-brand-party mt-1 truncate">
              {stats.nextUpcoming 
                ? `${format(parseISO(stats.nextUpcoming.date), 'dd/MM')} - ${stats.nextUpcoming.name}`
                : 'Nenhuma agendada'}
            </p>
          </div>
        </div>
      </div>

      {/* Google Calendar Automatic Sync Bar */}
      {(() => {
        const unsyncedMonthParties = monthParties.filter(p => !p.googleCalendarEventId);
        const syncedMonthCount = monthParties.length - unsyncedMonthParties.length;

        const handleConnectCalendar = async (): Promise<boolean> => {
          setIsConnectingCalendar(true);
          setCalendarNotice(null);
          try {
            await connectGoogleCalendar();
            setIsCalendarConnected(true);
            setCalendarNotice({
              type: 'success',
              message: 'Google Agenda conectado! Novas festas e edições confirmadas serão sincronizadas automaticamente (sem valores ou contato do cliente).'
            });
            return true;
          } catch (err: any) {
            setIsCalendarConnected(false);
            setCalendarNotice({
              type: 'warning',
              message: err?.message || 'Não foi possível conectar ao Google Agenda.'
            });
            return false;
          } finally {
            setIsConnectingCalendar(false);
          }
        };

        const handleDisconnectCalendar = () => {
          clearCalendarAccessToken();
          setIsCalendarConnected(false);
          setCalendarNotice({
            type: 'warning',
            message: 'Google Agenda desconectado. Os eventos já salvos continuam intactos no app e na sua agenda.'
          });
        };

        const handleConfirmBulkSync = async () => {
          setIsBulkSyncing(true);
          setCalendarNotice(null);
          let syncedOk = 0;
          let failedCount = 0;

          for (const p of unsyncedMonthParties) {
            try {
              const assignedEmps = employees.filter(e => (p.assignedEmployeeIds || []).includes(e.id));
              const res = await upsertPartyInGoogleCalendar(p, assignedEmps);
              await onSaveParty(
                {
                  ...p,
                  googleCalendarEventId: res.eventId,
                  googleCalendarEventUrl: res.htmlLink,
                  googleCalendarLastSyncedAt: res.syncedAt
                },
                p.assignedEmployeeIds || []
              );
              syncedOk++;
            } catch (err: any) {
              if (err instanceof CalendarAuthError && (err.code === 'SESSION_EXPIRED' || err.code === 'NOT_CONNECTED')) {
                setIsCalendarConnected(false);
                setCalendarNotice({ type: 'error', message: err.message });
                setIsBulkSyncing(false);
                setBulkSyncConfirmOpen(false);
                return;
              }
              console.error('Erro ao sincronizar festa em lote:', p.name, err);
              failedCount++;
            }
          }

          setIsBulkSyncing(false);
          setBulkSyncConfirmOpen(false);
          if (failedCount === 0) {
            setCalendarNotice({
              type: 'success',
              message: `${syncedOk} ${syncedOk === 1 ? 'evento sincronizado' : 'eventos sincronizados'} com o Google Agenda!`
            });
          } else {
            setCalendarNotice({
              type: 'warning',
              message: `${syncedOk} sincronizado(s) e ${failedCount} com erro. Verifique sua conexão e tente novamente.`
            });
          }
        };

        return (
          <div className="space-y-2.5">
            <div className={cn(
              "rounded-2xl border p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
              isCalendarConnected
                ? "bg-blue-500/10 border-blue-500/30"
                : "bg-brand-card border-brand-border"
            )}>
              <div className="flex items-start sm:items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                  isCalendarConnected ? "bg-blue-500/20 text-blue-300" : "bg-brand-bg text-brand-muted border border-brand-border"
                )}>
                  <CalendarPlus size={20} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-black text-brand-text flex items-center gap-2 flex-wrap">
                    <span>Sincronização com Google Agenda</span>
                    {isCalendarConnected ? (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Conectado • {syncedMonthCount}/{monthParties.length} no mês
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        Desconectado
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-brand-muted mt-0.5">
                    {isCalendarConnected
                      ? 'Cria e atualiza eventos automaticamente (com confirmação), sem enviar valores, CPF/RG, telefone ou e-mail do cliente.'
                      : 'Conecte sua conta Google para criar, atualizar e remover festas automaticamente na agenda (sem valores ou dados confidenciais).'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {!isCalendarConnected ? (
                  <button
                    type="button"
                    onClick={handleConnectCalendar}
                    disabled={isConnectingCalendar}
                    className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2.5 shadow-sm transition-all disabled:opacity-60"
                  >
                    <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                    <span>{isConnectingCalendar ? 'Conectando...' : 'Conectar Google Agenda'}</span>
                  </button>
                ) : (
                  <>
                    {unsyncedMonthParties.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBulkSyncConfirmOpen(true)}
                        disabled={isBulkSyncing}
                        className="px-3.5 py-2 bg-blue-500 hover:bg-blue-400 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-60"
                      >
                        <RefreshCw size={13} className={isBulkSyncing ? 'animate-spin' : ''} />
                        <span>Sincronizar Pendentes ({unsyncedMonthParties.length})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDisconnectCalendar}
                      className="px-3 py-2 bg-brand-bg hover:bg-slate-800 text-brand-muted hover:text-white border border-brand-border rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                      title="Desconectar sessão do Google Agenda"
                    >
                      <LogOut size={13} />
                      <span>Desconectar</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {calendarNotice && (
              <div className={cn(
                "rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2",
                calendarNotice.type === 'success'
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                  : calendarNotice.type === 'error'
                    ? "bg-red-500/15 border-red-500/30 text-red-300"
                    : "bg-amber-500/15 border-amber-500/30 text-amber-200"
              )}>
                <span className="flex items-center gap-2">
                  {calendarNotice.type === 'success' ? <Check size={14} className="shrink-0" /> : <AlertTriangle size={14} className="shrink-0" />}
                  <span>{calendarNotice.message}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {!isCalendarConnected && calendarNotice.type === 'error' && (
                    <button
                      type="button"
                      onClick={handleConnectCalendar}
                      className="underline text-white hover:text-blue-200"
                    >
                      Reconectar
                    </button>
                  )}
                  <button type="button" onClick={() => setCalendarNotice(null)} className="opacity-70 hover:opacity-100">
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Explicit Confirmation Modal for Bulk Sync */}
            {bulkSyncConfirmOpen && (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                <div className="bg-brand-card border border-brand-border rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
                      <CalendarPlus size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-brand-text">
                        Sincronizar {unsyncedMonthParties.length} {unsyncedMonthParties.length === 1 ? 'festa' : 'festas'} no Google Agenda?
                      </h3>
                      <p className="text-xs text-brand-muted mt-1">
                        Os seguintes eventos serão criados na sua agenda principal com convite para a equipe escalada:
                      </p>
                    </div>
                  </div>

                  <ul className="max-h-40 overflow-y-auto space-y-1.5 bg-brand-bg/60 border border-brand-border rounded-xl p-3 text-xs text-brand-text">
                    {unsyncedMonthParties.map(p => (
                      <li key={p.id} className="flex items-center justify-between gap-2">
                        <span className="font-bold truncate">{p.name}</span>
                        <span className="text-brand-muted shrink-0 font-mono">
                          {format(parseISO(p.date), 'dd/MM')}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="text-[11px] text-emerald-300 font-bold">
                    Regra de privacidade ativa: valores, CPF/RG, telefone e e-mail do cliente não serão enviados.
                  </p>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBulkSyncing}
                      onClick={() => setBulkSyncConfirmOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={isBulkSyncing}
                      onClick={handleConfirmBulkSync}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-blue-500 hover:bg-blue-400 text-white flex items-center gap-1.5"
                    >
                      <Check size={14} />
                      <span>{isBulkSyncing ? 'Sincronizando...' : 'Confirmar e Sincronizar'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Returning Clients Alert Card (default 60-day window) */}
      <PartyRetentionCard
        allParties={allUnifiedParties}
        followUps={retentionFollowUps}
        onUpdateFollowUp={async (key, status) => {
          if (onUpdateRetentionFollowUp) {
            await onUpdateRetentionFollowUp(key, status);
          }
        }}
        onCreatePartyFromCandidate={(prefill) => {
          setSelectedParty(null);
          setPrefillParty(prefill);
          setIsModalOpen(true);
        }}
      />

      {/* Commercial Performance: Sales Counter by Sale Date (Last 6 Months) */}
      <div className="bg-brand-card border border-brand-border rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSalesChart(prev => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 hover:bg-brand-bg/40 transition-colors"
        >
          <div className="flex items-center gap-2 text-left">
            <TrendingUp size={16} className="text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black text-brand-text">
              Contador de Vendas por Mês <span className="font-medium text-brand-muted">(baseado na Data da Venda)</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {totalPartiesWithoutSaleDate > 0 && (
              <span className="hidden sm:inline text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                {totalPartiesWithoutSaleDate} {totalPartiesWithoutSaleDate === 1 ? 'evento sem data de venda' : 'eventos sem data de venda'}
              </span>
            )}
            {showSalesChart ? <ChevronUp size={16} className="text-brand-muted" /> : <ChevronDown size={16} className="text-brand-muted" />}
          </div>
        </button>

        {showSalesChart && (
          <div className="px-4 pb-4 pt-2 border-t border-brand-border/60">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {salesByMonthSeries.map(item => {
                const heightPct = item.count > 0 ? Math.max(18, Math.round((item.count / maxSalesCount) * 100)) : 6;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCurrentMonth(item.month)}
                    className={cn(
                      "flex flex-col items-center p-2.5 rounded-xl border transition-all text-center",
                      item.isCurrent
                        ? "bg-emerald-500/15 border-emerald-500/40"
                        : "bg-brand-bg/40 border-brand-border hover:border-brand-primary/30"
                    )}
                    title={`Ver ${item.label}: ${item.count} venda(s) • ${formatCurrency(item.revenue)}`}
                  >
                    <span className={cn("text-sm font-black", item.count > 0 ? "text-emerald-400" : "text-brand-muted")}>
                      {item.count}
                    </span>
                    <div className="w-full h-14 flex items-end justify-center my-1.5">
                      <div
                        className={cn(
                          "w-full max-w-[32px] rounded-t-md transition-all",
                          item.count > 0
                            ? item.isCurrent ? "bg-emerald-400" : "bg-emerald-500/60"
                            : "bg-brand-border/60"
                        )}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className={cn("text-[11px] font-bold capitalize", item.isCurrent ? "text-brand-text" : "text-brand-muted")}>
                      {item.label}
                    </span>
                    <span className="text-[10px] text-brand-muted font-mono truncate max-w-full">
                      {item.revenue > 0 ? formatCurrency(item.revenue).replace(',00', '') : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Month Navigator, Search and Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-brand-card p-3 sm:p-4 rounded-2xl border border-brand-border">
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <button
            type="button"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 text-brand-muted hover:text-brand-text hover:bg-brand-bg rounded-xl border border-brand-border transition-colors"
            title="Mês Anterior"
          >
            <ChevronLeft size={18} />
          </button>
          
          <div className="flex items-center gap-2 px-3 py-1.5 bg-brand-bg rounded-xl border border-brand-border">
            <CalendarIcon size={16} className="text-brand-primary" />
            <span className="text-sm font-extrabold text-brand-text capitalize">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 text-brand-muted hover:text-brand-text hover:bg-brand-bg rounded-xl border border-brand-border transition-colors"
            title="Próximo Mês"
          >
            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            onClick={() => setCurrentMonth(new Date())}
            className="text-xs font-bold text-brand-primary hover:underline px-2"
          >
            Mês Atual
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={16} />
            <input
              type="text"
              placeholder="Buscar festa, cliente, CPF/RG, mãe, local ou serviço..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-brand-bg border border-brand-border rounded-xl py-2 pl-9 pr-3 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                filterType === 'all' ? "bg-brand-primary text-slate-950" : "bg-brand-bg text-brand-muted hover:text-brand-text"
              )}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('upcoming')}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                filterType === 'upcoming' ? "bg-brand-primary text-slate-950" : "bg-brand-bg text-brand-muted hover:text-brand-text"
              )}
            >
              Próximos
            </button>
            <button
              type="button"
              onClick={() => setFilterType('pending_payment')}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                filterType === 'pending_payment' ? "bg-amber-400 text-slate-950" : "bg-brand-bg text-brand-muted hover:text-brand-text"
              )}
            >
              Pgto Pendente
            </button>
            <button
              type="button"
              onClick={() => setFilterType('missing_team')}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                filterType === 'missing_team' ? "bg-brand-primary text-slate-950" : "bg-brand-bg text-brand-muted hover:text-brand-text"
              )}
            >
              Sem Equipe
            </button>
            <button
              type="button"
              onClick={() => setFilterType('pending_checklist')}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                filterType === 'pending_checklist' ? "bg-brand-primary text-slate-950" : "bg-brand-bg text-brand-muted hover:text-brand-text"
              )}
            >
              Checklist
            </button>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      {filteredParties.length === 0 ? (
        <div className="bg-brand-card border border-brand-border rounded-2xl p-12 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-party/10 border border-brand-party/20 flex items-center justify-center text-brand-party mb-4">
            <PartyPopper size={32} />
          </div>
          <h3 className="text-lg font-bold text-brand-text mb-1">Nenhum evento encontrado</h3>
          <p className="text-xs sm:text-sm text-brand-muted max-w-md mb-6">
            Não há festas cadastradas para o período selecionado ou com os filtros atuais.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedParty(null);
              setPrefillParty(null);
              setIsModalOpen(true);
            }}
            className="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 font-black rounded-xl text-xs sm:text-sm transition-all flex items-center gap-2 shadow-md"
          >
            <Plus size={16} />
            <span>Cadastrar Primeira Festa</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredParties.map((party) => {
            const assignedEmps = employees.filter(e => (party.assignedEmployeeIds || []).includes(e.id));
            const checklistItems = party.checklist || [];
            const completedCount = checklistItems.filter(i => i.checked).length;
            const hasChecklist = checklistItems.length > 0;
            const isChecklistComplete = hasChecklist && completedCount === checklistItems.length;
            const googleCalUrl = buildGoogleCalendarUrl(party, assignedEmps, false);
            const payment = getPaymentSummary(party);
            const cleanPhone = (party.contractorPhone || '').replace(/\D/g, '');

            return (
              <div 
                key={party.id}
                className="bg-brand-card border border-brand-border hover:border-brand-party/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 shadow-md group relative hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-brand-party bg-brand-party/15 border border-brand-party/30 px-2 py-0.5 rounded-lg">
                        {party.eventType || 'Festa'}
                      </span>
                      {getRelativeDayBadge(party.date)}
                      {party.childrenCount && party.childrenCount > 0 ? (
                        <span className="text-[10px] font-bold text-sky-300 bg-sky-500/10 border border-sky-500/20 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                          <Baby size={11} />
                          <span>{party.childrenCount}</span>
                        </span>
                      ) : null}
                      {party.googleCalendarEventId && (
                        <span
                          className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-md flex items-center gap-1"
                          title="Sincronizado automaticamente com Google Agenda"
                        >
                          <Check size={10} />
                          <span>Agenda</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-brand-text group-hover:text-brand-party transition-colors leading-tight">
                    {party.name}
                  </h3>

                  {(party.birthdayPersonName || party.theme) && (
                    <div className="flex items-center gap-2 text-xs text-brand-muted mt-1 flex-wrap font-medium">
                      {party.birthdayPersonName && (
                        <span>🎂 {party.birthdayPersonName} {party.birthdayPersonAge ? `(${party.birthdayPersonAge}a)` : ''}</span>
                      )}
                      {party.theme && <span>🎨 {party.theme}</span>}
                    </div>
                  )}

                  <div className="space-y-1.5 mt-3 pt-3 border-t border-brand-border/60 text-xs">
                    <div className="flex items-center gap-2 text-brand-text font-bold">
                      <CalendarIcon size={14} className="text-brand-primary shrink-0" />
                      <span>{format(parseISO(party.date), "EEEE, dd/MM/yyyy", { locale: ptBR })}</span>
                    </div>

                    <div className="flex items-center gap-2 text-brand-muted">
                      <Clock size={14} className="text-brand-party shrink-0" />
                      <span>{party.time || '14:00'}{party.endTime ? ` às ${party.endTime}` : ''} {party.setupTime ? `(chegada ${party.setupTime})` : ''}</span>
                    </div>

                    <div className="flex items-center gap-2 text-brand-muted">
                      <MapPin size={14} className="text-red-400 shrink-0" />
                      <span className="truncate">{party.location || 'CCSP'}</span>
                    </div>
                  </div>

                  {/* Financial Preview (Admin only) */}
                  {(payment.effectiveTotal > 0 || party.saleDate) && (
                    <div className="mt-3 p-2.5 bg-brand-bg/50 rounded-xl border border-brand-border text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-brand-text flex items-center gap-1.5">
                          <CreditCard size={12} className="text-emerald-400 shrink-0" />
                          <span>{payment.effectiveTotal > 0 ? formatCurrency(payment.effectiveTotal) : 'Valor a definir'}</span>
                        </span>

                        {payment.effectiveTotal > 0 && (
                          <span className={cn(
                            "text-[10px] font-black px-1.5 py-0.5 rounded-md",
                            payment.isFullyPaid
                              ? "bg-emerald-500/20 text-emerald-300"
                              : payment.isPartiallyPaid
                                ? "bg-sky-500/20 text-sky-300"
                                : "bg-amber-500/20 text-amber-300"
                          )}>
                            {payment.isFullyPaid
                              ? 'PAGO'
                              : payment.isPartiallyPaid
                                ? `PARCIAL ${payment.totalCount > 0 ? `(${payment.paidCount}/${payment.totalCount})` : ''}`
                                : `PENDENTE ${payment.totalCount > 0 ? `(0/${payment.totalCount})` : ''}`}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-brand-muted">
                        <span>
                          {party.saleDate ? `Venda: ${format(parseISO(party.saleDate), 'dd/MM/yyyy')}` : 'Sem data de venda'}
                        </span>
                        {payment.effectiveTotal > 0 && payment.pendingAmount > 0.05 && (
                          <span className="text-amber-300 font-bold">
                            Falta {formatCurrency(payment.pendingAmount)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Contractor Preview (Admin only) */}
                  {(party.contractorName || party.contractorPhone || party.motherName) && (
                    <div className="mt-2.5 p-2.5 bg-brand-bg/50 rounded-xl border border-brand-border text-xs flex items-center justify-between gap-2">
                      <div className="truncate">
                        <p className="font-bold text-brand-text truncate flex items-center gap-1">
                          <User size={12} className="text-brand-primary shrink-0" />
                          <span>{party.contractorName || party.motherName || 'Cliente'}</span>
                        </p>
                        {party.contractorPhone && (
                          <p className="text-[11px] text-brand-muted truncate mt-0.5 font-mono">
                            {formatPhoneBR(party.contractorPhone)}
                          </p>
                        )}
                        {party.motherName && party.motherName !== party.contractorName && (
                          <p className="text-[10px] text-pink-300/90 truncate mt-0.5">
                            No evento: {party.motherName}
                          </p>
                        )}
                      </div>

                      {cleanPhone.length >= 10 && (
                        <a
                          href={`https://wa.me/55${cleanPhone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 rounded-lg transition-all shrink-0"
                          title="Abrir WhatsApp do Cliente"
                        >
                          <Phone size={14} />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Checklist & Team Stack */}
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-brand-muted font-bold flex items-center gap-1">
                        <CheckSquare size={12} className={isChecklistComplete ? "text-emerald-400" : "text-amber-400"} />
                        <span>Materiais: {hasChecklist ? `${completedCount}/${checklistItems.length}` : 'Não configurado'}</span>
                      </span>
                      {hasChecklist && (
                        <span className={cn("font-bold", isChecklistComplete ? "text-emerald-400" : "text-amber-400")}>
                          {Math.round((completedCount / checklistItems.length) * 100)}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-brand-border/40">
                      <div className="flex items-center gap-1">
                        <Users size={13} className="text-brand-primary shrink-0" />
                        <span className="text-xs font-bold text-brand-text">
                          Equipe ({assignedEmps.length})
                        </span>
                      </div>

                      <div className="flex -space-x-1.5 overflow-hidden">
                        {assignedEmps.slice(0, 4).map((emp) => (
                          <div
                            key={emp.id}
                            title={`${emp.artisticName || emp.name} (${emp.level})`}
                            className="w-6 h-6 rounded-full bg-brand-party text-slate-950 border border-brand-card flex items-center justify-center text-[10px] font-black"
                          >
                            {(emp.artisticName || emp.name).charAt(0)}
                          </div>
                        ))}
                        {assignedEmps.length > 4 && (
                          <div className="w-6 h-6 rounded-full bg-slate-800 text-brand-muted border border-brand-card flex items-center justify-center text-[9px] font-bold">
                            +{assignedEmps.length - 4}
                          </div>
                        )}
                        {assignedEmps.length === 0 && (
                          <span className="text-[11px] text-amber-400 font-bold">Pendente</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="grid grid-cols-3 gap-1.5 mt-4 pt-3 border-t border-brand-border">
                  {(() => {
                    const withEmail = getAssignedEmployeesWithEmail(assignedEmps);
                    const isSynced = Boolean(party.googleCalendarEventId);
                    const targetUrl = isSynced && party.googleCalendarEventUrl
                      ? party.googleCalendarEventUrl
                      : googleCalUrl;
                    const tooltip = isSynced
                      ? 'Abrir evento sincronizado no Google Agenda'
                      : withEmail.length > 0
                        ? `Criar no Google Agenda (sem valores ou contato do cliente) e convidar ${withEmail.length} recreador(es)`
                        : 'Adicionar ao Google Agenda (sem valores ou contato do cliente)';

                    return (
                      <a
                        href={targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(
                          "p-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all group border",
                          isSynced
                            ? "bg-emerald-500/10 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border-emerald-500/25"
                            : "bg-blue-500/10 hover:bg-blue-500 text-blue-300 hover:text-white border-blue-500/20"
                        )}
                        title={tooltip}
                      >
                        {isSynced ? <ExternalLink size={14} /> : <CalendarPlus size={14} />}
                        <span className="hidden sm:inline">{isSynced ? 'Ver Agenda' : 'Agenda'}</span>
                        {!isSynced && withEmail.length > 0 && (
                          <span 
                            className="px-1 py-0.2 rounded text-[9px] font-black bg-blue-500/30 text-blue-200 group-hover:bg-blue-700"
                            title={`${withEmail.length} recreador(es) convidados na agenda`}
                          >
                            +{withEmail.length}
                          </span>
                        )}
                      </a>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => handleCopyWhatsApp(party)}
                    className="p-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/20 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all"
                    title="Copiar Briefing para WhatsApp (sem valores ou contato do cliente)"
                  >
                    <MessageCircle size={14} />
                    <span className="hidden sm:inline">{copiedPartyId === party.id ? 'Copiado!' : 'Briefing'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedParty(party);
                      setIsModalOpen(true);
                    }}
                    className="p-2 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 transition-all shadow-sm"
                  >
                    <Edit3 size={14} />
                    <span>Abrir</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <PartyModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedParty(null);
            setPrefillParty(null);
          }}
          party={selectedParty}
          prefillParty={prefillParty}
          onSave={onSaveParty}
          onDelete={onDeleteParty}
          employees={employees}
          initialDate={format(currentMonth, 'yyyy-MM-dd')}
          availableServices={availableServices}
          onUpdateServicesCatalog={onUpdateServicesCatalog}
          isCalendarConnected={isCalendarConnected}
          onConnectCalendar={async () => {
            setIsConnectingCalendar(true);
            setCalendarNotice(null);
            try {
              await connectGoogleCalendar();
              setIsCalendarConnected(true);
              setCalendarNotice({
                type: 'success',
                message: 'Google Agenda conectado! Novas festas e edições confirmadas serão sincronizadas automaticamente.'
              });
              return true;
            } catch (err: any) {
              setIsCalendarConnected(false);
              setCalendarNotice({
                type: 'warning',
                message: err?.message || 'Não foi possível conectar ao Google Agenda.'
              });
              return false;
            } finally {
              setIsConnectingCalendar(false);
            }
          }}
          onSyncPartyToCalendar={async (p, emps): Promise<CalendarSyncResult> => {
            try {
              return await upsertPartyInGoogleCalendar(p, emps);
            } catch (err: any) {
              if (err instanceof CalendarAuthError && (err.code === 'SESSION_EXPIRED' || err.code === 'NOT_CONNECTED')) {
                setIsCalendarConnected(false);
                setCalendarNotice({ type: 'error', message: err.message });
              }
              throw err;
            }
          }}
          onDeletePartyFromCalendar={async (eventId: string) => {
            try {
              await deletePartyFromGoogleCalendar(eventId);
            } catch (err: any) {
              if (err instanceof CalendarAuthError && (err.code === 'SESSION_EXPIRED' || err.code === 'NOT_CONNECTED')) {
                setIsCalendarConnected(false);
                setCalendarNotice({ type: 'error', message: err.message });
              }
              throw err;
            }
          }}
        />
      )}

    </div>
  );
}
