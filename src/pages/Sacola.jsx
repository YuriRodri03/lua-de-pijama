import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function getPrimeiraFoto(fotoUrl) {
  if (!fotoUrl) return null;
  if (Array.isArray(fotoUrl)) return fotoUrl[0] || null;
  if (typeof fotoUrl === 'string') {
    try {
      const parsed = JSON.parse(fotoUrl);
      if (Array.isArray(parsed)) return parsed[0] || null;
    } catch {
      // Segue como URL única
    }
    return fotoUrl;
  }
  return null;
}

function extrairCorETamanho(item) {
  if (item.cor_selecionada && item.tamanho_selecionado) {
    return {
      nomeBase: (item.nome || '').split(' | ')[0].trim(),
      cor: item.cor_selecionada,
      tamanho: item.tamanho_selecionado,
    };
  }

  const partes = (item.nome || '').split('|');
  const nomeBase = (partes[0] || '').trim();
  const variacaoTexto = (partes[1] || '').trim();
  const [cor = '', tamanho = ''] = variacaoTexto.split(' - ').map((s) => s.trim());

  return { nomeBase, cor, tamanho };
}

function aplicarMascaraWhatsapp(valor) {
  const digits = valor.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeVoltar = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const IconeSacola = ({ className = 'w-6 h-6' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

const IconeLua = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const IconeLixeira = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const IconeCadeado = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
  </svg>
);

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

export default function Sacola({
  carrinho = [],
  setCarrinho,
  handleRemoverDaSacola,
  valorTotalSacola,
  setView,
}) {
  const [gerandoPagamento, setGerandoPagamento] = useState(false);
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroCheckout, setErroCheckout] = useState('');
  const [avisoEstoque, setAvisoEstoque] = useState('');

  const irPara = (destino) => {
    if (typeof setView === 'function') setView(destino);
  };

  // Busca dados do cliente autenticado
  useEffect(() => {
    let ativo = true;

    async function carregarDadosDoUsuario() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!ativo) return;

        if (user) {
          const { data: cliente } = await supabase
            .from('clientes')
            .select('nome, whatsapp')
            .eq('auth_user_id', user.id)
            .maybeSingle();

          if (!ativo) return;

          const nomePadrao =
            cliente?.nome ||
            user.user_metadata?.nome ||
            user.user_metadata?.full_name ||
            '';
          const telPadrao = cliente?.whatsapp || user.user_metadata?.whatsapp || '';

          setClienteNome(nomePadrao);
          if (telPadrao) setClienteTelefone(aplicarMascaraWhatsapp(telPadrao));
        }
      } catch (error) {
        console.error('Erro ao carregar dados do cliente:', error.message);
      } finally {
        if (ativo) setCarregandoDados(false);
      }
    }

    carregarDadosDoUsuario();
    return () => {
      ativo = false;
    };
  }, []);

  const totalCalculado = useMemo(() => {
    if (carrinho.length === 0) return 0;
    const soma = carrinho.reduce(
      (acc, item) => acc + Number(item.preco_varejo || 0) * Number(item.quantidade || 1),
      0
    );
    return soma > 0 ? soma : Number(valorTotalSacola || 0);
  }, [carrinho, valorTotalSacola]);

  const totalPecas = useMemo(
    () => carrinho.reduce((acc, item) => acc + Number(item.quantidade || 1), 0),
    [carrinho]
  );

  const alterarQuantidade = (item, delta) => {
    setAvisoEstoque('');
    setErroCheckout('');

    if (typeof setCarrinho !== 'function') return;

    const novaQtd = Number(item.quantidade || 1) + delta;
    if (novaQtd <= 0) {
      if (typeof handleRemoverDaSacola === 'function') {
        handleRemoverDaSacola(item.id);
      }
      return;
    }

    const limiteEstoque = Number(item.quantidade_estoque || 0);
    if (limiteEstoque > 0 && novaQtd > limiteEstoque) {
      setAvisoEstoque(`Limite disponível em estoque atingido para "${extrairCorETamanho(item).nomeBase}".`);
      return;
    }

    setCarrinho((prev) =>
      prev.map((prod) => (prod.id === item.id ? { ...prod, quantidade: novaQtd } : prod))
    );
  };

  const handleFinalizarCompra = async () => {
    setErroCheckout('');
    setAvisoEstoque('');

    if (carrinho.length === 0) return;

    const nomeLimpo = clienteNome.trim();
    const digitsTelefone = clienteTelefone.replace(/\D/g, '');

    if (nomeLimpo.length < 3) {
      setErroCheckout('Informe seu nome completo para identificarmos o pedido.');
      return;
    }
    if (digitsTelefone.length < 10 || digitsTelefone.length > 11) {
      setErroCheckout('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).');
      return;
    }

    setGerandoPagamento(true);

    try {
      // Valida sessão ativa direto com o servidor Auth
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setErroCheckout('Entre na sua conta para finalizar o pedido com segurança.');
        setGerandoPagamento(false);
        setTimeout(() => irPara('login'), 900);
        return;
      }

      // Monta payload estruturado sem depender de parsing de string no servidor
      const itensEstruturados = carrinho.map((item) => {
        const { nomeBase, cor, tamanho } = extrairCorETamanho(item);
        return {
          id_base: item.id_base || item.id,
          nome: item.nome,
          nome_base: nomeBase,
          cor,
          tamanho,
          quantidade: Number(item.quantidade || 1),
          modo_preco: item.modo_preco === 'atacado' ? 'atacado' : 'varejo',
        };
      });

      // 1. Cria pedido, valida preços reais e dá baixa atômica no estoque via RPC
      const { data: pedidoCriado, error: erroRpc } = await supabase.rpc('finalizar_pedido_online', {
        p_cliente_nome: nomeLimpo,
        p_cliente_telefone: clienteTelefone,
        p_itens: itensEstruturados,
      });

      if (erroRpc) throw erroRpc;
      if (!pedidoCriado?.id) {
        throw new Error('Não foi possível registrar seu pedido. Tente novamente.');
      }

      // 2. Gera o link de pagamento na InfinitePay usando os itens validados pelo banco
      const { data: checkoutData, error: erroPagamento } = await supabase.functions.invoke(
        'criar-pagamento-infinitepay',
        {
          body: {
            pedidoId: pedidoCriado.id,
            itens: pedidoCriado.itens_validados || carrinho,
          },
        }
      );

      if (erroPagamento) throw erroPagamento;

      const checkoutUrl = checkoutData?.checkoutUrl;
      if (typeof checkoutUrl === 'string' && checkoutUrl.startsWith('https://')) {
        if (typeof setCarrinho === 'function') setCarrinho([]);
        window.location.href = checkoutUrl;
        return;
      }

      throw new Error('Link de pagamento indisponível. Seu pedido foi salvo em Meus Pedidos.');
    } catch (error) {
      console.error('Erro no checkout:', error);
      const msg = (error?.message || '').toLowerCase();

      if (msg.includes('estoque insuficiente')) {
        setErroCheckout(error.message);
      } else if (msg.includes('finalizar_pedido_online')) {
        setErroCheckout('Serviço de checkout em configuração. Tente novamente em instantes.');
      } else {
        setErroCheckout(
          error?.message && !msg.includes('json') && !msg.includes('fetch')
            ? error.message
            : 'Não foi possível gerar o pagamento agora. Tente novamente em instantes.'
        );
      }
      setGerandoPagamento(false);
    }
  };

  return (
    <div className="bg-[#FAF7F5] min-h-[75vh] py-6 md:py-10 px-3 sm:px-6 rounded-3xl animate-fade-in">
      <div className="max-w-5xl mx-auto text-left">
        {/* Cabeçalho Editorial */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-stone-200/80 mb-7">
          <div>
            <button
              type="button"
              onClick={() => irPara('loja')}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-400 hover:text-lua-rose-dark transition-colors mb-2.5"
            >
              <IconeVoltar />
              Continuar comprando
            </button>
            <h1 className="font-serif text-2xl md:text-3xl text-stone-900 font-normal tracking-tight">
              Sua Sacola
            </h1>
            <p className="text-xs md:text-sm text-stone-500 mt-1">
              {carrinho.length === 0
                ? 'Adicione suas peças favoritas para finalizar o pedido.'
                : `${totalPecas} ${totalPecas === 1 ? 'peça selecionada' : 'peças selecionadas'} para você.`}
            </p>
          </div>
        </div>

        {carrinho.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-stone-200/70 px-6 max-w-xl mx-auto">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#FAF7F5] border border-stone-200/80 flex items-center justify-center text-stone-400">
              <IconeSacola className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-xl text-stone-900 mb-1.5">Sua sacola está vazia</h2>
            <p className="text-xs md:text-sm text-stone-500 max-w-sm mx-auto leading-relaxed">
              Explore a coleção da Lua de Pijama e escolha suas peças para começar.
            </p>
            <button
              type="button"
              onClick={() => irPara('loja')}
              className="mt-6 px-6 py-3 rounded-full bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              Explorar a vitrine
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* COLUNA ESQUERDA: LISTA DE PEÇAS */}
            <div className="lg:col-span-7 space-y-3">
              {avisoEstoque && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs flex items-center gap-2"
                >
                  <IconeAlerta className="w-4 h-4 shrink-0" />
                  <span>{avisoEstoque}</span>
                </div>
              )}

              <div className="bg-white border border-stone-200/75 rounded-3xl divide-y divide-stone-100 overflow-hidden shadow-2xs">
                {carrinho.map((item) => {
                  const foto = getPrimeiraFoto(item.foto_url);
                  const { nomeBase, cor, tamanho } = extrairCorETamanho(item);
                  const qtd = Number(item.quantidade || 1);
                  const subtotalItem = Number(item.preco_varejo || 0) * qtd;

                  return (
                    <div key={item.id} className="p-4 md:p-5 flex gap-3.5 md:gap-4 items-start">
                      {/* Miniatura 3:4 */}
                      <div className="w-16 sm:w-20 aspect-[3/4] rounded-xl overflow-hidden bg-[#F3EFEA] shrink-0 flex items-center justify-center">
                        {foto ? (
                          <img
                            src={foto}
                            alt={nomeBase}
                            loading="lazy"
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <IconeLua className="w-5 h-5 text-stone-300" />
                        )}
                      </div>

                      {/* Detalhes e Stepper */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[84px]">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <h3 className="font-serif text-stone-900 text-sm md:text-base leading-snug line-clamp-2">
                              {nomeBase || item.nome}
                            </h3>
                            {(cor || tamanho) && (
                              <p className="text-[11px] text-stone-500 mt-1">
                                {[cor, tamanho ? `Tam. ${tamanho}` : ''].filter(Boolean).join(' • ')}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            aria-label={`Remover ${nomeBase} da sacola`}
                            onClick={() =>
                              typeof handleRemoverDaSacola === 'function' &&
                              handleRemoverDaSacola(item.id)
                            }
                            className="text-stone-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50/70 transition-colors shrink-0"
                          >
                            <IconeLixeira className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-3">
                          {/* Stepper de quantidade */}
                          {typeof setCarrinho === 'function' ? (
                            <div className="inline-flex items-center border border-stone-200 rounded-xl bg-[#FAF7F5]">
                              <button
                                type="button"
                                aria-label="Diminuir quantidade"
                                onClick={() => alterarQuantidade(item, -1)}
                                className="w-8 h-8 flex items-center justify-center text-stone-600 hover:text-stone-900 text-sm font-medium"
                              >
                                −
                              </button>
                              <span className="w-7 text-center text-xs font-semibold text-stone-800 tabular-nums">
                                {qtd}
                              </span>
                              <button
                                type="button"
                                aria-label="Aumentar quantidade"
                                onClick={() => alterarQuantidade(item, 1)}
                                className="w-8 h-8 flex items-center justify-center text-stone-600 hover:text-stone-900 text-sm font-medium"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-stone-500">Qtd: {qtd}</span>
                          )}

                          <div className="text-right">
                            <span className="text-sm md:text-base font-semibold text-stone-900 tabular-nums">
                              {formatarMoeda(subtotalItem)}
                            </span>
                            {qtd > 1 && (
                              <span className="block text-[10px] text-stone-400 tabular-nums">
                                {formatarMoeda(item.preco_varejo)} cada
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* COLUNA DIREITA: DADOS DE CONTATO + RESUMO (STICKY NO DESKTOP) */}
            <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
              <div className="bg-white border border-stone-200/75 rounded-3xl p-5 md:p-6 shadow-2xs space-y-5">
                {/* Banner de erro inline */}
                {erroCheckout && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50/90 border border-rose-200/80 text-rose-800 text-xs leading-relaxed flex items-start gap-2.5"
                  >
                    <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{erroCheckout}</span>
                  </div>
                )}

                {/* Dados de Contato */}
                <div className="relative">
                  {carregandoDados && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center rounded-xl z-10">
                      <span className="text-xs font-medium text-stone-400 animate-pulse">
                        Carregando seus dados...
                      </span>
                    </div>
                  )}

                  <h2 className="font-serif text-lg text-stone-900 mb-3.5">Dados de Contato</h2>
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="sacola-nome"
                        className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 mb-1.5"
                      >
                        Nome Completo
                      </label>
                      <input
                        id="sacola-nome"
                        type="text"
                        autoComplete="name"
                        value={clienteNome}
                        onChange={(e) => {
                          setClienteNome(e.target.value);
                          setErroCheckout('');
                        }}
                        placeholder="Ex: Maria Clara Silva"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-stone-200/80 rounded-xl text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sacola-whatsapp"
                        className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 mb-1.5"
                      >
                        WhatsApp
                      </label>
                      <input
                        id="sacola-whatsapp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={clienteTelefone}
                        onChange={(e) => {
                          setClienteTelefone(aplicarMascaraWhatsapp(e.target.value));
                          setErroCheckout('');
                        }}
                        placeholder="(85) 99999-0000"
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F5] border border-stone-200/80 rounded-xl text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Resumo de Valores */}
                <div className="border-t border-stone-100 pt-4 space-y-2">
                  <div className="flex justify-between text-xs text-stone-500">
                    <span>
                      Subtotal ({totalPecas} {totalPecas === 1 ? 'peça' : 'peças'})
                    </span>
                    <span className="tabular-nums">{formatarMoeda(totalCalculado)}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 border-t border-stone-100">
                    <span className="text-xs uppercase tracking-[0.16em] font-semibold text-stone-700">
                      Total
                    </span>
                    <span className="text-2xl font-medium text-stone-900 tabular-nums">
                      {formatarMoeda(totalCalculado)}
                    </span>
                  </div>
                </div>

                {/* Ação Principal */}
                <button
                  type="button"
                  onClick={handleFinalizarCompra}
                  disabled={gerandoPagamento || carregandoDados}
                  className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.18em] transition-colors inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <IconeCadeado className="w-4 h-4" />
                  {gerandoPagamento ? 'Gerando pagamento seguro...' : 'Ir para pagamento'}
                </button>

                <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                  Pagamento processado em ambiente criptografado via InfinitePay.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}