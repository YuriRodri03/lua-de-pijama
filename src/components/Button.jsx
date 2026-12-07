import React from 'react';

const VARIANTS = {
  primary:
    'bg-stone-900 hover:bg-lua-rose-dark text-white shadow-xs hover:shadow-sm disabled:hover:bg-stone-900',
  secondary:
    'bg-[#FAF7F5] text-stone-700 hover:bg-stone-100 hover:text-stone-900 border border-stone-200/80 disabled:hover:bg-[#FAF7F5] disabled:hover:text-stone-700',
  gold:
    'bg-lua-gold text-stone-950 hover:bg-lua-gold-dark shadow-xs disabled:hover:bg-lua-gold',
  outline:
    'bg-white border border-stone-200 text-stone-700 hover:border-stone-400 hover:text-stone-900 disabled:hover:border-stone-200',
  danger:
    'bg-rose-600 hover:bg-rose-700 text-white shadow-xs disabled:hover:bg-rose-600',
};

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] py-2.5 px-5 rounded-xl transition-all duration-200 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lua-rose-dark/30 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';

  const variantStyle = VARIANTS[variant] || VARIANTS.primary;

  return (
    <button
      type={type}
      className={`${baseStyles} ${variantStyle} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}