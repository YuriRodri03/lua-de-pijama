import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { supabase } from '../services/supabase';

// Ajuste para o WhatsApp oficial da loja (DDI + DDD + número, apenas dígitos)
const WHATSAPP_LOJA = '5585999990000';

const ORDEM_TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'EXG', 'G1', 'G2', 'G3', 'Único'];

const GUIA_MEDIDAS = [
  { tam: 'PP', manequim: '34', busto: '78–82 cm', cintura: '60–64 cm', quadril: '86–90 cm' },
  { tam: 'P', manequim: '36–38', busto: '83–88 cm', cintura: '65–70 cm', quadril: '91–96 cm' },
  { tam: 'M', manequim: '40–42', busto: '89–94 cm', cintura: '71–76 cm', quadril: '97–102 cm' },
  { tam: 'G', manequim: '44', busto: '95–102 cm', cintura: '77–84 cm', quadril: '103–110 cm' },
  { tam: 'GG', manequim: '46–48', busto: '103–110 cm', cintura: '85–92 cm', quadril: '111–118 cm' },
];

// Substitua por depoimentos reais das suas clientes quando quiser
const DEPOIMENTOS_CLIENTES = [
  {
    nome: 'Mariana Costa',
    cidade: 'Fortaleza, CE',
    texto: 'O caimento é impecável e o tecido super fresquinho para o nosso clima. Já é o terceiro conjunto que compro.',
    peca: 'Pijama Americano',
  },
  {
    nome: 'Camila Ferreira',
    cidade: 'Sobral, CE',
    texto: 'Chegou super bem embalado e cheiroso. O acabamento dos botões e das costuras parece peça de boutique.',
    peca: 'Conjunto Curto',
  },
  {
    nome: 'Larissa Moura',
    cidade: 'Recife, PE',
    texto: 'Comprei para revender no atacado e minhas clientes amaram. Acabou quase tudo na primeira semana.',
    peca: 'Pedido Atacado',
  },
];

// Mapeamento visual aproximado para bolinhas de cor (swatches)
const MAPA_CORES = {
  preto: '#1C1917',
  preta: '#1C1917',
  branco: '#FFFFFF',
  branca: '#FFFFFF',
  off: '#F5F2EB',
  'off-white': '#F5F2EB',
  'off white': '#F5F2EB',
  creme: '#F3E9DC',
  bege: '#D6C5B3',
  nude: '#D8B4A0',
  areia: '#D2C2AE',
  rosa: '#E8A5B0',
  rose: '#D48C9B',
  rosê: '#D48C9B',
  pink: '#D64575',
  vermelho: '#9E2A2B',
  vinho: '#5E1B24',
  marsala: '#6E2630',
  terracota: '#B55B45',
  azul: '#6C8EAD',
  marinho: '#1D2D44',
  'azul marinho': '#1D2D44',
  'azul bebê': '#A9CBE4',
  celeste: '#9CC5E3',
  verde: '#5B7B6B',
  menta: '#9EC5B4',
  oliva: '#6B705C',
  lilas: '#B8A1C9',
  lilás: '#B8A1C9',
  lavanda: '#C5B4D9',
  roxo: '#6A4C93',
  amarelo: '#E9C46A',
  dourado: '#C9A25B',
  cinza: '#9CA3AF',
  chumbo: '#4B5563',
  marrom: '#6B4F3B',
  caramelo: '#A66E4E',
  estampado: 'linear-gradient(135deg, #E8A5B0 0%, #F3E9DC 50%, #6C8EAD 100%)',
  floral: 'linear-gradient(135deg, #E8A5B0 0%, #9EC5B4 50%, #E9C46A 100%)',
};

function getCorSwatch(nomeCor = '') {
  const normalizado = nomeCor.trim().toLowerCase();
  if (MAPA_CORES[normalizado]) return MAPA_CORES[normalizado];
  const chaveParcial = Object.keys(MAPA_CORES).find((chave) => normalizado.includes(chave));
  return chaveParcial ? MAPA_CORES[chaveParcial] : '#D6D3D1';
}

function parseVariacoes(variacoes) {
  if (Array.isArray(variacoes)) return variacoes;
  if (typeof variacoes === 'string') {
    try {
      const parsed = JSON.parse(variacoes);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseFotos(fotoUrl) {
  if (!fotoUrl) return [];
  if (Array.isArray(fotoUrl)) return fotoUrl.filter(Boolean);
  if (typeof fotoUrl === 'string') {
    try {
      const parsed = JSON.parse(fotoUrl);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      // Segue como URL única
    }
    return [fotoUrl];
  }
  return [];
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (strokeWidth 1.5)
// -------------------------------------------------------------------------
const IconeLua = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const IconeBusca = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const IconeFiltros = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
  </svg>
);

const IconeCoroa = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3z" />
  </svg>
);

const IconeSacola = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

const IconeFechar = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconeSeta = ({ direcao = 'direita', className = 'w-4 h-4' }) => (
  <svg
    className={`${className} ${direcao === 'esquerda' ? 'rotate-180' : ''}`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth="1.8"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
);

const IconeEscudo = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const IconeEnvio = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
  </svg>
);

const IconeTroca = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

const IconeWhats = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
  </svg>
);

const IconeRegua = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6h16.5M6 9v2.25M9 9v1.5M12 9v2.25M15 9v1.5M18 9v2.25M4.5 6.75h15A1.5 1.5 0 0121 8.25v7.5a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 15.75v-7.5a1.5 1.5 0 011.5-1.5z" />
  </svg>
);

const IconeEstrela = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
  </svg>
);

