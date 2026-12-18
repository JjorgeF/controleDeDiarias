import React from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  isToday,
  parseISO,
  isSunday
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  ChevronLeft, 
  ChevronRight, 
  Users, 
  Search, 
  UserPlus, 
  UserMinus, 
  Clock, 
  Copy, 
  ClipboardPaste, 
  AlertTriangle, 
  Maximize2, 
  Lock, 
  Unlock, 
  Save, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Check, 
  Trash2,
  Coins,
  Sparkles,
  TrendingUp,
  Plus,
  Minus,
  Zap,
  ShieldAlert,
  Ban,
  CalendarX,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  UserCheck,
  ShieldCheck,
  RotateCcw,
  Briefcase,
  Wrench,
  Moon,
  HelpCircle,
  DollarSign,
  Sun
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Employee, WorkDay, DayType, CancellationLog, DayConfig, PartyConfig, IndividualMonthOpening } from '../types';
import { cn, formatCurrency, getWorkDayUniqueKey, isReveillonViradaWorkDay, isColoniaCcspSlot, isColoniaCcspWorkDay, applyShiftUpdateToWorkDay, CustomShiftDetails } from '../lib/utils';
import DayManagementModal from './DayManagementModal';
import DayWorkModeEditor from './DayWorkModeEditor';
import ShiftSelector from './ShiftSelector';
import { EmployeeMonthOverview } from './EmployeeMonthOverview';
import { CalendarLegendModal } from './CalendarLegendModal';
import IndividualOpeningModal from './IndividualOpeningModal';
import { AnimatedKiteIcon, JanuarySkyOverlay } from './JanuaryVacationSky';
import { ChristmasTreeIcon, DecemberChristmasOverlay } from './ChristmasDecorations';
import AdminForceCancelModal from './AdminForceCancelModal';

interface CalendarViewProps {
  employees: Employee[];
  allEmployees?: Employee[];
  onUpdateDays: (employeeId: string, days: WorkDay[]) => void;
  currentMonth: Date;
  setCurrentMonth: React.Dispatch<React.SetStateAction<Date>>;
  isReadOnly?: boolean;
  isAdmin?: boolean;
  deadlines?: Record<string, string>;
  onUpdateDeadline?: (monthKey: string, deadlineIso: string) => void;
  onUpdateAvailabilities?: (employeeId: string, availabilities: string[]) => void;
  dayConfigs?: Record<string, DayConfig>;
  onUpdateDayConfig?: (dateStr: string, config: DayConfig) => void;
  onUpdateMultipleDayConfigs?: (updates: Record<string, DayConfig>) => Promise<void> | void;
  onCancelWorkDay?: (employeeId: string, dateStr: string, type: 'common' | 'party', employeeName: string, partyId?: string, partyName?: string) => Promise<void>;
  cancellations?: CancellationLog[];
  onDismissCancellation?: (cancellationId: string) => void;
  onMarkCancellationRead?: (cancellationId: string) => void;
  sidebarTab?: 'availabilities' | 'cancellations';
  onSidebarTabChange?: React.Dispatch<React.SetStateAction<'availabilities' | 'cancellations'>>;
  onOpenRevertCancellation?: (employeeId?: string, date?: string) => void;
  onGrantIndividualOpening?: (employeeIds: string[], monthKey: string, openUntilIso: string) => Promise<void>;
  onRevokeIndividualOpening?: (employeeId: string, monthKey: string) => Promise<void>;
  christmasMode?: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  glow: string;
  delay: number;
  duration: number;
  scale: number[];
}

function EdgeParticleBurst({ isParty, isColonia }: { isParty?: boolean; isColonia?: boolean; key?: React.Key }) {
  const particles = React.useMemo(() => {
    const list: Particle[] = [];
    // Subtle micro dust particles (40 fine dots distributed along 4 rectangular sides)
    const count = 40;
    
    // Warm rich gold, amber, and glistening dust color palette
    const goldPalette = [
      '#FFD700', // Bright Gold
      '#FFE066', // Light Shimmer Gold
      '#FFF59D', // Soft Cream Gold
      '#FFC107', // Amber Gold
      '#FFE082', // Warm Glow Gold
      '#FFFFFF', // Diamond Highlight
    ];

    const partyPalette = [
      '#FFD700', // Gold
      '#C084FC', // Bright Purple
      '#E879F9', // Magenta Sparkle
      '#38BDF8', // Cyan Gem
      '#F43F5E', // Rose Sparkle
      '#FFFFFF', // Diamond White
    ];

    const coloniaPalette = [
      '#2DD4BF', // Turquoise
      '#38BDF8', // Sunlit Cyan
      '#FBBF24', // Warm Sun
      '#F59E0B', // Deep Sun
      '#FB7185', // Coral Highlight
      '#FFFFFF', // Seafoam Sparkle
    ];

    const colors = isColonia ? coloniaPalette : isParty ? partyPalette : goldPalette;

    for (let i = 0; i < count; i++) {
      const edge = i % 4; // 0: Top, 1: Right, 2: Bottom, 3: Left
      const pos = Math.random() * 100; // Even distribution along side percentage
      let x = 50, y = 50;
      let vx = 0, vy = 0;

      // Short perpendicular displacement (normal to rectangular edge)
      const offset = 6 + Math.random() * 10;
      const jitter = (Math.random() - 0.5) * 4;

      if (edge === 0) { // Top edge -> moves straight up
        x = pos; y = 0;
        vx = jitter;
        vy = -offset;
      } else if (edge === 1) { // Right edge -> moves straight right
        x = 100; y = pos;
        vx = offset;
        vy = jitter;
      } else if (edge === 2) { // Bottom edge -> moves straight down
        x = pos; y = 100;
        vx = jitter;
        vy = offset;
      } else { // Left edge -> moves straight left
        x = 0; y = pos;
        vx = -offset;
        vy = jitter;
      }

      const color = colors[Math.floor(Math.random() * colors.length)];
      // Extra delicate micro-particles (1.0px to 2.2px max)
      const size = 1.0 + Math.random() * 1.2;

      list.push({
        id: i,
        x,
        y,
        vx,
        vy,
        color,
        size,
        glow: `0 0 ${size * 2}px ${color}`,
        delay: Math.random() * 0.08,
        duration: 0.5 + Math.random() * 0.25,
        scale: [0, 1.2, 0.8, 0],
      });
    }
    return list;
  }, [isParty, isColonia]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible z-50">
      {/* Rectangular Outline Glow Burst framing the day cell */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: [0, 1, 0], scale: [0.98, 1.02, 1.04] }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={cn(
          "absolute inset-0 rounded-lg border pointer-events-none",
          isColonia
            ? "border-teal-300/90 shadow-[0_0_14px_rgba(45,212,191,0.7)]"
            : isParty 
              ? "border-brand-party/80 shadow-[0_0_12px_rgba(172,103,230,0.6)]" 
              : "border-amber-400/80 shadow-[0_0_12px_rgba(251,191,36,0.6)]"
        )}
      />

      {/* Micro-particles expanding perpendicular from rectangular edges */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ 
            x: 0, 
            y: 0, 
            scale: 0, 
            opacity: 0,
          }}
          animate={{ 
            x: p.vx, 
            y: p.vy, 
            scale: p.scale, 
            opacity: [0, 1, 0.85, 0],
          }}
          transition={{ 
            duration: p.duration, 
            delay: p.delay,
            ease: [0.16, 1, 0.3, 1] 
          }}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: `${p.y}%`,
          }}
          className="flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none"
        >
          <span 
            className="rounded-full inline-block shrink-0" 
            style={{ 
              width: `${p.size}px`, 
              height: `${p.size}px`, 
              backgroundColor: p.color,
              boxShadow: p.glow
            }} 
          />
        </motion.div>
      ))}
    </div>
  );
}

export function isExtraordinaryActive(config?: DayConfig): boolean {
  if (!config || !config.isExtraordinaryOpen) return false;
  if (config.extraordinaryDeadline) {
    const deadlineDate = new Date(config.extraordinaryDeadline);
    if (!isNaN(deadlineDate.getTime()) && new Date() > deadlineDate) {
      return false;
    }
  }
  return true;
}

export function isOptionExcludedByExtraordinaryScope(
  dayStr: string,
  optionKey: string,
  dayConfig?: DayConfig
): boolean {
  if (!dayConfig || !dayConfig.isExtraordinaryOpen || !isExtraordinaryActive(dayConfig)) {
    return false;
  }

  const scope = dayConfig.extraordinaryScope || 'all';
  if (scope === 'all') return false;

  const isCcspOption = optionKey === dayStr || optionKey === `${dayStr}_common`;
  const isPartyOption = optionKey.includes('_party');

  if (isCcspOption) {
    if (scope === 'ccsp') return false;
    if (scope === 'parties' || scope === 'custom') {
      return !dayConfig.extraordinaryCcspOpen;
    }
  }

  if (isPartyOption) {
    if (scope === 'ccsp') {
      if (dayConfig.extraordinaryPartyIds && dayConfig.extraordinaryPartyIds.length > 0) {
        const partyId = optionKey.replace(`${dayStr}_party_`, '');
        if (partyId !== optionKey && dayConfig.extraordinaryPartyIds.includes(partyId)) {
          return false;
        }
      }
      return true;
    }

    if (scope === 'parties' || scope === 'custom') {
      if (dayConfig.extraordinaryPartyIds && dayConfig.extraordinaryPartyIds.length > 0) {
        const partyId = optionKey.replace(`${dayStr}_party_`, '');
        if (partyId !== optionKey && !dayConfig.extraordinaryPartyIds.includes(partyId)) {
          return true;
        }
      }
      if (scope === 'custom' && (!dayConfig.extraordinaryPartyIds || dayConfig.extraordinaryPartyIds.length === 0)) {
        return true;
      }
      return false;
    }
  }

  return false;
}

export function getActiveIndividualOpening(
  employee: Employee | null | undefined,
  monthKey: string,
  now: Date = new Date()
): IndividualMonthOpening | null {
  const opening = employee?.individualOpenings?.[monthKey];
  if (!opening || !opening.openUntil) return null;
  const endDate = new Date(opening.openUntil);
  if (isNaN(endDate.getTime()) || now > endDate) return null;
  return opening;
}

export function isOptionLockedForEmployee(
  dayStr: string,
  optionKey: string,
  employee: Employee | null | undefined,
  dayConfig: DayConfig | undefined,
  isDeadlinePassed: boolean
): boolean {
  if (!isDeadlinePassed) return false;
  if (!employee || !dayConfig) return false;

  const monthKey = dayStr.slice(0, 7);
  const indivOpening = getActiveIndividualOpening(employee, monthKey);
  const isExtra = isExtraordinaryActive(dayConfig);

  if (!isExtra && !indivOpening) return true; // Deadline passed and no active opening -> locked

  if (indivOpening) {
    const indivLocked = indivOpening.lockedKeys || [];
    const isLockedByIndiv = indivLocked.some(
      k => k === optionKey || (optionKey === dayStr && k === `${dayStr}_common`) || (k === dayStr && optionKey === `${dayStr}_common`)
    );
    if (isLockedByIndiv) return true;
    // Individual opening unlocks any non-locked option (CCSP and Parties) even outside extraordinary scope
    if (!isExtra) return false;
    // When both individual opening and extraordinary opening exist, respect pre-existing extraordinary locks too
    const lockedMap = dayConfig.extraordinaryLockedAvailabilities;
    if (lockedMap) {
      const empLockedKeys = lockedMap[employee.id] || [];
      return empLockedKeys.some(
        k => k === optionKey || (optionKey === dayStr && k === `${dayStr}_common`) || (k === dayStr && optionKey === `${dayStr}_common`)
      );
    }
    return false;
  }

  // If this option is excluded by scope, it cannot be newly edited or added
  if (isOptionExcludedByExtraordinaryScope(dayStr, optionKey, dayConfig)) {
    return true;
  }
  
  const lockedMap = dayConfig.extraordinaryLockedAvailabilities;
  // If lockedMap was not defined when extra was opened, lock pre-existing availabilities
  if (!lockedMap) {
    return true;
  }
  
  const empLockedKeys = lockedMap[employee.id] || [];
  return empLockedKeys.some(k => k === optionKey || (optionKey === dayStr && k === `${dayStr}_common`) || (k === dayStr && optionKey === `${dayStr}_common`));
}

export function isExtraordinaryAvailability(
  employee: { id: string; availabilities?: string[] },
  dateStr: string,
  dayConfig?: DayConfig,
  optionKey?: string
): boolean {
  if (!dayConfig) return false;
  
  const lockedMap = dayConfig.extraordinaryLockedAvailabilities;
  const isExtraActive = isExtraordinaryActive(dayConfig);
  
  if (!lockedMap && !isExtraActive && !dayConfig.isExtraordinaryOpen) return false;
  
  const empAvails = (employee.availabilities || []).filter(a => a === dateStr || a.startsWith(`${dateStr}_`));
  if (empAvails.length === 0) return false;

  if (lockedMap) {
    const lockedKeys = lockedMap[employee.id] || [];
    if (optionKey) {
      return !lockedKeys.includes(optionKey) && (optionKey !== dateStr || !lockedKeys.includes(`${dateStr}_common`));
    }
    return empAvails.some(k => !lockedKeys.includes(k));
  }

  return isExtraActive || !!dayConfig.isExtraordinaryOpen;
}

