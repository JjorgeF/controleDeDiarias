import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Ícone vetorial compacto de pipa (Turquesa + Sol) com balanço suave de brisa.
 * Ideal para acompanhar o título de Janeiro ou banners de férias.
 */
export const AnimatedKiteIcon: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 24,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      aria-hidden="true"
      className={`inline-flex items-center justify-center pointer-events-none select-none shrink-0 ${className}`}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: [0, -3, 0.5, -2, 0],
              rotate: [-4, 5, -2, 6, -4],
            }
      }
      transition={{
        duration: 4.8,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible drop-shadow-[0_2px_6px_rgba(45,212,191,0.35)]"
      >
        {/* Linha e rabiola com movimento próprio */}
        <motion.g
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  rotate: [-5, 7, -3, 6, -5],
                }
          }
          transition={{
            duration: 2.6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ originX: '18px', originY: '31px' }}
        >
          <path
            d="M18 31C14 35 16 39 11 43C8.5 45 6 45.5 4 46"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Lacinhos da rabiola */}
          <path d="M13 34L16.5 35.5L14 38Z" fill="#FBBF24" />
          <path d="M10.5 39L14 40.5L11.5 43Z" fill="#2DD4BF" />
          <path d="M6.5 43L9.5 44.5L7.5 46.5Z" fill="#FB7185" />
        </motion.g>

        {/* Corpo da pipa (losango dividido em 4 cores de verão) */}
        <g transform="rotate(14 25 20)">
          {/* Superior esquerdo - Turquesa */}
          <path d="M25 5L14 19H25V5Z" fill="#2DD4BF" />
          {/* Superior direito - Sol */}
          <path d="M25 5L36 19H25V5Z" fill="#FBBF24" />
          {/* Inferior esquerdo - Céu */}
          <path d="M25 35L14 19H25V35Z" fill="#38BDF8" />
          {/* Inferior direito - Coral */}
          <path d="M25 35L36 19H25V35Z" fill="#FB7185" />
          {/* Varetas cruzadas */}
          <path
            d="M25 5V35M14 19H36"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Contorno nítido */}
          <path
            d="M25 5L36 19L25 35L14 19L25 5Z"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </motion.div>
  );
};

/**
 * Camada atmosférica animada para o cabeçalho do calendário em Janeiro:
 * sol suave, nuvens em brisa leve e uma pipa colorida planando pelo céu.
 */
export const JanuarySkyOverlay: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0"
    >
      {/* Brilho solar discreto no canto superior direito */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: [1, 1.12, 1],
                opacity: [0.32, 0.52, 0.32],
              }
        }
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-10 -right-8 w-40 h-40 rounded-full bg-amber-400/20 blur-2xl"
      />

      {/* Nuvem 1 deslizando lentamente */}
      <motion.svg
        width="74"
        height="30"
        viewBox="0 0 74 30"
        fill="none"
        className="absolute top-1.5 left-[34%] sm:top-2 sm:left-[28%] w-12 sm:w-[74px] opacity-20 dark:opacity-15 text-cyan-200"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, 24, 0],
              }
        }
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M14 25H58C64.6274 25 70 19.6274 70 13C70 6.9 65.4 1.9 59.4 1.1C57.1 0.4 54.6 0 52 0C44.8 0 38.6 4.2 35.8 10.3C33.8 8.9 31.3 8 28.5 8C21.6 8 16 13.6 16 20.5C16 20.7 16 20.9 16.02 21.1C15.36 21.03 14.68 21 14 21C9.58 21 6 22.8 6 25H14Z"
          fill="currentColor"
        />
      </motion.svg>

      {/* Nuvem 2 mais baixa e suave */}
      <motion.svg
        width="56"
        height="22"
        viewBox="0 0 74 30"
        fill="none"
        className="hidden md:block absolute bottom-1.5 right-[26%] opacity-20 dark:opacity-15 text-teal-200"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, -28, 0],
              }
        }
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M14 25H58C64.6274 25 70 19.6274 70 13C70 6.9 65.4 1.9 59.4 1.1C57.1 0.4 54.6 0 52 0C44.8 0 38.6 4.2 35.8 10.3C33.8 8.9 31.3 8 28.5 8C21.6 8 16 13.6 16 20.5C16 20.7 16 20.9 16.02 21.1C15.36 21.03 14.68 21 14 21C9.58 21 6 22.8 6 25H14Z"
          fill="currentColor"
        />
      </motion.svg>

      {/* Pipa planando em trajetória ampla no espaço aéreo do cabeçalho (mobile e desktop) */}
      <motion.div
        className="absolute top-1.5 right-[26%] sm:right-auto sm:top-2.5 sm:left-[44%] opacity-65 sm:opacity-75 dark:opacity-80"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [-16, 18, 36, 8, -16],
                y: [3, -4, 2, 6, 3],
                rotate: [-6, 4, 8, -3, -6],
              }
        }
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-7 h-7 sm:w-[42px] sm:h-[42px] overflow-visible drop-shadow-[0_3px_8px_rgba(45,212,191,0.28)]"
        >
          {/* Rabiola esvoaçante */}
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    rotate: [-8, 9, -5, 10, -8],
                  }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: '24px', originY: '38px' }}
          >
            <path
              d="M24 38C18 45 20 51 12 56C7 59 3 60 -2 61"
              stroke="rgba(45,212,191,0.7)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="2 2"
            />
            <path d="M16 44L20.5 46L17.5 49Z" fill="#FBBF24" />
            <path d="M12 50L16 52L13 55Z" fill="#2DD4BF" />
            <path d="M6 55L10 56.5L7.5 59.5Z" fill="#FB7185" />
            <path d="M0 58L3.5 59.5L1.5 62Z" fill="#38BDF8" />
          </motion.g>

          {/* Corpo da pipa */}
          <g transform="rotate(18 34 24)">
            <path d="M34 6L21 23H34V6Z" fill="#2DD4BF" />
            <path d="M34 6L47 23H34V6Z" fill="#FBBF24" />
            <path d="M34 43L21 23H34V43Z" fill="#38BDF8" />
            <path d="M34 43L47 23H34V43Z" fill="#FB7185" />
            <path
              d="M34 6V43M21 23H47"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M34 6L47 23L34 43L21 23L34 6Z"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </motion.div>
    </div>
  );
};
