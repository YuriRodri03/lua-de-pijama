import React, { useState, useEffect } from 'react';
import Button from './Button';

function formatarPreco(preco) {
  if (typeof preco === 'number' && !Number.isNaN(preco)) {
    return preco.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }
  return preco || '';
}

const IconeLua = ({ className = 'w-7 h-7' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
    />
  </svg>
);

const IconeSacola = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"
    />
  </svg>
);

export default function ProductCard({ nome, preco, imagem, tag, categoria, onComprar }) {
  const [imagemQuebrada, setImagemQuebrada] = useState(false);

  useEffect(() => {
    setImagemQuebrada(false);
  }, [imagem]);

  const estaEsgotado = (tag || '').trim().toLowerCase() === 'esgotado';
  const precoFormatado = formatarPreco(preco);

  return (
    <article className="bg-white border border-stone-200/75 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md hover:border-stone-300/80 transition-all duration-300 group flex flex-col h-full text-left">
      {/* Área da Imagem 3:4 */}
      <div className="bg-[#F3EFEA] aspect-[3/4] w-full flex items-center justify-center relative overflow-hidden shrink-0">
        {tag && (
          <span
            className={`absolute top-2.5 left-2.5 md:top-3 md:left-3 text-[10px] font-medium uppercase tracking-[0.16em] px-2.5 py-1 rounded-full backdrop-blur-sm z-10 ${
              estaEsgotado
                ? 'bg-stone-900/85 text-stone-50'
                : 'bg-white/90 text-stone-800 shadow-2xs'
            }`}
          >
            {tag}
          </span>
        )}

        {imagem && !imagemQuebrada ? (
          <img
            src={imagem}
            alt={nome}
            loading="lazy"
            decoding="async"
            onError={() => setImagemQuebrada(true)}
            className={`w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 ${
              estaEsgotado ? 'grayscale opacity-65' : ''
            }`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-stone-300 select-none">
            <IconeLua className="w-8 h-8 mb-1.5" />
            <span className="text-[10px] uppercase tracking-[0.18em] text-stone-400">
              Sem imagem
            </span>
          </div>
        )}
      </div>

      {/* Informações e Ação */}
      <div className="p-3.5 md:p-4 flex flex-col flex-grow justify-between gap-3.5">
        <div>
          {categoria && (
            <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400 font-medium block mb-1">
              {categoria}
            </span>
          )}
          <h3 className="font-serif text-sm md:text-base text-stone-900 leading-snug group-hover:text-lua-rose-dark transition-colors line-clamp-2">
            {nome}
          </h3>
          {precoFormatado && (
            <p className="text-sm md:text-[15px] text-stone-800 font-semibold mt-1.5 tabular-nums">
              {precoFormatado}
            </p>
          )}
        </div>

        <Button
          variant="primary"
          onClick={onComprar}
          disabled={estaEsgotado}
          className="w-full py-2.5 px-3 text-[11px]"
        >
          {!estaEsgotado && <IconeSacola />}
          <span>{estaEsgotado ? 'Esgotado' : 'Adicionar à sacola'}</span>
        </Button>
      </div>
    </article>
  );
}