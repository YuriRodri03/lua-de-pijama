import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Button from '../components/Button';
import { supabase } from '../services/supabase';

const CONFIG_INICIAL = {
  infinitepay_merchant_id: '',
  modo_teste: false,
  taxa_pix: '0',
  taxa_debito: '0',
  taxa_credito: '0',
  updated_at: null,
};

function limparInfiniteTag(valor = '') {
  return String(valor).trim().replace(/^\$+/, '').replace(/\s+/g, '');
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatarDataHora(iso) {
  if (!iso) return null;
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return null;
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeCartao = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
  </svg>
);

const IconeEscudo = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

const IconeCheck = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

export default function GestaoPagamentos() {
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  const [config, setConfig] = useState(CONFIG_INICIAL);

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3200);
  }, []);

  // 1. Buscar configurações atuais (colunas explícitas, sem expor colunas antigas)
  const buscarConfiguracoes = useCallback(async () => {
    try {
      setCarregando(true);
      setErroCarga('');

      const { data, error } = await supabase
        .from('config_pagamentos')
        .select('id, infinitepay_merchant_id, modo_teste, taxa_pix, taxa_debito, taxa_credito, updated_at')
        .eq('id', 1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setConfig({
          infinitepay_merchant_id: data.infinitepay_merchant_id || '',
          modo_teste: Boolean(data.modo_teste),
          taxa_pix: String(data.taxa_pix ?? 0),
          taxa_debito: String(data.taxa_debito ?? 0),
          taxa_credito: String(data.taxa_credito ?? 0),
          updated_at: data.updated_at || null,
        });
      }
    } catch (error) {
      console.error('Erro ao buscar configurações de pagamento:', error.message);
      setErroCarga('Não foi possível carregar as configurações de pagamento. Verifique suas permissões de administrador.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    buscarConfiguracoes();
  }, [buscarConfiguracoes]);

  const handleChange = (campo, valor) => {
    setErroForm('');
    setConfig((prev) => ({ ...prev, [campo]: valor }));
  };

  // Simulação de líquido em uma venda de R$ 100,00
  const simulacao = useMemo(() => {
    const calcularLiquido = (taxaStr) => {
      const taxa = Math.min(100, Math.max(0, parseFloat(taxaStr) || 0));
      return 100 - taxa;
    };
    return {
      pix: calcularLiquido(config.taxa_pix),
      debito: calcularLiquido(config.taxa_debito),
      credito: calcularLiquido(config.taxa_credito),
    };
  }, [config.taxa_pix, config.taxa_debito, config.taxa_credito]);

  // 2. Validar e salvar no Supabase
  const handleSalvar = async (e) => {
    e.preventDefault();
    setErroForm('');

    const tagLimpa = limparInfiniteTag(config.infinitepay_merchant_id);
    if (!tagLimpa) {
      setErroForm('Informe sua InfiniteTag para habilitar os links de pagamento.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]{2,60}$/.test(tagLimpa)) {
      setErroForm('A InfiniteTag deve conter apenas letras, números, ponto, hífen ou underline (sem o símbolo $).');
      return;
    }

    const taxaPix = parseFloat(config.taxa_pix);
    const taxaDebito = parseFloat(config.taxa_debito);
    const taxaCredito = parseFloat(config.taxa_credito);

    const taxasInvalidas = [taxaPix, taxaDebito, taxaCredito].some(
      (t) => Number.isNaN(t) || t < 0 || t > 100
    );

    if (taxasInvalidas) {
      setErroForm('Todas as taxas devem estar entre 0% e 100%.');
      return;
    }

    setSalvando(true);
    try {
      const agora = new Date().toISOString();

      const { error } = await supabase
        .from('config_pagamentos')
        .upsert(
          {
            id: 1,
            infinitepay_merchant_id: tagLimpa,
            modo_teste: Boolean(config.modo_teste),
            taxa_pix: taxaPix,
            taxa_debito: taxaDebito,
            taxa_credito: taxaCredito,
            updated_at: agora,
          },
          { onConflict: 'id' }
        );

      if (error) throw error;

      setConfig((prev) => ({
        ...prev,
        infinitepay_merchant_id: tagLimpa,
        updated_at: agora,
      }));
      mostrarToast('Configurações de pagamento salvas com sucesso.');
    } catch (error) {
      console.error('Erro ao salvar configurações:', error.message);
      setErroForm('Não foi possível salvar. Verifique se sua conta possui permissão de gestor (admin).');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="bg-[#FAF7F5] min-h-[75vh] py-6 md:py-8 px-3 sm:px-6 rounded-3xl text-left pb-16 animate-fade-in relative">
      {/* TOAST DE FEEDBACK */}
      {toast.texto && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[120] px-5 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2.5 max-w-[90vw] animate-fade-in ${
            toast.tipo === 'erro' ? 'bg-rose-900 text-rose-50' : 'bg-stone-900 text-stone-50'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.tipo === 'erro' ? 'bg-rose-400' : 'bg-lua-gold'
            }`}
          />
          <span>{toast.texto}</span>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6 md:space-y-8">
        {/* CABEÇALHO EDITORIAL */}
        <div className="bg-white border border-stone-200/75 p-6 md:p-8 rounded-3xl shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FAF7F5] border border-lua-gold/30 flex items-center justify-center text-lua-rose-dark shrink-0">
              <IconeCartao />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block">
                Gateway • Recebimentos
              </span>
              <h1 className="font-serif text-2xl md:text-3xl text-stone-900 font-normal tracking-tight">
                Integração InfinitePay
              </h1>
              <p className="text-xs md:text-sm text-stone-500 mt-1">
                Configure sua InfiniteTag, o ambiente de cobrança e as taxas para o cálculo de lucro real.
              </p>
            </div>
          </div>

          {!carregando && !erroCarga && (
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider px-3.5 py-1.5 rounded-full border shrink-0 ${
                config.modo_teste
                  ? 'bg-amber-50 text-amber-900 border-amber-200/90'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  config.modo_teste ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              {config.modo_teste ? 'Modo Teste' : 'Produção Ativa'}
            </span>
          )}
        </div>

        {/* ESTADOS: CARREGANDO / ERRO / FORMULÁRIO */}
        {carregando ? (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-stone-200/70 p-8 animate-pulse space-y-4">
              <div className="h-5 bg-stone-200/70 rounded w-1/3" />
              <div className="h-11 bg-stone-100 rounded-xl w-full max-w-md" />
            </div>
            <div className="bg-white rounded-3xl border border-stone-200/70 p-8 animate-pulse grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="h-24 bg-stone-100 rounded-2xl" />
              <div className="h-24 bg-stone-100 rounded-2xl" />
              <div className="h-24 bg-stone-100 rounded-2xl" />
            </div>
          </div>
        ) : erroCarga ? (
          <div className="text-center py-14 bg-white rounded-3xl border border-rose-100 px-6">
            <h2 className="font-serif text-xl text-stone-900 mb-2">
              Falha ao carregar configurações
            </h2>
            <p className="text-xs md:text-sm text-stone-500 max-w-md mx-auto">{erroCarga}</p>
            <button
              type="button"
              onClick={buscarConfiguracoes}
              className="mt-6 px-6 py-2.5 rounded-full bg-stone-900 hover:bg-lua-rose-dark text-white text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <form onSubmit={handleSalvar} className="space-y-6">
            {/* BANNER DE ERRO INLINE */}
            {erroForm && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs leading-relaxed flex items-start gap-2.5"
              >
                <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erroForm}</span>
              </div>
            )}

            {/* BLOCO 1: IDENTIFICAÇÃO E AMBIENTE */}
            <section className="bg-white border border-stone-200/75 rounded-3xl p-6 md:p-8 shadow-2xs space-y-6">
              <div className="border-b border-stone-100 pb-3.5">
                <h2 className="font-serif text-lg md:text-xl text-stone-900">
                  Identificação da Conta
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Os links de checkout da loja online serão gerados diretamente para esta conta.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-7">
                  <label
                    htmlFor="pag-tag"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    Sua InfiniteTag (sem o $)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 font-mono text-sm select-none">
                      $
                    </span>
                    <input
                      id="pag-tag"
                      type="text"
                      autoComplete="off"
                      placeholder="luadepijama"
                      value={config.infinitepay_merchant_id}
                      onChange={(e) => handleChange('infinitepay_merchant_id', e.target.value)}
                      onBlur={(e) =>
                        handleChange('infinitepay_merchant_id', limparInfiniteTag(e.target.value))
                      }
                      className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl pl-8 pr-4 py-2.5 text-sm font-mono text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-lua-rose-dark/15 focus:border-lua-rose-dark transition-all"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-2">
                    Digite apenas o identificador da sua conta InfinitePay.
                  </p>
                </div>

                {/* Seletor de Ambiente */}
                <div className="md:col-span-5 bg-[#FAF7F5] border border-stone-200/70 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600 block">
                        Modo de Teste
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {config.modo_teste
                          ? 'Cobranças em ambiente de teste'
                          : 'Recebimentos reais habilitados'}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={config.modo_teste}
                      aria-label="Alternar modo de teste"
                      onClick={() => handleChange('modo_teste', !config.modo_teste)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        config.modo_teste ? 'bg-amber-500' : 'bg-stone-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                          config.modo_teste ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* BLOCO 2: TABELA DE TAXAS */}
            <section className="bg-white border border-stone-200/75 rounded-3xl p-6 md:p-8 shadow-2xs space-y-6">
              <div className="border-b border-stone-100 pb-3.5">
                <h2 className="font-serif text-lg md:text-xl text-stone-900">
                  Tabela de Taxas (%)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Percentuais descontados pela adquirente para o cálculo automático do lucro líquido no ERP.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5">
                {/* Pix */}
                <div className="bg-[#FAF7F5] p-4 rounded-2xl border border-stone-200/70 space-y-2.5">
                  <label
                    htmlFor="taxa-pix"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-800 flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Pix
                  </label>
                  <div className="relative">
                    <input
                      id="taxa-pix"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={config.taxa_pix}
                      onChange={(e) => handleChange('taxa_pix', e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 pr-8 text-sm font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-semibold">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 tabular-nums">
                    Líquido em R$ 100: <strong className="text-stone-800">{formatarMoeda(simulacao.pix)}</strong>
                  </p>
                </div>

                {/* Débito */}
                <div className="bg-[#FAF7F5] p-4 rounded-2xl border border-stone-200/70 space-y-2.5">
                  <label
                    htmlFor="taxa-debito"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-800 flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    Débito
                  </label>
                  <div className="relative">
                    <input
                      id="taxa-debito"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={config.taxa_debito}
                      onChange={(e) => handleChange('taxa_debito', e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 pr-8 text-sm font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-500/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-semibold">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 tabular-nums">
                    Líquido em R$ 100: <strong className="text-stone-800">{formatarMoeda(simulacao.debito)}</strong>
                  </p>
                </div>

                {/* Crédito */}
                <div className="bg-[#FAF7F5] p-4 rounded-2xl border border-stone-200/70 space-y-2.5">
                  <label
                    htmlFor="taxa-credito"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lua-rose-dark flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-lua-rose-dark" />
                    Crédito (À vista)
                  </label>
                  <div className="relative">
                    <input
                      id="taxa-credito"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={config.taxa_credito}
                      onChange={(e) => handleChange('taxa_credito', e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 pr-8 text-sm font-semibold text-stone-900 tabular-nums focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-semibold">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 tabular-nums">
                    Líquido em R$ 100: <strong className="text-stone-800">{formatarMoeda(simulacao.credito)}</strong>
                  </p>
                </div>
              </div>
            </section>

            {/* RODAPÉ COM AUDITORIA E AÇÃO */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-stone-400">
                <IconeEscudo className="w-4 h-4 text-stone-400 shrink-0" />
                <span>
                  {config.updated_at
                    ? `Última atualização em ${formatarDataHora(config.updated_at)}`
                    : 'Configuração restrita a administradores'}
                </span>
              </div>

              <Button
                variant="primary"
                type="submit"
                disabled={salvando}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <IconeCheck />
                <span>{salvando ? 'Salvando...' : 'Salvar Configurações'}</span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}