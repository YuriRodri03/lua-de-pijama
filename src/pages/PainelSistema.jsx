import React, { useState, useEffect, useCallback, useMemo } from 'react';
import StatCard from '../components/StatCard';
import Button from '../components/Button';
import { supabase } from '../services/supabase';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  ComposedChart,
  Line,
  Legend,
} from 'recharts';

const MESES = [
  { valor: '01', label: 'Janeiro', abrev: 'Jan' },
  { valor: '02', label: 'Fevereiro', abrev: 'Fev' },
  { valor: '03', label: 'Março', abrev: 'Mar' },
  { valor: '04', label: 'Abril', abrev: 'Abr' },
  { valor: '05', label: 'Maio', abrev: 'Mai' },
  { valor: '06', label: 'Junho', abrev: 'Jun' },
  { valor: '07', label: 'Julho', abrev: 'Jul' },
  { valor: '08', label: 'Agosto', abrev: 'Ago' },
  { valor: '09', label: 'Setembro', abrev: 'Set' },
  { valor: '10', label: 'Outubro', abrev: 'Out' },
  { valor: '11', label: 'Novembro', abrev: 'Nov' },
  { valor: '12', label: 'Dezembro', abrev: 'Dez' },
];

const CORES_GRAFICO = ['#8B5A62', '#C9A25B', '#44403C', '#B8868F', '#D6C5B3', '#A8A29E'];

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

function calcularEstoqueReal(prod) {
  const vars = parseVariacoes(prod?.variacoes);
  return vars.reduce((acc, v) => acc + Math.max(0, Number(v.quantidade) || 0), 0);
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatarEixoY(valor) {
  const num = Number(valor || 0);
  if (Math.abs(num) >= 1000) {
    return `R$ ${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  }
  return `R$ ${num.toFixed(0)}`;
}

function formatarCodigoPedido(venda) {
  if (venda?.codigo_pedido) return venda.codigo_pedido;
  return `#${String(venda?.id || '').slice(0, 6).toUpperCase()}`;
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeGrafico = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
  </svg>
);

const IconeCaixa = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
  </svg>
);

const IconeEquipe = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
  </svg>
);

const IconeBusca = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const IconeCheck = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

// -------------------------------------------------------------------------
// TOOLTIPS PERSONALIZADOS (RECHARTS)
// -------------------------------------------------------------------------
function TooltipRosca({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-stone-200 px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
      <p className="font-semibold text-stone-900 mb-0.5">{payload[0].name}</p>
      <p className="text-stone-600 tabular-nums font-medium">{formatarMoeda(payload[0].value)}</p>
    </div>
  );
}

