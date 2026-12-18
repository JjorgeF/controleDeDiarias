import React, { useState, useRef, useEffect } from 'react';
import { parseISO, isSunday } from 'date-fns';
import { Clock, ChevronDown, Check, Sun, CalendarDays, ShieldCheck, Sparkles, SlidersHorizontal } from 'lucide-react';
import { cn, formatCurrency, formatCustomShiftLabel, CustomShiftDetails } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export interface ShiftOption {
  value: string;
  label: string;
  category: string;
  time?: string;
}

export const STANDARD_SHIFTS: ShiftOption[] = [
  { label: 'Definir Horário', time: 'A definir', value: 'Definir Horário', category: 'Turnos CCSP' },
  { label: 'Brinquedoteca 1', time: '9h às 18h', value: 'Brinquedoteca 1 (9h - 18h)', category: 'Turnos CCSP' },
  { label: 'Brinquedoteca 2', time: '11h às 20h', value: 'Brinquedoteca 2 (11h - 20h)', category: 'Turnos CCSP' },
  { label: '5 a 10 anos', time: '13h às 21h', value: '5 a 10 anos (13h - 21h)', category: 'Turnos CCSP' },
  { label: '+11 anos', time: '13h30 às 21h30', value: '+11 anos (13h30 - 21h30)', category: 'Turnos CCSP' },
];

export const SUNDAY_SHIFTS: ShiftOption[] = [
  { label: 'Definir Horário', time: 'A definir', value: 'Definir Horário', category: 'Domingo' },
  { label: 'Brinquedoteca', time: '9h às 18h', value: 'Brinquedoteca (9h - 18h)', category: 'Domingo' },
  { label: '5 a 10 anos', time: '10h às 18h', value: '5 a 10 anos (10h - 18h)', category: 'Domingo' },
  { label: '+11 anos', time: '10h às 18h', value: '+11 anos (10h - 18h)', category: 'Domingo' },
];

export const REVEILLON_SHIFTS: ShiftOption[] = [
  { label: 'Réveillon Dia', time: '9h às 18h', value: 'Réveillon Dia (9h - 18h)', category: 'Turnos Réveillon' },
  { label: 'Réveillon Virada', time: '20h às 4h', value: 'Réveillon Virada (20h - 4h)', category: 'Turnos Réveillon' },
  { label: 'Ano Novo', time: '10h às 18h', value: 'Ano Novo (10h - 18h)', category: 'Turnos Réveillon' },
];

export const LEGACY_SHIFTS: ShiftOption[] = [
  { label: 'Turno Antigo', time: '11h - 21h00', value: '11h - 21h00', category: 'Anteriores' },
  { label: 'Turno Antigo', time: '13h30 - 21h30', value: '13h30 - 21h30', category: 'Anteriores' },
  { label: 'Externo Antigo', time: '10h às 18h', value: 'Externo (10h - 18h)', category: 'Anteriores' },
];

interface ShiftSelectorProps {
  currentShift?: string;
  dateStr?: string;
  onChange: (newShift: string, customDetails?: CustomShiftDetails) => void;
  className?: string;
  isCustomShift?: boolean;
  customShiftName?: string;
  customShiftTime?: string;
  customShiftPay?: number;
  standardDailyRate?: number;
}

