import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import { supabase } from '../services/supabase';

const UFS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

function apenasDigitos(valor = '') {
  return String(valor || '').replace(/\D/g, '');
}

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function aplicarMascaraWhatsapp(valor) {
  const digits = apenasDigitos(valor).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
}

function aplicarMascaraCpf(valor) {
  const digits = apenasDigitos(valor).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function escaparValorPostgrest(valor = '') {
  return String(valor).replace(/["\\]/g, '');
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeBusca = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const IconeMais = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const IconeFechar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconePin = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
  </svg>
);

const IconeEmail = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
  </svg>
);

const IconeWhats = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
  </svg>
);

const IconeHistorico = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

const IconeSacola = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [busca, setBusca] = useState('');
  const [filtroOrigem, setFiltroOrigem] = useState('todos'); // 'todos' | 'online' | 'manual'
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Controle de Gaveta (Cadastro / Edição)
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [clienteSendoEditadoId, setClienteSendoEditadoId] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erroFormulario, setErroFormulario] = useState('');

  // Controle do Modal de Ficha e Histórico
  const [clienteSelecionado, setClienteSelecionado] = useState(null);
  const [historicoVendas, setHistoricoVendas] = useState([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [confirmandoExclusaoCliente, setConfirmandoExclusaoCliente] = useState(false);
  const [excluindoCliente, setExcluindoCliente] = useState(false);
  const [confirmandoEstornoId, setConfirmandoEstornoId] = useState(null);
  const [estornandoId, setEstornandoId] = useState(null);

  // Estados do formulário
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [notas, setNotas] = useState('');

  // Localidade (IBGE)
  const [listaCidades, setListaCidades] = useState([]);
  const [uf, setUf] = useState('CE');
  const [cidade, setCidade] = useState('');
  const [carregandoCidades, setCarregandoCidades] = useState(false);
  const [erroIbge, setErroIbge] = useState(false);
  const cidadeDesejadaRef = useRef('');

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3000);
  }, []);

  // Carrega cidades do IBGE somente quando a gaveta estiver aberta e preserva a cidade ao editar
  useEffect(() => {
    if (!cadastroAberto || !uf) return;
    const controller = new AbortController();

    setCarregandoCidades(true);
    setErroIbge(false);

    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?ordenar=nome`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Falha IBGE');
        return res.json();
      })
      .then((data) => {
        const cidadesNomes = data.map((item) => item.nome);
        setListaCidades(cidadesNomes);

        const desejada = cidadeDesejadaRef.current;
        if (desejada && cidadesNomes.includes(desejada)) {
          setCidade(desejada);
          cidadeDesejadaRef.current = '';
        } else {
          setCidade(uf === 'CE' && cidadesNomes.includes('Fortaleza') ? 'Fortaleza' : (cidadesNomes[0] || ''));
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setErroIbge(true);
          setListaCidades([]);
        }
      })
      .finally(() => setCarregandoCidades(false));

    return () => controller.abort();
  }, [uf, cadastroAberto]);

  // Trava scroll e fecha modais com ESC
  useEffect(() => {
    if (!cadastroAberto && !clienteSelecionado) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCadastroAberto(false);
        setClienteSelecionado(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [cadastroAberto, clienteSelecionado]);

  // 1. Buscar carteira de clientes
  const buscarClientes = useCallback(async () => {
    try {
      setCarregando(true);
      setErroLista('');

      const { data, error } = await supabase
        .from('clientes')
        .select('id, auth_user_id, nome, whatsapp, cpf, email, cidade, uf, notas')
        .order('nome', { ascending: true });

      if (error) throw error;
      setClientes(data || []);
    } catch (error) {
      console.error('Erro ao buscar clientes:', error.message);
      setErroLista('Não foi possível carregar a carteira de clientes agora.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    buscarClientes();
  }, [buscarClientes]);

  // 2. Buscar histórico unificado (Loja Online + PDV)
  const buscarHistoricoVendas = useCallback(async (cliente) => {
    if (!cliente) return;
    try {
      setCarregandoHistorico(true);
      const filtrosOr = [];

      if (cliente.auth_user_id) {
        filtrosOr.push(`vendedor_id.eq.${cliente.auth_user_id}`);
      }
      if (cliente.cpf) {
        filtrosOr.push(`cliente_cpf.eq."${escaparValorPostgrest(cliente.cpf)}"`);
      }
      if (cliente.nome) {
        filtrosOr.push(`cliente_nome.ilike."${escaparValorPostgrest(cliente.nome)}"`);
      }

      if (filtrosOr.length === 0) {
        setHistoricoVendas([]);
        return;
      }

      const { data, error } = await supabase
        .from('vendas')
        .select('id, codigo_pedido, criado_em, itens, tipo_venda, status_pagamento, total, vendedor_id')
        .or(filtrosOr.join(','))
        .order('criado_em', { ascending: false });

      if (error) throw error;

      const vendasFormatadas = (data || []).map((venda) => {
        let resumoItens = 'Compra de Pijamas';
        if (Array.isArray(venda.itens) && venda.itens.length > 0) {
          resumoItens = venda.itens
            .map((item) => `${item.quantidade || 1}x ${item.nome || 'Produto'}`)
            .join(', ');
        }

        return {
          id: venda.id,
          codigo_pedido: venda.codigo_pedido || `#${venda.id}`,
          criado_em: venda.criado_em,
          itens_resumo: resumoItens,
          origem: venda.tipo_venda === 'pdv' ? 'Loja Física (PDV)' : 'Loja Online',
          isOnline: venda.tipo_venda !== 'pdv',
          status_pagamento: (venda.status_pagamento || 'pago').toLowerCase(),
          valor_total: Number(venda.total || 0),
        };
      });

      setHistoricoVendas(vendasFormatadas);
    } catch (error) {
      console.error('Erro ao buscar histórico do cliente:', error.message);
      setHistoricoVendas([]);
    } finally {
      setCarregandoHistorico(false);
    }
  }, []);

  useEffect(() => {
    if (clienteSelecionado) {
      setConfirmandoExclusaoCliente(false);
      setConfirmandoEstornoId(null);
      buscarHistoricoVendas(clienteSelecionado);
    }
  }, [clienteSelecionado, buscarHistoricoVendas]);

  // 3. Salvar ou atualizar cliente com prevenção de duplicidade
  const handleSalvarCliente = async (e) => {
    e.preventDefault();
    setErroFormulario('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();
    const digitsWhats = apenasDigitos(whatsapp);
    const digitsCpf = apenasDigitos(cpf);

    if (nomeLimpo.length < 3) {
      setErroFormulario('Informe o nome completo da cliente.');
      return;
    }
    if (digitsWhats.length < 10 || digitsWhats.length > 11) {
      setErroFormulario('Informe um número de WhatsApp válido com DDD (10 ou 11 dígitos).');
      return;
    }
    if (digitsCpf.length > 0 && digitsCpf.length !== 11) {
      setErroFormulario('O CPF informado está incompleto (deve ter 11 dígitos).');
      return;
    }

    // Verifica duplicidade antes de gravar
    const duplicada = clientes.find((c) => {
      if (modoEdicao && c.id === clienteSendoEditadoId) return false;
      const mesmoWhats = digitsWhats.length >= 10 && apenasDigitos(c.whatsapp) === digitsWhats;
      const mesmoCpf = digitsCpf.length === 11 && apenasDigitos(c.cpf) === digitsCpf;
      const mesmoEmail = emailLimpo && c.email && c.email.trim().toLowerCase() === emailLimpo;
      return mesmoWhats || mesmoCpf || mesmoEmail;
    });

    if (duplicada) {
      const campo =
        apenasDigitos(duplicada.whatsapp) === digitsWhats
          ? 'WhatsApp'
          : digitsCpf.length === 11 && apenasDigitos(duplicada.cpf) === digitsCpf
          ? 'CPF'
          : 'e-mail';
      setErroFormulario(
        `Já existe uma ficha cadastrada com este ${campo} (${duplicada.nome}). Edite o registro existente para evitar duplicidade.`
      );
      return;
    }

    const dadosCliente = {
      nome: nomeLimpo,
      whatsapp: aplicarMascaraWhatsapp(whatsapp),
      cpf: digitsCpf.length === 11 ? aplicarMascaraCpf(cpf) : null,
      email: emailLimpo || null,
      cidade: cidade.trim() || null,
      uf: uf.trim().toUpperCase(),
      notas: notas.trim() || null,
    };

    setSalvando(true);
    try {
      if (modoEdicao) {
        const { data, error } = await supabase
          .from('clientes')
          .update(dadosCliente)
          .eq('id', clienteSendoEditadoId)
          .select('id, auth_user_id, nome, whatsapp, cpf, email, cidade, uf, notas')
          .single();

        if (error) throw error;

        setClientes((prev) =>
          prev
            .map((c) => (c.id === clienteSendoEditadoId ? data : c))
            .sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'))
        );
        mostrarToast('Cadastro atualizado com sucesso.');
      } else {
        const { data, error } = await supabase
          .from('clientes')
          .insert([dadosCliente])
          .select('id, auth_user_id, nome, whatsapp, cpf, email, cidade, uf, notas')
          .single();

        if (error) throw error;

        setClientes((prev) =>
          [data, ...prev].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'))
        );
        mostrarToast('Cliente cadastrada com sucesso.');
      }

      fecharGaveta();
    } catch (error) {
      console.error('Erro ao salvar cliente:', error.message);
      setErroFormulario('Não foi possível salvar os dados. Verifique sua conexão ou permissões.');
    } finally {
      setSalvando(false);
    }
  };

  // 4. Excluir cliente (com confirmação inline)
  const handleExcluirCliente = async (id) => {
    setExcluindoCliente(true);
    try {
      const { error } = await supabase.from('clientes').delete().eq('id', id);
      if (error) throw error;

      setClientes((prev) => prev.filter((c) => c.id !== id));
      setClienteSelecionado(null);
      mostrarToast('Ficha excluída da carteira.');
    } catch (error) {
      console.error('Erro ao excluir cliente:', error.message);
      mostrarToast('Não foi possível excluir esta ficha agora.', 'erro');
    } finally {
      setExcluindoCliente(false);
      setConfirmandoExclusaoCliente(false);
    }
  };

  // 5. Estornar venda via RPC atômica (devolve variações JSONB ao estoque)
  const handleEstornarVenda = async (vendaId) => {
    setEstornandoId(vendaId);
    try {
      const { error } = await supabase.rpc('estornar_venda_admin', {
        p_venda_id: vendaId,
      });

      if (error) throw error;

      setHistoricoVendas((prev) => prev.filter((v) => v.id !== vendaId));
      setConfirmandoEstornoId(null);
      mostrarToast('Venda estornada e estoque devolvido com sucesso.');
    } catch (error) {
      console.error('Erro ao estornar venda:', error.message);
      mostrarToast(
        error.message?.includes('permissão')
          ? error.message
          : 'Falha ao estornar venda. Verifique se a função estornar_venda_admin está ativa no Supabase.',
        'erro'
      );
    } finally {
      setEstornandoId(null);
    }
  };

  const abrirNovoCadastro = () => {
    setModoEdicao(false);
    setClienteSendoEditadoId(null);
    setNome('');
    setWhatsapp('');
    setCpf('');
    setEmail('');
    setUf('CE');
    cidadeDesejadaRef.current = 'Fortaleza';
    setCidade('Fortaleza');
    setNotas('');
    setErroFormulario('');
    setCadastroAberto(true);
  };

  const iniciarEdicaoCliente = (cliente) => {
    setModoEdicao(true);
    setClienteSendoEditadoId(cliente.id);
    setNome(cliente.nome || '');
    setWhatsapp(cliente.whatsapp ? aplicarMascaraWhatsapp(cliente.whatsapp) : '');
    setCpf(cliente.cpf ? aplicarMascaraCpf(cliente.cpf) : '');
    setEmail(cliente.email || '');
    cidadeDesejadaRef.current = cliente.cidade || '';
    setUf(cliente.uf || 'CE');
    setCidade(cliente.cidade || '');
    setNotas(cliente.notas || '');
    setErroFormulario('');
    setCadastroAberto(true);
  };

  const fecharGaveta = () => {
    setCadastroAberto(false);
    setModoEdicao(false);
    setClienteSendoEditadoId(null);
    setErroFormulario('');
  };

  // Indicadores e filtros
  const contadores = useMemo(() => {
    const online = clientes.filter((c) => Boolean(c.auth_user_id)).length;
    const comNotas = clientes.filter((c) => Boolean(c.notas && c.notas.trim())).length;
    return {
      todos: clientes.length,
      online,
      manual: clientes.length - online,
      comNotas,
    };
  }, [clientes]);

  const clientesFiltrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    const termoDigitos = apenasDigitos(termo);

    return clientes.filter((c) => {
      if (filtroOrigem === 'online' && !c.auth_user_id) return false;
      if (filtroOrigem === 'manual' && c.auth_user_id) return false;

      if (!termo) return true;

      const bateTexto =
        (c.nome || '').toLowerCase().includes(termo) ||
        (c.email || '').toLowerCase().includes(termo) ||
        (c.cidade || '').toLowerCase().includes(termo);

      const bateDigitos =
        termoDigitos.length > 0 &&
        (apenasDigitos(c.whatsapp).includes(termoDigitos) ||
          apenasDigitos(c.cpf).includes(termoDigitos));

      return bateTexto || bateDigitos;
    });
  }, [clientes, busca, filtroOrigem]);

  const inputClass =
    'w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all';

  return (
    <div className="bg-[#FAF7F5] min-h-screen py-6 md:py-8 px-3 sm:px-6 rounded-3xl text-left relative pb-16 animate-fade-in">
      {/* TOAST DE FEEDBACK */}
      {toast.texto && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[120] px-5 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2.5 max-w-[90vw] animate-fade-in ${
            toast.tipo === 'erro'
              ? 'bg-rose-900 text-rose-50'
              : 'bg-stone-900 text-stone-50'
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
        {/* Indicadores do Topo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          <StatCard
            label="Total de Clientes"
            value={carregando ? '...' : `${contadores.todos} contatos`}
            statusText="Base unificada"
            statusType="neutral"
          />
          <StatCard
            label="Contas na Loja Online"
            value={carregando ? '...' : `${contadores.online} vinculadas`}
            statusText="Acesso ativo"
            statusType="gold"
          />
          <StatCard
            label="Com Preferências"
            value={carregando ? '...' : `${contadores.comNotas} fichas`}
            statusText="Atendimento personalizado"
            statusType="alert"
          />
        </div>

        {/* SEÇÃO PRINCIPAL DA CARTEIRA */}
        <div className="bg-white border border-stone-200/75 p-4 sm:p-6 md:p-7 rounded-3xl shadow-2xs space-y-5">
          {/* Topo: Título + Busca + Novo Cadastro */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-stone-100">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block mb-1">
                Relacionamento • CRM
              </span>
              <h2 className="font-serif text-2xl md:text-3xl text-stone-900 font-normal tracking-tight">
                Carteira de Clientes
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Gerencie fichas, contas vinculadas à loja online e histórico de compras.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                  <IconeBusca />
                </span>
                <input
                  type="search"
                  aria-label="Buscar cliente"
                  placeholder="Nome, WhatsApp, CPF ou cidade..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF7F5] border border-stone-200/80 rounded-xl text-xs md:text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark transition-all"
                />
              </div>

              <Button
                variant="primary"
                onClick={abrirNovoCadastro}
                className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold py-2.5 px-4 rounded-xl cursor-pointer"
              >
                <IconeMais className="w-4 h-4" />
                <span>Nova Cliente</span>
              </Button>
            </div>
          </div>

          {/* Abas de Filtro por Vínculo */}
          <nav aria-label="Filtrar carteira" className="flex items-center gap-6 border-b border-stone-100 overflow-x-auto">
            {[
              { id: 'todos', label: 'Todas', qtd: contadores.todos },
              { id: 'online', label: 'Conta Online', qtd: contadores.online },
              { id: 'manual', label: 'Cadastro Manual', qtd: contadores.manual },
            ].map((aba) => {
              const ativa = filtroOrigem === aba.id;
              return (
                <button
                  type="button"
                  key={aba.id}
                  onClick={() => setFiltroOrigem(aba.id)}
                  className={`relative shrink-0 py-3 text-xs uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-1.5 ${
                    ativa
                      ? 'text-stone-900 font-semibold'
                      : 'text-stone-400 hover:text-stone-700 font-medium'
                  }`}
                >
                  <span>{aba.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      ativa ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500'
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

          {/* Diretório de Fichas */}
          {carregando ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="border border-stone-100 rounded-2xl p-5 animate-pulse space-y-3">
                  <div className="flex justify-between">
                    <div className="h-5 bg-stone-200/70 rounded w-1/2" />
                    <div className="h-5 bg-stone-100 rounded-full w-24" />
                  </div>
                  <div className="h-3 bg-stone-100 rounded w-2/3" />
                  <div className="h-9 bg-stone-100 rounded-xl w-full mt-4" />
                </div>
              ))}
            </div>
          ) : erroLista ? (
            <div className="text-center py-14 rounded-2xl border border-rose-100 bg-rose-50/40 px-4">
              <p className="text-sm text-rose-800 font-medium">{erroLista}</p>
              <button
                type="button"
                onClick={buscarClientes}
                className="mt-4 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Tentar novamente
              </button>
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="text-center py-14 rounded-2xl border border-dashed border-stone-200 px-4">
              <p className="text-sm text-stone-500">Nenhuma cliente encontrada com os filtros atuais.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[620px] overflow-y-auto pr-1">
              {clientesFiltrados.map((cliente) => {
                const temContaOnline = Boolean(cliente.auth_user_id);
                const digitsWhats = apenasDigitos(cliente.whatsapp);

                return (
                  <article
                    key={cliente.id}
                    className="border border-stone-200/70 bg-[#FAF7F5]/45 hover:bg-white hover:border-lua-rose-dark/30 rounded-2xl p-4 md:p-5 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-serif text-stone-900 text-base md:text-lg leading-snug">
                          {cliente.nome}
                        </h3>

                        {/* Indicador de Conta Online Vinculada */}
                        {temContaOnline ? (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Conta Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-full bg-stone-100 text-stone-500 border border-stone-200/70 shrink-0">
                            Manual
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 space-y-1 text-xs text-stone-500">
                        <p className="inline-flex items-center gap-1.5 w-full">
                          <IconePin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">
                            {cliente.cidade ? `${cliente.cidade} - ${cliente.uf}` : 'Localidade não informada'}
                          </span>
                          {cliente.cpf && (
                            <span className="ml-auto text-[10px] bg-white border border-stone-200/70 text-stone-500 font-mono px-2 py-0.5 rounded-md shrink-0">
                              {cliente.cpf}
                            </span>
                          )}
                        </p>
                        <p className="inline-flex items-center gap-1.5 w-full">
                          <IconeEmail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="truncate">{cliente.email || 'Sem e-mail cadastrado'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-stone-200/60">
                      <button
                        type="button"
                        onClick={() => setClienteSelecionado(cliente)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white hover:bg-stone-900 hover:text-white text-stone-800 text-xs font-semibold py-2 px-3 rounded-xl border border-stone-200/90 transition-colors cursor-pointer"
                      >
                        <IconeHistorico />
                        <span>Histórico</span>
                      </button>

                      {digitsWhats.length >= 10 && (
                        <a
                          href={`https://wa.me/55${digitsWhats}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold py-2 px-3 rounded-xl border border-emerald-200/80 transition-colors"
                        >
                          <IconeWhats />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => iniciarEdicaoCliente(cliente)}
                        aria-label={`Editar ficha de ${cliente.nome}`}
                        title="Editar ficha"
                        className="bg-white hover:bg-stone-100 text-stone-600 p-2 rounded-xl border border-stone-200/80 transition-colors cursor-pointer"
                      >
                        <IconeEditar className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================== GAVETA LATERAL: CADASTRO / EDIÇÃO ==================== */}
      {cadastroAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modoEdicao ? 'Editar ficha da cliente' : 'Nova ficha de cliente'}
          className="fixed inset-0 z-50 flex justify-end animate-fade-in"
        >
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
            onClick={fecharGaveta}
          />

          <div className="relative w-full sm:max-w-md bg-white h-full shadow-2xl flex flex-col z-10 border-l border-stone-200/80">
            <div className="flex justify-between items-start px-6 py-5 border-b border-stone-100">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-lua-rose-dark">
                  {modoEdicao ? 'Atualização de Ficha' : 'Novo Registro'}
                </span>
                <h3 className="font-serif text-xl text-stone-900 mt-1">
                  {modoEdicao ? 'Editar Cliente' : 'Cadastrar Cliente'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar gaveta"
                onClick={fecharGaveta}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <IconeFechar />
              </button>
            </div>

            <form onSubmit={handleSalvarCliente} className="flex-1 overflow-y-auto p-6 space-y-4">
              {erroFormulario && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50/90 border border-rose-200/80 text-rose-800 text-xs leading-relaxed flex items-start gap-2.5"
                >
                  <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{erroFormulario}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="cli-nome"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Nome Completo
                </label>
                <input
                  id="cli-nome"
                  type="text"
                  placeholder="Ex: Maria Clara Silva"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value);
                    setErroFormulario('');
                  }}
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="cli-whats"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    WhatsApp
                  </label>
                  <input
                    id="cli-whats"
                    type="tel"
                    inputMode="tel"
                    placeholder="(85) 99999-0000"
                    value={whatsapp}
                    onChange={(e) => {
                      setWhatsapp(aplicarMascaraWhatsapp(e.target.value));
                      setErroFormulario('');
                    }}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="cli-cpf"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    CPF (Opcional)
                  </label>
                  <input
                    id="cli-cpf"
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) => {
                      setCpf(aplicarMascaraCpf(e.target.value));
                      setErroFormulario('');
                    }}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="cli-uf"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    UF
                  </label>
                  <select
                    id="cli-uf"
                    value={uf}
                    onChange={(e) => {
                      cidadeDesejadaRef.current = '';
                      setUf(e.target.value);
                    }}
                    className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-2.5 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                  >
                    {UFS_BRASIL.map((sigla) => (
                      <option key={sigla} value={sigla}>
                        {sigla}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label
                    htmlFor="cli-cidade"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    Cidade
                  </label>
                  {erroIbge ? (
                    <input
                      id="cli-cidade"
                      type="text"
                      placeholder="Digite a cidade"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      className={inputClass}
                    />
                  ) : (
                    <select
                      id="cli-cidade"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      disabled={carregandoCidades}
                      className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark disabled:opacity-50"
                    >
                      {carregandoCidades ? (
                        <option value="">Carregando...</option>
                      ) : (
                        listaCidades.map((nomeCidade) => (
                          <option key={nomeCidade} value={nomeCidade}>
                            {nomeCidade}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="cli-email"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  E-mail (Opcional)
                </label>
                <input
                  id="cli-email"
                  type="email"
                  placeholder="cliente@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErroFormulario('');
                  }}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="cli-notas"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Preferências & Observações
                </label>
                <textarea
                  id="cli-notas"
                  rows="3"
                  placeholder="Ex: Prefere pijamas de botões, tamanho M, cores claras..."
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <Button
                  variant="primary"
                  type="submit"
                  disabled={salvando}
                  className="w-full py-3 rounded-xl text-xs uppercase tracking-[0.16em] font-semibold"
                >
                  {salvando
                    ? 'Salvando...'
                    : modoEdicao
                    ? 'Salvar Alterações'
                    : 'Confirmar Cadastro'}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={fecharGaveta}
                  className="w-full py-2.5 rounded-xl text-xs"
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL DETALHADO: FICHA E HISTÓRICO ==================== */}
      {clienteSelecionado && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha de ${clienteSelecionado.nome}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4"
        >
          <div
            className="fixed inset-0 bg-stone-950/55 backdrop-blur-xs"
            onClick={() => setClienteSelecionado(null)}
          />

          <div className="relative z-10 bg-white border border-stone-200/80 rounded-3xl max-w-2xl w-full p-5 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 animate-fade-in">
            {/* Cabeçalho do Modal */}
            <div className="flex flex-col sm:flex-row justify-between items-start border-b border-stone-100 pb-4 gap-4">
              <div className="flex justify-between items-start w-full sm:w-auto gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-lua-rose-dark">
                      Ficha da Cliente
                    </span>
                    {clienteSelecionado.auth_user_id ? (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Conta Online Vinculada
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-500">
                        Cadastro Manual
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-xl md:text-2xl text-stone-900 mt-1.5">
                    {clienteSelecionado.nome}
                  </h3>
                </div>

                <button
                  type="button"
                  aria-label="Fechar ficha"
                  onClick={() => setClienteSelecionado(null)}
                  className="sm:hidden w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-100"
                >
                  <IconeFechar />
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    const cli = clienteSelecionado;
                    setClienteSelecionado(null);
                    iniciarEdicaoCliente(cli);
                  }}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-[#FAF7F5] hover:bg-stone-100 text-stone-700 text-xs font-semibold px-3.5 py-2 rounded-xl border border-stone-200/80 transition-colors cursor-pointer"
                >
                  <IconeEditar />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmandoExclusaoCliente((prev) => !prev)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold px-3.5 py-2 rounded-xl border border-rose-200/80 transition-colors cursor-pointer"
                >
                  <IconeLixeira />
                  <span>Excluir</span>
                </button>

                <button
                  type="button"
                  aria-label="Fechar ficha"
                  onClick={() => setClienteSelecionado(null)}
                  className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
                >
                  <IconeFechar />
                </button>
              </div>
            </div>

            {/* Confirmação Inline de Exclusão da Cliente */}
            {confirmandoExclusaoCliente && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-rose-900 leading-relaxed">
                  Deseja excluir permanentemente a ficha de <strong>{clienteSelecionado.nome}</strong>?
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmandoExclusaoCliente(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-stone-600 border border-stone-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={excluindoCliente}
                    onClick={() => handleExcluirCliente(clienteSelecionado.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                  >
                    {excluindoCliente ? 'Excluindo...' : 'Confirmar exclusão'}
                  </button>
                </div>
              </div>
            )}

            {/* Informações Gerais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs md:text-sm bg-[#FAF7F5] p-4 md:p-5 rounded-2xl border border-stone-200/60">
              <div>
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.14em] block mb-0.5">
                  WhatsApp
                </span>
                <span className="font-medium text-stone-800">
                  {clienteSelecionado.whatsapp || 'Não informado'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.14em] block mb-0.5">
                  CPF
                </span>
                <span className="font-mono text-stone-800">
                  {clienteSelecionado.cpf || 'Não cadastrado'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.14em] block mb-0.5">
                  Cidade / UF
                </span>
                <span className="font-medium text-stone-800">
                  {clienteSelecionado.cidade
                    ? `${clienteSelecionado.cidade} - ${clienteSelecionado.uf}`
                    : 'Não informado'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-[0.14em] block mb-0.5">
                  E-mail
                </span>
                <span className="font-medium text-stone-800 truncate block">
                  {clienteSelecionado.email || 'Não informado'}
                </span>
              </div>
            </div>

            {/* Observações */}
            <div>
              <h4 className="text-[11px] font-semibold text-stone-500 uppercase tracking-[0.14em] mb-2">
                Observações & Preferências
              </h4>
              <div className="bg-[#FAF7F5] border border-stone-200/60 p-4 rounded-2xl text-stone-600 text-xs md:text-sm leading-relaxed">
                {clienteSelecionado.notas || 'Nenhuma anotação registrada para esta cliente.'}
              </div>
            </div>

            {/* Histórico Unificado (PDV + Loja Online) */}
            <div>
              <h4 className="text-[11px] font-semibold text-stone-500 uppercase tracking-[0.14em] mb-3">
                Histórico de Compras (PDV & Loja Online)
              </h4>

              {carregandoHistorico ? (
                <div className="space-y-2.5">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-16 bg-stone-100 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : historicoVendas.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-stone-200 rounded-2xl">
                  <IconeSacola className="w-6 h-6 mx-auto mb-2 text-stone-300" />
                  <p className="text-xs text-stone-400">Esta cliente ainda não possui compras registradas.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historicoVendas.map((venda) => {
                    const confirmandoEste = confirmandoEstornoId === venda.id;
                    const estornandoEste = estornandoId === venda.id;

                    return (
                      <div
                        key={venda.id}
                        className="border border-stone-200/75 rounded-2xl p-4 bg-white space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-stone-400">
                              <span className="font-mono font-semibold text-stone-600">
                                {venda.codigo_pedido}
                              </span>
                              <span>•</span>
                              <span>
                                {venda.criado_em
                                  ? new Date(venda.criado_em).toLocaleDateString('pt-BR')
                                  : 'Data indisponível'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                  venda.isOnline
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-stone-100 text-stone-600'
                                }`}
                              >
                                {venda.origem}
                              </span>
                            </div>

                            <p className="text-xs md:text-sm font-medium text-stone-800 mt-1.5 line-clamp-2">
                              {venda.itens_resumo}
                            </p>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto border-t sm:border-0 border-stone-100 pt-2.5 sm:pt-0 gap-3 shrink-0">
                            <span className="font-semibold text-stone-900 text-sm tabular-nums">
                              {formatarMoeda(venda.valor_total)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmandoEstornoId(confirmandoEste ? null : venda.id)
                              }
                              aria-label={`Estornar pedido ${venda.codigo_pedido}`}
                              title="Estornar venda e devolver ao estoque"
                              className="bg-rose-50 hover:bg-rose-100 text-rose-600 p-2 rounded-xl border border-rose-200/70 transition-colors cursor-pointer"
                            >
                              <IconeLixeira />
                            </button>
                          </div>
                        </div>

                        {/* Confirmação Inline de Estorno */}
                        {confirmandoEste && (
                          <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-rose-50/60 -mx-4 -mb-4 px-4 py-3 rounded-b-2xl">
                            <p className="text-[11px] text-rose-900">
                              Estornar <strong>{venda.codigo_pedido}</strong> e devolver as peças ao estoque?
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setConfirmandoEstornoId(null)}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-medium bg-white text-stone-600 border border-stone-200"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={estornandoEste}
                                onClick={() => handleEstornarVenda(venda.id)}
                                className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                              >
                                {estornandoEste ? 'Estornando...' : 'Confirmar estorno'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}