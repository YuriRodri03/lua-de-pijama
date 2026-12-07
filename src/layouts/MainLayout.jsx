import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';

const TELAS_ADMIN = ['estoque', 'equipe', 'despesas', 'sistema', 'pagamentos'];
const TELAS_INTERNAS = ['vendas', 'clientes', ...TELAS_ADMIN];

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeLua = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const IconeMenu = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
  </svg>
);

const IconeFechar = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const IconeSacola = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
  </svg>
);

const IconeClientes = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
);

const IconeCaixa = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
  </svg>
);

const IconeEscudo = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const IconeDespesas = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const IconeGrafico = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
  </svg>
);

const IconeCartao = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
  </svg>
);

const IconeVitrine = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
  </svg>
);

const IconeSair = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
  </svg>
);

const IconeUsuario = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);

const ITENS_OPERACAO = [
  { id: 'vendas', label: 'Vendas Físicas (PDV)', icone: IconeSacola },
  { id: 'clientes', label: 'Clientes', icone: IconeClientes },
];

const ITENS_GESTAO = [
  { id: 'sistema', label: 'Painel Geral (ERP)', icone: IconeGrafico },
  { id: 'estoque', label: 'Gerenciar Estoque', icone: IconeCaixa },
  { id: 'despesas', label: 'Gestão de Despesas', icone: IconeDespesas },
  { id: 'equipe', label: 'Gestão de Equipe', icone: IconeEscudo },
  { id: 'pagamentos', label: 'InfinitePay', icone: IconeCartao },
];

