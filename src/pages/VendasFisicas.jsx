import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import { supabase } from '../services/supabase';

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

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatarCodigoRef(id) {
  if (!id) return '';
  if (Number.isInteger(Number(id))) return `REF-${String(id).padStart(5, '0')}`;
  const numeros = String(id).replace(/\D/g, '');
  if (numeros.length >= 5) return `REF-${numeros.substring(0, 5)}`;
  return `REF-${String(id).substring(0, 5).toUpperCase()}`;
}

function formatarCodigoVenda(venda) {
  if (venda.codigo_pedido) return venda.codigo_pedido;
  return `#VD-${String(venda.id || '').substring(0, 5).toUpperCase()}`;
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeUsuario = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);

const IconeSacola = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

const IconeBusca = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const IconeCartao = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
  </svg>
);

const IconePix = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
  </svg>
);

const IconeDinheiro = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
  </svg>
);

const IconeLixeira = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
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

const FORMAS_PAGAMENTO = [
  { id: 'pix', label: 'Pix', icone: IconePix },
  { id: 'credito', label: 'Crédito', icone: IconeCartao },
  { id: 'debito', label: 'Débito', icone: IconeCartao },
  { id: 'dinheiro', label: 'Dinheiro', icone: IconeDinheiro },
];

export default function VendasFisicas({ userRole }) {
  const clienteBoxRef = useRef(null);
  const produtoBoxRef = useRef(null);

  // Dados do Banco
  const [produtosEstoque, setProdutosEstoque] = useState([]);
  const [listaClientes, setListaClientes] = useState([]);
  const [equipe, setEquipe] = useState([]);

  // Vendedor Ativo
  const [vendedorId, setVendedorId] = useState('');

  // Carrinho e Lançamento
  const [carrinho, setCarrinho] = useState([]);
  const [quantidade, setQuantidade] = useState(1);

  // Autocomplete e Variações de Produtos
  const [buscaProduto, setBuscaProduto] = useState('');
  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [corSelecionada, setCorSelecionada] = useState('');
  const [tamanhoSelecionado, setTamanhoSelecionado] = useState('');
  const [tipoPreco, setTipoPreco] = useState('varejo');
  const [mostrarSugestoesProd, setMostrarSugestoesProd] = useState(false);

  // Condições Comerciais
  const [formaPagamento, setFormaPagamento] = useState('pix');
  const [parcelas, setParcelas] = useState(1);
  const [desconto, setDesconto] = useState(0);

  // Identificação do Cliente
  const [buscaCliente, setBuscaCliente] = useState('');
  const [clienteSelecionado, setClienteSelecionado] = useState({ nome: 'Cliente Balcão (PDV)', cpf: '' });
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);

  // Histórico e Estados de Interface
  const [vendasRealizadas, setVendasRealizadas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [processandoVenda, setProcessandoVenda] = useState(false);
  const [erroCaixa, setErroCaixa] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3000);
  }, []);

  // Fecha dropdowns ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (clienteBoxRef.current && !clienteBoxRef.current.contains(e.target)) {
        setMostrarSugestoes(false);
      }
      if (produtoBoxRef.current && !produtoBoxRef.current.contains(e.target)) {
        setMostrarSugestoesProd(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 1. Carregar dados iniciais do PDV
  const inicializarPDV = useCallback(async () => {
    try {
      setCarregando(true);
      setErroCaixa('');

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const hojeInicio = new Date();
      hojeInicio.setHours(0, 0, 0, 0);

      const [equipeRes, prodsRes, clisRes, vndsRes] = await Promise.all([
        supabase
          .from('perfis')
          .select('id, nome')
          .in('role', ['vendedor', 'admin'])
          .order('nome'),
        supabase
          .from('produtos')
          .select('id, nome, preco_varejo, preco_atacado, variacoes, foto_url')
          .order('nome', { ascending: true }),
        supabase
          .from('clientes')
          .select('id, nome, cpf, whatsapp')
          .order('nome', { ascending: true }),
        supabase
          .from('vendas')
          .select('id, codigo_pedido, criado_em, cliente_nome, cliente_cpf, forma_pagamento, parcelas, vendedor_id, total, desconto')
          .eq('tipo_venda', 'pdv')
          .gte('criado_em', hojeInicio.toISOString())
          .order('criado_em', { ascending: false }),
      ]);

      if (prodsRes.error) throw prodsRes.error;

      const equipeLista = equipeRes.data || [];
      setEquipe(equipeLista);

      if (user && equipeLista.length > 0) {
        const usuarioAtual = equipeLista.find((e) => e.id === user.id);
        if (usuarioAtual) setVendedorId(usuarioAtual.id);
      }

      const prodsComEstoque = (prodsRes.data || []).filter((p) =>
        parseVariacoes(p.variacoes).some((v) => Number(v.quantidade) > 0)
      );
      setProdutosEstoque(prodsComEstoque);
      setListaClientes(clisRes.data || []);
      setVendasRealizadas(vndsRes.data || []);
    } catch (error) {
      console.error('Erro ao inicializar PDV:', error.message);
      setErroCaixa('Não foi possível carregar os dados do caixa. Verifique sua conexão.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    inicializarPDV();
  }, [inicializarPDV]);

  // Variações derivadas com useMemo
  const variacoesDoProduto = useMemo(
    () => (produtoSelecionado ? parseVariacoes(produtoSelecionado.variacoes) : []),
    [produtoSelecionado]
  );

  const coresDisponiveis = useMemo(
    () => [...new Set(variacoesDoProduto.map((v) => v.cor).filter(Boolean))],
    [variacoesDoProduto]
  );

  const tamanhosDaCor = useMemo(
    () => (corSelecionada ? variacoesDoProduto.filter((v) => v.cor === corSelecionada) : []),
    [variacoesDoProduto, corSelecionada]
  );

  const variacaoAtual = useMemo(() => {
    if (!corSelecionada || !tamanhoSelecionado) return null;
    return variacoesDoProduto.find(
      (v) => v.cor === corSelecionada && v.tamanho === tamanhoSelecionado
    ) || null;
  }, [variacoesDoProduto, corSelecionada, tamanhoSelecionado]);

  useEffect(() => {
    if (coresDisponiveis.length === 1 && !corSelecionada) {
      setCorSelecionada(coresDisponiveis[0]);
    }
  }, [coresDisponiveis, corSelecionada]);

  // Preço unitário em tempo real antes de adicionar
  const precoUnitarioPreview = useMemo(() => {
    if (!produtoSelecionado) return 0;
    const base =
      tipoPreco === 'atacado' && Number(produtoSelecionado.preco_atacado) > 0
        ? Number(produtoSelecionado.preco_atacado)
        : Number(produtoSelecionado.preco_varejo || 0);
    const adicional = Number(variacaoAtual?.preco_adicional || 0);
    return base + adicional;
  }, [produtoSelecionado, tipoPreco, variacaoAtual]);

  // 2. Adicionar item ao carrinho validando estoque acumulado
  const handleAdicionarItem = (e) => {
    e.preventDefault();
    setErroCaixa('');

    if (!produtoSelecionado) {
      setErroCaixa('Selecione um pijama válido da lista antes de inserir.');
      return;
    }
    if (!corSelecionada || !tamanhoSelecionado || !variacaoAtual) {
      setErroCaixa('Selecione uma cor e um tamanho disponíveis.');
      return;
    }

    const qtdDesejada = Math.max(1, parseInt(quantidade, 10) || 1);
    const estoqueReal = Number(variacaoAtual.quantidade || 0);

    // Soma quantas unidades desta mesma variação já estão na sacola operacional
    const qtdJaNoCarrinho = carrinho
      .filter(
        (i) =>
          String(i.produtoId) === String(produtoSelecionado.id) &&
          i.cor === variacaoAtual.cor &&
          i.tamanho === variacaoAtual.tamanho
      )
      .reduce((acc, i) => acc + Number(i.quantidade || 0), 0);

    if (qtdJaNoCarrinho + qtdDesejada > estoqueReal) {
      const restante = Math.max(0, estoqueReal - qtdJaNoCarrinho);
      setErroCaixa(
        restante === 0
          ? `Todas as ${estoqueReal} unidades disponíveis de ${variacaoAtual.cor} - ${variacaoAtual.tamanho} já estão na sacola.`
          : `Limite disponível para ${variacaoAtual.cor} - ${variacaoAtual.tamanho}: apenas mais ${restante} ${restante === 1 ? 'peça' : 'peças'}.`
      );
      return;
    }

    const tabelaEfetiva =
      tipoPreco === 'atacado' && Number(produtoSelecionado.preco_atacado) > 0
        ? 'atacado'
        : 'varejo';

    setCarrinho((prev) => {
      const existente = prev.find(
        (i) =>
          String(i.produtoId) === String(produtoSelecionado.id) &&
          i.cor === variacaoAtual.cor &&
          i.tamanho === variacaoAtual.tamanho &&
          i.tabela === tabelaEfetiva
      );

      if (existente) {
        const novaQtd = existente.quantidade + qtdDesejada;
        return prev.map((i) =>
          i.idTemp === existente.idTemp
            ? { ...i, quantidade: novaQtd, totalItem: i.precoUnitario * novaQtd }
            : i
        );
      }

      return [
        ...prev,
        {
          idTemp: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          produtoId: produtoSelecionado.id,
          id_base: produtoSelecionado.id,
          nome: `${produtoSelecionado.nome} | ${variacaoAtual.cor} - ${variacaoAtual.tamanho}`,
          cor: variacaoAtual.cor,
          tamanho: variacaoAtual.tamanho,
          quantidade: qtdDesejada,
          estoqueDisponivel: estoqueReal,
          precoUnitario: precoUnitarioPreview,
          totalItem: precoUnitarioPreview * qtdDesejada,
          codigoRef: formatarCodigoRef(produtoSelecionado.id),
          tabela: tabelaEfetiva,
        },
      ];
    });

    setProdutoSelecionado(null);
    setBuscaProduto('');
    setCorSelecionada('');
    setTamanhoSelecionado('');
    setQuantidade(1);
    setTipoPreco('varejo');
  };

  const alterarQuantidadeItem = (item, delta) => {
    setErroCaixa('');
    const novaQtd = item.quantidade + delta;

    if (novaQtd <= 0) {
      setCarrinho((prev) => prev.filter((i) => i.idTemp !== item.idTemp));
      return;
    }

    const qtdOutrasLinhas = carrinho
      .filter(
        (i) =>
          i.idTemp !== item.idTemp &&
          String(i.produtoId) === String(item.produtoId) &&
          i.cor === item.cor &&
          i.tamanho === item.tamanho
      )
      .reduce((acc, i) => acc + i.quantidade, 0);

    if (item.estoqueDisponivel && qtdOutrasLinhas + novaQtd > item.estoqueDisponivel) {
      setErroCaixa(`Estoque máximo atingido para ${item.cor} - ${item.tamanho} (${item.estoqueDisponivel} un).`);
      return;
    }

    setCarrinho((prev) =>
      prev.map((i) =>
        i.idTemp === item.idTemp
          ? { ...i, quantidade: novaQtd, totalItem: i.precoUnitario * novaQtd }
          : i
      )
    );
  };

  const handleRemoverItem = (idTemp) => {
    setCarrinho((prev) => prev.filter((i) => i.idTemp !== idTemp));
  };

  const subtotalVenda = useMemo(
    () => carrinho.reduce((acc, item) => acc + Number(item.totalItem || 0), 0),
    [carrinho]
  );

  const descontoValido = useMemo(
    () => Math.max(0, Math.min(subtotalVenda, Number(desconto || 0))),
    [desconto, subtotalVenda]
  );

  const totalACobrar = Math.max(0, subtotalVenda - descontoValido);

  const clientesFiltrados = useMemo(() => {
    const termo = buscaCliente.toLowerCase().trim();
    if (!termo) return [];
    const termoDigitos = termo.replace(/\D/g, '');
    return listaClientes.filter((c) => {
      const bateNome = (c.nome || '').toLowerCase().includes(termo);
      const bateCpf = termoDigitos.length > 0 && (c.cpf || '').replace(/\D/g, '').includes(termoDigitos);
      return bateNome || bateCpf;
    });
  }, [listaClientes, buscaCliente]);

  const selecionarCliente = (cli) => {
    setClienteSelecionado({ nome: cli.nome, cpf: cli.cpf || '' });
    setBuscaCliente(`${cli.nome}${cli.cpf ? ` (${cli.cpf})` : ''}`);
    setMostrarSugestoes(false);
  };

  const limparCliente = () => {
    setClienteSelecionado({ nome: 'Cliente Balcão (PDV)', cpf: '' });
    setBuscaCliente('');
    setMostrarSugestoes(false);
  };

  const produtosFiltrados = useMemo(() => {
    const termo = buscaProduto.toLowerCase().trim();
    if (!termo) return [];
    const numerosDaBusca = termo.replace(/\D/g, '');

    return produtosEstoque.filter((p) => {
      const nomeProduto = (p.nome || '').toLowerCase();
      const codigoProduto = formatarCodigoRef(p.id).toLowerCase();
      const numerosDoCodigo = codigoProduto.replace(/\D/g, '');

      return (
        nomeProduto.includes(termo) ||
        codigoProduto.includes(termo) ||
        (numerosDaBusca.length > 0 && numerosDoCodigo.includes(numerosDaBusca))
      );
    });
  }, [produtosEstoque, buscaProduto]);

  const selecionarProduto = (prod) => {
    setProdutoSelecionado(prod);
    setBuscaProduto(prod.nome);
    setCorSelecionada('');
    setTamanhoSelecionado('');
    setTipoPreco('varejo');
    setQuantidade(1);
    setMostrarSugestoesProd(false);
    setErroCaixa('');
  };

  // 3. Finalizar venda via RPC atômica no Supabase
  const handleFinalizarVenda = async () => {
    setErroCaixa('');
    if (carrinho.length === 0 || processandoVenda) return;

    if (!vendedorId) {
      setErroCaixa('Selecione o vendedor responsável antes de finalizar a venda.');
      return;
    }

    try {
      setProcessandoVenda(true);

      const itensPayload = carrinho.map((item) => ({
        produtoId: String(item.produtoId),
        cor: item.cor,
        tamanho: item.tamanho,
        quantidade: Number(item.quantidade),
        tabela: item.tabela === 'atacado' ? 'atacado' : 'varejo',
      }));

      const { data: resultado, error: rpcError } = await supabase.rpc('finalizar_venda_pdv', {
        p_vendedor_id: vendedorId,
        p_cliente_nome: clienteSelecionado.nome,
        p_cliente_cpf: clienteSelecionado.cpf || null,
        p_forma_pagamento: formaPagamento,
        p_parcelas: formaPagamento === 'credito' ? parseInt(parcelas, 10) : 1,
        p_desconto: descontoValido,
        p_itens: itensPayload,
      });

      if (rpcError) throw rpcError;

      mostrarToast(
        `Venda ${resultado?.codigo_pedido || ''} finalizada • ${formatarMoeda(resultado?.total ?? totalACobrar)}`
      );

      setCarrinho([]);
      setDesconto(0);
      setParcelas(1);
      setFormaPagamento('pix');
      limparCliente();
      setProdutoSelecionado(null);
      setBuscaProduto('');
      setTipoPreco('varejo');

      await inicializarPDV();
    } catch (error) {
      console.error('Falha na transação do PDV:', error.message);
      setErroCaixa(
        error.message?.includes('Estoque insuficiente') || error.message?.includes('permissão')
          ? error.message
          : 'Erro ao finalizar venda. Verifique se a função finalizar_venda_pdv está ativa no Supabase.'
      );
    } finally {
      setProcessandoVenda(false);
    }
  };

  const totalVendidoHoje = useMemo(
    () => vendasRealizadas.reduce((acc, v) => acc + Number(v.total || 0), 0),
    [vendasRealizadas]
  );

  const getNomeVendedor = (id) => {
    const v = equipe.find((e) => e.id === id);
    return v ? v.nome : 'Não identificado';
  };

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
          <span className={`w-2 h-2 rounded-full shrink-0 ${toast.tipo === 'erro' ? 'bg-rose-400' : 'bg-lua-gold'}`} />
          <span>{toast.texto}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
        {/* BANNER DE ERRO INLINE */}
        {erroCaixa && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs md:text-sm flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erroCaixa}</span>
            </div>
            <button
              type="button"
              onClick={() => setErroCaixa('')}
              className="text-rose-500 hover:text-rose-800 text-xs font-semibold shrink-0"
            >
              Fechar
            </button>
          </div>
        )}

        {/* INDICADORES + VENDEDOR RESPONSÁVEL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {userRole === 'admin' && (
            <StatCard
              label="Faturamento de Caixa (Hoje)"
              value={formatarMoeda(totalVendidoHoje)}
              statusText={`${vendasRealizadas.length} ${vendasRealizadas.length === 1 ? 'venda registrada' : 'vendas registradas'}`}
              statusType="gold"
            />
          )}

          <StatCard
            label="Subtotal Atual"
            value={formatarMoeda(subtotalVenda)}
            statusText={`Líquido a receber: ${formatarMoeda(totalACobrar)}`}
            statusType="neutral"
          />

          <div
            className={`bg-white border p-4 md:p-5 rounded-2xl shadow-2xs flex flex-col justify-between relative overflow-hidden ${
              userRole !== 'admin' ? 'border-stone-200/80' : 'border-lua-rose-dark/25'
            }`}
          >
            <div
              className={`absolute top-0 left-0 w-1 h-full ${
                userRole !== 'admin' ? 'bg-stone-300' : 'bg-lua-rose-dark'
              }`}
            />
            <div className="flex flex-col h-full pl-2.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.14em] text-stone-400">
                  Vendedor Responsável
                </span>
                {userRole !== 'admin' && (
                  <span className="text-[10px] bg-stone-100 text-stone-500 px-2 py-0.5 rounded-full font-medium uppercase">
                    Fixo
                  </span>
                )}
              </div>
              <select
                aria-label="Vendedor responsável"
                value={vendedorId}
                onChange={(e) => setVendedorId(e.target.value)}
                disabled={userRole !== 'admin'}
                className={`w-full bg-[#FAF7F5] border rounded-xl px-3 py-2 text-sm font-semibold focus:outline-none focus:border-lua-rose-dark ${
                  userRole !== 'admin'
                    ? 'border-stone-100 text-stone-500 cursor-not-allowed'
                    : 'border-stone-200/80 text-stone-800'
                }`}
              >
                <option value="" disabled>
                  Selecione quem está vendendo...
                </option>
                {equipe.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* CORPO DO PDV: 2 COLUNAS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUNA ESQUERDA (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            {/* 1. IDENTIFICAR CLIENTE */}
            <section
              ref={clienteBoxRef}
              className="bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs relative"
            >
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 className="font-serif text-lg text-stone-900 flex items-center gap-2">
                  <IconeUsuario className="w-4 h-4 text-lua-rose-dark" />
                  Identificar Cliente
                </h2>
                {clienteSelecionado.nome !== 'Cliente Balcão (PDV)' && (
                  <button
                    type="button"
                    onClick={limparCliente}
                    className="text-[11px] font-medium text-stone-400 hover:text-lua-rose-dark transition-colors"
                  >
                    Usar Cliente Balcão
                  </button>
                )}
              </div>

              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                  <IconeBusca />
                </span>
                <input
                  type="text"
                  placeholder="Digite o nome ou CPF da cliente..."
                  value={buscaCliente}
                  onChange={(e) => {
                    setBuscaCliente(e.target.value);
                    setMostrarSugestoes(true);
                  }}
                  onFocus={() => setMostrarSugestoes(true)}
                  className={`${inputClass} pl-10`}
                />

                {mostrarSugestoes && buscaCliente.trim() && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-2xl shadow-xl max-h-52 overflow-y-auto z-50 divide-y divide-stone-100">
                    {clientesFiltrados.length === 0 ? (
                      <div className="p-3.5 text-xs text-stone-400">
                        Nenhuma cliente localizada. Deixe em branco para venda de balcão.
                      </div>
                    ) : (
                      clientesFiltrados.map((c) => (
                        <button
                          type="button"
                          key={c.id || c.nome}
                          onClick={() => selecionarCliente(c)}
                          className="w-full text-left px-4 py-3 text-xs md:text-sm text-stone-700 hover:bg-[#FAF7F5] flex justify-between items-center font-medium transition-colors"
                        >
                          <span>{c.nome}</span>
                          <span className="text-[11px] text-stone-400 font-mono">
                            {c.cpf || 'Sem CPF'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <p className="text-[11px] text-stone-400 mt-2.5 ml-1">
                Selecionada:{' '}
                <strong className="text-stone-700 font-semibold">{clienteSelecionado.nome}</strong>
              </p>
            </section>

            {/* 2. LANÇAR PIJAMA */}
            <section
              ref={produtoBoxRef}
              className="bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs"
            >
              <h2 className="font-serif text-lg text-stone-900 mb-4 flex items-center gap-2">
                <IconeSacola className="w-4 h-4 text-lua-rose-dark" />
                Lançar Peça
              </h2>

              <form onSubmit={handleAdicionarItem} className="space-y-4">
                <div className="relative">
                  <label
                    htmlFor="pdv-busca-prod"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    1. Buscar Modelo ou Referência
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                      <IconeBusca />
                    </span>
                    <input
                      id="pdv-busca-prod"
                      type="text"
                      placeholder="Digite o nome ou código (ex: 150)..."
                      value={buscaProduto}
                      onChange={(e) => {
                        setBuscaProduto(e.target.value);
                        setMostrarSugestoesProd(true);
                        if (produtoSelecionado) setProdutoSelecionado(null);
                      }}
                      onFocus={() => setMostrarSugestoesProd(true)}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>

                  {mostrarSugestoesProd && buscaProduto.trim() && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-2xl shadow-xl max-h-56 overflow-y-auto z-50 divide-y divide-stone-100">
                      {produtosFiltrados.length === 0 ? (
                        <div className="p-3.5 text-xs text-stone-400">
                          Nenhum modelo em estoque com essa referência.
                        </div>
                      ) : (
                        produtosFiltrados.map((p) => (
                          <button
                            type="button"
                            key={p.id}
                            onClick={() => selecionarProduto(p)}
                            className="w-full text-left px-4 py-3 text-xs md:text-sm text-stone-700 hover:bg-[#FAF7F5] flex justify-between items-center gap-2 font-medium transition-colors"
                          >
                            <span className="truncate flex items-center gap-2">
                              <span className="text-[10px] font-mono font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200/70">
                                {formatarCodigoRef(p.id)}
                              </span>
                              <span className="truncate">{p.nome}</span>
                            </span>
                            <span className="text-xs font-semibold text-stone-600 tabular-nums shrink-0">
                              {formatarMoeda(p.preco_varejo)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {produtoSelecionado && (
                  <div className="bg-[#FAF7F5] p-4 md:p-5 rounded-2xl border border-stone-200/75 space-y-4 animate-fade-in">
                    {/* Cabeçalho da Peça + Tabela Varejo/Atacado */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-stone-200/70 pb-3.5 gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] bg-white px-2 py-0.5 rounded-md font-mono text-stone-500 border border-stone-200 shrink-0">
                          {formatarCodigoRef(produtoSelecionado.id)}
                        </span>
                        <span className="text-sm font-serif font-semibold text-stone-900 truncate">
                          {produtoSelecionado.nome}
                        </span>
                      </div>

                      <div className="flex bg-white rounded-xl border border-stone-200/80 p-1 w-full md:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setTipoPreco('varejo')}
                          className={`flex-1 md:flex-none px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                            tipoPreco === 'varejo'
                              ? 'bg-lua-rose-dark text-white shadow-2xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                        >
                          Varejo • {formatarMoeda(produtoSelecionado.preco_varejo)}
                        </button>
                        {Number(produtoSelecionado.preco_atacado) > 0 && (
                          <button
                            type="button"
                            onClick={() => setTipoPreco('atacado')}
                            className={`flex-1 md:flex-none px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                              tipoPreco === 'atacado'
                                ? 'bg-stone-900 text-white shadow-2xs'
                                : 'text-stone-500 hover:text-stone-800'
                            }`}
                          >
                            Atacado • {formatarMoeda(produtoSelecionado.preco_atacado)}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Seletores de Cor, Tamanho e Qtd */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-5">
                        <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5">
                          2. Cor
                        </label>
                        <select
                          value={corSelecionada}
                          onChange={(e) => {
                            setCorSelecionada(e.target.value);
                            setTamanhoSelecionado('');
                          }}
                          className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark"
                          required
                        >
                          <option value="" disabled>
                            Selecione a cor...
                          </option>
                          {coresDisponiveis.map((cor) => (
                            <option key={cor} value={cor}>
                              {cor}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-5">
                        <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5">
                          3. Tamanho
                        </label>
                        <select
                          value={tamanhoSelecionado}
                          onChange={(e) => setTamanhoSelecionado(e.target.value)}
                          disabled={!corSelecionada}
                          className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark disabled:bg-stone-100 disabled:text-stone-400"
                          required
                        >
                          <option value="" disabled>
                            Tamanho...
                          </option>
                          {tamanhosDaCor.map((v, idx) => (
                            <option key={`${v.tamanho}-${idx}`} value={v.tamanho} disabled={Number(v.quantidade) <= 0}>
                              {v.tamanho}{' '}
                              {Number(v.quantidade) <= 0 ? '(Esgotado)' : `(${v.quantidade} un)`}
                              {Number(v.preco_adicional) > 0 ? ` [+${formatarMoeda(v.preco_adicional)}]` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5">
                          4. Qtd.
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={variacaoAtual?.quantidade || undefined}
                          value={quantidade}
                          onChange={(e) => setQuantidade(e.target.value)}
                          className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2.5 text-sm text-stone-800 text-center font-semibold tabular-nums focus:outline-none focus:border-lua-rose-dark"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-stone-500">
                        Valor unitário:{' '}
                        <strong className="text-stone-900 font-semibold tabular-nums">
                          {formatarMoeda(precoUnitarioPreview)}
                        </strong>
                      </span>

                      <Button
                        variant="primary"
                        type="submit"
                        className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.16em]"
                      >
                        Adicionar à Sacola
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </section>

            {/* 3. SACOLA OPERACIONAL */}
            <section className="bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg text-stone-900">Sacola Operacional</h2>
                {carrinho.length > 0 && (
                  <span className="text-xs text-stone-400 font-medium">
                    {carrinho.reduce((acc, i) => acc + i.quantidade, 0)} peças
                  </span>
                )}
              </div>

              {carrinho.length === 0 ? (
                <div className="text-xs text-stone-400 text-center py-10 border border-dashed border-stone-200 rounded-2xl">
                  Aguardando lançamento de peças...
                </div>
              ) : (
                <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
                  <table className="w-full text-left text-sm text-stone-700 min-w-[500px]">
                    <thead>
                      <tr className="bg-[#FAF7F5] border-y border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                        <th className="py-3 px-3">Peça e Variação</th>
                        <th className="py-3 px-3 text-center">Qtd</th>
                        <th className="py-3 px-3 text-right">Unitário</th>
                        <th className="py-3 px-3 text-right">Total</th>
                        <th className="py-3 px-3 text-right">Remover</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {carrinho.map((item) => (
                        <tr key={item.idTemp}>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-stone-400 font-mono">
                                {item.codigoRef}
                              </span>
                              <span className="font-medium text-stone-900 text-xs md:text-sm">
                                {item.nome}
                              </span>
                              {item.tabela === 'atacado' && (
                                <span className="text-[9px] bg-stone-900 text-white px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">
                                  Atacado
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <div className="inline-flex items-center border border-stone-200 rounded-lg bg-[#FAF7F5]">
                              <button
                                type="button"
                                aria-label="Diminuir quantidade"
                                onClick={() => alterarQuantidadeItem(item, -1)}
                                className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-stone-900"
                              >
                                −
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                {item.quantidade}
                              </span>
                              <button
                                type="button"
                                aria-label="Aumentar quantidade"
                                onClick={() => alterarQuantidadeItem(item, 1)}
                                className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-stone-900"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-xs text-stone-500 text-right tabular-nums">
                            {formatarMoeda(item.precoUnitario)}
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-stone-900 text-xs md:text-sm text-right tabular-nums">
                            {formatarMoeda(item.totalItem)}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              type="button"
                              aria-label={`Remover ${item.nome}`}
                              onClick={() => handleRemoverItem(item.idTemp)}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <IconeLixeira />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* COLUNA DIREITA: CONDIÇÕES COMERCIAIS (4 cols, sticky) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-6 bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs space-y-5">
            <h2 className="font-serif text-lg text-stone-900 border-b border-stone-100 pb-3.5">
              Condições Comerciais
            </h2>

            {/* Forma de Pagamento */}
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-2.5">
                Forma de Pagamento
              </span>
              <div className="grid grid-cols-2 gap-2">
                {FORMAS_PAGAMENTO.map((pago) => {
                  const Icone = pago.icone;
                  const ativo = formaPagamento === pago.id;
                  return (
                    <button
                      key={pago.id}
                      type="button"
                      onClick={() => {
                        setFormaPagamento(pago.id);
                        if (pago.id !== 'credito') setParcelas(1);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 px-3 rounded-xl border transition-all cursor-pointer ${
                        ativo
                          ? 'border-stone-900 bg-stone-900 text-white shadow-2xs'
                          : 'border-stone-200/80 bg-[#FAF7F5] text-stone-600 hover:border-stone-400'
                      }`}
                    >
                      <Icone className="w-3.5 h-3.5" />
                      <span>{pago.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parcelas no Crédito */}
            {formaPagamento === 'credito' && (
              <div className="animate-fade-in">
                <label
                  htmlFor="pdv-parcelas"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Parcelamento
                </label>
                <select
                  id="pdv-parcelas"
                  value={parcelas}
                  onChange={(e) => setParcelas(parseInt(e.target.value, 10))}
                  className={inputClass}
                >
                  {[...Array(12)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}x de {formatarMoeda(totalACobrar / (i + 1))}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Desconto Fixo */}
            <div>
              <label
                htmlFor="pdv-desconto"
                className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
              >
                Desconto Fixo (R$)
              </label>
              <input
                id="pdv-desconto"
                type="number"
                min="0"
                max={subtotalVenda || undefined}
                step="0.50"
                placeholder="0,00"
                value={desconto || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setDesconto(Number.isNaN(val) ? 0 : Math.max(0, val));
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            {/* Resumo Financeiro */}
            <div className="bg-[#FAF7F5] p-4 rounded-2xl border border-stone-200/70 space-y-2">
              <div className="flex justify-between text-xs text-stone-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatarMoeda(subtotalVenda)}</span>
              </div>
              <div className="flex justify-between text-xs text-rose-600">
                <span>Desconto</span>
                <span className="tabular-nums">- {formatarMoeda(descontoValido)}</span>
              </div>
              <div className="border-t border-stone-200/80 pt-3 mt-2 flex justify-between items-baseline">
                <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-stone-600">
                  Líquido a Cobrar
                </span>
                <span className="text-2xl font-semibold text-stone-900 tabular-nums">
                  {formatarMoeda(totalACobrar)}
                </span>
              </div>
            </div>

            <Button
              variant="gold"
              type="button"
              onClick={handleFinalizarVenda}
              disabled={carrinho.length === 0 || processandoVenda || !vendedorId}
              className="w-full py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <IconeCheck />
              <span>{processandoVenda ? 'Processando baixa...' : 'Finalizar Venda'}</span>
            </Button>
          </aside>
        </div>

        {/* HISTÓRICO DO CAIXA DE HOJE */}
        {!carregando && vendasRealizadas.length > 0 && (
          <section className="bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs">
            <h2 className="font-serif text-lg text-stone-900 mb-4">
              Últimas Vendas (Caixa de Hoje)
            </h2>
            <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
              <table className="w-full text-left text-sm text-stone-600 min-w-[600px]">
                <thead>
                  <tr className="bg-[#FAF7F5] border-y border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                    <th className="py-3 px-3">Pedido / Hora</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3">Pagamento</th>
                    <th className="py-3 px-3 text-center">Vendedor</th>
                    <th className="py-3 px-3 text-right">Valor Líquido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {vendasRealizadas.map((venda) => (
                    <tr key={venda.id} className="hover:bg-[#FAF7F5]/60 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="text-xs md:text-sm font-semibold text-stone-900 font-mono">
                          {formatarCodigoVenda(venda)}
                        </div>
                        {venda.criado_em && (
                          <div className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
                            {new Date(venda.criado_em).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-stone-800 text-xs md:text-sm truncate max-w-[180px]">
                          {venda.cliente_nome}
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono">
                          {venda.cliente_cpf || 'Sem CPF'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs uppercase font-semibold text-lua-rose-dark whitespace-nowrap">
                        {venda.forma_pagamento}
                        {venda.parcelas > 1 ? ` (${venda.parcelas}x)` : ''}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <span className="text-xs font-medium text-stone-700 bg-[#FAF7F5] px-2.5 py-1 rounded-full border border-stone-200/70">
                          {getNomeVendedor(venda.vendedor_id)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="font-semibold text-stone-900 text-xs md:text-sm tabular-nums">
                          {formatarMoeda(venda.total)}
                        </div>
                        {Number(venda.desconto) > 0 && (
                          <div className="text-[10px] text-rose-500 tabular-nums">
                            Desc. {formatarMoeda(venda.desconto)}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}