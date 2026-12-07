import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import { supabase } from '../services/supabase';

const MESES = [
  { valor: '01', label: 'Janeiro' },
  { valor: '02', label: 'Fevereiro' },
  { valor: '03', label: 'Março' },
  { valor: '04', label: 'Abril' },
  { valor: '05', label: 'Maio' },
  { valor: '06', label: 'Junho' },
  { valor: '07', label: 'Julho' },
  { valor: '08', label: 'Agosto' },
  { valor: '09', label: 'Setembro' },
  { valor: '10', label: 'Outubro' },
  { valor: '11', label: 'Novembro' },
  { valor: '12', label: 'Dezembro' },
];

function getDataLocalISO() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatarDataBR(dataISO) {
  if (!dataISO) return '—';
  const partes = String(dataISO).slice(0, 10).split('-');
  if (partes.length !== 3) return dataISO;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeCalendario = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
  </svg>
);

const IconeAjustes = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
  </svg>
);

const IconeFechar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconeEditar = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
  </svg>
);

const IconeLixeira = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

const IconeSaida = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
  </svg>
);

export default function GestaoDespesas() {
  const hojeISO = getDataLocalISO();
  const anoAtualNum = new Date().getFullYear();
  const anosDisponiveis = [String(anoAtualNum - 1), String(anoAtualNum), String(anoAtualNum + 1)];

  const [despesas, setDespesas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Filtro de Período (inicia no mês/ano atual) e Status
  const [mesFiltro, setMesFiltro] = useState(() => String(new Date().getMonth() + 1).padStart(2, '0'));
  const [anoFiltro, setAnoFiltro] = useState(() => String(new Date().getFullYear()));
  const [statusFiltro, setStatusFiltro] = useState('todos'); // 'todos' | 'pendente' | 'vencida' | 'pago'

  // Formulário de Despesa (suporta cadastro e edição)
  const [editandoDespesaId, setEditandoDespesaId] = useState(null);
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [categoria, setCategoria] = useState('');
  const [dataVencimento, setDataVencimento] = useState(hojeISO);
  const [status, setStatus] = useState('pendente');
  const [salvandoDespesa, setSalvandoDespesa] = useState(false);
  const [erroForm, setErroForm] = useState('');

  // Confirmações inline
  const [confirmandoDeleteId, setConfirmandoDeleteId] = useState(null);
  const [deletandoId, setDeletandoId] = useState(null);
  const [atualizandoStatusId, setAtualizandoStatusId] = useState(null);

  // Gestão de Categorias
  const [categorias, setCategorias] = useState([]);
  const [modalCatAberto, setModalCatAberto] = useState(false);
  const [catNomeInput, setCatNomeInput] = useState('');
  const [catEditandoId, setCatEditandoId] = useState(null);
  const [salvandoCat, setSalvandoCat] = useState(false);
  const [erroCat, setErroCat] = useState('');
  const [confirmandoDeleteCatId, setConfirmandoDeleteCatId] = useState(null);

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3000);
  }, []);

  // Fecha modal de categorias com ESC
  useEffect(() => {
    if (!modalCatAberto) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') fecharModalCategoria();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalCatAberto]);

  // 1. Buscar categorias (apenas ao montar ou atualizar categorias)
  const buscarCategorias = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('categorias_despesa')
        .select('id, nome')
        .order('nome');
      if (error) throw error;
      setCategorias(data || []);
      setCategoria((atual) => atual || data?.[0]?.nome || '');
    } catch (error) {
      console.error('Erro ao buscar categorias de despesa:', error.message);
    }
  }, []);

  useEffect(() => {
    buscarCategorias();
  }, [buscarCategorias]);

  // 2. Buscar despesas do período
  const buscarDespesas = useCallback(async () => {
    try {
      setCarregando(true);
      setErroLista('');

      const ultimoDia = String(
        new Date(parseInt(anoFiltro, 10), parseInt(mesFiltro, 10), 0).getDate()
      ).padStart(2, '0');
      const dataInicio = `${anoFiltro}-${mesFiltro}-01`;
      const dataFim = `${anoFiltro}-${mesFiltro}-${ultimoDia}`;

      const { data, error } = await supabase
        .from('despesas')
        .select('id, descricao, valor, categoria, data_vencimento, status')
        .gte('data_vencimento', dataInicio)
        .lte('data_vencimento', dataFim)
        .order('data_vencimento', { ascending: true });

      if (error) throw error;
      setDespesas(data || []);
    } catch (error) {
      console.error('Erro ao buscar despesas:', error.message);
      setErroLista('Não foi possível carregar as despesas deste período. Verifique suas permissões ou conexão.');
    } finally {
      setCarregando(false);
    }
  }, [mesFiltro, anoFiltro]);

  useEffect(() => {
    buscarDespesas();
  }, [buscarDespesas]);

  const limparFormulario = () => {
    setEditandoDespesaId(null);
    setDescricao('');
    setValor('');
    setDataVencimento(hojeISO);
    setStatus('pendente');
    setErroForm('');
    if (categorias.length > 0) setCategoria(categorias[0].nome);
  };

  const iniciarEdicaoDespesa = (d) => {
    setEditandoDespesaId(d.id);
    setDescricao(d.descricao || '');
    setValor(String(d.valor ?? ''));
    setCategoria(d.categoria || categorias[0]?.nome || '');
    setDataVencimento(String(d.data_vencimento || '').slice(0, 10));
    setStatus(d.status === 'pago' ? 'pago' : 'pendente');
    setErroForm('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 3. Salvar ou atualizar despesa (com trava contra duplo clique)
  const handleSalvarDespesa = async (e) => {
    e.preventDefault();
    setErroForm('');

    const descLimpa = descricao.trim();
    const valorNum = parseFloat(valor);

    if (descLimpa.length < 2) {
      setErroForm('Informe uma descrição para a despesa.');
      return;
    }
    if (Number.isNaN(valorNum) || valorNum <= 0) {
      setErroForm('Informe um valor válido maior que zero.');
      return;
    }
    if (!dataVencimento) {
      setErroForm('Selecione a data de vencimento.');
      return;
    }
    if (!categoria) {
      setErroForm('Selecione ou crie uma categoria antes de registrar.');
      return;
    }

    setSalvandoDespesa(true);
    try {
      const payload = {
        descricao: descLimpa,
        valor: valorNum,
        categoria,
        data_vencimento: dataVencimento,
        status: status === 'pago' ? 'pago' : 'pendente',
      };

      if (editandoDespesaId) {
        const { error } = await supabase
          .from('despesas')
          .update(payload)
          .eq('id', editandoDespesaId);
        if (error) throw error;
        mostrarToast('Despesa atualizada com sucesso.');
      } else {
        const { error } = await supabase.from('despesas').insert([payload]);
        if (error) throw error;
        mostrarToast('Despesa registrada com sucesso.');
      }

      limparFormulario();
      buscarDespesas();
    } catch (error) {
      console.error('Erro ao salvar despesa:', error.message);
      setErroForm('Não foi possível salvar a despesa. Verifique sua conexão ou permissões.');
    } finally {
      setSalvandoDespesa(false);
    }
  };

  // 4. Alternar status Pago / Pendente
  const alternarStatus = async (despesa) => {
    const novoStatus = despesa.status === 'pago' ? 'pendente' : 'pago';
    setAtualizandoStatusId(despesa.id);
    try {
      const { error } = await supabase
        .from('despesas')
        .update({ status: novoStatus })
        .eq('id', despesa.id);
      if (error) throw error;

      setDespesas((prev) =>
        prev.map((item) => (item.id === despesa.id ? { ...item, status: novoStatus } : item))
      );
      mostrarToast(novoStatus === 'pago' ? 'Conta marcada como paga.' : 'Conta reaberta como pendente.');
    } catch (error) {
      console.error('Erro ao atualizar status:', error.message);
      mostrarToast('Não foi possível alterar a situação desta conta.', 'erro');
    } finally {
      setAtualizandoStatusId(null);
    }
  };

  // 5. Excluir despesa (com confirmação inline)
  const handleExcluir = async (id) => {
    setDeletandoId(id);
    try {
      const { error } = await supabase.from('despesas').delete().eq('id', id);
      if (error) throw error;
      setDespesas((prev) => prev.filter((d) => d.id !== id));
      setConfirmandoDeleteId(null);
      if (editandoDespesaId === id) limparFormulario();
      mostrarToast('Despesa removida do fluxo.');
    } catch (error) {
      console.error('Erro ao excluir despesa:', error.message);
      mostrarToast('Não foi possível excluir esta despesa.', 'erro');
    } finally {
      setDeletandoId(null);
    }
  };

  // 6. Gerenciador de Categorias
  const handleSalvarCategoria = async (e) => {
    e.preventDefault();
    setErroCat('');
    const nomeLimpo = catNomeInput.trim();
    if (!nomeLimpo) return;

    setSalvandoCat(true);
    try {
      if (catEditandoId) {
        const nomeAntigo = categorias.find((c) => c.id === catEditandoId)?.nome;
        const { error } = await supabase
          .from('categorias_despesa')
          .update({ nome: nomeLimpo })
          .eq('id', catEditandoId);
        if (error) throw error;

        if (categoria === nomeAntigo) setCategoria(nomeLimpo);
        mostrarToast('Categoria atualizada.');
      } else {
        const { error } = await supabase
          .from('categorias_despesa')
          .insert([{ nome: nomeLimpo }]);
        if (error) throw error;
        mostrarToast('Categoria adicionada.');
      }

      setCatNomeInput('');
      setCatEditandoId(null);
      buscarCategorias();
    } catch (error) {
      console.error('Erro ao salvar categoria:', error.message);
      setErroCat('Não foi possível salvar. Verifique se o nome já existe.');
    } finally {
      setSalvandoCat(false);
    }
  };

  const handleExcluirCategoria = async (id) => {
    try {
      const { error } = await supabase.from('categorias_despesa').delete().eq('id', id);
      if (error) throw error;
      setConfirmandoDeleteCatId(null);
      buscarCategorias();
      mostrarToast('Categoria removida.');
    } catch (error) {
      console.error('Erro ao excluir categoria:', error.message);
      setErroCat('Não foi possível excluir esta categoria.');
    }
  };

  const fecharModalCategoria = () => {
    setModalCatAberto(false);
    setCatEditandoId(null);
    setCatNomeInput('');
    setErroCat('');
    setConfirmandoDeleteCatId(null);
  };

  // Cálculos e Filtros
  const isVencida = useCallback(
    (d) => d.status !== 'pago' && String(d.data_vencimento || '').slice(0, 10) < hojeISO,
    [hojeISO]
  );

  const resumo = useMemo(() => {
    let pendente = 0;
    let pago = 0;
    let qtdPendentes = 0;
    let qtdVencidas = 0;
    let qtdPagas = 0;

    despesas.forEach((d) => {
      const v = Number(d.valor || 0);
      if (d.status === 'pago') {
        pago += v;
        qtdPagas += 1;
      } else {
        pendente += v;
        qtdPendentes += 1;
        if (isVencida(d)) qtdVencidas += 1;
      }
    });

    return {
      totalGeral: pendente + pago,
      totalPendente: pendente,
      totalPago: pago,
      qtdTotal: despesas.length,
      qtdPendentes,
      qtdVencidas,
      qtdPagas,
    };
  }, [despesas, isVencida]);

  const despesasFiltradas = useMemo(() => {
    if (statusFiltro === 'todos') return despesas;
    if (statusFiltro === 'pago') return despesas.filter((d) => d.status === 'pago');
    if (statusFiltro === 'vencida') return despesas.filter((d) => isVencida(d));
    return despesas.filter((d) => d.status !== 'pago');
  }, [despesas, statusFiltro, isVencida]);

  const inputClass =
    'w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all';

  return (
    <div className="bg-[#FAF7F5] min-h-screen py-6 md:py-8 px-3 sm:px-6 rounded-3xl text-left pb-16 animate-fade-in relative">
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

      {/* MODAL GERENCIADOR DE CATEGORIAS */}
      {modalCatAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gerenciar Categorias de Despesa"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-stone-950/55 backdrop-blur-xs"
            onClick={fecharModalCategoria}
          />
          <div className="relative z-10 bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[88vh] border border-stone-200/80 animate-fade-in">
            <div className="flex justify-between items-center px-6 py-5 border-b border-stone-100">
              <h3 className="font-serif text-xl text-stone-900">Categorias de Despesa</h3>
              <button
                type="button"
                aria-label="Fechar"
                onClick={fecharModalCategoria}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors"
              >
                <IconeFechar />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto bg-[#FAF7F5]/60 space-y-5">
              {erroCat && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {erroCat}
                </div>
              )}

              <form onSubmit={handleSalvarCategoria} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={catNomeInput}
                  onChange={(e) => {
                    setCatNomeInput(e.target.value);
                    setErroCat('');
                  }}
                  placeholder="Ex: Embalagens, Energia, Frete..."
                  className="flex-1 bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark"
                  required
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={salvandoCat}
                    className="flex-1 sm:flex-none bg-stone-900 hover:bg-lua-rose-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {salvandoCat ? '...' : catEditandoId ? 'Salvar' : 'Adicionar'}
                  </button>
                  {catEditandoId && (
                    <button
                      type="button"
                      onClick={() => {
                        setCatEditandoId(null);
                        setCatNomeInput('');
                      }}
                      className="bg-stone-200 text-stone-600 px-3 py-2.5 rounded-xl text-xs font-semibold hover:bg-stone-300"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-2">
                <h4 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                  Categorias Atuais ({categorias.length})
                </h4>
                {categorias.map((cat) => (
                  <div
                    key={cat.id}
                    className={`bg-white p-3.5 rounded-xl border transition-colors ${
                      catEditandoId === cat.id
                        ? 'border-lua-rose-dark ring-1 ring-lua-rose-dark/20'
                        : 'border-stone-200/70'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-sm font-medium text-stone-800 truncate">{cat.nome}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setCatEditandoId(cat.id);
                            setCatNomeInput(cat.nome);
                            setConfirmandoDeleteCatId(null);
                          }}
                          className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 bg-[#FAF7F5] px-2.5 py-1 rounded-lg border border-stone-200/80"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmandoDeleteCatId(
                              confirmandoDeleteCatId === cat.id ? null : cat.id
                            )
                          }
                          className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200/70"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>

                    {confirmandoDeleteCatId === cat.id && (
                      <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-stone-500">Excluir categoria?</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmandoDeleteCatId(null)}
                            className="px-2.5 py-1 rounded-md border border-stone-200 text-stone-600"
                          >
                            Não
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExcluirCategoria(cat.id)}
                            className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold"
                          >
                            Sim, excluir
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {categorias.length === 0 && (
                  <p className="text-xs text-center text-stone-400 py-4">
                    Nenhuma categoria criada ainda.
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-stone-100 bg-white">
              <button
                type="button"
                onClick={fecharModalCategoria}
                className="w-full bg-[#FAF7F5] hover:bg-stone-100 text-stone-700 font-semibold py-2.5 rounded-xl transition-colors text-xs uppercase tracking-[0.14em]"
              >
                Fechar Painel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
        {/* BARRA DE PERÍODO */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white border border-stone-200/75 px-4 py-3.5 rounded-2xl shadow-2xs">
          <div className="flex items-center gap-2.5 text-stone-900">
            <span className="w-8 h-8 rounded-xl bg-[#FAF7F5] border border-stone-200/80 flex items-center justify-center text-lua-rose-dark">
              <IconeCalendario />
            </span>
            <div>
              <span className="text-[10px] uppercase tracking-[0.18em] text-stone-400 font-medium block">
                Financeiro • Saídas
              </span>
              <h2 className="font-serif text-lg text-stone-900 leading-tight">
                Balanço Mensal de Despesas
              </h2>
            </div>
          </div>

          <div className="flex gap-2">
            <select
              aria-label="Selecionar mês"
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
              className="flex-1 sm:flex-none bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2 text-xs md:text-sm font-semibold text-stone-800 focus:outline-none focus:border-lua-rose-dark cursor-pointer"
            >
              {MESES.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Selecionar ano"
              value={anoFiltro}
              onChange={(e) => setAnoFiltro(e.target.value)}
              className="flex-1 sm:flex-none bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2 text-xs md:text-sm font-semibold text-stone-800 focus:outline-none focus:border-lua-rose-dark cursor-pointer"
            >
              {anosDisponiveis.map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* INDICADORES DO MÊS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          <StatCard
            label="Contas a Pagar"
            value={carregando ? '...' : formatarMoeda(resumo.totalPendente)}
            statusText={
              resumo.qtdVencidas > 0
                ? `${resumo.qtdPendentes} em aberto (${resumo.qtdVencidas} vencidas)`
                : `${resumo.qtdPendentes} em aberto no período`
            }
            statusType="alert"
          />
          <StatCard
            label="Despesas Pagas"
            value={carregando ? '...' : formatarMoeda(resumo.totalPago)}
            statusText={`${resumo.qtdPagas} liquidadas no mês`}
            statusType="neutral"
          />
          <StatCard
            label="Total Previsto no Mês"
            value={carregando ? '...' : formatarMoeda(resumo.totalGeral)}
            statusText={`${resumo.qtdTotal} lançamentos`}
            statusType="gold"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* FORMULÁRIO DE CADASTRO / EDIÇÃO (4 cols) */}
          <section className="lg:col-span-4 bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs lg:sticky lg:top-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 mb-4">
              <h3 className="font-serif text-lg text-stone-900 flex items-center gap-2">
                <IconeSaida className="w-4 h-4 text-lua-rose-dark" />
                {editandoDespesaId ? 'Editar Despesa' : 'Registrar Saída'}
              </h3>
              {editandoDespesaId && (
                <button
                  type="button"
                  onClick={limparFormulario}
                  className="text-[11px] font-semibold text-stone-400 hover:text-rose-600"
                >
                  Cancelar
                </button>
              )}
            </div>

            {erroForm && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-start gap-2"
              >
                <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erroForm}</span>
              </div>
            )}

            <form onSubmit={handleSalvarDespesa} className="space-y-4">
              <div>
                <label
                  htmlFor="desp-desc"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Descrição
                </label>
                <input
                  id="desp-desc"
                  type="text"
                  placeholder="Ex: Conta de Luz, Embalagens..."
                  value={descricao}
                  onChange={(e) => {
                    setDescricao(e.target.value);
                    setErroForm('');
                  }}
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="desp-valor"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    Valor (R$)
                  </label>
                  <input
                    id="desp-valor"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0,00"
                    value={valor}
                    onChange={(e) => {
                      setValor(e.target.value);
                      setErroForm('');
                    }}
                    className={`${inputClass} font-semibold tabular-nums`}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="desp-venc"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    Vencimento
                  </label>
                  <input
                    id="desp-venc"
                    type="date"
                    value={dataVencimento}
                    onChange={(e) => {
                      setDataVencimento(e.target.value);
                      setErroForm('');
                    }}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="desp-cat"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500"
                  >
                    Categoria
                  </label>
                  <button
                    type="button"
                    onClick={() => setModalCatAberto(true)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-lua-rose-dark hover:underline uppercase tracking-wider"
                  >
                    <IconeAjustes className="w-3 h-3" />
                    Gerenciar
                  </button>
                </div>
                <select
                  id="desp-cat"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className={inputClass}
                  required
                >
                  {categorias.length === 0 && <option value="">Crie uma categoria...</option>}
                  {categorias.map((cat) => (
                    <option key={cat.id} value={cat.nome}>
                      {cat.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="desp-status"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Situação
                </label>
                <select
                  id="desp-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={`${inputClass} font-semibold`}
                >
                  <option value="pendente">A Pagar (Pendente)</option>
                  <option value="pago">Já Pago (Liquidado)</option>
                </select>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  type="submit"
                  disabled={salvandoDespesa}
                  className="w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-[0.16em]"
                >
                  {salvandoDespesa
                    ? 'Salvando...'
                    : editandoDespesaId
                    ? 'Salvar Alterações'
                    : 'Adicionar Despesa'}
                </Button>
              </div>
            </form>
          </section>

          {/* LISTAGEM DE DESPESAS (8 cols) */}
          <section className="lg:col-span-8 bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-serif text-lg md:text-xl text-stone-900">
                Fluxo de Contas ({mesFiltro}/{anoFiltro})
              </h3>
            </div>

            {/* Abas de Filtro por Situação */}
            <nav aria-label="Filtrar despesas" className="flex items-center gap-5 border-b border-stone-100 overflow-x-auto">
              {[
                { id: 'todos', label: 'Todas', qtd: resumo.qtdTotal },
                { id: 'pendente', label: 'Pendentes', qtd: resumo.qtdPendentes },
                { id: 'vencida', label: 'Vencidas', qtd: resumo.qtdVencidas },
                { id: 'pago', label: 'Pagas', qtd: resumo.qtdPagas },
              ].map((aba) => {
                const ativa = statusFiltro === aba.id;
                return (
                  <button
                    type="button"
                    key={aba.id}
                    onClick={() => setStatusFiltro(aba.id)}
                    className={`relative shrink-0 py-2.5 text-xs uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-1.5 ${
                      ativa
                        ? 'text-stone-900 font-semibold'
                        : 'text-stone-400 hover:text-stone-700 font-medium'
                    }`}
                  >
                    <span>{aba.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                        aba.id === 'vencida' && aba.qtd > 0
                          ? 'bg-rose-100 text-rose-700 font-semibold'
                          : ativa
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-500'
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

            {carregando ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 bg-stone-100 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : erroLista ? (
              <div className="text-center py-12 rounded-2xl border border-rose-100 bg-rose-50/40 px-4">
                <p className="text-sm text-rose-800 font-medium">{erroLista}</p>
                <button
                  type="button"
                  onClick={buscarDespesas}
                  className="mt-4 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  Tentar novamente
                </button>
              </div>
            ) : despesasFiltradas.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-stone-200 rounded-2xl px-4">
                <p className="text-xs md:text-sm text-stone-400">
                  Nenhuma despesa localizada para {mesFiltro}/{anoFiltro} neste filtro.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
                <table className="w-full text-left text-sm text-stone-600 min-w-[600px]">
                  <thead>
                    <tr className="bg-[#FAF7F5] border-y border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em] whitespace-nowrap">
                      <th className="py-3 px-3">Descrição / Categoria</th>
                      <th className="py-3 px-3">Vencimento</th>
                      <th className="py-3 px-3 text-right">Valor</th>
                      <th className="py-3 px-3 text-center">Situação</th>
                      <th className="py-3 px-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {despesasFiltradas.map((d) => {
                      const vencida = isVencida(d);
                      const confirmandoEste = confirmandoDeleteId === d.id;

                      return (
                        <React.Fragment key={d.id}>
                          <tr className="hover:bg-[#FAF7F5]/60 transition-colors">
                            <td className="py-3.5 px-3">
                              <div className="font-semibold text-stone-900 text-xs md:text-sm truncate max-w-[220px]">
                                {d.descricao}
                              </div>
                              <div className="text-[11px] text-stone-400 mt-0.5">{d.categoria}</div>
                            </td>

                            <td className="py-3.5 px-3 text-xs whitespace-nowrap tabular-nums">
                              <span className={vencida ? 'text-rose-700 font-semibold' : 'text-stone-600'}>
                                {formatarDataBR(d.data_vencimento)}
                              </span>
                              {vencida && (
                                <span className="block text-[10px] text-rose-600 font-medium">
                                  Vencida
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-right font-semibold text-stone-900 whitespace-nowrap tabular-nums">
                              {formatarMoeda(d.valor)}
                            </td>

                            <td className="py-3.5 px-3 text-center">
                              <button
                                type="button"
                                disabled={atualizandoStatusId === d.id}
                                onClick={() => alternarStatus(d)}
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full transition-colors cursor-pointer border disabled:opacity-50 ${
                                  d.status === 'pago'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100'
                                    : vencida
                                    ? 'bg-rose-50 text-rose-800 border-rose-200/80 hover:bg-rose-100'
                                    : 'bg-amber-50 text-amber-900 border-amber-200/80 hover:bg-amber-100'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    d.status === 'pago'
                                      ? 'bg-emerald-500'
                                      : vencida
                                      ? 'bg-rose-500'
                                      : 'bg-amber-500'
                                  }`}
                                />
                                {d.status === 'pago' ? 'Pago' : vencida ? 'Vencida' : 'Pendente'}
                              </button>
                            </td>

                            <td className="py-3.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicaoDespesa(d)}
                                  aria-label={`Editar ${d.descricao}`}
                                  title="Editar despesa"
                                  className="p-2 rounded-xl bg-[#FAF7F5] hover:bg-stone-100 text-stone-600 border border-stone-200/80 transition-colors cursor-pointer"
                                >
                                  <IconeEditar />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmandoDeleteId(confirmandoEste ? null : d.id)
                                  }
                                  aria-label={`Excluir ${d.descricao}`}
                                  title="Excluir despesa"
                                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 transition-colors cursor-pointer"
                                >
                                  <IconeLixeira />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {confirmandoEste && (
                            <tr className="bg-rose-50/70">
                              <td colSpan="5" className="px-4 py-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  <p className="text-xs text-rose-900">
                                    Excluir permanentemente a despesa <strong>{d.descricao}</strong> ({formatarMoeda(d.valor)})?
                                  </p>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmandoDeleteId(null)}
                                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-stone-600 border border-stone-200"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletandoId === d.id}
                                      onClick={() => handleExcluir(d.id)}
                                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                                    >
                                      {deletandoId === d.id ? 'Excluindo...' : 'Confirmar exclusão'}
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}