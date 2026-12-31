import React, { useMemo } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * Gorrinho de Natal vetorial posicionado sobre a letra inicial do nome da empresa.
 */
export const SantaHatOverlay: React.FC<{ className?: string }> = ({
  className = '-top-[9px] sm:-top-[11px] -left-[6px] sm:-left-[7px] w-[20px] sm:w-[24px] -rotate-[18deg]',
}) => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none absolute h-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] z-10 ${className}`}
    >
      {/* Corpo principal vermelho do gorro */}
      <path
        d="M12 36C13 18 25 7 42 8C48 8.4 53 11 55 15C50 13.5 45 15 41 19C38 22 40 28 43 34L12 36Z"
        fill="url(#santa-hat-red)"
      />
      {/* Sombra sutil da dobra */}
      <path
        d="M42 8C48 8.4 53 11 55 15C50 13.5 45 15 41 19C39 21 39.2 23.5 40 26C35 21 34 13 42 8Z"
        fill="#991B1B"
        fillOpacity="0.35"
      />
      {/* Pompom fofinho na ponta */}
      <circle cx="55.5" cy="16" r="5.5" fill="#F8FAFC" />
      <circle cx="54.2" cy="14.6" r="2.2" fill="#FFFFFF" />
      {/* Faixa branca da base do gorro */}
      <rect
        x="8"
        y="32"
        width="38"
        height="10.5"
        rx="5.25"
        transform="rotate(-4 8 32)"
        fill="#F8FAFC"
      />
      <rect
        x="10"
        y="33.5"
        width="34"
        height="3.5"
        rx="1.75"
        transform="rotate(-4 10 33.5)"
        fill="#FFFFFF"
      />
      <defs>
        <linearGradient id="santa-hat-red" x1="14" y1="12" x2="46" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EF4444" />
          <stop offset="1" stopColor="#B91C1C" />
        </linearGradient>
      </defs>
    </svg>
  );
};

/**
 * Pequeno ícone festivo de árvore de Natal para acompanhar "Dezembro yyyy" no calendário.
 */
export const ChristmasTreeIcon: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 22,
}) => {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none shrink-0 drop-shadow-[0_2px_6px_rgba(16,185,129,0.28)] ${className}`}
    >
      {/* Tronco */}
      <rect x="14" y="25" width="4" height="4.5" rx="1" fill="#92400E" />
      {/* Camadas da árvore */}
      <path d="M16 5L24.5 15.5H7.5L16 5Z" fill="#10B981" />
      <path d="M16 10.5L26 20.5H6L16 10.5Z" fill="#059669" />
      <path d="M16 15.5L27.5 25.5H4.5L16 15.5Z" fill="#047857" />
      {/* Estrela no topo */}
      <path
        d="M16 1.8L17.1 4.1L19.6 4.4L17.8 6.1L18.2 8.6L16 7.4L13.8 8.6L14.2 6.1L12.4 4.4L14.9 4.1L16 1.8Z"
        fill="#FBBF24"
      />
      {/* Enfeites discretos */}
      <circle cx="13.5" cy="14" r="1.25" fill="#F87171" />
      <circle cx="18.5" cy="18" r="1.25" fill="#FDE047" />
      <circle cx="12" cy="22" r="1.25" fill="#38BDF8" />
      <circle cx="20.5" cy="22.5" r="1.25" fill="#F87171" />
    </svg>
  );
};

interface BulbSpec {
  id: number;
  xPercent: number;
  yOffset: number;
  color: string;
  glow: string;
  variant: 'a' | 'b';
  delay: string;
  mobileHidden?: boolean;
}