export default function ShiftSelector({
  currentShift = 'Definir Horário',
  dateStr,
  onChange,
  className,
  isCustomShift = false,
  customShiftName = '',
  customShiftTime = '',
  customShiftPay,
  standardDailyRate,
}: ShiftSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [draftShiftName, setDraftShiftName] = useState(customShiftName);
  const [draftShiftTime, setDraftShiftTime] = useState(customShiftTime);
  const [draftShiftPay, setDraftShiftPay] = useState(
    customShiftPay !== undefined ? String(customShiftPay) : ''
  );
  const [customError, setCustomError] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const customFormRef = useRef<HTMLDivElement>(null);

  const getCoordinationTime = (shiftStr?: string) => {
    if (!shiftStr) return '';
    const match = shiftStr.match(/coordena[çc][ãa]o\s*\(([^)]+)\)/i);
    return match ? match[1].trim() : '';
  };

  const isCoordination = (currentShift || '').toLowerCase().startsWith('coordena');
  const isPendingShift = !currentShift || currentShift === 'Definir Horário';
  const [coordTimeInput, setCoordTimeInput] = useState(() => getCoordinationTime(currentShift));

  useEffect(() => {
    setCoordTimeInput(getCoordinationTime(currentShift));
  }, [currentShift]);

  // Pre-fill custom editor when opening or when saved custom shift props change
  useEffect(() => {
    if (isOpen) {
      setDraftShiftName(customShiftName || '');
      setDraftShiftTime(customShiftTime || '');
      setDraftShiftPay(customShiftPay !== undefined ? String(customShiftPay) : '');
      setCustomError('');
      setShowCustomForm(isCustomShift);
    }
  }, [isOpen, isCustomShift, customShiftName, customShiftTime, customShiftPay]);

  useEffect(() => {
    if (showCustomForm && customFormRef.current) {
      customFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [showCustomForm]);

  const isSun = React.useMemo(() => {
    if (!dateStr) return false;
    try {
      return isSunday(parseISO(dateStr));
    } catch {
      return false;
    }
  }, [dateStr]);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow < 320) {
        setDropUp(true);
      } else {
        setDropUp(false);
      }
    }
    setIsOpen(!isOpen);
  };

  const isReveillonDate = Boolean(dateStr && (dateStr.endsWith('-12-31') || dateStr.endsWith('-01-01')));

  const allOptions = [...SUNDAY_SHIFTS, ...STANDARD_SHIFTS, ...REVEILLON_SHIFTS, ...LEGACY_SHIFTS];
  const selectedOption = isCoordination
    ? { label: 'Coordenação', time: getCoordinationTime(currentShift) || 'Horário opcional', value: currentShift }
    : !isCustomShift
      ? allOptions.find(opt => opt.value === currentShift)
      : undefined;

  const primaryGroup = isSun ? SUNDAY_SHIFTS : STANDARD_SHIFTS;
  const secondaryGroup = (isSun ? STANDARD_SHIFTS : SUNDAY_SHIFTS).filter(
    opt => !primaryGroup.some(p => p.value === opt.value)
  );

  const showLegacy = !isCustomShift && LEGACY_SHIFTS.some(s => s.value === currentShift);

  const handleSelect = (val: string) => {
    if (val === 'Coordenação') {
      const newShift = coordTimeInput.trim() ? `Coordenação (${coordTimeInput.trim()})` : 'Coordenação';
      onChange(newShift, { isCustomShift: false });
    } else {
      setShowCustomForm(false);
      onChange(val, { isCustomShift: false });
      setIsOpen(false);
    }
  };

  const handleApplyCustomShift = () => {
    const cleanName = draftShiftName.trim();
    const cleanTime = draftShiftTime.trim();
    const rawPay = draftShiftPay.trim().replace(',', '.');

    if (!cleanName && !cleanTime && !rawPay) {
      setCustomError('Preencha ao menos o turno, o horário ou o valor.');
      return;
    }

    let applyCustomPay = false;
    let parsedPay: number | undefined;

    if (rawPay !== '') {
      const num = Number(rawPay);
      if (Number.isNaN(num) || num < 0) {
        setCustomError('Informe um valor válido em R$ (0 ou maior).');
        return;
      }
      applyCustomPay = true;
      parsedPay = num;
    }

    const formattedLabel = formatCustomShiftLabel(cleanName, cleanTime);

    setCustomError('');
    onChange(formattedLabel, {
      isCustomShift: true,
      shiftName: cleanName || undefined,
      shiftTime: cleanTime || undefined,
      applyCustomPay,
      customPay: parsedPay,
    });
    setIsOpen(false);
  };

  const getDisplayText = () => {
    if (isCustomShift) return currentShift || 'Personalizado';
    if (isCoordination) return currentShift;
    if (isPendingShift) return 'Definir Horário';
    if (!selectedOption) return currentShift;
    if (selectedOption.value === 'Definir Horário') return 'Definir Horário';
    return `${selectedOption.label} (${selectedOption.time})`;
  };

  return (
    <div ref={containerRef} className={cn("relative inline-block text-left", className)} onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleOpen}
        className={cn(
          "flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border shadow-sm",
          isOpen
            ? "bg-brand-primary text-slate-950 border-brand-primary ring-2 ring-brand-primary/20"
            : isCustomShift
              ? "bg-fuchsia-950/75 hover:bg-fuchsia-900/80 text-fuchsia-200 border-fuchsia-500/50"
              : isCoordination
                ? "bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-200 border-cyan-500/50"
                : isPendingShift
                  ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/40"
                  : "bg-brand-card/90 hover:bg-brand-card text-brand-text border-brand-border/80 hover:border-brand-primary/50"
        )}
        title={isCustomShift ? 'Turno personalizado pelo administrador' : undefined}
      >
        <div className="flex items-center gap-1.5 truncate max-w-[220px]">
          {isCustomShift ? (
            <SlidersHorizontal className={cn("w-3 h-3 shrink-0", isOpen ? "text-slate-950" : "text-fuchsia-300")} />
          ) : isCoordination ? (
            <ShieldCheck className={cn("w-3.5 h-3.5 shrink-0", isOpen ? "text-slate-950" : "text-cyan-300")} />
          ) : (
            <Clock className={cn("w-3 h-3 shrink-0", isOpen ? "text-slate-950" : isPendingShift ? "text-amber-400" : "text-brand-primary")} />
          )}
          <span className="truncate">
            {getDisplayText()}
          </span>
        </div>
        <ChevronDown className={cn("w-3 h-3 shrink-0 transition-transform duration-200", isOpen ? "rotate-180 text-slate-950" : "text-brand-muted")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: dropUp ? 4 : -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: dropUp ? 4 : -4 }}
            transition={{ duration: 0.15 }}
            className={cn(
              "absolute left-0 w-72 z-[100] bg-slate-950/95 backdrop-blur-2xl backdrop-saturate-150 border border-brand-primary/30 ring-1 ring-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden max-h-96 overflow-y-auto divide-y divide-white/10",
              dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
            )}
          >
            {/* Turnos Réveillon (highlighted first when 31/12 or 01/01) */}
            {isReveillonDate && (
              <div className="p-1.5 bg-amber-500/5">
                <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1 bg-amber-500/15 border border-amber-500/25 rounded-md mb-1.5">
                  <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                  Turnos Réveillon (Recomendado)
                </div>
                <div className="space-y-1">
                  {REVEILLON_SHIFTS.map((opt) => {
                    const isSelected = !isCustomShift && currentShift === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between transition-all",
                          isSelected
                            ? "bg-amber-400 text-slate-950 font-bold shadow-md ring-1 ring-amber-300"
                            : "text-brand-text hover:bg-amber-500/15 hover:text-amber-200"
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold">{opt.label}</span>
                          <span className={cn("text-[10px]", isSelected ? "text-slate-900/90 font-medium" : "text-brand-muted")}>
                            {opt.time}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Primary group */}
            <div className="p-1.5">
              <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-brand-primary flex items-center gap-1 bg-brand-primary/15 border border-brand-primary/20 backdrop-blur-md rounded-md mb-1.5">
                {isSun ? <Sun className="w-2.5 h-2.5 text-brand-primary" /> : <CalendarDays className="w-2.5 h-2.5 text-brand-primary" />}
                {isSun ? 'Domingo (Recomendado)' : 'Turnos CCSP Padrão'}
              </div>
              <div className="space-y-1">
                {primaryGroup.map((opt) => {
                  const isOptCoordination = opt.value === 'Coordenação';
                  const isSelected = !isCustomShift && (isOptCoordination ? isCoordination : currentShift === opt.value);
                  return (
                    <div key={opt.value} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between transition-all",
                          isSelected
                            ? isOptCoordination
                              ? "bg-cyan-500 text-slate-950 font-bold shadow-md ring-1 ring-cyan-300"
                              : "bg-brand-primary text-slate-950 font-bold shadow-md ring-1 ring-brand-primary/50"
                            : "text-brand-text hover:bg-white/10 hover:text-white"
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold flex items-center gap-1">
                            {isOptCoordination && <ShieldCheck className="w-3 h-3 text-cyan-900" />}
                            {opt.label}
                          </span>
                          <span className={cn("text-[10px]", isSelected ? "text-slate-900/90 font-medium" : "text-brand-muted")}>
                            {isOptCoordination && isCoordination && coordTimeInput ? `(${coordTimeInput})` : opt.time}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />}
                      </button>

                      {/* Optional Custom Time Editor for Coordination when selected */}
                      {isOptCoordination && isCoordination && (
                        <div className="px-2.5 py-1.5 bg-cyan-950/60 border border-cyan-500/40 rounded-lg space-y-1">
                          <div className="text-[10px] font-bold text-cyan-200 flex items-center justify-between">
                            <span>Horário (Opcional):</span>
                            {coordTimeInput && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCoordTimeInput('');
                                  onChange('Coordenação', { isCustomShift: false });
                                }}
                                className="text-[9px] text-cyan-300 hover:text-white underline"
                              >
                                Remover horário
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="ex: 14h às 16h"
                            value={coordTimeInput}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCoordTimeInput(val);
                              if (val.trim()) {
                                onChange(`Coordenação (${val.trim()})`, { isCustomShift: false });
                              } else {
                                onChange('Coordenação', { isCustomShift: false });
                              }
                            }}
                            className="w-full bg-slate-900 border border-cyan-500/50 rounded px-2 py-1 text-[11px] text-cyan-100 placeholder-slate-500 focus:outline-none focus:border-cyan-300 font-mono"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Secondary group */}
            <div className="p-1.5">
              <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-brand-primary flex items-center gap-1 bg-brand-primary/15 border border-brand-primary/20 backdrop-blur-md rounded-md mb-1.5">
                {isSun ? <CalendarDays className="w-2.5 h-2.5 text-brand-primary" /> : <Sun className="w-2.5 h-2.5 text-brand-primary" />}
                {isSun ? 'Outros Turnos Semanais' : 'Turnos de Domingo'}
              </div>
              <div className="space-y-1">
                {secondaryGroup.map((opt) => {
                  const isOptCoordination = opt.value === 'Coordenação';
                  const isSelected = !isCustomShift && (isOptCoordination ? isCoordination : currentShift === opt.value);
                  return (
                    <div key={opt.value} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between transition-all",
                          isSelected
                            ? isOptCoordination
                              ? "bg-cyan-500 text-slate-950 font-bold shadow-md ring-1 ring-cyan-300"
                              : "bg-brand-primary text-slate-950 font-bold shadow-md ring-1 ring-brand-primary/50"
                            : "text-brand-text hover:bg-white/10 hover:text-white"
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold flex items-center gap-1">
                            {isOptCoordination && <ShieldCheck className="w-3 h-3 text-cyan-900" />}
                            {opt.label}
                          </span>
                          <span className={cn("text-[10px]", isSelected ? "text-slate-900/90 font-medium" : "text-brand-muted")}>
                            {isOptCoordination && isCoordination && coordTimeInput ? `(${coordTimeInput})` : opt.time}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />}
                      </button>

                      {/* Optional Custom Time Editor for Coordination when selected */}
                      {isOptCoordination && isCoordination && (
                        <div className="px-2.5 py-1.5 bg-cyan-950/60 border border-cyan-500/40 rounded-lg space-y-1">
                          <div className="text-[10px] font-bold text-cyan-200 flex items-center justify-between">
                            <span>Horário (Opcional):</span>
                            {coordTimeInput && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCoordTimeInput('');
                                  onChange('Coordenação', { isCustomShift: false });
                                }}
                                className="text-[9px] text-cyan-300 hover:text-white underline"
                              >
                                Remover horário
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="ex: 14h às 16h"
                            value={coordTimeInput}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCoordTimeInput(val);
                              if (val.trim()) {
                                onChange(`Coordenação (${val.trim()})`, { isCustomShift: false });
                              } else {
                                onChange('Coordenação', { isCustomShift: false });
                              }
                            }}
                            className="w-full bg-slate-900 border border-cyan-500/50 rounded px-2 py-1 text-[11px] text-cyan-100 placeholder-slate-500 focus:outline-none focus:border-cyan-300 font-mono"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Turnos Réveillon when not 31/12 or 01/01 */}
            {!isReveillonDate && (
              <div className="p-1.5">
                <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1 bg-amber-500/15 border border-amber-500/20 rounded-md mb-1.5">
                  <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                  Turnos Réveillon / Fim de Ano
                </div>
                <div className="space-y-1">
                  {REVEILLON_SHIFTS.map((opt) => {
                    const isSelected = !isCustomShift && currentShift === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between transition-all",
                          isSelected
                            ? "bg-amber-400 text-slate-950 font-bold shadow-md ring-1 ring-amber-300"
                            : "text-brand-text hover:bg-amber-500/15 hover:text-amber-200"
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold">{opt.label}</span>
                          <span className={cn("text-[10px]", isSelected ? "text-slate-900/90 font-medium" : "text-brand-muted")}>
                            {opt.time}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Legacy group if selected */}
            {showLegacy && (
              <div className="p-1.5">
                <div className="px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-amber-400 bg-amber-500/10 rounded-md mb-1.5">
                  Horário Anterior
                </div>
                <div className="space-y-0.5">
                  {LEGACY_SHIFTS.filter(s => s.value === currentShift).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between bg-brand-primary text-slate-950 font-bold"
                    >
                      <span>{opt.value}</span>
                      <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Last option: Personalizado (Turno, Horário e Valor livres) */}
            <div ref={customFormRef} className="p-1.5 bg-fuchsia-500/[0.04]">
              <button
                type="button"
                onClick={() => {
                  setCustomError('');
                  setShowCustomForm(prev => !prev);
                }}
                className={cn(
                  "w-full text-left px-2.5 py-2 rounded-lg text-[11px] flex items-center justify-between transition-all",
                  isCustomShift || showCustomForm
                    ? "bg-fuchsia-500 text-slate-950 font-bold shadow-md ring-1 ring-fuchsia-300"
                    : "text-fuchsia-200 hover:bg-fuchsia-500/15 hover:text-white"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className={cn("w-3.5 h-3.5 shrink-0", (isCustomShift || showCustomForm) ? "text-slate-950" : "text-fuchsia-300")} />
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold">Personalizado</span>
                    <span className={cn("text-[10px] truncate", (isCustomShift || showCustomForm) ? "text-slate-900/90 font-medium" : "text-fuchsia-300/75")}>
                      {isCustomShift ? (currentShift || 'Turno, horário e valor livre') : 'Definir turno, horário e valor'}
                    </span>
                  </div>
                </div>
                {isCustomShift && <Check className="w-3.5 h-3.5 text-slate-950 shrink-0 ml-1" />}
              </button>

              {showCustomForm && (
                <div
                  className="mt-1.5 p-2.5 rounded-lg bg-slate-900/95 border border-fuchsia-500/35 space-y-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-fuchsia-200 mb-0.5">
                      Nome do Turno (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Oficina Especial, Apoio..."
                      value={draftShiftName}
                      onChange={(e) => {
                        setDraftShiftName(e.target.value);
                        if (customError) setCustomError('');
                      }}
                      className="w-full bg-slate-950 border border-fuchsia-500/35 rounded-md px-2 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-fuchsia-200 mb-0.5">
                      Horário (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 14h às 19h"
                      value={draftShiftTime}
                      onChange={(e) => {
                        setDraftShiftTime(e.target.value);
                        if (customError) setCustomError('');
                      }}
                      className="w-full bg-slate-950 border border-fuchsia-500/35 rounded-md px-2 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-fuchsia-200 mb-0.5">
                      Valor do Pagamento (R$) — opcional
                    </label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-fuchsia-300">R$</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder={
                          standardDailyRate !== undefined
                            ? `Padrão (${standardDailyRate.toFixed(2)})`
                            : 'Ex: 200'
                        }
                        value={draftShiftPay}
                        onChange={(e) => {
                          setDraftShiftPay(e.target.value);
                          if (customError) setCustomError('');
                        }}
                        className="w-full bg-slate-950 border border-fuchsia-500/35 rounded-md pl-7 pr-2 py-1.5 text-[11px] font-bold text-emerald-300 placeholder-slate-500 focus:outline-none focus:border-fuchsia-400 tabular-nums"
                      />
                    </div>
                    <p className="text-[9px] text-slate-400 mt-1 leading-tight">
                      Deixe em branco para manter a diária padrão
                      {standardDailyRate !== undefined ? ` (${formatCurrency(standardDailyRate)})` : ''}.
                    </p>
                  </div>

                  {customError && (
                    <p className="text-[10px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded px-2 py-1">
                      {customError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCustomForm(false);
                        setCustomError('');
                      }}
                      className="px-2.5 py-1 rounded-md text-[10px] font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-white/10 transition-colors"
                    >
                      Fechar
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyCustomShift}
                      className="px-3 py-1 rounded-md text-[10px] font-black text-slate-950 bg-fuchsia-400 hover:bg-fuchsia-300 transition-colors shadow-sm"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