// -------------------------------------------------------------------------
// COMPONENTE INTERNO: CARD EDITORIAL + QUICK VIEW (COM GUIA DE MEDIDAS)
// -------------------------------------------------------------------------
function ProdutoVitrine({ produto, onAdicionarProduto, isAtacado, onNotificar, abrirExternamente, onFecharExterno }) {
  const variacoes = useMemo(() => parseVariacoes(produto.variacoes), [produto.variacoes]);
  const galeriaFotos = useMemo(() => parseFotos(produto.foto_url), [produto.foto_url]);

  const coresDisponiveis = useMemo(
    () => [...new Set(variacoes.map((v) => v.cor).filter(Boolean))],
    [variacoes]
  );

  const [corSelecionada, setCorSelecionada] = useState('');
  const [tamanhoSelecionado, setTamanhoSelecionado] = useState('');
  const [fotoIndex, setFotoIndex] = useState(0);
  const [imagemQuebrada, setImagemQuebrada] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [mostrarGuiaMedidas, setMostrarGuiaMedidas] = useState(false);
  const [avisoModal, setAvisoModal] = useState('');

  useEffect(() => {
    if (abrirExternamente) {
      setModalAberto(true);
      setAvisoModal('');
    }
  }, [abrirExternamente]);

  const fecharModal = useCallback(() => {
    setModalAberto(false);
    setMostrarGuiaMedidas(false);
    if (typeof onFecharExterno === 'function') onFecharExterno();
  }, [onFecharExterno]);

  useEffect(() => {
    if (coresDisponiveis.length === 1 && !corSelecionada) {
      setCorSelecionada(coresDisponiveis[0]);
    }
  }, [coresDisponiveis, corSelecionada]);

  useEffect(() => {
    if (!modalAberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') fecharModal();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalAberto, fecharModal]);

  useEffect(() => {
    setImagemQuebrada(false);
  }, [fotoIndex, produto.id]);

  const tamanhosDaCor = useMemo(
    () => (corSelecionada ? variacoes.filter((v) => v.cor === corSelecionada) : []),
    [variacoes, corSelecionada]
  );

  const variacaoSelecionada = useMemo(() => {
    if (!corSelecionada || !tamanhoSelecionado) return null;
    return variacoes.find((v) => v.cor === corSelecionada && v.tamanho === tamanhoSelecionado) || null;
  }, [variacoes, corSelecionada, tamanhoSelecionado]);

  const totalEstoque = useMemo(
    () => variacoes.reduce((acc, v) => acc + (Number(v.quantidade) || 0), 0),
    [variacoes]
  );
  const estaEsgotado = totalEstoque <= 0;
  const ultimasPecas = !estaEsgotado && totalEstoque <= 3;

  const precoBase =
    isAtacado && Number(produto.preco_atacado) > 0
      ? Number(produto.preco_atacado)
      : Number(produto.preco_varejo || 0);

  const precoAtual = useMemo(() => {
    const adicional = Number(variacaoSelecionada?.preco_adicional || 0);
    return precoBase + adicional;
  }, [precoBase, variacaoSelecionada]);

  const temSegundaFoto = galeriaFotos.length > 1;

  const abrirModalComCor = (cor) => {
    if (cor) {
      setCorSelecionada(cor);
      setTamanhoSelecionado('');
    }
    setAvisoModal('');
    setModalAberto(true);
  };

  const handleSelecionarCor = (cor) => {
    setCorSelecionada(cor);
    setTamanhoSelecionado('');
    setAvisoModal('');
  };

  const proximaFoto = (e) => {
    e.stopPropagation();
    setFotoIndex((prev) => (prev === galeriaFotos.length - 1 ? 0 : prev + 1));
  };

  const fotoAnterior = (e) => {
    e.stopPropagation();
    setFotoIndex((prev) => (prev === 0 ? galeriaFotos.length - 1 : prev - 1));
  };

  const handleComprar = () => {
    setAvisoModal('');

    if (!corSelecionada || !tamanhoSelecionado) {
      setAvisoModal('Selecione cor e tamanho para continuar.');
      return;
    }

    if (!variacaoSelecionada || Number(variacaoSelecionada.quantidade) <= 0) {
      setAvisoModal('Esta combinação está esgotada no momento.');
      return;
    }

    const produtoParaSacola = {
      ...produto,
      id_base: produto.id,
      id: `${produto.id}_${corSelecionada}_${tamanhoSelecionado}`,
      nome: `${produto.nome} | ${corSelecionada} - ${tamanhoSelecionado}`,
      cor_selecionada: corSelecionada,
      tamanho_selecionado: tamanhoSelecionado,
      modo_preco: isAtacado && Number(produto.preco_atacado) > 0 ? 'atacado' : 'varejo',
      preco_varejo: precoAtual,
      quantidade_estoque: Number(variacaoSelecionada.quantidade),
    };

    if (typeof onAdicionarProduto === 'function') {
      onAdicionarProduto(produtoParaSacola);
    }

    if (typeof onNotificar === 'function') {
      onNotificar(`${produto.nome} (${corSelecionada} • ${tamanhoSelecionado}) adicionado à sacola.`);
    }

    fecharModal();
  };

  const renderEstoqueDiscreto = (qtd) => {
    if (qtd <= 0) return null;
    if (qtd <= 5) {
      return (
        <div className="text-xs text-amber-900 font-medium bg-amber-50/90 border border-amber-200/70 px-3.5 py-2 rounded-xl mt-4 inline-flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Últimas {qtd} {qtd === 1 ? 'unidade disponível' : 'unidades disponíveis'}
        </div>
      );
    }
    return (
      <div className="text-xs text-emerald-800 font-medium bg-emerald-50/80 border border-emerald-200/60 px-3.5 py-2 rounded-xl mt-4 inline-flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Disponível para pronta entrega
      </div>
    );
  };

  return (
    <>
      {/* CARD EDITORIAL */}
      <article className="group flex flex-col">
        <div
          onClick={() => abrirModalComCor()}
          className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#F3EFEA] cursor-pointer shadow-2xs group-hover:shadow-md transition-shadow duration-500"
        >
          {galeriaFotos.length > 0 && !imagemQuebrada ? (
            <>
              <img
                src={galeriaFotos[0]}
                alt={produto.nome}
                loading="lazy"
                decoding="async"
                onError={() => setImagemQuebrada(true)}
                className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out ${
                  temSegundaFoto
                    ? 'md:group-hover:opacity-0 md:group-hover:scale-105'
                    : 'md:group-hover:scale-105'
                } ${estaEsgotado ? 'grayscale opacity-65' : ''}`}
              />

              {temSegundaFoto && (
                <img
                  src={galeriaFotos[1]}
                  alt={`${produto.nome} - detalhe`}
                  loading="lazy"
                  decoding="async"
                  className={`hidden md:block absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-105 transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100 ${
                    estaEsgotado ? 'grayscale' : ''
                  }`}
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-300">
              <IconeLua className="w-8 h-8 mb-2" />
              <span className="text-[10px] uppercase tracking-[0.2em] font-medium text-stone-400">
                Sem imagem
              </span>
            </div>
          )}

          {/* Selos no topo esquerdo */}
          <div className="absolute top-2.5 left-2.5 md:top-3.5 md:left-3.5 flex flex-col items-start gap-1.5 z-10">
            {estaEsgotado ? (
              <span className="bg-stone-900/85 backdrop-blur-sm text-stone-50 text-[10px] font-medium uppercase tracking-[0.16em] px-2.5 py-1 rounded-full">
                Esgotado
              </span>
            ) : (
              <>
                {produto.tag && (
                  <span className="bg-white/90 backdrop-blur-sm text-stone-800 text-[10px] font-medium uppercase tracking-[0.16em] px-2.5 py-1 rounded-full shadow-xs">
                    {produto.tag}
                  </span>
                )}
                {ultimasPecas && (
                  <span className="bg-lua-rose-dark/95 backdrop-blur-sm text-white text-[9px] font-semibold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full shadow-xs">
                    Últimas peças
                  </span>
                )}
              </>
            )}
            {!estaEsgotado && isAtacado && Number(produto.preco_atacado) > 0 && (
              <span className="bg-stone-900/90 backdrop-blur-sm text-lua-gold text-[10px] font-semibold uppercase tracking-[0.16em] px-2.5 py-1 rounded-full">
                Atacado
              </span>
            )}
          </div>

          {/* Botão flutuante de Compra Rápida */}
          {!estaEsgotado && (
            <>
              <button
                type="button"
                aria-label={`Compra rápida de ${produto.nome}`}
                onClick={(e) => {
                  e.stopPropagation();
                  abrirModalComCor();
                }}
                className="hidden md:flex absolute inset-x-3 bottom-3 z-20 items-center justify-center gap-2 py-2.5 rounded-xl bg-white/95 backdrop-blur-md text-stone-900 text-[11px] font-semibold uppercase tracking-[0.16em] shadow-md opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-stone-900 hover:text-white transition-all duration-300"
              >
                <IconeSacola className="w-3.5 h-3.5" />
                Compra rápida
              </button>

              <button
                type="button"
                aria-label={`Escolher opções de ${produto.nome}`}
                onClick={(e) => {
                  e.stopPropagation();
                  abrirModalComCor();
                }}
                className="md:hidden absolute right-2.5 bottom-2.5 z-20 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md text-stone-800 flex items-center justify-center shadow-sm active:scale-95 transition-transform"
              >
                <IconeSacola className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Informações abaixo da Foto */}
        <div className="pt-3 md:pt-3.5 px-0.5 flex flex-col flex-grow">
          {produto.categoria && (
            <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400 font-medium mb-1">
              {produto.categoria}
            </span>
          )}

          <h3
            onClick={() => abrirModalComCor()}
            className="font-serif text-stone-900 text-sm md:text-[17px] leading-snug cursor-pointer group-hover:text-lua-rose-dark transition-colors line-clamp-2"
          >
            {produto.nome}
          </h3>

          <div className="flex items-baseline gap-2 mt-1.5 flex-wrap">
            <span className="text-sm md:text-[15px] font-semibold text-stone-800 tabular-nums">
              {formatarMoeda(precoBase)}
            </span>
            {isAtacado && Number(produto.preco_atacado) > 0 && (
              <span className="text-[11px] text-stone-400 line-through tabular-nums">
                {formatarMoeda(produto.preco_varejo)}
              </span>
            )}
          </div>

          {coresDisponiveis.length > 0 && !estaEsgotado && (
            <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
              {coresDisponiveis.slice(0, 5).map((cor) => (
                <button
                  type="button"
                  key={cor}
                  title={cor}
                  aria-label={`Ver cor ${cor}`}
                  onClick={() => abrirModalComCor(cor)}
                  style={{ background: getCorSwatch(cor) }}
                  className="w-3.5 h-3.5 rounded-full border border-stone-300/90 hover:scale-110 transition-transform shadow-2xs"
                />
              ))}
              {coresDisponiveis.length > 5 && (
                <span className="text-[10px] text-stone-400 font-medium">
                  +{coresDisponiveis.length - 5}
                </span>
              )}
            </div>
          )}
        </div>
      </article>

      {/* QUICK VIEW MODAL */}
      {modalAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${produto.nome}`}
          className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-6"
        >
          <div
            className="absolute inset-0 bg-stone-950/60 backdrop-blur-xs transition-opacity"
            onClick={fecharModal}
          />

          <div className="relative bg-[#FAF7F5] md:bg-white rounded-t-3xl md:rounded-[2rem] shadow-2xl w-full max-w-4xl max-h-[92vh] md:max-h-[88vh] flex flex-col md:flex-row overflow-hidden z-10 animate-fade-in">
            <div className="md:hidden flex justify-center pt-2.5 pb-1 bg-white">
              <span className="w-10 h-1 rounded-full bg-stone-300" />
            </div>

            <button
              type="button"
              aria-label="Fechar detalhes"
              onClick={fecharModal}
              className="absolute top-3.5 right-3.5 z-50 bg-white/90 backdrop-blur-md w-9 h-9 flex items-center justify-center rounded-full text-stone-700 shadow-sm hover:bg-stone-100 transition-colors"
            >
              <IconeFechar className="w-4 h-4" />
            </button>

            <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
              {/* Galeria do Produto */}
              <div className="w-full md:w-[48%] bg-[#F3EFEA] relative flex flex-col shrink-0">
                <div className="relative aspect-[4/5] md:aspect-auto md:flex-1 md:min-h-[460px]">
                  {galeriaFotos.length > 0 && !imagemQuebrada ? (
                    <>
                      <img
                        src={galeriaFotos[fotoIndex]}
                        alt={`${produto.nome} - foto ${fotoIndex + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={() => setImagemQuebrada(true)}
                        className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ${
                          estaEsgotado ? 'grayscale opacity-65' : ''
                        }`}
                      />
                      {temSegundaFoto && (
                        <>
                          <button
                            type="button"
                            aria-label="Foto anterior"
                            onClick={fotoAnterior}
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full bg-white/85 backdrop-blur-md text-stone-800 shadow-sm hover:bg-white z-20"
                          >
                            <IconeSeta direcao="esquerda" className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Próxima foto"
                            onClick={proximaFoto}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full bg-white/85 backdrop-blur-md text-stone-800 shadow-sm hover:bg-white z-20"
                          >
                            <IconeSeta direcao="direita" className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-300 min-h-[260px]">
                      <IconeLua className="w-10 h-10 mb-2" />
                      <span className="text-xs uppercase tracking-[0.2em] text-stone-400">Sem imagem</span>
                    </div>
                  )}

                  <div className="absolute top-4 left-4 flex flex-col items-start gap-1.5 z-20">
                    {estaEsgotado && (
                      <span className="bg-stone-900/90 text-white text-[10px] font-medium uppercase tracking-[0.16em] px-3 py-1 rounded-full">
                        Esgotado
                      </span>
                    )}
                    {produto.tag && !estaEsgotado && (
                      <span className="bg-white/90 text-stone-900 text-[10px] font-medium uppercase tracking-[0.16em] px-3 py-1 rounded-full shadow-xs">
                        {produto.tag}
                      </span>
                    )}
                    {isAtacado && Number(produto.preco_atacado) > 0 && (
                      <span className="bg-lua-rose-dark text-white text-[10px] font-medium uppercase tracking-[0.16em] px-3 py-1 rounded-full">
                        Atacado ativo
                      </span>
                    )}
                  </div>
                </div>

                {temSegundaFoto && (
                  <div className="flex justify-center gap-2 p-3 bg-white/80 border-t border-stone-200/60 overflow-x-auto">
                    {galeriaFotos.map((url, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setFotoIndex(idx)}
                        aria-label={`Ver foto ${idx + 1}`}
                        className={`w-12 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                          fotoIndex === idx
                            ? 'border-stone-900 opacity-100'
                            : 'border-transparent opacity-55 hover:opacity-100'
                        }`}
                      >
                        <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Detalhes e Seleção */}
              <div className="w-full md:w-[52%] p-5 md:p-9 bg-white flex flex-col md:overflow-y-auto">
                {produto.categoria && (
                  <span className="text-[11px] uppercase tracking-[0.18em] text-stone-400 font-medium mb-1.5">
                    {produto.categoria}
                  </span>
                )}

                <h2 className="font-serif text-stone-900 text-2xl md:text-3xl leading-tight mb-3">
                  {produto.nome}
                </h2>

                <div className="pb-5 mb-5 border-b border-stone-100">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl md:text-3xl text-stone-900 font-light tabular-nums">
                      {formatarMoeda(precoAtual)}
                    </span>
                    {isAtacado && Number(produto.preco_atacado) > 0 && (
                      <span className="text-sm text-stone-400 line-through tabular-nums">
                        {formatarMoeda(produto.preco_varejo)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Pix ou cartão via InfinitePay
                  </p>
                </div>

                {!estaEsgotado ? (
                  <div className="space-y-6 flex-grow">
                    {coresDisponiveis.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-500">
                            Cor
                          </span>
                          {corSelecionada && (
                            <span className="text-xs text-stone-700 font-medium">{corSelecionada}</span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {coresDisponiveis.map((cor) => {
                            const ativa = corSelecionada === cor;
                            return (
                              <button
                                type="button"
                                key={cor}
                                onClick={() => handleSelecionarCor(cor)}
                                className={`inline-flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-full border transition-all ${
                                  ativa
                                    ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                                }`}
                              >
                                <span
                                  style={{ background: getCorSwatch(cor) }}
                                  className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                                />
                                {cor}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {corSelecionada && (
                      <div>
                        <div className="flex items-center justify-between mb-2.5 gap-2">
                          <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-500">
                            Tamanho
                          </span>
                          <button
                            type="button"
                            onClick={() => setMostrarGuiaMedidas((prev) => !prev)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-lua-rose-dark hover:underline"
                          >
                            <IconeRegua />
                            {mostrarGuiaMedidas ? 'Ocultar guia' : 'Guia de medidas'}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {tamanhosDaCor.map((varItem, i) => {
                            const semEstoque = Number(varItem.quantidade) <= 0;
                            const selecionado = tamanhoSelecionado === varItem.tamanho;
                            return (
                              <button
                                type="button"
                                key={`${varItem.tamanho}-${i}`}
                                disabled={semEstoque}
                                onClick={() => {
                                  setTamanhoSelecionado(varItem.tamanho);
                                  setAvisoModal('');
                                }}
                                className={`text-xs font-semibold min-w-11 h-11 px-3 rounded-xl border transition-all flex items-center justify-center relative ${
                                  semEstoque
                                    ? 'bg-stone-50 text-stone-300 border-stone-100 cursor-not-allowed line-through'
                                    : selecionado
                                    ? 'bg-lua-rose-dark text-white border-lua-rose-dark shadow-sm'
                                    : 'bg-white text-stone-700 border-stone-200 hover:border-stone-800'
                                }`}
                              >
                                {varItem.tamanho}
                                {!semEstoque && Number(varItem.preco_adicional) > 0 && !selecionado && (
                                  <span
                                    title="Possui acréscimo de valor"
                                    className="absolute top-1 right-1 w-1.5 h-1.5 bg-lua-gold rounded-full"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Guia de Medidas Expansível */}
                        {mostrarGuiaMedidas && (
                          <div className="mt-4 bg-[#FAF7F5] border border-stone-200/80 rounded-2xl p-3.5 animate-fade-in">
                            <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-stone-500 mb-2">
                              Tabela de Referência (Aproximada)
                            </p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-[11px] text-left text-stone-600">
                                <thead>
                                  <tr className="border-b border-stone-200 text-stone-400">
                                    <th className="py-1.5 pr-2">Tam</th>
                                    <th className="py-1.5 px-2">Num.</th>
                                    <th className="py-1.5 px-2">Busto</th>
                                    <th className="py-1.5 pl-2">Quadril</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-200/50 tabular-nums">
                                  {GUIA_MEDIDAS.map((g) => (
                                    <tr key={g.tam}>
                                      <td className="py-1.5 pr-2 font-semibold text-stone-900">{g.tam}</td>
                                      <td className="py-1.5 px-2">{g.manequim}</td>
                                      <td className="py-1.5 px-2">{g.busto}</td>
                                      <td className="py-1.5 pl-2">{g.quadril}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {variacaoSelecionada && renderEstoqueDiscreto(Number(variacaoSelecionada.quantidade))}
                  </div>
                ) : (
                  <div className="flex-grow flex items-center justify-center p-6 text-sm text-stone-400 italic bg-stone-50 rounded-2xl border border-dashed border-stone-200 min-h-[140px]">
                    Novas peças em produção. Esgotado no momento.
                  </div>
                )}

                {avisoModal && (
                  <p className="text-xs text-rose-600 font-medium mt-4" role="alert">
                    {avisoModal}
                  </p>
                )}

                <button
                  type="button"
                  disabled={estaEsgotado || !corSelecionada || !tamanhoSelecionado}
                  onClick={handleComprar}
                  className="hidden md:flex w-full mt-7 py-4 rounded-xl text-xs font-semibold uppercase tracking-[0.2em] items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed bg-stone-900 hover:bg-lua-rose-dark text-white shadow-md"
                >
                  <IconeSacola className="w-4 h-4" />
                  {estaEsgotado
                    ? 'Esgotado'
                    : !corSelecionada || !tamanhoSelecionado
                    ? 'Selecione cor e tamanho'
                    : 'Adicionar à sacola'}
                </button>
              </div>
            </div>

            <div className="md:hidden p-4 bg-white border-t border-stone-100 shrink-0">
              <button
                type="button"
                disabled={estaEsgotado || !corSelecionada || !tamanhoSelecionado}
                onClick={handleComprar}
                className="w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed bg-stone-900 active:bg-lua-rose-dark text-white shadow-md"
              >
                <IconeSacola className="w-4 h-4" />
                {estaEsgotado
                  ? 'Esgotado'
                  : !corSelecionada || !tamanhoSelecionado
                  ? 'Selecione cor e tamanho'
                  : `Adicionar • ${formatarMoeda(precoAtual)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// -------------------------------------------------------------------------
// COMPONENTE PRINCIPAL: LOJA ONLINE (VITRINE BOUTIQUE EDITORIAL)
// -------------------------------------------------------------------------
export default function LojaOnline({ onAdicionarProduto }) {
  const catalogoRef = useRef(null);

  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroVitrine, setErroVitrine] = useState('');

  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todas');
  const [termoBusca, setTermoBusca] = useState('');
  const [corFiltro, setCorFiltro] = useState('');
  const [tamanhoFiltro, setTamanhoFiltro] = useState('');
  const [ordenacao, setOrdenacao] = useState('recentes');
  const [produtoModalHeroId, setProdutoModalHeroId] = useState(null);

  const [drawerFiltrosAberto, setDrawerFiltrosAberto] = useState(false);
  const [toastMensagem, setToastMensagem] = useState('');

  const [isAtacado, setIsAtacado] = useState(() => sessionStorage.getItem('lua_modo_atacado') === 'true');

  const [modalSenhaAberto, setModalSenhaAberto] = useState(false);
  const [senhaInput, setSenhaInput] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [validandoCodigo, setValidandoCodigo] = useState(false);

  const mostrarToast = useCallback((mensagem) => {
    setToastMensagem(mensagem);
    setTimeout(() => {
      setToastMensagem((atual) => (atual === mensagem ? '' : atual));
    }, 2600);
  }, []);

  const fetchProdutos = useCallback(async () => {
    try {
      setCarregando(true);
      setErroVitrine('');

      const { data, error } = await supabase
        .from('produtos')
        .select('id, nome, preco_varejo, preco_atacado, foto_url, tag, variacoes, categoria, criado_em')
        .order('criado_em', { ascending: false });

      if (error) throw error;
      setProdutos(data || []);
    } catch (error) {
      console.error('Erro ao carregar vitrine:', error.message);
      setErroVitrine('Não foi possível carregar os produtos agora. Verifique sua conexão.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    fetchProdutos();
  }, [fetchProdutos]);

  useEffect(() => {
    if (!modalSenhaAberto && !drawerFiltrosAberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModalSenhaAberto(false);
        setDrawerFiltrosAberto(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalSenhaAberto, drawerFiltrosAberto]);

  // Produto em Destaque para o Hero (prioriza tag editorial + foto + estoque disponível)
  const produtoDestaqueHero = useMemo(() => {
    const comFotoEEstoque = produtos.filter((p) => {
      const temFoto = parseFotos(p.foto_url).length > 0;
      const temEstoque = parseVariacoes(p.variacoes).some((v) => Number(v.quantidade) > 0);
      return temFoto && temEstoque;
    });

    const prioritario = comFotoEEstoque.find((p) => {
      const t = (p.tag || '').toLowerCase();
      return t.includes('destaque') || t.includes('lançamento') || t.includes('mais vendido') || t.includes('novidade');
    });

    return prioritario || comFotoEEstoque[0] || produtos[0] || null;
  }, [produtos]);

  const fotosHero = useMemo(
    () => (produtoDestaqueHero ? parseFotos(produtoDestaqueHero.foto_url) : []),
    [produtoDestaqueHero]
  );

  // Categorias visuais com foto automática puxada do primeiro produto de cada categoria
  const { categoriasAtivas, categoriasComCapa, opcoesCores, opcoesTamanhos } = useMemo(() => {
    const catsMap = new Map();
    const coresSet = new Set();
    const tamanhosSet = new Set();

    produtos.forEach((p) => {
      if (p.categoria) {
        const atual = catsMap.get(p.categoria) || { nome: p.categoria, foto: null, qtd: 0 };
        atual.qtd += 1;
        if (!atual.foto) {
          const primeira = parseFotos(p.foto_url)[0];
          if (primeira) atual.foto = primeira;
        }
        catsMap.set(p.categoria, atual);
      }

      const vars = parseVariacoes(p.variacoes);
      vars.forEach((v) => {
        if (Number(v.quantidade) > 0) {
          if (v.cor) coresSet.add(v.cor);
          if (v.tamanho) tamanhosSet.add(v.tamanho);
        }
      });
    });

    const catsLista = [...catsMap.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    const tamanhosOrdenados = [...tamanhosSet].sort((a, b) => {
      const idxA = ORDEM_TAMANHOS.indexOf(a);
      const idxB = ORDEM_TAMANHOS.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b, 'pt-BR');
    });

    return {
      categoriasAtivas: catsLista.map((c) => c.nome),
      categoriasComCapa: catsLista,
      opcoesCores: [...coresSet].sort((a, b) => a.localeCompare(b, 'pt-BR')),
      opcoesTamanhos: tamanhosOrdenados,
    };
  }, [produtos]);

  const limparFiltrosBusca = () => {
    setTermoBusca('');
    setCorFiltro('');
    setTamanhoFiltro('');
    setOrdenacao('recentes');
  };

  const handleToggleAtacado = () => {
    if (isAtacado) {
      setIsAtacado(false);
      sessionStorage.removeItem('lua_modo_atacado');
      mostrarToast('Modo varejo restaurado.');
    } else {
      setSenhaInput('');
      setErroSenha('');
      setModalSenhaAberto(true);
    }
  };

  const handleVerificarSenha = async (e) => {
    e.preventDefault();
    const codigoLimpo = senhaInput.trim();
    if (!codigoLimpo) {
      setErroSenha('Digite o código VIP de revendedora.');
      return;
    }

    setValidandoCodigo(true);
    setErroSenha('');

    try {
      const { data: autorizado, error } = await supabase.rpc('validar_codigo_atacado', {
        codigo_input: codigoLimpo,
      });

      if (error) throw error;

      if (autorizado === true) {
        setIsAtacado(true);
        sessionStorage.setItem('lua_modo_atacado', 'true');
        setModalSenhaAberto(false);
        mostrarToast('Tabela de atacado liberada.');
      } else {
        setErroSenha('Código incorreto. Verifique com o atendimento.');
      }
    } catch (error) {
      console.error('Erro ao validar código de atacado:', error.message);
      setErroSenha('Não foi possível validar o código agora. Tente novamente.');
    } finally {
      setValidandoCodigo(false);
    }
  };

  const selecionarCategoriaERolar = (cat) => {
    setCategoriaSelecionada(cat);
    catalogoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const produtosFiltrados = useMemo(() => {
    const filtrados = produtos.filter((p) => {
      if (categoriaSelecionada !== 'Todas' && p.categoria !== categoriaSelecionada) return false;

      if (termoBusca.trim()) {
        const termo = termoBusca.toLowerCase().trim();
        const nomeMatch = (p.nome || '').toLowerCase().includes(termo);
        const tagMatch = (p.tag || '').toLowerCase().includes(termo);
        const catMatch = (p.categoria || '').toLowerCase().includes(termo);
        if (!nomeMatch && !tagMatch && !catMatch) return false;
      }

      if (corFiltro || tamanhoFiltro) {
        const vars = parseVariacoes(p.variacoes);
        const temEstoqueRequerido = vars.some((v) => {
          const bateCor = corFiltro ? v.cor === corFiltro : true;
          const bateTam = tamanhoFiltro ? v.tamanho === tamanhoFiltro : true;
          return bateCor && bateTam && Number(v.quantidade) > 0;
        });
        if (!temEstoqueRequerido) return false;
      }

      return true;
    });

    if (ordenacao === 'menor_preco' || ordenacao === 'maior_preco') {
      const getPrecoRef = (prod) =>
        isAtacado && Number(prod.preco_atacado) > 0
          ? Number(prod.preco_atacado)
          : Number(prod.preco_varejo || 0);

      return [...filtrados].sort((a, b) =>
        ordenacao === 'menor_preco'
          ? getPrecoRef(a) - getPrecoRef(b)
          : getPrecoRef(b) - getPrecoRef(a)
      );
    }

    return filtrados;
  }, [produtos, categoriaSelecionada, termoBusca, corFiltro, tamanhoFiltro, ordenacao, isAtacado]);

  const qtdFiltrosDrawer =
    (corFiltro ? 1 : 0) + (tamanhoFiltro ? 1 : 0) + (ordenacao !== 'recentes' ? 1 : 0);
  const temFiltroAtivo = Boolean(termoBusca || qtdFiltrosDrawer > 0);

  const precoDestaqueHero = produtoDestaqueHero
    ? isAtacado && Number(produtoDestaqueHero.preco_atacado) > 0
      ? Number(produtoDestaqueHero.preco_atacado)
      : Number(produtoDestaqueHero.preco_varejo || 0)
    : 0;

  return (
    <div className="bg-[#FAF7F5] min-h-screen text-left animate-fade-in pb-24 relative rounded-3xl">
      {/* TOAST DE CONFIRMAÇÃO */}
      {toastMensagem && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-24 md:translate-x-0 z-[120] bg-stone-900 text-stone-50 px-5 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2.5 max-w-[90vw] animate-fade-in"
        >
          <span className="w-2 h-2 rounded-full bg-lua-gold shrink-0" />
          <span>{toastMensagem}</span>
        </div>
      )}

      {/* MODAL DE ACESSO LOJISTA */}
      {modalSenhaAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Acesso Lojista"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-stone-950/60 backdrop-blur-xs"
            onClick={() => setModalSenhaAberto(false)}
          />

          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-fade-in z-10 p-6 md:p-8 text-center border border-stone-200/70">
            <button
              type="button"
              aria-label="Fechar modal"
              onClick={() => setModalSenhaAberto(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-stone-100"
            >
              <IconeFechar className="w-4 h-4" />
            </button>

            <div className="w-11 h-11 mx-auto mb-3.5 rounded-2xl bg-[#FAF7F5] border border-lua-gold/30 flex items-center justify-center text-lua-gold">
              <IconeCoroa className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-stone-900 mb-1.5">Acesso Lojista</h3>
            <p className="text-xs text-stone-500 mb-6 leading-relaxed">
              Digite seu código VIP de revendedora para liberar a tabela de atacado.
            </p>

            <form onSubmit={handleVerificarSenha} className="space-y-4">
              <div>
                <input
                  type="password"
                  autoFocus
                  autoComplete="off"
                  placeholder="Código VIP"
                  value={senhaInput}
                  onChange={(e) => {
                    setSenhaInput(e.target.value);
                    setErroSenha('');
                  }}
                  className={`w-full bg-[#FAF7F5] border rounded-xl px-4 py-3 text-center text-sm focus:outline-none tracking-widest uppercase font-semibold transition-colors ${
                    erroSenha
                      ? 'border-rose-300 focus:border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-stone-200 focus:border-lua-rose-dark text-stone-800'
                  }`}
                />
                {erroSenha && (
                  <p role="alert" className="text-[11px] text-rose-600 font-medium mt-2">
                    {erroSenha}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={validandoCodigo}
                className="w-full bg-stone-900 hover:bg-lua-rose-dark text-white py-3 rounded-xl text-xs font-semibold uppercase tracking-[0.18em] transition-all shadow-sm disabled:opacity-50"
              >
                {validandoCodigo ? 'Validando...' : 'Liberar Preços'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* GAVETA DE FILTROS */}
      {drawerFiltrosAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filtros da vitrine"
          className="fixed inset-0 z-[105] flex justify-end"
        >
          <div
            className="absolute inset-0 bg-stone-950/50 backdrop-blur-xs"
            onClick={() => setDrawerFiltrosAberto(false)}
          />

          <div className="relative z-10 w-full max-w-sm bg-white h-full shadow-2xl flex flex-col animate-fade-in">
            <div className="flex items-center justify-between px-6 py-5 border-b border-stone-100">
              <div className="flex items-center gap-2 text-stone-900">
                <IconeFiltros className="w-4 h-4" />
                <h3 className="font-serif text-lg font-medium">Filtrar e Ordenar</h3>
              </div>
              <button
                type="button"
                aria-label="Fechar filtros"
                onClick={() => setDrawerFiltrosAberto(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100"
              >
                <IconeFechar className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              <div>
                <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 block mb-3">
                  Ordenar por
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'recentes', label: 'Novidades primeiro' },
                    { id: 'menor_preco', label: 'Menor preço' },
                    { id: 'maior_preco', label: 'Maior preço' },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setOrdenacao(item.id)}
                      className={`text-left px-4 py-2.5 rounded-xl text-xs font-medium border transition-all ${
                        ordenacao === item.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-[#FAF7F5] text-stone-700 border-stone-200/80 hover:border-stone-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {opcoesTamanhos.length > 0 && (
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 block mb-3">
                    Tamanho
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {opcoesTamanhos.map((tam) => {
                      const ativo = tamanhoFiltro === tam;
                      return (
                        <button
                          type="button"
                          key={tam}
                          onClick={() => setTamanhoFiltro(ativo ? '' : tam)}
                          className={`min-w-11 h-10 px-3 rounded-xl text-xs font-semibold border transition-all ${
                            ativo
                              ? 'bg-lua-rose-dark text-white border-lua-rose-dark'
                              : 'bg-white text-stone-700 border-stone-200 hover:border-stone-800'
                          }`}
                        >
                          {tam}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {opcoesCores.length > 0 && (
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 block mb-3">
                    Cor
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {opcoesCores.map((cor) => {
                      const ativa = corFiltro === cor;
                      return (
                        <button
                          type="button"
                          key={cor}
                          onClick={() => setCorFiltro(ativa ? '' : cor)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium border transition-all ${
                            ativa
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-[#FAF7F5] text-stone-700 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          <span
                            style={{ background: getCorSwatch(cor) }}
                            className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          />
                          {cor}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 border-t border-stone-100 flex gap-2.5 bg-[#FAF7F5]">
              {qtdFiltrosDrawer > 0 && (
                <button
                  type="button"
                  onClick={limparFiltrosBusca}
                  className="px-4 py-3 rounded-xl text-xs font-semibold text-stone-600 bg-white border border-stone-200 hover:bg-stone-50"
                >
                  Limpar
                </button>
              )}
              <button
                type="button"
                onClick={() => setDrawerFiltrosAberto(false)}
                className="flex-1 py-3 rounded-xl text-xs font-semibold uppercase tracking-[0.16em] bg-stone-900 hover:bg-lua-rose-dark text-white transition-colors"
              >
                Ver {produtosFiltrados.length} {produtosFiltrados.length === 1 ? 'peça' : 'peças'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. BARRA DE ANÚNCIOS (ANNOUNCEMENT BAR) */}
      <div className="bg-stone-900 text-stone-200 text-[10px] md:text-[11px] uppercase tracking-[0.18em] py-2.5 px-4 rounded-t-3xl flex items-center justify-center text-center gap-3 flex-wrap">
        <span>Pix e Cartão via InfinitePay</span>
        <span className="text-lua-gold hidden sm:inline">•</span>
        <span className="hidden sm:inline">Envio para todo o Brasil</span>
        <span className="text-lua-gold hidden md:inline">•</span>
        <button
          type="button"
          onClick={handleToggleAtacado}
          className="text-lua-gold hover:underline font-semibold"
        >
          {isAtacado ? 'Tabela Atacado Ativa (Sair)' : 'Condições especiais para Atacado'}
        </button>
      </div>

      {/* 2. HERO EDITORIAL SPLIT COM FOTO REAL DA COLEÇÃO */}
      <section className="relative overflow-hidden rounded-b-[1.75rem] md:rounded-b-[2.25rem] bg-gradient-to-br from-[#231D1B] via-[#322725] to-[#1B1615] mb-7 md:mb-10 shadow-lg">
        <div className="absolute inset-0 overflow-hidden opacity-35 pointer-events-none">
          <div className="absolute -top-24 -left-20 w-96 h-96 bg-lua-rose-dark rounded-full mix-blend-screen filter blur-[110px]" />
          <div className="absolute -bottom-24 right-1/3 w-80 h-80 bg-lua-gold rounded-full mix-blend-screen filter blur-[110px] opacity-50" />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Coluna Esquerda: Editorial + CTA */}
          <div className="lg:col-span-7 p-6 sm:p-10 md:p-14 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-stone-300 font-medium">
                <IconeLua className="w-3.5 h-3.5 text-lua-gold" />
                Nova Coleção
              </span>

              <button
                type="button"
                onClick={handleToggleAtacado}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] font-semibold border transition-all backdrop-blur-md ${
                  isAtacado
                    ? 'bg-lua-rose-dark text-white border-lua-rose-dark hover:bg-rose-700'
                    : 'bg-white/10 text-stone-100 hover:bg-white/20 border-white/15'
                }`}
              >
                <IconeCoroa className="w-3.5 h-3.5 text-lua-gold" />
                {isAtacado ? 'Atacado Ativo' : 'Acesso Lojista'}
              </button>
            </div>

            <div className="max-w-xl">
              <h1 className="font-serif text-3xl sm:text-5xl md:text-[54px] text-white font-normal leading-[1.08] tracking-tight">
                Noites leves, <br className="hidden sm:block" />
                <span className="text-lua-rose-light italic font-light">conforto que abraça.</span>
              </h1>
              <p className="text-xs sm:text-sm text-stone-300/90 mt-4 max-w-md leading-relaxed font-light">
                {isAtacado
                  ? 'Tabela exclusiva de revenda liberada. Monte seu pedido com valores de atacado direto pela vitrine.'
                  : 'Pijamas pensados para o seu descanso com modelagem leve, toque macio e acabamento de boutique.'}
              </p>

              <div className="mt-6 md:mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => catalogoRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-6 py-3 rounded-full bg-white text-stone-900 hover:bg-lua-rose-light text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors shadow-md"
                >
                  Explorar coleção
                </button>
                {produtoDestaqueHero && (
                  <button
                    type="button"
                    onClick={() => setProdutoModalHeroId(produtoDestaqueHero.id)}
                    className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors backdrop-blur-sm"
                  >
                    Ver peça destaque
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Coluna Direita: Fotografia Editorial do Produto em Destaque */}
          <div className="lg:col-span-5 relative h-72 sm:h-96 lg:h-[480px] bg-stone-900/50 overflow-hidden">
            {fotosHero[0] ? (
              <>
                <img
                  src={fotosHero[0]}
                  alt={produtoDestaqueHero?.nome || 'Coleção Lua de Pijama'}
                  className="w-full h-full object-cover object-center transition-transform duration-1000 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#1B1615]/60 lg:via-transparent lg:to-transparent pointer-events-none" />

                {/* Card Flutuante Clicável da Peça */}
                {produtoDestaqueHero && (
                  <button
                    type="button"
                    onClick={() => setProdutoModalHeroId(produtoDestaqueHero.id)}
                    className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-64 text-left bg-white/92 hover:bg-white backdrop-blur-md p-3.5 rounded-2xl shadow-xl transition-all group flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase tracking-[0.18em] text-lua-rose-dark font-semibold block">
                        {produtoDestaqueHero.tag || 'Destaque da semana'}
                      </span>
                      <span className="font-serif text-sm text-stone-900 block truncate mt-0.5">
                        {produtoDestaqueHero.nome}
                      </span>
                      <span className="text-xs font-semibold text-stone-700 tabular-nums">
                        {formatarMoeda(precoDestaqueHero)}
                      </span>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-stone-900 text-white group-hover:bg-lua-rose-dark flex items-center justify-center shrink-0 transition-colors">
                      <IconeSeta className="w-3.5 h-3.5" />
                    </span>
                  </button>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 p-8">
                <IconeLua className="w-12 h-12 text-lua-gold/60 mb-3" />
                <span className="font-serif text-xl text-stone-300 italic">Lua de Pijama</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. FAIXA DE CONFIANÇA (TRUST STRIP) */}
      <section className="max-w-6xl mx-auto px-3 md:px-4 mb-10 md:mb-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {[
            { icone: IconeEscudo, titulo: 'Compra Segura', sub: 'Checkout criptografado' },
            { icone: IconeEnvio, titulo: 'Pronta Entrega', sub: 'Envio ágil com rastreio' },
            { icone: IconeTroca, titulo: 'Troca Facilitada', sub: 'Atendimento humanizado' },
            { icone: IconeCoroa, titulo: 'Varejo & Atacado', sub: 'Condições para lojistas' },
          ].map((item) => {
            const Icone = item.icone;
            return (
              <div
                key={item.titulo}
                className="bg-white border border-stone-200/70 rounded-2xl p-3.5 md:p-4 flex items-center gap-3 shadow-2xs"
              >
                <span className="w-9 h-9 rounded-xl bg-[#FAF7F5] border border-stone-200/80 flex items-center justify-center text-lua-rose-dark shrink-0">
                  <Icone className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-900 truncate">{item.titulo}</p>
                  <p className="text-[11px] text-stone-400 truncate">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. ATALHOS VISUAIS DE CATEGORIAS (COM FOTO AUTOMÁTICA) */}
      {!carregando && !erroVitrine && categoriasComCapa.length > 1 && (
        <section className="max-w-6xl mx-auto px-3 md:px-4 mb-10 md:mb-14">
          <div className="flex items-end justify-between mb-4 md:mb-5">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block">
                Navegue por estilo
              </span>
              <h2 className="font-serif text-xl md:text-2xl text-stone-900 mt-0.5">
                Categorias da Coleção
              </h2>
            </div>
            {categoriaSelecionada !== 'Todas' && (
              <button
                type="button"
                onClick={() => setCategoriaSelecionada('Todas')}
                className="text-xs font-semibold text-lua-rose-dark hover:underline"
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="flex gap-3.5 md:gap-5 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {categoriasComCapa.map((cat) => {
              const ativa = categoriaSelecionada === cat.nome;
              return (
                <button
                  type="button"
                  key={cat.nome}
                  onClick={() => selecionarCategoriaERolar(ativa ? 'Todas' : cat.nome)}
                  className={`group relative shrink-0 w-36 sm:w-44 md:w-48 aspect-[4/5] rounded-2xl overflow-hidden text-left border-2 transition-all ${
                    ativa
                      ? 'border-lua-rose-dark shadow-md'
                      : 'border-transparent hover:border-stone-300'
                  }`}
                >
                  {cat.foto ? (
                    <img
                      src={cat.foto}
                      alt={cat.nome}
                      loading="lazy"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#EFE9E3] flex items-center justify-center text-stone-300">
                      <IconeLua className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/15 to-transparent" />
                  <div className="absolute inset-x-3 bottom-3">
                    <span className="font-serif text-white text-sm md:text-base block leading-tight">
                      {cat.nome}
                    </span>
                    <span className="text-[10px] text-stone-300 uppercase tracking-wider">
                      {cat.qtd} {cat.qtd === 1 ? 'modelo' : 'modelos'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. ÂNCORA DO CATÁLOGO COMPLETO */}
      <div ref={catalogoRef} className="max-w-6xl mx-auto px-3 md:px-4 scroll-mt-24">
        <div className="text-center mb-6">
          <span className="text-[10px] uppercase tracking-[0.22em] text-stone-400 font-medium block">
            Vitrine Online
          </span>
          <h2 className="font-serif text-2xl md:text-3xl text-stone-900 mt-1">
            {categoriaSelecionada === 'Todas' ? 'Toda a Coleção' : categoriaSelecionada}
          </h2>
        </div>

        {/* ABAS DE CATEGORIA */}
        {!carregando && !erroVitrine && categoriasAtivas.length > 0 && (
          <nav
            aria-label="Categorias de produtos"
            className="relative max-w-5xl mx-auto mb-7 border-b border-stone-200/80"
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#FAF7F5] to-transparent z-10 md:hidden" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#FAF7F5] to-transparent z-10 md:hidden" />

            <div className="overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="flex items-center gap-6 md:gap-9 w-max mx-auto px-4 md:px-2">
                <button
                  type="button"
                  onClick={() => setCategoriaSelecionada('Todas')}
                  className={`relative shrink-0 py-3.5 text-xs tracking-[0.16em] uppercase transition-colors ${
                    categoriaSelecionada === 'Todas'
                      ? 'text-stone-900 font-semibold'
                      : 'text-stone-400 hover:text-stone-700 font-medium'
                  }`}
                >
                  Toda a Coleção
                  {categoriaSelecionada === 'Todas' && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900 rounded-full" />
                  )}
                </button>

                {categoriasAtivas.map((cat) => {
                  const ativa = categoriaSelecionada === cat;
                  return (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setCategoriaSelecionada(cat)}
                      className={`relative shrink-0 py-3.5 text-xs tracking-[0.16em] uppercase transition-colors ${
                        ativa
                          ? 'text-lua-rose-dark font-semibold'
                          : 'text-stone-400 hover:text-stone-700 font-medium'
                      }`}
                    >
                      {cat}
                      {ativa && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        )}

        {/* BUSCA + BOTÃO DE FILTROS */}
        {!carregando && !erroVitrine && produtos.length > 0 && (
          <div className="max-w-5xl mx-auto mb-6 md:mb-8">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex-1 relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                  <IconeBusca className="w-4 h-4" />
                </span>
                <input
                  type="search"
                  aria-label="Buscar produtos"
                  placeholder="Buscar pijama, tecido ou coleção..."
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200/80 rounded-xl text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => setDrawerFiltrosAberto(true)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
                  qtdFiltrosDrawer > 0
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-700 border-stone-200/80 hover:border-stone-400'
                }`}
              >
                <IconeFiltros className="w-4 h-4" />
                <span>Filtros</span>
                {qtdFiltrosDrawer > 0 && (
                  <span className="w-5 h-5 rounded-full bg-lua-rose-dark text-white text-[10px] flex items-center justify-center">
                    {qtdFiltrosDrawer}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 mt-3 px-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                {corFiltro && (
                  <button
                    type="button"
                    onClick={() => setCorFiltro('')}
                    className="inline-flex items-center gap-1.5 text-[11px] bg-white border border-stone-200 text-stone-700 px-2.5 py-1 rounded-full hover:border-rose-300"
                  >
                    Cor: {corFiltro} <span className="text-stone-400">×</span>
                  </button>
                )}
                {tamanhoFiltro && (
                  <button
                    type="button"
                    onClick={() => setTamanhoFiltro('')}
                    className="inline-flex items-center gap-1.5 text-[11px] bg-white border border-stone-200 text-stone-700 px-2.5 py-1 rounded-full hover:border-rose-300"
                  >
                    Tam: {tamanhoFiltro} <span className="text-stone-400">×</span>
                  </button>
                )}
                {ordenacao !== 'recentes' && (
                  <button
                    type="button"
                    onClick={() => setOrdenacao('recentes')}
                    className="inline-flex items-center gap-1.5 text-[11px] bg-white border border-stone-200 text-stone-700 px-2.5 py-1 rounded-full hover:border-rose-300"
                  >
                    {ordenacao === 'menor_preco' ? 'Menor preço' : 'Maior preço'}{' '}
                    <span className="text-stone-400">×</span>
                  </button>
                )}
              </div>

              <span className="text-[11px] text-stone-400 font-medium ml-auto">
                {produtosFiltrados.length} {produtosFiltrados.length === 1 ? 'peça' : 'peças'}
              </span>
            </div>
          </div>
        )}

        {/* GRID EDITORIAL DE PRODUTOS */}
        {carregando ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3.5 gap-y-8 md:gap-x-7 md:gap-y-10">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse space-y-3">
                <div className="bg-stone-200/70 aspect-[3/4] w-full rounded-2xl" />
                <div className="h-3 bg-stone-200/70 rounded w-1/3" />
                <div className="h-4 bg-stone-200/70 rounded w-4/5" />
                <div className="h-4 bg-stone-200/70 rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : erroVitrine ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-rose-100 shadow-xs max-w-lg mx-auto px-6">
            <h3 className="text-xl font-serif text-stone-900 mb-2">Falha ao carregar a vitrine</h3>
            <p className="text-xs md:text-sm text-stone-500 leading-relaxed">{erroVitrine}</p>
            <button
              type="button"
              onClick={fetchProdutos}
              className="mt-6 text-white bg-stone-900 px-6 py-2.5 rounded-full font-semibold text-xs uppercase tracking-[0.16em] hover:bg-lua-rose-dark transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        ) : produtosFiltrados.length === 0 ? (
          <div className="text-center py-16 md:py-20 bg-white rounded-3xl border border-stone-200/60 max-w-lg mx-auto px-6">
            <IconeLua className="w-8 h-8 mx-auto mb-3 text-lua-gold" />
            <h3 className="text-xl font-serif text-stone-900 mb-2">Nenhuma peça encontrada</h3>
            <p className="text-xs md:text-sm text-stone-500 leading-relaxed">
              Não encontramos pijamas com essa combinação no momento.
            </p>
            {(categoriaSelecionada !== 'Todas' || temFiltroAtivo) && (
              <button
                type="button"
                onClick={() => {
                  setCategoriaSelecionada('Todas');
                  limparFiltrosBusca();
                }}
                className="mt-6 text-white bg-stone-900 px-6 py-2.5 rounded-full font-semibold text-xs uppercase tracking-[0.16em] hover:bg-lua-rose-dark transition-colors"
              >
                Ver toda a coleção
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3.5 gap-y-8 md:gap-x-7 md:gap-y-12">
            {produtosFiltrados.map((prod) => (
              <ProdutoVitrine
                key={prod.id}
                produto={prod}
                onAdicionarProduto={onAdicionarProduto}
                isAtacado={isAtacado}
                onNotificar={mostrarToast}
                abrirExternamente={produtoModalHeroId === prod.id}
                onFecharExterno={() => setProdutoModalHeroId(null)}
              />
            ))}
          </div>
        )}

        {/* 6. BANNER EDITORIAL DE ATACADO / REVENDA */}
        <section className="mt-16 md:mt-20 relative overflow-hidden rounded-3xl bg-[#EFE8E2] border border-stone-200/80 p-6 sm:p-10 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-lua-rose-dark font-semibold mb-2">
              <IconeCoroa className="w-3.5 h-3.5 text-lua-gold" />
              Programa de Revendedoras
            </span>
            <h2 className="font-serif text-2xl md:text-3xl text-stone-900 leading-tight">
              Leve a Lua de Pijama para sua loja ou clientes.
            </h2>
            <p className="text-xs md:text-sm text-stone-600 mt-2 leading-relaxed">
              Trabalhamos com tabela diferenciada no atacado, grade variada do PP ao GG e envio rápido para todo o Brasil.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={handleToggleAtacado}
              className="px-6 py-3 rounded-full bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors shadow-xs"
            >
              {isAtacado ? 'Voltar ao Varejo' : 'Acessar Tabela Atacado'}
            </button>
            <a
              href={`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent('Olá! Tenho interesse em revender Lua de Pijama no atacado.')}`}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 rounded-full bg-white hover:bg-stone-50 text-stone-800 border border-stone-300/80 text-xs font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-2"
            >
              <IconeWhats className="w-4 h-4 text-emerald-600" />
              Falar no WhatsApp
            </a>
          </div>
        </section>

        {/* 7. PROVA SOCIAL ("QUEM VESTE LUA DE PIJAMA") */}
        <section className="mt-14 md:mt-20">
          <div className="text-center mb-8">
            <span className="text-[10px] uppercase tracking-[0.22em] text-stone-400 font-medium block">
              Avaliações Reais
            </span>
            <h2 className="font-serif text-2xl md:text-3xl text-stone-900 mt-1">
              Quem veste Lua de Pijama
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {DEPOIMENTOS_CLIENTES.map((dep) => (
              <blockquote
                key={dep.nome}
                className="bg-white border border-stone-200/75 rounded-3xl p-6 flex flex-col justify-between gap-4 shadow-2xs"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-lua-gold mb-3">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <IconeEstrela key={s} />
                    ))}
                  </div>
                  <p className="text-xs md:text-sm text-stone-600 leading-relaxed">
                    “{dep.texto}”
                  </p>
                </div>
                <footer className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-stone-900 block">{dep.nome}</span>
                    <span className="text-[11px] text-stone-400">{dep.cidade}</span>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-lua-rose-dark bg-[#FAF7F5] px-2.5 py-1 rounded-full border border-stone-200/70">
                    {dep.peca}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      </div>

      {/* 8. BOTÃO FLUTUANTE DISCRETO DE WHATSAPP */}
      <a
        href={`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent('Olá! Estou na loja online da Lua de Pijama e gostaria de tirar uma dúvida.')}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Atendimento via WhatsApp"
        className="fixed bottom-5 right-5 z-[90] inline-flex items-center gap-2 bg-stone-900 hover:bg-emerald-700 text-white px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all text-xs font-semibold"
      >
        <IconeWhats className="w-4 h-4 text-emerald-400" />
        <span className="hidden sm:inline">Dúvida no tamanho?</span>
      </a>
    </div>
  );
}