export default function MainLayout({
  children,
  currentView,
  setView,
  userRole,
  setUserRole,
  carrinhoContagem = 0,
  isLoggedIn,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const isAdmin = userRole === 'admin';
  const isInternalUser = isAdmin || userRole === 'vendedor';
  const anoAtual = new Date().getFullYear();

  // Verifica se a tela atual é permitida para o perfil ativo
  const telaBloqueada = useMemo(() => {
    if (!isInternalUser && TELAS_INTERNAS.includes(currentView)) return true;
    if (userRole === 'vendedor' && TELAS_ADMIN.includes(currentView)) return true;
    return false;
  }, [isInternalUser, userRole, currentView]);

  // Redirecionamento seguro sem renderizar conteúdo protegido
  useEffect(() => {
    if (typeof setView !== 'function') return;

    if (!isInternalUser && TELAS_INTERNAS.includes(currentView)) {
      setView('loja');
    } else if (userRole === 'vendedor' && TELAS_ADMIN.includes(currentView)) {
      setView('vendas');
    }
  }, [isInternalUser, userRole, currentView, setView]);

  // Fecha menu mobile ao trocar de tela
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [currentView]);

  // Trava scroll e fecha gaveta mobile com ESC
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileSidebarOpen]);

  const irPara = (destino) => {
    if (typeof setView === 'function') setView(destino);
  };

  const handleLogout = async () => {
    if (saindo) return;
    setSaindo(true);
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Erro ao encerrar sessão:', error.message);
    } finally {
      sessionStorage.removeItem('lua_modo_atacado');
      if (typeof setUserRole === 'function') setUserRole('cliente');
      irPara('loja');
      setSaindo(false);
    }
  };

  const renderBotaoNav = (item) => {
    const Icone = item.icone;
    const ativo = currentView === item.id;
    return (
      <button
        key={item.id}
        type="button"
        title={!isSidebarOpen ? item.label : undefined}
        onClick={() => irPara(item.id)}
        className={`w-full flex items-center rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
          ativo
            ? 'bg-lua-rose-dark text-white font-semibold shadow-xs'
            : 'text-stone-300/90 hover:bg-white/5 hover:text-white'
        } ${isSidebarOpen ? 'px-3.5 py-2.5 gap-3' : 'md:p-3 md:justify-center px-3.5 py-2.5 gap-3'}`}
      >
        <Icone className={`w-4 h-4 shrink-0 ${ativo ? 'text-white' : 'text-stone-400'}`} />
        <span className={`truncate ${!isSidebarOpen ? 'md:hidden' : ''}`}>{item.label}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF7F5] flex flex-col font-sans antialiased selection:bg-lua-rose-light/60 text-stone-900">
      {/* ================================================================= */}
      {/* LAYOUT INTERNO: ADMIN E VENDEDOR (WORKSPACE EDITORIAL ESCURO) */}
      {/* ================================================================= */}
      {isInternalUser ? (
        <div className="flex flex-1 relative min-h-screen">
          {/* BARRA SUPERIOR MOBILE */}
          <header className="md:hidden fixed top-0 left-0 right-0 h-16 bg-[#1F1A19] border-b border-stone-800/80 z-40 flex items-center justify-between px-4">
            <button
              type="button"
              onClick={() => irPara(isAdmin ? 'sistema' : 'vendas')}
              className="flex items-center gap-2.5"
            >
              <IconeLua className="w-5 h-5 text-lua-gold" />
              <span className="font-serif text-lg tracking-wide text-white">
                Lua <span className="text-lua-rose-light italic font-light">de Pijama</span>
              </span>
            </button>

            <button
              type="button"
              aria-label="Abrir menu de navegação"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-2 text-stone-300 hover:text-white bg-white/5 rounded-xl border border-white/10"
            >
              <IconeMenu />
            </button>
          </header>

          {/* OVERLAY MOBILE */}
          {isMobileSidebarOpen && (
            <div
              className="md:hidden fixed inset-0 bg-stone-950/65 z-40 backdrop-blur-xs"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
          )}

          {/* SIDEBAR LATERAL */}
          <aside
            className={`bg-[#1F1A19] text-stone-300 flex flex-col justify-between fixed h-screen z-50 border-r border-stone-800/80 transition-all duration-300 ease-in-out ${
              isSidebarOpen ? 'md:w-64' : 'md:w-20'
            } w-64 md:translate-x-0 ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <div className="p-4 flex flex-col h-full overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {/* Topo da Sidebar */}
              <div
                className={`flex items-center pb-5 border-b border-stone-800/80 ${
                  isSidebarOpen ? 'justify-between' : 'md:justify-center justify-between'
                }`}
              >
                <button
                  type="button"
                  onClick={() => irPara(isAdmin ? 'sistema' : 'vendas')}
                  className={`flex items-center gap-3 text-left ${!isSidebarOpen ? 'md:hidden' : ''}`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white/5 border border-lua-gold/25 flex items-center justify-center text-lua-gold shrink-0">
                    <IconeLua className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-serif text-base font-medium tracking-wide text-white block leading-none">
                      Lua <span className="text-lua-rose-light font-light italic">de Pijama</span>
                    </span>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-stone-400 block mt-1">
                      Workspace
                    </span>
                  </div>
                </button>

                {/* Toggle Desktop */}
                <button
                  type="button"
                  aria-label={isSidebarOpen ? 'Recolher menu lateral' : 'Expandir menu lateral'}
                  onClick={() => setIsSidebarOpen((prev) => !prev)}
                  className="hidden md:flex p-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white transition-colors border border-white/5"
                >
                  <IconeMenu className="w-4 h-4" />
                </button>

                {/* Fechar Mobile */}
                <button
                  type="button"
                  aria-label="Fechar menu"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="md:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white transition-colors"
                >
                  <IconeFechar className="w-4 h-4" />
                </button>
              </div>

              {/* Selo de Perfil */}
              <div
                className={`mt-4 px-3 py-2 bg-white/[0.03] rounded-xl border border-stone-800 flex items-center justify-between ${
                  !isSidebarOpen ? 'md:hidden' : ''
                }`}
              >
                <span className="text-[10px] font-medium text-stone-400 uppercase tracking-[0.16em]">
                  Perfil
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider bg-lua-rose-dark/25 text-lua-rose-light border border-lua-rose-dark/40">
                  {isAdmin ? (
                    <>
                      <IconeEscudo className="w-3 h-3" />
                      Gestor
                    </>
                  ) : (
                    <>
                      <IconeUsuario className="w-3 h-3" />
                      Vendedor
                    </>
                  )}
                </span>
              </div>

              {/* Navegação Principal */}
              <nav aria-label="Menu principal" className="mt-7 space-y-1.5 flex-1">
                <p
                  className={`text-[10px] font-semibold tracking-[0.18em] uppercase text-stone-500 px-3 mb-2 ${
                    !isSidebarOpen ? 'md:hidden' : ''
                  }`}
                >
                  Operação
                </p>
                {ITENS_OPERACAO.map(renderBotaoNav)}

                {isAdmin && (
                  <>
                    <p
                      className={`text-[10px] font-semibold tracking-[0.18em] uppercase text-stone-500 px-3 pt-5 mb-2 ${
                        !isSidebarOpen ? 'md:hidden' : ''
                      }`}
                    >
                      Gerenciamento
                    </p>
                    {ITENS_GESTAO.map(renderBotaoNav)}
                  </>
                )}
              </nav>
            </div>

            {/* Rodapé da Sidebar */}
            <div
              className={`p-4 border-t border-stone-800/80 bg-black/20 flex ${
                isSidebarOpen
                  ? 'flex-row items-center justify-between gap-2'
                  : 'md:flex-col md:items-center md:gap-3 flex-row items-center justify-between'
              }`}
            >
              <button
                type="button"
                title="Ver Vitrine"
                onClick={() => irPara('loja')}
                className={`text-xs font-medium transition-colors inline-flex items-center gap-2 cursor-pointer ${
                  currentView === 'loja'
                    ? 'text-lua-gold'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                <IconeVitrine className="w-4 h-4 shrink-0" />
                <span className={!isSidebarOpen ? 'md:hidden' : ''}>Ver Vitrine</span>
              </button>

              <button
                type="button"
                title="Sair"
                disabled={saindo}
                onClick={handleLogout}
                className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900/70 rounded-xl border border-rose-900/50 transition-colors cursor-pointer disabled:opacity-50 ${
                  isSidebarOpen ? 'px-3 py-1.5' : 'md:p-2 px-3 py-1.5'
                }`}
              >
                <IconeSair className="w-4 h-4 shrink-0" />
                <span className={!isSidebarOpen ? 'md:hidden' : ''}>
                  {saindo ? '...' : 'Sair'}
                </span>
              </button>
            </div>
          </aside>

          {/* CONTEÚDO PRINCIPAL DO WORKSPACE */}
          <div
            className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out pt-16 md:pt-0 ${
              isSidebarOpen ? 'md:pl-64' : 'md:pl-20'
            }`}
          >
            <main className="flex-grow p-3 sm:p-5 md:p-8 max-w-[1600px] w-full mx-auto">
              {telaBloqueada ? null : children}
            </main>
            <footer className="py-4 px-5 md:px-8 border-t border-stone-200/70 text-left text-[11px] text-stone-400">
              © {anoAtual} Lua de Pijama • Painel de Gestão
            </footer>
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* LAYOUT PÚBLICO: CLIENTE / VISITANTE (BOUTIQUE EDITORIAL) */
        /* ================================================================= */
        <>
          <header className="bg-white/90 backdrop-blur-md border-b border-stone-200/70 sticky top-0 z-50 transition-all">
            <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
              {/* Marca */}
              <button
                type="button"
                onClick={() => irPara('loja')}
                className="flex items-center gap-2.5 group text-left"
              >
                <span className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-[#FAF7F5] border border-lua-gold/30 flex items-center justify-center text-lua-gold group-hover:scale-105 transition-transform">
                  <IconeLua className="w-4 h-4 md:w-5 md:h-5" />
                </span>
                <span className="font-serif text-xl md:text-2xl text-stone-900 font-normal tracking-tight">
                  Lua <span className="text-lua-rose-dark font-light italic">de Pijama</span>
                </span>
              </button>

              {/* Navegação Desktop */}
              <nav aria-label="Navegação da loja" className="hidden md:flex items-center gap-8 text-xs uppercase tracking-[0.16em]">
                <button
                  type="button"
                  onClick={() => irPara('loja')}
                  className={`relative py-2 transition-colors ${
                    currentView === 'loja'
                      ? 'text-stone-900 font-semibold'
                      : 'text-stone-500 hover:text-stone-900 font-medium'
                  }`}
                >
                  Coleção
                  {currentView === 'loja' && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
                  )}
                </button>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => irPara('pedidos')}
                    className={`relative py-2 transition-colors ${
                      currentView === 'pedidos'
                        ? 'text-stone-900 font-semibold'
                        : 'text-stone-500 hover:text-stone-900 font-medium'
                    }`}
                  >
                    Meus Pedidos
                    {currentView === 'pedidos' && (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
                    )}
                  </button>
                )}
              </nav>

              {/* Ações à Direita */}
              <div className="flex items-center gap-2.5 md:gap-4">
                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => irPara('pedidos')}
                    className={`md:hidden text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                      currentView === 'pedidos' ? 'text-lua-rose-dark' : 'text-stone-500'
                    }`}
                  >
                    Pedidos
                  </button>
                )}

                <button
                  type="button"
                  disabled={saindo}
                  onClick={() => (isLoggedIn ? handleLogout() : irPara('login'))}
                  className={`inline-flex items-center gap-1.5 text-[11px] md:text-xs font-semibold uppercase tracking-[0.14em] transition-colors px-2 py-1.5 rounded-lg ${
                    isLoggedIn
                      ? 'text-stone-500 hover:text-rose-600'
                      : currentView === 'login'
                      ? 'text-lua-rose-dark'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {isLoggedIn ? (
                    <>
                      <IconeSair className="w-4 h-4 hidden sm:block" />
                      <span>{saindo ? '...' : 'Sair'}</span>
                    </>
                  ) : (
                    <>
                      <IconeUsuario className="w-4 h-4 hidden sm:block" />
                      <span>
                        <span className="hidden md:inline">Minha </span>Conta
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  aria-label={`Abrir sacola com ${carrinhoContagem} itens`}
                  onClick={() => irPara('sacola')}
                  className="bg-stone-900 hover:bg-lua-rose-dark text-white transition-colors px-3.5 md:px-5 py-2 md:py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-xs"
                >
                  <IconeSacola className="w-4 h-4" />
                  <span className="hidden md:inline">Sacola</span>
                  {carrinhoContagem > 0 && (
                    <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums">
                      {carrinhoContagem}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </header>

          <main className="flex-grow w-full max-w-7xl mx-auto px-3 sm:px-6 py-5 md:py-8">
            {telaBloqueada ? null : children}
          </main>

          <footer className="bg-white border-t border-stone-200/70 py-8 mt-auto">
            <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-2 text-stone-400">
                <IconeLua className="w-4 h-4 text-lua-gold/80" />
                <span className="font-serif text-base text-stone-700 tracking-tight">
                  Lua <span className="font-light italic">de Pijama</span>
                </span>
              </div>
              <p className="text-[11px] text-stone-400 tracking-wider uppercase">
                © {anoAtual} Lua de Pijama • Todos os direitos reservados
              </p>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}