const HEADER_BULBS: BulbSpec[] = [
  { id: 1, xPercent: 4, yOffset: 3, color: '#FBBF24', glow: 'rgba(251,191,36,0.55)', variant: 'a', delay: '0s' },
  { id: 2, xPercent: 12, yOffset: 5, color: '#F87171', glow: 'rgba(248,113,113,0.55)', variant: 'b', delay: '0.6s', mobileHidden: true },
  { id: 3, xPercent: 20, yOffset: 3.5, color: '#34D399', glow: 'rgba(52,211,153,0.5)', variant: 'a', delay: '1.2s' },
  { id: 4, xPercent: 28, yOffset: 5.5, color: '#38BDF8', glow: 'rgba(56,189,248,0.5)', variant: 'b', delay: '1.8s', mobileHidden: true },
  { id: 5, xPercent: 36, yOffset: 3, color: '#FBBF24', glow: 'rgba(251,191,36,0.55)', variant: 'a', delay: '0.4s' },
  { id: 6, xPercent: 44, yOffset: 5, color: '#F87171', glow: 'rgba(248,113,113,0.55)', variant: 'b', delay: '1.1s', mobileHidden: true },
  { id: 7, xPercent: 52, yOffset: 3.5, color: '#34D399', glow: 'rgba(52,211,153,0.5)', variant: 'a', delay: '2.1s' },
  { id: 8, xPercent: 60, yOffset: 5.5, color: '#FBBF24', glow: 'rgba(251,191,36,0.55)', variant: 'b', delay: '0.8s', mobileHidden: true },
  { id: 9, xPercent: 68, yOffset: 3, color: '#38BDF8', glow: 'rgba(56,189,248,0.5)', variant: 'a', delay: '1.5s' },
  { id: 10, xPercent: 76, yOffset: 5, color: '#F87171', glow: 'rgba(248,113,113,0.55)', variant: 'b', delay: '2.4s', mobileHidden: true },
  { id: 11, xPercent: 84, yOffset: 3.5, color: '#34D399', glow: 'rgba(52,211,153,0.5)', variant: 'a', delay: '0.9s' },
  { id: 12, xPercent: 92, yOffset: 5, color: '#FBBF24', glow: 'rgba(251,191,36,0.55)', variant: 'b', delay: '1.7s' },
];

/**
 * Fio sutil de pisca-pisca na borda inferior do cabeçalho principal.
 * Não altera a altura da barra e não bloqueia cliques.
 */
export const HeaderFairyLights: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-x-0 -bottom-[9px] h-[12px] overflow-visible z-10"
    >
      {/* Fio festivo ultrafino */}
      <svg
        viewBox="0 0 1200 14"
        preserveAspectRatio="none"
        className="w-full h-[10px] opacity-45 dark:opacity-55"
      >
        <path
          d="M0 2 Q 75 9, 150 2 T 300 2 T 450 2 T 600 2 T 750 2 T 900 2 T 1050 2 T 1200 2"
          fill="none"
          stroke="currentColor"
          className="text-emerald-700/60 dark:text-emerald-400/40"
          strokeWidth="1.2"
        />
      </svg>

      {/* Lâmpadas discretas com brilho suave */}
      {HEADER_BULBS.map((bulb) => (
        <span
          key={bulb.id}
          style={{
            left: `${bulb.xPercent}%`,
            top: `${bulb.yOffset}px`,
            backgroundColor: bulb.color,
            boxShadow: `0 0 7px ${bulb.glow}`,
            animationDelay: prefersReducedMotion ? undefined : bulb.delay,
          }}
          className={`${bulb.mobileHidden ? 'hidden sm:block' : 'block'} absolute -translate-x-1/2 w-[5px] h-[6px] rounded-full ${
            prefersReducedMotion
              ? 'opacity-75'
              : bulb.variant === 'a'
                ? 'christmas-bulb-a'
                : 'christmas-bulb-b'
          }`}
        />
      ))}
    </div>
  );
};

/**
 * Camada natalina sutil para o cabeçalho do calendário em Dezembro:
 * brilho acolhedor e cordão discreto de pisca-pisca no topo do card.
 */