function TooltipCaixa({ active, payload, label, ano }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-stone-200 p-3.5 rounded-xl shadow-lg text-xs min-w-[175px]">
      <p className="font-semibold text-stone-900 mb-2 border-b border-stone-100 pb-1.5">
        {label} / {ano}
      </p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex justify-between gap-4 mb-1">
          <span style={{ color: entry.color }} className="font-semibold">
            {entry.name}
          </span>
          <span className="tabular-nums font-medium text-stone-800">
            {formatarMoeda(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function TooltipComissao({ active, payload }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-white border border-stone-200 p-3.5 rounded-xl shadow-lg text-xs min-w-[190px]">
      <div className="font-semibold text-stone-900 mb-2 border-b border-stone-100 pb-1.5 flex justify-between items-center gap-2">
        <span>{data.nome}</span>
        <span className="text-[10px] text-stone-500 uppercase bg-stone-100 px-1.5 py-0.5 rounded">
          {data.role === 'admin' ? 'Gestor' : 'Vendedor'}
        </span>
      </div>
      <div className="flex justify-between gap-4 mb-1">
        <span className="text-stone-500">Vendas pagas</span>
        <span className="font-semibold text-stone-900 tabular-nums">{data.qtdVendas}</span>
      </div>
      <div className="flex justify-between gap-4 mb-2">
        <span className="text-stone-500">Faturamento</span>
        <span className="font-semibold text-stone-900 tabular-nums">
          {formatarMoeda(data.totalVendido)}
        </span>
      </div>
      <div className="flex justify-between gap-4 bg-emerald-50/80 p-2 rounded-lg border border-emerald-200/70">
        <span className="text-emerald-800 font-semibold">Comissão</span>
        <span className="font-semibold text-emerald-700 tabular-nums">
          {formatarMoeda(data.comissao)}
        </span>
      </div>
    </div>
  );
}

export default function PainelSistema({ userRole }) {
  const isAdmin = userRole === 'admin';
  const anoAtual = new Date().getFullYear();
  const anosDisponiveis = useMemo(
    () => Array.from({ length: 6 }, (_, i) => String(anoAtual - 2 + i)),
    [anoAtual]
  );

  // Vendedor entra direto na visão operacional de Pedidos
  const [visaoPrincipal, setVisaoPrincipal] = useState(isAdmin ? 'dashboard' : 'pedidos');

  const [produtos, setProdutos] = useState([]);
  const [alteradosIds, setAlteradosIds] = useState(new Set());
  const [vendas, setVendas] = useState([]);
  const [equipe, setEquipe] = useState([]);
  const [custosOperacionais, setCustosOperacionais] = useState(0);
  const [receitaTotal, setReceitaTotal] = useState(0);
  const [dadosFluxoCaixa, setDadosFluxoCaixa] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [atualizandoEntregaId, setAtualizandoEntregaId] = useState(null);
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Filtros
  const [termoBusca, setTermoBusca] = useState('');
  const [buscaPedidos, setBuscaPedidos] = useState('');
  const [filtroEntrega, setFiltroEntrega] = useState('todos'); // 'todos' | 'pendente' | 'entregue'
  const [abaAtiva, setAbaAtiva] = useState('mensal');
  const [mes, setMes] = useState(() => String(new Date().getMonth() + 1).padStart(2, '0'));
  const [ano, setAno] = useState(() => String(new Date().getFullYear()));
  const [taxaComissao, setTaxaComissao] = useState(5);

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3200);
  }, []);

  // Garante redirecionamento seguro caso userRole carregue assincronamente
  useEffect(() => {
    if (!isAdmin && visaoPrincipal !== 'pedidos') {
      setVisaoPrincipal('pedidos');
    }
  }, [isAdmin, visaoPrincipal]);

  // 1. Buscar dados em paralelo com fuso horário local (-03:00)
  const buscarDados = useCallback(async () => {
    try {
      setCarregando(true);
      setErroCarga('');

      const ultimoDia = String(
        new Date(parseInt(ano, 10), parseInt(mes, 10), 0).getDate()
      ).padStart(2, '0');

      const usarPeriodoMensal = abaAtiva === 'mensal' || visaoPrincipal === 'pedidos';
      const dataInicioISO = usarPeriodoMensal
        ? `${ano}-${mes}-01T00:00:00-03:00`
        : `${ano}-01-01T00:00:00-03:00`;
      const dataFimISO = usarPeriodoMensal
        ? `${ano}-${mes}-${ultimoDia}T23:59:59-03:00`
        : `${ano}-12-31T23:59:59-03:00`;

      const dataInicioDesp = dataInicioISO.slice(0, 10);
      const dataFimDesp = dataFimISO.slice(0, 10);

      // Queries base acessíveis à equipe
      const promessaVendas = supabase
        .from('vendas')
        .select(
          'id, codigo_pedido, total, criado_em, status_pagamento, cliente_nome, cliente_telefone, status_entrega, itens, vendedor_id, tipo_venda'
        )
        .gte('criado_em', dataInicioISO)
        .lte('criado_em', dataFimISO)
        .order('criado_em', { ascending: false });

      if (!isAdmin) {
        const { data: vendData, error: vendError } = await promessaVendas;
        if (vendError) throw vendError;
        setVendas(vendData || []);
        return;
      }

      // Queries financeiras e gerenciais (somente Admin) em paralelo
      const [prodRes, despRes, vendRes, equipeRes, despAnoRes, vendAnoRes] = await Promise.all([
        supabase
          .from('produtos')
          .select('id, nome, preco_varejo, preco_atacado, variacoes')
          .order('nome', { ascending: true }),
        supabase
          .from('despesas')
          .select('valor, data_vencimento')
          .gte('data_vencimento', dataInicioDesp)
          .lte('data_vencimento', dataFimDesp),
        promessaVendas,
        supabase
          .from('perfis')
          .select('id, nome, role')
          .in('role', ['vendedor', 'admin'])
          .order('nome', { ascending: true }),
        supabase
          .from('despesas')
          .select('valor, data_vencimento')
          .gte('data_vencimento', `${ano}-01-01`)
          .lte('data_vencimento', `${ano}-12-31`),
        supabase
          .from('vendas')
          .select('total, criado_em')
          .eq('status_pagamento', 'pago')
          .gte('criado_em', `${ano}-01-01T00:00:00-03:00`)
          .lte('criado_em', `${ano}-12-31T23:59:59-03:00`),
      ]);

      if (prodRes.error) throw prodRes.error;
      if (despRes.error) throw despRes.error;
      if (vendRes.error) throw vendRes.error;

      setProdutos(prodRes.data || []);
      setAlteradosIds(new Set());
      setVendas(vendRes.data || []);
      setEquipe(equipeRes.data || []);

      // Fluxo de caixa anual
      const fluxoAnual = MESES.map((m) => ({
        mes: m.abrev,
        receitas: 0,
        despesas: 0,
        saldo: 0,
      }));

      (despAnoRes.data || []).forEach((d) => {
        const mesStr = String(d.data_vencimento || '').split('-')[1];
        const mesIndex = parseInt(mesStr, 10) - 1;
        if (mesIndex >= 0 && mesIndex < 12) {
          fluxoAnual[mesIndex].despesas += Number(d.valor || 0);
        }
      });

      (vendAnoRes.data || []).forEach((v) => {
        const dt = new Date(v.criado_em);
        const mesIndex = dt.getMonth();
        if (!Number.isNaN(mesIndex) && mesIndex >= 0 && mesIndex < 12) {
          fluxoAnual[mesIndex].receitas += Number(v.total || 0);
        }
      });

      setDadosFluxoCaixa(
        fluxoAnual.map((f) => ({
          ...f,
          saldo: f.receitas - f.despesas,
        }))
      );

      const custoReal = (despRes.data || []).reduce((acc, curr) => acc + Number(curr.valor || 0), 0);
      const receitaReal = (vendRes.data || [])
        .filter((v) => (v.status_pagamento || '').toLowerCase() === 'pago')
        .reduce((acc, curr) => acc + Number(curr.total || 0), 0);

      setCustosOperacionais(custoReal);
      setReceitaTotal(receitaReal);
    } catch (error) {
      console.error('Erro ao carregar painel:', error.message);
      setErroCarga('Não foi possível carregar os dados do painel agora. Verifique sua conexão ou permissões.');
    } finally {
      setCarregando(false);
    }
  }, [abaAtiva, mes, ano, isAdmin, visaoPrincipal]);

  useEffect(() => {
    buscarDados();
  }, [buscarDados]);

  // 2. Edição de preços apenas nos produtos alterados
  const handleInputChange = (id, campo, valor) => {
    const numeroSeguro = Math.max(0, parseFloat(valor) || 0);
    setProdutos((prev) =>
      prev.map((prod) => (prod.id === id ? { ...prod, [campo]: numeroSeguro } : prod))
    );
    setAlteradosIds((prev) => {
      const proximo = new Set(prev);
      proximo.add(id);
      return proximo;
    });
  };

  const handleSalvarAlteracoes = async () => {
    if (alteradosIds.size === 0) return;

    try {
      setSalvando(true);
      const produtosAlterados = produtos.filter((p) => alteradosIds.has(p.id));

      const resultados = await Promise.all(
        produtosAlterados.map((prod) =>
          supabase
            .from('produtos')
            .update({
              preco_varejo: Math.max(0, Number(prod.preco_varejo) || 0),
              preco_atacado: Math.max(0, Number(prod.preco_atacado) || 0),
            })
            .eq('id', prod.id)
        )
      );

      const falha = resultados.find((r) => r.error);
      if (falha?.error) throw falha.error;

      setAlteradosIds(new Set());
      mostrarToast(
        `${produtosAlterados.length} ${produtosAlterados.length === 1 ? 'preço atualizado' : 'preços atualizados'} com sucesso.`
      );
      buscarDados();
    } catch (error) {
      console.error('Erro ao sincronizar preços:', error.message);
      mostrarToast('Falha ao sincronizar alterações de preço.', 'erro');
    } finally {
      setSalvando(false);
    }
  };

  // 3. Alternar status de entrega (com rollback seguro em caso de erro)
  const handleAlternarEntrega = async (pedidoId, statusAtual) => {
    const novoStatus = statusAtual === 'entregue' ? 'pendente' : 'entregue';
    setAtualizandoEntregaId(pedidoId);

    setVendas((prev) =>
      prev.map((v) => (v.id === pedidoId ? { ...v, status_entrega: novoStatus } : v))
    );

    try {
      const { error } = await supabase
        .from('vendas')
        .update({ status_entrega: novoStatus })
        .eq('id', pedidoId);
      if (error) throw error;
      mostrarToast(
        novoStatus === 'entregue' ? 'Entrega confirmada.' : 'Entrega marcada como pendente.'
      );
    } catch (error) {
      console.error('Erro ao atualizar entrega:', error.message);
      setVendas((prev) =>
        prev.map((v) => (v.id === pedidoId ? { ...v, status_entrega: statusAtual } : v))
      );
      mostrarToast('Não foi possível atualizar o status de entrega.', 'erro');
    } finally {
      setAtualizandoEntregaId(null);
    }
  };

  // 4. Cálculos derivados (Estoque real via variações, Comissões e Filtros)
  const { valorTotalEstoqueVarejo, topAlocacao } = useMemo(() => {
    let total = 0;
    const alocacao = [];

    produtos.forEach((p) => {
      const qtd = calcularEstoqueReal(p);
      const val = Number(p.preco_varejo || 0) * qtd;
      total += val;
      if (val > 0) {
        alocacao.push({ name: p.nome, value: val });
      }
    });

    alocacao.sort((a, b) => b.value - a.value);
    const top5 = alocacao.slice(0, 5);
    const outros = alocacao.slice(5).reduce((acc, curr) => acc + curr.value, 0);
    if (outros > 0) top5.push({ name: 'Outros Modelos', value: outros });

    return { valorTotalEstoqueVarejo: total, topAlocacao: top5 };
  }, [produtos]);

  const produtosFiltrados = useMemo(() => {
    const termo = termoBusca.toLowerCase().trim();
    if (!termo) return produtos;
    return produtos.filter((prod) => (prod.nome || '').toLowerCase().includes(termo));
  }, [produtos, termoBusca]);

  const desempenhoEquipe = useMemo(() => {
    const vendasPagas = vendas.filter((v) => (v.status_pagamento || '').toLowerCase() === 'pago');
    const taxaSegura = Math.min(100, Math.max(0, Number(taxaComissao) || 0));

    return equipe
      .map((membro) => {
        const vendasMembro = vendasPagas.filter((v) => v.vendedor_id === membro.id);
        const totalVendido = vendasMembro.reduce((acc, v) => acc + Number(v.total || 0), 0);
        return {
          ...membro,
          totalVendido,
          qtdVendas: vendasMembro.length,
          comissao: totalVendido * (taxaSegura / 100),
        };
      })
      .sort((a, b) => b.totalVendido - a.totalVendido);
  }, [equipe, vendas, taxaComissao]);

  const equipeComVendas = useMemo(
    () => desempenhoEquipe.filter((m) => m.totalVendido > 0),
    [desempenhoEquipe]
  );

  const pedidosFiltrados = useMemo(() => {
    const termo = buscaPedidos.toLowerCase().trim();
    return vendas.filter((v) => {
      const entregue = v.status_entrega === 'entregue';
      if (filtroEntrega === 'entregue' && !entregue) return false;
      if (filtroEntrega === 'pendente' && entregue) return false;

      if (!termo) return true;
      const bateCliente = (v.cliente_nome || '').toLowerCase().includes(termo);
      const bateCodigo = formatarCodigoPedido(v).toLowerCase().includes(termo);
      const bateTel = (v.cliente_telefone || '').includes(termo);
      return bateCliente || bateCodigo || bateTel;
    });
  }, [vendas, buscaPedidos, filtroEntrega]);

  const resultadoLiquido = receitaTotal - custosOperacionais;

  const selectClass =
    'bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2 text-xs md:text-sm font-semibold text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark cursor-pointer';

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

      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
        {/* NAVEGAÇÃO PRINCIPAL (ABAS EDITORIAIS) */}
        <nav
          aria-label="Visões do painel"
          className="flex items-center justify-center gap-6 md:gap-10 border-b border-stone-200/80 overflow-x-auto"
        >
          {isAdmin && (
            <button
              type="button"
              onClick={() => setVisaoPrincipal('dashboard')}
              className={`relative shrink-0 py-3.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors ${
                visaoPrincipal === 'dashboard'
                  ? 'text-stone-900 font-semibold'
                  : 'text-stone-400 hover:text-stone-700 font-medium'
              }`}
            >
              <IconeGrafico />
              <span>Dashboard</span>
              {visaoPrincipal === 'dashboard' && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900 rounded-full" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setVisaoPrincipal('pedidos')}
            className={`relative shrink-0 py-3.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors ${
              visaoPrincipal === 'pedidos'
                ? 'text-lua-rose-dark font-semibold'
                : 'text-stone-400 hover:text-stone-700 font-medium'
            }`}
          >
            <IconeCaixa />
            <span>Pedidos</span>
            {visaoPrincipal === 'pedidos' && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setVisaoPrincipal('comissoes')}
              className={`relative shrink-0 py-3.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors ${
                visaoPrincipal === 'comissoes'
                  ? 'text-stone-900 font-semibold'
                  : 'text-stone-400 hover:text-stone-700 font-medium'
              }`}
            >
              <IconeEquipe />
              <span>Comissões</span>
              {visaoPrincipal === 'comissoes' && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900 rounded-full" />
              )}
            </button>
          )}
        </nav>

        {/* BANNER DE ERRO DE CARGA */}
        {erroCarga && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs md:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erroCarga}</span>
            </div>
            <button
              type="button"
              onClick={buscarDados}
              className="self-start sm:self-auto px-4 py-1.5 rounded-full bg-rose-700 text-white text-xs font-semibold"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* ============================================================= */}
        {/* VISÃO 1: DASHBOARD FINANCEIRO E ESTOQUE (ADMIN) */}
        {/* ============================================================= */}
        {isAdmin && visaoPrincipal === 'dashboard' && (
          <div className="space-y-6 md:space-y-8 animate-fade-in">
            {/* Barra de Período */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white border border-stone-200/75 p-3.5 rounded-2xl shadow-2xs">
              <div className="flex bg-[#FAF7F5] p-1 rounded-xl border border-stone-200/70">
                <button
                  type="button"
                  onClick={() => setAbaAtiva('mensal')}
                  className={`flex-1 sm:flex-none text-xs font-semibold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    abaAtiva === 'mensal'
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Visão Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setAbaAtiva('anual')}
                  className={`flex-1 sm:flex-none text-xs font-semibold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    abaAtiva === 'anual'
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Projeção Anual
                </button>
              </div>

              <div className="flex items-center gap-2">
                {abaAtiva === 'mensal' && (
                  <select
                    aria-label="Selecionar mês"
                    value={mes}
                    onChange={(e) => setMes(e.target.value)}
                    className={`flex-1 sm:flex-none ${selectClass}`}
                  >
                    {MESES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Selecionar ano"
                  value={ano}
                  onChange={(e) => setAno(e.target.value)}
                  className={`flex-1 sm:flex-none ${selectClass}`}
                >
                  {anosDisponiveis.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
              <StatCard
                label="Receita Bruta (Paga)"
                value={carregando ? '...' : formatarMoeda(receitaTotal)}
                statusText={abaAtiva === 'mensal' ? 'Faturamento no mês' : 'Faturamento no ano'}
                statusType="gold"
              />
              <StatCard
                label="Despesas Operacionais"
                value={carregando ? '...' : formatarMoeda(custosOperacionais)}
                statusText={abaAtiva === 'mensal' ? 'Saídas no mês' : 'Saídas no ano'}
                statusType="alert"
              />
              <StatCard
                label="Resultado Líquido"
                value={carregando ? '...' : formatarMoeda(resultadoLiquido)}
                statusText="Receitas − Despesas"
                statusType={resultadoLiquido >= 0 ? 'neutral' : 'alert'}
              />
              <StatCard
                label="Capital Estocado"
                value={carregando ? '...' : formatarMoeda(valorTotalEstoqueVarejo)}
                statusText="Patrimônio real em variações"
                statusType="gold"
              />
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <section className="lg:col-span-2 bg-white border border-stone-200/75 rounded-3xl p-5 md:p-7 shadow-2xs">
                <div className="mb-4">
                  <h2 className="font-serif text-lg md:text-xl text-stone-900">
                    Demonstrativo de Resultado ({ano})
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Comparativo mensal de receitas pagas, despesas e saldo líquido.
                  </p>
                </div>
                <div className="h-64 w-full mt-4">
                  {carregando ? (
                    <div className="h-full bg-stone-100/70 rounded-2xl animate-pulse" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={dadosFluxoCaixa} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
                        <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716C' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#A8A29E' }} tickFormatter={formatarEixoY} />
                        <RechartsTooltip content={<TooltipCaixa ano={ano} />} />
                        <Legend verticalAlign="top" height={34} iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#78716C' }} />
                        <Bar dataKey="receitas" name="Receitas" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={26} />
                        <Bar dataKey="despesas" name="Despesas" fill="#BE123C" radius={[4, 4, 0, 0]} maxBarSize={26} />
                        <Line
                          type="monotone"
                          dataKey="saldo"
                          name="Saldo Líquido"
                          stroke="#C9A25B"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#C9A25B', strokeWidth: 2, stroke: '#fff' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>

              <section className="bg-white border border-stone-200/75 rounded-3xl p-5 md:p-7 shadow-2xs flex flex-col">
                <div className="mb-3">
                  <h2 className="font-serif text-lg md:text-xl text-stone-900">Alocação de Estoque</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Concentração de capital por modelo.</p>
                </div>
                <div className="h-56 w-full flex items-center justify-center relative my-auto">
                  {carregando ? (
                    <div className="w-40 h-40 rounded-full bg-stone-100 animate-pulse" />
                  ) : topAlocacao.length === 0 ? (
                    <span className="text-stone-400 text-xs">Sem capital estocado.</span>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={topAlocacao} innerRadius={64} outerRadius={88} paddingAngle={3} dataKey="value">
                            {topAlocacao.map((entry, idx) => (
                              <Cell key={entry.name} fill={CORES_GRAFICO[idx % CORES_GRAFICO.length]} />
                            ))}
                          </Pie>
                          <RechartsTooltip content={<TooltipRosca />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[10px] text-stone-400 font-semibold uppercase tracking-widest">
                          Estoque
                        </span>
                        <span className="text-sm font-semibold text-stone-900 tabular-nums">
                          {formatarEixoY(valorTotalEstoqueVarejo)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </section>
            </div>

            {/* Tabela de Ajuste Rápido de Preços */}
            <section className="bg-white border border-stone-200/75 rounded-3xl shadow-2xs overflow-hidden">
              <div className="p-5 md:p-7 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl text-stone-900">Ajuste Rápido de Preços</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Edite valores de varejo e atacado. Volumes de grade são ajustados na aba Estoque.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                      <IconeBusca />
                    </span>
                    <input
                      type="search"
                      placeholder="Buscar modelo..."
                      value={termoBusca}
                      onChange={(e) => setTermoBusca(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F5] border border-stone-200/80 rounded-xl text-xs md:text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                    />
                  </div>
                  <Button
                    variant="gold"
                    type="button"
                    onClick={handleSalvarAlteracoes}
                    disabled={salvando || carregando || alteradosIds.size === 0}
                    className="w-full sm:w-auto whitespace-nowrap py-2.5 px-5 rounded-xl text-xs font-semibold uppercase tracking-[0.14em]"
                  >
                    {salvando
                      ? 'Salvando...'
                      : alteradosIds.size > 0
                      ? `Sincronizar (${alteradosIds.size})`
                      : 'Sem alterações'}
                  </Button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-600 min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAF7F5] border-b border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                      <th className="px-5 py-3.5">Modelo</th>
                      <th className="px-5 py-3.5">Varejo (R$)</th>
                      <th className="px-5 py-3.5">Atacado (R$)</th>
                      <th className="px-5 py-3.5 text-center">Estoque Real</th>
                      <th className="px-5 py-3.5 text-right">Patrimônio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {carregando ? (
                      <tr>
                        <td colSpan="5" className="p-10 text-center text-xs text-stone-400">
                          Carregando portfólio...
                        </td>
                      </tr>
                    ) : produtosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-10 text-center text-xs text-stone-400">
                          Nenhum modelo encontrado.
                        </td>
                      </tr>
                    ) : (
                      produtosFiltrados.map((prod) => {
                        const qtdReal = calcularEstoqueReal(prod);
                        const foiAlterado = alteradosIds.has(prod.id);
                        return (
                          <tr
                            key={prod.id}
                            className={`transition-colors ${
                              foiAlterado ? 'bg-amber-50/40' : 'hover:bg-[#FAF7F5]/60'
                            }`}
                          >
                            <td className="px-5 py-3.5 font-serif text-stone-900 truncate max-w-[240px]">
                              {prod.nome}
                            </td>
                            <td className="px-5 py-3.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={prod.preco_varejo ?? 0}
                                onChange={(e) => handleInputChange(prod.id, 'preco_varejo', e.target.value)}
                                className="w-28 px-3 py-1.5 bg-[#FAF7F5] border border-stone-200/80 focus:bg-white focus:border-lua-rose-dark rounded-lg text-sm font-semibold tabular-nums outline-none"
                              />
                            </td>
                            <td className="px-5 py-3.5">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={prod.preco_atacado ?? 0}
                                onChange={(e) => handleInputChange(prod.id, 'preco_atacado', e.target.value)}
                                className="w-28 px-3 py-1.5 bg-[#FAF7F5] border border-stone-200/80 focus:bg-white focus:border-lua-rose-dark rounded-lg text-sm font-semibold tabular-nums outline-none"
                              />
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                                  qtdReal === 0
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-stone-100 text-stone-700'
                                }`}
                              >
                                {qtdReal} un
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right font-semibold text-stone-800 tabular-nums">
                              {formatarMoeda(Number(prod.preco_varejo || 0) * qtdReal)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================= */}
        {/* VISÃO 2: CONTROLE LOGÍSTICO E PEDIDOS */}
        {/* ============================================================= */}
        {visaoPrincipal === 'pedidos' && (
          <section className="bg-white border border-stone-200/75 rounded-3xl shadow-2xs overflow-hidden animate-fade-in">
            <div className="p-5 md:p-7 border-b border-stone-100 space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block">
                    Operação • Entregas
                  </span>
                  <h2 className="font-serif text-xl md:text-2xl text-stone-900 mt-0.5">
                    Controle Logístico e Pedidos
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    Acompanhe pagamentos e atualize o status de entrega de cada pedido.
                  </p>
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                  <select
                    aria-label="Mês dos pedidos"
                    value={mes}
                    onChange={(e) => setMes(e.target.value)}
                    className={`flex-1 md:flex-none ${selectClass}`}
                  >
                    {MESES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Ano dos pedidos"
                    value={ano}
                    onChange={(e) => setAno(e.target.value)}
                    className={`flex-1 md:flex-none ${selectClass}`}
                  >
                    {anosDisponiveis.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Busca e filtro rápido de entrega */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                    <IconeBusca />
                  </span>
                  <input
                    type="search"
                    placeholder="Buscar por cliente, telefone ou código do pedido..."
                    value={buscaPedidos}
                    onChange={(e) => setBuscaPedidos(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F5] border border-stone-200/80 rounded-xl text-xs md:text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                  />
                </div>
                <div className="flex bg-[#FAF7F5] p-1 rounded-xl border border-stone-200/70">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'pendente', label: 'A entregar' },
                    { id: 'entregue', label: 'Entregues' },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setFiltroEntrega(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        filtroEntrega === item.id
                          ? 'bg-stone-900 text-white'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-stone-600 min-w-[880px]">
                <thead>
                  <tr className="bg-[#FAF7F5] border-b border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                    <th className="px-5 py-3.5">Pedido</th>
                    <th className="px-5 py-3.5">Cliente</th>
                    <th className="px-5 py-3.5">Itens Comprados</th>
                    <th className="px-5 py-3.5">Valor / Data</th>
                    <th className="px-5 py-3.5 text-center">Pagamento</th>
                    <th className="px-5 py-3.5 text-center">Entrega</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {carregando ? (
                    <tr>
                      <td colSpan="6" className="p-12 text-center text-xs text-stone-400">
                        Carregando pedidos...
                      </td>
                    </tr>
                  ) : pedidosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="p-12 text-center text-xs text-stone-400">
                        Nenhum pedido localizado neste período.
                      </td>
                    </tr>
                  ) : (
                    pedidosFiltrados.map((venda) => {
                      const pago = (venda.status_pagamento || '').toLowerCase() === 'pago';
                      const entregue = venda.status_entrega === 'entregue';

                      return (
                        <tr key={venda.id} className="hover:bg-[#FAF7F5]/60 transition-colors">
                          <td className="px-5 py-4">
                            <span className="font-mono text-stone-900 text-xs font-semibold block">
                              {formatarCodigoPedido(venda)}
                            </span>
                            <span className="text-[10px] text-stone-400 uppercase">
                              {venda.tipo_venda === 'pdv' ? 'PDV' : 'Online'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div
                              className="font-semibold text-stone-900 truncate max-w-[170px] text-xs md:text-sm"
                              title={venda.cliente_nome}
                            >
                              {venda.cliente_nome || 'Não informado'}
                            </div>
                            <div className="text-[11px] text-stone-400 font-mono mt-0.5">
                              {venda.cliente_telefone || '—'}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="text-xs text-stone-600 space-y-1">
                              {Array.isArray(venda.itens) && venda.itens.length > 0 ? (
                                venda.itens.map((item, idx) => (
                                  <div key={idx} className="flex gap-2 items-center">
                                    <span className="bg-stone-100 px-1.5 py-0.5 rounded text-[10px] font-semibold text-stone-600 tabular-nums">
                                      {item.quantidade || 1}x
                                    </span>
                                    <span className="truncate max-w-[200px]" title={item.nome}>
                                      {item.nome}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-stone-400 italic">Detalhes indisponíveis</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="font-semibold text-stone-900 text-sm tabular-nums">
                              {formatarMoeda(venda.total)}
                            </div>
                            <div className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
                              {venda.criado_em
                                ? new Date(venda.criado_em).toLocaleString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <span
                              className={`text-[11px] font-semibold px-3 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                                pago
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                                  : 'bg-amber-50 text-amber-900 border-amber-200/80'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  pago ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                                }`}
                              />
                              {pago ? 'Pago' : 'Pendente'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              disabled={atualizandoEntregaId === venda.id}
                              onClick={() => handleAlternarEntrega(venda.id, venda.status_entrega)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer disabled:opacity-50 ${
                                entregue
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80 hover:bg-stone-100 hover:text-stone-600 hover:border-stone-200'
                                  : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-900 hover:text-white hover:border-stone-900'
                              }`}
                            >
                              {entregue && <IconeCheck />}
                              <span>{entregue ? 'Entregue' : 'Marcar entrega'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ============================================================= */}
        {/* VISÃO 3: DESEMPENHO E COMISSÕES DA EQUIPE (ADMIN) */}
        {/* ============================================================= */}
        {isAdmin && visaoPrincipal === 'comissoes' && (
          <div className="space-y-6 md:space-y-8 animate-fade-in">
            {/* Controles da Aba Comissões */}
            <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-4 bg-white border border-stone-200/75 p-3.5 rounded-2xl shadow-2xs">
              <div className="flex bg-[#FAF7F5] p-1 rounded-xl border border-stone-200/70">
                <button
                  type="button"
                  onClick={() => setAbaAtiva('mensal')}
                  className={`flex-1 xl:flex-none text-xs font-semibold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    abaAtiva === 'mensal'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Visão Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setAbaAtiva('anual')}
                  className={`flex-1 xl:flex-none text-xs font-semibold px-4 py-2 rounded-lg transition-all cursor-pointer ${
                    abaAtiva === 'anual'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Projeção Anual
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 justify-between xl:justify-end">
                <div className="flex items-center gap-2 bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3 py-1.5">
                  <label htmlFor="taxa-comissao" className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Comissão (%)
                  </label>
                  <input
                    id="taxa-comissao"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxaComissao}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setTaxaComissao(Number.isNaN(val) ? 0 : Math.min(100, Math.max(0, val)));
                    }}
                    className="w-16 bg-white border border-stone-200 rounded-lg px-2 py-1 text-xs md:text-sm font-semibold text-lua-rose-dark outline-none focus:border-lua-rose-dark text-center tabular-nums"
                  />
                </div>

                {abaAtiva === 'mensal' && (
                  <select
                    aria-label="Mês das comissões"
                    value={mes}
                    onChange={(e) => setMes(e.target.value)}
                    className={selectClass}
                  >
                    {MESES.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.abrev}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Ano das comissões"
                  value={ano}
                  onChange={(e) => setAno(e.target.value)}
                  className={selectClass}
                >
                  {anosDisponiveis.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Gráficos de Desempenho */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <section className="lg:col-span-2 bg-white border border-stone-200/75 rounded-3xl p-5 md:p-7 shadow-2xs">
                <div className="mb-4">
                  <h2 className="font-serif text-lg md:text-xl text-stone-900">Ranking de Faturamento</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Comparativo de vendas pagas por colaborador no período.
                  </p>
                </div>
                <div className="h-64 w-full mt-4">
                  {carregando ? (
                    <div className="h-full bg-stone-100/70 rounded-2xl animate-pulse" />
                  ) : equipeComVendas.length === 0 ? (
                    <div className="h-full flex items-center justify-center border border-dashed border-stone-200 rounded-2xl">
                      <span className="text-stone-400 text-xs">
                        Nenhuma venda registrada pela equipe neste período.
                      </span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={desempenhoEquipe} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
                        <XAxis dataKey="nome" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716C' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#A8A29E' }} tickFormatter={formatarEixoY} />
                        <RechartsTooltip content={<TooltipComissao />} cursor={{ fill: '#FAF7F5' }} />
                        <Bar dataKey="totalVendido" fill="#8B5A62" radius={[6, 6, 0, 0]} maxBarSize={38} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>

              <section className="bg-white border border-stone-200/75 rounded-3xl p-5 md:p-7 shadow-2xs flex flex-col">
                <div className="mb-3">
                  <h2 className="font-serif text-lg md:text-xl text-stone-900">Participação (Share)</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Fatia de vendas por colaborador.</p>
                </div>
                <div className="h-56 w-full flex items-center justify-center my-auto">
                  {carregando ? (
                    <div className="w-40 h-40 rounded-full bg-stone-100 animate-pulse" />
                  ) : equipeComVendas.length === 0 ? (
                    <span className="text-stone-400 text-xs">Gráfico indisponível.</span>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={equipeComVendas}
                          innerRadius={64}
                          outerRadius={88}
                          paddingAngle={3}
                          dataKey="totalVendido"
                          nameKey="nome"
                        >
                          {equipeComVendas.map((entry, idx) => (
                            <Cell key={entry.id} fill={CORES_GRAFICO[idx % CORES_GRAFICO.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<TooltipRosca />} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>
            </div>

            {/* Tabela de Comissões */}
            <section className="bg-white border border-stone-200/75 rounded-3xl shadow-2xs overflow-hidden">
              <div className="p-5 md:p-7 border-b border-stone-100">
                <h2 className="font-serif text-xl text-stone-900">Extrato de Comissões</h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Repasse estimado sobre vendas confirmadas ({taxaComissao}%).
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-stone-600 min-w-[650px]">
                  <thead>
                    <tr className="bg-[#FAF7F5] border-b border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                      <th className="px-5 py-3.5">Colaborador</th>
                      <th className="px-5 py-3.5 text-center">Vendas Pagas</th>
                      <th className="px-5 py-3.5 text-right">Faturamento</th>
                      <th className="px-5 py-3.5 text-right">Comissão Estimada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {carregando ? (
                      <tr>
                        <td colSpan="4" className="p-10 text-center text-xs text-stone-400">
                          Calculando resultados...
                        </td>
                      </tr>
                    ) : desempenhoEquipe.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="p-10 text-center text-xs text-stone-400">
                          Nenhum membro na equipe registrado.
                        </td>
                      </tr>
                    ) : (
                      desempenhoEquipe.map((membro) => (
                        <tr key={membro.id} className="hover:bg-[#FAF7F5]/60 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-stone-900 text-sm">{membro.nome}</div>
                            <div className="text-[10px] text-stone-400 uppercase tracking-widest mt-0.5">
                              {membro.role === 'admin' ? 'Gestor' : 'Vendedor'}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="bg-stone-100 px-3 py-1 rounded-full text-xs font-semibold text-stone-700 tabular-nums">
                              {membro.qtdVendas}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right font-semibold text-stone-900 tabular-nums">
                            {formatarMoeda(membro.totalVendido)}
                          </td>
                          <td className="px-5 py-4 text-right font-semibold text-emerald-700 bg-emerald-50/40 tabular-nums">
                            {formatarMoeda(membro.comissao)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3.5 bg-[#FAF7F5] border-t border-stone-100 text-[11px] text-stone-400 text-center">
                O cálculo considera apenas vendas com status <strong>Pago</strong> vinculadas a um vendedor no período.
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}