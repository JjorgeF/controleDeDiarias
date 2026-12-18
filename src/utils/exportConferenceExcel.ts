import * as XLSX from 'xlsx';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DayConfig, Employee, WorkDay } from '../types';
import { getWorkDayLevel, getWorkDayPayAmount, isColoniaCcspWorkDay } from '../lib/utils';

interface ExportConferenceParams {
  employees: Employee[];
  dayConfigs?: Record<string, DayConfig>;
  yearFilter?: string; // 'all' or 'YYYY'
}

function getEffectiveDayConfig(
  dateStr: string,
  employees: Employee[],
  dayConfigs: Record<string, DayConfig>
) {
  const config = dayConfigs?.[dateStr];
  if (config) {
    return {
      isCommon: !!config.isCommon,
      isParty: !!config.isParty,
      parties: config.parties || []
    };
  }

  const hasCommonWorkers = employees.some(emp =>
    emp.workDays?.some(d => d.date === dateStr && d.type === 'common' && !d.isCancelled)
  );
  const hasPartyWorkers = employees.some(emp =>
    emp.workDays?.some(d => d.date === dateStr && d.type === 'party' && !d.isCancelled)
  );

  const hasPastAvailabilities = employees.some(emp =>
    emp.availabilities?.some(av => av === dateStr || av === `${dateStr}_common`)
  );
  const hasPastPartyAvailabilities = employees.some(emp =>
    emp.availabilities?.some(av => av.startsWith(`${dateStr}_party`))
  );

  if (hasCommonWorkers || hasPartyWorkers || hasPastAvailabilities || hasPastPartyAvailabilities) {
    return {
      isCommon: hasCommonWorkers || hasPastAvailabilities || (!hasPartyWorkers && !hasPastPartyAvailabilities),
      isParty: hasPartyWorkers || hasPastPartyAvailabilities,
      parties: []
    };
  }

  return { isCommon: false, isParty: false, parties: [] };
}

function formatDateBr(dateStr: string): string {
  try {
    return format(parseISO(`${dateStr}T12:00:00`), 'dd/MM/yyyy');
  } catch {
    return dateStr;
  }
}

function formatMonthLabel(monthKey: string): string {
  try {
    const raw = format(parseISO(`${monthKey}-01T12:00:00`), 'MMM/yyyy', { locale: ptBR });
    return raw.charAt(0).toUpperCase() + raw.slice(1).replace('.', '');
  } catch {
    return monthKey;
  }
}

function buildWorksheet(rows: Record<string, any>[], emptyHeaders: string[]): XLSX.WorkSheet {
  const safeRows = rows.length > 0
    ? rows
    : [emptyHeaders.reduce<Record<string, string>>((acc, h) => ({ ...acc, [h]: '' }), {})];

  const worksheet = XLSX.utils.json_to_sheet(safeRows);

  const keys = Object.keys(safeRows[0] || {});
  const colWidths = keys.map(key => {
    const maxCellLen = rows.reduce((max, row) => {
      const val = row[key] !== undefined && row[key] !== null ? String(row[key]) : '';
      return Math.max(max, val.length);
    }, key.length);
    return { wch: Math.min(Math.max(maxCellLen + 3, 10), 46) };
  });

  worksheet['!cols'] = colWidths;
  if (worksheet['!ref'] && rows.length > 0) {
    worksheet['!autofilter'] = { ref: worksheet['!ref'] };
  }

  return worksheet;
}

export function getAvailableConferenceYears(
  employees: Employee[],
  dayConfigs: Record<string, DayConfig> = {}
): string[] {
  const years = new Set<string>();

  employees.forEach(emp => {
    (emp.availabilities || []).forEach(av => {
      if (av.startsWith('login_') || av.startsWith('no_avail_')) return;
      const datePart = av.split('_')[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        years.add(datePart.slice(0, 4));
      }
    });
    (emp.workDays || []).forEach(wd => {
      if (wd.date && /^\d{4}-\d{2}-\d{2}$/.test(wd.date)) {
        years.add(wd.date.slice(0, 4));
      }
    });
  });

  Object.keys(dayConfigs || {}).forEach(dateStr => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      years.add(dateStr.slice(0, 4));
    }
  });

  return Array.from(years).sort((a, b) => b.localeCompare(a));
}

