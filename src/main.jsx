import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';

import MainLayout from './layouts/MainLayout';
import LojaOnline from './pages/LojaOnline';
import PainelSistema from './pages/PainelSistema';
import VendasFisicas from './pages/VendasFisicas';
import Estoque from './pages/Estoque';
import Clientes from './pages/Clientes';
import GestaoEquipe from './pages/GestaoEquipe';
import GestaoDespesas from './pages/GestaoDespesas';
import GestaoPagamentos from './pages/GestaoPagamentos';
import Login from './pages/Login';
import Sacola from './pages/Sacola';
import MeusPedidos from './pages/MeusPedidos';
import Button from './components/Button';
import { supabase } from './services/supabase';

const STORAGE_CARRINHO_KEY = 'lua_de_pijama_sacola_v1';

function carregarCarrinhoSalvo() {
  try {
    const salvo = localStorage.getItem(STORAGE_CARRINHO_KEY);
    if (!salvo) return [];
    const parsed = JSON.parse(salvo);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && item.id && Number(item.quantidade) > 0 && Number(item.preco_varejo) >= 0
    );
  } catch {
    return [];
  }
}

function RootRouter() {
  const [view, setView] = useState('loja');
  const [role, setRole] = useState('cliente');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [carrinho, setCarrinho] = useState(carregarCarrinhoSalvo);
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Modal de redefinição de senha (acionado pelo link de e-mail PASSWORD_RECOVERY)
  const [modalNovaSenha, setModalNovaSenha] = useState(false);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState('');

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3000);
  }, []);

  // Persiste a sacola no localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CARRINHO_KEY, JSON.stringify(carrinho));
    } catch {
      // Ignora erro de quota / modo privado restrito
    }
  }, [carrinho]);

  // Busca o papel do usuário na tabela perfis
  const sincronizarPerfil = useCallback(async (user) => {
    if (!user?.id) {
      setIsLoggedIn(false);
      setRole('cliente');
      return;
    }

    setIsLoggedIn(true);
    try {
      const { data: perfil } = await supabase
        .from('perfis')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      setRole(perfil?.role || 'cliente');
    } catch (error) {
      console.error('Erro ao verificar perfil:', error.message);
      setRole('cliente');
    }
  }, []);

  // Escuta ativa da sessão Supabase + tratamento de PASSWORD_RECOVERY
  useEffect(() => {
    let ativo = true;

    async function inicializarSessao() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!ativo) return;

        if (session?.user) {
          await sincronizarPerfil(session.user);
        } else {
          setIsLoggedIn(false);
          setRole('cliente');
        }
      } catch (error) {
        console.error('Erro ao inicializar sessão:', error.message);
      } finally {
        if (ativo) setVerificandoSessao(false);
      }
    }

    inicializarSessao();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!ativo) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsLoggedIn(Boolean(session?.user));
        setModalNovaSenha(true);
        return;
      }

      if (event === 'SIGNED_OUT' || !session?.user) {
        setIsLoggedIn(false);
        setRole('cliente');
        setView('loja');
        return;
      }

      // Evita chamadas assíncronas bloqueantes direto no listener
      setTimeout(() => {
        if (ativo) sincronizarPerfil(session.user);
      }, 0);
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, [sincronizarPerfil]);

  // Salvar nova senha vinda do fluxo de recuperação por e-mail
  const handleAtualizarSenha = async (e) => {
    e.preventDefault();
    setErroSenha('');

    if (novaSenha.length < 8) {
      setErroSenha('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (novaSenha !== confirmarNovaSenha) {
      setErroSenha('As senhas digitadas não conferem.');
      return;
    }

    setSalvandoSenha(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: novaSenha });
      if (error) throw error;

      setModalNovaSenha(false);
      setNovaSenha('');
      setConfirmarNovaSenha('');
      mostrarToast('Senha atualizada com sucesso.');
    } catch (error) {
      console.error('Erro ao redefinir senha:', error.message);
      setErroSenha('Não foi possível atualizar a senha. Solicite um novo link se expirou.');
    } finally {
      setSalvandoSenha(false);
    }
  };

  // Adicionar item à sacola preservando todos os metadados da variação
  const handleAdicionarAoCarrinho = useCallback(
    (produto) => {
      const estoqueMax = Number(produto?.quantidade_estoque || 0);
      const qtdAdicionar = Math.max(1, Number(produto?.quantidade || 1));

      if (estoqueMax <= 0) {
        mostrarToast(`"${produto?.nome || 'Peça'}" está esgotado no momento.`, 'erro');
        return;
      }

      const itemExistente = carrinho.find((item) => item.id === produto.id);
      const qtdAtual = itemExistente ? Number(itemExistente.quantidade || 0) : 0;

      if (qtdAtual + qtdAdicionar > estoqueMax) {
        mostrarToast(
          `Limite disponível em estoque atingido para "${(produto.nome || '').split(' | ')[0]}".`,
          'erro'
        );
        return;
      }

      setCarrinho((itensAnteriores) => {
        const jaNaLista = itensAnteriores.find((item) => item.id === produto.id);

        if (jaNaLista) {
          return itensAnteriores.map((item) =>
            item.id === produto.id
              ? {
                  ...item,
                  quantidade: Number(item.quantidade || 0) + qtdAdicionar,
                  quantidade_estoque: estoqueMax,
                }
              : item
          );
        }

        return [
          ...itensAnteriores,
          {
            id: produto.id,
            id_base: produto.id_base || produto.id,
            nome: produto.nome,
            cor_selecionada: produto.cor_selecionada || '',
            tamanho_selecionado: produto.tamanho_selecionado || '',
            modo_preco: produto.modo_preco === 'atacado' ? 'atacado' : 'varejo',
            preco_varejo: Number(produto.preco_varejo || 0),
            foto_url: produto.foto_url || null,
            quantidade_estoque: estoqueMax,
            quantidade: qtdAdicionar,
          },
        ];
      });

      const nomeCurto = (produto.nome || 'Peça').split(' | ')[0];
      mostrarToast(`"${nomeCurto}" adicionado à sacola.`);
    },
    [carrinho, mostrarToast]
  );

  // Remover item da sacola
  const handleRemoverDaSacola = useCallback((produtoId) => {
    setCarrinho((itensAnteriores) => itensAnteriores.filter((item) => item.id !== produtoId));
  }, []);

  const totalItensSacola = useMemo(
    () => carrinho.reduce((acc, item) => acc + Number(item.quantidade || 1), 0),
    [carrinho]
  );

  const valorTotalSacola = useMemo(
    () =>
      carrinho.reduce(
        (acc, item) => acc + Number(item.preco_varejo || 0) * Number(item.quantidade || 1),
        0
      ),
    [carrinho]
  );

  const isAdmin = role === 'admin';
  const isInternal = isAdmin || role === 'vendedor';

  // Tela de transição rápida enquanto verifica a sessão (evita flash de layout)
  if (verificandoSessao) {
    return (
      <div className="min-h-screen bg-[#FAF7F5] flex items-center justify-center p-6">
        <div className="text-center space-y-3 animate-pulse">
          <div className="w-11 h-11 mx-auto rounded-2xl bg-white border border-lua-gold/30 flex items-center justify-center text-lua-gold shadow-2xs">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
              />
            </svg>
          </div>
          <p className="font-serif text-lg text-stone-700">
            Lua <span className="italic font-light text-lua-rose-dark">de Pijama</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* TOAST GLOBAL */}
      {toast.texto && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[130] px-5 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2.5 max-w-[90vw] animate-fade-in ${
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

      {/* MODAL DE REDEFINIÇÃO DE SENHA (PASSWORD_RECOVERY) */}
      {modalNovaSenha && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Definir nova senha"
          className="fixed inset-0 z-[140] flex items-center justify-center p-4"
        >
          <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-md bg-white border border-stone-200/80 rounded-3xl p-6 md:p-8 shadow-2xl text-left animate-fade-in">
            <span className="text-[10px] uppercase tracking-[0.2em] text-lua-rose-dark font-semibold block mb-1">
              Recuperação de Acesso
            </span>
            <h2 className="font-serif text-2xl text-stone-900">Definir Nova Senha</h2>
            <p className="text-xs text-stone-500 mt-1 mb-5">
              Crie uma nova senha com no mínimo 8 caracteres para acessar sua conta.
            </p>

            {erroSenha && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs"
              >
                {erroSenha}
              </div>
            )}

            <form onSubmit={handleAtualizarSenha} className="space-y-4">
              <div>
                <label
                  htmlFor="rec-nova-senha"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Nova Senha
                </label>
                <input
                  id="rec-nova-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Mínimo de 8 caracteres"
                  value={novaSenha}
                  onChange={(e) => {
                    setNovaSenha(e.target.value);
                    setErroSenha('');
                  }}
                  className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="rec-conf-senha"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Confirmar Nova Senha
                </label>
                <input
                  id="rec-conf-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repita a nova senha"
                  value={confirmarNovaSenha}
                  onChange={(e) => {
                    setConfirmarNovaSenha(e.target.value);
                    setErroSenha('');
                  }}
                  className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                  required
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setModalNovaSenha(false)}
                  className="w-1/3 py-3"
                >
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={salvandoSenha}
                  className="w-2/3 py-3"
                >
                  {salvandoSenha ? 'Salvando...' : 'Atualizar Senha'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MainLayout
        currentView={view}
        setView={setView}
        userRole={role}
        setUserRole={setRole}
        carrinhoContagem={totalItensSacola}
        isLoggedIn={isLoggedIn}
      >
        {view === 'login' && (
          <Login
            onLogin={(proximaVisao) => setView(proximaVisao)}
            setView={setView}
            setUserRole={setRole}
          />
        )}

        {view === 'loja' && (
          <LojaOnline userRole={role} onAdicionarProduto={handleAdicionarAoCarrinho} />
        )}

        {view === 'sacola' && (
          <Sacola
            carrinho={carrinho}
            setCarrinho={setCarrinho}
            handleRemoverDaSacola={handleRemoverDaSacola}
            valorTotalSacola={valorTotalSacola}
            setView={setView}
          />
        )}

        {view === 'pedidos' && isLoggedIn && <MeusPedidos setView={setView} />}

        {/* Rotas operacionais (Admin e Vendedor) */}
        {view === 'vendas' && isInternal && <VendasFisicas userRole={role} />}
        {view === 'clientes' && isInternal && <Clientes />}

        {/* Rotas administrativas (Somente Admin) */}
        {view === 'sistema' && isAdmin && <PainelSistema userRole={role} />}
        {view === 'estoque' && isAdmin && <Estoque />}
        {view === 'equipe' && isAdmin && <GestaoEquipe />}
        {view === 'despesas' && isAdmin && <GestaoDespesas />}
        {view === 'pagamentos' && isAdmin && <GestaoPagamentos />}
      </MainLayout>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>
);