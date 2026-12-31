import React from 'react';
import { X, Search, UserPlus, UserMinus, Clock, Copy, ClipboardPaste, Users, Plus, Trash2, PartyPopper, ChevronDown, ChevronUp, Zap, Lock, ShieldCheck, Target, Check, Wrench, Briefcase, Moon, AlertTriangle, Sparkles, DollarSign, Calendar, Sun, Ban } from 'lucide-react';
import { Employee, WorkDay, DayType, DayConfig, PartyConfig, SpecialPayMode } from '../types';
import { format, isSunday, parseISO, addMonths, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn, formatCurrency, checkShiftsOverlap, isReveillonViradaWorkDay, isColoniaCcspSlot, isColoniaCcspWorkDay, applyShiftUpdateToWorkDay, CustomShiftDetails } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import ShiftSelector from './ShiftSelector';
import DayWorkModeEditor from './DayWorkModeEditor';
import AdminForceCancelModal from './AdminForceCancelModal';

interface DayManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDay: Date | null;
  employees: Employee[];
  onUpdateDays: (employeeId: string, days: WorkDay[]) => void;
  copiedTeam: string[] | null;
  onCopyTeam: () => void;
  onPasteTeam: () => void;
  dayConfig: DayConfig;
  allDayConfigs?: Record<string, DayConfig>;
  onUpdateDayConfig: (dateStr: string, config: DayConfig) => void;
  onUpdateMultipleDayConfigs?: (updates: Record<string, DayConfig>) => Promise<void> | void;
  isAdmin?: boolean;
  isReadOnly?: boolean;
}

