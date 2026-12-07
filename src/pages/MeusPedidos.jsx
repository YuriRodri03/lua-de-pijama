import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../services/supabase';

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function normalizarStatus(status) {
  const valor = (status || 'pendente').toLowerCase().trim();
  if (valor === 'pago' || valor === 'aprovado') return 'pago';
  if (valor === 'cancelado' || valor === 'expirado') return 'cancelado';
  return 'pendente';
}

const CONFIG_STATUS = {
  pago: {
    label: 'Pagamento confirmado',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    ponto: 'bg-emerald-500',
  },
  pendente: {
    label: 'Aguardando pagamento',
    badge: 'bg-amber-50 text-amber-900 border-amber-200/80',
    ponto: 'bg-amber-500 animate-pulse',
  },
  cancelado: {
    label: 'Cancelado',
    badge: 'bg-rose-50 text-rose-800 border-rose-200/80',
    ponto: 'bg-rose-500',
  },
};

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS
// -------------------------------------------------------------------------
const IconeVoltar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const IconeSacola = ({ className = 'w-6 h-6' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

const IconeQrCode = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 13.5h2.25v2.25H13.5V13.5zm4.5 0h2.25v2.25H18V13.5zm-4.5 4.5h2.25v2.25H13.5V18zm4.5 0h2.25v2.25H18V18z" />
  </svg>
);

const IconeCopiar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
  </svg>
);

const IconeCheck = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

const IconeAtualizar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