export const DecemberChristmasOverlay: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0"
    >
      {/* Brilho quente discreto no canto superior direito */}
      <div className="absolute -top-12 -right-8 w-44 h-44 rounded-full bg-amber-400/10 blur-2xl" />
      <div className="absolute -bottom-14 -left-10 w-44 h-44 rounded-full bg-emerald-500/10 blur-2xl" />

      {/* Cordão sutil de pisca-pisca no topo do cabeçalho do calendário */}
      <div className="absolute top-0 inset-x-0 h-4 overflow-hidden">
        <svg
          viewBox="0 0 1200 18"
          preserveAspectRatio="none"
          className="w-full h-3 opacity-45 dark:opacity-55"
        >
          <path
            d="M0 1 Q 60 11, 120 1 T 240 1 T 360 1 T 480 1 T 600 1 T 720 1 T 840 1 T 960 1 T 1080 1 T 1200 1"
            fill="none"
            stroke="currentColor"
            className="text-emerald-700/60 dark:text-emerald-300/45"
            strokeWidth="1.2"
          />
        </svg>
        {HEADER_BULBS.map((bulb) => (
          <span
            key={`cal-bulb-${bulb.id}`}
            style={{
              left: `${bulb.xPercent}%`,
              top: `${bulb.yOffset - 1}px`,
              backgroundColor: bulb.color,
              boxShadow: `0 0 8px ${bulb.glow}`,
              animationDelay: prefersReducedMotion ? undefined : bulb.delay,
            }}
            className={`${bulb.mobileHidden ? 'hidden sm:block' : 'block'} absolute -translate-x-1/2 w-[5.5px] h-[6.5px] rounded-full ${
              prefersReducedMotion
                ? 'opacity-70'
                : bulb.variant === 'a'
                  ? 'christmas-bulb-a'
                  : 'christmas-bulb-b'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

interface FlakeSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  isStarFlake: boolean;
  desktopOnly?: boolean;
}

/**
 * Neve leve e econômica em GPU (apenas CSS transform + opacity, máximo de 28 flocos,
 * 19 no celular) para dar mais clima natalino sem atrapalhar a leitura.
 */
export const ChristmasSnowfall: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  const flakes = useMemo<FlakeSpec[]>(
    () => [
      { id: 1, left: '3%', size: 11, duration: '14s', delay: '-2s', opacity: 0.4, isStarFlake: true },
      { id: 2, left: '8%', size: 5, duration: '17s', delay: '-9s', opacity: 0.34, isStarFlake: false },
      { id: 3, left: '12%', size: 4, duration: '13s', delay: '-4s', opacity: 0.3, isStarFlake: false, desktopOnly: true },
      { id: 4, left: '16%', size: 10, duration: '18s', delay: '-13s', opacity: 0.36, isStarFlake: true },
      { id: 5, left: '20%', size: 5.5, duration: '12.5s', delay: '-6s', opacity: 0.35, isStarFlake: false },
      { id: 6, left: '24%', size: 4.5, duration: '19s', delay: '-1s', opacity: 0.28, isStarFlake: false, desktopOnly: true },
      { id: 7, left: '28%', size: 12, duration: '15.5s', delay: '-10s', opacity: 0.42, isStarFlake: true },
      { id: 8, left: '32%', size: 4, duration: '14.5s', delay: '-7s', opacity: 0.32, isStarFlake: false },
      { id: 9, left: '36%', size: 10, duration: '16.5s', delay: '-3s', opacity: 0.36, isStarFlake: true, desktopOnly: true },
      { id: 10, left: '40%', size: 5, duration: '20s', delay: '-15s', opacity: 0.32, isStarFlake: false },
      { id: 11, left: '44%', size: 4.5, duration: '13.5s', delay: '-8s', opacity: 0.34, isStarFlake: false },
      { id: 12, left: '48%', size: 11, duration: '18.5s', delay: '-11s', opacity: 0.38, isStarFlake: true },
      { id: 13, left: '52%', size: 4, duration: '15s', delay: '-2.5s', opacity: 0.29, isStarFlake: false, desktopOnly: true },
      { id: 14, left: '56%', size: 6, duration: '16s', delay: '-14s', opacity: 0.36, isStarFlake: false },
      { id: 15, left: '60%', size: 10, duration: '12s', delay: '-5s', opacity: 0.38, isStarFlake: true },
      { id: 16, left: '64%', size: 4.5, duration: '19.5s', delay: '-12s', opacity: 0.3, isStarFlake: false, desktopOnly: true },
      { id: 17, left: '68%', size: 5, duration: '14s', delay: '-1.5s', opacity: 0.34, isStarFlake: false },
      { id: 18, left: '72%', size: 12, duration: '17s', delay: '-9.5s', opacity: 0.42, isStarFlake: true },
      { id: 19, left: '76%', size: 4, duration: '13s', delay: '-4.5s', opacity: 0.3, isStarFlake: false, desktopOnly: true },
      { id: 20, left: '80%', size: 5.5, duration: '18s', delay: '-16s', opacity: 0.35, isStarFlake: false },
      { id: 21, left: '84%', size: 10, duration: '15s', delay: '-6.5s', opacity: 0.38, isStarFlake: true },
      { id: 22, left: '88%', size: 4.5, duration: '21s', delay: '-10.5s', opacity: 0.3, isStarFlake: false, desktopOnly: true },
      { id: 23, left: '91%', size: 5, duration: '13.5s', delay: '-3.5s', opacity: 0.35, isStarFlake: false },
      { id: 24, left: '95%', size: 11, duration: '16s', delay: '-12.5s', opacity: 0.4, isStarFlake: true },
      { id: 25, left: '18%', size: 3.5, duration: '11.5s', delay: '-7.5s', opacity: 0.28, isStarFlake: false, desktopOnly: true },
      { id: 26, left: '46%', size: 5, duration: '14.2s', delay: '-17s', opacity: 0.32, isStarFlake: false },
      { id: 27, left: '66%', size: 3.5, duration: '12.8s', delay: '-8.5s', opacity: 0.3, isStarFlake: false, desktopOnly: true },
      { id: 28, left: '86%', size: 4, duration: '15.8s', delay: '-14.5s', opacity: 0.33, isStarFlake: false },
    ],
    []
  );

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden z-20"
    >
      {flakes.map((flake) => (
        <div
          key={flake.id}
          style={{
            left: flake.left,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            opacity: flake.opacity,
          }}
          className={`${flake.desktopOnly ? 'hidden sm:flex' : 'flex'} christmas-snowflake absolute -top-6 items-center justify-center text-sky-500/55 dark:text-sky-100`}
        >
          {flake.isStarFlake ? (
            <svg
              width={flake.size}
              height={flake.size}
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M8 1V15M1.94 4.5L14.06 11.5M14.06 4.5L1.94 11.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <span
              style={{ width: flake.size, height: flake.size }}
              className="rounded-full bg-current"
            />
          )}
        </div>
      ))}
    </div>
  );
};

/**
 * Montanha pequena e fofa de neve acumulada acima do nome do recreador na saudação.
 * Usa gradiente gelo + contorno sutil para ter leitura nítida no tema claro e escuro.
 */
export const NameSnowMound: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 112 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none absolute -top-[15px] sm:-top-[17px] left-1/2 -translate-x-1/2 w-[96%] min-w-[54px] max-w-[112px] h-auto drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)] ${className}`}
    >
      {/* Montinho principal mais alto e volumoso com três curvas de neve */}
      <path
        d="M4 25.5C3.5 21.5 7 18.2 12.5 17.5C15.5 13 21 9.5 27.5 8.8C32.5 3.6 41.5 1.8 49.5 4.2C54.5 5.6 58 8.4 61 10.6C65.5 7.6 72.5 7.4 78.5 10.4C82.5 12.4 85 15.2 88.5 15.8C95.5 16.5 103.5 18.8 106.5 22.8C108.5 25.4 105.5 27.6 100.5 27.5C94.5 27.4 90 29.5 83.5 28.4C76.5 27.2 70.5 29.8 63 28.3C54.5 26.6 47.5 30.2 39 28.4C31.5 26.8 25.5 29.2 18.5 27.8C11.5 26.4 4.6 29.2 4 25.5Z"
        fill="url(#name-snow-mound-grad)"
        stroke="#BAE6FD"
        strokeOpacity="0.72"
        strokeWidth="1"
      />
      {/* Camada extra fofa na crista do monte */}
      <path
        d="M27.5 9.8C33 4.8 41.5 3.4 48.8 5.8C53 7.2 56.2 9.4 58.6 11.4"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.98"
      />
      <path
        d="M65.5 9.8C70.5 8.5 75.5 9.6 79 12.2"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      {/* Sombra azul gelo na base para dar volume 3D */}
      <path
        d="M11 24.4C20 23.2 28.5 25.2 38 24.4C48 23.5 56 25.5 66 24.5C75.5 23.6 86 25.2 98 24.2"
        stroke="#93C5FD"
        strokeOpacity="0.48"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="name-snow-mound-grad" x1="56" y1="2" x2="56" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.65" stopColor="#F0F9FF" />
          <stop offset="1" stopColor="#CBE5FE" />
        </linearGradient>
      </defs>
    </svg>
  );
};