export default function DayManagementModal({
  isOpen,
  onClose,
  selectedDay,
  employees,
  onUpdateDays,
  copiedTeam,
  onCopyTeam,
  onPasteTeam,
  dayConfig,
  allDayConfigs,
  onUpdateDayConfig,
  onUpdateMultipleDayConfigs,
  isAdmin = true,
  isReadOnly = false
}: DayManagementModalProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [expandedEmployeeId, setExpandedEmployeeId] = React.useState<string | null>(null);
  const [expandedPartyPayId, setExpandedPartyPayId] = React.useState<string | null>(null);
  const [isEventsExpanded, setIsEventsExpanded] = React.useState(true);
  const [isApoioMenuOpen, setIsApoioMenuOpen] = React.useState(false);
  const [coloniaWeekApplied, setColoniaWeekApplied] = React.useState(false);
  const [manualOverrideTarget, setManualOverrideTarget] = React.useState<{
    employee: Employee;
    targetType: 'common' | 'party';
    party?: PartyConfig;
    targetActivityName: string;
    markedSummary: string;
  } | null>(null);
  const [forceCancelEmployee, setForceCancelEmployee] = React.useState<Employee | null>(null);

  const selectedDayStr = selectedDay ? format(selectedDay, 'yyyy-MM-dd') : '';
  const isNewYearsEve = selectedDayStr.endsWith('-12-31');
  const isNewYearsDay = selectedDayStr.endsWith('-01-01');
  const isColoniaWeekDay = Boolean(
    selectedDay && selectedDay.getMonth() === 0 && selectedDay.getDate() >= 18 && selectedDay.getDate() <= 22
  );

  // Normalize parties list
  const normalizedParties: PartyConfig[] = React.useMemo(() => {
    if (dayConfig?.parties && dayConfig.parties.length > 0) {
      return dayConfig.parties;
    }
    if (dayConfig?.isParty) {
      return [{
        id: 'default_party',
        name: 'Festa',
        time: dayConfig.partyTime || ''
      }];
    }
    return [];
  }, [dayConfig]);

  const parsePartyTime = (timeStr?: string) => {
    if (!timeStr) return { start: '', end: '' };
    const parts = timeStr.split(/\s*até\s*/i);
    if (parts.length === 2) {
      const start = parts[0].replace(/h$/i, '').trim();
      const end = parts[1].replace(/h$/i, '').trim();
      return { start, end };
    }
    const clean = timeStr.replace(/h$/i, '').trim();
    return { start: clean, end: '' };
  };

  const handleAddParty = () => {
    const newParty: PartyConfig = {
      id: 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5),
      name: `Festa ${normalizedParties.length + 1}`,
      time: ''
    };
    const updatedParties = [...normalizedParties, newParty];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
  };

  const handleAddCoordination = () => {
    const existing = normalizedParties.find(p => (p.name || '').toLowerCase().includes('coordena'));
    if (existing) {
      setIsEventsExpanded(true);
      setIsApoioMenuOpen(false);
      return;
    }
    const newCoord: PartyConfig = {
      id: 'p_coord_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5),
      name: 'Coordenação',
      time: ''
    };
    const updatedParties = [...normalizedParties, newCoord];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
  };

  const handleAddOffice = () => {
    const existing = normalizedParties.find(p => (p.name || '').toLowerCase().includes('escritório') || (p.name || '').toLowerCase().includes('escritorio'));
    if (existing) {
      setIsEventsExpanded(true);
      setIsApoioMenuOpen(false);
      return;
    }
    const newOffice: PartyConfig = {
      id: 'p_office_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5),
      name: 'Escritório',
      time: ''
    };
    const updatedParties = [...normalizedParties, newOffice];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
  };

  const handleAddJanitor = () => {
    const existing = normalizedParties.find(p => (p.name || '').toLowerCase().includes('zelador'));
    if (existing) {
      setIsEventsExpanded(true);
      setIsApoioMenuOpen(false);
      return;
    }
    const newJanitor: PartyConfig = {
      id: 'p_janitor_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5),
      name: 'Zeladoria',
      time: ''
    };
    const updatedParties = [...normalizedParties, newJanitor];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
  };

  const isSlotCoord = (p: PartyConfig) => (p.name || '').toLowerCase().includes('coordena');
  const isSlotOffice = (p: PartyConfig) => (p.name || '').toLowerCase().includes('escritório') || (p.name || '').toLowerCase().includes('escritorio');
  const isSlotJanitor = (p: PartyConfig) => (p.name || '').toLowerCase().includes('zelador');
  const isSlotColonia = (p: PartyConfig) => isColoniaCcspSlot(p);
  const isSlotSpecial = (p: PartyConfig) =>
    !isSlotColonia(p) && (
      Boolean(p.isSpecialShift) ||
      (p.name || '').toLowerCase().includes('réveillon') ||
      (p.name || '').toLowerCase().includes('reveillon') ||
      (p.name || '').toLowerCase().includes('virada') ||
      (p.name || '').toLowerCase().includes('ano novo') ||
      (p.name || '').toLowerCase().includes('turno')
    );

  const hasColoniaInDay = React.useMemo(
    () => normalizedParties.some(p => isSlotColonia(p)),
    [normalizedParties]
  );

  const isColoniaWeekFullyApplied = React.useMemo(() => {
    if (!selectedDay || !isColoniaWeekDay) return false;
    const year = selectedDay.getFullYear();
    return [18, 19, 20, 21, 22].every(d => {
      const dStr = `${year}-01-${String(d).padStart(2, '0')}`;
      const cfg = dStr === selectedDayStr ? dayConfig : allDayConfigs?.[dStr];
      if (!cfg) return false;
      const list = cfg.parties && cfg.parties.length > 0 ? cfg.parties : [];
      return list.some(p => isColoniaCcspSlot(p));
    });
  }, [selectedDay, isColoniaWeekDay, selectedDayStr, dayConfig, allDayConfigs]);

  const handleAddColoniaCcsp = () => {
    const existing = normalizedParties.find(p => isSlotColonia(p));
    if (existing) {
      setIsEventsExpanded(true);
      setIsApoioMenuOpen(false);
      return;
    }
    const newId = 'p_col_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5);
    const newColonia: PartyConfig = {
      id: newId,
      name: 'Colônia CCSP',
      time: '09h até 17h',
      isSpecialShift: true,
      customPayMode: 'default_daily'
    };
    const updatedParties = [...normalizedParties, newColonia];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
  };

  const handleApplyColoniaWeekPreset = async () => {
    if (!selectedDay) return;
    const year = selectedDay.getFullYear();
    const updates: Record<string, DayConfig> = {};

    [18, 19, 20, 21, 22].forEach(d => {
      const dStr = `${year}-01-${String(d).padStart(2, '0')}`;
      const existing = dStr === selectedDayStr
        ? dayConfig
        : (allDayConfigs?.[dStr] || { isCommon: false, isParty: false, partyTime: '' });
      const existingParties: PartyConfig[] = existing.parties && existing.parties.length > 0
        ? existing.parties
        : existing.isParty
          ? [{ id: 'default_party', name: 'Festa', time: existing.partyTime || '' }]
          : [];

      const hasColonia = existingParties.some(p => isColoniaCcspSlot(p));
      const nextParties = hasColonia
        ? existingParties
        : [
            ...existingParties,
            {
              id: `p_col_${dStr.replace(/-/g, '')}_${Math.random().toString(36).substring(2, 5)}`,
              name: 'Colônia CCSP',
              time: '09h até 17h',
              isSpecialShift: true,
              customPayMode: 'default_daily' as SpecialPayMode
            }
          ];

      updates[dStr] = {
        ...existing,
        isCommon: !!existing.isCommon,
        isParty: nextParties.length > 0,
        parties: nextParties
      };
    });

    if (onUpdateMultipleDayConfigs) {
      await onUpdateMultipleDayConfigs(updates);
    } else {
      Object.entries(updates).forEach(([dStr, cfg]) => {
        onUpdateDayConfig(dStr, cfg);
      });
    }

    setIsEventsExpanded(true);
    setColoniaWeekApplied(true);
    setTimeout(() => setColoniaWeekApplied(false), 2600);
  };

  const handleAddReveillonVirada = () => {
    const existing = normalizedParties.find(p =>
      (p.name || '').toLowerCase().includes('virada') ||
      (p.name || '').toLowerCase().includes('réveillon') ||
      (p.name || '').toLowerCase().includes('reveillon')
    );
    if (existing) {
      setIsEventsExpanded(true);
      setIsApoioMenuOpen(false);
      setExpandedPartyPayId(existing.id);
      return;
    }
    const newId = 'p_rev_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5);
    const newSpecial: PartyConfig = {
      id: newId,
      name: 'Réveillon Virada',
      time: '20h até 04h',
      isSpecialShift: true,
      customPayMode: 'default_daily'
    };
    const updatedParties = [...normalizedParties, newSpecial];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
    setExpandedPartyPayId(newId);
  };

  const handleAddSpecialShift = () => {
    const newId = 'p_turno_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5);
    const defaultName = isNewYearsDay ? 'Turno Ano Novo' : 'Turno Especial';
    const defaultTime = isNewYearsDay ? '10h até 18h' : '20h até 04h';
    const newSpecial: PartyConfig = {
      id: newId,
      name: defaultName,
      time: defaultTime,
      isSpecialShift: true,
      customPayMode: 'default_daily'
    };
    const updatedParties = [...normalizedParties, newSpecial];
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: true,
      parties: updatedParties
    });
    setIsEventsExpanded(true);
    setIsApoioMenuOpen(false);
    setExpandedPartyPayId(newId);
  };

  const handleApplyReveillonPreset = () => {
    if (isNewYearsEve) {
      const hasVirada = normalizedParties.some(p =>
        (p.name || '').toLowerCase().includes('virada') ||
        (p.name || '').toLowerCase().includes('réveillon') ||
        (p.name || '').toLowerCase().includes('reveillon')
      );
      let updatedParties = normalizedParties;
      let createdId: string | null = null;
      if (!hasVirada) {
        createdId = 'p_rev_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 5);
        updatedParties = [
          ...normalizedParties,
          {
            id: createdId,
            name: 'Réveillon Virada',
            time: '20h até 04h',
            isSpecialShift: true,
            customPayMode: 'default_daily'
          }
        ];
      }
      onUpdateDayConfig(selectedDayStr, {
        ...dayConfig,
        isCommon: true,
        isParty: updatedParties.length > 0,
        parties: updatedParties
      });
      if (createdId) setExpandedPartyPayId(createdId);
      setIsEventsExpanded(true);
    } else if (isNewYearsDay) {
      onUpdateDayConfig(selectedDayStr, {
        ...dayConfig,
        isCommon: true
      });
      // Update any existing CCSP assignments with undefined/default shift to Ano Novo (10h - 18h)
      employees.forEach(emp => {
        const hasPendingCcsp = (emp.workDays || []).some(
          d => d.date === selectedDayStr && d.type === 'common' && !d.isCancelled &&
          (!d.shift || d.shift === 'Definir Horário' || d.shift.startsWith('Brinquedoteca'))
        );
        if (hasPendingCcsp) {
          const newDays = emp.workDays.map(d =>
            d.date === selectedDayStr && d.type === 'common' && !d.isCancelled &&
            (!d.shift || d.shift === 'Definir Horário' || d.shift.startsWith('Brinquedoteca'))
              ? { ...d, shift: 'Ano Novo (10h - 18h)' }
              : d
          );
          onUpdateDays(emp.id, newDays);
        }
      });
      setIsEventsExpanded(true);
    }
  };

  const handleUpdatePartyFields = (partyId: string, patch: Partial<PartyConfig>) => {
    const updatedParties = normalizedParties.map(p =>
      p.id === partyId ? { ...p, ...patch } : p
    );
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: updatedParties.length > 0,
      parties: updatedParties
    });
  };

  const handleUpdateParty = (partyId: string, field: 'name' | 'time', value: string) => {
    handleUpdatePartyFields(partyId, { [field]: value });
  };

  const computeSlotPayFields = (party: PartyConfig, employee: Employee) => {
    const mode = party.customPayMode || 'default_party';
    const val = Math.max(0, Number(party.customPayValue || 0));
    const dueDateOverride = party.customPaymentDueDate && /^\d{4}-\d{2}-\d{2}$/.test(party.customPaymentDueDate)
      ? party.customPaymentDueDate
      : undefined;

    if (mode === 'default_daily') {
      return {
        isCustomPay: true,
        isReducedHours: false,
        customHoursText: `${party.name || 'Turno'} (Diária CCSP)`,
        customTotalPay: employee.dailyRate || 0,
        customPaymentDueDate: dueDateOverride
      };
    }
    if (mode === 'fixed') {
      return {
        isCustomPay: true,
        isReducedHours: false,
        customHoursText: party.name || 'Valor Combinado',
        customTotalPay: val,
        customPaymentDueDate: dueDateOverride
      };
    }
    if (mode === 'bonus') {
      return {
        isCustomPay: true,
        isReducedHours: false,
        customHoursText: val > 0 ? `${party.name || 'Turno'} (+${formatCurrency(val)})` : (party.name || 'Diária + Adicional'),
        customTotalPay: (employee.dailyRate || 0) + val,
        customPaymentDueDate: dueDateOverride
      };
    }
    return {
      isCustomPay: false,
      isReducedHours: false,
      customHoursText: undefined,
      customTotalPay: undefined,
      customPaymentDueDate: dueDateOverride
    };
  };

  const handleApplyPartyPayToAssigned = (party: PartyConfig) => {
    employees.forEach(emp => {
      const hasThisParty = (emp.workDays || []).some(
        d => d.date === selectedDayStr && d.type === 'party' && !d.isCancelled &&
        (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name)
      );
      if (!hasThisParty) return;

      const payFields = computeSlotPayFields(party, emp);
      const updatedDays = emp.workDays.map(d => {
        const isMatch = d.date === selectedDayStr && d.type === 'party' && !d.isCancelled &&
          (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name);
        if (!isMatch) return d;

        const next: WorkDay = {
          ...d,
          partyName: party.name,
          shift: party.time || d.shift || ''
        };
        if (payFields.isCustomPay) {
          next.isCustomPay = true;
          next.isReducedHours = false;
          next.customHoursText = payFields.customHoursText;
          next.customTotalPay = payFields.customTotalPay;
        } else {
          next.isCustomPay = false;
          if (!d.isReducedHours) {
            delete next.customHoursText;
            delete next.customTotalPay;
          }
        }
        if (payFields.customPaymentDueDate) {
          next.customPaymentDueDate = payFields.customPaymentDueDate;
        } else {
          delete next.customPaymentDueDate;
        }
        return next;
      });
      onUpdateDays(emp.id, updatedDays);
    });
  };

  const handleRemoveParty = (partyId: string) => {
    const updatedParties = normalizedParties.filter(p => p.id !== partyId);
    onUpdateDayConfig(selectedDayStr, {
      ...dayConfig,
      isParty: updatedParties.length > 0,
      parties: updatedParties
    });

    // Clean up employees scheduled for this deleted party on selectedDayStr
    employees.forEach(emp => {
      const isAssigned = emp.workDays.some(d => 
        d.date === selectedDayStr && 
        d.type === 'party' && 
        (d.partyId === partyId || (!d.partyId && partyId === 'default_party'))
      );
      if (isAssigned) {
        const newDays = emp.workDays.filter(d => 
          !(d.date === selectedDayStr && d.type === 'party' && (d.partyId === partyId || (!d.partyId && partyId === 'default_party')))
        );
        onUpdateDays(emp.id, newDays);
      }
    });
  };

  const sortByName = (a: Employee, b: Employee) => {
    const nameA = a.artisticName || a.name || '';
    const nameB = b.artisticName || b.name || '';
    return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
  };

  const normalizeSearch = (val: string) =>
    val
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const normalizedQuery = normalizeSearch(searchQuery);
  const hasActiveSearch = normalizedQuery.length > 0;

  const matchesSearch = (emp: Employee) => {
    if (!normalizedQuery) return true;
    const nameMatch = normalizeSearch(emp.name || '').includes(normalizedQuery);
    const artisticMatch = emp.artisticName ? normalizeSearch(emp.artisticName).includes(normalizedQuery) : false;
    return nameMatch || artisticMatch;
  };

  const employeesWorking = React.useMemo(() => {
    if (!selectedDayStr) return [];
    return employees
      .filter(emp => emp.workDays.some(d => d.date === selectedDayStr && !d.isCancelled))
      .sort(sortByName);
  }, [employees, selectedDayStr]);

  const filteredWorking = React.useMemo(() => {
    if (!normalizedQuery) return employeesWorking;
    return employeesWorking.filter(matchesSearch);
  }, [employeesWorking, normalizedQuery]);

  const filteredAvailable = React.useMemo(() => {
    if (!selectedDayStr) return [];
    return employees.filter(emp =>
      emp.status !== 'inactive' &&
      !emp.workDays.some(d => d.date === selectedDayStr && !d.isCancelled) &&
      matchesSearch(emp)
    );
  }, [employees, selectedDayStr, normalizedQuery]);

  const availableMarked = React.useMemo(() => {
    return filteredAvailable
      .filter(emp => {
        const commonAvailable = !!dayConfig?.isCommon && 
          (emp.availabilities?.includes(selectedDayStr) || emp.availabilities?.includes(`${selectedDayStr}_common`));
        const partyAvailable = (normalizedParties.length > 0 || !!dayConfig?.isParty) && 
          (emp.availabilities?.some(av => av.startsWith(`${selectedDayStr}_party`)));
        return commonAvailable || partyAvailable;
      })
      .sort(sortByName);
  }, [filteredAvailable, dayConfig, normalizedParties, selectedDayStr]);

  const availableOthers = React.useMemo(() => {
    return filteredAvailable
      .filter(emp => {
        const commonAvailable = !!dayConfig?.isCommon && 
          (emp.availabilities?.includes(selectedDayStr) || emp.availabilities?.includes(`${selectedDayStr}_common`));
        const partyAvailable = (normalizedParties.length > 0 || !!dayConfig?.isParty) && 
          (emp.availabilities?.some(av => av.startsWith(`${selectedDayStr}_party`)));
        return !commonAvailable && !partyAvailable;
      })
      .sort(sortByName);
  }, [filteredAvailable, dayConfig, normalizedParties, selectedDayStr]);

  // Main assignment function supporting multiple assignments per person per day (CCSP + Parties)
  const assignEmployee = (employee: Employee, targetType: 'common' | 'party', party?: PartyConfig, isManualAssignment?: boolean) => {
    const currentWorkDays = employee.workDays || [];

    if (targetType === 'common') {
      const existingCommon = currentWorkDays.find(d => d.date === selectedDayStr && d.type === 'common' && !d.isCancelled);
      if (existingCommon) {
        // Toggle OFF CCSP only (leaves any party workdays on this date intact!)
        const newDays = currentWorkDays.filter(d => !(d.date === selectedDayStr && d.type === 'common'));
        onUpdateDays(employee.id, newDays);
        return;
      }

      const hadCommonAvail = (employee.availabilities || []).some(a => a === selectedDayStr || a === `${selectedDayStr}_common`);
      const defaultShift = isNewYearsEve
        ? 'Réveillon Dia (9h - 18h)'
        : isNewYearsDay
          ? 'Ano Novo (10h - 18h)'
          : (selectedDay && isSunday(selectedDay))
            ? 'Brinquedoteca (9h - 18h)'
            : 'Brinquedoteca 1 (9h - 18h)';
      const newDays: WorkDay[] = [...currentWorkDays, {
        id: `${selectedDayStr}_common_${Date.now()}`,
        date: selectedDayStr,
        type: 'common',
        shift: defaultShift,
        extraHours: 0,
        dailyRateAtTime: employee.dailyRate,
        partyRateAtTime: employee.partyRate,
        extraHourRateAtTime: (employee.extraHourRate && employee.extraHourRate > 0) ? employee.extraHourRate : 30,
        levelAtTime: employee.level,
        isManualAssignment: isManualAssignment !== undefined ? isManualAssignment : !hadCommonAvail
      }];
      onUpdateDays(employee.id, newDays);
    } else if (targetType === 'party' && party) {
      const isThisParty = (d: WorkDay) => 
        d.date === selectedDayStr && 
        d.type === 'party' && 
        !d.isCancelled &&
        (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name);

      const existingParty = currentWorkDays.find(isThisParty);
      if (existingParty) {
        // Toggle OFF this specific party only (leaves CCSP or other parties intact!)
        const newDays = currentWorkDays.filter(d => !isThisParty(d));
        onUpdateDays(employee.id, newDays);
        return;
      }

      const isPartyGeneral = (employee.availabilities || []).includes(`${selectedDayStr}_party`);
      const hadPartyAvail = isPartyGeneral || (employee.availabilities || []).includes(`${selectedDayStr}_party_${party.id}`);

      const isOffice = isSlotOffice(party);
      const isJanitor = isSlotJanitor(party);

      let customTotalPay: number | undefined = undefined;
      let isReducedHours = false;
      let isCustomPay = false;
      let customHoursText = '';
      let customPaymentDueDate: string | undefined = undefined;

      if (isOffice) {
        const timeStr = party.time || dayConfig?.partyTime || '';
        const parts = timeStr.split(/\s*até\s*/i);
        let hours = 0;
        if (parts.length === 2) {
          const s = parts[0].replace(/h$/i, '').trim();
          const e = parts[1].replace(/h$/i, '').trim();
          const parseTime = (t: string) => {
            const [h, m] = t.split(':').map(Number);
            return (h || 0) + (m || 0) / 60;
          };
          if (s.includes(':') && e.includes(':')) {
            const startH = parseTime(s);
            const endH = parseTime(e);
            hours = endH >= startH ? endH - startH : (endH + 24) - startH;
          }
        }
        isReducedHours = true;
        const formattedHours = hours > 0 ? hours.toString().replace('.', ',') + 'h' : 'Acordo';
        customHoursText = `${formattedHours} (Escritório)`;
        customTotalPay = hours > 0 ? hours * (employee.officeHourRate || 0) : 0;
      } else if (isJanitor) {
        isReducedHours = true;
        customHoursText = 'Zeladoria';
        customTotalPay = employee.janitorRate || 0;
      } else {
        const slotPay = computeSlotPayFields(party, employee);
        if (slotPay.isCustomPay) {
          isCustomPay = true;
          customTotalPay = slotPay.customTotalPay;
          customHoursText = slotPay.customHoursText || '';
        }
        if (slotPay.customPaymentDueDate) {
          customPaymentDueDate = slotPay.customPaymentDueDate;
        }
      }

      const newDays: WorkDay[] = [...currentWorkDays, {
        id: `${selectedDayStr}_party_${party.id}_${Date.now()}`,
        date: selectedDayStr,
        type: 'party',
        partyId: party.id,
        partyName: party.name,
        shift: party.time || dayConfig?.partyTime || '',
        extraHours: 0,
        dailyRateAtTime: employee.dailyRate,
        partyRateAtTime: employee.partyRate,
        extraHourRateAtTime: (employee.extraHourRate && employee.extraHourRate > 0) ? employee.extraHourRate : 30,
        levelAtTime: employee.level,
        isManualAssignment: isManualAssignment !== undefined ? isManualAssignment : !hadPartyAvail,
        ...((isOffice || isJanitor) && {
          isReducedHours,
          customHoursText,
          customTotalPay
        }),
        ...(isCustomPay && {
          isCustomPay,
          customHoursText,
          customTotalPay
        }),
        ...(customPaymentDueDate && {
          customPaymentDueDate
        })
      }];
      onUpdateDays(employee.id, newDays);
    }
  };

  const handleAssignClick = (employee: Employee, targetType: 'common' | 'party', party?: PartyConfig) => {
    const currentWorkDays = employee.workDays || [];

    // If toggling off, do not prompt
    if (targetType === 'common') {
      const existingCommon = currentWorkDays.find(d => d.date === selectedDayStr && d.type === 'common' && !d.isCancelled);
      if (existingCommon) {
        assignEmployee(employee, 'common');
        return;
      }
    } else if (targetType === 'party' && party) {
      const isThisParty = (d: WorkDay) => 
        d.date === selectedDayStr && 
        d.type === 'party' && 
        !d.isCancelled &&
        (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name);
      const existingParty = currentWorkDays.find(isThisParty);
      if (existingParty) {
        assignEmployee(employee, 'party', party);
        return;
      }
    }

    // Check availability
    let hasAvail = false;
    let targetActivityName = '';

    if (targetType === 'common') {
      targetActivityName = 'CCSP';
      hasAvail = (employee.availabilities?.includes(selectedDayStr) || employee.availabilities?.includes(`${selectedDayStr}_common`));
    } else if (targetType === 'party' && party) {
      targetActivityName = party.name || 'Festa';
      const isDispPartyGeneral = employee.availabilities?.includes(`${selectedDayStr}_party`);
      hasAvail = isDispPartyGeneral || !!employee.availabilities?.includes(`${selectedDayStr}_party_${party.id}`);
    }

    if (hasAvail) {
      assignEmployee(employee, targetType, party, false);
      return;
    }

    // Not marked: gather marked details and show confirmation modal
    const dayAvails = (employee.availabilities || []).filter(a => a === selectedDayStr || a.startsWith(`${selectedDayStr}_`));
    const markedLabels: string[] = [];
    if (dayAvails.some(a => a === selectedDayStr || a === `${selectedDayStr}_common`)) {
      markedLabels.push('CCSP');
    }
    const partyAvails = dayAvails.filter(a => a.startsWith(`${selectedDayStr}_party`));
    partyAvails.forEach(a => {
      if (a === `${selectedDayStr}_party`) {
        markedLabels.push(dayConfig.parties?.[0]?.name || 'Festa');
      } else {
        const pId = a.replace(`${selectedDayStr}_party_`, '');
        const p = dayConfig.parties?.find(partyItem => partyItem.id === pId);
        markedLabels.push(p ? p.name : 'Festa');
      }
    });

    const markedSummary = markedLabels.length > 0 
      ? markedLabels.join(', ')
      : 'Nenhuma disponibilidade informada para este dia';

    setManualOverrideTarget({
      employee,
      targetType,
      party,
      targetActivityName,
      markedSummary
    });
  };

  const removeAllWork = (employee: Employee) => {
    const newDays = employee.workDays.filter(d => d.date !== selectedDayStr);
    onUpdateDays(employee.id, newDays);
  };

  const removeSingleWork = (employee: Employee, targetWorkDay: WorkDay) => {
    const newDays = employee.workDays.filter(d => d !== targetWorkDay);
    onUpdateDays(employee.id, newDays);
  };

  const updateShift = (employee: Employee, shiftStr: string, customDetails?: CustomShiftDetails) => {
    const newDays = employee.workDays.map(d => 
      d.date === selectedDayStr && d.type === 'common' && !d.isCancelled
        ? applyShiftUpdateToWorkDay(d, shiftStr, customDetails)
        : d
    );
    onUpdateDays(employee.id, newDays);
  };

  const updateExtraHours = (employee: Employee, hours: number) => {
    const defaultRate = (employee.extraHourRate && employee.extraHourRate > 0) ? employee.extraHourRate : 30;
    const newDays = employee.workDays.map(d => 
      d.date === selectedDayStr && !d.isCancelled ? { 
        ...d, 
        extraHours: hours,
        extraHourRateAtTime: (d.extraHourRateAtTime && d.extraHourRateAtTime > 0)
          ? d.extraHourRateAtTime
          : defaultRate
      } : d
    );
    onUpdateDays(employee.id, newDays);
  };

  const setDayWorkMode = (
    employee: Employee, 
    mode: 'normal' | 'reduced' | 'overnight',
    options?: {
      customHours?: string;
      customPay?: number;
      overnightHours?: string;
      overnightPay?: number;
    }
  ) => {
    const newDays = employee.workDays.map(d => {
      if (d.date === selectedDayStr && !d.isCancelled) {
        const updated: WorkDay = { ...d };
        if (mode === 'normal') {
          updated.isReducedHours = false;
          updated.isOvernight = false;
          delete updated.customHoursText;
          delete updated.customTotalPay;
          delete updated.overnightHoursText;
          delete updated.overnightPay;
        } else if (mode === 'reduced') {
          updated.isReducedHours = true;
          updated.isOvernight = false;
          updated.customHoursText = options?.customHours !== undefined ? options.customHours : (d.customHoursText || '01h30m');
          updated.customTotalPay = options?.customPay !== undefined ? options.customPay : (d.customTotalPay !== undefined ? d.customTotalPay : 45.0);
          delete updated.overnightHoursText;
          delete updated.overnightPay;
        } else if (mode === 'overnight') {
          updated.isOvernight = true;
          updated.isReducedHours = false;
          updated.overnightHoursText = options?.overnightHours !== undefined ? options.overnightHours : (d.overnightHoursText || '22h às 08h');
          updated.overnightPay = options?.overnightPay !== undefined ? options.overnightPay : (d.overnightPay !== undefined ? d.overnightPay : 150.0);
          delete updated.customHoursText;
          delete updated.customTotalPay;
        }
        return updated;
      }
      return d;
    });
    onUpdateDays(employee.id, newDays);
  };

  const updateReducedHoursConfig = (employee: Employee, isReduced: boolean, customHours?: string, customPay?: number) => {
    if (isReduced) {
      setDayWorkMode(employee, 'reduced', { customHours, customPay });
    } else {
      setDayWorkMode(employee, 'normal');
    }
  };

  const updateOvernightConfig = (employee: Employee, isOvernight: boolean, overnightHours?: string, overnightPay?: number) => {
    if (isOvernight) {
      setDayWorkMode(employee, 'overnight', { overnightHours, overnightPay });
    } else {
      setDayWorkMode(employee, 'normal');
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && selectedDay && (
          <motion.div 
            key="day-management-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="bg-brand-card border border-brand-border w-full max-w-3xl md:max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[90vh] max-h-[90vh]"
          >
            {/* Header */}
            <div className={cn(
              "p-4 md:p-6 border-b border-brand-border flex items-center justify-between transition-colors",
              hasColoniaInDay
                ? "bg-gradient-to-r from-teal-950/60 via-cyan-950/40 to-amber-950/30"
                : "bg-brand-bg/30"
            )}>
              <div className="flex items-center gap-3 md:gap-4">
                <div className={cn(
                  "w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0",
                  hasColoniaInDay
                    ? "bg-gradient-to-br from-teal-500/25 to-amber-400/25 border border-teal-400/40 text-amber-300"
                    : "bg-brand-primary/20 text-brand-primary"
                )}>
                  {hasColoniaInDay ? <Sun size={22} className="md:w-6 md:h-6 text-amber-300" /> : <Users size={20} className="md:w-6 md:h-6" />}
                </div>
                <div>
                  <h3 className="text-lg md:text-2xl font-black text-white capitalize leading-tight flex items-center gap-2 flex-wrap">
                    <span>{format(selectedDay, "dd 'de' MMMM", { locale: ptBR })}</span>
                    {hasColoniaInDay && (
                      <span className="text-[10px] md:text-xs font-extrabold text-teal-200 bg-teal-500/20 border border-teal-400/45 px-2 py-0.5 rounded-md inline-flex items-center gap-1 normal-case">
                        <Sun size={11} className="text-amber-300" />
                        Colônia CCSP
                      </span>
                    )}
                  </h3>
                  <p className="text-xs md:text-sm text-gray-400 font-medium">{format(selectedDay, "EEEE", { locale: ptBR })}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 md:gap-2">
                <button 
                  onClick={() => {
                    setIsSearchOpen(!isSearchOpen);
                    if (isSearchOpen) setSearchQuery('');
                  }}
                  className={cn(
                    "p-1.5 md:p-2 rounded-lg transition-all flex items-center gap-1.5",
                    isSearchOpen || searchQuery
                      ? "text-brand-primary bg-brand-primary/10 border border-brand-primary/30"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  )}
                  title={isSearchOpen ? "Fechar busca" : "Buscar recreador"}
                >
                  <Search size={18} className="md:w-5 md:h-5" />
                </button>
                <button 
                  onClick={onCopyTeam}
                  className="p-1.5 md:p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                  title="Copiar Time"
                >
                  <Copy size={18} className="md:w-5 md:h-5" />
                </button>
                <button 
                  onClick={onPasteTeam}
                  disabled={!copiedTeam}
                  className={cn(
                    "p-1.5 md:p-2 rounded-lg transition-all",
                    copiedTeam ? "text-brand-primary hover:bg-brand-primary/10" : "text-gray-600 cursor-not-allowed"
                  )}
                  title="Colar Time"
                >
                  <ClipboardPaste size={18} className="md:w-5 md:h-5" />
                </button>
                <div className="w-px h-5 md:h-6 bg-brand-border mx-1 md:mx-2" />
                <button onClick={onClose} className="text-gray-400 hover:text-white hover:bg-white/5 p-1.5 md:p-2 rounded-lg transition-all">
                  <X size={20} className="md:w-6 md:h-6" />
                </button>
              </div>
            </div>

            {/* Collapsible Search Input */}
            <AnimatePresence>
              {(isSearchOpen || searchQuery) && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="p-3 md:px-6 md:py-3 border-b border-brand-border bg-brand-bg/80 backdrop-blur-md overflow-hidden"
                >
                  <div className="relative flex items-center">
                    <Search className="absolute left-3.5 text-brand-primary shrink-0" size={16} />
                    <input 
                      type="text"
                      autoFocus
                      placeholder="Buscar recreador por nome ou nome artístico..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-brand-bg/90 border border-brand-primary/40 rounded-xl py-2 pl-10 pr-9 text-xs md:text-sm text-white placeholder-gray-400 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-all shadow-inner"
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 text-gray-400 hover:text-white text-xs font-bold p-1"
                        title="Limpar busca"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Day Configuration Section - Unified "INFOS DO DIA" */}
            <div className="relative z-30 bg-brand-bg/40 border-b border-brand-border p-3 md:px-6 transition-all">
              {/* Header Bar */}
              <div 
                onClick={() => setIsEventsExpanded(!isEventsExpanded)}
                className="flex items-center justify-between gap-2 cursor-pointer group select-none py-1"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="p-1.5 rounded-lg bg-brand-bg border border-brand-border text-gray-400 group-hover:text-white group-hover:border-brand-primary transition-all shrink-0">
                    {isEventsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                  <div className="truncate">
                    <h4 className="text-xs font-black text-gray-200 uppercase tracking-wider group-hover:text-brand-primary transition-colors flex items-center gap-2">
                      <span>INFOS DO DIA</span>
                    </h4>
                    <p className="text-[10px] text-gray-400 font-medium hidden sm:block">
                      {isEventsExpanded ? "Clique para recolher e focar nos recreadores" : "Clique para gerenciar festas, CCSP e abertura extra"}
                    </p>
                  </div>
                </div>

                {/* Summary Badges when Collapsed or Always Visible */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-[60%] justify-end">
                  {dayConfig.isCommon && (
                    <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/10 border border-brand-primary/30 px-2 py-0.5 rounded-md">
                      CCSP
                    </span>
                  )}
                  {normalizedParties.filter(p => !isSlotCoord(p) && !isSlotOffice(p) && !isSlotJanitor(p) && !isSlotSpecial(p) && !isSlotColonia(p)).length > 0 && (
                    <span className="text-[10px] font-bold text-brand-party bg-brand-party/40 border border-brand-party/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <span>🎉</span>
                      <span>
                        {normalizedParties.filter(p => !isSlotCoord(p) && !isSlotOffice(p) && !isSlotJanitor(p) && !isSlotSpecial(p) && !isSlotColonia(p)).length}{' '}
                        {normalizedParties.filter(p => !isSlotCoord(p) && !isSlotOffice(p) && !isSlotJanitor(p) && !isSlotSpecial(p) && !isSlotColonia(p)).length === 1 ? 'Festa' : 'Festas'}
                      </span>
                    </span>
                  )}
                  {normalizedParties.filter(p => isSlotColonia(p)).map((col, colIdx) => (
                    <span key={`${col.id || 'col'}_${colIdx}`} className="text-[10px] font-bold text-teal-200 bg-teal-500/20 border border-teal-400/50 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Sun size={11} className="text-amber-300" />
                      <span>{col.name}</span>
                    </span>
                  ))}
                  {normalizedParties.filter(p => isSlotSpecial(p)).map((sp, spIdx) => (
                    <span key={`${sp.id || 'sp'}_${spIdx}`} className="text-[10px] font-bold text-amber-200 bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Sparkles size={11} className="text-amber-300" />
                      <span>{sp.name}</span>
                    </span>
                  ))}
                  {normalizedParties.some(p => isSlotCoord(p)) && (
                    <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <ShieldCheck size={11} className="text-cyan-300" />
                      <span>Coordenação</span>
                    </span>
                  )}
                  {normalizedParties.some(p => isSlotOffice(p)) && (
                    <span className="text-[10px] font-bold text-blue-300 bg-blue-950/40 border border-blue-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Briefcase size={11} className="text-blue-300" />
                      <span>Escritório</span>
                    </span>
                  )}
                  {normalizedParties.some(p => isSlotJanitor(p)) && (
                    <span className="text-[10px] font-bold text-zinc-300 bg-zinc-950/40 border border-zinc-500/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Wrench size={11} className="text-zinc-300" />
                      <span>Zeladoria</span>
                    </span>
                  )}
                  {dayConfig.isExtraordinaryOpen && (
                    <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Zap size={11} className="fill-amber-400 text-amber-400" />
                      <span className="hidden xs:inline">Abertura Extra</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Expanded Content Area */}
              <AnimatePresence>
                {isEventsExpanded && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3 pt-3 pb-1 overflow-visible"
                  >
                    {/* Toggles & Add Party Button */}
                    <div className="flex flex-wrap items-center gap-2 max-w-full">
                      <button
                        onClick={() => onUpdateDayConfig(selectedDayStr, { ...dayConfig, isCommon: !dayConfig.isCommon })}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 transition-all active:scale-95 border",
                          dayConfig.isCommon !== false
                            ? "bg-emerald-600/30 text-emerald-300 border-emerald-500/80 ring-1 ring-emerald-500/30 shadow-sm shadow-emerald-500/20"
                            : "bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-500/70 border-emerald-500/30 hover:border-emerald-500/40"
                        )}
                      >
                        <div className={cn(
                          "flex items-center justify-center w-4 h-4 rounded-[4px] transition-all",
                          dayConfig.isCommon !== false 
                            ? "bg-emerald-500 text-slate-900 shadow-sm" 
                            : "bg-emerald-950/50 border border-emerald-500/40 text-transparent"
                        )}>
                          <Check size={12} strokeWidth={4} />
                        </div>
                        <span>CCSP</span>
                      </button>

                      {(() => {
                        const hasRegularParties = normalizedParties.some(p => !isSlotCoord(p) && !isSlotOffice(p) && !isSlotJanitor(p) && !isSlotSpecial(p) && !isSlotColonia(p));
                        const hasCoordination = normalizedParties.some(p => isSlotCoord(p));
                        const hasOffice = normalizedParties.some(p => isSlotOffice(p));
                        const hasJanitor = normalizedParties.some(p => isSlotJanitor(p));
                        const hasSpecial = normalizedParties.some(p => isSlotSpecial(p));
                        const hasColonia = normalizedParties.some(p => isSlotColonia(p));
                        
                        const hasAnyApoio = hasCoordination || hasOffice || hasJanitor || hasSpecial || hasColonia;

                        return (
                          <>
                            <button
                              onClick={handleAddParty}
                              className={cn(
                                "px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 border",
                                hasRegularParties
                                  ? "bg-brand-party/30 text-brand-party border-brand-party/80 ring-1 ring-brand-party/30 shadow-sm shadow-brand-party/20"
                                  : "bg-brand-party/20 hover:bg-brand-party/30 text-brand-party border-brand-party/40"
                              )}
                            >
                              <Plus size={14} />
                              <span>Festa</span>
                            </button>

                            <div className="relative">
                              <button
                                onClick={() => setIsApoioMenuOpen(p => !p)}
                                className={cn(
                                  "px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 border",
                                  hasAnyApoio
                                    ? "bg-slate-600/30 text-slate-200 border-slate-500/80 ring-1 ring-slate-500/30 shadow-sm shadow-slate-500/20"
                                    : "bg-slate-600/20 hover:bg-slate-600/30 text-slate-300 border-slate-500/40"
                                )}
                              >
                                <Plus size={14} />
                                <span>Atividades Extras</span>
                                <ChevronDown size={14} className={cn("transition-transform ml-0.5", isApoioMenuOpen && "rotate-180")} />
                              </button>

                              <AnimatePresence>
                                {isApoioMenuOpen && (
                                  <>
                                    <div className="fixed inset-0 z-40" onClick={() => setIsApoioMenuOpen(false)} />
                                    <motion.div
                                      initial={{ opacity: 0, y: -5, scale: 0.95 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      exit={{ opacity: 0, y: -5, scale: 0.95 }}
                                      transition={{ duration: 0.15 }}
                                      className="absolute top-full left-0 mt-2 min-w-[255px] max-w-[calc(100vw-3rem)] bg-slate-900 border border-brand-border p-1.5 rounded-xl shadow-2xl z-50 flex flex-col gap-1"
                                    >
                                      <button
                                        onClick={handleAddColoniaCcsp}
                                        className={cn(
                                          "w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors border",
                                          hasColonia
                                            ? "bg-teal-500/20 text-teal-100 border-teal-400/40"
                                            : "bg-teal-500/10 hover:bg-teal-500/20 text-teal-200 border-teal-500/25"
                                        )}
                                      >
                                        <Sun size={15} className="text-amber-300 shrink-0" />
                                        <div className="flex flex-col leading-tight">
                                          <span>Colônia CCSP</span>
                                          <span className="text-[10px] text-teal-300/80 font-medium">09h às 17h (Diária CCSP)</span>
                                        </div>
                                      </button>

                                      <button
                                        onClick={handleAddReveillonVirada}
                                        className={cn(
                                          "w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors",
                                          hasSpecial ? "bg-amber-500/15 text-amber-200" : "hover:bg-slate-800 text-amber-200"
                                        )}
                                      >
                                        <Sparkles size={15} className="text-amber-300 shrink-0" />
                                        <div className="flex flex-col leading-tight">
                                          <span>Réveillon Virada</span>
                                          <span className="text-[10px] text-amber-300/75 font-medium">20h às 04h (Turno Próprio)</span>
                                        </div>
                                      </button>

                                      <button
                                        onClick={handleAddSpecialShift}
                                        className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors hover:bg-slate-800 text-slate-200"
                                      >
                                        <Clock size={15} className="text-purple-300 shrink-0" />
                                        <span>Turno Especial (Personalizado)</span>
                                      </button>

                                      <div className="h-px bg-white/10 my-0.5" />

                                      <button
                                        onClick={handleAddCoordination}
                                        className={cn(
                                          "w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors",
                                          hasCoordination ? "bg-cyan-500/15 text-cyan-300" : "hover:bg-slate-800 text-slate-300"
                                        )}
                                      >
                                        <ShieldCheck size={15} className={hasCoordination ? "text-cyan-400" : "text-slate-400"} /> 
                                        Coordenação
                                      </button>
                                      
                                      <button
                                        onClick={handleAddOffice}
                                        className={cn(
                                          "w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors",
                                          hasOffice ? "bg-blue-500/15 text-blue-300" : "hover:bg-slate-800 text-slate-300"
                                        )}
                                      >
                                        <Briefcase size={15} className={hasOffice ? "text-blue-400" : "text-slate-400"} /> 
                                        Escritório
                                      </button>

                                      <button
                                        onClick={handleAddJanitor}
                                        className={cn(
                                          "w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors",
                                          hasJanitor ? "bg-zinc-500/20 text-zinc-300" : "hover:bg-slate-800 text-slate-300"
                                        )}
                                      >
                                        <Wrench size={15} className={hasJanitor ? "text-zinc-400" : "text-slate-400"} /> 
                                        Zeladoria
                                      </button>
                                    </motion.div>
                                  </>
                                )}
                              </AnimatePresence>
                            </div>

                            {isColoniaWeekDay && (
                              <button
                                type="button"
                                onClick={handleApplyColoniaWeekPreset}
                                className={cn(
                                  "px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 border shadow-sm",
                                  coloniaWeekApplied || isColoniaWeekFullyApplied
                                    ? "bg-teal-500/25 hover:bg-teal-500/35 text-teal-100 border-teal-400/60"
                                    : "bg-gradient-to-r from-teal-500/20 to-amber-500/15 hover:from-teal-500/30 hover:to-amber-500/25 text-teal-100 border-teal-400/50"
                                )}
                                title="Ativa Colônia CCSP (09h às 17h, diária CCSP) nos dias 18 a 22 de Janeiro preservando CCSP e festas existentes"
                              >
                                {coloniaWeekApplied ? (
                                  <>
                                    <Check size={14} className="text-teal-300 shrink-0" />
                                    <span>Semana 18–22/01 Aplicada!</span>
                                  </>
                                ) : isColoniaWeekFullyApplied ? (
                                  <>
                                    <Sun size={14} className="text-amber-300 shrink-0" />
                                    <span>Semana Colônia Ativa (18–22/01)</span>
                                  </>
                                ) : (
                                  <>
                                    <Sun size={14} className="text-amber-300 shrink-0" />
                                    <span>Aplicar Semana Colônia (18–22/01)</span>
                                  </>
                                )}
                              </button>
                            )}

                            {(isNewYearsEve || isNewYearsDay) && (
                              <button
                                type="button"
                                onClick={handleApplyReveillonPreset}
                                className="px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 border bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border-amber-400/50 shadow-sm"
                                title={isNewYearsEve ? 'Ativa CCSP (9h-18h) e cria turno próprio Réveillon Virada (20h-04h)' : 'Configura CCSP Ano Novo (10h-18h)'}
                              >
                                <span>{isNewYearsEve ? 'Padrão 31/12 (9h-18h + Virada 20h-04h)' : 'Padrão 01/01 (10h-18h)'}</span>
                              </button>
                            )}
                          </>
                        );
                      })()}

                      <div className="hidden sm:block w-px h-6 bg-brand-border/60 mx-1" />

                      <button
                        onClick={() => {
                          const isOpening = !dayConfig.isExtraordinaryOpen;
                          let lockedMap = dayConfig.extraordinaryLockedAvailabilities;
                          if (isOpening && !lockedMap) {
                            lockedMap = {};
                            employees.forEach(emp => {
                              const dateStr = selectedDayStr;
                              const empAvails = (emp.availabilities || []).filter(a => a === dateStr || a.startsWith(`${dateStr}_`));
                              if (empAvails.length > 0) {
                                lockedMap![emp.id] = empAvails;
                              }
                            });
                          }
                          onUpdateDayConfig(selectedDayStr, { 
                            ...dayConfig, 
                            isExtraordinaryOpen: isOpening,
                            extraordinaryLockedAvailabilities: lockedMap
                          });
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 transition-all active:scale-95 border",
                          dayConfig.isExtraordinaryOpen
                            ? "bg-amber-500/30 text-amber-300 border-amber-500/80 ring-1 ring-amber-500/30 shadow-sm shadow-amber-500/20"
                            : "bg-amber-600/10 hover:bg-amber-600/20 text-amber-500/70 border-amber-500/30 hover:border-amber-500/40"
                        )}
                        title="Abre este dia para novos envios de disponibilidade, porém trava remoções de quem já enviou."
                      >
                        <div className={cn(
                          "flex items-center justify-center w-4 h-4 rounded-[4px] transition-all",
                          dayConfig.isExtraordinaryOpen 
                            ? "bg-amber-500 text-amber-950 shadow-sm" 
                            : "bg-amber-950/50 border border-amber-500/40 text-transparent"
                        )}>
                          <Check size={12} strokeWidth={4} />
                        </div>
                        <span>Abertura Extra</span>
                      </button>
                    </div>

                    {/* Scrollable Area for Extraordinary Details & Parties List */}
                    {(dayConfig.isExtraordinaryOpen || normalizedParties.length > 0) && (
                      <div className="space-y-3 max-h-[40vh] sm:max-h-[45vh] overflow-y-auto pr-1.5 custom-scrollbar">
                    {/* Integrated Abertura Extra Details & Deadline */}
                    {dayConfig.isExtraordinaryOpen && (
                      <div className="space-y-2 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200 animate-in fade-in">
                        <div className="flex items-center gap-2">
                          <Zap size={15} className="text-amber-400 shrink-0 fill-amber-400" />
                          <span className="font-bold text-amber-300">Abertura Extra Ativa</span>
                        </div>
                        
                        <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2 bg-amber-950/40 p-2.5 rounded-lg border border-amber-500/20">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 shrink-0">
                            <Clock size={13} className="text-amber-400" />
                            <span>Prazo limite:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 flex-1 w-full sm:w-auto">
                            <input 
                              type="datetime-local" 
                              value={dayConfig.extraordinaryDeadline || ''}
                              onChange={(e) => onUpdateDayConfig(selectedDayStr, { ...dayConfig, extraordinaryDeadline: e.target.value })}
                              className="bg-brand-bg border border-amber-500/40 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400 w-full sm:w-auto font-mono"
                            />
                            {dayConfig.extraordinaryDeadline && (
                              <button
                                type="button"
                                onClick={() => onUpdateDayConfig(selectedDayStr, { ...dayConfig, extraordinaryDeadline: '' })}
                                className="text-[10px] text-amber-400/80 hover:text-amber-300 underline shrink-0"
                                title="Remover prazo e manter a abertura extra ativa indefinidamente"
                              >
                                Limpar prazo
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Escopo da Abertura Extra */}
                        <div className="pt-2 border-t border-amber-500/20 space-y-2">
                          {/* Seleção Granular por Evento/Opção no Dia */}
                          <div className="bg-brand-bg/80 border border-amber-500/30 p-3 rounded-xl space-y-2">
                            <div className="flex items-center justify-between pb-1 border-b border-amber-500/20">
                              <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                                <Target size={13} className="text-amber-400" />
                                <span>Opções Liberadas nesta Abertura Extra:</span>
                              </label>
                              <span className="text-[10px] text-amber-400/80 font-mono hidden xs:inline">
                                (Marque os itens abertos)
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {/* Opção CCSP */}
                              {dayConfig.isCommon && (
                                <label className="flex items-center justify-between p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 cursor-pointer hover:bg-emerald-950/50 transition-all">
                                  <div className="flex items-center gap-2">
                                    <input 
                                      type="checkbox"
                                      checked={
                                        !dayConfig.extraordinaryScope || 
                                        dayConfig.extraordinaryScope === 'all' || 
                                        dayConfig.extraordinaryScope === 'ccsp' ||
                                        !!dayConfig.extraordinaryCcspOpen
                                      }
                                      onChange={(e) => {
                                        const isChecked = e.target.checked;
                                        const allPartyIds = normalizedParties.map(item => item.id);
                                        const activePartyIds = dayConfig.extraordinaryPartyIds || (dayConfig.extraordinaryScope === 'ccsp' ? [] : allPartyIds);

                                        let nextScope: DayConfig['extraordinaryScope'] = 'custom';
                                        if (isChecked && activePartyIds.length === allPartyIds.length) {
                                          nextScope = 'all';
                                        } else if (!isChecked && activePartyIds.length > 0) {
                                          nextScope = 'parties';
                                        } else if (isChecked && activePartyIds.length === 0) {
                                          nextScope = 'ccsp';
                                        }

                                        onUpdateDayConfig(selectedDayStr, {
                                          ...dayConfig,
                                          extraordinaryScope: nextScope,
                                          extraordinaryCcspOpen: isChecked,
                                          extraordinaryPartyIds: activePartyIds
                                        });
                                      }}
                                      className="rounded border-emerald-400 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                                    />
                                    <span className="text-xs font-bold text-emerald-200">🏢 CCSP (Sede)</span>
                                  </div>
                                  <span className="text-[10px] text-emerald-300/80 font-medium bg-emerald-500/20 px-2 py-0.5 rounded-full">
                                    Escala CCSP
                                  </span>
                                </label>
                              )}

                              {/* Lista de Festas e Apoios */}
                              {normalizedParties.map((p, pIdx) => {
                                const allPartyIds = normalizedParties.map(item => item.id);
                                const isPartyActive = (
                                  !dayConfig.extraordinaryScope || 
                                  dayConfig.extraordinaryScope === 'all' || 
                                  (dayConfig.extraordinaryScope === 'parties' && (!dayConfig.extraordinaryPartyIds || dayConfig.extraordinaryPartyIds.length === 0)) ||
                                  (dayConfig.extraordinaryPartyIds && dayConfig.extraordinaryPartyIds.includes(p.id))
                                );

                                const isCoord = (p.name || '').toLowerCase().includes('coordena');
                                const isOffice = (p.name || '').toLowerCase().includes('escritório') || (p.name || '').toLowerCase().includes('escritorio');
                                const isJanitor = (p.name || '').toLowerCase().includes('zelador');
                                const isColonia = isSlotColonia(p);

                                return (
                                  <label 
                                    key={`${p.id || 'p'}_${pIdx}`} 
                                    className={cn(
                                      "flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-all",
                                      isColonia
                                        ? "bg-teal-950/45 border-teal-400/45 hover:bg-teal-950/65"
                                        : isCoord
                                          ? "bg-cyan-950/40 border-cyan-500/40 hover:bg-cyan-950/60"
                                          : isOffice
                                            ? "bg-blue-950/40 border-blue-500/40 hover:bg-blue-950/60"
                                            : isJanitor
                                              ? "bg-zinc-950/40 border-zinc-500/40 hover:bg-zinc-900/60"
                                              : "bg-brand-party/30 border-brand-party/30 hover:bg-brand-party/50"
                                    )}
                                  >
                                    <div className="flex items-center gap-2">
                                      <input 
                                        type="checkbox"
                                        checked={isPartyActive}
                                        onChange={(e) => {
                                          const isChecked = e.target.checked;
                                          let currentActiveIds = dayConfig.extraordinaryPartyIds 
                                            ? [...dayConfig.extraordinaryPartyIds]
                                            : (dayConfig.extraordinaryScope === 'ccsp' ? [] : allPartyIds);

                                          if (isChecked) {
                                            if (!currentActiveIds.includes(p.id)) {
                                              currentActiveIds.push(p.id);
                                            }
                                          } else {
                                            currentActiveIds = currentActiveIds.filter(id => id !== p.id);
                                          }

                                          const isCcspActive = (
                                            !dayConfig.extraordinaryScope || 
                                            dayConfig.extraordinaryScope === 'all' || 
                                            dayConfig.extraordinaryScope === 'ccsp' ||
                                            !!dayConfig.extraordinaryCcspOpen
                                          );

                                          let nextScope: DayConfig['extraordinaryScope'] = 'custom';
                                          if (currentActiveIds.length === allPartyIds.length && isCcspActive) {
                                            nextScope = 'all';
                                          } else if (currentActiveIds.length === allPartyIds.length && !isCcspActive) {
                                            nextScope = 'parties';
                                          } else if (currentActiveIds.length === 0 && isCcspActive) {
                                            nextScope = 'ccsp';
                                          }

                                          onUpdateDayConfig(selectedDayStr, {
                                            ...dayConfig,
                                            extraordinaryScope: nextScope,
                                            extraordinaryPartyIds: currentActiveIds,
                                            extraordinaryCcspOpen: isCcspActive
                                          });
                                        }}
                                        className={cn(
                                          "rounded w-4 h-4 cursor-pointer",
                                          isColonia
                                            ? "border-teal-400 text-teal-500 focus:ring-teal-500"
                                            : isCoord 
                                              ? "border-cyan-400 text-cyan-500 focus:ring-cyan-500" 
                                              : isOffice 
                                                ? "border-blue-400 text-blue-500 focus:ring-blue-500" 
                                                : isJanitor 
                                                  ? "border-zinc-400 text-zinc-400 focus:ring-zinc-400" 
                                                  : isSlotSpecial(p)
                                                    ? "border-amber-400 text-amber-500 focus:ring-amber-500"
                                                    : "border-brand-party text-brand-party focus:ring-brand-party"
                                        )}
                                      />
                                      <div className="flex items-center gap-1.5">
                                        {isColonia ? (
                                          <Sun size={14} className="text-amber-300 shrink-0" />
                                        ) : isCoord ? (
                                          <ShieldCheck size={14} className="text-cyan-400 shrink-0" />
                                        ) : isOffice ? (
                                          <Briefcase size={14} className="text-blue-400 shrink-0" />
                                        ) : isJanitor ? (
                                          <Wrench size={14} className="text-zinc-400 shrink-0" />
                                        ) : isSlotSpecial(p) ? (
                                          <Sparkles size={14} className="text-amber-300 shrink-0" />
                                        ) : (
                                          <span className="text-xs select-none">🎉</span>
                                        )}
                                        <span className={cn(
                                          "text-xs font-bold",
                                          isColonia ? "text-teal-200" : isCoord ? "text-cyan-300" : isOffice ? "text-blue-300" : isJanitor ? "text-zinc-300" : isSlotSpecial(p) ? "text-amber-200" : "text-brand-party"
                                        )}>
                                          {p.name || 'Festa'}
                                        </span>
                                      </div>
                                    </div>
                                    {p.time && (
                                      <span className={cn(
                                        "text-[10px] font-mono px-2 py-0.5 rounded-full border",
                                        isColonia
                                          ? "text-teal-200 bg-teal-500/20 border-teal-400/35"
                                          : isCoord 
                                            ? "text-cyan-300/90 bg-cyan-500/20 border-cyan-500/30" 
                                            : isOffice 
                                              ? "text-blue-300/90 bg-blue-500/20 border-blue-500/30" 
                                              : isJanitor 
                                                ? "text-zinc-300/90 bg-zinc-500/20 border-zinc-500/30" 
                                                : isSlotSpecial(p)
                                                  ? "text-amber-200/90 bg-amber-500/20 border-amber-500/30"
                                                  : "text-brand-party/80 bg-brand-party/20 border-brand-party/30"
                                      )}>
                                        {p.time}
                                      </span>
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Integrated Parties & Special Shifts List */}
                    {normalizedParties.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {normalizedParties.map((party, idx) => {
                          const { start, end } = parsePartyTime(party.time);
                          const isCoord = isSlotCoord(party);
                          const isOffice = isSlotOffice(party);
                          const isJanitor = isSlotJanitor(party);
                          const isColonia = isSlotColonia(party);
                          const isSpecial = isSlotSpecial(party);
                          const isPayConfigOpen = expandedPartyPayId === party.id;
                          const payMode: SpecialPayMode = party.customPayMode || 'default_party';
                          const hasCustomSlotPay = (payMode !== 'default_party') || Boolean(party.customPaymentDueDate);

                          const assignedInSlotCount = employees.filter(emp =>
                            (emp.workDays || []).some(
                              d => d.date === selectedDayStr && d.type === 'party' && !d.isCancelled &&
                              (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name)
                            )
                          ).length;

                          const handleTimeUpdate = (newStart: string, newEnd: string) => {
                            let formatted = '';
                            const s = newStart.trim();
                            const e = newEnd.trim();
                            if (s && e) {
                              formatted = `${s}h até ${e}h`;
                            } else if (s) {
                              formatted = `${s}h`;
                            } else if (e) {
                              formatted = `até ${e}h`;
                            }
                            handleUpdateParty(party.id, 'time', formatted);
                          };

                          const payBadgeLabel = payMode === 'default_daily'
                            ? 'Diária CCSP'
                            : payMode === 'fixed'
                              ? `Fixo ${formatCurrency(party.customPayValue || 0)}`
                              : payMode === 'bonus'
                                ? `Diária + ${formatCurrency(party.customPayValue || 0)}`
                                : 'Taxa Festa';

                          return (
                            <div 
                              key={`${party.id || 'party'}_${idx}`} 
                              className={cn(
                                "rounded-xl p-2.5 animate-in fade-in border space-y-2",
                                isColonia
                                  ? "bg-gradient-to-r from-teal-950/60 via-cyan-950/40 to-amber-950/25 border-teal-400/50"
                                  : isSpecial
                                    ? "bg-amber-950/30 border-amber-400/45"
                                    : isCoord
                                      ? "bg-cyan-950/40 border-cyan-500/40"
                                      : isOffice
                                        ? "bg-blue-950/40 border-blue-500/40"
                                        : isJanitor
                                          ? "bg-zinc-950/40 border-zinc-500/40"
                                          : "bg-brand-party/25 border-brand-party/30"
                              )}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                <div className="flex items-center gap-1.5 flex-1 min-w-[150px]">
                                  {isColonia ? (
                                    <Sun size={18} className="text-amber-300 shrink-0" />
                                  ) : isSpecial ? (
                                    <Sparkles size={18} className="text-amber-300 shrink-0" />
                                  ) : isCoord ? (
                                    <ShieldCheck size={18} className="text-cyan-300 shrink-0" />
                                  ) : isOffice ? (
                                    <Briefcase size={18} className="text-blue-400 shrink-0" />
                                  ) : isJanitor ? (
                                    <Wrench size={18} className="text-zinc-400 shrink-0" />
                                  ) : (
                                    <span className="text-sm select-none">🎉</span>
                                  )}
                                  <input 
                                    type="text"
                                    placeholder={isColonia ? "Colônia CCSP" : isSpecial ? "Ex: Réveillon Virada" : isCoord ? "Coordenação" : isOffice ? "Escritório" : isJanitor ? "Zeladoria" : "Nome da Festa"}
                                    value={party.name}
                                    onChange={(e) => handleUpdateParty(party.id, 'name', e.target.value)}
                                    className={cn(
                                      "w-full bg-brand-bg border border-brand-border rounded-lg px-2.5 py-1.5 text-xs text-white font-bold placeholder-gray-500 focus:outline-none",
                                      isColonia ? "focus:border-teal-400 text-teal-100" : isSpecial ? "focus:border-amber-400 text-amber-100" : isCoord ? "focus:border-cyan-400 text-cyan-100" : isOffice ? "focus:border-blue-400 text-blue-100" : isJanitor ? "focus:border-zinc-400 text-zinc-100" : "focus:border-brand-party text-white"
                                    )}
                                  />
                                </div>

                                <div className="flex items-center justify-between sm:justify-start gap-1.5 flex-wrap">
                                  <div className={cn(
                                    "flex items-center gap-1 bg-brand-bg border border-brand-border rounded-lg px-2 py-1 text-xs text-white font-semibold",
                                    isColonia ? "focus-within:border-teal-400" : isSpecial ? "focus-within:border-amber-400" : isCoord ? "focus-within:border-cyan-400" : isOffice ? "focus-within:border-blue-400" : isJanitor ? "focus-within:border-zinc-400" : "focus-within:border-brand-party"
                                  )}>
                                    <span className={cn(
                                      "text-[10px] font-bold uppercase shrink-0 mr-0.5",
                                      isColonia ? "text-teal-300" : isSpecial ? "text-amber-300" : isCoord ? "text-cyan-300" : isOffice ? "text-blue-400" : isJanitor ? "text-zinc-400" : "text-brand-party"
                                    )}>Horário:</span>
                                    <input 
                                      type="text"
                                      placeholder="09"
                                      value={start}
                                      onChange={(e) => handleTimeUpdate(e.target.value, end)}
                                      className="w-12 bg-transparent text-center font-bold text-white focus:outline-none placeholder-gray-600 text-xs"
                                    />
                                    <span className="text-gray-400 font-bold text-[10px] select-none">h até</span>
                                    <input 
                                      type="text"
                                      placeholder="17"
                                      value={end}
                                      onChange={(e) => handleTimeUpdate(start, e.target.value)}
                                      className="w-12 bg-transparent text-center font-bold text-white focus:outline-none placeholder-gray-600 text-xs"
                                    />
                                    <span className="text-gray-400 font-bold text-[10px] select-none">h</span>
                                  </div>

                                  {!isOffice && !isJanitor && (
                                    <button
                                      type="button"
                                      onClick={() => setExpandedPartyPayId(isPayConfigOpen ? null : party.id)}
                                      className={cn(
                                        "px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition-colors",
                                        hasCustomSlotPay || isPayConfigOpen
                                          ? isColonia
                                            ? "bg-teal-500/20 text-teal-200 border-teal-400/50"
                                            : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                          : "bg-brand-bg text-gray-300 border-brand-border hover:border-emerald-500/40 hover:text-emerald-300"
                                      )}
                                      title="Ajustar valor padrão e vencimento deste turno"
                                    >
                                      <DollarSign size={12} className="shrink-0" />
                                      <span className="tabular-nums">{payBadgeLabel}</span>
                                      {(party.customPaymentDueDate || isReveillonViradaWorkDay({ date: selectedDayStr, partyId: party.id, partyName: party.name }) || isColoniaCcspWorkDay({ date: selectedDayStr, partyId: party.id, partyName: party.name })) && (
                                        <span className="text-[9px] text-cyan-300 font-mono">
                                          · {party.customPaymentDueDate
                                            ? format(parseISO(`${party.customPaymentDueDate}T12:00:00`), 'dd/MM')
                                            : format(addMonths(startOfMonth(parseISO(`${selectedDayStr}T12:00:00`)), 1), '15/MM')}
                                        </span>
                                      )}
                                    </button>
                                  )}

                                  <button 
                                    onClick={() => handleRemoveParty(party.id)}
                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                                    title="Excluir este evento/turno"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </div>

                              {/* Inline Pagamento Ajustável para este turno/evento */}
                              {isPayConfigOpen && !isOffice && !isJanitor && (
                                <div className="bg-brand-bg/75 border border-emerald-500/30 rounded-lg p-2.5 space-y-2 text-[11px]">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-emerald-300 flex items-center gap-1">
                                      <DollarSign size={13} />
                                      Pagamento Padrão do Turno ({party.name})
                                    </span>
                                    {assignedInSlotCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => handleApplyPartyPayToAssigned(party)}
                                        className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[10px] font-bold transition-colors"
                                      >
                                        Aplicar aos {assignedInSlotCount} já escalado(s)
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <div>
                                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">Regra de Valor</label>
                                      <select
                                        value={payMode}
                                        onChange={(e) => handleUpdatePartyFields(party.id, { customPayMode: e.target.value as SpecialPayMode })}
                                        className="w-full bg-brand-card border border-brand-border rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-400"
                                      >
                                        <option value="default_party">Taxa Festa do nível</option>
                                        <option value="default_daily">Diária CCSP do nível</option>
                                        <option value="fixed">Valor Fixo Combinado (R$)</option>
                                        <option value="bonus">Diária CCSP + Adicional (R$)</option>
                                      </select>
                                    </div>

                                    {(payMode === 'fixed' || payMode === 'bonus') && (
                                      <div>
                                        <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1">
                                          {payMode === 'fixed' ? 'Valor Fixo (R$)' : 'Adicional (R$)'}
                                        </label>
                                        <div className="relative">
                                          <span className="absolute left-2 top-1 text-[11px] text-gray-400 font-bold">R$</span>
                                          <input
                                            type="number"
                                            min="0"
                                            step="1"
                                            value={party.customPayValue ?? ''}
                                            onChange={(e) => handleUpdatePartyFields(party.id, { customPayValue: Math.max(0, Number(e.target.value) || 0) })}
                                            placeholder="0"
                                            className="w-full bg-brand-card border border-emerald-500/40 rounded py-1 pl-7 pr-2 text-xs font-bold text-emerald-300 focus:outline-none focus:border-emerald-400 tabular-nums"
                                          />
                                        </div>
                                      </div>
                                    )}

                                    <div>
                                      <label className="block text-[9px] font-bold text-gray-400 uppercase mb-1 flex items-center gap-1">
                                        <Calendar size={10} className="text-cyan-400" />
                                        Vencimento (Opcional)
                                      </label>
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="date"
                                          value={party.customPaymentDueDate || ''}
                                          onChange={(e) => handleUpdatePartyFields(party.id, { customPaymentDueDate: e.target.value || undefined })}
                                          className="w-full bg-brand-card border border-cyan-500/40 rounded px-2 py-1 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
                                        />
                                          {party.customPaymentDueDate && (
                                            <button
                                              type="button"
                                              onClick={() => handleUpdatePartyFields(party.id, { customPaymentDueDate: undefined })}
                                              className="text-[10px] text-gray-400 hover:text-white px-1.5 py-1 rounded bg-slate-800"
                                              title="Voltar para vencimento automático"
                                            >
                                              Auto
                                            </button>
                                          )}
                                        </div>
                                        {!party.customPaymentDueDate && (isReveillonViradaWorkDay({ date: selectedDayStr, partyId: party.id, partyName: party.name }) || isColoniaCcspWorkDay({ date: selectedDayStr, partyId: party.id, partyName: party.name })) && (
                                          <span className="block text-[9px] text-cyan-300/80 mt-0.5 font-medium">
                                            Padrão automático: {format(addMonths(startOfMonth(parseISO(`${selectedDayStr}T12:00:00`)), 1), '15/MM/yyyy')} ({isColonia ? 'lote mensal CCSP' : 'fechamento dez.'})
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Individual Deadline for Parties */}
                    {normalizedParties.length > 0 && (
                      <div className="pt-2 border-t border-brand-border/50">
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.preventDefault(); 
                            if (dayConfig.partyDeadline) {
                              onUpdateDayConfig(selectedDayStr, { ...dayConfig, partyDeadline: '' });
                            } else {
                              onUpdateDayConfig(selectedDayStr, { ...dayConfig, partyDeadline: `${selectedDayStr}T23:59` });
                            }
                          }}
                          className="flex items-center gap-2 text-xs select-none p-2 rounded-lg bg-brand-bg/50 border border-brand-border hover:border-brand-primary/50 transition-all w-full text-left"
                        >
                          <div className={cn(
                            "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                            dayConfig.partyDeadline ? "bg-brand-primary border-brand-primary text-brand-bg" : "bg-brand-bg border-brand-border"
                          )}>
                            {dayConfig.partyDeadline && (
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="w-2.5 h-2.5">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            )}
                          </div>
                          <span className="font-bold text-gray-300">Definir limite de envio para Festas/Eventos?</span>
                        </button>
                        
                        {dayConfig.partyDeadline && (
                          <div className="mt-2 ml-1 p-2.5 bg-brand-bg/80 border border-brand-primary/30 rounded-lg flex flex-col sm:flex-row sm:items-center gap-2 animate-in fade-in slide-in-from-top-1">
                            <Clock size={14} className="text-brand-primary shrink-0" />
                            <div className="flex flex-wrap items-center gap-2 flex-1">
                              <span className="text-[11px] font-bold text-brand-text">Prazo:</span>
                              <input 
                                type="datetime-local" 
                                value={dayConfig.partyDeadline}
                                onChange={(e) => onUpdateDayConfig(selectedDayStr, { ...dayConfig, partyDeadline: e.target.value })}
                                className="bg-brand-card border border-brand-border rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-brand-primary font-mono flex-1 sm:flex-none"
                              />
                            </div>
                            <span className="text-[10px] text-brand-muted leading-tight max-w-[200px]">
                              Após este prazo, a opção de envio de disponibilidade para festas neste dia será bloqueada.
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-6 md:gap-8 pb-44">
              {/* Working List */}
              <div className={cn(hasActiveSearch ? "order-2" : "order-1")}>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <span className="w-2 h-2 bg-brand-primary rounded-full"></span>
                    {hasActiveSearch
                      ? `Já escalados para este dia (${filteredWorking.length} de ${employeesWorking.length})`
                      : `Escalados para este dia (${employeesWorking.length})`}
                  </h4>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {filteredWorking.map(emp => {
                    const dayWorkDays = emp.workDays.filter(d => d.date === selectedDayStr && !d.isCancelled);
                    const hasCommon = dayWorkDays.some(d => d.type === 'common');
                    const commonWorkDay = dayWorkDays.find(d => d.type === 'common');
                    const partyWorkDays = dayWorkDays.filter(d => d.type === 'party');
                    const isExpanded = expandedEmployeeId === emp.id;

                    const hasAnyManualAssignment = dayWorkDays.some(d => {
                      if (d.isManualAssignment) return true;
                      if (d.type === 'common') {
                        const hadCommonAvail = (emp.availabilities || []).some(a => a === selectedDayStr || a === `${selectedDayStr}_common`);
                        return !hadCommonAvail;
                      } else if (d.type === 'party') {
                        const isPartyGeneral = (emp.availabilities || []).includes(`${selectedDayStr}_party`);
                        const hadPartyAvail = isPartyGeneral || (emp.availabilities || []).includes(`${selectedDayStr}_party_${d.partyId}`);
                        return !hadPartyAvail;
                      }
                      return false;
                    });

                    const isAnyCoordination = partyWorkDays.some(d => (d.partyName || '').toLowerCase().includes('coordena'));
                    const isAnyColonia = partyWorkDays.some(d => isColoniaCcspWorkDay(d));
                    const isAnyParty = partyWorkDays.length > 0;

                    // Check for time overlap between active assignments for this employee
                    const timeOverlapAlerts: string[] = [];
                    if (dayWorkDays.length > 1) {
                      for (let i = 0; i < dayWorkDays.length; i++) {
                        for (let j = i + 1; j < dayWorkDays.length; j++) {
                          const a = dayWorkDays[i];
                          const b = dayWorkDays[j];
                          const shiftA = a.shift || (a.type === 'common' ? '11h - 21h' : '14h até 18h');
                          const shiftB = b.shift || (b.type === 'common' ? '11h - 21h' : '14h até 18h');
                          const nameA = a.type === 'common' ? 'CCSP' : (a.partyName || 'Festa');
                          const nameB = b.type === 'common' ? 'CCSP' : (b.partyName || 'Festa');
                          const overlap = checkShiftsOverlap(shiftA, shiftB);
                          if (overlap.hasOverlap) {
                            timeOverlapAlerts.push(`${nameA} (${shiftA}) e ${nameB} (${shiftB})`);
                          }
                        }
                      }
                    }
                    
                    return (
                      <div 
                        key={emp.id} 
                        className={cn(
                          "px-3 py-2.5 rounded-xl transition-all border group",
                          dayWorkDays.length > 1
                            ? "bg-purple-950/20 border-purple-500/40 hover:border-purple-500/60 shadow-sm"
                            : isAnyColonia
                              ? "bg-teal-950/30 border-teal-400/45 hover:border-teal-400/70"
                              : isAnyCoordination
                                ? "bg-cyan-950/20 border-cyan-500/30 hover:border-cyan-500/50"
                                : isAnyParty
                                  ? "bg-brand-party/20 border-brand-party/30 hover:border-brand-party/50"
                                  : "bg-brand-primary/5 border-brand-primary/20 hover:border-brand-primary/40"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="cursor-pointer min-w-0 flex-1 flex items-center gap-2.5" onClick={() => setExpandedEmployeeId(isExpanded ? null : emp.id)}>
                            <div className={cn(
                              "w-8 h-8 rounded-full shrink-0 overflow-hidden flex items-center justify-center text-xs font-bold border shadow-sm",
                              dayWorkDays.length > 1
                                ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                                : isAnyColonia
                                  ? "bg-teal-500/20 text-teal-200 border-teal-400/50"
                                  : isAnyCoordination
                                    ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
                                    : isAnyParty
                                      ? "bg-brand-party/20 text-brand-party border-brand-party/40"
                                      : "bg-brand-primary/20 text-brand-primary border-brand-primary/30"
                            )}>
                              {emp.photoUrl ? (
                                <img src={emp.photoUrl} alt={emp.name} className="w-full h-full object-cover" />
                              ) : (
                                <span>{(emp.artisticName || emp.name).substring(0, 2).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-bold text-white truncate group-hover:text-brand-primary transition-colors">{emp.artisticName || emp.name}</p>
                                <span className="text-[10px] text-brand-primary font-black uppercase shrink-0">{emp.level}</span>
                                {dayWorkDays.length > 1 && (
                                  <span className="text-[9px] font-black bg-purple-500/25 text-purple-200 border border-purple-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm animate-pulse">
                                    <span>✨</span>
                                    <span>{dayWorkDays.length} Escalas</span>
                                  </span>
                                )}
                                {hasAnyManualAssignment && (
                                  <span 
                                    className="text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs"
                                    title="Escala manual realizada pela gestão (colaborador(a) não havia sinalizado disponibilidade para esta atividade)"
                                  >
                                    <AlertTriangle size={10} className="text-amber-400 shrink-0" />
                                    <span>Escala Manual</span>
                                  </span>
                                )}
                              </div>
                              
                              {/* Multi-Select Activity Pills */}
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                {dayConfig.isCommon !== false && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAssignClick(emp, 'common');
                                    }}
                                    className={cn(
                                      "text-[9px] font-black px-2.5 py-1 rounded-lg transition-all uppercase tracking-wider flex items-center gap-1 border",
                                      hasCommon 
                                        ? "bg-brand-primary text-slate-950 border-brand-primary shadow-md ring-1 ring-brand-primary" 
                                        : "bg-brand-bg border-brand-border text-gray-400 hover:border-brand-primary/50 hover:text-brand-primary"
                                    )}
                                    title={hasCommon ? "Clique para remover CCSP" : "Clique para escalar no CCSP"}
                                  >
                                    {hasCommon && <Check size={11} strokeWidth={3} className="shrink-0" />}
                                    <span>CCSP</span>
                                  </button>
                                )}

                                {normalizedParties.map((party, pIdx) => {
                                  const isAssignedToThisParty = partyWorkDays.some(d => 
                                    (d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name)
                                  );
                                  const isCoord = isSlotCoord(party);
                                  const isOffice = isSlotOffice(party);
                                  const isJanitor = isSlotJanitor(party);
                                  const isColonia = isSlotColonia(party);
                                  const isSpecial = isSlotSpecial(party);

                                  return (
                                    <button
                                      key={`${party.id || 'party'}_${pIdx}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAssignClick(emp, 'party', party);
                                      }}
                                      className={cn(
                                        "text-[9px] font-black px-2.5 py-1 rounded-lg transition-all uppercase tracking-wider flex items-center gap-1 max-w-[200px] truncate border",
                                        isAssignedToThisParty 
                                          ? isColonia
                                            ? "bg-gradient-to-r from-teal-400 to-cyan-300 text-slate-950 font-bold border-teal-300 shadow-md ring-1 ring-amber-300/70"
                                            : isSpecial
                                              ? "bg-amber-400 text-slate-950 font-bold border-amber-300 shadow-md ring-1 ring-amber-300"
                                              : isOffice
                                                ? "bg-blue-500 text-white font-bold border-blue-400 shadow-md ring-1 ring-blue-300"
                                                : isJanitor
                                                  ? "bg-zinc-500 text-white font-bold border-zinc-400 shadow-md ring-1 ring-zinc-300"
                                                  : isCoord
                                                    ? "bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-md ring-1 ring-cyan-300"
                                                    : "bg-brand-party text-white border-brand-party shadow-md ring-1 ring-brand-party" 
                                          : isColonia
                                            ? "bg-teal-950/40 border-teal-400/50 text-teal-200 hover:border-teal-300 hover:bg-teal-900/60"
                                            : isSpecial
                                              ? "bg-amber-950/40 border-amber-500/50 text-amber-300 hover:border-amber-400 hover:bg-amber-900/60"
                                              : isOffice
                                                ? "bg-blue-950/40 border-blue-500/50 text-blue-300 hover:border-blue-400 hover:bg-blue-900/60"
                                                : isJanitor
                                                  ? "bg-zinc-950/40 border-zinc-500/50 text-zinc-300 hover:border-zinc-400 hover:bg-zinc-900/60"
                                                  : isCoord
                                                    ? "bg-cyan-950/40 border-cyan-500/50 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-900/60"
                                                    : "bg-brand-bg border-brand-border text-gray-400 hover:border-brand-party/50 hover:text-brand-party"
                                      )}
                                      title={isAssignedToThisParty ? `Clique para remover de ${party.name}` : `Escalar para ${party.name}${party.time ? ` (${party.time})` : ''}`}
                                    >
                                      {isAssignedToThisParty ? (
                                        <Check size={11} strokeWidth={3} className="shrink-0" />
                                      ) : isColonia ? (
                                        <Sun size={11} className="shrink-0 text-amber-300" />
                                      ) : isSpecial ? (
                                        <Sparkles size={11} className="shrink-0 text-amber-300" />
                                      ) : isOffice ? (
                                        <Briefcase size={11} className="shrink-0 text-blue-300" />
                                      ) : isJanitor ? (
                                        <Wrench size={11} className="shrink-0 text-zinc-300" />
                                      ) : isCoord ? (
                                        <ShieldCheck size={11} className="shrink-0 text-cyan-300" />
                                      ) : (
                                        <span className="shrink-0">🎉</span>
                                      )}
                                      <span className="truncate">{party.name}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Shift Selector for CCSP */}
                              {hasCommon && (
                                <div className="mt-2 pt-2 border-t border-brand-primary/10" onClick={(e) => e.stopPropagation()}>
                                  <ShiftSelector
                                    currentShift={commonWorkDay?.shift || 'Definir Horário'}
                                    dateStr={selectedDayStr}
                                    isCustomShift={Boolean(commonWorkDay?.isCustomShift)}
                                    customShiftName={commonWorkDay?.customShiftName || ''}
                                    customShiftTime={commonWorkDay?.customShiftTime || ''}
                                    customShiftPay={
                                      commonWorkDay?.isCustomShift && commonWorkDay?.isCustomPay && !commonWorkDay?.isReducedHours
                                        ? commonWorkDay.customTotalPay
                                        : undefined
                                    }
                                    standardDailyRate={
                                      commonWorkDay?.dailyRateAtTime !== undefined
                                        ? commonWorkDay.dailyRateAtTime
                                        : emp.dailyRate
                                    }
                                    onChange={(newShift, customDetails) => updateShift(emp, newShift, customDetails)}
                                  />
                                </div>
                              )}

                              {/* Badges for active modes / extra hours per assignment */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {dayWorkDays.map((wd, wdIdx) => {
                                  const label = wd.type === 'common' ? 'CCSP' : (wd.partyName || 'Festa');
                                  const showName = dayWorkDays.length > 1;
                                  return (
                                    <React.Fragment key={`${wd.id || `${wd.type}_${wd.partyId || wd.partyName || 'wd'}`}_${wdIdx}`}>
                                      {wd.isCustomShift && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-fuchsia-500/20 text-fuchsia-300 px-2 py-0.5 rounded border border-fuchsia-500/40 shadow-sm">
                                          <Wrench size={10} className="text-fuchsia-300" /> {showName ? `${label}: ` : ''}Turno Personalizado
                                        </span>
                                      )}
                                      {wd.isOvernight && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/40 shadow-sm">
                                          <Moon size={10} className="text-indigo-300" /> {showName ? `${label}: ` : ''}Pernoite ({wd.overnightHoursText || '22h às 08h'}) +{formatCurrency(wd.overnightPay || 0)}
                                        </span>
                                      )}
                                      {wd.isReducedHours && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/40 shadow-sm">
                                          <Clock size={10} className="text-amber-300" /> {showName ? `${label}: ` : ''}Reduzido ({wd.customHoursText || 'Acordo'}): {formatCurrency(wd.customTotalPay || 0)}
                                        </span>
                                      )}
                                      {wd.isCustomPay && !wd.isReducedHours && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/40 shadow-sm tabular-nums">
                                          <DollarSign size={10} className="text-emerald-300" /> {showName ? `${label}: ` : ''}Valor Combinado: {formatCurrency(wd.customTotalPay || 0)}
                                        </span>
                                      )}
                                      {wd.customPaymentDueDate && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-cyan-500/15 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30 tabular-nums">
                                          <Calendar size={10} className="text-cyan-300" /> {showName ? `${label} · ` : ''}Venc. {format(parseISO(`${wd.customPaymentDueDate}T12:00:00`), 'dd/MM')}
                                        </span>
                                      )}
                                      {!!wd.extraHours && (
                                        <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                          {showName ? `${label}: ` : ''}+{wd.extraHours}h extra ({formatCurrency(wd.extraHours * ((wd.extraHourRateAtTime && wd.extraHourRateAtTime > 0) ? wd.extraHourRateAtTime : (emp.extraHourRate || 0)))})
                                        </span>
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </div>

                              {/* Visual Alert for Time Overlap / Conflict */}
                              {timeOverlapAlerts.length > 0 && (
                                <div className="mt-2 p-2 bg-amber-500/15 border border-amber-500/40 rounded-xl text-[11px] text-amber-200 flex items-start gap-2 shadow-sm animate-in fade-in">
                                  <span className="text-amber-400 text-sm leading-none shrink-0 mt-0.5">⚠️</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-extrabold text-amber-300">Atenção: Choque de Horários</p>
                                    <p className="text-[10px] text-amber-100 font-medium leading-tight mt-0.5">
                                      {timeOverlapAlerts.join(' coincide com ')}.
                                    </p>
                                    <p className="text-[9px] text-amber-300/80 font-bold mt-1">
                                      ✓ Conforme regra definida, ambas as escalas serão mantidas e remuneradas com valor integral.
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {dayWorkDays.length > 0 && (
                              <button 
                                onClick={() => setExpandedEmployeeId(isExpanded ? null : emp.id)}
                                className={cn(
                                  "p-1.5 rounded-lg transition-colors",
                                  isExpanded 
                                    ? "text-brand-primary bg-brand-primary/20" 
                                    : dayWorkDays.some(d => d.isOvernight)
                                      ? "text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20"
                                      : dayWorkDays.some(d => d.isReducedHours)
                                        ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                                        : dayWorkDays.some(d => d.isCustomPay || d.customPaymentDueDate)
                                          ? "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
                                          : "text-gray-500 hover:text-brand-primary hover:bg-brand-primary/10"
                                )}
                                title={dayWorkDays.some(d => d.isOvernight) ? "Configurar Pernoite" : dayWorkDays.some(d => d.isReducedHours) ? "Configurar Horário Reduzido" : "Horas Extras, Valor e Vencimento"}
                              >
                                {dayWorkDays.some(d => d.isOvernight) ? <Moon size={16} /> : dayWorkDays.some(d => d.isCustomPay) ? <DollarSign size={16} /> : <Clock size={16} />}
                              </button>
                            )}
                            {isAdmin && !isReadOnly && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setForceCancelEmployee(emp);
                                }}
                                className="p-1.5 text-amber-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-lg transition-colors"
                                title="Registrar falta / cancelamento (entra no ranking de desistências)"
                              >
                                <Ban size={16} />
                              </button>
                            )}
                            <button 
                              onClick={() => removeAllWork(emp)}
                              className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                              title="Remover todas as escalas deste dia"
                            >
                              <UserMinus size={18} />
                            </button>
                          </div>
                        </div>
                        
                        {isExpanded && dayWorkDays.length > 0 && (
                          <DayWorkModeEditor
                            employee={emp}
                            selectedDayStr={selectedDayStr}
                            onUpdateDays={onUpdateDays}
                            onClose={() => setExpandedEmployeeId(null)}
                            isAdmin={isAdmin}
                            isReadOnly={isReadOnly}
                          />
                        )}
                      </div>
                    );
                  })}

                  {filteredWorking.length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-brand-border rounded-2xl bg-brand-bg/5">
                      <p className="text-sm text-gray-500 font-medium italic">
                        {hasActiveSearch ? 'Nenhum escalado encontrado para essa busca.' : 'Ninguém escalado para este dia.'}
                      </p>
                    </div>
                  )}
                </div>

                {(() => {
                  const cancelledOnDay = employees.flatMap(emp =>
                    (emp.workDays || [])
                      .filter(d => d.date === selectedDayStr && d.isCancelled && !d.cancellationIgnored)
                      .map(d => ({ emp, wd: d }))
                  );
                  if (cancelledOnDay.length === 0) return null;
                  return (
                    <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                        <Ban size={12} />
                        <span>Faltas / Cancelamentos neste dia ({cancelledOnDay.length})</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {cancelledOnDay.map(({ emp, wd }, idx) => (
                          <span
                            key={`${emp.id}_${wd.id || wd.type}_${idx}`}
                            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-200"
                            title={wd.cancellationReason || (wd.cancelledByAdmin ? 'Registrado pela administração' : 'Cancelado pelo colaborador')}
                          >
                            <span>{emp.artisticName || emp.name}</span>
                            <span className="text-rose-300/80">
                              ({wd.type === 'common' ? 'CCSP' : (wd.partyName || 'Festa')})
                            </span>
                            {wd.cancellationReason && (
                              <span className="text-rose-300/70 italic truncate max-w-[140px]">
                                · {wd.cancellationReason}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Available & Force-Assign Lists */}
              <div className={cn("space-y-6 animate-in fade-in slide-in-from-bottom-4", hasActiveSearch ? "order-1" : "order-2")}>
                {/* Inline Quick Filter */}
                <div className="relative flex items-center">
                  <Search className="absolute left-3 text-gray-400 shrink-0" size={14} />
                  <input
                    type="text"
                    placeholder="Filtrar ou buscar colaborador para escalar (inclusive sem disponibilidade)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-brand-bg/70 border border-brand-border rounded-xl py-2 pl-9 pr-9 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-primary transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 text-gray-400 hover:text-white text-xs font-bold p-1"
                      title="Limpar busca"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Explicitly Available */}
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                    <h4 className="text-xs font-black text-emerald-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      Disponíveis para este dia ({availableMarked.length})
                    </h4>
                    {(() => {
                      const extraCount = availableMarked.filter(emp => {
                        const lockedKeys = dayConfig.extraordinaryLockedAvailabilities?.[emp.id] || [];
                        const hasLockedMap = !!dayConfig.extraordinaryLockedAvailabilities;
                        const empAvails = (emp.availabilities || []).filter(a => a === selectedDayStr || a.startsWith(`${selectedDayStr}_`));
                        return empAvails.length > 0 && (hasLockedMap ? empAvails.some(a => !lockedKeys.includes(a)) : (!!dayConfig.isExtraordinaryOpen));
                      }).length;

                      if (extraCount === 0) return null;
                      return (
                        <span className="text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                          <Zap size={11} className="fill-amber-400 text-amber-400" />
                          {extraCount} na Abertura Extra
                        </span>
                      );
                    })()}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableMarked.map(emp => {
                      const isDispCommon = (dayConfig.isCommon !== false) && 
                        (emp.availabilities?.includes(selectedDayStr) || emp.availabilities?.includes(`${selectedDayStr}_common`));

                      const isDispPartyGeneral = emp.availabilities?.includes(`${selectedDayStr}_party`);

                      const hasSpecificPartyAvail = (partyId: string) => {
                        return isDispPartyGeneral || emp.availabilities?.includes(`${selectedDayStr}_party_${partyId}`);
                      };

                      const hasAnyPartyAvail = isDispPartyGeneral || emp.availabilities?.some(a => a.startsWith(`${selectedDayStr}_party`));

                      const lockedKeys = dayConfig.extraordinaryLockedAvailabilities?.[emp.id] || [];
                      const hasLockedMap = !!dayConfig.extraordinaryLockedAvailabilities;
                      const empAvails = (emp.availabilities || []).filter(a => a === selectedDayStr || a.startsWith(`${selectedDayStr}_`));
                      const isExtraAvail = empAvails.length > 0 && (
                        hasLockedMap ? empAvails.some(a => !lockedKeys.includes(a)) : (!!dayConfig.isExtraordinaryOpen)
                      );

                      return (
                        <div 
                          key={emp.id} 
                          className={cn(
                            "flex flex-col justify-between p-3 rounded-xl gap-2.5 transition-all overflow-hidden",
                            isExtraAvail 
                              ? "bg-amber-950/40 border-2 border-amber-500/60 shadow-md" 
                              : "bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-500/50"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={cn(
                              "w-8 h-8 rounded-full shrink-0 overflow-hidden flex items-center justify-center text-[10px] font-bold border shadow-sm",
                              isExtraAvail 
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/50" 
                                : "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                            )}>
                              {emp.photoUrl ? (
                                <img src={emp.photoUrl} alt={emp.name} className="w-full h-full object-cover" />
                              ) : (
                                <span>{(emp.artisticName || emp.name).substring(0, 2).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-white truncate">{emp.artisticName || emp.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-[10px] text-emerald-400 font-bold uppercase truncate">{emp.level}</span>
                                {isExtraAvail && (
                                  <span className="text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded-md flex items-center gap-1 shrink-0 whitespace-nowrap shadow-xs" title="Disponibilidade enviada durante Abertura Extra">
                                    <Zap size={10} className="fill-amber-400 text-amber-400 shrink-0" />
                                    Extra
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
                            {/* CCSP Button */}
                            {dayConfig.isCommon !== false && (
                              isDispCommon ? (
                                <button 
                                  onClick={() => handleAssignClick(emp, 'common')}
                                  className="text-[10px] font-black bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-brand-bg px-2.5 py-1 rounded-lg border border-brand-primary/30 transition-all flex items-center gap-1 uppercase active:scale-95 shadow-xs shrink-0"
                                  title="Escalar para CCSP (Optado pelo recreador)"
                                >
                                  <UserPlus size={12} />
                                  CCSP
                                </button>
                              ) : (
                                <button 
                                  onClick={() => handleAssignClick(emp, 'common')}
                                  className="text-[10px] font-bold bg-slate-800/60 hover:bg-brand-primary/15 text-slate-400 hover:text-brand-primary px-2.5 py-1 rounded-lg border border-dashed border-slate-600 hover:border-brand-primary/40 transition-all flex items-center gap-1 uppercase active:scale-95 shrink-0"
                                  title="Escalar para CCSP (Escala manual pela gestão - não optado originalmente)"
                                >
                                  <UserPlus size={12} className="opacity-70" />
                                  + CCSP
                                </button>
                              )
                            )}

                            {/* Party Buttons */}
                            {normalizedParties.length > 0 ? (
                              normalizedParties.map((party, pIdx) => {
                                const isChosen = hasSpecificPartyAvail(party.id);
                                const isCoord = isSlotCoord(party);
                                const isOffice = isSlotOffice(party);
                                const isJanitor = isSlotJanitor(party);
                                const isColonia = isSlotColonia(party);
                                const isSpecial = isSlotSpecial(party);

                                if (isChosen) {
                                  return (
                                    <button 
                                      key={`${party.id || 'party'}_${pIdx}`}
                                      onClick={() => handleAssignClick(emp, 'party', party)}
                                      className={cn(
                                        "text-[10px] font-black px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 uppercase max-w-full truncate border shadow-xs active:scale-95",
                                        isColonia
                                          ? "bg-teal-500/20 hover:bg-teal-400 text-teal-200 hover:text-slate-950 border-teal-400/55"
                                          : isSpecial
                                            ? "bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-slate-950 border-amber-400/50"
                                            : isOffice
                                              ? "bg-blue-500/20 hover:bg-blue-500 text-blue-300 hover:text-white border-blue-500/40"
                                              : isJanitor
                                                ? "bg-zinc-500/20 hover:bg-zinc-500 text-zinc-300 hover:text-white border-zinc-500/40"
                                                : isCoord
                                                  ? "bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border-cyan-500/40"
                                                  : "bg-brand-party/10 hover:bg-brand-party text-brand-party hover:text-white border-brand-party/30"
                                      )}
                                      title={`Escalar para ${party.name} (Optado pelo recreador)`}
                                    >
                                      {isColonia ? <Sun size={12} className="shrink-0 text-amber-300" /> : isSpecial ? <Sparkles size={12} className="shrink-0" /> : isOffice ? <Briefcase size={12} className="shrink-0" /> : isJanitor ? <Wrench size={12} className="shrink-0" /> : isCoord ? <ShieldCheck size={12} className="shrink-0" /> : <UserPlus size={12} className="shrink-0" />}
                                      <span className="truncate">{party.name}</span>
                                    </button>
                                  );
                                }

                                return (
                                  <button 
                                    key={`${party.id || 'party'}_${pIdx}`}
                                    onClick={() => handleAssignClick(emp, 'party', party)}
                                    className={cn(
                                      "text-[10px] font-bold bg-slate-800/60 px-2.5 py-1 rounded-lg border border-dashed border-slate-600 transition-all flex items-center gap-1 uppercase max-w-full truncate active:scale-95",
                                      isColonia
                                        ? "hover:bg-teal-500/15 text-slate-400 hover:text-teal-300 hover:border-teal-400/50"
                                        : isSpecial
                                          ? "hover:bg-amber-500/15 text-slate-400 hover:text-amber-300 hover:border-amber-400/50"
                                          : isOffice
                                            ? "hover:bg-blue-500/15 text-slate-400 hover:text-blue-300 hover:border-blue-400/50"
                                            : isJanitor
                                              ? "hover:bg-zinc-500/15 text-slate-400 hover:text-zinc-300 hover:border-zinc-400/50"
                                              : isCoord
                                                ? "hover:bg-cyan-500/15 text-slate-400 hover:text-cyan-300 hover:border-cyan-400/50"
                                                : "hover:bg-brand-party/15 text-slate-400 hover:text-brand-party hover:border-brand-party/40"
                                    )}
                                    title={`Escalar para ${party.name} (Escala manual pela gestão - não optado originalmente)`}
                                  >
                                    {isColonia ? <Sun size={12} className="shrink-0 text-amber-300 opacity-80" /> : isSpecial ? <Sparkles size={12} className="shrink-0 opacity-70" /> : isOffice ? <Briefcase size={12} className="shrink-0 opacity-70" /> : isJanitor ? <Wrench size={12} className="shrink-0 opacity-70" /> : isCoord ? <ShieldCheck size={12} className="shrink-0 opacity-70" /> : <UserPlus size={12} className="shrink-0 opacity-70" />}
                                    <span className="truncate">+ {party.name}</span>
                                  </button>
                                );
                              })
                            ) : (
                              dayConfig.isParty && (
                                hasAnyPartyAvail ? (
                                  <button 
                                    onClick={() => handleAssignClick(emp, 'party', { id: 'default_party', name: 'Festa' })}
                                    className="text-[10px] font-black bg-brand-party/10 hover:bg-brand-party text-brand-party hover:text-white px-2.5 py-1 rounded-lg border border-brand-party/30 transition-all flex items-center gap-1 uppercase active:scale-95 shadow-xs shrink-0"
                                    title="Escalar para Festa (Optado pelo recreador)"
                                  >
                                    <UserPlus size={12} />
                                    Festa
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => handleAssignClick(emp, 'party', { id: 'default_party', name: 'Festa' })}
                                    className="text-[10px] font-bold bg-slate-800/60 hover:bg-brand-party/15 text-slate-400 hover:text-brand-party px-2.5 py-1 rounded-lg border border-dashed border-slate-600 hover:border-brand-party/40 transition-all flex items-center gap-1 uppercase active:scale-95 shrink-0"
                                    title="Escalar para Festa (Escala manual pela gestão - não optado originalmente)"
                                  >
                                    <UserPlus size={12} className="opacity-70" />
                                    + Festa
                                  </button>
                                )
                              )
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {availableMarked.length === 0 && (
                      <p className="text-xs text-gray-500 italic py-2 col-span-full">
                        {hasActiveSearch
                          ? 'Nenhum disponível sinalizado encontrado para essa busca.'
                          : 'Ninguém sinalizou disponibilidade para este dia.'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Other Recreadores */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">
                      Outros Recreadores ({availableOthers.length})
                    </h4>
                    <span className="text-[10px] text-gray-500 font-medium">
                      Escala forçada / sem disponibilidade prévia
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableOthers.map(emp => (
                      <div 
                        key={emp.id} 
                        className="flex flex-col justify-between bg-brand-bg/40 border border-brand-border p-3 rounded-xl gap-2.5 transition-all hover:border-brand-primary/20 overflow-hidden"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-brand-bg shrink-0 overflow-hidden flex items-center justify-center text-[10px] font-bold text-gray-400 border border-brand-border shadow-sm">
                            {emp.photoUrl ? (
                              <img src={emp.photoUrl} alt={emp.name} className="w-full h-full object-cover" />
                            ) : (
                              <span>{(emp.artisticName || emp.name).substring(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">{emp.artisticName || emp.name}</p>
                            <p className="text-[10px] text-gray-400 font-bold uppercase truncate">{emp.level}</p>
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
                          {dayConfig.isCommon !== false && (
                            <button 
                              onClick={() => handleAssignClick(emp, 'common')}
                              className="text-[10px] font-black bg-brand-bg border border-brand-border hover:bg-brand-primary/10 hover:border-brand-primary hover:text-brand-primary text-gray-300 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 uppercase shrink-0"
                            >
                              <UserPlus size={12} />
                              CCSP
                            </button>
                          )}

                          {normalizedParties.length > 0 ? (
                            normalizedParties.map((party, pIdx) => {
                              const isCoord = isSlotCoord(party);
                              const isOffice = isSlotOffice(party);
                              const isJanitor = isSlotJanitor(party);
                              const isColonia = isSlotColonia(party);
                              const isSpecial = isSlotSpecial(party);
                              
                              return (
                                <button 
                                  key={`${party.id || 'party'}_${pIdx}`}
                                  onClick={() => handleAssignClick(emp, 'party', party)}
                                  className={cn(
                                    "text-[10px] font-black bg-brand-bg border rounded-lg px-2.5 py-1 transition-all flex items-center gap-1 uppercase max-w-full truncate",
                                    isColonia
                                      ? "border-teal-400/50 text-teal-200 hover:bg-teal-500/20 hover:border-teal-300 hover:text-teal-100"
                                      : isSpecial
                                        ? "border-amber-400/50 text-amber-300 hover:bg-amber-500/20 hover:border-amber-300 hover:text-amber-200"
                                        : isOffice
                                          ? "border-blue-500/40 text-blue-300 hover:bg-blue-500/20 hover:border-blue-400 hover:text-blue-200"
                                          : isJanitor
                                            ? "border-zinc-500/40 text-zinc-300 hover:bg-zinc-500/20 hover:border-zinc-400 hover:text-zinc-200"
                                            : isCoord
                                              ? "border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400 hover:text-cyan-200"
                                              : "border-brand-border text-gray-300 hover:bg-brand-party/10 hover:border-brand-party hover:text-brand-party"
                                  )}
                                  title={`Escalar para ${party.name}`}
                                >
                                  {isColonia ? <Sun size={12} className="shrink-0 text-amber-300" /> : isSpecial ? <Sparkles size={12} className="shrink-0 text-amber-300" /> : isOffice ? <Briefcase size={12} className="shrink-0 text-blue-300" /> : isJanitor ? <Wrench size={12} className="shrink-0 text-zinc-300" /> : isCoord ? <ShieldCheck size={12} className="shrink-0 text-cyan-300" /> : <UserPlus size={12} className="shrink-0" />}
                                  <span className="truncate">{party.name}</span>
                                </button>
                              );
                            })
                          ) : (
                            dayConfig.isParty && (
                              <button
                                onClick={() => handleAssignClick(emp, 'party', { id: 'default_party', name: 'Festa' })}
                                className="text-[10px] font-black bg-brand-bg border border-brand-border hover:bg-brand-party/10 hover:border-brand-party hover:text-brand-party text-gray-300 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 uppercase shrink-0"
                              >
                                <UserPlus size={12} />
                                Festa
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ))}

                    {availableOthers.length === 0 && (
                      <p className="text-xs text-gray-500 italic py-2 col-span-full">
                        {hasActiveSearch ? 'Nenhum outro recreador encontrado.' : 'Todos os colaboradores já estão escalados ou sinalizados neste dia.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            {/* Footer */}
            <div className="p-4 bg-brand-bg/50 border-t border-brand-border flex justify-end">
              <button 
                onClick={onClose}
                className="bg-brand-primary hover:bg-brand-primary-hover text-brand-bg font-black py-3 px-10 rounded-xl transition-all shadow-lg hover:shadow-brand-primary/20 active:scale-95"
              >
                CONCLUÍDO
              </button>
            </div>
          </motion.div>
        </motion.div>
        )}
      </AnimatePresence>

      {/* Manual Override Confirmation Modal */}
      {manualOverrideTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-brand-card border-2 border-amber-500/50 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="text-base font-black text-brand-text">
                    Escala sem disponibilidade prévia
                  </h3>
                  <p className="text-[11px] text-amber-400 font-bold uppercase tracking-wider">
                    Aviso para a Administração
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-brand-text space-y-2">
                <p className="leading-relaxed">
                  <strong className="text-white font-bold">{manualOverrideTarget.employee.artisticName || manualOverrideTarget.employee.name}</strong> 
                  {' '}não deu disponibilidade para <strong className="text-amber-300 font-black uppercase">{manualOverrideTarget.targetActivityName}</strong> neste dia.
                </p>
                <div className="text-[11px] text-brand-muted bg-brand-bg/70 p-2.5 rounded-lg border border-brand-border/60">
                  <span className="font-bold text-gray-400">Opção que marcou no app:</span>{' '}
                  <span className="font-semibold text-emerald-400">{manualOverrideTarget.markedSummary}</span>
                </div>
                <p className="text-[11px] text-brand-muted leading-relaxed">
                  Deseja confirmar a inclusão manual combinada diretamente com o(a) colaborador(a)?
                </p>
              </div>
            </div>

            <div className="p-4 bg-brand-bg/70 border-t border-brand-border flex gap-3">
              <button
                type="button"
                onClick={() => setManualOverrideTarget(null)}
                className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-brand-muted hover:text-white rounded-xl text-xs font-bold transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const { employee, targetType, party } = manualOverrideTarget;
                  assignEmployee(employee, targetType, party, true);
                  setManualOverrideTarget(null);
                }}
                className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                Sim, Escalar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Force Cancellation / Absence Modal */}
      <AdminForceCancelModal
        isOpen={!!forceCancelEmployee}
        onClose={() => setForceCancelEmployee(null)}
        employee={forceCancelEmployee}
        selectedDayStr={selectedDayStr}
        dayConfig={dayConfig}
        onConfirm={onUpdateDays}
      />
    </>
  );
}
