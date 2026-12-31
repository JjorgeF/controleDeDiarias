export type EmployeeLevel = 'Trainee' | 'Aprendiz' | 'Coordenador(a)' | 'Recreador(a)' | 'Recreador(a) Experiente' | 'Motorista';

export type DayType = 'common' | 'party';

export interface PartyChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  category?: 'audio' | 'painting' | 'games' | 'workshops' | 'custom' | string;
}

export interface PartyInstallment {
  id: string;
  label?: string; // Ex: "Entrada", "2ª Parcela", "Saldo na véspera"
  amount: number; // Valor em R$
  percentage?: number; // % calculado automaticamente sobre o valor total do contrato
  dueDate: string; // YYYY-MM-DD
  isPaid: boolean;
  paidAt?: string; // ISO string when marked as paid
}

export interface PartyDetails {
  id: string; // Key: `${date}_${partyId}` or unique ID
  date: string; // YYYY-MM-DD
  partyId: string; // Associated PartyConfig ID in dayConfigs
  name: string;
  time?: string;
  endTime?: string;
  setupTime?: string; // Horário de chegada / montagem da equipe
  location?: string; // Local ou endereço completo
  eventType?: 'Aniversário Infantil' | 'Casamento' | 'Corporativo' | 'Festa Temática' | 'Escola' | 'Outro' | string;
  birthdayPersonName?: string;
  birthdayPersonAge?: string | number;
  theme?: string; // Tema da festa (ex: Super-Heróis, Safari, etc.)
  childrenCount?: number; // Quantidade prevista de crianças
  motherName?: string; // Nome da mãe ou responsável direta no evento (quando difere do contratante)
  contractorName?: string;
  contractorDocument?: string; // CPF ou RG (confidencial - exclusivo Admins)
  contractorPhone?: string;
  contractorEmail?: string;
  contractorNotes?: string; // Observações especiais, restrições ou alergias
  services?: string[]; // Serviços contratados (ex: Pintura, Oficinas, Balões, etc.)
  checklist?: PartyChecklistItem[];
  saleDate?: string; // YYYY-MM-DD (data do fechamento da venda, independente da data do evento)
  totalPrice?: number;
  installments?: PartyInstallment[];
  assignedEmployeeIds?: string[];
  googleCalendarEventId?: string;
  googleCalendarEventUrl?: string;
  googleCalendarLastSyncedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type RetentionFollowUpStatus = 'pending' | 'contacted' | 'dismissed';

export interface RetentionFollowUpRecord {
  status: RetentionFollowUpStatus;
  updatedAt: string;
  updatedBy?: string;
}

export type SpecialPayMode = 'default_party' | 'default_daily' | 'fixed' | 'bonus';

export interface PartyConfig {
  id: string;
  name: string;
  time?: string;
  isSpecialShift?: boolean;
  customPayMode?: SpecialPayMode;
  customPayValue?: number;
  customPaymentDueDate?: string; // YYYY-MM-DD
}

export interface DayConfig {
  isCommon: boolean;
  isParty?: boolean;
  partyDeadline?: string; // Format: 'YYYY-MM-DDTHH:mm'
  partyTime?: string;
  parties?: PartyConfig[];
  isExtraordinaryOpen?: boolean;
  extraordinaryDeadline?: string; // Format: 'YYYY-MM-DDTHH:mm'
  extraordinaryLockedAvailabilities?: Record<string, string[]>; // Map employeeId -> locked availability keys before extra opening
  extraordinaryScope?: 'all' | 'ccsp' | 'parties' | 'custom';
  extraordinaryPartyIds?: string[];
  extraordinaryCcspOpen?: boolean;
}

export interface WorkDay {
  id?: string; // Optional unique key for this assignment e.g. `${date}_${type}_${partyId || 'ccsp'}`
  date: string; // ISO string YYYY-MM-DD
  type: DayType;
  partyId?: string;
  partyName?: string;
  extraHours?: number;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancellationViewed?: boolean;
  cancellationDismissed?: boolean;
  cancellationIgnored?: boolean;
  cancelledByAdmin?: boolean;
  cancellationReason?: string;
  revertedAt?: string;
  reversionReason?: string;
  revertedBy?: string;
  reversionMode?: 'restore_workday' | 'ignore_penalty_only';
  dailyRateAtTime?: number;
  partyRateAtTime?: number;
  extraHourRateAtTime?: number;
  levelAtTime?: EmployeeLevel;
  shift?: string; // e.g. "11h - 21h00" or "13h30 - 21h30"
  isCustomShift?: boolean; // Set when admin defines a custom shift/schedule via ShiftSelector
  customShiftName?: string; // Optional label for custom shift (e.g. "Oficina Especial")
  customShiftTime?: string; // Optional time text for custom shift (e.g. "14h às 19h")
  isPaid?: boolean;
  paidAt?: string;
  isReducedHours?: boolean; // When employee works reduced / custom agreed hours
  isCustomPay?: boolean; // When admin sets a custom agreed payment value (without reduced hours)
  customHoursText?: string; // e.g. "01h30m" or "1h30" or "4h" or label
  customTotalPay?: number; // Total agreed payment e.g. 45.00
  customPaymentDueDate?: string; // YYYY-MM-DD override for payment due date / batch
  isOvernight?: boolean; // When employee works an overnight shift
  overnightHoursText?: string; // e.g. "22h às 08h"
  overnightPay?: number; // Additional overnight pay added to standard rate
  isManualAssignment?: boolean; // Set when admin manually assigns employee for an activity they did not mark availability for
}

export interface Promotion {
  id: string;
  date: string; // YYYY-MM-DD format
  previousLevel: EmployeeLevel;
  newLevel: EmployeeLevel;
  previousDailyRate: number;
  newDailyRate: number;
  previousPartyRate: number;
  newPartyRate: number;
}

export interface Employee {
  id: string;
  name: string;
  artisticName: string;
  level: EmployeeLevel;
  dailyRate: number;
  partyRate: number;
  extraHourRate: number;
  officeHourRate?: number;
  janitorRate?: number;
  workDays: WorkDay[];
  availabilities?: string[]; // Date strings 'YYYY-MM-DD'
  userId: string; // To associate with the logged in user
  email?: string; // Access email for the employee
  promotions?: Promotion[];
  promotionEffectiveDate?: string;
  startDate?: string; // YYYY-MM-DD date when employee joined
  photoUrl?: string; // Base64 compressed profile photo or URL
  phone?: string;
  status?: 'active' | 'inactive';
  inactivatedAt?: string; // ISO timestamp when inactivated
  pixType?: 'cpf' | 'phone' | 'email' | 'random' | 'cnpj';
  pixKey?: string;
  pixBank?: string; // Banco / Plataforma (ex: Nubank, Itaú)
  pixOwnerName?: string; // Nome do titular da conta
  startDateAtLiga?: string; // Data de inicio na Liga Positiva (YYYY-MM ou YYYY-MM-DD)
  shirtSize?: 'PP' | 'P' | 'M' | 'G' | 'GG' | 'XGG';
  shortsSize?: 'PP' | 'P' | 'M' | 'G' | 'GG' | 'XGG';
  windbreakerSize?: 'PP' | 'P' | 'M' | 'G' | 'GG' | 'XGG';
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  paymentGroup?: 'general' | 'management'; // 'general': Festas na 2ª e CCSP dia 15 | 'management': Festas e CCSP dia 15
  paidDates?: string[]; // Array of YYYY-MM-DD or milestone date strings marked as paid by admin
  ccspSettlements?: Record<string, CcspSettlementRecord>; // Keyed by dueDateStr e.g. "2026-11-15"
  individualOpenings?: Record<string, IndividualMonthOpening>; // Keyed by 'YYYY-MM'
}

export interface IndividualMonthOpening {
  openUntil: string; // Full ISO string with timezone (e.g. from Date.toISOString())
  lockedKeys?: string[]; // Snapshot of employee's availabilities in that month before individual opening
  openedAt?: string;
  openedBy?: string;
}

export interface CcspSettlementRecord {
  paidAmount: number;
  settledWorkDayKeys: string[];
  paidAt: string;
}

export type ViewMode = 'grid' | 'list' | 'calendar' | 'parties' | 'dashboard' | 'master_schedule' | 'payments' | 'kpis';

export interface CancellationLog {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  type: 'common' | 'party';
  partyId?: string;
  partyName?: string;
  cancelledAt: string; // ISO string
  viewedByAdmins: boolean;
}

export type NotificationType = 'cancellation' | 'deadline_warning' | 'deadline_expired' | 'info' | 'custom' | 'extraordinary_avail';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  employeeId?: string;
  targetDate?: string;
}

export interface CustomNotificationDoc {
  id: string;
  title: string;
  message: string;
  targetType: 'all' | 'specific';
  targetEmployeeId?: string;
  targetEmployeeName?: string;
  createdAt: string;
  createdBy: string;
}
