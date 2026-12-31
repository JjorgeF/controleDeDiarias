import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  PartyPopper, 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  FileText, 
  CheckSquare, 
  Square, 
  Plus, 
  Trash2, 
  CalendarPlus, 
  MessageCircle, 
  Users, 
  Sparkles, 
  Check, 
  DollarSign,
  CreditCard,
  AlertTriangle,
  ShieldCheck,
  Baby,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PartyDetails, PartyChecklistItem, PartyInstallment, Employee } from '../types';
import { DEFAULT_PARTY_CHECKLIST, STANDARD_PARTY_SERVICES, STANDARD_EVENT_TYPES } from '../lib/defaultPartyChecklist';
import { buildGoogleCalendarUrl, buildWhatsAppBriefing, getAssignedEmployeesWithEmail } from '../lib/googleCalendarHelper';
import { CalendarSyncResult } from '../lib/googleCalendarSync';
import { cn, formatCurrency, formatPhoneBR, formatCpfIfApplicable, formatPercentBR } from '../lib/utils';

interface PartyModalProps {
  isOpen: boolean;
  onClose: () => void;
  party: PartyDetails | null;
  prefillParty?: Partial<PartyDetails> | null;
  onSave: (party: PartyDetails, assignedEmployeeIds?: string[]) => Promise<void>;
  onDelete?: (partyId: string, date: string) => Promise<void>;
  employees: Employee[];
  initialDate?: string;
  availableServices?: string[];
  onUpdateServicesCatalog?: (services: string[]) => Promise<void>;
  isCalendarConnected?: boolean;
  onConnectCalendar?: () => Promise<boolean>;
  onSyncPartyToCalendar?: (party: PartyDetails, assignedEmployees: Employee[]) => Promise<CalendarSyncResult>;
  onDeletePartyFromCalendar?: (eventId: string) => Promise<void>;
}

const roundMoney = (val: number): number => Math.round((val + Number.EPSILON) * 100) / 100;
const calcPercent = (amount: number, total: number): number => {
  if (!total || total <= 0) return 0;
  return Math.round(((amount / total) * 100) * 10) / 10;
};

