import { GoogleAuthProvider, reauthenticateWithPopup, signInWithPopup } from 'firebase/auth';
import { addDays, format, parseISO } from 'date-fns';
import { auth } from './firebase';
import { Employee, PartyDetails } from '../types';
import { buildPrivacySafeCalendarDescription, getAssignedEmployeesWithEmail } from './googleCalendarHelper';

export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
];

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

// Strictly in-memory token cache (never stored in localStorage or sessionStorage)
let cachedCalendarAccessToken: string | null = null;
let cachedCalendarTokenExpiresAt = 0;

export class CalendarAuthError extends Error {
  code: 'NOT_CONNECTED' | 'SESSION_EXPIRED' | 'AUTH_CANCELLED' | 'MISSING_AUTH';
  constructor(code: CalendarAuthError['code'], message: string) {
    super(message);
    this.name = 'CalendarAuthError';
    this.code = code;
  }
}

export interface CalendarSyncResult {
  eventId: string;
  htmlLink: string;
  syncedAt: string;
}

export function hasCalendarAccessToken(): boolean {
  if (!cachedCalendarAccessToken) return false;
  if (cachedCalendarTokenExpiresAt > 0 && Date.now() >= cachedCalendarTokenExpiresAt) {
    cachedCalendarAccessToken = null;
    cachedCalendarTokenExpiresAt = 0;
    return false;
  }
  return true;
}

export function clearCalendarAccessToken(): void {
  cachedCalendarAccessToken = null;
  cachedCalendarTokenExpiresAt = 0;
}

/**
 * Prompts the currently signed-in admin to grant Google Calendar access via popup.
 * Uses a dedicated GoogleAuthProvider so non-admin staff are never prompted on regular login.
 */
export async function connectGoogleCalendar(): Promise<string> {
  if (!auth) {
    throw new CalendarAuthError('MISSING_AUTH', 'Autenticação do Firebase não está configurada.');
  }

  const provider = new GoogleAuthProvider();
  GOOGLE_CALENDAR_SCOPES.forEach(scope => provider.addScope(scope));
  provider.setCustomParameters({
    prompt: 'consent',
    ...(auth.currentUser?.email ? { login_hint: auth.currentUser.email } : {}),
  });

  try {
    const result = auth.currentUser
      ? await reauthenticateWithPopup(auth.currentUser, provider)
      : await signInWithPopup(auth, provider);

    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    if (!accessToken) {
      throw new CalendarAuthError(
        'AUTH_CANCELLED',
        'Não foi possível obter a permissão do Google Agenda. Tente novamente.'
      );
    }

    cachedCalendarAccessToken = accessToken;
    // Standard Google OAuth access tokens expire after ~3600s; refresh slightly early
    cachedCalendarTokenExpiresAt = Date.now() + 55 * 60 * 1000;
    return accessToken;
  } catch (err: any) {
    if (err instanceof CalendarAuthError) throw err;
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new CalendarAuthError('AUTH_CANCELLED', 'Autorização cancelada pelo usuário.');
    }
    if (code === 'auth/user-mismatch') {
      throw new CalendarAuthError(
        'AUTH_CANCELLED',
        'Selecione a mesma conta Google usada para entrar no app.'
      );
    }
    throw new CalendarAuthError(
      'AUTH_CANCELLED',
      'Não foi possível conectar ao Google Agenda. Verifique se pop-ups estão permitidos.'
    );
  }
}

function getValidAccessToken(): string {
  if (!hasCalendarAccessToken() || !cachedCalendarAccessToken) {
    throw new CalendarAuthError(
      'NOT_CONNECTED',
      'Conecte sua conta Google Agenda para sincronizar automaticamente.'
    );
  }
  return cachedCalendarAccessToken;
}

function parseTimeParts(timeStr?: string, fallbackHours = 14, fallbackMinutes = 0): { hours: number; minutes: number } {
  if (!timeStr) return { hours: fallbackHours, minutes: fallbackMinutes };
  const match = timeStr.match(/(\d{1,2})[h:]?(\d{0,2})/i);
  if (!match) return { hours: fallbackHours, minutes: fallbackMinutes };
  const hours = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const minutes = Math.min(59, Math.max(0, parseInt(match[2] || '0', 10)));
  return { hours, minutes };
}

function formatIsoLocalDateTime(dateStr: string, hours: number, minutes: number): string {
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  return `${dateStr}T${hh}:${mm}:00`;
}

/**
 * Builds the Google Calendar API v3 Event payload.
 * Strictly excludes financial values, saleDate, installments, CPF/RG, contractor phone, and contractor email.
 */
