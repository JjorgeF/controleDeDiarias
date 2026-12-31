import { addDays, differenceInCalendarDays, format, parseISO, startOfDay, subDays } from 'date-fns';
import { PartyDetails, RetentionFollowUpRecord, RetentionFollowUpStatus } from '../types';

export interface ReturningClientCandidate {
  followupKey: string; // e.g. "2027_partyKey" (automatically resets next year)
  sourceParty: PartyDetails;
  projectedDate: string; // YYYY-MM-DD (upcoming anniversary occurrence)
  daysUntil: number; // >= 0 && <= windowDays
  yearsSinceLast: number;
  projectedAge?: number;
  status: RetentionFollowUpStatus;
  updatedAt?: string;
  updatedBy?: string;
  prefillData: Partial<PartyDetails>;
}

const normalizeText = (val?: string): string =>
  (val || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

const normalizePhoneDigits = (val?: string): string => {
  const digits = (val || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits : '';
};

const normalizeDocument = (val?: string): string => {
  const clean = (val || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return clean.length >= 6 ? clean : '';
};

const buildIdentityKeys = (party: PartyDetails): string[] => {
  const keys: string[] = [];
  const phone = normalizePhoneDigits(party.contractorPhone);
  const doc = normalizeDocument(party.contractorDocument);
  const birthday = normalizeText(party.birthdayPersonName);
  const mother = normalizeText(party.motherName);
  const contractor = normalizeText(party.contractorName);
  const owner = mother || contractor;
  const partyName = normalizeText(party.name);

  if (phone) keys.push(`phone:${phone}`);
  if (doc) keys.push(`doc:${doc}`);
  if (birthday && owner) keys.push(`bday_owner:${birthday}|${owner}`);
  if (birthday && phone) keys.push(`bday_phone:${birthday}|${phone}`);
  if (!phone && !doc && owner && partyName) keys.push(`owner_name:${owner}|${partyName}`);
  if (!phone && !doc && !owner && partyName) keys.push(`name:${partyName}`);

  return keys;
};

const projectNextAnniversaryDate = (pastDateStr: string, today: Date): Date | null => {
  let past: Date;
  try {
    past = startOfDay(parseISO(pastDateStr));
    if (isNaN(past.getTime())) return null;
  } catch {
    return null;
  }

  const month = past.getMonth();
  const day = past.getDate();

  const buildDateInYear = (year: number) => {
    // Handle Feb 29 gracefully on non-leap years -> Feb 28
    const candidate = new Date(year, month, day, 0, 0, 0, 0);
    if (candidate.getMonth() !== month) {
      return new Date(year, month, 28, 0, 0, 0, 0);
    }
    return candidate;
  };

  const thisYearCandidate = buildDateInYear(today.getFullYear());
  if (thisYearCandidate >= today) {
    return thisYearCandidate;
  }
  return buildDateInYear(today.getFullYear() + 1);
};

const buildPrefillForReturningParty = (
  source: PartyDetails,
  projectedDate: string,
  projectedAge?: number
): Partial<PartyDetails> => {
  const newName = source.birthdayPersonName
    ? `Aniversário de ${projectedAge ? `${projectedAge} anos - ` : ''}${source.birthdayPersonName}`
    : source.name;

  return {
    date: projectedDate,
    name: newName,
    time: source.time || '14:00',
    endTime: source.endTime || '18:00',
    setupTime: source.setupTime || '13:30',
    location: source.location || '',
    eventType: source.eventType || 'Aniversário Infantil',
    birthdayPersonName: source.birthdayPersonName || '',
    birthdayPersonAge: projectedAge !== undefined ? projectedAge : source.birthdayPersonAge,
    childrenCount: source.childrenCount,
    motherName: source.motherName || '',
    contractorName: source.contractorName || '',
    contractorDocument: source.contractorDocument || '',
    contractorPhone: source.contractorPhone || '',
    contractorEmail: source.contractorEmail || '',
    services: source.services && source.services.length > 0 ? [...source.services] : ['Recreação Completa'],
    saleDate: format(new Date(), 'yyyy-MM-dd'),
    installments: [],
    theme: '',
    contractorNotes: '',
    assignedEmployeeIds: []
  };
};

/**
 * Finds past parties whose anniversary date falls within the next `windowDays`
 * and whose client has NOT already booked another party around that projected date.
 */
export function findReturningPartyCandidates(
  allParties: PartyDetails[],
  followUps: Record<string, RetentionFollowUpRecord> = {},
  windowDays: number = 60,
  eventTypeFilter: 'all' | 'birthdays' = 'all',
  referenceDate: Date = new Date()
): ReturningClientCandidate[] {
  const today = startOfDay(referenceDate);

  // Only consider parties with meaningful history (strictly in the past)
  const pastParties = allParties.filter(p => {
    if (!p.date) return false;
    try {
      const pDate = startOfDay(parseISO(p.date));
      if (isNaN(pDate.getTime())) return false;
      // Must be from a previous cycle (at least ~6 months ago)
      return differenceInCalendarDays(today, pDate) >= 180;
    } catch {
      return false;
    }
  });

  // Deduplicate past parties by identity, keeping the most recent one per client/child
  const latestByIdentity = new Map<string, PartyDetails>();
  const sortedPastDesc = [...pastParties].sort((a, b) => b.date.localeCompare(a.date));

  sortedPastDesc.forEach(party => {
    if (eventTypeFilter === 'birthdays') {
      const isBirthday =
        (party.eventType || '').toLowerCase().includes('anivers') ||
        Boolean((party.birthdayPersonName || '').trim());
      if (!isBirthday) return;
    }

    const keys = buildIdentityKeys(party);
    const primaryKey = keys[0] || `party:${party.partyId || party.id}`;

    // Skip if any identity key already has a more recent past party tracked
    const alreadySeen = keys.some(k => latestByIdentity.has(k));
    if (alreadySeen) return;

    latestByIdentity.set(primaryKey, party);
    keys.forEach(k => {
      if (!latestByIdentity.has(k)) latestByIdentity.set(k, party);
    });
  });

  const uniqueLatestParties = Array.from(new Set(latestByIdentity.values()));
  const candidates: ReturningClientCandidate[] = [];

  uniqueLatestParties.forEach(sourceParty => {
    const projectedDateObj = projectNextAnniversaryDate(sourceParty.date, today);
    if (!projectedDateObj) return;

    const daysUntil = differenceInCalendarDays(projectedDateObj, today);
    if (daysUntil < 0 || daysUntil > windowDays) return;

    // Anti-false-positive: exclude if the same client already has a party scheduled near projected date
    const sourceIdentitySet = new Set(buildIdentityKeys(sourceParty));
    const windowStart = subDays(projectedDateObj, 90);
    const windowEnd = addDays(projectedDateObj, 90);

    const alreadyRebooked = allParties.some(other => {
      if (other.id === sourceParty.id || !other.date) return false;
      try {
        const oDate = startOfDay(parseISO(other.date));
        if (isNaN(oDate.getTime())) return false;
        if (oDate < windowStart || oDate > windowEnd) return false;
        const otherKeys = buildIdentityKeys(other);
        return otherKeys.some(k => sourceIdentitySet.has(k));
      } catch {
        return false;
      }
    });

    if (alreadyRebooked) return;

    const pastYear = parseISO(sourceParty.date).getFullYear();
    const projectedYear = projectedDateObj.getFullYear();
    const yearsSinceLast = Math.max(1, projectedYear - pastYear);

    const parsedAge =
      sourceParty.birthdayPersonAge !== undefined && sourceParty.birthdayPersonAge !== ''
        ? parseInt(String(sourceParty.birthdayPersonAge), 10)
        : NaN;
    const projectedAge = Number.isFinite(parsedAge) && parsedAge >= 0 ? parsedAge + yearsSinceLast : undefined;

    const projectedDate = format(projectedDateObj, 'yyyy-MM-dd');
    const sourceKey = `${sourceParty.partyId || sourceParty.id}`;
    const followupKey = `${projectedYear}_${sourceKey}`.replace(/[./#$[\]]/g, '_');
    const record = followUps[followupKey];

    candidates.push({
      followupKey,
      sourceParty,
      projectedDate,
      daysUntil,
      yearsSinceLast,
      projectedAge,
      status: record?.status || 'pending',
      updatedAt: record?.updatedAt,
      updatedBy: record?.updatedBy,
      prefillData: buildPrefillForReturningParty(sourceParty, projectedDate, projectedAge)
    });
  });

  // Sort by soonest anniversary date first
  return candidates.sort((a, b) => a.daysUntil - b.daysUntil);
}

/**
 * Generates a warm, personalized WhatsApp re-engagement link (never includes old price or CPF/RG).
 */
export function buildRetentionWhatsAppMessage(candidate: ReturningClientCandidate): string {
  const { sourceParty, projectedAge } = candidate;
  const fullName = (sourceParty.motherName || sourceParty.contractorName || '').trim();
  const firstName = fullName ? fullName.split(' ')[0] : '';
  const greeting = firstName ? `Oi ${firstName}!` : 'Olá!';

  const birthdayName = (sourceParty.birthdayPersonName || '').trim();
  const ageText = projectedAge ? ` de ${projectedAge} anos` : '';
  const servicesList = sourceParty.services && sourceParty.services.length > 0
    ? sourceParty.services.slice(0, 3).join(', ')
    : '';

  if (birthdayName) {
    return `${greeting} Tudo bem? Passando para lembrar que o aniversário${ageText} de ${birthdayName} já está chegando! Ano passado tivemos uma festa muito especial com vocês${servicesList ? ` (${servicesList})` : ''} e adoraríamos fazer parte desse momento de novo este ano. Quer já reservar a data com a Liga Positiva?`;
  }

  return `${greeting} Tudo bem? Perto dessa época no ano passado realizamos o evento "${sourceParty.name}" com vocês${servicesList ? ` (${servicesList})` : ''} e foi incrível! Estamos passando para saber se já estão planejando a edição deste ano para garantirmos a data com a Liga Positiva.`;
}