export function exportConferenceExcel({
  employees,
  dayConfigs = {},
  yearFilter = 'all'
}: ExportConferenceParams): { fileName: string; totalEmployees: number; totalAvailabilities: number; totalWorkDays: number } {
  const isAllYears = !yearFilter || yearFilter === 'all';
  const yearsSet = new Set<string>();
  const monthsSet = new Set<string>();

  interface EmployeeAuditSummary {
    employee: Employee;
    displayName: string;
    totalDisps: number;
    uniqueAvailDays: number;
    ccspDisps: number;
    partyDisps: number;
    inactiveDisps: number;
    confirmedDays: number;
    cancelledDays: number;
    manualDays: number;
    dispsByYear: Record<string, number>;
    confirmedByYear: Record<string, number>;
    dispsByMonth: Record<string, number>;
    confirmedByMonth: Record<string, number>;
  }

  const availDetailRows: Record<string, any>[] = [];
  const workDetailRows: Record<string, any>[] = [];

  const summaries: EmployeeAuditSummary[] = employees.map(emp => {
    const displayName = emp.artisticName || emp.name;
    let totalDisps = 0;
    let uniqueAvailDays = 0;
    let ccspDisps = 0;
    let partyDisps = 0;
    let inactiveDisps = 0;

    const dispsByYear: Record<string, number> = {};
    const confirmedByYear: Record<string, number> = {};
    const dispsByMonth: Record<string, number> = {};
    const confirmedByMonth: Record<string, number> = {};

    const validAvailStrings = (emp.availabilities || []).filter(str => {
      if (!str || str.startsWith('login_') || str.startsWith('no_avail_')) return false;
      const datePart = str.split('_')[0];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return false;
      return isAllYears || datePart.startsWith(`${yearFilter}-`);
    });

    const uniqueAvailDates = Array.from(new Set(validAvailStrings.map(s => s.split('_')[0]))).sort();

    const activeWorkDaysAll = (emp.workDays || []).filter(d => !d.isCancelled && d.date);

    uniqueAvailDates.forEach(dateStr => {
      const config = getEffectiveDayConfig(dateStr, employees, dayConfigs);
      const year = dateStr.slice(0, 4);
      const monthKey = dateStr.slice(0, 7);

      const hasCommon = validAvailStrings.some(s => s === dateStr || s === `${dateStr}_common`);
      const hasParty = validAvailStrings.some(s => s.startsWith(`${dateStr}_party`));

      let countedOnDate = false;

      if (hasCommon) {
        if (config.isCommon) {
          totalDisps++;
          ccspDisps++;
          countedOnDate = true;
          yearsSet.add(year);
          monthsSet.add(monthKey);
          dispsByYear[year] = (dispsByYear[year] || 0) + 1;
          dispsByMonth[monthKey] = (dispsByMonth[monthKey] || 0) + 1;

          const wasScheduled = activeWorkDaysAll.some(wd => wd.date === dateStr && wd.type === 'common');
          availDetailRows.push({
            'Colaborador': displayName,
            'Nome Completo': emp.name,
            'Nível': emp.level,
            'Ano': year,
            'Mês': formatMonthLabel(monthKey),
            'Data': formatDateBr(dateStr),
            'Data (ISO)': dateStr,
            'Tipo': 'CCSP',
            'Evento / Detalhe': 'Brinquedoteca CCSP',
            'Escalado nesse Turno?': wasScheduled ? 'Sim' : 'Não'
          });
        } else {
          inactiveDisps++;
        }
      }

      if (hasParty) {
        if (config.isParty) {
          totalDisps++;
          partyDisps++;
          countedOnDate = true;
          yearsSet.add(year);
          monthsSet.add(monthKey);
          dispsByYear[year] = (dispsByYear[year] || 0) + 1;
          dispsByMonth[monthKey] = (dispsByMonth[monthKey] || 0) + 1;

          const specificPartyIds = validAvailStrings
            .filter(s => s.startsWith(`${dateStr}_party_`))
            .map(s => s.replace(`${dateStr}_party_`, ''));

          const partyNames = specificPartyIds.length > 0
            ? specificPartyIds.map(pId => config.parties.find(p => p.id === pId)?.name || 'Festa/Evento')
            : [config.parties.length > 0 ? config.parties.map(p => p.name).join(', ') : 'Festa/Evento'];

          const wasScheduled = activeWorkDaysAll.some(wd => wd.date === dateStr && wd.type === 'party');
          availDetailRows.push({
            'Colaborador': displayName,
            'Nome Completo': emp.name,
            'Nível': emp.level,
            'Ano': year,
            'Mês': formatMonthLabel(monthKey),
            'Data': formatDateBr(dateStr),
            'Data (ISO)': dateStr,
            'Tipo': 'Festa / Evento',
            'Evento / Detalhe': Array.from(new Set(partyNames)).join(' | '),
            'Escalado nesse Turno?': wasScheduled ? 'Sim' : 'Não'
          });
        } else {
          inactiveDisps++;
        }
      }

      if (countedOnDate) {
        uniqueAvailDays++;
      }
    });

    const filteredWorkDays = (emp.workDays || [])
      .filter(wd => {
        if (!wd.date || !/^\d{4}-\d{2}-\d{2}$/.test(wd.date)) return false;
        return isAllYears || wd.date.startsWith(`${yearFilter}-`);
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    let confirmedDays = 0;
    let cancelledDays = 0;
    let manualDays = 0;

    filteredWorkDays.forEach((wd: WorkDay) => {
      const year = wd.date.slice(0, 4);
      const monthKey = wd.date.slice(0, 7);
      yearsSet.add(year);
      monthsSet.add(monthKey);

      const isCancelled = !!wd.isCancelled;
      const isCountedCancel = isCancelled && !wd.cancellationIgnored;
      if (isCancelled) {
        if (isCountedCancel) cancelledDays++;
      } else {
        confirmedDays++;
        confirmedByYear[year] = (confirmedByYear[year] || 0) + 1;
        confirmedByMonth[monthKey] = (confirmedByMonth[monthKey] || 0) + 1;
        if (wd.isManualAssignment) manualDays++;
      }

      const activityLabel = wd.type === 'common'
        ? 'CCSP'
        : isColoniaCcspWorkDay(wd)
          ? (wd.partyName || 'Colônia CCSP')
          : (wd.partyName ? `Festa: ${wd.partyName}` : 'Festa');

      const statusLabel = !isCancelled
        ? 'Confirmada'
        : wd.cancellationIgnored
          ? 'Cancelamento Ignorado'
          : wd.cancelledByAdmin
            ? 'Falta / Cancelado (Admin)'
            : 'Cancelado pelo Colaborador';

      const customPayLabel = wd.isReducedHours
        ? 'Sim (Reduzido)'
        : wd.isCustomPay
          ? 'Sim (Valor Combinado)'
          : wd.isOvernight
            ? 'Sim (Pernoite)'
            : 'Não';

      workDetailRows.push({
        'Colaborador': displayName,
        'Nome Completo': emp.name,
        'Nível na Diária': getWorkDayLevel(wd, emp),
        'Ano': year,
        'Mês': formatMonthLabel(monthKey),
        'Data': formatDateBr(wd.date),
        'Data (ISO)': wd.date,
        'Atividade': activityLabel,
        'Turno / Horário': wd.shift || '-',
        'Turno Personalizado?': wd.isCustomShift ? 'Sim' : 'Não',
        'Pagamento Personalizado?': customPayLabel,
        'Status': statusLabel,
        'Escala Manual?': wd.isManualAssignment ? 'Sim' : 'Não',
        'Motivo Cancelamento': wd.cancellationReason || wd.reversionReason || '',
        'Valor (R$)': isCancelled ? 0 : Number(getWorkDayPayAmount(wd, emp).toFixed(2))
      });
    });

    return {
      employee: emp,
      displayName,
      totalDisps,
      uniqueAvailDays,
      ccspDisps,
      partyDisps,
      inactiveDisps,
      confirmedDays,
      cancelledDays,
      manualDays,
      dispsByYear,
      confirmedByYear,
      dispsByMonth,
      confirmedByMonth
    };
  });

  // Sort by Total Disponibilidades descending (same tie-breaking pattern as Ranking de Dedicação)
  summaries.sort((a, b) =>
    b.totalDisps - a.totalDisps ||
    b.uniqueAvailDays - a.uniqueAvailDays ||
    b.confirmedDays - a.confirmedDays ||
    a.displayName.localeCompare(b.displayName, 'pt-BR', { sensitivity: 'base' })
  );

  const sortedYears = Array.from(yearsSet).sort();
  const sortedMonths = Array.from(monthsSet).sort();

  // Sheet 1: Ranking Geral e Anual
  const rankingRows = summaries.map((s, idx) => {
    const aproveitamentoPct = s.totalDisps > 0
      ? Number(((s.confirmedDays / s.totalDisps) * 100).toFixed(1))
      : 0;

    const baseRow: Record<string, any> = {
      'Posição': idx + 1,
      'Nome Artístico': s.displayName,
      'Nome Completo': s.employee.name,
      'Nível': s.employee.level,
      'Status': s.employee.status === 'inactive' ? 'Inativo' : 'Ativo',
      'Disp. Totais (Sistema)': s.totalDisps,
      'Dias Únicos Disponíveis': s.uniqueAvailDays,
      'Disp. CCSP': s.ccspDisps,
      'Disp. Festa / Evento': s.partyDisps,
      'Disp. Inativas (Dia Fechado)': s.inactiveDisps,
      'Dias Agendados': s.confirmedDays,
      'Escalas Manuais (sem disp.)': s.manualDays,
      'Desistências / Faltas': s.cancelledDays,
      'Aproveitamento (%)': aproveitamentoPct
    };

    if (isAllYears) {
      sortedYears.forEach(yr => {
        baseRow[`${yr} - Disps`] = s.dispsByYear[yr] || 0;
        baseRow[`${yr} - Agendados`] = s.confirmedByYear[yr] || 0;
      });
    }

    return baseRow;
  });

  // Sheet 2: Resumo Mês a Mês
  const monthlyMatrixRows = summaries.map((s, idx) => {
    const row: Record<string, any> = {
      'Posição': idx + 1,
      'Nome Artístico': s.displayName,
      'Nível': s.employee.level,
      'Total Disps': s.totalDisps,
      'Total Agendados': s.confirmedDays
    };

    sortedMonths.forEach(mKey => {
      const mLabel = formatMonthLabel(mKey);
      row[`${mLabel} (Disps)`] = s.dispsByMonth[mKey] || 0;
      row[`${mLabel} (Agend.)`] = s.confirmedByMonth[mKey] || 0;
    });

    return row;
  });

  // Sort detail sheets cleanly by employee name then ISO date
  availDetailRows.sort((a, b) =>
    String(a['Colaborador']).localeCompare(String(b['Colaborador']), 'pt-BR', { sensitivity: 'base' }) ||
    String(a['Data (ISO)']).localeCompare(String(b['Data (ISO)']))
  );

  workDetailRows.sort((a, b) =>
    String(a['Colaborador']).localeCompare(String(b['Colaborador']), 'pt-BR', { sensitivity: 'base' }) ||
    String(a['Data (ISO)']).localeCompare(String(b['Data (ISO)']))
  );

  const workbook = XLSX.utils.book_new();

  const sheet1 = buildWorksheet(rankingRows, [
    'Posição',
    'Nome Artístico',
    'Nome Completo',
    'Nível',
    'Status',
    'Disp. Totais (Sistema)',
    'Dias Únicos Disponíveis',
    'Disp. CCSP',
    'Disp. Festa / Evento',
    'Disp. Inativas (Dia Fechado)',
    'Dias Agendados',
    'Escalas Manuais (sem disp.)',
    'Desistências / Faltas',
    'Aproveitamento (%)'
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet1, isAllYears ? 'Ranking Geral e Anual' : `Ranking ${yearFilter}`);

  const sheet2 = buildWorksheet(monthlyMatrixRows, [
    'Posição',
    'Nome Artístico',
    'Nível',
    'Total Disps',
    'Total Agendados'
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet2, 'Resumo Mês a Mês');

  const sheet3 = buildWorksheet(availDetailRows, [
    'Colaborador',
    'Nome Completo',
    'Nível',
    'Ano',
    'Mês',
    'Data',
    'Data (ISO)',
    'Tipo',
    'Evento / Detalhe',
    'Escalado nesse Turno?'
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet3, 'Detalhe Disponibilidades');

  const sheet4 = buildWorksheet(workDetailRows, [
    'Colaborador',
    'Nome Completo',
    'Nível na Diária',
    'Ano',
    'Mês',
    'Data',
    'Data (ISO)',
    'Atividade',
    'Turno / Horário',
    'Turno Personalizado?',
    'Pagamento Personalizado?',
    'Status',
    'Escala Manual?',
    'Motivo Cancelamento',
    'Valor (R$)'
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet4, 'Detalhe Escalas');

  const todayTag = format(new Date(), 'yyyy-MM-dd');
  const scopeTag = isAllYears ? 'Geral_Desde_Inicio' : `Ano_${yearFilter}`;
  const fileName = `Conferencia_LigaPositiva_${scopeTag}_${todayTag}.xlsx`;

  XLSX.writeFile(workbook, fileName);

  return {
    fileName,
    totalEmployees: summaries.length,
    totalAvailabilities: availDetailRows.length,
    totalWorkDays: workDetailRows.length
  };
}