function buildGoogleCalendarApiPayload(party: PartyDetails, assignedEmployees: Employee[] = []) {
  const startParts = parseTimeParts(party.time, 14, 0);
  const startMinutesTotal = startParts.hours * 60 + startParts.minutes;

  let endDateStr = party.date;
  let endParts: { hours: number; minutes: number };

  if (party.endTime && party.endTime.trim()) {
    endParts = parseTimeParts(party.endTime, (startParts.hours + 4) % 24, startParts.minutes);
    const endMinutesTotal = endParts.hours * 60 + endParts.minutes;
    if (endMinutesTotal <= startMinutesTotal) {
      try {
        endDateStr = format(addDays(parseISO(party.date), 1), 'yyyy-MM-dd');
      } catch {
        endDateStr = party.date;
      }
    }
  } else {
    const endTotal = startMinutesTotal + 4 * 60;
    const extraDay = endTotal >= 24 * 60;
    endParts = {
      hours: Math.floor((endTotal % (24 * 60)) / 60),
      minutes: endTotal % 60,
    };
    if (extraDay) {
      try {
        endDateStr = format(addDays(parseISO(party.date), 1), 'yyyy-MM-dd');
      } catch {
        endDateStr = party.date;
      }
    }
  }

  // Only invite assigned employees with valid emails (NEVER contractor email)
  const attendeesMap = new Map<string, { email: string; displayName?: string }>();
  getAssignedEmployeesWithEmail(assignedEmployees).forEach(emp => {
    const cleanEmail = emp.email!.trim().toLowerCase();
    if (!attendeesMap.has(cleanEmail)) {
      attendeesMap.set(cleanEmail, {
        email: cleanEmail,
        displayName: emp.artisticName || emp.name,
      });
    }
  });

  const payload: Record<string, any> = {
    summary: `🎉 Festa: ${party.name || 'Evento Liga Positiva'}`,
    location: party.location || 'CCSP - São Paulo',
    description: buildPrivacySafeCalendarDescription(party, assignedEmployees),
    start: {
      dateTime: formatIsoLocalDateTime(party.date, startParts.hours, startParts.minutes),
      timeZone: DEFAULT_TIMEZONE,
    },
    end: {
      dateTime: formatIsoLocalDateTime(endDateStr, endParts.hours, endParts.minutes),
      timeZone: DEFAULT_TIMEZONE,
    },
  };

  if (attendeesMap.size > 0) {
    payload.attendees = Array.from(attendeesMap.values());
  }

  return payload;
}

/**
 * Creates or updates a party event in the authenticated admin's primary Google Calendar.
 * If an existing synced event was removed externally (404/410), recreates it cleanly.
 */
export async function upsertPartyInGoogleCalendar(
  party: PartyDetails,
  assignedEmployees: Employee[] = []
): Promise<CalendarSyncResult> {
  const token = getValidAccessToken();
  const payload = buildGoogleCalendarApiPayload(party, assignedEmployees);
  const existingId = party.googleCalendarEventId?.trim();

  const doRequest = async (method: 'POST' | 'PATCH', eventId?: string) => {
    const path = eventId
      ? `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=all`
      : `${CALENDAR_API_BASE}/calendars/primary/events?sendUpdates=all`;

    return fetch(path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  };

  let res = existingId
    ? await doRequest('PATCH', existingId)
    : await doRequest('POST');

  // If the event was manually deleted from Google Calendar, recreate it
  if (existingId && (res.status === 404 || res.status === 410)) {
    res = await doRequest('POST');
  }

  if (res.status === 401) {
    clearCalendarAccessToken();
    throw new CalendarAuthError(
      'SESSION_EXPIRED',
      'Sua sessão do Google Agenda expirou. Reconecte para continuar sincronizando.'
    );
  }

  if (!res.ok) {
    let errMsg = `Erro ao sincronizar com Google Agenda (${res.status}).`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) errMsg = errBody.error.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }

  const created = await res.json();
  return {
    eventId: created.id,
    htmlLink: created.htmlLink || '',
    syncedAt: new Date().toISOString(),
  };
}

/**
 * Deletes a previously synced party event from the authenticated admin's primary Google Calendar.
 */
export async function deletePartyFromGoogleCalendar(eventId: string): Promise<void> {
  if (!eventId || !eventId.trim()) return;
  const token = getValidAccessToken();

  const res = await fetch(
    `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId.trim())}?sendUpdates=all`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (res.status === 401) {
    clearCalendarAccessToken();
    throw new CalendarAuthError(
      'SESSION_EXPIRED',
      'Sua sessão do Google Agenda expirou. Reconecte para excluir o evento da agenda.'
    );
  }

  // Already deleted or gone is fine
  if (res.status === 404 || res.status === 410) {
    return;
  }

  if (!res.ok) {
    let errMsg = `Erro ao remover evento do Google Agenda (${res.status}).`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) errMsg = errBody.error.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }
}
