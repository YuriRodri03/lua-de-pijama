import React from 'react';

const STATUS_STYLES = {
  neutral: {
    barra: 'bg-stone-300',
    ponto: 'bg-stone-400',
    texto: 'text-stone-500',
  },
  gold: {
    barra: 'bg-lua-gold',
    ponto: 'bg-lua-gold',
    texto: 'text-amber-800 font-medium',
  },
  alert: {
    barra: 'bg-lua-rose-dark',
    ponto: 'bg-lua-rose-dark',
    texto: 'text-lua-rose-dark font-medium',
  },
  success: {
    barra: 'bg-emerald-500',
    ponto: 'bg-emerald-500',
    texto: 'text-emerald-700 font-medium',
  },
};

export default function StatCard({
  label,
  value,
  statusText,
  statusType = 'neutral',
  className = '',
}) {
  const estilo = STATUS_STYLES[statusType] || STATUS_STYLES.neutral;

  return (
    <div
      className={`relative overflow-hidden bg-white border border-stone-200/75 p-4 md:p-5 rounded-2xl shadow-2xs flex flex-col justify-between h-full text-left transition-colors hover:border-stone-300/80 ${className}`.trim()}
    >
      {/* Filete lateral discreto indicando o tipo do KPI */}
      <span
        aria-hidden="true"
        className={`absolute top-0 left-0 w-1 h-full ${estilo.barra}`}
      />

      <div className="pl-2">
        <span className="text-[10px] md:text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 block">
          {label}
        </span>
        <span className="text-xl md:text-2xl font-semibold text-stone-900 block mt-1.5 break-words tabular-nums tracking-tight">
          {value}
        </span>
      </div>

      {statusText && (
        <div className="pl-2 mt-3 flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${estilo.ponto}`}
          />
          <span className={`text-[11px] md:text-xs leading-snug ${estilo.texto}`}>
            {statusText}
          </span>
        </div>
      )}
    </div>
  );
}