export default function CalendarView({ 
  employees, 
  allEmployees,
  onUpdateDays, 
  currentMonth, 
  setCurrentMonth,
  isReadOnly = false,
  isAdmin = true,
  deadlines = {},
  onUpdateDeadline,
  onUpdateAvailabilities,
  dayConfigs = {},
  onUpdateDayConfig,
  onUpdateMultipleDayConfigs,
  onCancelWorkDay,
  cancellations = [],
  onDismissCancellation,
  onMarkCancellationRead,
  sidebarTab = 'availabilities',
  onSidebarTabChange,
  onOpenRevertCancellation,
  onGrantIndividualOpening,
  onRevokeIndividualOpening,
  christmasMode = false
}: CalendarViewProps) {
  const getDayConfig = (dateStr: string): DayConfig & { parties: PartyConfig[] } => {
    const config = dayConfigs?.[dateStr];
    let parties: PartyConfig[] = config?.parties ? [...config.parties] : [];

    if (config) {
      if (config.isParty && parties.length === 0) {
        parties = [{ id: 'default_party', name: 'Festa', time: config.partyTime || '' }];
      }
      return {
        ...config,
        isCommon: !!config.isCommon,
        isParty: parties.length > 0 || !!config.isParty,
        partyTime: config.partyTime || (parties[0]?.time || ''),
        parties,
      };
    }

    // Auto-infer based on existing escalations to avoid losing past data
    const hasCommonWorkers = employees.some(emp => 
      emp.workDays?.some(d => d.date === dateStr && d.type === 'common' && !d.isCancelled)
    );
    const partyWorkDays = employees.flatMap(emp => 
      (emp.workDays || []).filter(d => d.date === dateStr && d.type === 'party' && !d.isCancelled)
    );
    
    const hasPastAvailabilities = employees.some(emp => 
      emp.availabilities?.some(av => av === dateStr || av === `${dateStr}_common`)
    );
    const hasPastPartyAvailabilities = employees.some(emp => 
      emp.availabilities?.some(av => av.startsWith(`${dateStr}_party`))
    );

    if (partyWorkDays.length > 0) {
      const uniquePartyNames = Array.from(new Set(partyWorkDays.map(d => d.partyName || 'Festa')));
      parties = uniquePartyNames.map((name, i) => ({
        id: `inferred_p_${i}`,
        name,
        time: ''
      }));
    } else if (hasPastPartyAvailabilities) {
      parties = [{ id: 'default_party', name: 'Festa', time: '' }];
    }

    const isParty = parties.length > 0;
    const isCommon = hasCommonWorkers || hasPastAvailabilities || (!isParty && (hasCommonWorkers || hasPastAvailabilities));

    return {
      isCommon: !!isCommon,
      isParty,
      partyTime: parties[0]?.time || '',
      parties,
      isExtraordinaryOpen: false
    };
  };

  const [selectedDay, setSelectedDay] = React.useState<Date | null>(new Date());
  const [direction, setDirection] = React.useState<number>(0);

  const handlePrevMonth = () => {
    setDirection(-1);
    setCurrentMonth(prev => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setDirection(1);
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const clickTimeoutRef = React.useRef<any>(null);
  const clickDayStrRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isOthersExpanded, setIsOthersExpanded] = React.useState(true);
  const [expandedEmployeeId, setExpandedEmployeeId] = React.useState<string | null>(null);
  const [copiedTeam, setCopiedTeam] = React.useState<string[] | null>(null);
  const [isDayModalOpen, setIsDayModalOpen] = React.useState(false);
  const [forceCancelEmployee, setForceCancelEmployee] = React.useState<Employee | null>(null);
  const [isExtraordinaryBannerDismissed, setIsExtraordinaryBannerDismissed] = React.useState(false);
  const [isExtraordinaryDetailsOpen, setIsExtraordinaryDetailsOpen] = React.useState(true);

  // Employee Choice Modal State
  const [employeeChoiceDate, setEmployeeChoiceDate] = React.useState<Date | null>(null);
  const [isEmployeeChoiceModalOpen, setIsEmployeeChoiceModalOpen] = React.useState(false);

  // Particle Burst state for edge animations on availability click
  const [activeParticleDays, setActiveParticleDays] = React.useState<Record<string, number>>({});

  const triggerParticleBurst = (dateStr: string) => {
    setActiveParticleDays(prev => ({ ...prev, [dateStr]: Date.now() }));
  };

  // Employee Cancellation Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
  const [cancelTargetDate, setCancelTargetDate] = React.useState<Date | null>(null);
  const [cancelTargetWorkDayKey, setCancelTargetWorkDayKey] = React.useState<string | null>(null);
  const [isCancellingLoading, setIsCancellingLoading] = React.useState(false);

  // Deadline Admin State
  const [deadlineInputDate, setDeadlineInputDate] = React.useState('');
  const [deadlineInputTime, setDeadlineInputTime] = React.useState('');
  const [showDeadlineAdminCard, setShowDeadlineAdminCard] = React.useState(false);

  // Individual Opening Admin Modal & Live Clock State
  const [isIndividualOpeningModalOpen, setIsIndividualOpeningModalOpen] = React.useState(false);
  const [individualModalInitialIds, setIndividualModalInitialIds] = React.useState<string[]>([]);
  const [individualModalInitialUntil, setIndividualModalInitialUntil] = React.useState<string | undefined>(undefined);
  const [nowTick, setNowTick] = React.useState<number>(() => Date.now());

  React.useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Employee No Availability Modal State
  const [isNoAvailModalOpen, setIsNoAvailModalOpen] = React.useState(false);
  const [isNoAvailLoading, setIsNoAvailLoading] = React.useState(false);
  const [isLegendModalOpen, setIsLegendModalOpen] = React.useState(false);
  const [manualOverrideTarget, setManualOverrideTarget] = React.useState<{
    employee: Employee;
    date: Date;
    type: 'common' | 'party';
    party?: PartyConfig;
    targetActivityName: string;
    markedSummary: string;
  } | null>(null);

  const currentMonthKey = format(currentMonth, 'yyyy-MM');

  const myEmployee = employees[0];

  const hasDeclaredNoAvail = React.useMemo(() => {
    if (!myEmployee || !myEmployee.availabilities) return false;
    return myEmployee.availabilities.includes(`no_avail_${currentMonthKey}`);
  }, [myEmployee, currentMonthKey]);

  const handleConfirmNoAvailability = async () => {
    if (!myEmployee || !onUpdateAvailabilities) return;
    const currentMonthKeyNow = format(new Date(), 'yyyy-MM');
    if (!isAdmin && currentMonthKey < currentMonthKeyNow) return;

    setIsNoAvailLoading(true);
    try {
      const currentAvails = myEmployee.availabilities || [];
      const cleanAvails = currentAvails.filter(s => !s.startsWith(currentMonthKey));
      const newAvails = Array.from(new Set([...cleanAvails, `no_avail_${currentMonthKey}`]));
      await onUpdateAvailabilities(myEmployee.id, newAvails);
      setIsNoAvailModalOpen(false);
    } catch (error) {
      console.error("Erro ao declarar indisponibilidade:", error);
    } finally {
      setIsNoAvailLoading(false);
    }
  };

  const handleClearNoAvailability = async () => {
    if (!myEmployee || !onUpdateAvailabilities) return;
    const currentMonthKeyNow = format(new Date(), 'yyyy-MM');
    if (!isAdmin && currentMonthKey < currentMonthKeyNow) return;

    try {
      const currentAvails = myEmployee.availabilities || [];
      const newAvails = currentAvails.filter(s => s !== `no_avail_${currentMonthKey}`);
      await onUpdateAvailabilities(myEmployee.id, newAvails);
    } catch (error) {
      console.error("Erro ao remover indisponibilidade:", error);
    }
  };
  const deadlineStr = deadlines?.[currentMonthKey] || '';

  React.useEffect(() => {
    if (deadlineStr) {
      const [d, t] = deadlineStr.split('T');
      setDeadlineInputDate(d || '');
      setDeadlineInputTime(t || '');
    } else {
      setDeadlineInputDate('');
      setDeadlineInputTime('');
    }
  }, [currentMonth, deadlineStr]);
  
  // Drag and Drop State
  const [draggedDay, setDraggedDay] = React.useState<Date | null>(null);
  const [replicationTarget, setReplicationTarget] = React.useState<Date | null>(null);
  const [isReplicationModalOpen, setIsReplicationModalOpen] = React.useState(false);
  
  // Deactivation confirmation modal for Admins
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = React.useState(false);
  const [deactivateTargetDay, setDeactivateTargetDay] = React.useState<Date | null>(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const selectedDayStr = selectedDay ? format(selectedDay, 'yyyy-MM-dd') : '';
  
  const employeesWorking = React.useMemo(() => {
    return employees
      .filter(emp => emp.workDays.some(d => d.date === selectedDayStr && !d.isCancelled))
      .sort((a, b) => {
        const nameA = a.artisticName || a.name || '';
        const nameB = b.artisticName || b.name || '';
        return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
      });
  }, [employees, selectedDayStr]);

  const normalizeSearch = (val: string) =>
    val
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const normalizedQuery = normalizeSearch(searchQuery);

  const { availablesMarked, availablesOthers } = React.useMemo(() => {
    const config = getDayConfig(selectedDayStr);
    const marked: Employee[] = [];
    const others: Employee[] = [];
    
    employees.forEach(emp => {
      if (emp.status === 'inactive') return;
      const isWorking = emp.workDays.some(d => d.date === selectedDayStr && !d.isCancelled);
      if (isWorking) return;
      
      const matchesQuery = !normalizedQuery || 
        normalizeSearch(emp.name || '').includes(normalizedQuery) || 
        (emp.artisticName && normalizeSearch(emp.artisticName).includes(normalizedQuery));
        
      if (!matchesQuery) return;
      
      const commonAvailable = !!config.isCommon && 
        (emp.availabilities?.includes(selectedDayStr) || emp.availabilities?.includes(`${selectedDayStr}_common`));
      const partyAvailable = (!!config.isParty || (config.parties && config.parties.length > 0)) && 
        emp.availabilities?.some(av => av.startsWith(`${selectedDayStr}_party`));
        
      if (commonAvailable || partyAvailable) {
        marked.push(emp);
      } else {
        others.push(emp);
      }
    });

    const sortByName = (a: Employee, b: Employee) => {
      const nameA = a.artisticName || a.name || '';
      const nameB = b.artisticName || b.name || '';
      return nameA.localeCompare(nameB, 'pt-BR', { sensitivity: 'base' });
    };
    
    return { 
      availablesMarked: marked.sort(sortByName), 
      availablesOthers: others.sort(sortByName) 
    };
  }, [employees, selectedDayStr, normalizedQuery, dayConfigs]);

  const toggleWorkDayType = (employee: Employee, date: Date, type: 'common' | 'party', party?: PartyConfig, isManualAssignment?: boolean) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const currentWorkDays = employee.workDays || [];

    if (type === 'common') {
      const existingCommon = currentWorkDays.find(d => d.date === dateStr && d.type === 'common' && !d.isCancelled);
      if (existingCommon) {
        // Toggle OFF CCSP only
        const newDays = currentWorkDays.filter(d => !(d.date === dateStr && d.type === 'common'));
        onUpdateDays(employee.id, newDays);
        return;
      }
      const hadCommonAvail = (employee.availabilities || []).some(a => a === dateStr || a === `${dateStr}_common`);
      const defaultShift = dateStr.endsWith('-12-31')
        ? 'Réveillon Dia (9h - 18h)'
        : dateStr.endsWith('-01-01')
          ? 'Ano Novo (10h - 18h)'
          : isSunday(parseISO(dateStr))
            ? 'Brinquedoteca (9h - 18h)'
            : 'Brinquedoteca 1 (9h - 18h)';
      const newDays: WorkDay[] = [...currentWorkDays, { 
        id: `${dateStr}_common_${Date.now()}`,
        date: dateStr, 
        type: 'common', 
        shift: defaultShift, 
        extraHours: 0,
        dailyRateAtTime: employee.dailyRate,
        partyRateAtTime: employee.partyRate,
        extraHourRateAtTime: employee.extraHourRate,
        levelAtTime: employee.level,
        isManualAssignment: isManualAssignment !== undefined ? isManualAssignment : !hadCommonAvail
      }];
      onUpdateDays(employee.id, newDays);
    } else if (type === 'party') {
      const selectedParty = party || (getDayConfig(dateStr).parties?.[0] || { id: 'default_party', name: 'Festa' });
      const isThisParty = (d: WorkDay) => 
        d.date === dateStr && 
        d.type === 'party' && 
        !d.isCancelled &&
        (d.partyId === selectedParty.id || (!d.partyId && selectedParty.id === 'default_party') || d.partyName === selectedParty.name);

      const existingParty = currentWorkDays.find(isThisParty);
      if (existingParty) {
        // Toggle OFF this specific party only
        const newDays = currentWorkDays.filter(d => !isThisParty(d));
        onUpdateDays(employee.id, newDays);
        return;
      }

      const isPartyGeneral = (employee.availabilities || []).includes(`${dateStr}_party`);
      const hadPartyAvail = isPartyGeneral || (employee.availabilities || []).includes(`${dateStr}_party_${selectedParty.id}`);

      const isOffice = (selectedParty.name || '').toLowerCase().includes('escritório') || (selectedParty.name || '').toLowerCase().includes('escritorio');
      const isJanitor = (selectedParty.name || '').toLowerCase().includes('zelador');
      
      let customTotalPay: number | undefined = undefined;
      let isReducedHours = false;
      let isCustomPay = false;
      let customHoursText = '';
      const dueDateOverride = selectedParty.customPaymentDueDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedParty.customPaymentDueDate)
        ? selectedParty.customPaymentDueDate
        : undefined;

      if (isOffice) {
        const timeStr = selectedParty.time || getDayConfig(dateStr).partyTime || '';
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
            if (endH >= startH) {
              hours = endH - startH;
            } else {
              hours = (endH + 24) - startH;
            }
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
      } else if (selectedParty.customPayMode === 'default_daily') {
        isCustomPay = true;
        customHoursText = `${selectedParty.name || 'Turno'} (Diária CCSP)`;
        customTotalPay = employee.dailyRate || 0;
      } else if (selectedParty.customPayMode === 'fixed') {
        isCustomPay = true;
        customHoursText = selectedParty.name || 'Valor Combinado';
        customTotalPay = Math.max(0, Number(selectedParty.customPayValue || 0));
      } else if (selectedParty.customPayMode === 'bonus') {
        const bonusVal = Math.max(0, Number(selectedParty.customPayValue || 0));
        isCustomPay = true;
        customHoursText = bonusVal > 0 ? `${selectedParty.name || 'Turno'} (+${formatCurrency(bonusVal)})` : (selectedParty.name || 'Diária + Adicional');
        customTotalPay = (employee.dailyRate || 0) + bonusVal;
      }

      const newDays: WorkDay[] = [...currentWorkDays, { 
        id: `${dateStr}_party_${selectedParty.id}_${Date.now()}`,
        date: dateStr, 
        type: 'party', 
        partyId: selectedParty.id,
        partyName: selectedParty.name,
        shift: selectedParty.time || getDayConfig(dateStr).partyTime || '',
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
        ...(dueDateOverride && {
          customPaymentDueDate: dueDateOverride
        })
      }];
      onUpdateDays(employee.id, newDays);
    }
  };

  const handleToggleWorkDayClick = (employee: Employee, date: Date, type: 'common' | 'party', party?: PartyConfig) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const currentWorkDays = employee.workDays || [];

    // If toggling off, do not prompt
    if (type === 'common') {
      const existingCommon = currentWorkDays.find(d => d.date === dateStr && d.type === 'common' && !d.isCancelled);
      if (existingCommon) {
        toggleWorkDayType(employee, date, 'common');
        return;
      }
    } else if (type === 'party') {
      const selectedParty = party || (getDayConfig(dateStr).parties?.[0] || { id: 'default_party', name: 'Festa' });
      const isThisParty = (d: WorkDay) => 
        d.date === dateStr && 
        d.type === 'party' && 
        !d.isCancelled &&
        (d.partyId === selectedParty.id || (!d.partyId && selectedParty.id === 'default_party') || d.partyName === selectedParty.name);
      const existingParty = currentWorkDays.find(isThisParty);
      if (existingParty) {
        toggleWorkDayType(employee, date, 'party', party);
        return;
      }
    }

    // Check availability
    let hasAvail = false;
    let targetActivityName = '';

    if (type === 'common') {
      targetActivityName = 'CCSP';
      hasAvail = (employee.availabilities?.includes(dateStr) || employee.availabilities?.includes(`${dateStr}_common`));
    } else if (type === 'party') {
      const selectedParty = party || (getDayConfig(dateStr).parties?.[0] || { id: 'default_party', name: 'Festa' });
      targetActivityName = selectedParty.name || 'Festa';
      const isDispPartyGeneral = employee.availabilities?.includes(`${dateStr}_party`);
      hasAvail = isDispPartyGeneral || !!employee.availabilities?.includes(`${dateStr}_party_${selectedParty.id}`);
    }

    if (hasAvail) {
      toggleWorkDayType(employee, date, type, party, false);
      return;
    }

    // Not marked: gather marked details and show confirmation modal
    const config = getDayConfig(dateStr);
    const dayAvails = (employee.availabilities || []).filter(a => a === dateStr || a.startsWith(`${dateStr}_`));
    const markedLabels: string[] = [];
    if (dayAvails.some(a => a === dateStr || a === `${dateStr}_common`)) {
      markedLabels.push('CCSP');
    }
    const partyAvails = dayAvails.filter(a => a.startsWith(`${dateStr}_party`));
    partyAvails.forEach(a => {
      if (a === `${dateStr}_party`) {
        markedLabels.push(config.parties?.[0]?.name || 'Festa');
      } else {
        const pId = a.replace(`${dateStr}_party_`, '');
        const p = config.parties?.find(partyItem => partyItem.id === pId);
        markedLabels.push(p ? p.name : 'Festa');
      }
    });

    const markedSummary = markedLabels.length > 0 
      ? markedLabels.join(', ')
      : 'Nenhuma disponibilidade informada para este dia';

    setManualOverrideTarget({
      employee,
      date,
      type,
      party,
      targetActivityName,
      markedSummary
    });
  };

  const updateShift = (employee: Employee, date: Date, shiftStr: string, customDetails?: CustomShiftDetails) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const newDays = employee.workDays.map(d => 
      d.date === dateStr && d.type === 'common' && !d.isCancelled
        ? applyShiftUpdateToWorkDay(d, shiftStr, customDetails)
        : d
    );
    onUpdateDays(employee.id, newDays);
  };

  const toggleWorkDay = (employee: Employee, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const isWorking = employee.workDays.some(d => d.date === dateStr && !d.isCancelled);
    let newDays: WorkDay[];
    
    if (isWorking) {
      newDays = employee.workDays.filter(d => d.date !== dateStr);
    } else {
      const filtered = employee.workDays.filter(d => d.date !== dateStr);
      const defaultShift = isSunday(date) ? 'Brinquedoteca (9h - 18h)' : 'Brinquedoteca 1 (9h - 18h)';
      newDays = [...filtered, { 
        date: dateStr, 
        type: 'common' as DayType, 
        shift: defaultShift,
        extraHours: 0,
        dailyRateAtTime: employee.dailyRate,
        partyRateAtTime: employee.partyRate,
        extraHourRateAtTime: (employee.extraHourRate && employee.extraHourRate > 0) ? employee.extraHourRate : 30,
        levelAtTime: employee.level
      }];
    }
    
    onUpdateDays(employee.id, newDays);
  };

  const updateExtraHours = (employee: Employee, hours: number) => {
    if (!selectedDay) return;
    const dateStr = format(selectedDay, 'yyyy-MM-dd');
    const defaultRate = (employee.extraHourRate && employee.extraHourRate > 0) ? employee.extraHourRate : 30;
    const newDays = employee.workDays.map(d => 
      d.date === dateStr ? { 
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
    if (!selectedDay) return;
    const dateStr = format(selectedDay, 'yyyy-MM-dd');
    const newDays = employee.workDays.map(d => {
      if (d.date === dateStr) {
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

  const handleCopyTeam = () => {
    const teamIds = employeesWorking.map(emp => emp.id);
    setCopiedTeam(teamIds);
  };

  const handlePasteTeam = () => {
    if (!copiedTeam || !selectedDay) return;
    
    copiedTeam.forEach(empId => {
      const employee = employees.find(e => e.id === empId);
      if (employee && !employee.workDays.some(d => d.date === selectedDayStr)) {
        const newDays = [...employee.workDays, { 
          date: selectedDayStr, 
          type: 'common' as DayType, 
          extraHours: 0,
          dailyRateAtTime: employee.dailyRate,
          partyRateAtTime: employee.partyRate,
          extraHourRateAtTime: employee.extraHourRate,
          levelAtTime: employee.level
        }];
        onUpdateDays(empId, newDays);
      }
    });
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, day: Date) => {
    if (isReadOnly) return;
    setDraggedDay(day);
    e.dataTransfer.setData('text/plain', format(day, 'yyyy-MM-dd'));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent, targetDay: Date) => {
    e.preventDefault();
    if (isReadOnly || !draggedDay || isSameDay(draggedDay, targetDay)) return;
    
    setReplicationTarget(targetDay);
    setIsReplicationModalOpen(true);
  };

  const confirmReplication = () => {
    if (draggedDay && replicationTarget) {
      const sourceDayStr = format(draggedDay, 'yyyy-MM-dd');
      const targetDayStr = format(replicationTarget, 'yyyy-MM-dd');
      
      employees.forEach(emp => {
        const sourceDayData = emp.workDays.find(d => d.date === sourceDayStr);
        const isInTarget = emp.workDays.some(d => d.date === targetDayStr);
        
        if (sourceDayData && !isInTarget) {
          // Add to target
          const newDays = [...emp.workDays, { ...sourceDayData, date: targetDayStr }];
          onUpdateDays(emp.id, newDays);
        } else if (!sourceDayData && isInTarget) {
          // Remove from target
          const newDays = emp.workDays.filter(d => d.date !== targetDayStr);
          onUpdateDays(emp.id, newDays);
        } else if (sourceDayData && isInTarget) {
          // Update target with source data (like extra hours)
          const newDays = emp.workDays.map(d => 
            d.date === targetDayStr ? { ...sourceDayData, date: targetDayStr } : d
          );
          onUpdateDays(emp.id, newDays);
        }
      });
    }
    setIsReplicationModalOpen(false);
    setDraggedDay(null);
    setReplicationTarget(null);
  };

  const handleConfirmCancellation = async () => {
    if (!cancelTargetDate || !myEmployee || !onCancelWorkDay) return;
    const dateStr = format(cancelTargetDate, 'yyyy-MM-dd');
    const monthKey = format(cancelTargetDate, 'yyyy-MM');
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const currentMonthKeyNow = format(new Date(), 'yyyy-MM');

    if (!isAdmin && (dateStr < todayStr || monthKey < currentMonthKeyNow)) {
      setIsCancelModalOpen(false);
      setCancelTargetDate(null);
      setCancelTargetWorkDayKey(null);
      return;
    }

    setIsCancellingLoading(true);
    try {
      const activeWorkDays = myEmployee.workDays?.filter(d => d.date === dateStr && !d.isCancelled) || [];
      const employeeName = myEmployee.artisticName || myEmployee.name;
      
      const targetWorkDay = cancelTargetWorkDayKey
        ? activeWorkDays.find(d => getWorkDayUniqueKey(d.date, d.type, d.partyId) === cancelTargetWorkDayKey) || activeWorkDays[0]
        : activeWorkDays[0];

      if (targetWorkDay) {
        await onCancelWorkDay(
          myEmployee.id, 
          dateStr, 
          targetWorkDay.type as 'common' | 'party', 
          employeeName,
          targetWorkDay.partyId,
          targetWorkDay.partyName
        );
      }
      setIsCancelModalOpen(false);
      setCancelTargetDate(null);
      setCancelTargetWorkDayKey(null);
    } catch (error) {
      console.error("Error during cancellation confirm:", error);
    } finally {
      setIsCancellingLoading(false);
    }
  };

  const confirmDeactivation = () => {
    if (deactivateTargetDay && onUpdateDayConfig) {
      const dayStr = format(deactivateTargetDay, 'yyyy-MM-dd');
      const currentConfig = getDayConfig(dayStr);
      onUpdateDayConfig(dayStr, {
        ...currentConfig,
        isCommon: false
      });
    }
    setIsDeactivateModalOpen(false);
    setDeactivateTargetDay(null);
  };

  const handleDayClick = (day: Date) => {
    if (isAdmin) {
      if (isReadOnly) return;
      
      const dayStr = format(day, 'yyyy-MM-dd');
      
      if (clickTimeoutRef.current && clickDayStrRef.current === dayStr) {
        // Double click detected!
        clearTimeout(clickTimeoutRef.current);
        clickTimeoutRef.current = null;
        clickDayStrRef.current = null;
        
        // Double click action: open modal
        setSelectedDay(day);
        setIsDayModalOpen(true);
      } else {
        // If a timeout was active for a different day, trigger it first
        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
          clickTimeoutRef.current = null;
          const prevDayStr = clickDayStrRef.current;
          if (prevDayStr) {
            const currentConfig = getDayConfig(prevDayStr);
            if (currentConfig.isCommon) {
              const prevDay = parseISO(prevDayStr);
              setDeactivateTargetDay(prevDay);
              setIsDeactivateModalOpen(true);
            } else {
              if (onUpdateDayConfig) {
                onUpdateDayConfig(prevDayStr, { ...currentConfig, isCommon: true });
              }
            }
          }
        }
        
        clickDayStrRef.current = dayStr;
        clickTimeoutRef.current = setTimeout(() => {
          clickTimeoutRef.current = null;
          clickDayStrRef.current = null;
          
          // Single click action: Toggle isCommon config
          const currentConfig = getDayConfig(dayStr);
          if (currentConfig.isCommon) {
            // Deactivating this day requires confirmation!
            setDeactivateTargetDay(day);
            setIsDeactivateModalOpen(true);
          } else {
            // Activating is immediate and safe
            const newConfig = {
              ...currentConfig,
              isCommon: true
            };
            if (onUpdateDayConfig) {
              onUpdateDayConfig(dayStr, newConfig);
            }
          }
        }, 280); // 280ms double click delay is standard and comfortable
      }
    } else {
      // Employee mode: toggle availability
      if (!myEmployee) return;
      
      const dayStr = format(day, 'yyyy-MM-dd');
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const monthKey = format(day, 'yyyy-MM');
      const currentMonthKeyNow = format(new Date(), 'yyyy-MM');

      const isPastDate = dayStr < todayStr;
      const isClosedMonth = monthKey < currentMonthKeyNow;

      // Proibir qualquer alteração ou cancelamento para funcionários comuns em datas passadas ou meses encerrados
      if (!isAdmin && (isPastDate || isClosedMonth)) {
        return;
      }
      
      // Check if scheduled
      const isScheduledCommon = myEmployee.workDays?.some(d => d.date === dayStr && d.type === 'common');
      const isScheduledParty = myEmployee.workDays?.some(d => d.date === dayStr && d.type === 'party');
      const isScheduled = isScheduledCommon || isScheduledParty;
      
      if (isScheduled) {
        setCancelTargetDate(day);
        setIsCancelModalOpen(true);
        return;
      }
      
      const deadlineVal = deadlines?.[monthKey];
      const isExpired = deadlineVal ? new Date() > new Date(deadlineVal) : false;
      const config = getDayConfig(dayStr);
      const isExtraordinary = isExtraordinaryActive(config);
      const hasIndividualOpening = !!getActiveIndividualOpening(myEmployee, monthKey);
      
      let isPartyDeadlinePassed = false;
      if (config.partyDeadline) {
        isPartyDeadlinePassed = new Date() > new Date(config.partyDeadline);
      } else {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const eventStart = new Date(day);
        eventStart.setHours(0, 0, 0, 0);
        isPartyDeadlinePassed = todayStart > eventStart;
      }
      
      const isPartyOpen = config.isParty && (!isPartyDeadlinePassed || hasIndividualOpening);
      
      // If global deadline is expired AND day is NOT extraordinarily open AND Party is NOT open AND no individual opening, click disabled
      if (isExpired && !isExtraordinary && !isPartyOpen && !hasIndividualOpening) {
        return;
      }
      
      // Se não houver atividade comum nem de festa marcada pelo admin E também não tiver Abertura Extra, o funcionário não pode selecionar disponibilidade
      if (!config.isCommon && !config.isParty && !isExtraordinary) {
        return;
      }
      
      const partyCount = config.parties?.length ?? (config.isParty ? 1 : 0);
      // Sempre abre o pop-up para dias com Festa (ou múltiplos eventos/CCSP+Festa), permitindo ao funcionário visualizar o nome completo da festa e o horário antes de escolher
      const hasScopeRestriction = !hasIndividualOpening && isExtraordinary && config.extraordinaryScope && config.extraordinaryScope !== 'all';
      const shouldOpenChoiceModal = config.isParty || (config.isCommon && config.isParty) || partyCount > 1 || hasScopeRestriction;

      if (shouldOpenChoiceModal) {
        setEmployeeChoiceDate(day);
        setIsEmployeeChoiceModalOpen(true);
      } else {
        const currentAvailabilities = (myEmployee.availabilities || []).filter(d => d !== `no_avail_${monthKey}`);
        let newAvailabilities: string[];
        
        let isAdding = false;
        if (config.isParty) {
          const hasParty = currentAvailabilities.some(d => d.startsWith(`${dayStr}_party`));
          if (hasParty) {
            if (isOptionLockedForEmployee(dayStr, `${dayStr}_party`, myEmployee, config, isExpired)) {
              alert(
                hasIndividualOpening && !isExtraordinary
                  ? "🔒 Sua disponibilidade para este evento já estava registrada antes da liberação individual e não pode ser removida (solicite cancelamento se necessário)."
                  : "🔒 Sua disponibilidade para este evento já estava confirmada antes da Abertura Extra e não pode ser removida."
              );
              return;
            }
            newAvailabilities = currentAvailabilities.filter(d => !d.startsWith(`${dayStr}_party`));
          } else {
            if (!hasIndividualOpening && isOptionExcludedByExtraordinaryScope(dayStr, `${dayStr}_party`, config)) {
              alert("⚡ Esta Abertura Extra está restrita apenas para o CCSP (Sede). Não é possível cadastrar disponibilidade para eventos neste dia.");
              return;
            }
            const clean = currentAvailabilities.filter(d => !d.startsWith(`${dayStr}_party`));
            newAvailabilities = [...clean, `${dayStr}_party`];
            isAdding = true;
          }
        } else {
          // Common day (default)
          const hasCommon = currentAvailabilities.includes(dayStr) || currentAvailabilities.includes(`${dayStr}_common`);
          if (hasCommon) {
            if (isOptionLockedForEmployee(dayStr, dayStr, myEmployee, config, isExpired)) {
              alert(
                hasIndividualOpening && !isExtraordinary
                  ? "🔒 Sua disponibilidade para este dia já estava registrada antes da liberação individual e não pode ser removida (solicite cancelamento se necessário)."
                  : "🔒 Sua disponibilidade para este dia já estava confirmada antes da Abertura Extra e não pode ser removida."
              );
              return;
            }
            newAvailabilities = currentAvailabilities.filter(d => d !== dayStr && d !== `${dayStr}_common`);
          } else {
            if (!hasIndividualOpening && isOptionExcludedByExtraordinaryScope(dayStr, `${dayStr}_common`, config)) {
              alert("⚡ Esta Abertura Extra está restrita apenas para Festas/Eventos. Não é possível cadastrar disponibilidade para o CCSP neste dia.");
              return;
            }
            const clean = currentAvailabilities.filter(d => d !== dayStr && d !== `${dayStr}_common`);
            newAvailabilities = [...clean, `${dayStr}_common`];
            isAdding = true;
          }
        }
        
        newAvailabilities = Array.from(new Set(newAvailabilities));

        if (onUpdateAvailabilities) {
          if (isAdding) {
            triggerParticleBurst(dayStr);
          }
          onUpdateAvailabilities(myEmployee.id, newAvailabilities);
        }
      }
    }
  };

  const employeesWithAvailabilitiesCount = React.useMemo(() => {
    return employees.map(emp => {
      let count = 0;
      const monthAvailStrings = emp.availabilities?.filter(str => str.startsWith(currentMonthKey) && !str.startsWith('login_')) || [];
      const hasDeclaredNoAvail = emp.availabilities?.includes(`no_avail_${currentMonthKey}`);
      const uniqueDates = Array.from(new Set(monthAvailStrings.filter(s => !s.startsWith('no_avail_')).map(s => s.split('_')[0])));

      uniqueDates.forEach(dateStr => {
        const config = getDayConfig(dateStr);
        const hasCommon = monthAvailStrings.some(s => s === dateStr || s === `${dateStr}_common`);
        const hasParty = monthAvailStrings.some(s => s.startsWith(`${dateStr}_party`));

        if (hasCommon && config.isCommon) count++;
        if (hasParty && config.isParty) count++;
      });

      return { ...emp, availabilitiesCount: count, hasDeclaredNoAvail };
    }).sort((a, b) => {
      if (a.hasDeclaredNoAvail && !b.hasDeclaredNoAvail) return 1;
      if (!a.hasDeclaredNoAvail && b.hasDeclaredNoAvail) return -1;
      return b.availabilitiesCount - a.availabilitiesCount;
    });
  }, [employees, currentMonthKey, dayConfigs]);

  const scheduledDaysThisMonth = React.useMemo(() => {
    if (!myEmployee || !myEmployee.workDays) return [];
    return myEmployee.workDays
      .filter(d => {
        if (d.isCancelled) return false;
        const date = parseISO(d.date);
        return isSameMonth(date, currentMonth);
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [myEmployee, currentMonth]);

  const totalEarningsThisMonth = React.useMemo(() => {
    if (!myEmployee) return 0;
    return scheduledDaysThisMonth.reduce((acc, d) => {
      const isParty = d.type === 'party';
      let dayBase = 0;
      if ((d.isReducedHours || d.isCustomPay) && d.customTotalPay !== undefined && d.customTotalPay >= 0) {
        dayBase = d.customTotalPay;
      } else if (isParty) {
        dayBase = d.partyRateAtTime !== undefined ? d.partyRateAtTime : myEmployee.partyRate;
      } else {
        dayBase = d.dailyRateAtTime !== undefined ? d.dailyRateAtTime : myEmployee.dailyRate;
      }
      if (d.isOvernight && d.overnightPay !== undefined && d.overnightPay > 0) {
        dayBase += d.overnightPay;
      }
      const extraRate = (d.extraHourRateAtTime && d.extraHourRateAtTime > 0) ? d.extraHourRateAtTime : (myEmployee.extraHourRate || 0);
      const extra = (d.extraHours || 0) * extraRate;
      return acc + dayBase + extra;
    }, 0);
  }, [myEmployee, scheduledDaysThisMonth]);





  const toastTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const [deadlineToast, setDeadlineToast] = React.useState<{ show: boolean; message: string; submessage?: string; type: 'success' | 'info' } | null>(null);

  const showDeadlineToast = (message: string, submessage?: string, type: 'success' | 'info' = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setDeadlineToast({ show: true, message, submessage, type });
    toastTimeoutRef.current = setTimeout(() => {
      setDeadlineToast(null);
    }, 3500);
  };

  const handleSaveDeadline = () => {
    if (onUpdateDeadline && deadlineInputDate && deadlineInputTime) {
      onUpdateDeadline(currentMonthKey, `${deadlineInputDate}T${deadlineInputTime}`);
      showDeadlineToast(
        `Prazo de ${format(currentMonth, 'MMMM', { locale: ptBR })} salvo!`,
        `Limite definido para ${format(new Date(`${deadlineInputDate}T${deadlineInputTime}`), "dd/MM/yyyy 'às' HH:mm")}`,
        'success'
      );
    }
  };

  const handleClearDeadline = () => {
    if (onUpdateDeadline) {
      onUpdateDeadline(currentMonthKey, '');
      showDeadlineToast(
        `Prazo de ${format(currentMonth, 'MMMM', { locale: ptBR })} removido!`,
        'O envio de disponibilidades agora está sem prazo limite.',
        'info'
      );
    }
  };

  const nowDate = new Date(nowTick);
  const currentMonthKeyNow = format(nowDate, 'yyyy-MM');
  const todayStrNow = format(nowDate, 'yyyy-MM-dd');
  const isPastMonth = currentMonthKey < currentMonthKeyNow;

  const currentDeadline = deadlines?.[currentMonthKey];
  const deadlineDate = currentDeadline ? new Date(currentDeadline) : null;
  const isDeadlinePassed = deadlineDate ? nowDate > deadlineDate : false;

  const myIndividualOpening = !isAdmin && !isPastMonth
    ? getActiveIndividualOpening(myEmployee, currentMonthKey, nowDate)
    : null;

  const activeIndividualOpeningsThisMonth = React.useMemo(() => {
    const now = new Date(nowTick);
    return employees
      .filter(emp => emp.status !== 'inactive')
      .map(emp => {
        const opening = getActiveIndividualOpening(emp, currentMonthKey, now);
        if (!opening) return null;
        return {
          emp,
          opening,
          untilDate: new Date(opening.openUntil)
        };
      })
      .filter((item): item is { emp: Employee; opening: IndividualMonthOpening; untilDate: Date } => item !== null)
      .sort((a, b) => a.untilDate.getTime() - b.untilDate.getTime());
  }, [employees, currentMonthKey, nowTick]);

  return (
    <div className="flex flex-col gap-6">
      {/* Toast Notification (slides from top downwards) */}
      <AnimatePresence>
        {deadlineToast && (
          <div className="fixed top-4 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -40, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 450, damping: 28 }}
              className={cn(
                "pointer-events-auto flex items-center gap-3.5 px-4 py-3 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.6)] border backdrop-blur-xl max-w-md w-full sm:w-auto",
                deadlineToast.type === 'success'
                  ? "bg-slate-900/95 dark:bg-slate-950/95 border-emerald-500/50 text-white"
                  : "bg-slate-900/95 dark:bg-slate-950/95 border-amber-500/50 text-white"
              )}
            >
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-inner",
                deadlineToast.type === 'success' 
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
              )}>
                {deadlineToast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
              </div>
              <div className="flex-1 pr-1 min-w-0">
                <p className="text-xs md:text-sm font-black tracking-tight leading-tight">{deadlineToast.message}</p>
                {deadlineToast.submessage && (
                  <p className="text-[10px] md:text-[11px] text-slate-400 font-medium leading-tight mt-0.5 truncate">{deadlineToast.submessage}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDeadlineToast(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              >
                <X size={15} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Deadline & Extraordinary Open Notification Banners */}
      <div className="space-y-3">
        {!isAdmin && (
          myIndividualOpening ? (
            <div className="border rounded-xl p-4 flex items-center justify-between gap-3 shadow-md transition-all duration-200 animate-in fade-in slide-in-from-top-2 bg-cyan-500/10 border-cyan-500/40 text-cyan-950 dark:text-cyan-100">
              <div className="flex items-center gap-3">
                <Unlock className="text-cyan-600 dark:text-cyan-400 shrink-0" size={20} />
                <div>
                  <p className="text-xs md:text-sm font-black">
                    Liberação Individual Ativa ({format(currentMonth, 'MMMM', { locale: ptBR })}): envie suas disponibilidades até{' '}
                    {format(new Date(myIndividualOpening.openUntil), "dd/MM/yyyy 'às' HH:mm")}.
                  </p>
                  <p className="text-[10px] md:text-[11px] text-cyan-900/80 dark:text-cyan-200/80 mt-0.5 font-bold">
                    Você pode marcar dias futuros (CCSP e Festas). Disponibilidades já enviadas anteriormente permanecem travadas.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className={cn(
              "border rounded-xl p-4 flex items-center justify-between shadow-md transition-all duration-200 animate-in fade-in slide-in-from-top-2",
              isDeadlinePassed 
                ? "bg-red-500/10 border-red-500/20 text-red-900 dark:text-red-200" 
                : deadlineDate 
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-950 dark:text-amber-200" 
                  : "bg-blue-500/10 border-blue-500/20 text-blue-900 dark:text-blue-200"
            )}>
              <div className="flex items-center gap-3">
                {isDeadlinePassed ? (
                  <Lock className="text-red-600 dark:text-red-400 shrink-0 animate-bounce" size={20} />
                ) : deadlineDate ? (
                  <Unlock className="text-amber-600 dark:text-yellow-400 shrink-0" size={20} />
                ) : (
                  <Calendar className="text-blue-600 dark:text-blue-400 shrink-0" size={20} />
                )}
                <div>
                  <p className="text-xs md:text-sm font-black">
                    {isDeadlinePassed ? (
                      `Prazo Encerrado! O envio de disponibilidades para ${format(currentMonth, 'MMMM', { locale: ptBR })} expirou em ${format(deadlineDate!, "dd/MM/yyyy 'às' HH:mm")}.`
                    ) : deadlineDate ? (
                      `Prazo Limite (CCSP): Defina suas disponibilidades de ${format(currentMonth, 'MMMM', { locale: ptBR })} até ${format(deadlineDate, "dd/MM/yyyy 'às' HH:mm")}.`
                    ) : (
                      `Disponibilidades de ${format(currentMonth, 'MMMM', { locale: ptBR })}: Sem prazo limite definido.`
                    )}
                  </p>
                  {!isDeadlinePassed && (
                    <p className="text-[10px] text-amber-900 dark:text-yellow-400/80 mt-0.5 font-bold">Toque nos dias do calendário para marcar/desmarcar os dias em que você pode trabalhar.</p>
                  )}
                </div>
              </div>
            </div>
          )
        )}

        {/* Extraordinary Open Alert Banner & Details Section for current month */}
        {(() => {
          if (isExtraordinaryBannerDismissed) return null;

          const extraordinaryDays = calendarDays.filter(d => {
            if (!isSameMonth(d, monthStart)) return false;
            const cfg = getDayConfig(format(d, 'yyyy-MM-dd'));
            return isExtraordinaryActive(cfg);
          });

          if (extraordinaryDays.length === 0) return null;

          // Gather details per day
          const extraordinaryDaysData = extraordinaryDays.map(d => {
            const dateStr = format(d, 'yyyy-MM-dd');
            const cfg = getDayConfig(dateStr);
            
            // Find employees who sent availability during extraordinary opening
            const extraEmps = employees.filter(emp => isExtraordinaryAvailability(emp, dateStr, cfg)).map(emp => {
              const isDispCommon = (cfg.isCommon !== false) && 
                (emp.availabilities?.includes(dateStr) || emp.availabilities?.includes(`${dateStr}_common`));
              
              const empPartyAvails = (emp.availabilities || []).filter(a => a.startsWith(`${dateStr}_party`));
              const partyDetails: string[] = [];
              if (empPartyAvails.length > 0) {
                empPartyAvails.forEach(av => {
                  if (av === `${dateStr}_party`) {
                    partyDetails.push(cfg.parties?.[0]?.name || 'Festa');
                  } else {
                    const pId = av.replace(`${dateStr}_party_`, '');
                    const party = cfg.parties?.find(p => p.id === pId);
                    partyDetails.push(party ? party.name : 'Festa');
                  }
                });
              }

              return {
                employee: emp,
                isDispCommon,
                partyDetails
              };
            });

            return {
              date: d,
              dateStr,
              cfg,
              extraEmps
            };
          });

          const totalExtraSubmissions = extraordinaryDaysData.reduce((acc, item) => acc + item.extraEmps.length, 0);

          return (
            <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl overflow-hidden shadow-lg animate-in fade-in">
              {/* Header Banner */}
              <div className="p-3 md:p-3.5 bg-amber-500/15 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20">
                <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                  <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                    <Zap size={18} className="text-amber-400 fill-amber-400 animate-pulse" />
                  </div>
                  <div className="flex-1 text-xs md:text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-amber-300 text-sm md:text-base">Abertura Extra</span>
                      {isAdmin && totalExtraSubmissions > 0 && (
                        <span className="bg-amber-500/30 text-amber-200 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-amber-500/50 flex items-center gap-1">
                          <UserCheck size={12} />
                          {totalExtraSubmissions} {totalExtraSubmissions === 1 ? 'novo envio' : 'novos envios'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsExtraordinaryDetailsOpen(!isExtraordinaryDetailsOpen)}
                    className="bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1 shadow-xs"
                  >
                    <span>{isExtraordinaryDetailsOpen ? 'Ocultar' : 'Ver Dias'}</span>
                    {isExtraordinaryDetailsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  <button
                    onClick={() => setIsExtraordinaryBannerDismissed(true)}
                    className="text-amber-300/80 hover:text-amber-100 p-1.5 rounded-lg hover:bg-amber-500/20 transition-colors shrink-0"
                    title="Ocultar aviso de abertura extra"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Expandable Details Session */}
              {isExtraordinaryDetailsOpen && (
                <div className="p-3 md:p-3.5 space-y-3 bg-brand-bg/40">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {extraordinaryDaysData.map(({ date, dateStr, cfg, extraEmps }) => {
                      const myAvails = !isAdmin && myEmployee 
                        ? (myEmployee.availabilities || []).filter(a => a === dateStr || a.startsWith(`${dateStr}_`))
                        : [];
                      const hasMyAvail = myAvails.length > 0;

                      // Check options open in this day based on extraordinary scope
                      const isCcspScope = cfg.isCommon !== false && (
                        !cfg.extraordinaryScope || 
                        cfg.extraordinaryScope === 'all' || 
                        cfg.extraordinaryScope === 'ccsp' ||
                        cfg.extraordinaryCcspOpen
                      );
                      const partiesScope = (cfg.parties || []).filter(p => {
                        if (!cfg.extraordinaryScope || cfg.extraordinaryScope === 'all' || cfg.extraordinaryScope === 'parties') return true;
                        if (cfg.extraordinaryPartyIds && cfg.extraordinaryPartyIds.includes(p.id)) return true;
                        return false;
                      });

                      return (
                        <div 
                          key={dateStr}
                          className="bg-brand-card/80 border border-amber-500/30 hover:border-amber-500/60 rounded-xl p-3.5 transition-all flex flex-col justify-between gap-2.5 shadow-xs group"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                                <span className="font-black text-xs md:text-sm text-brand-text capitalize truncate">
                                  {format(date, "EEEE, dd 'de' MMMM", { locale: ptBR })}
                                </span>
                              </div>
                              {isAdmin && (
                                <button
                                  onClick={() => {
                                    setSelectedDay(date);
                                    setIsDayModalOpen(true);
                                  }}
                                  className="text-[10px] font-extrabold text-amber-300 hover:text-white bg-amber-500/25 hover:bg-amber-500/40 px-2 py-1 rounded-md border border-amber-500/40 transition-colors flex items-center gap-1 shrink-0 shadow-xs"
                                >
                                  <span>Gerenciar</span>
                                  <ExternalLink size={10} />
                                </button>
                              )}
                            </div>

                            {/* Prazo Limite */}
                            {cfg.extraordinaryDeadline && (
                              <div className="text-[10px] text-amber-300/90 font-medium mb-2 flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 w-fit">
                                <Clock size={10} />
                                <span>Prazo: {format(new Date(cfg.extraordinaryDeadline), "dd/MM 'às' HH:mm")}</span>
                              </div>
                            )}

                            {/* Admin View: Submissions Count and List */}
                            {isAdmin ? (
                              <div className="mt-2 space-y-1">
                                <div className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center justify-between">
                                  <span>Envios neste dia:</span>
                                  <span className="text-amber-400 font-extrabold">{extraEmps.length}</span>
                                </div>

                                {extraEmps.length === 0 ? (
                                  <div className="p-2 rounded-lg bg-brand-bg/50 border border-brand-border/40 text-center text-[11px] text-brand-muted italic">
                                    Nenhum novo envio registrado ainda neste dia.
                                  </div>
                                ) : (
                                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                    {extraEmps.map(({ employee: emp, isDispCommon, partyDetails }) => (
                                      <div 
                                        key={emp.id}
                                        className="flex items-center justify-between gap-2 py-1 px-2 rounded-md bg-amber-500/[0.08] border border-amber-500/25 text-xs hover:bg-amber-500/15 transition-colors"
                                      >
                                        <span className="font-bold text-brand-text truncate text-xs">
                                          {emp.artisticName || emp.name}
                                        </span>
                                        <div className="flex items-center gap-1 shrink-0">
                                          {isDispCommon && (
                                            <span className="text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded">
                                              CCSP
                                            </span>
                                          )}
                                          {partyDetails.map((pName, idx) => (
                                            <span key={idx} className="text-[9px] font-black bg-brand-party/20 text-brand-party border border-brand-party/30 px-1.5 py-0.2 rounded max-w-[110px] truncate" title={`Festa: ${pName}`}>
                                              {pName}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              /* Employee View: Open Options & Personal Action Status */
                              <div className="space-y-2 mt-2">
                                {/* Open Scopes */}
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mr-0.5">
                                    Vagas:
                                  </span>
                                  {isCcspScope && (
                                    <span className="text-[9px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded flex items-center gap-1">
                                      🏢 CCSP
                                    </span>
                                  )}
                                  {partiesScope.map((p, pIdx) => (
                                    <span key={`${p.id || 'p'}_${pIdx}`} className="text-[9px] font-black bg-brand-party/20 text-brand-party border border-brand-party/30 px-1.5 py-0.5 rounded flex items-center gap-1 truncate max-w-[120px]" title={p.name}>
                                      🎉 {p.name}
                                    </span>
                                  ))}
                                  {!isCcspScope && partiesScope.length === 0 && (
                                    <span className="text-[10px] text-brand-muted italic">Em aberto</span>
                                  )}
                                </div>

                                {/* Personal Status */}
                                {hasMyAvail ? (
                                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2 shadow-xs">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                      <span className="text-xs font-bold text-emerald-300 truncate">
                                        Disponibilidade enviada
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleDayClick(date)}
                                      className="text-[10px] font-extrabold text-emerald-300 hover:text-white bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-500/30 px-2 py-0.5 rounded-md transition-all active:scale-95 shrink-0"
                                    >
                                      Alterar
                                    </button>
                                  </div>
                                ) : (
                                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 shadow-xs">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping shrink-0" />
                                      <span className="text-xs font-medium text-amber-200 truncate">
                                        Disponível para envio
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleDayClick(date)}
                                      className="text-[10px] font-black text-slate-950 bg-amber-400 hover:bg-amber-300 px-2.5 py-1 rounded-md shadow-sm transition-all active:scale-95 shrink-0"
                                    >
                                      Candidatar-se
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* No Availability Declared Alert Banner for employee */}
        {!isAdmin && hasDeclaredNoAvail && (
          <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-3.5 flex items-center justify-between gap-3 text-red-200 animate-in fade-in shadow-md">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-9 h-9 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                <Ban size={20} className="text-red-400" />
              </div>
              <div className="flex-1 text-xs md:text-sm">
                <p className="font-black text-red-300">
                  Você declarou que NÃO terá disponibilidade em {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}.
                </p>
                <p className="text-[11px] text-red-200/80 font-medium mt-0.5">
                  A administração foi notificada que você respondeu e que não estará disponível neste mês.
                </p>
              </div>
            </div>
            {(!isDeadlinePassed || !!myIndividualOpening) && (
              <button
                type="button"
                onClick={handleClearNoAvailability}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/40 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shrink-0"
              >
                Alterar / Selecionar Dias
              </button>
            )}
          </div>
        )}
      </div>

      {/* Admin Deadline Setup Panel */}
      {isAdmin && (!isDeadlinePassed || showDeadlineAdminCard) && (
        <div className={cn(
          "border rounded-xl p-4 md:p-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in duration-200 transition-all",
          isDeadlinePassed 
            ? "bg-red-500/[0.03] border-red-500/40 shadow-red-500/5" 
            : "bg-brand-card border-brand-border"
        )}>
          <div className="flex items-center gap-3">
            <div className="relative">
              {isDeadlinePassed ? (
                <Lock className="text-red-500 shrink-0" size={24} />
              ) : (
                <Clock className="text-brand-primary shrink-0" size={24} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-brand-text">Prazo de Disponibilidades ({format(currentMonth, 'MMMM', { locale: ptBR })})</h3>
                {isDeadlinePassed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                    <Lock size={10} className="shrink-0" /> Fechado
                  </span>
                ) : deadlineDate ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    <Unlock size={10} className="shrink-0" /> Aberto
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-brand-muted">
                {isDeadlinePassed 
                  ? `O prazo para envio de disponibilidades expirou em ${format(deadlineDate!, "dd/MM/yyyy 'às' HH:mm")}.`
                  : "Defina até quando a equipe pode registrar disponibilidade"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input 
              type="date"
              value={deadlineInputDate}
              onChange={(e) => setDeadlineInputDate(e.target.value)}
              className={cn(
                "bg-brand-bg border text-xs rounded-lg py-1.5 px-3 focus:outline-none focus:border-brand-primary text-brand-text",
                isDeadlinePassed ? "border-red-500/30" : "border-brand-border"
              )}
            />
            <input 
              type="time"
              value={deadlineInputTime}
              onChange={(e) => setDeadlineInputTime(e.target.value)}
              className={cn(
                "bg-brand-bg border text-xs rounded-lg py-1.5 px-3 focus:outline-none focus:border-brand-primary text-brand-text",
                isDeadlinePassed ? "border-red-500/30" : "border-brand-border"
              )}
            />
            <button 
              onClick={handleSaveDeadline}
              className="bg-brand-primary hover:bg-brand-primary-hover text-slate-900 text-xs font-bold py-1.5 px-4 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm active:scale-95"
            >
              <Save size={14} /> Salvar Prazo
            </button>
            {currentDeadline && (
              <button 
                onClick={handleClearDeadline}
                className="bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold py-1.5 px-3 rounded-lg transition-colors"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Admin Individual Opening Panel (visible above calendar ONLY on closed non-past months) */}
      {isAdmin && isDeadlinePassed && !isPastMonth && onGrantIndividualOpening && (
        <div className="border border-cyan-500/35 bg-cyan-500/[0.04] rounded-xl p-4 shadow-lg flex flex-col gap-3 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
                <Unlock size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-black text-brand-text capitalize">
                    Liberação Individual ({format(currentMonth, 'MMMM', { locale: ptBR })})
                  </h3>
                  {activeIndividualOpeningsThisMonth.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      {activeIndividualOpeningsThisMonth.length} ativo{activeIndividualOpeningsThisMonth.length === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-brand-muted mt-0.5">
                  Abra o envio de disponibilidades (CCSP e Festas) apenas para pessoas específicas sem reabrir a escala geral.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIndividualModalInitialIds([]);
                setIndividualModalInitialUntil(undefined);
                setIsIndividualOpeningModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 shrink-0"
            >
              <UserPlus size={14} />
              <span>Liberar Funcionário(s)</span>
            </button>
          </div>

          {activeIndividualOpeningsThisMonth.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-cyan-500/20">
              {activeIndividualOpeningsThisMonth.map(({ emp, opening, untilDate }) => (
                <div
                  key={emp.id}
                  className="inline-flex items-center gap-2 bg-brand-card border border-cyan-500/40 rounded-lg px-2.5 py-1.5 text-xs shadow-xs"
                >
                  <span className="font-bold text-brand-text">
                    {emp.artisticName || emp.name}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded">
                    até {format(untilDate, "dd/MM 'às' HH:mm")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIndividualModalInitialIds([emp.id]);
                      setIndividualModalInitialUntil(opening.openUntil);
                      setIsIndividualOpeningModalOpen(true);
                    }}
                    className="text-[10px] font-bold text-cyan-400 hover:text-cyan-200 underline"
                    title="Alterar ou estender tempo limite"
                  >
                    Estender
                  </button>
                  {onRevokeIndividualOpening && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onRevokeIndividualOpening(emp.id, currentMonthKey);
                        showDeadlineToast(
                          `Liberação encerrada`,
                          `${emp.artisticName || emp.name} voltou para o bloqueio padrão do mês.`,
                          'info'
                        );
                      }}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/15 p-0.5 rounded transition-colors"
                      title="Encerrar liberação individual agora"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Flex container for main calendar + sidebar */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Calendar Section */}
        <div className="flex-1 space-y-6">
          {/* Seasonal Colônia CCSP Banner (only in January when at least 1 Colônia day is configured) */}
          {currentMonth.getMonth() === 0 && (() => {
            const monthDaysList = eachDayOfInterval({ start: monthStart, end: monthEnd });
            const coloniaDays = monthDaysList.filter(d =>
              getDayConfig(format(d, 'yyyy-MM-dd')).parties?.some(isColoniaCcspSlot)
            );
            if (coloniaDays.length === 0) return null;

            const firstDay = coloniaDays[0];
            const lastDay = coloniaDays[coloniaDays.length - 1];
            const dateRangeLabel = coloniaDays.length === 1
              ? format(firstDay, "dd/MM")
              : `${format(firstDay, "dd")} a ${format(lastDay, "dd/MM")}`;

            const firstSlot = getDayConfig(format(firstDay, 'yyyy-MM-dd')).parties?.find(isColoniaCcspSlot);
            const timeLabel = firstSlot?.time || '09h até 17h';
            const paymentDueLabel = format(new Date(currentMonth.getFullYear(), 1, 15), 'dd/MM');

            const myMarkedCount = !isAdmin && myEmployee
              ? coloniaDays.filter(d => {
                  const dStr = format(d, 'yyyy-MM-dd');
                  const cSlot = getDayConfig(dStr).parties?.find(isColoniaCcspSlot);
                  return Boolean(
                    myEmployee.availabilities?.includes(`${dStr}_party`) ||
                    (cSlot && myEmployee.availabilities?.includes(`${dStr}_party_${cSlot.id}`))
                  );
                }).length
              : 0;

            const totalAdminColoniaWorkers = isAdmin
              ? coloniaDays.reduce((acc, d) => {
                  const dStr = format(d, 'yyyy-MM-dd');
                  return acc + employees.filter(emp =>
                    emp.workDays.some(wd => wd.date === dStr && wd.type === 'party' && !wd.isCancelled && isColoniaCcspWorkDay(wd))
                  ).length;
                }, 0)
              : 0;

            return (
              <div className="relative overflow-hidden bg-gradient-to-r from-teal-500/15 via-cyan-500/10 to-amber-500/15 border border-teal-400/45 rounded-xl p-3.5 md:p-4 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-amber-300 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                    <Sun size={20} className="stroke-[2.5]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm md:text-base font-black text-teal-950 dark:text-teal-100">
                        Colônia CCSP — Especial de Férias
                      </h3>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-teal-500/20 text-teal-800 dark:text-teal-200 border border-teal-400/40 tabular-nums whitespace-nowrap">
                        {dateRangeLabel}
                      </span>
                    </div>
                    <p className="text-[11px] md:text-xs text-teal-900/80 dark:text-teal-100/80 font-medium mt-0.5 tabular-nums">
                      {timeLabel} · Diária CCSP padrão · Previsão de pagamento {paymentDueLabel}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2 shrink-0">
                  {isAdmin ? (
                    <>
                      <span className="text-[11px] font-bold text-teal-900 dark:text-teal-200 bg-teal-500/15 border border-teal-400/35 px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap">
                        {totalAdminColoniaWorkers} {totalAdminColoniaWorkers === 1 ? 'alocação' : 'alocações'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDay(firstDay);
                          setIsDayModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-amber-300 hover:from-teal-300 hover:to-amber-200 text-slate-950 font-black text-xs transition-all shadow-sm active:scale-95 whitespace-nowrap"
                      >
                        Gerenciar Colônia
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-black text-teal-900 dark:text-teal-100 bg-teal-500/20 border border-teal-400/45 px-3 py-1.5 rounded-lg tabular-nums whitespace-nowrap">
                      {myMarkedCount > 0
                        ? `${myMarkedCount} de ${coloniaDays.length} ${coloniaDays.length === 1 ? 'dia marcado' : 'dias marcados'}`
                        : 'Disponível para marcar no calendário'}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="bg-brand-card border border-brand-border rounded-xl overflow-hidden shadow-2xl">
            {/* Calendar Header */}
            <div className={cn(
              "relative overflow-hidden flex items-center justify-between p-3 md:p-6 border-b border-brand-border transition-colors",
              currentMonth.getMonth() === 0
                ? "bg-gradient-to-r from-teal-500/[0.11] via-cyan-400/[0.05] to-amber-400/[0.11]"
                : christmasMode && currentMonth.getMonth() === 11
                  ? "bg-gradient-to-r from-emerald-500/[0.09] via-rose-500/[0.04] to-amber-400/[0.08]"
                  : "bg-brand-bg/30"
            )}>
              {currentMonth.getMonth() === 0 && <JanuarySkyOverlay />}
              {christmasMode && currentMonth.getMonth() === 11 && <DecemberChristmasOverlay />}

              <div className="relative z-10 flex items-center gap-3 md:gap-4">
                <div className="overflow-visible py-0.5 min-w-[140px] md:min-w-[180px]">
                  <AnimatePresence mode="wait" custom={direction} initial={false}>
                    <motion.h2
                      key={format(currentMonth, 'yyyy-MM')}
                      custom={direction}
                      initial={{ opacity: 0, x: direction > 0 ? 25 : -25 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction > 0 ? -25 : 25 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="text-base md:text-xl font-black text-brand-text flex items-center gap-2"
                    >
                      <span className="capitalize">{format(currentMonth, 'MMMM yyyy', { locale: ptBR })}</span>
                      {currentMonth.getMonth() === 0 && (
                        <AnimatedKiteIcon size={24} className="ml-0.5" />
                      )}
                      {christmasMode && currentMonth.getMonth() === 11 && (
                        <ChristmasTreeIcon size={22} className="ml-0.5" />
                      )}
                      {isAdmin && isDeadlinePassed && (
                        <button 
                          onClick={() => setShowDeadlineAdminCard(prev => !prev)}
                          className={cn(
                            "flex items-center justify-center p-1.5 rounded-md transition-all",
                            showDeadlineAdminCard 
                              ? "bg-red-500 text-white" 
                              : "text-red-500 hover:text-red-400 bg-red-500/10 hover:bg-red-500/20"
                          )}
                          title={showDeadlineAdminCard ? "Esconder configurações de prazo" : "Prazo encerrado. Clique para reabrir configurações."}
                        >
                          <Lock size={14} className="shrink-0" />
                        </button>
                      )}
                    </motion.h2>
                  </AnimatePresence>
                </div>
                <div className="flex items-center bg-brand-bg border border-brand-border rounded-lg p-0.5 md:p-1">
                  <button 
                    onClick={handlePrevMonth}
                    className="p-1 md:p-1.5 hover:bg-brand-primary/10 rounded-md transition-all text-brand-muted hover:text-brand-text active:scale-90"
                    title="Mês anterior"
                  >
                    <ChevronLeft size={18} className="md:w-5 md:h-5" />
                  </button>
                  <button 
                    onClick={handleNextMonth}
                    className="p-1 md:p-1.5 hover:bg-brand-primary/10 rounded-md transition-all text-brand-muted hover:text-brand-text active:scale-90"
                    title="Próximo mês"
                  >
                    <ChevronRight size={18} className="md:w-5 md:h-5" />
                  </button>
                </div>
              </div>
              
              <div className="relative z-10 flex items-center gap-2 sm:gap-3 flex-wrap">
                {/* Mobile / Tablet Legenda trigger button */}
                <button
                  type="button"
                  onClick={() => setIsLegendModalOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-brand-text border border-brand-border text-[11px] font-bold transition-all active:scale-95 shadow-xs"
                  title="Ver significado das cores e legendas do calendário"
                >
                  <HelpCircle size={13} className="text-brand-primary" />
                  <span>Legenda</span>
                </button>

                {!isAdmin && (
                  <div>
                    {hasDeclaredNoAvail ? (
                      <span className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30 text-[11px] md:text-xs font-black flex items-center gap-1.5">
                        <Ban size={13} /> Indisponível no Mês
                      </span>
                    ) : (
                      !isDeadlinePassed && (
                        <button
                          type="button"
                          onClick={() => setIsNoAvailModalOpen(true)}
                          className="flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 px-2.5 py-1.5 rounded-lg text-[11px] md:text-xs font-bold transition-all active:scale-95 shadow-sm"
                          title="Declara que você não poderá trabalhar em nenhum dia deste mês"
                        >
                          <Ban size={13} />
                          <span className="hidden sm:inline">Sem disponibilidade este mês</span>
                          <span className="sm:hidden">Sem disp.</span>
                        </button>
                      )
                    )}
                  </div>
                )}

                {/* Desktop Full Legend (visible on lg screens and up) */}
                <div className="hidden lg:flex items-center gap-2 text-[10px] font-bold">
                  {/* Escalado CCSP */}
                  <div className="flex items-center gap-1.5 bg-[#f2d861]/15 text-[#f2d861] border border-[#f2d861]/30 px-2 py-0.5 rounded-md">
                    <span className="w-2 h-2 rounded-full bg-[#f2d861]" />
                    <span>Escalado CCSP</span>
                  </div>

                  {/* Escalado Festa */}
                  <div className="flex items-center gap-1 bg-brand-party/15 text-brand-party border border-brand-party/30 px-2 py-0.5 rounded-md">
                    <span className="text-[10px]">🎉</span>
                    <span>Escalado Festa</span>
                  </div>

                  {/* Disp CCSP */}
                  <div className="flex items-center gap-1.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>{isAdmin ? 'Disp. CCSP' : 'Sua Disp. CCSP'}</span>
                  </div>

                  {/* Disp Festa */}
                  <div className="flex items-center gap-1.5 bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-md">
                    <span className="w-2 h-2 rounded-full bg-purple-400" />
                    <span>{isAdmin ? 'Disp. Festa' : 'Sua Disp. Festa'}</span>
                  </div>

                  {/* Abertura Extra */}
                  <div className="flex items-center gap-1 bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md">
                    <Zap size={10} className="fill-amber-400 text-amber-400" />
                    <span>Abertura Extra</span>
                  </div>

                  {/* Colônia CCSP */}
                  {(currentMonth.getMonth() === 0 || eachDayOfInterval({ start: monthStart, end: monthEnd }).some(d => getDayConfig(format(d, 'yyyy-MM-dd')).parties?.some(isColoniaCcspSlot))) && (
                    <div className="flex items-center gap-1 bg-teal-500/15 text-teal-300 border border-teal-400/40 px-2 py-0.5 rounded-md">
                      <Sun size={10} className="text-amber-300" />
                      <span>Colônia</span>
                    </div>
                  )}

                  {/* Desktop icon button to open details */}
                  <button
                    type="button"
                    onClick={() => setIsLegendModalOpen(true)}
                    className="p-1 rounded-md text-brand-muted hover:text-brand-text hover:bg-slate-800 transition-colors ml-0.5"
                    title="Ver detalhes completos da legenda"
                  >
                    <HelpCircle size={14} className="text-brand-primary" />
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-hidden">
              <div className="grid grid-cols-7 border-b border-brand-border bg-brand-bg/50 min-w-[320px] md:min-w-[700px]">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                  <div key={day} className="p-1 md:p-3 text-center text-[8px] md:text-xs font-black text-gray-500 uppercase tracking-tighter md:tracking-widest">
                    {day}
                  </div>
                ))}
              </div>
              
              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={format(currentMonth, 'yyyy-MM')}
                  custom={direction}
                  initial={{ 
                    opacity: 0, 
                    x: direction > 0 ? 50 : -50,
                    scale: 0.98
                  }}
                  animate={{ 
                    opacity: 1, 
                    x: 0,
                    scale: 1
                  }}
                  exit={{ 
                    opacity: 0, 
                    x: direction > 0 ? -50 : 50,
                    scale: 0.98
                  }}
                  transition={{ 
                    duration: 0.22,
                    ease: [0.25, 0.1, 0.25, 1.0]
                  }}
                  className="grid grid-cols-7 auto-rows-fr min-w-[320px] md:min-w-[700px] w-full"
                >
                  {calendarDays.map((day, idx) => {
                  const dayStr = format(day, 'yyyy-MM-dd');
                  const config = getDayConfig(dayStr);
                  const isExtraordinary = isExtraordinaryActive(config);
                  
                  // Counts for admin view
                  const workersCommonCount = employees.filter(emp => 
                    emp.workDays.some(d => d.date === dayStr && d.type === 'common' && !d.isCancelled)
                  ).length;
                  const workersColoniaCount = employees.filter(emp => 
                    emp.workDays.some(d => d.date === dayStr && d.type === 'party' && !d.isCancelled && isColoniaCcspWorkDay(d))
                  ).length;
                  const workersRegularPartyCount = employees.filter(emp => 
                    emp.workDays.some(d => d.date === dayStr && d.type === 'party' && !d.isCancelled && !isColoniaCcspWorkDay(d))
                  ).length;
                  const availablesCommonCount = employees.filter(emp => 
                    emp.availabilities?.includes(dayStr) || emp.availabilities?.includes(`${dayStr}_common`)
                  ).length;
                  const availablesPartyCount = employees.filter(emp => 
                    emp.availabilities?.includes(`${dayStr}_party`) || emp.availabilities?.some(a => a.startsWith(`${dayStr}_party`))
                  ).length;
                  
                  const extraAvailCount = employees.filter(emp => 
                    isExtraordinaryAvailability(emp, dayStr, config)
                  ).length;
                  
                  // Status for employee view
                  const isMyCancelledCommon = myEmployee?.workDays?.some(d => d.date === dayStr && d.type === 'common' && d.isCancelled);
                  const isMyCancelledParty = myEmployee?.workDays?.some(d => d.date === dayStr && d.type === 'party' && d.isCancelled);
                  const isCommonActive = config.isCommon || isExtraordinary;
                  const isMyAvailableCommon = isCommonActive && !isMyCancelledCommon && (myEmployee?.availabilities?.includes(dayStr) || myEmployee?.availabilities?.includes(`${dayStr}_common`));
                  
                  // Split Colônia CCSP slot from regular Parties
                  const dayParties = (config.parties && config.parties.length > 0)
                    ? config.parties
                    : (config.isParty ? [{ id: 'default_party', name: 'Festa', time: config.partyTime }] : []);
                  const coloniaSlot = dayParties.find(p => isColoniaCcspSlot(p));
                  const hasColonia = Boolean(coloniaSlot);
                  const regularParties = dayParties.filter(p => !isColoniaCcspSlot(p));
                  const totalRegularParties = regularParties.length;

                  const isMyAvailableColonia = Boolean(
                    hasColonia &&
                    !isMyCancelledParty &&
                    myEmployee?.availabilities &&
                    (myEmployee.availabilities.includes(`${dayStr}_party`) ||
                      (coloniaSlot && myEmployee.availabilities.includes(`${dayStr}_party_${coloniaSlot.id}`)))
                  );

                  let mySelectedRegularPartiesCount = 0;
                  if (totalRegularParties > 0 && !isMyCancelledParty && myEmployee?.availabilities) {
                    if (myEmployee.availabilities.includes(`${dayStr}_party`)) {
                      mySelectedRegularPartiesCount = totalRegularParties;
                    } else {
                      mySelectedRegularPartiesCount = regularParties.filter(p => 
                        myEmployee.availabilities?.includes(`${dayStr}_party_${p.id}`)
                      ).length;
                      if (!hasColonia && mySelectedRegularPartiesCount === 0 && myEmployee.availabilities.some(a => a.startsWith(`${dayStr}_party`))) {
                        mySelectedRegularPartiesCount = 1;
                      }
                    }
                  }
                  const isMyAvailableRegularParty = mySelectedRegularPartiesCount > 0;
                  const isMyScheduledCommon = myEmployee?.workDays?.some(d => d.date === dayStr && d.type === 'common' && !d.isCancelled);
                  const isMyScheduledColonia = myEmployee?.workDays?.some(d => d.date === dayStr && d.type === 'party' && !d.isCancelled && isColoniaCcspWorkDay(d));
                  const isMyScheduledRegularParty = myEmployee?.workDays?.some(d => d.date === dayStr && d.type === 'party' && !d.isCancelled && !isColoniaCcspWorkDay(d));

                  const isMyAvailable = isMyAvailableCommon || isMyAvailableColonia || isMyAvailableRegularParty;
                  const isMyScheduled = isMyScheduledCommon || isMyScheduledColonia || isMyScheduledRegularParty;

                  const isCurrentMonth = isSameMonth(day, monthStart);
                  const isSelected = selectedDay && isSameDay(day, selectedDay);
                  const isTodayDate = isToday(day);

                  const prevCalDay = idx % 7 !== 0 ? calendarDays[idx - 1] : null;
                  const nextCalDay = idx % 7 !== 6 ? calendarDays[idx + 1] : null;
                  const hasPrevColonia = Boolean(
                    isCurrentMonth &&
                    hasColonia &&
                    prevCalDay &&
                    isSameMonth(prevCalDay, monthStart) &&
                    getDayConfig(format(prevCalDay, 'yyyy-MM-dd')).parties?.some(isColoniaCcspSlot)
                  );
                  const hasNextColonia = Boolean(
                    isCurrentMonth &&
                    hasColonia &&
                    nextCalDay &&
                    isSameMonth(nextCalDay, monthStart) &&
                    getDayConfig(format(nextCalDay, 'yyyy-MM-dd')).parties?.some(isColoniaCcspSlot)
                  );
                  
                  const isPartyDeadlinePassed = config.partyDeadline 
                    ? (new Date() > new Date(config.partyDeadline)) 
                    : (new Date(new Date().setHours(0,0,0,0)) > new Date(new Date(day).setHours(0,0,0,0)));
                  const dayMonthKey = dayStr.slice(0, 7);
                  const hasIndividualOpeningForDay = !isAdmin && dayStr >= todayStrNow && dayMonthKey >= currentMonthKeyNow && !!getActiveIndividualOpening(myEmployee, dayMonthKey, nowDate);
                  const isCcspOpen = config.isCommon && (!isDeadlinePassed || isExtraordinary || hasIndividualOpeningForDay);
                  const isPartyOpen = config.isParty && (!isPartyDeadlinePassed || isExtraordinary || hasIndividualOpeningForDay);
                  
                  const isOpenForAvailability = isCurrentMonth && (isCcspOpen || isPartyOpen || isExtraordinary);
                  const showBeam = isCurrentMonth && !isMyScheduled && (isOpenForAvailability || (!isAdmin && isMyAvailable));
                  const isGreenBeam = !isAdmin && isMyAvailable;
                  const isColoniaOnlyAvailable = isMyAvailableColonia && !isMyAvailableCommon && !isMyAvailableRegularParty;
                  const beamGradient = isGreenBeam
                    ? (isColoniaOnlyAvailable
                        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, #2dd4bf 300deg, #fbbf24 340deg, transparent 360deg)'
                        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, #34d399 300deg, #10b981 340deg, transparent 360deg)')
                    : (hasColonia
                        ? 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, #2dd4bf 300deg, #fbbf24 340deg, transparent 360deg)'
                        : 'conic-gradient(from 0deg, transparent 0deg, transparent 260deg, #61C4F2 300deg, #38bdf8 340deg, transparent 360deg)');

                  return (
                    <motion.div
                      key={day.toString()}
                      whileHover={isCurrentMonth ? { scale: 1.018, zIndex: 10, transition: { duration: 0.15 } } : undefined}
                      whileTap={isCurrentMonth ? { scale: 0.98 } : undefined}
                      draggable={isAdmin && !isReadOnly && isCurrentMonth}
                      onDragStart={(e) => handleDragStart(e, day)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, day)}
                      onClick={() => handleDayClick(day)}
                      className={cn(
                        "min-h-[60px] md:min-h-[110px] p-1 md:p-3 border-b border-r border-brand-border transition-colors relative group overflow-visible",
                        !isCurrentMonth && "bg-brand-bg/20 opacity-30 pointer-events-none",
                        isCurrentMonth && (
                          isAdmin 
                            ? "hover:bg-brand-primary/5 cursor-pointer" 
                            : isOpenForAvailability
                              ? "hover:opacity-90 cursor-pointer"
                              : (config.isCommon || config.isParty || isExtraordinary)
                                ? "cursor-not-allowed opacity-80" 
                                : "cursor-not-allowed opacity-30"
                        ),
                        // Turquesa + Sol surface for Colônia CCSP days
                        isCurrentMonth && hasColonia && !isSelected && "bg-gradient-to-br from-teal-500/[0.11] via-cyan-500/[0.06] to-amber-400/[0.09] border-teal-400/45",
                        // Status styling for admin
                        isAdmin && isSelected && !isReadOnly && "bg-brand-primary/10 ring-2 ring-brand-primary border-brand-primary z-10",
                        isAdmin && !isSelected && !hasColonia && config.isCommon && "bg-emerald-500/[0.03] border-emerald-500/20",
                        isAdmin && !isSelected && !hasColonia && config.isParty && "bg-brand-party/[0.03] border-brand-party/20",
                        isAdmin && isExtraordinary && "border-amber-500/40 bg-amber-500/[0.04]",
                        // Status styling for recreador when scheduled
                        !isAdmin && isMyScheduled && (
                          isMyScheduledColonia && !isMyScheduledCommon && !isMyScheduledRegularParty
                            ? "bg-gradient-to-br from-teal-500/20 via-cyan-500/10 to-amber-400/20 border-2 border-teal-400 shadow-sm z-10"
                            : "bg-amber-100 dark:bg-[#f2d861]/25 border-2 border-amber-400 dark:border-[#f2d861] shadow-sm z-10"
                        ),
                        !isAdmin && !isMyScheduled && isMyAvailable && (
                          isColoniaOnlyAvailable
                            ? "border-2 border-teal-400/75 z-10"
                            : "border-2 border-emerald-500/60 dark:border-emerald-400/60 z-10"
                        ),
                        idx % 7 === 6 && "border-r-0"
                      )}
                    >
                      {/* Connected Summer Top Ribbon across consecutive Colônia CCSP days */}
                      {isCurrentMonth && hasColonia && (
                        <div
                          className={cn(
                            "absolute top-0 h-[3px] bg-gradient-to-r from-teal-400 via-cyan-300 to-amber-300 pointer-events-none z-20",
                            hasPrevColonia ? "left-0" : "left-1 rounded-l-full",
                            hasNextColonia ? "right-0" : "right-1 rounded-r-full"
                          )}
                        />
                      )}

                      {/* Edge Particle Burst on Availability Click */}
                      {activeParticleDays[dayStr] && (Date.now() - activeParticleDays[dayStr] < 900) && (
                        <EdgeParticleBurst key={activeParticleDays[dayStr]} isParty={config.isParty} isColonia={hasColonia} />
                      )}

                      {/* Animated Moving Border with Solid Opaque Inner Mask */}
                      {showBeam && (
                        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                          {/* Rotating Conic Gradient Beam behind the mask */}
                          <div 
                            className="absolute -top-[100%] -left-[100%] w-[300%] h-[300%] animate-card-beam opacity-90 pointer-events-none z-0"
                            style={{
                              background: beamGradient,
                            }}
                          />
                          {/* Solid Opaque Inner Mask covering cell interior, leaving 1.5px border */}
                          <div 
                            className={cn(
                              "absolute inset-[1.5px] pointer-events-none z-0 transition-colors",
                              !isAdmin && isMyScheduled
                                ? "bg-amber-100 dark:bg-[#2b2716]"
                                : !isAdmin && isMyAvailable 
                                  ? (isColoniaOnlyAvailable ? "bg-teal-50 dark:bg-[#0d272b]" : "bg-emerald-100 dark:bg-[#0f2d22]")
                                  : hasColonia
                                    ? "bg-teal-50/90 dark:bg-[#0d2428]"
                                    : "bg-brand-card"
                            )} 
                          />
                        </div>
                      )}

                      {/* Cell Content Wrapper */}
                      <div className="relative z-10 flex flex-col justify-between h-full w-full gap-1">
                        {/* Cell Header Row: Day Number on left, Badges stacked on right */}
                        <div className="flex items-start justify-between gap-1 w-full shrink-0">
                          {/* Day Number */}
                          <span className={cn(
                            "text-xs md:text-sm font-black w-5 h-5 md:w-7 md:h-7 flex items-center justify-center rounded-full shrink-0 transition-colors shadow-2xs",
                            isTodayDate 
                              ? "bg-brand-primary text-slate-900 font-extrabold shadow-sm" 
                              : !isAdmin && isMyScheduled 
                                ? (isMyScheduledColonia && !isMyScheduledCommon && !isMyScheduledRegularParty
                                    ? "bg-gradient-to-br from-teal-400 to-amber-300 text-slate-950 font-extrabold shadow-sm"
                                    : "bg-brand-primary text-slate-900 font-extrabold shadow-sm")
                                : !isAdmin && isMyAvailable 
                                  ? (isColoniaOnlyAvailable
                                      ? "text-teal-950 dark:text-teal-200 font-black bg-teal-500/25"
                                      : "text-emerald-950 dark:text-emerald-200 font-black bg-emerald-500/20")
                                  : hasColonia && isCurrentMonth
                                    ? "text-teal-900 dark:text-teal-200 bg-teal-500/15"
                                    : "text-brand-muted group-hover:text-brand-text",
                            isAdmin && isSelected && !isTodayDate && !isReadOnly && "text-brand-primary bg-brand-primary/20",
                            !isAdmin && !isMyScheduled && !config.isCommon && !config.isParty && "text-brand-muted/50"
                          )}>
                            {format(day, 'd')}
                          </span>

                          {/* Stacked Badges Container (Top Right) */}
                          <div className="flex flex-col items-end gap-0.5 min-w-0 max-w-[calc(100%-1.6rem)] pointer-events-none">
                            {/* Extraordinary Open Badge */}
                            {(isExtraordinary || extraAvailCount > 0) && (
                              <div 
                                className="inline-flex items-center gap-0.5 bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/50 px-1 py-0.2 rounded text-[7px] md:text-[8px] font-black uppercase tracking-wider shadow-2xs animate-pulse truncate max-w-full"
                                title={extraAvailCount > 0 ? `${extraAvailCount} pessoa(s) enviaram disponibilidade nesta Abertura Extra` : "Dia com Abertura Extra"}
                              >
                                <Zap size={8} className="fill-amber-400 text-amber-400 shrink-0" />
                                <span className="truncate">{extraAvailCount > 0 ? `+${extraAvailCount} Extra` : 'Extra'}</span>
                              </div>
                            )}

                            {/* Colônia CCSP Badge */}
                            {coloniaSlot && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[7px] md:text-[8px] bg-gradient-to-r from-teal-500/25 to-amber-500/20 text-teal-800 dark:text-teal-200 border border-teal-400/50 px-1 py-0.2 rounded font-black uppercase tracking-wider truncate max-w-full shadow-2xs"
                                title={`${coloniaSlot.name}${coloniaSlot.time ? ` (${coloniaSlot.time})` : ''}`}
                              >
                                <Sun size={9} className="text-amber-500 dark:text-amber-300 shrink-0" />
                                <span className="truncate">Colônia</span>
                              </span>
                            )}

                            {/* Regular Party indicator badge */}
                            {regularParties.length > 0 && (() => {
                              const isMultiple = regularParties.length > 1;
                              const tooltipTitle = regularParties.map(p => p.time ? `${p.name} (${p.time})` : p.name).join(', ');
                              
                              return (
                                <span 
                                  className="inline-flex items-center gap-0.5 text-[7px] md:text-[8px] bg-brand-party/15 dark:bg-brand-party/25 text-brand-party dark:text-brand-party border border-brand-party/30 px-1 py-0.2 rounded font-black uppercase tracking-wider truncate max-w-full"
                                  title={tooltipTitle}
                                >
                                  <span className="shrink-0">🎉</span>
                                  <span className="truncate">
                                    {isMultiple 
                                      ? `${regularParties.length} Festas` 
                                      : (regularParties[0].name && regularParties[0].name !== 'Festa' ? regularParties[0].name : (regularParties[0].time || config.partyTime || 'Festa'))
                                    }
                                  </span>
                                </span>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Status indicators (Bottom Row) */}
                        {isAdmin ? (
                          <div className="flex flex-wrap gap-1 justify-center items-center mt-auto w-full">
                            {/* Common scheduled count */}
                            {config.isCommon && workersCommonCount > 0 && (
                              <div 
                                title={`${workersCommonCount} escalados (CCSP)`}
                                className="bg-brand-primary/20 text-brand-primary px-1.5 py-0.5 rounded-full text-[8px] md:text-[10px] font-black shrink-0 tabular-nums"
                              >
                                {workersCommonCount} C
                              </div>
                            )}

                            {/* Colônia scheduled count */}
                            {hasColonia && workersColoniaCount > 0 && (
                              <div 
                                title={`${workersColoniaCount} escalados (Colônia CCSP)`}
                                className="bg-teal-500/20 text-teal-700 dark:text-teal-200 border border-teal-400/40 px-1.5 py-0.5 rounded-full text-[8px] md:text-[10px] font-black shrink-0 tabular-nums flex items-center gap-0.5"
                              >
                                <span>{workersColoniaCount} Col</span>
                                <Sun size={9} className="text-amber-400 shrink-0" />
                              </div>
                            )}
                            
                            {/* Regular Party scheduled count */}
                            {regularParties.length > 0 && workersRegularPartyCount > 0 && (
                              <div 
                                title={`${workersRegularPartyCount} escalados (Festa)`}
                                className="bg-brand-party/10 dark:bg-brand-party/20 text-brand-party dark:text-brand-party px-1.5 py-0.5 rounded-full text-[8px] md:text-[10px] font-black shrink-0 tabular-nums"
                              >
                                {workersRegularPartyCount} F 🥳
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-0.5 md:gap-1 items-center justify-center w-full mt-auto">
                            {/* Common scheduling */}
                            {config.isCommon && isMyScheduledCommon && (
                              <div 
                                title="Você está escalado para CCSP neste dia"
                                className="bg-[#f2d861] text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black uppercase tracking-wider text-center shrink-0 shadow-xs whitespace-nowrap"
                              >
                                <span className="hidden lg:inline">Escalado</span>
                                <span className="lg:hidden">Esc.</span>
                              </div>
                            )}
                            {config.isCommon && isMyAvailableCommon && !isMyScheduledCommon && (
                              <div 
                                title="Disponibilidade confirmada para CCSP (1/1)"
                                className="bg-emerald-600/95 text-white dark:bg-emerald-500 dark:text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black tracking-tight uppercase text-center shrink-0 flex items-center justify-center gap-0.5 shadow-xs whitespace-nowrap"
                              >
                                <span>CCSP</span>
                                <span className="font-mono">1/1</span>
                              </div>
                            )}

                            {/* Colônia scheduling */}
                            {hasColonia && isMyScheduledColonia && (
                              <div 
                                title="Você está escalado para Colônia CCSP neste dia"
                                className="bg-gradient-to-r from-teal-400 to-amber-300 text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black uppercase tracking-wider text-center shrink-0 shadow-xs whitespace-nowrap flex items-center gap-0.5"
                              >
                                <Sun size={9} className="shrink-0" />
                                <span className="hidden lg:inline">Colônia</span>
                                <span className="lg:hidden">Esc.</span>
                              </div>
                            )}
                            {hasColonia && isMyAvailableColonia && !isMyScheduledColonia && (
                              <div 
                                title="Disponibilidade confirmada para Colônia CCSP (1/1)"
                                className="bg-teal-500 text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black tracking-tight uppercase text-center shrink-0 flex items-center justify-center gap-0.5 shadow-xs whitespace-nowrap"
                              >
                                <Sun size={9} className="shrink-0" />
                                <span className="font-mono">1/1</span>
                              </div>
                            )}
                            
                            {/* Regular Party scheduling */}
                            {regularParties.length > 0 && isMyScheduledRegularParty && (
                              <div 
                                title="Você está escalado para Festa neste dia"
                                className="bg-brand-party text-white dark:bg-brand-party dark:text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black uppercase tracking-wider text-center shrink-0 shadow-xs whitespace-nowrap flex items-center gap-0.5"
                              >
                                <span>🎉</span>
                                <span className="hidden lg:inline">Escalado</span>
                                <span className="lg:hidden">Esc.</span>
                              </div>
                            )}
                            {regularParties.length > 0 && isMyAvailableRegularParty && !isMyScheduledRegularParty && (
                              <div 
                                title={`Disponibilidade confirmada para ${mySelectedRegularPartiesCount} de ${totalRegularParties} festa(s)`}
                                className="bg-brand-party/95 text-white dark:bg-brand-party dark:text-slate-950 px-1 md:px-1.5 py-0.5 rounded text-[7px] md:text-[8.5px] font-black tracking-tight uppercase text-center shrink-0 flex items-center justify-center gap-0.5 shadow-xs whitespace-nowrap"
                              >
                                <span className="text-[8px] md:text-[9px] leading-none">🎉</span>
                                <span className="font-mono">{mySelectedRegularPartiesCount}/{totalRegularParties}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Employee Schedule & Availabilities Overview (Below Calendar) */}
          {!isAdmin && myEmployee && (
            <EmployeeMonthOverview
              myEmployee={myEmployee}
              currentMonth={currentMonth}
              currentMonthKey={currentMonthKey}
              employees={employees}
              dayConfigs={dayConfigs}
              getDayConfig={getDayConfig}
              scheduledDaysThisMonth={scheduledDaysThisMonth}
              totalEarningsThisMonth={totalEarningsThisMonth}
              onCancelDate={(date) => {
                setCancelTargetDate(date);
                setIsCancelModalOpen(true);
              }}
            />
          )}

          {/* Management Panel (Below Calendar) */}
          {isAdmin && !isReadOnly && selectedDay && (
            <div className="bg-brand-card border border-brand-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4">
              <div className="p-4 md:p-6 border-b border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-bg/30">
                <div>
                  <h3 className="text-base md:text-xl font-bold text-brand-text capitalize">
                    {format(selectedDay, "EEEE, dd 'de' MMMM", { locale: ptBR })}
                  </h3>
                  <p className="text-xs md:text-sm text-brand-muted">Gerenciar equipe para este dia</p>
                </div>
                <div className="flex gap-1.5 md:gap-2">
                  <button 
                    onClick={() => setIsDayModalOpen(true)}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-brand-primary/20 hover:bg-brand-primary/30 text-brand-primary text-[10px] md:text-xs font-bold py-2 px-2 md:px-3 rounded-lg transition-colors"
                    title="Visualizar dia em foco"
                  >
                    <Maximize2 size={14} />
                    <span className="inline">Focar Dia</span>
                  </button>
                  <button 
                    onClick={handleCopyTeam}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-[10px] md:text-xs font-bold py-2 px-2 md:px-3 rounded-lg transition-colors"
                    title="Copiar time deste dia"
                  >
                    <Copy size={14} />
                    <span className="inline">Copiar</span>
                  </button>
                  <button 
                    onClick={handlePasteTeam}
                    disabled={!copiedTeam}
                    className={cn(
                      "flex-1 sm:flex-none flex items-center justify-center gap-2 text-[10px] md:text-xs font-bold py-2 px-2 md:px-3 rounded-lg transition-colors",
                      copiedTeam 
                        ? "bg-brand-primary/20 text-brand-primary hover:bg-brand-primary/30" 
                        : "bg-slate-800 text-brand-muted/40 cursor-not-allowed"
                    )}
                    title="Colar time copiado"
                  >
                    <ClipboardPaste size={14} />
                    <span className="inline">Colar</span>
                  </button>
                </div>
              </div>

              <div className="p-4 border-b border-brand-border bg-brand-bg/10">
                <div className="relative max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={16} />
                  <input 
                    type="text"
                    placeholder="Buscar recreador para adicionar..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-border rounded-lg py-2 pl-9 pr-9 text-sm focus:outline-none focus:border-brand-primary text-brand-text transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text text-xs font-bold p-1"
                      title="Limpar busca"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Working List */}
                <div>
                  <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-brand-primary rounded-full"></span>
                    Escalados ({employeesWorking.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {employeesWorking.map(emp => {
                      const dayWorkDays = emp.workDays.filter(d => d.date === selectedDayStr && !d.isCancelled);
                      const dayData = dayWorkDays[0];
                      const hasCommon = dayWorkDays.some(d => d.type === 'common');
                      const hasParty = dayWorkDays.some(d => d.type === 'party');
                      const isExpanded = expandedEmployeeId === emp.id;
                      const config = getDayConfig(selectedDayStr);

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
                      
                      return (
                        <motion.div 
                          key={emp.id} 
                          layout
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          transition={{ duration: 0.18, ease: "easeInOut" }}
                          className="bg-brand-primary/5 border border-brand-primary/20 px-3 py-2.5 rounded-xl transition-colors hover:border-brand-primary/40 group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="cursor-pointer min-w-0 flex-1 flex items-center gap-2.5" onClick={() => setExpandedEmployeeId(isExpanded ? null : emp.id)}>
                              <div className="w-8 h-8 rounded-full bg-brand-primary/20 shrink-0 overflow-hidden flex items-center justify-center text-xs font-bold text-brand-primary border border-brand-primary/30 shadow-sm">
                                {emp.photoUrl ? (
                                  <img src={emp.photoUrl} alt={emp.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span>{(emp.artisticName || emp.name).substring(0, 2).toUpperCase()}</span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-xs font-bold text-brand-text truncate group-hover:text-brand-primary transition-colors">{emp.artisticName || emp.name}</p>
                                  <span className="text-[10px] text-brand-primary font-black uppercase shrink-0">{emp.level}</span>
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
                                
                                <div className="flex flex-wrap items-center gap-1 mt-1">
                                  {config.isCommon !== false && (
                                    <motion.button
                                      whileHover={{ scale: 1.05 }}
                                      whileTap={{ scale: 0.95 }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleWorkDayClick(emp, selectedDay!, 'common');
                                      }}
                                      className={cn(
                                        "text-[9px] font-black px-2 py-0.5 rounded transition-all uppercase flex items-center gap-1",
                                        hasCommon 
                                          ? "bg-brand-primary text-brand-bg shadow-sm" 
                                          : "bg-brand-bg text-gray-400 border border-brand-border hover:border-brand-primary/40"
                                      )}
                                    >
                                      CCSP
                                    </motion.button>
                                  )}
                                  {(() => {
                                    const dayParties: PartyConfig[] = (config?.parties && config.parties.length > 0)
                                      ? config.parties
                                      : config?.isParty
                                        ? [{ id: 'default_party', name: 'Festa', time: config.partyTime || '' }]
                                        : [];

                                    return dayParties.map((party, pIdx) => {
                                      const isAssignedToThisParty = dayWorkDays.some(d => 
                                        d.type === 'party' && (
                                          d.partyId === party.id || (!d.partyId && party.id === 'default_party') || d.partyName === party.name
                                        )
                                      );
                                      const isCoord = (party.name || '').toLowerCase().includes('coordena');
                                      const isSpecial = Boolean(party.isSpecialShift) || ['virada', 'réveillon', 'reveillon', 'ano novo', 'turno'].some(kw => (party.name || '').toLowerCase().includes(kw));

                                      return (
                                        <motion.button
                                          key={`${party.id || 'party'}_${pIdx}`}
                                          whileHover={{ scale: 1.05 }}
                                          whileTap={{ scale: 0.95 }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleWorkDayClick(emp, selectedDay!, 'party', party);
                                          }}
                                          className={cn(
                                            "text-[9px] font-black px-2 py-0.5 rounded transition-all uppercase flex items-center gap-1 max-w-[140px] truncate border",
                                            isAssignedToThisParty 
                                              ? isCoord
                                                ? "bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-sm ring-1 ring-cyan-300"
                                                : isSpecial
                                                  ? "bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-sm ring-1 ring-amber-300"
                                                  : "bg-brand-party text-white border-brand-party shadow-sm ring-1 ring-brand-party" 
                                              : isCoord
                                                ? "bg-brand-bg text-cyan-300 border border-cyan-500/40 hover:border-cyan-400"
                                                : isSpecial
                                                  ? "bg-brand-bg text-amber-300 border border-amber-500/40 hover:border-amber-400"
                                                  : "bg-brand-bg text-gray-400 border border-brand-border hover:border-brand-party/40"
                                          )}
                                          title={`Escalar para ${party.name}${party.time ? ` (${party.time})` : ''}`}
                                        >
                                          {isCoord ? <ShieldCheck size={10} className="shrink-0 text-cyan-300" /> : isSpecial ? <Sparkles size={10} className={cn("shrink-0", isAssignedToThisParty ? "text-slate-950" : "text-amber-300")} /> : <span className="text-[10px]">🎉</span>}
                                          <span className="truncate">{party.name}</span>
                                        </motion.button>
                                      );
                                    });
                                  })()}
                                  {dayData?.isCustomShift && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-fuchsia-500/20 text-fuchsia-300 px-2 py-0.5 rounded border border-fuchsia-500/40 shadow-sm">
                                      <Wrench size={10} className="text-fuchsia-300" /> Turno Personalizado
                                    </span>
                                  )}
                                  {dayData?.isOvernight ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/40 shadow-sm">
                                        <Moon size={10} className="text-indigo-300" /> Pernoite ({dayData.overnightHoursText || '22h às 08h'}) +{formatCurrency(dayData.overnightPay || 0)}
                                      </span>
                                      {!!dayData.extraHours && (
                                        <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                          +{dayData.extraHours}h extra
                                        </span>
                                      )}
                                    </div>
                                  ) : dayData?.isReducedHours ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/40 shadow-sm">
                                        <Clock size={10} className="text-amber-300" /> Horário Reduzido ({dayData.customHoursText || 'Acordo'}): {formatCurrency(dayData.customTotalPay || 0)}
                                      </span>
                                      {!!dayData.extraHours && (
                                        <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                          +{dayData.extraHours}h extra
                                        </span>
                                      )}
                                    </div>
                                  ) : dayData?.isCustomPay ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/40 shadow-sm">
                                        <DollarSign size={10} className="text-emerald-300" /> Valor Combinado: {formatCurrency(dayData.customTotalPay || 0)}
                                      </span>
                                      {!!dayData.extraHours && (
                                        <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                          +{dayData.extraHours}h extra
                                        </span>
                                      )}
                                    </div>
                                  ) : !!dayData?.extraHours ? (
                                    <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                      +{dayData.extraHours}h extra ({formatCurrency(dayData.extraHours * ((dayData.extraHourRateAtTime && dayData.extraHourRateAtTime > 0) ? dayData.extraHourRateAtTime : (emp.extraHourRate || 0)))})
                                    </span>
                                  ) : null}
                                  {dayData?.customPaymentDueDate && /^\d{4}-\d{2}-\d{2}$/.test(dayData.customPaymentDueDate) && (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-cyan-500/15 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/35 shadow-sm">
                                      <Calendar size={10} className="text-cyan-300" /> Venc. {format(parseISO(dayData.customPaymentDueDate), 'dd/MM')}
                                    </span>
                                  )}
                                </div>

                                {hasCommon && (
                                  <div className="mt-1.5 pt-1.5 border-t border-brand-primary/10" onClick={(e) => e.stopPropagation()}>
                                    <ShiftSelector
                                      currentShift={dayData?.shift || (selectedDayStr.endsWith('-12-31') ? 'Réveillon Dia (9h - 18h)' : selectedDayStr.endsWith('-01-01') ? 'Ano Novo (10h - 18h)' : (selectedDay && isSunday(selectedDay) ? 'Brinquedoteca (9h - 18h)' : 'Brinquedoteca 1 (9h - 18h)'))}
                                      dateStr={selectedDayStr}
                                      isCustomShift={Boolean(dayData?.isCustomShift)}
                                      customShiftName={dayData?.customShiftName || ''}
                                      customShiftTime={dayData?.customShiftTime || ''}
                                      customShiftPay={
                                        dayData?.isCustomShift && dayData?.isCustomPay && !dayData?.isReducedHours
                                          ? dayData.customTotalPay
                                          : undefined
                                      }
                                      standardDailyRate={
                                        dayData?.dailyRateAtTime !== undefined
                                          ? dayData.dailyRateAtTime
                                          : emp.dailyRate
                                      }
                                      onChange={(newShift, customDetails) => updateShift(emp, selectedDay!, newShift, customDetails)}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {(hasCommon || hasParty) && (
                                <motion.button 
                                   whileHover={{ scale: 1.1 }}
                                   whileTap={{ scale: 0.9 }}
                                   onClick={() => setExpandedEmployeeId(isExpanded ? null : emp.id)}
                                   className={cn(
                                     "p-1.5 rounded-lg transition-colors",
                                     isExpanded 
                                       ? "text-brand-primary bg-brand-primary/20" 
                                       : dayData?.isOvernight
                                         ? "text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20"
                                         : dayData?.isReducedHours
                                           ? "text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                                           : (dayData?.isCustomPay || dayData?.customPaymentDueDate)
                                             ? "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
                                             : "text-brand-muted hover:text-brand-primary hover:bg-brand-primary/10"
                                   )}
                                   title={dayData?.isOvernight ? "Configurar Pernoite" : dayData?.isReducedHours ? "Configurar Horário Reduzido" : "Horas Extras, Valor e Vencimento"}
                                 >
                                   {dayData?.isOvernight ? <Moon size={16} /> : dayData?.isCustomPay ? <DollarSign size={16} /> : <Clock size={16} />}
                                </motion.button>
                              )}
                              {isAdmin && !isReadOnly && (
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setForceCancelEmployee(emp);
                                  }}
                                  className="p-1.5 text-amber-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-lg transition-colors"
                                  title="Registrar falta / cancelamento (entra no ranking de desistências)"
                                >
                                  <Ban size={16} />
                                </motion.button>
                              )}
                              <motion.button 
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => toggleWorkDay(emp, selectedDay!)}
                                className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                title="Remover escala completa"
                              >
                                <UserMinus size={18} />
                              </motion.button>
                            </div>
                          </div>
                          
                          {isExpanded && (hasCommon || hasParty) && (
                            <DayWorkModeEditor
                              employee={emp}
                              selectedDayStr={selectedDayStr}
                              onUpdateDays={onUpdateDays}
                              onClose={() => setExpandedEmployeeId(null)}
                              isAdmin={isAdmin}
                              isReadOnly={isReadOnly}
                            />
                          )}
                        </motion.div>
                      );
                    })}
                    {employeesWorking.length === 0 && (
                      <div className="col-span-full text-center py-6 border-2 border-dashed border-brand-border rounded-xl">
                        <p className="text-sm text-brand-muted italic">Ninguém escalado para este dia.</p>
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

                {/* Available List */}
                <div className="space-y-6">
                  {/* Recreadores Disponíveis Sinalizados */}
                  <div>
                    <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mb-3 flex items-center gap-1.5">
                      Disponibilidades Sinalizadas ({availablesMarked.length})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {availablesMarked.map(emp => {
                        const config = getDayConfig(selectedDayStr);
                        const isDispCommon = config.isCommon !== false && 
                          (emp.availabilities?.includes(selectedDayStr) || emp.availabilities?.includes(`${selectedDayStr}_common`));
                        const isDispPartyGeneral = !!emp.availabilities?.includes(`${selectedDayStr}_party`);
                        const hasSpecificPartyAvail = (partyId: string) => {
                          return isDispPartyGeneral || !!emp.availabilities?.includes(`${selectedDayStr}_party_${partyId}`);
                        };
                        const hasAnyPartyAvail = isDispPartyGeneral || !!emp.availabilities?.some(a => a.startsWith(`${selectedDayStr}_party`));
                        const isExtraAvail = isExtraordinaryAvailability(emp, selectedDayStr, config);

                        return (
                          <motion.div 
                            key={emp.id} 
                            layout
                            initial={{ opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.92 }}
                            transition={{ duration: 0.18, ease: "easeInOut" }}
                            className={cn(
                              "flex flex-col justify-between px-3 py-2.5 rounded-xl transition-colors gap-2.5 overflow-hidden",
                              isExtraAvail 
                                ? "bg-amber-500/[0.08] border-2 border-amber-500/50 shadow-sm" 
                                : "bg-emerald-500/[0.02] border border-emerald-500/20 hover:border-emerald-500/40 hover:bg-emerald-500/[0.05]"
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
                                <p className="text-xs font-bold text-brand-text truncate">{emp.artisticName || emp.name}</p>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase truncate">{emp.level}</span>
                                  {isExtraAvail && (
                                    <span className="text-[9px] font-black bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded-md flex items-center gap-1 shrink-0 whitespace-nowrap shadow-xs" title="Disponibilidade enviada após Abertura Extra">
                                      <Zap size={10} className="fill-amber-400 text-amber-400 shrink-0" />
                                      Extra
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
                              {/* CCSP Button */}
                              {config.isCommon !== false && (
                                isDispCommon ? (
                                  <motion.button 
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'common')}
                                    className="text-[10px] font-black bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-brand-bg px-2.5 py-1 rounded-lg border border-brand-primary/30 hover:border-transparent transition-colors flex items-center gap-1 uppercase shadow-xs active:scale-95 shrink-0"
                                    title="Escalar para CCSP (Optado pelo recreador)"
                                  >
                                    <UserPlus size={12} />
                                    CCSP
                                  </motion.button>
                                ) : (
                                  <motion.button 
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'common')}
                                    className="text-[10px] font-bold bg-slate-800/60 hover:bg-brand-primary/15 text-slate-400 hover:text-brand-primary px-2.5 py-1 rounded-lg border border-dashed border-slate-600 hover:border-brand-primary/40 transition-colors flex items-center gap-1 uppercase active:scale-95 shrink-0"
                                    title="Escalar para CCSP (Escala manual pela gestão - não optado originalmente)"
                                  >
                                    <UserPlus size={12} className="opacity-70" />
                                    + CCSP
                                  </motion.button>
                                )
                              )}

                              {/* Party Buttons */}
                              {(() => {
                                const dayParties: PartyConfig[] = (config?.parties && config.parties.length > 0)
                                  ? config.parties
                                  : config?.isParty
                                    ? [{ id: 'default_party', name: 'Festa', time: config.partyTime || '' }]
                                    : [];

                                return dayParties.length > 0 ? (
                                  dayParties.map((party, pIdx) => {
                                    const isChosen = hasSpecificPartyAvail(party.id);
                                    const isColonia = isColoniaCcspSlot(party);
                                    const isCoord = !isColonia && (party.name || '').toLowerCase().includes('coordena');
                                    const isOffice = !isColonia && ((party.name || '').toLowerCase().includes('escritório') || (party.name || '').toLowerCase().includes('escritorio'));
                                    const isJanitor = !isColonia && (party.name || '').toLowerCase().includes('zelador');

                                    if (isChosen) {
                                      return (
                                        <motion.button 
                                          key={`${party.id || 'party'}_${pIdx}`}
                                          whileHover={{ scale: 1.03 }}
                                          whileTap={{ scale: 0.96 }}
                                          onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party', party)}
                                          className={cn(
                                            "text-[10px] font-black px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 uppercase max-w-full truncate border shadow-xs active:scale-95",
                                            isColonia
                                              ? "bg-teal-500/15 hover:bg-teal-400 text-teal-200 hover:text-slate-950 border-teal-400/45 hover:border-teal-300"
                                              : isOffice
                                                ? "bg-blue-500/10 hover:bg-blue-500 text-blue-300 hover:text-white border-blue-500/30 hover:border-blue-400"
                                                : isJanitor
                                                  ? "bg-zinc-500/10 hover:bg-zinc-500 text-zinc-300 hover:text-white border-zinc-500/30 hover:border-zinc-400"
                                                  : isCoord
                                                    ? "bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border-cyan-500/30 hover:border-cyan-400"
                                                    : "bg-brand-party/10 hover:bg-brand-party text-brand-party dark:text-brand-party hover:text-white border-brand-party/30 hover:border-brand-party"
                                          )}
                                          title={`Escalar para ${party.name}${party.time ? ` (${party.time})` : ''} (Optado pelo recreador)`}
                                        >
                                          {isColonia ? <Sun size={12} className="shrink-0 text-amber-300" /> : isOffice ? <Briefcase size={12} className="shrink-0" /> : isJanitor ? <Wrench size={12} className="shrink-0" /> : isCoord ? <ShieldCheck size={12} className="shrink-0 text-cyan-300" /> : <UserPlus size={12} className="shrink-0" />}
                                          <span className="truncate">{party.name}</span>
                                        </motion.button>
                                      );
                                    }

                                    return (
                                      <motion.button 
                                        key={`${party.id || 'party'}_${pIdx}`}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.96 }}
                                        onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party', party)}
                                        className={cn(
                                          "text-[10px] font-bold bg-slate-800/60 px-2.5 py-1 rounded-lg border border-dashed border-slate-600 transition-colors flex items-center gap-1 uppercase max-w-full truncate active:scale-95",
                                          isColonia
                                            ? "hover:bg-teal-500/15 text-slate-400 hover:text-teal-200 hover:border-teal-400/50"
                                            : isOffice
                                              ? "hover:bg-blue-500/15 text-slate-400 hover:text-blue-300 hover:border-blue-400/50"
                                              : isJanitor
                                                ? "hover:bg-zinc-500/15 text-slate-400 hover:text-zinc-300 hover:border-zinc-400/50"
                                                : isCoord
                                                  ? "hover:bg-cyan-500/15 text-slate-400 hover:text-cyan-300 hover:border-cyan-400/50"
                                                  : "hover:bg-brand-party/15 text-slate-400 hover:text-brand-party hover:border-brand-party/40"
                                        )}
                                        title={`Escalar para ${party.name}${party.time ? ` (${party.time})` : ''} (Escala manual pela gestão - não optado originalmente)`}
                                      >
                                        {isColonia ? <Sun size={12} className="shrink-0 opacity-75 text-amber-300" /> : isOffice ? <Briefcase size={12} className="shrink-0 opacity-70" /> : isJanitor ? <Wrench size={12} className="shrink-0 opacity-70" /> : isCoord ? <ShieldCheck size={12} className="shrink-0 opacity-70" /> : <UserPlus size={12} className="shrink-0 opacity-70" />}
                                        <span className="truncate">+ {party.name}</span>
                                      </motion.button>
                                    );
                                  })
                                ) : (
                                  config.isParty && (
                                    hasAnyPartyAvail ? (
                                      <motion.button 
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.96 }}
                                        onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party')}
                                        className="text-[10px] font-black bg-brand-party/10 hover:bg-brand-party text-brand-party dark:text-brand-party hover:text-white px-2.5 py-1 rounded-lg border border-brand-party/30 hover:border-transparent transition-colors flex items-center gap-1 uppercase active:scale-95 shadow-xs shrink-0"
                                        title="Escalar para Festa (Optado pelo recreador)"
                                      >
                                        <UserPlus size={12} />
                                        Festa
                                      </motion.button>
                                    ) : (
                                      <motion.button 
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.96 }}
                                        onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party')}
                                        className="text-[10px] font-bold bg-slate-800/60 hover:bg-brand-party/15 text-slate-400 hover:text-brand-party px-2.5 py-1 rounded-lg border border-dashed border-slate-600 hover:border-brand-party/40 transition-colors flex items-center gap-1 uppercase active:scale-95 shrink-0"
                                        title="Escalar para Festa (Escala manual pela gestão - não optado originalmente)"
                                      >
                                        <UserPlus size={12} className="opacity-70" />
                                        + Festa
                                      </motion.button>
                                    )
                                  )
                                );
                              })()}
                            </div>
                          </motion.div>
                        );
                      })}
                      {availablesMarked.length === 0 && (
                        <p className="text-xs text-gray-500 italic py-2 col-span-full">
                          {normalizedQuery
                            ? 'Nenhum disponível sinalizado encontrado para essa busca.'
                            : 'Nenhuma sinalização de disponibilidade para este dia.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Outros Recreadores (Always accessible for manual/forced scheduling) */}
                  <div className="pt-2 border-t border-brand-border/50">
                    <button
                      type="button"
                      onClick={() => setIsOthersExpanded(prev => !prev)}
                      className="w-full flex items-center justify-between gap-2 mb-3 text-left group"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-widest group-hover:text-brand-text transition-colors">
                          Outros Recreadores ({availablesOthers.length})
                        </h4>
                        <span className="text-[10px] text-brand-muted/70 font-medium">
                          · Escala manual / forçada
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-brand-muted group-hover:text-brand-primary flex items-center gap-1 shrink-0">
                        {isOthersExpanded || normalizedQuery ? (
                          <>Ocultar <ChevronUp size={13} /></>
                        ) : (
                          <>Mostrar <ChevronDown size={13} /></>
                        )}
                      </span>
                    </button>

                    {(isOthersExpanded || normalizedQuery.length > 0) && (
                      <div className={cn(
                        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5",
                        !normalizedQuery && availablesOthers.length > 9 && "max-h-[380px] overflow-y-auto pr-1"
                      )}>
                        {availablesOthers.map(emp => {
                          const config = getDayConfig(selectedDayStr);
                          const showCcspBtn = config.isCommon !== false;
                          const showPartyBtn = !!config.isParty;

                          return (
                            <motion.div 
                              key={emp.id} 
                              layout
                              initial={{ opacity: 0, scale: 0.92 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.92 }}
                              transition={{ duration: 0.18, ease: "easeInOut" }}
                              className="flex flex-col justify-between bg-brand-bg/40 border border-brand-border px-3 py-2.5 rounded-xl hover:border-brand-primary/30 hover:bg-brand-primary/5 transition-colors gap-2.5 overflow-hidden"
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
                                  <p className="text-xs font-bold text-brand-text truncate">{emp.artisticName || emp.name}</p>
                                  <p className="text-[10px] text-brand-muted font-bold uppercase truncate">{emp.level}</p>
                                </div>
                              </div>
                              
                              <div className="flex flex-wrap items-center gap-1.5 w-full min-w-0">
                                {showCcspBtn && (
                                  <motion.button 
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'common')}
                                    className="text-[10px] font-black bg-brand-bg border border-brand-border hover:bg-brand-primary/10 hover:border-brand-primary hover:text-brand-primary text-gray-300 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 uppercase shrink-0"
                                  >
                                    <UserPlus size={12} />
                                    CCSP
                                  </motion.button>
                                )}
                                {(() => {
                                  const dayParties: PartyConfig[] = (config?.parties && config.parties.length > 0)
                                    ? config.parties
                                    : config?.isParty
                                      ? [{ id: 'default_party', name: 'Festa', time: config.partyTime || '' }]
                                      : [];

                                  return dayParties.length > 0 ? (
                                    dayParties.map((party, pIdx) => {
                                      const isColonia = isColoniaCcspSlot(party);
                                      const isCoord = !isColonia && (party.name || '').toLowerCase().includes('coordena');
                                      const isOffice = !isColonia && ((party.name || '').toLowerCase().includes('escritório') || (party.name || '').toLowerCase().includes('escritorio'));
                                      const isJanitor = !isColonia && (party.name || '').toLowerCase().includes('zelador');
                                      return (
                                        <motion.button 
                                          key={`${party.id || 'party'}_${pIdx}`}
                                          whileHover={{ scale: 1.03 }}
                                          whileTap={{ scale: 0.96 }}
                                          onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party', party)}
                                          className={cn(
                                            "text-[10px] font-black bg-brand-bg border rounded-lg px-2.5 py-1 transition-colors flex items-center gap-1 uppercase max-w-full truncate",
                                            isColonia
                                              ? "border-teal-400/50 text-teal-200 hover:bg-teal-500/20 hover:border-teal-300"
                                              : isOffice
                                                ? "border-blue-500/40 text-blue-300 hover:bg-blue-500/20 hover:border-blue-400 hover:text-blue-200"
                                                : isJanitor
                                                  ? "border-zinc-500/40 text-zinc-300 hover:bg-zinc-500/20 hover:border-zinc-400 hover:text-zinc-200"
                                                  : isCoord
                                                    ? "border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400 hover:text-cyan-200"
                                                    : "border-brand-border text-gray-300 hover:bg-brand-party/10 hover:border-brand-party hover:text-brand-party"
                                          )}
                                          title={`Escalar para ${party.name}${party.time ? ` (${party.time})` : ''}`}
                                        >
                                          {isColonia ? <Sun size={12} className="shrink-0 text-amber-300" /> : isOffice ? <Briefcase size={12} className="shrink-0" /> : isJanitor ? <Wrench size={12} className="shrink-0" /> : isCoord ? <ShieldCheck size={12} className="shrink-0 text-cyan-300" /> : <UserPlus size={12} className="shrink-0" />}
                                          <span className="truncate">{party.name}</span>
                                        </motion.button>
                                      );
                                    })
                                  ) : (
                                    showPartyBtn && (
                                      <motion.button 
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.96 }}
                                        onClick={() => handleToggleWorkDayClick(emp, selectedDay!, 'party')}
                                        className="text-[10px] font-black bg-brand-bg border border-brand-border hover:bg-brand-party/10 hover:border-brand-party hover:text-brand-party text-gray-300 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 uppercase shrink-0"
                                      >
                                        <UserPlus size={12} />
                                        Festa
                                      </motion.button>
                                    )
                                  );
                                })()}
                              </div>
                            </motion.div>
                          );
                        })}
                        {availablesOthers.length === 0 && (
                          <p className="text-xs text-brand-muted italic py-2 col-span-full">
                            {normalizedQuery
                              ? 'Nenhum outro recreador encontrado.'
                              : 'Todos os colaboradores já estão escalados ou sinalizados neste dia.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Panel with Availabilities Ranking and Cancellations */}
        {isAdmin && (
          <div id="sidebar-panel" className="w-full lg:w-80 bg-brand-card border border-brand-border rounded-xl p-4 md:p-6 shadow-2xl h-fit space-y-4 animate-in fade-in duration-300">
            <div className="flex items-center justify-between gap-2 border-b border-brand-border/50 pb-3">
              <div>
                <h3 className="text-sm font-black text-brand-text flex items-center gap-2">
                  {sidebarTab === 'availabilities' ? (
                    <>
                      <CheckCircle2 className="text-emerald-600 dark:text-emerald-400 shrink-0" size={18} />
                      Disponibilidades
                    </>
                  ) : (
                    <>
                      <AlertCircle className="text-red-600 dark:text-red-400 shrink-0 animate-pulse" size={18} />
                      Cancelamentos
                    </>
                  )}
                </h3>
                <p className="text-[10px] text-brand-muted mt-0.5">
                  {sidebarTab === 'availabilities' 
                    ? `Ranking (${format(currentMonth, 'MMMM', { locale: ptBR })})` 
                    : 'Avisos da equipe'
                  }
                </p>
              </div>

              {onSidebarTabChange && (
                <button 
                  onClick={() => onSidebarTabChange(sidebarTab === 'availabilities' ? 'cancellations' : 'availabilities')}
                  title={sidebarTab === 'availabilities' ? 'Ver Cancelamentos' : 'Ver Disponibilidades'}
                  className="flex items-center gap-1 text-[10px] font-black uppercase text-brand-primary bg-brand-primary/10 hover:bg-brand-primary/20 transition-all px-2.5 py-1.5 rounded-lg border border-brand-primary/20 shrink-0"
                >
                  <span>{sidebarTab === 'availabilities' ? 'Cancelamentos' : 'Disponibilidades'}</span>
                  <ChevronRight size={14} className={cn("transition-transform duration-200", sidebarTab === 'cancellations' && "rotate-180")} />
                </button>
              )}
            </div>

            {sidebarTab === 'availabilities' ? (
              <div className="divide-y divide-brand-border overflow-y-auto max-h-[400px] pr-1 space-y-3 pt-2">
                {employeesWithAvailabilitiesCount.map(emp => (
                  <div key={emp.id} className="flex items-center justify-between pt-3 first:pt-0">
                    <div>
                      <p className="text-xs font-bold text-brand-text">{emp.artisticName || emp.name}</p>
                      <p className="text-[10px] text-brand-muted font-medium uppercase">{emp.level}</p>
                    </div>
                    {emp.availabilitiesCount > 0 ? (
                      <div className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {emp.availabilitiesCount} {emp.availabilitiesCount === 1 ? 'dia' : 'dias'}
                      </div>
                    ) : emp.hasDeclaredNoAvail ? (
                      <div className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 flex items-center gap-1 shrink-0" title="Declarou sem disponibilidade neste mês">
                        <Ban size={11} /> Sem Disp.
                      </div>
                    ) : (
                      <div className="px-2.5 py-1 rounded-full text-xs font-black bg-brand-bg text-brand-muted">
                        0 dias
                      </div>
                    )}
                  </div>
                ))}
                {employeesWithAvailabilitiesCount.length === 0 && (
                  <p className="text-xs text-brand-muted text-center py-4 italic">Nenhum funcionário cadastrado.</p>
                )}
              </div>
            ) : (
              <div className="overflow-y-auto max-h-[400px] pr-1 space-y-3 pt-2">
                {onOpenRevertCancellation && cancellations.length > 0 && (
                  <div className="pb-1">
                    <button
                      type="button"
                      onClick={() => onOpenRevertCancellation()}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-500/20 via-brand-primary/15 to-amber-500/20 hover:from-amber-500/30 hover:to-amber-500/30 text-amber-400 hover:text-amber-300 border border-amber-500/40 rounded-xl text-xs font-black transition-all shadow-sm"
                      title="Reverter cancelamentos e restaurar diárias"
                    >
                      <RotateCcw size={13} />
                      <span>Reverter Cancelamento(s)</span>
                    </button>
                  </div>
                )}
                {cancellations.map((c, idx) => {
                  const isUnread = !c.viewedByAdmins;
                  return (
                    <div 
                      key={`${c.id}_${idx}`} 
                      className={cn(
                        "p-3 rounded-xl border flex flex-col gap-2 transition-all duration-200",
                        isUnread 
                          ? "bg-red-500/10 border-red-500/30 ring-1 ring-red-500/20" 
                          : "bg-brand-bg/40 border-brand-border"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-brand-text flex items-center gap-1.5">
                            {isUnread && <span className="w-2 h-2 bg-red-500 rounded-full shrink-0 animate-pulse"></span>}
                            {c.employeeName}
                          </p>
                          <p className="text-[10px] text-brand-muted font-medium mt-0.5">
                            Cancelou dia <span className="text-red-600 dark:text-red-400 font-bold">{format(parseISO(c.date), 'dd/MM')}</span> ({c.type === 'party' ? 'Festa 🥳' : 'Comum'})
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-1 shrink-0">
                          {onOpenRevertCancellation && (
                            <button
                              type="button"
                              onClick={() => onOpenRevertCancellation(c.employeeId, c.date)}
                              title="Reverter este cancelamento (anular falta ou restaurar diária)"
                              className="px-2 py-1 bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all shadow-sm"
                            >
                              <RotateCcw size={11} />
                              <span>Reverter</span>
                            </button>
                          )}
                          {isUnread && onMarkCancellationRead && (
                            <button 
                              onClick={() => onMarkCancellationRead(c.id)}
                              title="Marcar como visto"
                              className="p-1 hover:bg-brand-primary/10 text-brand-muted hover:text-emerald-600 dark:hover:text-emerald-400 rounded transition-colors"
                            >
                              <Check size={14} />
                            </button>
                          )}
                          {onDismissCancellation && (
                            <button 
                              onClick={() => onDismissCancellation(c.id)}
                              title="Excluir aviso"
                              className="p-1 hover:bg-brand-primary/10 text-brand-muted hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-brand-muted border-t border-brand-border/30 pt-1.5">
                        <span>Horário:</span>
                        <span>{format(parseISO(c.cancelledAt), "dd/MM 'às' HH:mm", { locale: ptBR })}</span>
                      </div>
                    </div>
                  );
                })}
                {cancellations.length === 0 && (
                  <p className="text-xs text-brand-muted text-center py-6 italic">Nenhum cancelamento registrado.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Replication Confirmation Modal */}
      {isReplicationModalOpen && draggedDay && replicationTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-brand-card border border-brand-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="w-16 h-16 bg-brand-primary/20 text-brand-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-xl font-bold text-brand-text">Replicar Escala?</h3>
              <p className="text-brand-muted text-sm leading-relaxed">
                Tem certeza que deseja replicar a escala do dia <span className="text-brand-primary font-bold">{format(draggedDay, "dd/MM")}</span> para o dia <span className="text-brand-primary font-bold">{format(replicationTarget, "dd/MM")}</span>?
                <br />
                <span className="text-xs text-red-600 dark:text-red-400 mt-2 block">Isso substituirá qualquer escala existente no dia de destino.</span>
              </p>
            </div>
            <div className="p-4 bg-brand-bg/50 border-t border-brand-border flex gap-3">
              <button 
                onClick={() => {
                  setIsReplicationModalOpen(false);
                  setDraggedDay(null);
                  setReplicationTarget(null);
                }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-colors text-sm"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmReplication}
                className="flex-1 bg-brand-primary hover:bg-brand-primary-hover text-slate-900 font-extrabold py-3 rounded-xl transition-colors text-sm"
              >
                Sim, Replicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivation Confirmation Modal */}
      {isDeactivateModalOpen && deactivateTargetDay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-brand-card border border-brand-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-xl font-bold text-brand-text">Desativar Dia CCSP?</h3>
              <p className="text-brand-muted text-sm leading-relaxed">
                Você tem certeza que deseja desativar o dia <span className="text-brand-primary font-bold">{format(deactivateTargetDay, "dd/MM")}</span> como disponível para atividades CCSP?
                <br />
                <span className="text-xs text-red-600 dark:text-red-400 mt-2 block font-medium">Os funcionários não poderão marcar disponibilidade para atividades CCSP nesta data.</span>
              </p>
            </div>
            <div className="p-4 bg-brand-bg/50 border-t border-brand-border flex gap-3">
              <button 
                onClick={() => {
                  setIsDeactivateModalOpen(false);
                  setDeactivateTargetDay(null);
                }}
                className="flex-1 bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-colors text-sm"
              >
                Voltar
              </button>
              <button 
                onClick={confirmDeactivation}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors text-sm"
              >
                Sim, Desativar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Employee Availability Choice Modal (for days with both Common and Party modes) */}
      {isEmployeeChoiceModalOpen && employeeChoiceDate && myEmployee && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-brand-card border border-brand-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col p-6 space-y-6 animate-in zoom-in-95 duration-200 text-brand-text">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black capitalize text-brand-text">
                  {format(employeeChoiceDate, "dd 'de' MMMM", { locale: ptBR })}
                </h3>
                <p className="text-xs text-brand-muted font-medium">Selecione suas disponibilidades para esta data</p>
              </div>
              <button 
                onClick={() => {
                  setIsEmployeeChoiceModalOpen(false);
                  setEmployeeChoiceDate(null);
                }} 
                className="text-brand-muted hover:text-brand-text hover:bg-brand-primary/10 p-1.5 rounded-lg transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Individual Opening Notice Banner in Modal */}
              {(() => {
                const dateStr = format(employeeChoiceDate, 'yyyy-MM-dd');
                const mKey = format(employeeChoiceDate, 'yyyy-MM');
                const indiv = !isAdmin && dateStr >= todayStrNow && mKey >= currentMonthKeyNow
                  ? getActiveIndividualOpening(myEmployee, mKey, nowDate)
                  : null;
                if (!indiv) return null;
                return (
                  <div className="flex items-center gap-2.5 bg-cyan-500/15 border border-cyan-500/40 rounded-xl p-3 text-xs text-cyan-200 animate-in fade-in">
                    <Unlock size={18} className="text-cyan-400 shrink-0" />
                    <div>
                      <p className="font-bold text-cyan-300">
                        Liberação Individual Ativa (até {format(new Date(indiv.openUntil), "dd/MM 'às' HH:mm")})
                      </p>
                      <p className="text-[11px] text-cyan-200/90 mt-0.5">
                        Você pode marcar CCSP e Festas neste dia. Itens já enviados antes continuam travados.
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Extraordinary Open Notice Banner in Modal */}
              {(() => {
                const dateStr = format(employeeChoiceDate, 'yyyy-MM-dd');
                const cfg = getDayConfig(dateStr);
                if (!isExtraordinaryActive(cfg)) return null;

                let scopeLabel = "Geral (CCSP + Festas)";
                if (cfg.extraordinaryScope === 'ccsp') scopeLabel = "Apenas CCSP (Sede)";
                if (cfg.extraordinaryScope === 'parties') {
                  if (cfg.extraordinaryPartyIds && cfg.extraordinaryPartyIds.length > 0) {
                    scopeLabel = "Festas selecionadas";
                  } else {
                    scopeLabel = "Apenas Festas / Eventos";
                  }
                }
                if (cfg.extraordinaryScope === 'custom') {
                  const items: string[] = [];
                  if (cfg.extraordinaryCcspOpen) items.push('CCSP');
                  if (cfg.extraordinaryPartyIds && cfg.extraordinaryPartyIds.length > 0) {
                    items.push(`${cfg.extraordinaryPartyIds.length} festa(s)`);
                  }
                  scopeLabel = items.length > 0 ? items.join(' + ') : 'Opções Selecionadas';
                }

                return (
                  <div className="flex items-center gap-2.5 bg-amber-500/15 border border-amber-500/40 rounded-xl p-3 text-xs text-amber-200 animate-in fade-in">
                    <Zap size={18} className="text-amber-400 shrink-0 fill-amber-400" />
                    <div>
                      <p className="font-bold text-amber-300 flex items-center gap-1.5 flex-wrap">
                        <span>Abertura Extra Ativa</span>
                        <span className="text-[10px] bg-amber-500/30 border border-amber-400/40 px-2 py-0.5 rounded-full text-amber-200 font-semibold">
                          Escopo: {scopeLabel}
                        </span>
                        {cfg.extraordinaryDeadline && (
                          <span className="text-[10px] text-amber-200/90 font-normal">
                            (Até {format(new Date(cfg.extraordinaryDeadline), "dd/MM 'às' HH:mm")})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-amber-200/90 mt-0.5">
                        {cfg.extraordinaryScope === 'ccsp' 
                          ? 'Esta abertura extra aceita envios EXCLUSIVAMENTE para a escala de CCSP.'
                          : cfg.extraordinaryScope === 'parties'
                            ? 'Esta abertura extra aceita envios EXCLUSIVAMENTE para Festas e Eventos.'
                            : 'Você pode cadastrar ou alterar sua disponibilidade para este dia até o encerramento do prazo extra.'}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Common Option */}
              {(() => {
                const dateStr = format(employeeChoiceDate, 'yyyy-MM-dd');
                const config = getDayConfig(dateStr);
                if (!config.isCommon) return null;

                const monthKey = format(employeeChoiceDate, 'yyyy-MM');
                const deadlineVal = deadlines?.[monthKey];
                const isDeadlinePassed = deadlineVal ? new Date() > new Date(deadlineVal) : false;

                const currentAvailabilities = myEmployee.availabilities || [];
                const isCommonChecked = currentAvailabilities.includes(dateStr) || currentAvailabilities.includes(`${dateStr}_common`);
                const isLocked = isCommonChecked && isOptionLockedForEmployee(dateStr, dateStr, myEmployee, config, isDeadlinePassed);
                const hasIndividualOpening = !isAdmin && dateStr >= todayStrNow && monthKey >= currentMonthKeyNow && !!getActiveIndividualOpening(myEmployee, monthKey, nowDate);
                const isExcludedByScope = !hasIndividualOpening && isOptionExcludedByExtraordinaryScope(dateStr, `${dateStr}_common`, config);
                const isExtraordinary = isExtraordinaryActive(config);

                return (
                  <motion.label 
                    whileHover={{ scale: isExcludedByScope && !isCommonChecked ? 1 : 1.01 }}
                    whileTap={{ scale: isExcludedByScope && !isCommonChecked ? 1 : 0.96 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border select-none transition-all shadow-sm",
                      isExcludedByScope && !isCommonChecked 
                        ? "bg-red-500/5 border-red-500/20 text-gray-500 cursor-not-allowed opacity-75"
                        : "cursor-pointer",
                      isCommonChecked 
                        ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/30" 
                        : (!isExcludedByScope && "bg-brand-bg/40 border-brand-border text-brand-muted hover:border-brand-primary/30 hover:bg-brand-bg/70")
                    )}
                  >
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-brand-text">Dia CCSP 🏢</span>
                        {isLocked && (
                          <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                            <Lock size={10} />
                            <span>{hasIndividualOpening && !isExtraordinary ? 'Confirmado (Travado)' : 'Confirmado (Trava pré-abertura)'}</span>
                          </span>
                        )}
                        {isExcludedByScope && !isCommonChecked && (
                          <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/40 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                            <Ban size={10} />
                            <span>Indisponível (Fora do Escopo Extra)</span>
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-brand-muted mt-0.5">
                        {dateStr.endsWith('-12-31')
                          ? 'Turno Réveillon Dia: 9h às 18h'
                          : dateStr.endsWith('-01-01')
                            ? 'Turno Ano Novo: 10h às 18h'
                            : 'Trabalho padrão do dia a dia'}
                      </span>
                    </div>
                    <div className="relative flex items-center justify-center ml-3 shrink-0">
                      <input 
                        type="checkbox"
                        checked={isCommonChecked}
                        disabled={(isDeadlinePassed && !isExtraordinary && !hasIndividualOpening) || (isExcludedByScope && !isCommonChecked)}
                        onChange={(e) => {
                          if (e.target.checked && (isDeadlinePassed && !isExtraordinary && !hasIndividualOpening)) {
                            alert("Prazo CCSP encerrado.");
                            return;
                          }
                          if (e.target.checked && isExcludedByScope) {
                            alert("⚡ Esta Abertura Extra está restrita apenas para Festas/Eventos. Não é possível cadastrar disponibilidade para o CCSP.");
                            return;
                          }
                          if (!e.target.checked && isLocked) {
                            alert(
                              hasIndividualOpening && !isExtraordinary
                                ? "🔒 Sua disponibilidade para este dia já estava registrada antes da liberação individual e não pode ser removida (solicite cancelamento se necessário)."
                                : "🔒 Sua disponibilidade para este dia já estava confirmada antes da Abertura Extra e não pode ser removida."
                            );
                            return;
                          }
                          const cleanNoAvail = currentAvailabilities.filter(d => d !== `no_avail_${monthKey}`);
                          let newAvail: string[];
                          if (e.target.checked) {
                            const clean = cleanNoAvail.filter(d => d !== dateStr && d !== `${dateStr}_common`);
                            newAvail = Array.from(new Set([...clean, `${dateStr}_common`]));
                            triggerParticleBurst(dateStr);
                          } else {
                            newAvail = cleanNoAvail.filter(d => d !== dateStr && d !== `${dateStr}_common`);
                          }
                          if (onUpdateAvailabilities) {
                            onUpdateAvailabilities(myEmployee.id, newAvail);
                          }
                        }}
                        className="sr-only"
                      />
                      <motion.div 
                        animate={{
                          scale: isCommonChecked ? [0.8, 1.25, 1] : 1,
                          backgroundColor: isCommonChecked ? "#10b981" : "rgba(255,255,255,0.05)",
                          borderColor: isCommonChecked ? "#34d399" : (isExcludedByScope ? "rgba(239, 68, 68, 0.3)" : "rgba(255,255,255,0.2)")
                        }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <AnimatePresence mode="wait">
                          {isCommonChecked && (
                            <motion.div
                              initial={{ scale: 0, rotate: -30, opacity: 0 }}
                              animate={{ scale: 1, rotate: 0, opacity: 1 }}
                              exit={{ scale: 0, rotate: 30, opacity: 0 }}
                              transition={{ type: "spring", stiffness: 600, damping: 25 }}
                            >
                              <Check size={16} className="text-white stroke-[3.5]" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </div>
                  </motion.label>
                );
              })()}

              {/* Party Option(s) */}
              {(() => {
                const dateStr = format(employeeChoiceDate, 'yyyy-MM-dd');
                const currentAvailabilities = myEmployee.availabilities || [];
                const config = getDayConfig(dateStr);
                const parties = config.parties && config.parties.length > 0 
                  ? config.parties 
                  : (config.isParty ? [{ id: 'default_party', name: 'Festa', time: config.partyTime }] : []);
                
                let isPartyDeadlinePassed = false;
                let partyDeadlineDisplay = '';

                if (config?.partyDeadline) {
                  isPartyDeadlinePassed = new Date() > new Date(config.partyDeadline);
                  partyDeadlineDisplay = `Envio até ${format(new Date(config.partyDeadline), "dd/MM 'às' HH:mm")}`;
                } else {
                  const todayStart = new Date();
                  todayStart.setHours(0, 0, 0, 0);
                  const eventStart = new Date(employeeChoiceDate);
                  eventStart.setHours(0, 0, 0, 0);
                  isPartyDeadlinePassed = todayStart > eventStart;
                  partyDeadlineDisplay = 'Sem prazo limite';
                }

                if (isPartyDeadlinePassed && !config?.partyDeadline) {
                  partyDeadlineDisplay = 'Evento encerrado';
                }

                const hasGeneralPartyKey = currentAvailabilities.includes(`${dateStr}_party`);
                const hasAnySpecificPartyKeyForDate = parties.some(p => currentAvailabilities.includes(`${dateStr}_party_${p.id}`));
                const isExtraordinary = isExtraordinaryActive(config);
                const partyMonthKey = format(employeeChoiceDate, 'yyyy-MM');
                const hasIndividualOpening = !isAdmin && dateStr >= todayStrNow && partyMonthKey >= currentMonthKeyNow && !!getActiveIndividualOpening(myEmployee, partyMonthKey, nowDate);

                return (
                  <>
                    {parties.map((party, pIdx) => {
                      const partyKey = `${dateStr}_party_${party.id}`;
                      const hasSpecificPartyKey = currentAvailabilities.includes(partyKey);
                      
                      const isPartyChecked = hasSpecificPartyKey || (hasGeneralPartyKey && (parties.length === 1 || !hasAnySpecificPartyKeyForDate));
                      const isLocked = isPartyChecked && isOptionLockedForEmployee(dateStr, partyKey, myEmployee, config, isPartyDeadlinePassed);
                      const isExcludedByScope = !hasIndividualOpening && isOptionExcludedByExtraordinaryScope(dateStr, partyKey, config);

                      const isColonia = isColoniaCcspSlot(party);
                      const isCoord = !isColonia && (party.name || '').toLowerCase().includes('coordena');
                      const isOffice = !isColonia && ((party.name || '').toLowerCase().includes('escritório') || (party.name || '').toLowerCase().includes('escritorio'));
                      const isJanitor = !isColonia && (party.name || '').toLowerCase().includes('zelador');
                      const isSpecial = !isColonia && (Boolean(party.isSpecialShift) || ['virada', 'réveillon', 'reveillon', 'ano novo', 'turno'].some(kw => (party.name || '').toLowerCase().includes(kw)));

                      return (
                        <motion.label 
                          key={`${party.id || 'party'}_${pIdx}`} 
                          whileHover={{ scale: isExcludedByScope && !isPartyChecked ? 1 : 1.01 }}
                          whileTap={{ scale: isExcludedByScope && !isPartyChecked ? 1 : 0.96 }}
                          transition={{ type: "spring", stiffness: 400, damping: 25 }}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-xl border select-none transition-all shadow-sm",
                            isExcludedByScope && !isPartyChecked 
                              ? "bg-red-500/5 border-red-500/20 text-gray-500 cursor-not-allowed opacity-75"
                              : "cursor-pointer",
                            isPartyChecked 
                              ? isColonia
                                ? "bg-gradient-to-r from-teal-500/20 via-cyan-500/15 to-amber-500/15 border-teal-400/70 text-teal-100 ring-2 ring-teal-400/35"
                                : isCoord
                                  ? "bg-cyan-500/15 border-cyan-500/60 text-cyan-300 ring-2 ring-cyan-500/30"
                                  : isOffice
                                    ? "bg-blue-500/15 border-blue-500/60 text-blue-300 ring-2 ring-blue-500/30"
                                    : isJanitor
                                      ? "bg-zinc-500/15 border-zinc-500/60 text-zinc-300 ring-2 ring-zinc-500/30"
                                      : isSpecial
                                        ? "bg-amber-500/15 border-amber-500/60 text-amber-200 ring-2 ring-amber-500/30"
                                        : "bg-brand-party/15 border-brand-party/60 text-brand-party dark:text-brand-party ring-2 ring-brand-party/30" 
                              : (!isExcludedByScope && (
                                  isColonia
                                    ? "bg-gradient-to-r from-teal-500/[0.08] to-amber-500/[0.06] border-teal-400/35 text-teal-100 hover:border-teal-300/70"
                                    : "bg-brand-bg/40 border-brand-border text-brand-muted hover:border-brand-primary/30 hover:bg-brand-bg/70"
                                ))
                          )}
                        >
                          <div className="flex flex-col space-y-1 pr-2">
                            <span className="font-extrabold text-sm text-brand-text flex items-center gap-1.5 flex-wrap">
                              {isColonia ? (
                                <Sun size={16} className="text-amber-300 fill-amber-300/30 shrink-0" />
                              ) : isCoord ? (
                                <ShieldCheck size={16} className="text-cyan-400 shrink-0" />
                              ) : isOffice ? (
                                <Briefcase size={16} className="text-blue-400 shrink-0" />
                              ) : isJanitor ? (
                                <Wrench size={16} className="text-zinc-400 shrink-0" />
                              ) : isSpecial ? (
                                <Sparkles size={16} className="text-amber-300 shrink-0" />
                              ) : (
                                <span>🎉</span>
                              )}
                              <span className={cn(
                                isColonia ? "text-teal-200" : isCoord ? "text-cyan-200" : isOffice ? "text-blue-200" : isJanitor ? "text-zinc-200" : isSpecial ? "text-amber-200" : ""
                              )}>
                                {party.name && party.name !== 'Festa' ? party.name : 'Festa'}
                              </span>
                              {isLocked && (
                                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                                  <Lock size={10} />
                                  <span>{hasIndividualOpening && !isExtraordinary ? 'Confirmado (Travado)' : 'Confirmado (Trava pré-abertura)'}</span>
                                </span>
                              )}
                              {isExcludedByScope && !isPartyChecked && (
                                <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/40 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                                  <Ban size={10} />
                                  <span>Indisponível (Fora do Escopo Extra)</span>
                                </span>
                              )}
                            </span>
                            {(party.time || config.partyTime) ? (
                              <div className="flex flex-col gap-1 mt-1">
                                <div className={cn(
                                  "flex items-center gap-1.5 text-xs font-extrabold border px-2.5 py-1 rounded-lg w-fit",
                                  isColonia
                                    ? "text-teal-200 bg-teal-500/15 border-teal-400/40"
                                    : isCoord
                                      ? "text-cyan-300 bg-cyan-500/15 border-cyan-500/30"
                                      : isOffice
                                        ? "text-blue-300 bg-blue-500/15 border-blue-500/30"
                                        : isJanitor
                                          ? "text-zinc-300 bg-zinc-500/15 border-zinc-500/30"
                                          : isSpecial
                                            ? "text-amber-200 bg-amber-500/15 border-amber-500/30"
                                            : "text-brand-party dark:text-brand-party bg-brand-party/15 border-brand-party/30"
                                )}>
                                  <Clock size={13} className={isColonia ? "text-amber-300 shrink-0" : isCoord ? "text-cyan-400 shrink-0" : isOffice ? "text-blue-400 shrink-0" : isJanitor ? "text-zinc-400 shrink-0" : isSpecial ? "text-amber-300 shrink-0" : "text-brand-party shrink-0"} />
                                  <span>Horário: {party.time || config.partyTime}</span>
                                </div>
                                {(party.customPayMode && party.customPayMode !== 'default_party') || (party.customPaymentDueDate && /^\d{4}-\d{2}-\d{2}$/.test(party.customPaymentDueDate)) || isReveillonViradaWorkDay({ date: dateStr, partyId: party.id, partyName: party.name }) || isColoniaCcspWorkDay({ date: dateStr, partyId: party.id, partyName: party.name }) ? (
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    {party.customPayMode && party.customPayMode !== 'default_party' && (
                                      <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded">
                                        {party.customPayMode === 'default_daily'
                                          ? 'Pgto: Diária CCSP'
                                          : party.customPayMode === 'fixed'
                                            ? `Pgto: Fixo ${formatCurrency(party.customPayValue || 0)}`
                                            : `Pgto: Diária + ${formatCurrency(party.customPayValue || 0)}`}
                                      </span>
                                    )}
                                    {(party.customPaymentDueDate && /^\d{4}-\d{2}-\d{2}$/.test(party.customPaymentDueDate)) ? (
                                      <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded">
                                        Prev. Pgto: {format(parseISO(party.customPaymentDueDate), 'dd/MM')}
                                      </span>
                                    ) : (isReveillonViradaWorkDay({ date: dateStr, partyId: party.id, partyName: party.name }) || isColoniaCcspWorkDay({ date: dateStr, partyId: party.id, partyName: party.name })) ? (
                                      <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded">
                                        Prev. Pgto: {format(addMonths(startOfMonth(parseISO(`${dateStr}T12:00:00`)), 1), '15/MM')}
                                      </span>
                                    ) : null}
                                  </div>
                                ) : null}
                                <span className="text-[10px] font-mono text-brand-muted/80 italic">{partyDeadlineDisplay}</span>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-0.5">
                                <span className="text-xs text-brand-muted">
                                  {isColonia ? 'Colônia de Férias CCSP' : isCoord ? 'Plantão de Coordenação' : isOffice ? 'Trabalho no Escritório' : isJanitor ? 'Serviços de Zeladoria' : isSpecial ? 'Turno especial com escala própria' : 'Trabalhar em eventos e festas extras'}
                                </span>
                                <span className="text-[10px] font-mono text-brand-muted/80 italic">{partyDeadlineDisplay}</span>
                              </div>
                            )}
                          </div>
                          <div className="relative flex items-center justify-center ml-3 shrink-0">
                            <input 
                              type="checkbox"
                              checked={isPartyChecked}
                              disabled={(isPartyDeadlinePassed && !isExtraordinary && !hasIndividualOpening) || (isExcludedByScope && !isPartyChecked)}
                              onChange={(e) => {
                                const willBeChecked = e.target.checked;
                                if (willBeChecked && (isPartyDeadlinePassed && !isExtraordinary && !hasIndividualOpening)) {
                                  alert("Prazo para esta festa encerrado.");
                                  return;
                                }
                                if (willBeChecked && isExcludedByScope) {
                                  alert("⚡ Esta Abertura Extra não inclui este evento. Verifique o escopo liberado pela coordenação.");
                                  return;
                                }
                                if (!willBeChecked && isLocked) {
                                  alert(
                                    hasIndividualOpening && !isExtraordinary
                                      ? "🔒 Sua disponibilidade para este evento já estava registrada antes da liberação individual e não pode ser removida (solicite cancelamento se necessário)."
                                      : "🔒 Sua disponibilidade para este evento já estava confirmada antes da Abertura Extra e não pode ser removida."
                                  );
                                  return;
                                }
                                const newSelectedPartyIds = parties
                                  .filter(p => {
                                    if (p.id === party.id) return willBeChecked;
                                    const pKey = `${dateStr}_party_${p.id}`;
                                    return currentAvailabilities.includes(pKey) || (hasGeneralPartyKey && !hasAnySpecificPartyKeyForDate);
                                  })
                                  .map(p => p.id);

                                const clean = currentAvailabilities.filter(d => d !== `no_avail_${partyMonthKey}` && d !== `${dateStr}_party` && !d.startsWith(`${dateStr}_party_`));

                                let partyEntriesToAdd: string[] = [];
                                if (newSelectedPartyIds.length > 0) {
                                  if (parties.length === 1) {
                                    partyEntriesToAdd = [`${dateStr}_party`];
                                  } else {
                                    partyEntriesToAdd = newSelectedPartyIds.map(id => `${dateStr}_party_${id}`);
                                    if (newSelectedPartyIds.length === parties.length) {
                                      partyEntriesToAdd.push(`${dateStr}_party`);
                                    }
                                  }
                                  triggerParticleBurst(dateStr);
                                }

                                const newAvail = Array.from(new Set([...clean, ...partyEntriesToAdd]));
                                if (onUpdateAvailabilities) {
                                  onUpdateAvailabilities(myEmployee.id, newAvail);
                                }
                              }}
                              className="sr-only"
                            />
                            <motion.div 
                              animate={{
                                scale: isPartyChecked ? [0.8, 1.25, 1] : 1,
                                backgroundColor: isPartyChecked 
                                  ? (isColonia ? "#14b8a6" : isCoord ? "#06b6d4" : isOffice ? "#3b82f6" : isJanitor ? "#71717a" : "#ac67e6") 
                                  : "rgba(255,255,255,0.05)",
                                borderColor: isPartyChecked 
                                  ? (isColonia ? "#2dd4bf" : isCoord ? "#22d3ee" : isOffice ? "#60a5fa" : isJanitor ? "#a1a1aa" : "#ac67e6") 
                                  : "rgba(255,255,255,0.2)"
                              }}
                              transition={{ duration: 0.3, ease: "easeOut" }}
                              className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 shadow-sm"
                            >
                              <AnimatePresence mode="wait">
                                {isPartyChecked && (
                                  <motion.div
                                    initial={{ scale: 0, rotate: -30, opacity: 0 }}
                                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                    exit={{ scale: 0, rotate: 30, opacity: 0 }}
                                    transition={{ type: "spring", stiffness: 600, damping: 25 }}
                                  >
                                    <Check size={16} className="text-white stroke-[3.5]" />
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          </div>
                        </motion.label>
                      );
                    })}
                  </>
                );
              })()}
            </div>

            <div className="flex justify-end pt-2">
              <button 
                onClick={() => {
                  setIsEmployeeChoiceModalOpen(false);
                  setEmployeeChoiceDate(null);
                }}
                className="bg-brand-primary hover:bg-brand-primary-hover text-slate-900 font-extrabold py-2.5 px-8 rounded-xl transition-all shadow-lg text-sm"
              >
                SALVAR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Day Management Modal (Focus View) */}
      {isAdmin && !isReadOnly && (
        <DayManagementModal 
          isOpen={isDayModalOpen}
          onClose={() => setIsDayModalOpen(false)}
          selectedDay={selectedDay}
          employees={employees}
          onUpdateDays={onUpdateDays}
          copiedTeam={copiedTeam}
          onCopyTeam={handleCopyTeam}
          onPasteTeam={handlePasteTeam}
          dayConfig={selectedDay ? getDayConfig(format(selectedDay, 'yyyy-MM-dd')) : { isCommon: false, isParty: false, partyTime: '' }}
          onUpdateDayConfig={onUpdateDayConfig || (() => {})}
          allDayConfigs={dayConfigs}
          onUpdateMultipleDayConfigs={onUpdateMultipleDayConfigs}
          isAdmin={isAdmin}
          isReadOnly={isReadOnly}
        />
      )}

      {/* Admin Force Cancellation / Absence Modal */}
      {isAdmin && !isReadOnly && (
        <AdminForceCancelModal
          isOpen={!!forceCancelEmployee}
          onClose={() => setForceCancelEmployee(null)}
          employee={forceCancelEmployee}
          selectedDayStr={selectedDayStr}
          dayConfig={selectedDay ? getDayConfig(selectedDayStr) : undefined}
          onConfirm={onUpdateDays}
        />
      )}

      {/* Employee Cancellation Modal */}
      {!isAdmin && isCancelModalOpen && cancelTargetDate && myEmployee && (() => {
        const cancelDateStr = format(cancelTargetDate, 'yyyy-MM-dd');
        const activeWorkDays = myEmployee.workDays?.filter(wd => wd.date === cancelDateStr && !wd.isCancelled) || [];
        const config = getDayConfig(cancelDateStr);

        const currentSelectedKey = cancelTargetWorkDayKey || (activeWorkDays[0] ? getWorkDayUniqueKey(activeWorkDays[0].date, activeWorkDays[0].type, activeWorkDays[0].partyId) : '');

        return (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="bg-brand-card border border-brand-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-bold text-brand-text">Cancelar Escala?</h3>
                <div className="text-brand-muted text-sm leading-relaxed space-y-3 text-left">
                  <p className="text-center">
                    Você está escalado para trabalhar no dia <span className="text-brand-primary font-bold">{format(cancelTargetDate, "dd/MM 'de' MMMM", { locale: ptBR })}</span>.
                  </p>

                  {activeWorkDays.length > 1 && (
                    <div className="space-y-1.5 pt-1">
                      <label className="text-xs font-black text-brand-text uppercase tracking-wider block">
                        Qual escala você deseja cancelar?
                      </label>
                      <p className="text-[11px] text-brand-muted">
                        Você possui múltiplas atividades neste dia. Escolha qual deseja cancelar mantendo a outra ativa:
                      </p>
                      <div className="space-y-2 mt-2">
                        {activeWorkDays.map((wd, wdIdx) => {
                          const key = getWorkDayUniqueKey(wd.date, wd.type, wd.partyId);
                          const isSelected = currentSelectedKey === key;
                          const isParty = wd.type === 'party';
                          const label = isParty 
                            ? `Festa 🥳: ${wd.partyName || config.parties?.find(p => p.id === wd.partyId)?.name || 'Evento'}` 
                            : 'Diária CCSP (Parque Infantil)';
                          const shift = wd.shift || (isParty ? config.partyTime : 'Brinquedoteca');

                          return (
                            <button
                              key={`${key}_${wdIdx}`}
                              type="button"
                              onClick={() => setCancelTargetWorkDayKey(key)}
                              className={cn(
                                "w-full text-left p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-between gap-2",
                                isSelected 
                                  ? "bg-red-500/15 border-red-500 text-red-300 shadow-sm" 
                                  : "bg-brand-bg/60 border-brand-border text-brand-muted hover:border-gray-500"
                              )}
                            >
                              <div>
                                <span className="block font-black text-brand-text">{label}</span>
                                {shift && <span className="text-[10px] text-gray-400 font-semibold">{shift}</span>}
                              </div>
                              <span className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center shrink-0 text-[10px]",
                                isSelected ? "border-red-500 bg-red-500 text-white font-black" : "border-gray-600"
                              )}>
                                {isSelected ? '✓' : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeWorkDays.length === 1 && (() => {
                    const targetWorkDay = activeWorkDays[0];
                    const isPartyDay = targetWorkDay?.type === 'party';
                    const matchedParty = isPartyDay
                      ? (targetWorkDay?.partyId 
                          ? config.parties?.find(p => p.id === targetWorkDay.partyId) 
                          : config.parties?.find(p => p.name === targetWorkDay?.partyName))
                      : undefined;
                    const pName = targetWorkDay?.partyName || matchedParty?.name || (config.parties?.[0]?.name);
                    const pTime = matchedParty?.time || targetWorkDay?.shift || config.partyTime;

                    return isPartyDay && pName ? (
                      <div className="p-2.5 bg-brand-party/10 border border-brand-party/20 rounded-xl text-xs font-bold text-brand-party dark:text-brand-party">
                        🎉 Festa: <span className="font-black text-brand-text">{pName}</span>
                        {pTime && <span className="block text-[11px] text-brand-party dark:text-brand-party/90 font-semibold mt-0.5">⏰ Horário: {pTime}</span>}
                      </div>
                    ) : (
                      <div className="p-2.5 bg-brand-primary/10 border border-brand-primary/20 rounded-xl text-xs font-bold text-brand-primary">
                        🎡 Diária CCSP: <span className="font-black text-brand-text">{targetWorkDay?.shift || 'Brinquedoteca'}</span>
                      </div>
                    );
                  })()}

                  <p className="text-xs text-brand-muted text-center pt-1">
                    Deseja realmente solicitar o cancelamento? Os administradores serão notificados imediatamente.
                  </p>
                </div>
              </div>
              <div className="p-4 bg-brand-bg/50 border-t border-brand-border flex gap-3">
                <button 
                  type="button"
                  disabled={isCancellingLoading}
                  onClick={() => {
                    setIsCancelModalOpen(false);
                    setCancelTargetDate(null);
                    setCancelTargetWorkDayKey(null);
                  }}
                  className="flex-1 bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-2.5 px-4 rounded-xl transition-all text-sm disabled:opacity-50"
                >
                  Voltar
                </button>
                <button 
                  type="button"
                  disabled={isCancellingLoading}
                  onClick={handleConfirmCancellation}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 px-4 rounded-xl transition-all text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isCancellingLoading ? (
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    'Confirmar'
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Employee No Availability Modal */}
      {!isAdmin && isNoAvailModalOpen && myEmployee && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-brand-card border border-brand-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center space-y-4">
              <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-2 border border-red-500/30">
                <Ban size={32} />
              </div>
              <h3 className="text-xl font-bold text-brand-text">Sem Disponibilidade neste Mês?</h3>
              <div className="text-brand-muted text-sm leading-relaxed space-y-2">
                <p>
                  Você está informando que <strong className="text-red-400 font-black">NÃO poderá trabalhar em nenhum dia</strong> de <span className="text-brand-primary font-bold">{format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}</span>.
                </p>
                <p className="text-xs text-brand-muted">
                  Caso já tenha marcado algum dia de disponibilidade neste mês, essas seleções serão limpas. A administração saberá que você está ativo e respondeu que não estará disponível neste mês.
                </p>
              </div>
            </div>
            <div className="p-4 bg-brand-bg/50 border-t border-brand-border flex gap-3">
              <button 
                type="button"
                disabled={isNoAvailLoading}
                onClick={() => setIsNoAvailModalOpen(false)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold py-2.5 px-4 rounded-xl transition-all text-sm disabled:opacity-50"
              >
                Voltar
              </button>
              <button 
                type="button"
                disabled={isNoAvailLoading}
                onClick={handleConfirmNoAvailability}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 px-4 rounded-xl transition-all text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isNoAvailLoading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  'Confirmar (0 Dias)'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Legend Modal */}
      <CalendarLegendModal
        isOpen={isLegendModalOpen}
        onClose={() => setIsLegendModalOpen(false)}
        isAdmin={isAdmin}
      />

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
                  const { employee, date, type, party } = manualOverrideTarget;
                  toggleWorkDayType(employee, date, type, party, true);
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
      {/* Individual Month Opening Modal (Admin) */}
      {isAdmin && onGrantIndividualOpening && (
        <IndividualOpeningModal
          isOpen={isIndividualOpeningModalOpen}
          onClose={() => setIsIndividualOpeningModalOpen(false)}
          employees={employees}
          currentMonth={currentMonth}
          currentMonthKey={currentMonthKey}
          initialSelectedEmployeeIds={individualModalInitialIds}
          initialOpenUntilIso={individualModalInitialUntil}
          onConfirm={async (ids, monthKey, openUntilIso) => {
            await onGrantIndividualOpening(ids, monthKey, openUntilIso);
            showDeadlineToast(
              `Liberação individual salva!`,
              `${ids.length} funcionário${ids.length === 1 ? '' : 's'} liberado${ids.length === 1 ? '' : 's'} até ${format(new Date(openUntilIso), "dd/MM 'às' HH:mm")}`,
              'success'
            );
          }}
        />
      )}
    </div>
  );
}