export default function PartyModal({
  isOpen,
  onClose,
  party,
  prefillParty,
  onSave,
  onDelete,
  employees,
  initialDate,
  availableServices,
  onUpdateServicesCatalog,
  isCalendarConnected = false,
  onConnectCalendar,
  onSyncPartyToCalendar,
  onDeletePartyFromCalendar
}: PartyModalProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'contractor' | 'financial' | 'services' | 'checklist' | 'team'>('info');
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingService, setIsSavingService] = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);
  const [syncOnSave, setSyncOnSave] = useState(true);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [formNotice, setFormNotice] = useState<{ type: 'error' | 'warning' | 'success'; message: string } | null>(null);
  const [confirmUpdateOpen, setConfirmUpdateOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteAlsoFromCalendar, setDeleteAlsoFromCalendar] = useState(true);
  const [pendingPartyToSave, setPendingPartyToSave] = useState<PartyDetails | null>(null);

  // Form State - Event Info
  const [id, setId] = useState('');
  const [partyId, setPartyId] = useState('');
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [setupTime, setSetupTime] = useState('');
  const [location, setLocation] = useState('');
  const [eventType, setEventType] = useState('Aniversário Infantil');
  const [birthdayPersonName, setBirthdayPersonName] = useState('');
  const [birthdayPersonAge, setBirthdayPersonAge] = useState<string | number>('');
  const [theme, setTheme] = useState('');
  const [childrenCount, setChildrenCount] = useState<string>('');
  const [motherName, setMotherName] = useState('');

  // Contractor State (Admin-only)
  const [contractorName, setContractorName] = useState('');
  const [contractorDocument, setContractorDocument] = useState('');
  const [contractorPhone, setContractorPhone] = useState('');
  const [contractorEmail, setContractorEmail] = useState('');
  const [contractorNotes, setContractorNotes] = useState('');

  // Sale & Financial State (Admin-only)
  const [saleDate, setSaleDate] = useState('');
  const [totalPrice, setTotalPrice] = useState<string>('');
  const [installments, setInstallments] = useState<PartyInstallment[]>([]);

  // Services & Checklist
  const [services, setServices] = useState<string[]>([]);
  const [newServiceInput, setNewServiceInput] = useState('');
  const [serviceFeedback, setServiceFeedback] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<PartyChecklistItem[]>([]);
  const [newChecklistItemInput, setNewChecklistItemInput] = useState('');

  // Team Assignment State
  const [assignedEmployeeIds, setAssignedEmployeeIds] = useState<string[]>([]);

  const catalogServices = useMemo(() => {
    const base = availableServices && availableServices.length > 0 ? availableServices : STANDARD_PARTY_SERVICES;
    const merged = [...base];
    services.forEach(s => {
      if (s && !merged.some(item => item.toLowerCase() === s.toLowerCase())) {
        merged.push(s);
      }
    });
    return merged;
  }, [availableServices, services]);

  useEffect(() => {
    if (!isOpen) return;

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const defaultDate = initialDate || todayStr;
    setActiveTab('info');
    setServiceFeedback(null);

    if (party) {
      setId(party.id);
      setPartyId(party.partyId || party.id);
      setDate(party.date || defaultDate);
      setName(party.name || '');
      setTime(party.time || '');
      setEndTime(party.endTime || '');
      setSetupTime(party.setupTime || '');
      setLocation(party.location || 'CCSP');
      setEventType(party.eventType || 'Aniversário Infantil');
      setBirthdayPersonName(party.birthdayPersonName || '');
      setBirthdayPersonAge(party.birthdayPersonAge || '');
      setTheme(party.theme || '');
      setChildrenCount(party.childrenCount && party.childrenCount > 0 ? String(party.childrenCount) : '');
      setMotherName(party.motherName || '');
      
      setContractorName(party.contractorName || '');
      setContractorDocument(party.contractorDocument || '');
      setContractorPhone(party.contractorPhone ? formatPhoneBR(party.contractorPhone) : '');
      setContractorEmail(party.contractorEmail || '');
      setContractorNotes(party.contractorNotes || '');

      setSaleDate(party.saleDate || '');
      setTotalPrice(party.totalPrice !== undefined && party.totalPrice !== null ? party.totalPrice.toString() : '');
      setInstallments(Array.isArray(party.installments) ? party.installments.map(i => ({ ...i })) : []);

      setServices(party.services && party.services.length > 0 ? party.services : ['Recreação Completa']);
      
      setChecklist(
        party.checklist && party.checklist.length > 0 
          ? party.checklist 
          : DEFAULT_PARTY_CHECKLIST.map(i => ({ ...i }))
      );

      if (party.assignedEmployeeIds && party.assignedEmployeeIds.length > 0) {
        setAssignedEmployeeIds(party.assignedEmployeeIds);
      } else {
        const scheduled = employees.filter(emp => 
          emp.workDays?.some(d => d.date === party.date && d.type === 'party' && (!party.partyId || d.partyId === party.partyId || d.partyName === party.name))
        ).map(e => e.id);
        setAssignedEmployeeIds(scheduled);
      }
    } else {
      const newGeneratedId = `party_${Date.now()}`;
      setId(newGeneratedId);
      setPartyId(newGeneratedId);
      setDate(prefillParty?.date || defaultDate);
      setName(prefillParty?.name || '');
      setTime(prefillParty?.time || '14:00');
      setEndTime(prefillParty?.endTime || '18:00');
      setSetupTime(prefillParty?.setupTime || '13:30');
      setLocation(prefillParty?.location || '');
      setEventType(prefillParty?.eventType || 'Aniversário Infantil');
      setBirthdayPersonName(prefillParty?.birthdayPersonName || '');
      setBirthdayPersonAge(prefillParty?.birthdayPersonAge !== undefined ? prefillParty.birthdayPersonAge : '');
      setTheme(prefillParty?.theme || '');
      setChildrenCount(prefillParty?.childrenCount && prefillParty.childrenCount > 0 ? String(prefillParty.childrenCount) : '');
      setMotherName(prefillParty?.motherName || '');
      setContractorName(prefillParty?.contractorName || '');
      setContractorDocument(prefillParty?.contractorDocument || '');
      setContractorPhone(prefillParty?.contractorPhone ? formatPhoneBR(prefillParty.contractorPhone) : '');
      setContractorEmail(prefillParty?.contractorEmail || '');
      setContractorNotes(prefillParty?.contractorNotes || '');
      setSaleDate(prefillParty?.saleDate || todayStr);
      setTotalPrice(prefillParty?.totalPrice !== undefined && prefillParty.totalPrice !== null ? String(prefillParty.totalPrice) : '');
      setInstallments([]);
      setServices(prefillParty?.services && prefillParty.services.length > 0 ? [...prefillParty.services] : ['Recreação Completa']);
      setChecklist(DEFAULT_PARTY_CHECKLIST.map(i => ({ ...i })));
      setAssignedEmployeeIds([]);
    }
  }, [isOpen, party, prefillParty, initialDate, employees]);

  if (!isOpen) return null;

  const parsedTotalPrice = (() => {
    const num = parseFloat(totalPrice.replace(',', '.'));
    return Number.isFinite(num) && num >= 0 ? roundMoney(num) : 0;
  })();

  const installmentsSum = roundMoney(installments.reduce((acc, i) => acc + (Number(i.amount) || 0), 0));
  const paidSum = roundMoney(installments.filter(i => i.isPaid).reduce((acc, i) => acc + (Number(i.amount) || 0), 0));
  const pendingSum = roundMoney(Math.max(0, (parsedTotalPrice > 0 ? parsedTotalPrice : installmentsSum) - paidSum));
  const balanceDiff = parsedTotalPrice > 0 ? roundMoney(parsedTotalPrice - installmentsSum) : 0;
  const hasBalanceMismatch = parsedTotalPrice > 0 && installments.length > 0 && Math.abs(balanceDiff) > 0.05;

  const handleToggleChecklistItem = (itemId: string) => {
    setChecklist(prev => prev.map(item => 
      item.id === itemId ? { ...item, checked: !item.checked } : item
    ));
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItemInput.trim()) return;
    const newItem: PartyChecklistItem = {
      id: `custom_${Date.now()}`,
      label: newChecklistItemInput.trim(),
      checked: false,
      category: 'custom'
    };
    setChecklist(prev => [...prev, newItem]);
    setNewChecklistItemInput('');
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    setChecklist(prev => prev.filter(item => item.id !== itemId));
  };

  const handleToggleService = (service: string) => {
    setServices(prev => 
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    );
  };

  const handleAddCustomService = async () => {
    const trimmed = newServiceInput.trim();
    if (!trimmed) return;

    // Select immediately on this event
    setServices(prev => prev.some(s => s.toLowerCase() === trimmed.toLowerCase()) ? prev : [...prev, trimmed]);
    setNewServiceInput('');

    // Persist to shared admin catalog in Firestore for all future events
    const baseCatalog = availableServices && availableServices.length > 0 ? availableServices : STANDARD_PARTY_SERVICES;
    const existsInCatalog = baseCatalog.some(s => s.toLowerCase() === trimmed.toLowerCase());
    if (!existsInCatalog && onUpdateServicesCatalog) {
      setIsSavingService(true);
      try {
        await onUpdateServicesCatalog([...baseCatalog, trimmed]);
        setServiceFeedback(`"${trimmed}" salvo no catálogo para próximos eventos!`);
        setTimeout(() => setServiceFeedback(null), 3500);
      } catch {
        setServiceFeedback('Adicionado nesta festa (erro ao salvar no catálogo geral).');
        setTimeout(() => setServiceFeedback(null), 4000);
      } finally {
        setIsSavingService(false);
      }
    }
  };

  const handleRemoveFromCatalog = async (serviceName: string) => {
    const baseCatalog = availableServices && availableServices.length > 0 ? availableServices : STANDARD_PARTY_SERVICES;
    if (!onUpdateServicesCatalog) return;
    if (!confirm(`Remover "${serviceName}" da lista padrão para próximos eventos? (Festas antigas já salvas mantêm esse serviço.)`)) {
      return;
    }
    setIsSavingService(true);
    try {
      const updated = baseCatalog.filter(s => s !== serviceName);
      await onUpdateServicesCatalog(updated);
      setServiceFeedback(`"${serviceName}" removido do catálogo padrão.`);
      setTimeout(() => setServiceFeedback(null), 3000);
    } catch {
      setServiceFeedback('Não foi possível remover do catálogo.');
      setTimeout(() => setServiceFeedback(null), 3000);
    } finally {
      setIsSavingService(false);
    }
  };

  // Installment helpers (R$ primary, % automatically synchronized both ways)
  const getEveOfEventDate = (): string => {
    if (!date) return format(new Date(), 'yyyy-MM-dd');
    try {
      return format(subDays(parseISO(date), 1), 'yyyy-MM-dd');
    } catch {
      return date;
    }
  };

  const handleAddInstallment = () => {
    const remaining = parsedTotalPrice > 0 ? Math.max(0, roundMoney(parsedTotalPrice - installmentsSum)) : 0;
    const nextIndex = installments.length + 1;
    const defaultLabel = nextIndex === 1 ? 'Entrada' : `${nextIndex}ª Parcela`;
    const defaultDue = nextIndex === 1 ? (saleDate || format(new Date(), 'yyyy-MM-dd')) : getEveOfEventDate();
    const newInst: PartyInstallment = {
      id: `inst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: defaultLabel,
      amount: remaining,
      percentage: calcPercent(remaining, parsedTotalPrice),
      dueDate: defaultDue,
      isPaid: false
    };
    setInstallments(prev => [...prev, newInst]);
  };

  const handleApplyPresetSingle = () => {
    if (parsedTotalPrice <= 0) return;
    setInstallments([{
      id: `inst_${Date.now()}_1`,
      label: 'Pagamento Único (100%)',
      amount: parsedTotalPrice,
      percentage: 100,
      dueDate: saleDate || format(new Date(), 'yyyy-MM-dd'),
      isPaid: false
    }]);
  };

  const handleApplyPresetFiftyFifty = () => {
    if (parsedTotalPrice <= 0) return;
    const firstAmount = roundMoney(parsedTotalPrice / 2);
    const secondAmount = roundMoney(parsedTotalPrice - firstAmount);
    const now = Date.now();
    setInstallments([
      {
        id: `inst_${now}_1`,
        label: 'Entrada (50%)',
        amount: firstAmount,
        percentage: calcPercent(firstAmount, parsedTotalPrice),
        dueDate: saleDate || format(new Date(), 'yyyy-MM-dd'),
        isPaid: false
      },
      {
        id: `inst_${now}_2`,
        label: 'Saldo na véspera (50%)',
        amount: secondAmount,
        percentage: calcPercent(secondAmount, parsedTotalPrice),
        dueDate: getEveOfEventDate(),
        isPaid: false
      }
    ]);
  };

  const handleUpdateInstallmentAmount = (instId: string, rawVal: string) => {
    const parsed = parseFloat(rawVal.replace(',', '.'));
    const amount = Number.isFinite(parsed) && parsed >= 0 ? roundMoney(parsed) : 0;
    setInstallments(prev => prev.map(item =>
      item.id === instId
        ? { ...item, amount, percentage: calcPercent(amount, parsedTotalPrice) }
        : item
    ));
  };

  const handleUpdateInstallmentPercent = (instId: string, rawPercent: string) => {
    const parsed = parseFloat(rawPercent.replace(',', '.'));
    const pct = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    const amount = parsedTotalPrice > 0 ? roundMoney((parsedTotalPrice * pct) / 100) : 0;
    setInstallments(prev => prev.map(item =>
      item.id === instId
        ? { ...item, percentage: Math.round(pct * 10) / 10, amount }
        : item
    ));
  };

  const handleUpdateInstallmentField = (instId: string, field: 'label' | 'dueDate', value: string) => {
    setInstallments(prev => prev.map(item =>
      item.id === instId ? { ...item, [field]: value } : item
    ));
  };

  const handleToggleInstallmentPaid = (instId: string) => {
    setInstallments(prev => prev.map(item =>
      item.id === instId
        ? {
            ...item,
            isPaid: !item.isPaid,
            paidAt: !item.isPaid ? new Date().toISOString() : undefined
          }
        : item
    ));
  };

  const handleDeleteInstallment = (instId: string) => {
    setInstallments(prev => prev.filter(item => item.id !== instId));
  };

  const handleToggleEmployeeAssignment = (empId: string) => {
    setAssignedEmployeeIds(prev => 
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  const buildCurrentPartyObject = (): PartyDetails => {
    const parsedChildren = childrenCount.trim() ? parseInt(childrenCount, 10) : undefined;
    const normalizedInstallments: PartyInstallment[] = installments.map(inst => ({
      ...inst,
      amount: roundMoney(Number(inst.amount) || 0),
      percentage: calcPercent(Number(inst.amount) || 0, parsedTotalPrice)
    }));

    return {
      id,
      partyId: partyId || id,
      date,
      name: name.trim() || 'Festa',
      time: time.trim(),
      endTime: endTime.trim(),
      setupTime: setupTime.trim(),
      location: location.trim(),
      eventType,
      birthdayPersonName: birthdayPersonName.trim(),
      birthdayPersonAge: birthdayPersonAge ? Number(birthdayPersonAge) : undefined,
      theme: theme.trim(),
      childrenCount: parsedChildren && parsedChildren > 0 ? parsedChildren : undefined,
      motherName: motherName.trim(),
      contractorName: contractorName.trim(),
      contractorDocument: formatCpfIfApplicable(contractorDocument),
      contractorPhone: contractorPhone.trim(),
      contractorEmail: contractorEmail.trim(),
      contractorNotes: contractorNotes.trim(),
      saleDate: saleDate || undefined,
      totalPrice: totalPrice.trim() !== '' ? parsedTotalPrice : undefined,
      installments: normalizedInstallments,
      services,
      checklist,
      assignedEmployeeIds,
      googleCalendarEventId: party?.googleCalendarEventId,
      googleCalendarEventUrl: party?.googleCalendarEventUrl,
      googleCalendarLastSyncedAt: party?.googleCalendarLastSyncedAt
    };
  };

  const handleCopyWhatsAppBriefing = () => {
    const currentPartyObj = buildCurrentPartyObject();
    const assignedEmps = employees.filter(e => assignedEmployeeIds.includes(e.id));
    const text = buildWhatsAppBriefing(currentPartyObj, assignedEmps);
    navigator.clipboard.writeText(text);
    setCopiedBriefing(true);
    setTimeout(() => setCopiedBriefing(false), 2500);
  };

  const executeSave = async (partyToSave: PartyDetails, shouldSyncCalendar: boolean) => {
    setIsSaving(true);
    setFormNotice(null);
    try {
      // 1. Always save safely to Firestore first
      await onSave(partyToSave, assignedEmployeeIds);

      // 2. Sync to Google Calendar if connected and requested
      if (shouldSyncCalendar && isCalendarConnected && onSyncPartyToCalendar) {
        setIsSyncingNow(true);
        try {
          const assignedEmps = employees.filter(e => assignedEmployeeIds.includes(e.id));
          const syncRes = await onSyncPartyToCalendar(partyToSave, assignedEmps);
          await onSave(
            {
              ...partyToSave,
              googleCalendarEventId: syncRes.eventId,
              googleCalendarEventUrl: syncRes.htmlLink,
              googleCalendarLastSyncedAt: syncRes.syncedAt
            },
            assignedEmployeeIds
          );
        } catch (calErr: any) {
          console.error('Erro ao sincronizar com Google Agenda:', calErr);
          setFormNotice({
            type: 'warning',
            message: `Festa salva no app, mas não foi possível sincronizar no Google Agenda: ${calErr?.message || 'verifique sua conexão.'}`
          });
          setIsSaving(false);
          setIsSyncingNow(false);
          setConfirmUpdateOpen(false);
          setPendingPartyToSave(null);
          return;
        } finally {
          setIsSyncingNow(false);
        }
      }

      setConfirmUpdateOpen(false);
      setPendingPartyToSave(null);
      onClose();
    } catch (error) {
      console.error("Erro ao salvar festa:", error);
      setFormNotice({
        type: 'error',
        message: 'Não foi possível salvar o evento. Tente novamente.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);
    if (!name.trim()) {
      setActiveTab('info');
      setFormNotice({ type: 'error', message: 'Por favor, informe o nome do evento / festa.' });
      return;
    }
    if (!date) {
      setActiveTab('info');
      setFormNotice({ type: 'error', message: 'Por favor, selecione a data do evento.' });
      return;
    }

    const updatedParty: PartyDetails = {
      ...buildCurrentPartyObject(),
      name: name.trim(),
      updatedAt: new Date().toISOString()
    };

    // Require explicit user confirmation before updating an existing Google Calendar event
    if (syncOnSave && isCalendarConnected && onSyncPartyToCalendar && party?.googleCalendarEventId) {
      setPendingPartyToSave(updatedParty);
      setConfirmUpdateOpen(true);
      return;
    }

    await executeSave(updatedParty, Boolean(syncOnSave && isCalendarConnected && onSyncPartyToCalendar));
  };

  const handleConfirmDelete = async () => {
    if (!party || !onDelete) return;
    setIsSaving(true);
    setFormNotice(null);
    try {
      if (deleteAlsoFromCalendar && party.googleCalendarEventId && isCalendarConnected && onDeletePartyFromCalendar) {
        try {
          await onDeletePartyFromCalendar(party.googleCalendarEventId);
        } catch (calErr: any) {
          console.error('Erro ao excluir evento do Google Agenda:', calErr);
          setFormNotice({
            type: 'warning',
            message: `Não foi possível excluir do Google Agenda: ${calErr?.message || 'tente novamente.'}`
          });
          setIsSaving(false);
          setConfirmDeleteOpen(false);
          return;
        }
      }
      await onDelete(party.partyId || party.id, party.date);
      setConfirmDeleteOpen(false);
      onClose();
    } catch (err) {
      console.error('Erro ao excluir festa:', err);
      setFormNotice({ type: 'error', message: 'Não foi possível excluir a festa.' });
    } finally {
      setIsSaving(false);
    }
  };

  const completedChecklistCount = checklist.filter(i => i.checked).length;
  const currentAssignedEmployees = employees.filter(e => assignedEmployeeIds.includes(e.id));
  const currentPreviewParty = buildCurrentPartyObject();
  const baseCatalogSet = new Set((availableServices && availableServices.length > 0 ? availableServices : STANDARD_PARTY_SERVICES).map(s => s));
  const paidInstallmentsCount = installments.filter(i => i.isPaid).length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-brand-card border border-brand-border w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden my-4 sm:my-8 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-brand-border bg-brand-bg/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-party/20 border border-brand-party/30 flex items-center justify-center text-brand-party shrink-0">
              <PartyPopper size={22} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-brand-text flex items-center gap-2 flex-wrap">
                <span>{party ? 'Gerenciar Festa & Evento' : 'Novo Evento / Festa'}</span>
                {party?.googleCalendarEventId && (
                  <a
                    href={party.googleCalendarEventUrl || buildGoogleCalendarUrl(currentPreviewParty, currentAssignedEmployees, false)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 hover:bg-emerald-500/25 transition-colors"
                    title="Abrir evento sincronizado no Google Agenda"
                  >
                    <Check size={11} />
                    <span>Sincronizado</span>
                    <ExternalLink size={10} />
                  </a>
                )}
              </h2>
              <p className="text-xs text-brand-muted">
                {date ? format(parseISO(date), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : 'Defina os dados completos do evento'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-brand-muted hover:text-brand-text p-2 rounded-xl hover:bg-brand-primary/10 transition-colors"
            title="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-brand-border bg-brand-bg/20 px-2 sm:px-4 gap-1 overflow-x-auto shrink-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'info'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <CalendarIcon size={15} />
            <span>Evento</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contractor')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'contractor'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <User size={15} />
            <span>Cliente</span>
            {(contractorName || contractorDocument) && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('financial')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'financial'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <CreditCard size={15} />
            <span>Financeiro</span>
            {installments.length > 0 && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-black",
                paidInstallmentsCount === installments.length
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-amber-500/20 text-amber-400"
              )}>
                {paidInstallmentsCount}/{installments.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('services')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'services'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <Sparkles size={15} />
            <span>Serviços ({services.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'checklist'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <CheckSquare size={15} />
            <span>Checklist ({completedChecklistCount}/{checklist.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={cn(
              "px-3 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap",
              activeTab === 'team'
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-muted hover:text-brand-text"
            )}
          >
            <Users size={15} />
            <span>Equipe ({assignedEmployeeIds.length})</span>
          </button>
        </div>

        {/* Tab Contents */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          
          {/* TAB 1: DADOS DO EVENTO */}
          {activeTab === 'info' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-brand-text mb-1.5">
                    Nome da Festa / Identificação <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Aniversário de 7 anos da Mariana"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5">
                    Data do Evento <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5">
                    Tipo de Evento
                  </label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  >
                    {STANDARD_EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <Clock size={13} className="text-brand-party" />
                    <span>Horário do Evento (Início - Fim)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Início (ex: 14:00)"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-brand-bg border border-brand-border rounded-xl px-3 py-2 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                    />
                    <input
                      type="text"
                      placeholder="Fim (ex: 18:00)"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-brand-bg border border-brand-border rounded-xl px-3 py-2 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <Clock size={13} className="text-amber-400" />
                    <span>Horário de Chegada / Montagem</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 13h30 (30 min antes)"
                    value={setupTime}
                    onChange={(e) => setSetupTime(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <MapPin size={13} className="text-red-400" />
                    <span>Endereço Completo do Local da Festa</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Rua das Flores, 123 - Apto 42 / Salão de Festas - Moema, São Paulo"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5">
                    Aniversariante (Nome e Idade)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Nome da criança"
                      value={birthdayPersonName}
                      onChange={(e) => setBirthdayPersonName(e.target.value)}
                      className="col-span-2 bg-brand-bg border border-brand-border rounded-xl px-3 py-2 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                    />
                    <input
                      type="text"
                      placeholder="Idade"
                      value={birthdayPersonAge}
                      onChange={(e) => setBirthdayPersonAge(e.target.value)}
                      className="col-span-1 bg-brand-bg border border-brand-border rounded-xl px-3 py-2 text-sm text-brand-text focus:outline-none focus:border-brand-primary text-center"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <Baby size={13} className="text-sky-400" />
                    <span>Quantidade de Crianças Prevista</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Ex: 25"
                    value={childrenCount}
                    onChange={(e) => setChildrenCount(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5">
                    Tema da Festa
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Safari, Dinossauros, Harry Potter..."
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <User size={13} className="text-pink-400" />
                    <span>Nome da Mãe / Responsável no Evento</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Caso difira do contratante"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                  <p className="text-[11px] text-brand-muted mt-1">
                    Apenas este nome vai para o Google Agenda e briefing (sem telefone).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CADASTRO DO CLIENTE / CONTRATANTE (CONFIDENCIAL) */}
          {activeTab === 'contractor' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3 bg-brand-primary/10 border border-brand-primary/20 rounded-xl flex items-start gap-2.5">
                <ShieldCheck className="text-brand-primary shrink-0 mt-0.5" size={16} />
                <p className="text-xs text-brand-text">
                  <strong>Área exclusiva dos administradores:</strong> CPF/RG, telefone e e-mail do cliente ficam protegidos e <strong>não</strong> são enviados ao Google Agenda nem ao briefing de WhatsApp da equipe.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <User size={13} className="text-brand-primary" />
                    <span>Nome Completo do Cliente Responsável</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Carlos Eduardo Silveira"
                    value={contractorName}
                    onChange={(e) => setContractorName(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <FileText size={13} className="text-amber-400" />
                    <span>Documento (CPF ou RG)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    placeholder="000.000.000-00 ou RG"
                    value={contractorDocument}
                    onChange={(e) => setContractorDocument(e.target.value)}
                    onBlur={(e) => setContractorDocument(formatCpfIfApplicable(e.target.value))}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <Phone size={13} className="text-emerald-400" />
                    <span>Telefone / WhatsApp</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="(11) 99999-9999"
                      value={contractorPhone}
                      onChange={(e) => setContractorPhone(formatPhoneBR(e.target.value))}
                      className="flex-1 bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary font-mono"
                    />
                    {contractorPhone.replace(/\D/g, '').length >= 10 && (
                      <a
                        href={`https://wa.me/55${contractorPhone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 rounded-xl flex items-center justify-center transition-all"
                        title="Abrir WhatsApp do Cliente"
                      >
                        <MessageCircle size={18} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <Mail size={13} className="text-sky-400" />
                    <span>E-mail do Responsável</span>
                  </label>
                  <input
                    type="email"
                    placeholder="cliente@email.com"
                    value={contractorEmail}
                    onChange={(e) => setContractorEmail(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <FileText size={13} className="text-amber-400" />
                    <span>Observações Especiais, Alergias ou Restrições</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex: Aniversariante tem alergia a glúten. Pais pediram foco em gincanas na quadra."
                    value={contractorNotes}
                    onChange={(e) => setContractorNotes(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl p-3 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VENDA & FINANCEIRO (CONFIDENCIAL) */}
          {activeTab === 'financial' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-2.5">
                <ShieldCheck className="text-emerald-400 shrink-0 mt-0.5" size={16} />
                <p className="text-xs text-brand-text">
                  <strong>Confidencial:</strong> Valores, data da venda e parcelas ficam visíveis somente para administradores e <strong>nunca</strong> são enviados ao Google Agenda ou WhatsApp da equipe.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <CalendarIcon size={13} className="text-brand-primary" />
                    <span>Data da Venda (Fechamento)</span>
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                  />
                  <p className="text-[11px] text-brand-muted mt-1">
                    Usada no contador comercial de vendas por mês.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-text mb-1.5 flex items-center gap-1.5">
                    <DollarSign size={13} className="text-emerald-400" />
                    <span>Valor Total do Contrato (R$)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Ex: 2400.00"
                    value={totalPrice}
                    onChange={(e) => setTotalPrice(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2.5 text-sm text-brand-text focus:outline-none focus:border-emerald-400 font-mono font-bold"
                  />
                  <p className="text-[11px] text-emerald-400 font-bold mt-1">
                    {parsedTotalPrice > 0 ? formatCurrency(parsedTotalPrice) : 'Informe o total para calcular os % automaticamente'}
                  </p>
                </div>
              </div>

              {/* Financial Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 bg-brand-bg/60 border border-brand-border rounded-xl">
                  <p className="text-[10px] font-bold text-brand-muted uppercase">Contrato</p>
                  <p className="text-sm font-black text-brand-text mt-0.5">{formatCurrency(parsedTotalPrice)}</p>
                </div>
                <div className="p-2.5 bg-brand-bg/60 border border-brand-border rounded-xl">
                  <p className="text-[10px] font-bold text-brand-muted uppercase">Parcelado</p>
                  <p className={cn("text-sm font-black mt-0.5", hasBalanceMismatch ? "text-amber-400" : "text-brand-text")}>
                    {formatCurrency(installmentsSum)}
                  </p>
                </div>
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <p className="text-[10px] font-bold text-emerald-300 uppercase">Já Pago</p>
                  <p className="text-sm font-black text-emerald-400 mt-0.5">{formatCurrency(paidSum)}</p>
                </div>
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <p className="text-[10px] font-bold text-amber-300 uppercase">Pendente</p>
                  <p className="text-sm font-black text-amber-400 mt-0.5">{formatCurrency(pendingSum)}</p>
                </div>
              </div>

              {hasBalanceMismatch && (
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-2 text-xs text-amber-300 font-medium">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>
                    A soma das parcelas ({formatCurrency(installmentsSum)}) está {balanceDiff > 0 ? `${formatCurrency(balanceDiff)} abaixo` : `${formatCurrency(Math.abs(balanceDiff))} acima`} do valor total do contrato.
                  </span>
                </div>
              )}

              {/* Installments Header & Quick Presets */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-brand-border">
                <h3 className="text-xs font-black text-brand-text uppercase tracking-wider">
                  Parcelas e Datas de Pagamento
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {parsedTotalPrice > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleApplyPresetSingle}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-brand-bg border border-brand-border text-brand-muted hover:text-brand-text hover:border-brand-primary/40 transition-colors"
                      >
                        À vista (100%)
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyPresetFiftyFifty}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-brand-bg border border-brand-border text-brand-muted hover:text-brand-text hover:border-brand-primary/40 transition-colors"
                      >
                        50% + 50%
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleAddInstallment}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-black bg-brand-primary hover:bg-brand-primary-hover text-slate-950 flex items-center gap-1 transition-all"
                  >
                    <Plus size={13} />
                    <span>Nova Parcela</span>
                  </button>
                </div>
              </div>

              {/* Installments List */}
              {installments.length === 0 ? (
                <div className="p-6 bg-brand-bg/30 border border-dashed border-brand-border rounded-xl text-center">
                  <p className="text-xs text-brand-muted">
                    Nenhuma parcela cadastrada ainda. Use <strong>50% + 50%</strong>, <strong>À vista</strong> ou <strong>+ Nova Parcela</strong> para controlar vencimentos e baixas.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {installments.map((inst, idx) => {
                    const livePercent = parsedTotalPrice > 0
                      ? calcPercent(Number(inst.amount) || 0, parsedTotalPrice)
                      : (inst.percentage || 0);

                    return (
                      <div
                        key={inst.id}
                        className={cn(
                          "p-3 rounded-xl border transition-all space-y-2.5",
                          inst.isPaid
                            ? "bg-emerald-500/10 border-emerald-500/30"
                            : "bg-brand-bg/50 border-brand-border"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleInstallmentPaid(inst.id)}
                            className={cn(
                              "flex items-center gap-2 text-xs font-black px-2.5 py-1 rounded-lg border transition-all",
                              inst.isPaid
                                ? "bg-emerald-500 text-slate-950 border-emerald-400"
                                : "bg-brand-card text-brand-muted border-brand-border hover:text-brand-text"
                            )}
                          >
                            {inst.isPaid ? <CheckSquare size={14} /> : <Square size={14} />}
                            <span>{inst.isPaid ? 'PAGO' : 'PENDENTE'}</span>
                          </button>

                          <div className="flex items-center gap-2">
                            {inst.isPaid && inst.paidAt && (
                              <span className="text-[10px] text-emerald-300 font-medium hidden sm:inline">
                                Baixa: {format(parseISO(inst.paidAt), 'dd/MM/yyyy')}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-brand-muted">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteInstallment(inst.id)}
                              className="text-brand-muted hover:text-red-400 p-1 rounded-lg transition-colors"
                              title="Excluir parcela"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-bold text-brand-muted mb-1">Descrição</label>
                            <input
                              type="text"
                              placeholder="Ex: Entrada"
                              value={inst.label || ''}
                              onChange={(e) => handleUpdateInstallmentField(inst.id, 'label', e.target.value)}
                              className="w-full bg-brand-card border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-primary"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold text-brand-muted mb-1">Valor (R$)</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={inst.amount === 0 ? '' : inst.amount}
                              placeholder="0,00"
                              onChange={(e) => handleUpdateInstallmentAmount(inst.id, e.target.value)}
                              className="w-full bg-brand-card border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-brand-text font-mono font-bold focus:outline-none focus:border-emerald-400"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-brand-muted mb-1">
                              % {parsedTotalPrice > 0 ? '(auto)' : ''}
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.1"
                                disabled={parsedTotalPrice <= 0}
                                value={parsedTotalPrice > 0 ? livePercent : ''}
                                placeholder="0"
                                onChange={(e) => handleUpdateInstallmentPercent(inst.id, e.target.value)}
                                className="w-full bg-brand-card border border-brand-border rounded-lg pl-2.5 pr-5 py-1.5 text-xs text-brand-text font-mono focus:outline-none focus:border-brand-primary disabled:opacity-50"
                                title={parsedTotalPrice > 0 ? `Equivale a ${formatPercentBR(livePercent)} de ${formatCurrency(parsedTotalPrice)}` : 'Defina o Valor Total do contrato'}
                              />
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-brand-muted font-bold">%</span>
                            </div>
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold text-brand-muted mb-1">Vencimento</label>
                            <input
                              type="date"
                              value={inst.dueDate || ''}
                              onChange={(e) => handleUpdateInstallmentField(inst.id, 'dueDate', e.target.value)}
                              className="w-full bg-brand-card border border-brand-border rounded-lg px-2 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-primary"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SERVIÇOS CONTRATADOS (CATÁLOGO SALVO NO BANCO) */}
          {activeTab === 'services' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-brand-text">
                    Selecione os Serviços / Pacotes Contratados:
                  </label>
                  <p className="text-[11px] text-brand-muted mt-0.5">
                    Novos serviços adicionados abaixo ficam salvos automaticamente para todos os próximos eventos.
                  </p>
                </div>
                {parsedTotalPrice > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('financial')}
                    className="text-xs font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg self-start sm:self-auto"
                  >
                    Contrato: {formatCurrency(parsedTotalPrice)}
                  </button>
                )}
              </div>

              {serviceFeedback && (
                <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <Check size={14} />
                  <span>{serviceFeedback}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {catalogServices.map((s) => {
                  const isChecked = services.includes(s);
                  const canRemoveFromCatalog = baseCatalogSet.has(s) && Boolean(onUpdateServicesCatalog);
                  return (
                    <div
                      key={s}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all gap-2",
                        isChecked
                          ? "bg-brand-party/15 border-brand-party/40 text-brand-party shadow-sm"
                          : "bg-brand-bg/60 border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-bg"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleService(s)}
                        className="flex items-center justify-between flex-1 text-left gap-2 min-w-0"
                      >
                        <span className="truncate">{s}</span>
                        {isChecked ? (
                          <div className="w-5 h-5 rounded-md bg-brand-party text-slate-950 flex items-center justify-center shrink-0">
                            <Check size={13} strokeWidth={3} />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md border border-brand-border shrink-0" />
                        )}
                      </button>

                      {canRemoveFromCatalog && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCatalog(s)}
                          disabled={isSavingService}
                          className="p-1 text-brand-muted/60 hover:text-red-400 rounded-md transition-colors shrink-0"
                          title={`Remover "${s}" da lista de próximos eventos`}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add new persistent service to catalog */}
              <div className="pt-3 border-t border-brand-border flex gap-2">
                <input
                  type="text"
                  placeholder="Novo serviço/pacote (ex: Oficina de Cupcake, Pintura Neon)..."
                  value={newServiceInput}
                  onChange={(e) => setNewServiceInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomService();
                    }
                  }}
                  className="flex-1 bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                />
                <button
                  type="button"
                  onClick={handleAddCustomService}
                  disabled={isSavingService || !newServiceInput.trim()}
                  className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1 shrink-0 disabled:opacity-50"
                >
                  <Plus size={16} />
                  <span>{isSavingService ? 'Salvando...' : 'Adicionar & Salvar'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: CHECKLIST OPERACIONAL */}
          {activeTab === 'checklist' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-brand-text">Conferência de Materiais & Equipamentos</span>
                  <span className="text-brand-primary font-mono">{completedChecklistCount} de {checklist.length} itens</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-brand-primary to-emerald-400 transition-all duration-300"
                    style={{ width: `${checklist.length > 0 ? (completedChecklistCount / checklist.length) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "flex items-center justify-between p-2.5 rounded-xl border transition-all text-xs sm:text-sm",
                      item.checked
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-medium"
                        : "bg-brand-bg/40 border-brand-border text-brand-text hover:bg-brand-bg"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklistItem(item.id)}
                      className="flex items-center gap-2.5 flex-1 text-left"
                    >
                      {item.checked ? (
                        <CheckSquare size={18} className="text-emerald-400 shrink-0" />
                      ) : (
                        <Square size={18} className="text-brand-muted shrink-0" />
                      )}
                      <span className={cn(item.checked && "line-through opacity-80")}>
                        {item.label}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteChecklistItem(item.id)}
                      className="text-brand-muted hover:text-red-400 p-1 rounded-lg transition-colors ml-2"
                      title="Excluir item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-brand-border flex gap-2">
                <input
                  type="text"
                  placeholder="Novo item de material (ex: 2x Caixas de Giz)..."
                  value={newChecklistItemInput}
                  onChange={(e) => setNewChecklistItemInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                  className="flex-1 bg-brand-bg border border-brand-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-brand-text focus:outline-none focus:border-brand-primary"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1 shrink-0"
                >
                  <Plus size={16} />
                  <span>Item</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: EQUIPE ESCALADA */}
          {activeTab === 'team' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="p-3 bg-brand-bg/50 border border-brand-border rounded-xl">
                <p className="text-xs text-brand-muted">
                  Selecione os recreadores que trabalharão nesta festa. Os dias de trabalho (workDays) serão vinculados automaticamente.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {employees.filter(e => e.status !== 'inactive').map((emp) => {
                  const isAssigned = assignedEmployeeIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => handleToggleEmployeeAssignment(emp.id)}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border text-left transition-all text-xs sm:text-sm",
                        isAssigned
                          ? "bg-brand-party/15 border-brand-party/40 text-brand-party font-bold shadow-sm"
                          : "bg-brand-bg/40 border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-bg"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-brand-primary/20 text-brand-primary flex items-center justify-center font-black text-xs shrink-0">
                          {(emp.artisticName || emp.name).charAt(0)}
                        </div>
                        <div className="truncate">
                          <p className="font-bold text-brand-text truncate">{emp.artisticName || emp.name}</p>
                          <p className="text-[10px] text-brand-muted truncate">{emp.level}</p>
                        </div>
                      </div>

                      {isAssigned ? (
                        <div className="w-5 h-5 rounded-md bg-brand-party text-slate-950 flex items-center justify-center shrink-0">
                          <Check size={13} strokeWidth={3} />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-md border border-brand-border shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </form>

        {/* Inline Form / Calendar Notice */}
        {formNotice && (
          <div className={cn(
            "mx-4 sm:mx-5 mb-2 p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shrink-0",
            formNotice.type === 'error'
              ? "bg-red-500/15 border-red-500/30 text-red-300"
              : formNotice.type === 'warning'
                ? "bg-amber-500/15 border-amber-500/30 text-amber-200"
                : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
          )}>
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{formNotice.message}</span>
            </span>
            <button type="button" onClick={() => setFormNotice(null)} className="opacity-70 hover:opacity-100">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-brand-border bg-brand-bg/60 space-y-3 shrink-0">
          {/* Auto-sync toggle bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {isCalendarConnected ? (
              <label className="flex items-center gap-2 cursor-pointer text-brand-text font-bold select-none">
                <input
                  type="checkbox"
                  checked={syncOnSave}
                  onChange={(e) => setSyncOnSave(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-500"
                />
                <RefreshCw size={13} className="text-blue-400" />
                <span>
                  {party?.googleCalendarEventId
                    ? 'Atualizar evento no Google Agenda ao salvar'
                    : 'Sincronizar automaticamente no Google Agenda ao salvar'}
                </span>
              </label>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] text-brand-muted">
                  Google Agenda desconectado (envio automático desativado).
                </span>
                {onConnectCalendar && (
                  <button
                    type="button"
                    onClick={() => onConnectCalendar()}
                    className="text-[11px] font-black text-blue-300 hover:text-blue-200 underline"
                  >
                    Conectar agora
                  </button>
                )}
              </div>
            )}
            <span className="text-[10px] text-brand-muted">
              Sem valores, CPF/RG, telefone ou e-mail do cliente.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {(() => {
                const withEmail = getAssignedEmployeesWithEmail(currentAssignedEmployees);
                const tooltip = withEmail.length > 0
                  ? `Abrir link manual no Google Agenda (sem valores, CPF/RG, telefone ou e-mail) e convidar ${withEmail.length} recreador(es)`
                  : 'Abrir link manual no Google Agenda (sem valores, CPF/RG, telefone ou e-mail)';

                return (
                  <a
                    href={party?.googleCalendarEventUrl || buildGoogleCalendarUrl(currentPreviewParty, currentAssignedEmployees, false)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 sm:flex-none px-3 py-2 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm group"
                    title={tooltip}
                  >
                    <CalendarPlus size={15} />
                    <span>{party?.googleCalendarEventId ? 'Ver na Agenda' : 'Link Agenda'}</span>
                    {!party?.googleCalendarEventId && withEmail.length > 0 && (
                      <span 
                        className="px-1.5 py-0.5 rounded-md bg-blue-500/30 text-blue-200 group-hover:bg-blue-700 text-[10px] font-black"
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
                onClick={handleCopyWhatsAppBriefing}
                className="flex-1 sm:flex-none px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                title="Copiar Briefing para WhatsApp (sem valores ou contato do cliente)"
              >
                {copiedBriefing ? <Check size={15} /> : <MessageCircle size={15} />}
                <span>{copiedBriefing ? 'Copiado!' : 'Briefing WhatsApp'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {party && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteAlsoFromCalendar(Boolean(party.googleCalendarEventId && isCalendarConnected));
                    setConfirmDeleteOpen(true);
                  }}
                  className="px-3 py-2.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl font-bold transition-colors"
                >
                  Excluir
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-colors"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || isSyncingNow}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-slate-950 rounded-xl text-xs sm:text-sm font-black transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
              >
                {isSaving || isSyncingNow ? (
                  <span className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin"></span>
                ) : (
                  <Check size={16} strokeWidth={3} />
                )}
                <span>{isSyncingNow ? 'Sincronizando...' : 'Salvar Evento'}</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Explicit Confirmation Modal: Update Existing Google Calendar Event */}
      {confirmUpdateOpen && pendingPartyToSave && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-brand-card border border-brand-border rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
                <CalendarPlus size={20} />
              </div>
              <div>
                <h3 className="text-base font-black text-brand-text">Atualizar evento no Google Agenda?</h3>
                <p className="text-xs text-brand-muted mt-1">
                  A festa <strong>"{pendingPartyToSave.name}"</strong> já está sincronizada com o Google Agenda. Deseja atualizar título, horário, endereço, serviços, nome da mãe e equipe convidada por lá também?
                </p>
                <p className="text-[11px] text-emerald-300 font-bold mt-2">
                  Valores, CPF/RG, telefone e e-mail do cliente continuam fora da agenda.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setConfirmUpdateOpen(false);
                  setPendingPartyToSave(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => executeSave(pendingPartyToSave, false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-bg border border-brand-border text-brand-text hover:border-brand-primary/40"
              >
                Salvar só no App
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => executeSave(pendingPartyToSave, true)}
                className="px-4 py-2 rounded-xl text-xs font-black bg-blue-500 hover:bg-blue-400 text-white flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                <span>{isSaving ? 'Atualizando...' : 'Atualizar na Agenda'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal: Delete Party (and optionally from Google Calendar) */}
      {confirmDeleteOpen && party && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-brand-card border border-red-500/30 rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-black text-brand-text">Excluir festa "{party.name}"?</h3>
                <p className="text-xs text-brand-muted mt-1">
                  Esta ação remove o evento do aplicativo e desvincula da escala dos recreadores.
                </p>
              </div>
            </div>

            {party.googleCalendarEventId && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-brand-bg/60 border border-brand-border cursor-pointer text-xs">
                <input
                  type="checkbox"
                  disabled={!isCalendarConnected}
                  checked={deleteAlsoFromCalendar && isCalendarConnected}
                  onChange={(e) => setDeleteAlsoFromCalendar(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded accent-red-500"
                />
                <span>
                  <strong className="text-brand-text">Excluir também do Google Agenda</strong>
                  <span className="block text-[11px] text-brand-muted mt-0.5">
                    {isCalendarConnected
                      ? 'O evento será removido da sua agenda e os convidados serão notificados.'
                      : 'Conecte o Google Agenda antes caso deseje remover o evento de lá automaticamente.'}
                  </span>
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-black bg-red-500 hover:bg-red-400 text-white"
              >
                {isSaving ? 'Excluindo...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
