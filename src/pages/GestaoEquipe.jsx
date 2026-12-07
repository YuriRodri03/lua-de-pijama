import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import { supabase } from '../services/supabase';

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeUsuario = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);

const IconeEscudo = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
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

const IconeOlho = ({ visivel, className = 'w-4 h-4' }) =>
  visivel ? (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  ) : (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

export default function GestaoEquipe() {
  const [vendedores, setVendedores] = useState([]);
  const [usuarioAtualId, setUsuarioAtualId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Estados do Formulário
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [role, setRole] = useState('vendedor');
  const [editandoId, setEditandoId] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState('');

  // Confirmação inline de exclusão
  const [confirmandoDeleteId, setConfirmandoDeleteId] = useState(null);
  const [deletandoId, setDeletandoId] = useState(null);

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3200);
  }, []);

  // 1. Buscar membros da equipe (sem expor colunas desnecessárias)
  const buscarEquipe = useCallback(async () => {
    try {
      setCarregando(true);
      setErroLista('');

      const [{ data: { user } }, { data, error }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('perfis')
          .select('id, nome, email, role')
          .in('role', ['vendedor', 'admin'])
          .order('nome', { ascending: true }),
      ]);

      if (error) throw error;
      setUsuarioAtualId(user?.id || null);
      setVendedores(data || []);
    } catch (error) {
      console.error('Erro ao buscar membros da equipe:', error.message);
      setErroLista('Não foi possível carregar a equipe agora. Verifique suas permissões.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    buscarEquipe();
  }, [buscarEquipe]);

  const contadores = useMemo(() => {
    const admins = vendedores.filter((v) => v.role === 'admin').length;
    return {
      total: vendedores.length,
      admins,
      vendedores: vendedores.length - admins,
    };
  }, [vendedores]);

  // 2. Cadastrar ou atualizar colaborador via Edge Function segura
  const handleSalvarColaborador = async (e) => {
    e.preventDefault();
    setErroForm('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (nomeLimpo.length < 3) {
      setErroForm('Informe o nome completo do colaborador.');
      return;
    }

    if (!editandoId && !emailLimpo) {
      setErroForm('Informe um e-mail válido para acesso.');
      return;
    }

    if (!editandoId && senha.length < 8) {
      setErroForm('A senha inicial deve ter no mínimo 8 caracteres.');
      return;
    }

    if (editandoId && senha && senha.length < 8) {
      setErroForm('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }

    // Impede que o último administrador rebaixe o próprio cargo
    if (
      editandoId &&
      editandoId === usuarioAtualId &&
      role !== 'admin' &&
      contadores.admins <= 1
    ) {
      setErroForm('Você é o único gestor ativo. Promova outro membro antes de alterar seu nível.');
      return;
    }

    setSalvando(true);
    try {
      const { data: resFn, error: fnError } = await supabase.functions.invoke('gerenciar-equipe', {
        body: {
          acao: editandoId ? 'atualizar' : 'criar',
          colaboradorId: editandoId || undefined,
          nome: nomeLimpo,
          email: emailLimpo,
          senha: senha || undefined,
          role: role === 'admin' ? 'admin' : 'vendedor',
        },
      });

      if (fnError) throw fnError;
      if (resFn?.error) throw new Error(resFn.error);

      mostrarToast(
        editandoId
          ? 'Dados do colaborador atualizados com sucesso.'
          : `Acesso de ${role === 'admin' ? 'Gestor' : 'Vendedor'} criado para ${nomeLimpo}.`
      );

      limparFormulario();
      await buscarEquipe();
    } catch (error) {
      console.error('Erro ao salvar colaborador:', error.message);
      const msg = (error?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('registrado') || msg.includes('em uso')) {
        setErroForm('Este e-mail já está cadastrado no sistema de autenticação.');
      } else if (msg.includes('failed to send') || msg.includes('not found')) {
        setErroForm('A função gerenciar-equipe ainda não foi publicada no Supabase Edge Functions.');
      } else {
        setErroForm(error.message || 'Não foi possível salvar o colaborador agora.');
      }
    } finally {
      setSalvando(false);
    }
  };

  // 3. Iniciar modo edição
  const iniciarEdicao = (membro) => {
    setErroForm('');
    setEditandoId(membro.id);
    setNome(membro.nome || '');
    setEmail(membro.email || '');
    setSenha('');
    setMostrarSenha(false);
    setRole(membro.role === 'admin' ? 'admin' : 'vendedor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 4. Limpar formulário
  const limparFormulario = () => {
    setEditandoId(null);
    setNome('');
    setEmail('');
    setSenha('');
    setMostrarSenha(false);
    setRole('vendedor');
    setErroForm('');
  };

  // 5. Excluir colaborador (remove de perfis e de auth.users via Edge Function)
  const handleExcluirColaborador = async (id) => {
    if (id === usuarioAtualId) {
      mostrarToast('Você não pode excluir sua própria conta de acesso.', 'erro');
      setConfirmandoDeleteId(null);
      return;
    }

    setDeletandoId(id);
    try {
      const { data: resFn, error: fnError } = await supabase.functions.invoke('gerenciar-equipe', {
        body: {
          acao: 'excluir',
          colaboradorId: id,
        },
      });

      if (fnError) throw fnError;
      if (resFn?.error) throw new Error(resFn.error);

      setVendedores((prev) => prev.filter((v) => v.id !== id));
      setConfirmandoDeleteId(null);
      if (editandoId === id) limparFormulario();
      mostrarToast('Colaborador removido da equipe e do acesso.');
    } catch (error) {
      console.error('Erro ao excluir membro:', error.message);
      mostrarToast(
        error.message || 'Não foi possível remover o colaborador agora.',
        'erro'
      );
    } finally {
      setDeletandoId(null);
    }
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
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.tipo === 'erro' ? 'bg-rose-400' : 'bg-lua-gold'
            }`}
          />
          <span>{toast.texto}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
        {/* INDICADORES DA EQUIPE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-5">
          <StatCard
            label="Total da Equipe"
            value={carregando ? '...' : `${contadores.total} membros`}
            statusText="Acessos operacionais ativos"
            statusType="neutral"
          />
          <StatCard
            label="Gestores (Admin)"
            value={carregando ? '...' : `${contadores.admins} ${contadores.admins === 1 ? 'gestor' : 'gestores'}`}
            statusText="Acesso total ao sistema"
            statusType="gold"
          />
          <StatCard
            label="Vendedores"
            value={carregando ? '...' : `${contadores.vendedores} ${contadores.vendedores === 1 ? 'vendedor' : 'vendedores'}`}
            statusText="Operação de caixa (PDV)"
            statusType="alert"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* FORMULÁRIO DE CADASTRO / EDIÇÃO (4 cols) */}
          <section className="lg:col-span-4 bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs lg:sticky lg:top-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 mb-4">
              <h2 className="font-serif text-lg text-stone-900 flex items-center gap-2">
                {editandoId ? (
                  <>
                    <IconeEditar className="w-4 h-4 text-lua-rose-dark" />
                    Editar Membro
                  </>
                ) : (
                  <>
                    <IconeUsuario className="w-4 h-4 text-lua-rose-dark" />
                    Adicionar à Equipe
                  </>
                )}
              </h2>
              {editandoId && (
                <button
                  type="button"
                  onClick={limparFormulario}
                  className="text-[11px] font-semibold text-stone-400 hover:text-rose-600 transition-colors"
                >
                  Cancelar
                </button>
              )}
            </div>

            {erroForm && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs leading-relaxed flex items-start gap-2"
              >
                <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erroForm}</span>
              </div>
            )}

            <form onSubmit={handleSalvarColaborador} className="space-y-4">
              <div>
                <label
                  htmlFor="eq-nome"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Nome do Colaborador
                </label>
                <input
                  id="eq-nome"
                  type="text"
                  placeholder="Ex: Ana Beatriz Souza"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value);
                    setErroForm('');
                  }}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="eq-email"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  E-mail de Login
                </label>
                <input
                  id="eq-email"
                  type="email"
                  autoComplete="off"
                  placeholder="vendedor@luadepijama.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErroForm('');
                  }}
                  disabled={Boolean(editandoId)}
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none transition-all ${
                    editandoId
                      ? 'bg-stone-100 text-stone-400 border-stone-200/80 cursor-not-allowed'
                      : 'bg-[#FAF7F5] text-stone-800 border-stone-200/80 focus:bg-white focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15'
                  }`}
                  required
                />
                {editandoId && (
                  <span className="text-[10px] text-stone-400 mt-1 block">
                    O e-mail de acesso é fixo após o cadastro.
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="eq-senha"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  {editandoId ? 'Nova Senha (Opcional)' : 'Senha de Acesso'}
                </label>
                <div className="relative">
                  <input
                    id="eq-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={
                      editandoId ? 'Deixe vazio para manter a atual' : 'Mínimo de 8 caracteres'
                    }
                    value={senha}
                    onChange={(e) => {
                      setSenha(e.target.value);
                      setErroForm('');
                    }}
                    className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                    required={!editandoId}
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((prev) => !prev)}
                    aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  >
                    <IconeOlho visivel={mostrarSenha} />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="eq-role"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Nível de Acesso
                </label>
                <select
                  id="eq-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="vendedor">Vendedor (Acesso ao PDV e Estoque)</option>
                  <option value="admin">Gestor / Admin (Acesso Total)</option>
                </select>
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  variant="primary"
                  type="submit"
                  disabled={salvando}
                  className="w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-[0.16em]"
                >
                  {salvando
                    ? 'Salvando...'
                    : editandoId
                    ? 'Salvar Alterações'
                    : 'Cadastrar na Equipe'}
                </Button>
                {editandoId && (
                  <button
                    type="button"
                    onClick={limparFormulario}
                    className="w-full text-xs text-stone-400 hover:text-stone-700 transition-colors py-1.5 cursor-pointer"
                  >
                    Cancelar Edição
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* LISTAGEM DA EQUIPE (8 cols) */}
          <section className="lg:col-span-8 bg-white border border-stone-200/75 p-5 md:p-6 rounded-3xl shadow-2xs space-y-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block mb-1">
                Controle de Permissões
              </span>
              <h2 className="font-serif text-xl md:text-2xl text-stone-900 font-normal">
                Membros da Equipe
              </h2>
            </div>

            {carregando ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-stone-100 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : erroLista ? (
              <div className="text-center py-12 rounded-2xl border border-rose-100 bg-rose-50/40 px-4">
                <p className="text-sm text-rose-800 font-medium">{erroLista}</p>
                <button
                  type="button"
                  onClick={buscarEquipe}
                  className="mt-4 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  Tentar novamente
                </button>
              </div>
            ) : vendedores.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-stone-200 rounded-2xl">
                <p className="text-xs md:text-sm text-stone-400">
                  Nenhum colaborador registrado na equipe.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
                <table className="w-full text-left text-sm text-stone-600 min-w-[540px]">
                  <thead>
                    <tr className="bg-[#FAF7F5] border-y border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em]">
                      <th className="py-3 px-3">Colaborador</th>
                      <th className="py-3 px-3 text-center">Nível de Acesso</th>
                      <th className="py-3 px-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {vendedores.map((v) => {
                      const isProprioUsuario = v.id === usuarioAtualId;
                      const isAdmin = v.role === 'admin';
                      const confirmandoEste = confirmandoDeleteId === v.id;

                      return (
                        <React.Fragment key={v.id}>
                          <tr className="hover:bg-[#FAF7F5]/60 transition-colors">
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-stone-900 text-sm">
                                  {v.nome}
                                </span>
                                {isProprioUsuario && (
                                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                                    Você
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-stone-400 mt-0.5">{v.email}</div>
                            </td>

                            <td className="py-3.5 px-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full border ${
                                  isAdmin
                                    ? 'bg-lua-rose-dark/10 text-lua-rose-dark border-lua-rose-dark/25'
                                    : 'bg-stone-100 text-stone-700 border-stone-200/70'
                                }`}
                              >
                                {isAdmin ? (
                                  <>
                                    <IconeEscudo className="w-3.5 h-3.5" />
                                    Gestor
                                  </>
                                ) : (
                                  <>
                                    <IconeUsuario className="w-3.5 h-3.5" />
                                    Vendedor
                                  </>
                                )}
                              </span>
                            </td>

                            <td className="py-3.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicao(v)}
                                  className="inline-flex items-center gap-1 text-xs text-stone-700 hover:bg-stone-900 hover:text-white font-medium bg-[#FAF7F5] px-3 py-1.5 rounded-xl border border-stone-200/80 transition-colors cursor-pointer"
                                >
                                  <IconeEditar />
                                  <span>Editar</span>
                                </button>

                                {!isProprioUsuario && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmandoDeleteId(confirmandoEste ? null : v.id)
                                    }
                                    aria-label={`Excluir ${v.nome}`}
                                    title="Remover colaborador"
                                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 transition-colors cursor-pointer"
                                  >
                                    <IconeLixeira />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>

                          {confirmandoEste && (
                            <tr className="bg-rose-50/70">
                              <td colSpan="3" className="px-4 py-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  <p className="text-xs text-rose-900">
                                    Revogar o acesso e remover permanentemente <strong>{v.nome}</strong> da equipe?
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
                                      disabled={deletandoId === v.id}
                                      onClick={() => handleExcluirColaborador(v.id)}
                                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                                    >
                                      {deletandoId === v.id ? 'Removendo...' : 'Confirmar exclusão'}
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