export default function MeusPedidos({ setView }) {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const [filtroStatus, setFiltroStatus] = useState('todos'); // 'todos' | 'pendente' | 'pago'
  const [pixAberto, setPixAberto] = useState(null);
  const [copiadoId, setCopiadoId] = useState(null);
  const [erroQrIds, setErroQrIds] = useState({});

  const irPara = useCallback(
    (destino) => {
      if (typeof setView === 'function') setView(destino);
    },
    [setView]
  );

  const buscarPedidos = useCallback(
    async (silencioso = false) => {
      try {
        if (silencioso) {
          setAtualizando(true);
        } else {
          setCarregando(true);
        }
        setErro('');

        // Valida o usuário autenticado junto ao servidor do Supabase
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          irPara('login');
          return;
        }

        // Seleciona apenas campos necessários ao cliente (evita vazamento de colunas internas)
        const { data, error } = await supabase
          .from('vendas')
          .select('id, total, status_pagamento, pix_copia_cola')
          .eq('cliente_nome', user.id)
          .order('id', { ascending: false });

        if (error) throw error;
        setPedidos(data || []);
      } catch (err) {
        console.error('Erro ao buscar pedidos:', err.message);
        setErro('Não foi possível carregar seus pedidos agora. Tente novamente.');
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [irPara]
  );

  useEffect(() => {
    buscarPedidos(false);
  }, [buscarPedidos]);

  const copiarCodigoPix = async (pedido) => {
    if (!pedido.pix_copia_cola) return;

    try {
      await navigator.clipboard.writeText(pedido.pix_copia_cola);
      setCopiadoId(pedido.id);
      setTimeout(() => {
        setCopiadoId((atual) => (atual === pedido.id ? null : atual));
      }, 2500);
    } catch {
      // Fallback para navegadores sem suporte à Clipboard API
      const textarea = document.createElement('textarea');
      textarea.value = pedido.pix_copia_cola;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);

      setCopiadoId(pedido.id);
      setTimeout(() => {
        setCopiadoId((atual) => (atual === pedido.id ? null : atual));
      }, 2500);
    }
  };

  const contadores = useMemo(() => {
    let pendente = 0;
    let pago = 0;
    pedidos.forEach((p) => {
      const st = normalizarStatus(p.status_pagamento);
      if (st === 'pendente') pendente += 1;
      if (st === 'pago') pago += 1;
    });
    return { todos: pedidos.length, pendente, pago };
  }, [pedidos]);

  const pedidosFiltrados = useMemo(() => {
    if (filtroStatus === 'todos') return pedidos;
    return pedidos.filter((p) => normalizarStatus(p.status_pagamento) === filtroStatus);
  }, [pedidos, filtroStatus]);

  return (
    <div className="bg-[#FAF7F5] min-h-[75vh] py-6 md:py-10 px-3 sm:px-6 rounded-3xl animate-fade-in">
      <div className="max-w-3xl mx-auto text-left">
        {/* Cabeçalho Editorial */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/80 mb-6">
          <div>
            <button
              type="button"
              onClick={() => irPara('loja')}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 hover:text-lua-rose-dark transition-colors mb-2.5"
            >
              <IconeVoltar className="w-3.5 h-3.5" />
              Voltar para a loja
            </button>
            <h1 className="font-serif text-2xl md:text-3xl text-stone-900 font-normal tracking-tight">
              Meus Pedidos
            </h1>
            <p className="text-xs md:text-sm text-stone-500 mt-1">
              Acompanhe o status e realize pagamentos pendentes via Pix.
            </p>
          </div>

          {!carregando && pedidos.length > 0 && (
            <button
              type="button"
              onClick={() => buscarPedidos(true)}
              disabled={atualizando}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-stone-200/80 text-xs font-medium text-stone-700 hover:border-stone-400 transition-all disabled:opacity-50"
            >
              <IconeAtualizar className={`w-3.5 h-3.5 ${atualizando ? 'animate-spin' : ''}`} />
              {atualizando ? 'Atualizando...' : 'Atualizar'}
            </button>
          )}
        </div>

        {/* Abas de Filtro por Status */}
        {!carregando && !erro && pedidos.length > 0 && (
          <nav aria-label="Filtrar pedidos" className="flex items-center gap-6 border-b border-stone-200/70 mb-6">
            {[
              { id: 'todos', label: 'Todos', qtd: contadores.todos },
              { id: 'pendente', label: 'Pendentes', qtd: contadores.pendente },
              { id: 'pago', label: 'Pagos', qtd: contadores.pago },
            ].map((aba) => {
              const ativa = filtroStatus === aba.id;
              return (
                <button
                  type="button"
                  key={aba.id}
                  onClick={() => setFiltroStatus(aba.id)}
                  className={`relative py-3 text-xs uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-1.5 ${
                    ativa
                      ? 'text-stone-900 font-semibold'
                      : 'text-stone-400 hover:text-stone-700 font-medium'
                  }`}
                >
                  <span>{aba.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      ativa ? 'bg-stone-900 text-white' : 'bg-stone-200/70 text-stone-500'
                    }`}
                  >
                    {aba.qtd}
                  </span>
                  {ativa && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Estados: Carregando / Erro / Vazio / Lista */}
        {carregando ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-stone-200/60 p-5 animate-pulse space-y-4"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-2">
                    <div className="h-3 bg-stone-200/70 rounded w-24" />
                    <div className="h-6 bg-stone-200/70 rounded w-32" />
                  </div>
                  <div className="h-6 bg-stone-200/70 rounded-full w-32" />
                </div>
                <div className="h-10 bg-stone-100 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : erro ? (
          <div className="text-center py-14 bg-white rounded-3xl border border-rose-100 px-6">
            <h3 className="font-serif text-xl text-stone-900 mb-2">Erro ao carregar pedidos</h3>
            <p className="text-xs md:text-sm text-stone-500 max-w-sm mx-auto">{erro}</p>
            <button
              type="button"
              onClick={() => buscarPedidos(false)}
              className="mt-6 px-6 py-2.5 rounded-full bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        ) : pedidos.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-stone-200/70 px-6">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#FAF7F5] border border-stone-200/80 flex items-center justify-center text-stone-400">
              <IconeSacola className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl text-stone-900 mb-1.5">Você ainda não fez pedidos</h3>
            <p className="text-xs md:text-sm text-stone-500 max-w-sm mx-auto leading-relaxed">
              Quando finalizar uma compra na Lua de Pijama, ela aparecerá aqui para acompanhamento.
            </p>
            <button
              type="button"
              onClick={() => irPara('loja')}
              className="mt-6 px-6 py-3 rounded-full bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              Explorar a coleção
            </button>
          </div>
        ) : pedidosFiltrados.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-stone-200/70 px-6">
            <p className="text-sm text-stone-500">Nenhum pedido encontrado neste filtro.</p>
            <button
              type="button"
              onClick={() => setFiltroStatus('todos')}
              className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-lua-rose-dark hover:underline"
            >
              Ver todos os pedidos
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {pedidosFiltrados.map((pedido) => {
              const statusNorm = normalizarStatus(pedido.status_pagamento);
              const estilo = CONFIG_STATUS[statusNorm];
              const isAberto = pixAberto === pedido.id;
              const temPix = Boolean(pedido.pix_copia_cola);
              const foiCopiado = copiadoId === pedido.id;

              return (
                <article
                  key={pedido.id}
                  className="bg-white border border-stone-200/75 rounded-2xl p-5 md:p-6 shadow-2xs transition-all"
                >
                  {/* Cabeçalho do Card */}
                  <div className="flex flex-wrap justify-between items-start gap-3 pb-4 border-b border-stone-100">
                    <div>
                      <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-[0.16em]">
                        Pedido #{pedido.id}
                      </span>
                      <div className="text-xl md:text-2xl font-medium text-stone-900 mt-1 tabular-nums">
                        {formatarMoeda(pedido.total)}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1 rounded-full border ${estilo.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${estilo.ponto}`} />
                      {estilo.label}
                    </span>
                  </div>

                  {/* Área de Pagamento Pix (apenas quando pendente) */}
                  {statusNorm === 'pendente' && (
                    <div className="mt-4">
                      {isAberto ? (
                        <div className="bg-[#FAF7F5] border border-stone-200/70 p-4 md:p-6 rounded-2xl space-y-4 animate-fade-in">
                          <div className="text-center">
                            <p className="text-sm font-medium text-stone-800">
                              Finalize seu pagamento via Pix
                            </p>
                            <p className="text-xs text-stone-500 mt-1">
                              Escaneie o QR Code no app do seu banco ou use o código Copia e Cola.
                            </p>
                          </div>

                          {temPix ? (
                            <>
                              {!erroQrIds[pedido.id] && (
                                <div className="flex justify-center">
                                  <div className="p-3 bg-white rounded-2xl border border-stone-200/80 shadow-xs">
                                    <img
                                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                                        pedido.pix_copia_cola
                                      )}`}
                                      alt={`QR Code Pix do pedido #${pedido.id}`}
                                      loading="lazy"
                                      onError={() =>
                                        setErroQrIds((prev) => ({ ...prev, [pedido.id]: true }))
                                      }
                                      className="w-40 h-40 object-contain"
                                    />
                                  </div>
                                </div>
                              )}

                              <div className="bg-white p-2.5 rounded-xl border border-stone-200/80 flex items-center justify-between gap-2">
                                <span className="text-xs font-mono text-stone-600 truncate pl-1.5 select-all">
                                  {pedido.pix_copia_cola}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => copiarCodigoPix(pedido)}
                                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-all ${
                                    foiCopiado
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-stone-900 hover:bg-lua-rose-dark text-white'
                                  }`}
                                >
                                  {foiCopiado ? (
                                    <>
                                      <IconeCheck className="w-3.5 h-3.5" />
                                      Copiado
                                    </>
                                  ) : (
                                    <>
                                      <IconeCopiar className="w-3.5 h-3.5" />
                                      Copiar
                                    </>
                                  )}
                                </button>
                              </div>

                              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                                <button
                                  type="button"
                                  onClick={() => buscarPedidos(true)}
                                  disabled={atualizando}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-lua-rose-dark hover:underline disabled:opacity-50"
                                >
                                  <IconeAtualizar className={`w-3.5 h-3.5 ${atualizando ? 'animate-spin' : ''}`} />
                                  Já paguei • Verificar confirmação
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPixAberto(null)}
                                  className="text-xs text-stone-400 hover:text-stone-700 transition-colors"
                                >
                                  Ocultar dados do Pix
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="text-center py-3">
                              <p className="text-xs text-stone-500">
                                O código Pix deste pedido ainda não está disponível. Entre em contato pelo WhatsApp.
                              </p>
                              <button
                                type="button"
                                onClick={() => setPixAberto(null)}
                                className="mt-3 text-xs text-stone-400 hover:text-stone-700 underline"
                              >
                                Fechar
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPixAberto(pedido.id)}
                          className="w-full py-3 rounded-xl bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.18em] transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
                        >
                          <IconeQrCode className="w-4 h-4" />
                          Pagar com Pix
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}