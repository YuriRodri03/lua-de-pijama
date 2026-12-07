import React, { useState, useEffect } from 'react';
import Button from '../components/Button';
import { supabase } from '../services/supabase';

const UFS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

// Mapeia erros técnicos do Supabase para mensagens seguras em PT-BR
function traduzirErroAuth(error) {
  const msg = (error?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
  }
  if (msg.includes('user already registered')) {
    return 'Este e-mail já possui cadastro. Tente fazer login ou recuperar sua senha.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de acessar. Verifique sua caixa de entrada ou spam.';
  }
  if (msg.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 8 caracteres.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  return 'Não foi possível concluir a operação agora. Tente novamente em instantes.';
}

// -------------------------------------------------------------------------
// ÍCONES SVG MINIMALISTAS (PADRÃO EDITORIAL LUA DE PIJAMA)
// -------------------------------------------------------------------------
const IconeLua = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const IconeVoltar = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const IconeEscudo = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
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
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

export default function Login({ onLogin, setView, setUserRole }) {
  // Modos: 'login' | 'signup' | 'recovery'
  const [modo, setModo] = useState('login');
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [feedback, setFeedback] = useState({ tipo: '', texto: '' });

  // Campos do Formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  // Localidade (IBGE)
  const [listaCidades, setListaCidades] = useState([]);
  const [uf, setUf] = useState('CE');
  const [cidade, setCidade] = useState('');
  const [carregandoCidades, setCarregandoCidades] = useState(false);
  const [erroIbge, setErroIbge] = useState(false);

  const isSignUp = modo === 'signup';
  const isRecovery = modo === 'recovery';

  const trocarModo = (novoModo) => {
    setModo(novoModo);
    setFeedback({ tipo: '', texto: '' });
    setMostrarSenha(false);
  };

  // Carrega municípios do IBGE apenas no modo cadastro e cancela corridas ao trocar UF
  useEffect(() => {
    if (!isSignUp || !uf) return;
    const controller = new AbortController();

    setCarregandoCidades(true);
    setErroIbge(false);

    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?ordenar=nome`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Falha IBGE Cidades');
        return res.json();
      })
      .then((data) => {
        const cidadesNomes = data.map((item) => item.nome);
        setListaCidades(cidadesNomes);
        setCidade(uf === 'CE' && cidadesNomes.includes('Fortaleza') ? 'Fortaleza' : (cidadesNomes[0] || ''));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setErroIbge(true);
          setListaCidades([]);
          setCidade('');
        }
      })
      .finally(() => setCarregandoCidades(false));

    return () => controller.abort();
  }, [uf, isSignUp]);

  // Máscara dinâmica compatível com 10 e 11 dígitos
  const handleWhatsappChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
    let formatado = digits;

    if (digits.length > 2) {
      formatado = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }
    if (digits.length === 11) {
      formatado = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    } else if (digits.length > 6) {
      formatado = `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    setWhatsapp(formatado);
  };

  // Cálculo de força da senha para feedback visual no cadastro
  const calcularForcaSenha = (senha) => {
    let pontos = 0;
    if (senha.length >= 8) pontos += 1;
    if (/[A-Z]/.test(senha) && /[a-z]/.test(senha)) pontos += 1;
    if (/\d/.test(senha) || /[^A-Za-z0-9]/.test(senha)) pontos += 1;
    return pontos; // 0 a 3
  };

  const forcaSenha = calcularForcaSenha(password);

  // Fluxo de Submissão
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ tipo: '', texto: '' });

    const emailLimpo = email.trim().toLowerCase();

    // --- RECUPERAÇÃO DE SENHA ---
    if (isRecovery) {
      setCarregando(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(emailLimpo, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;

        setFeedback({
          tipo: 'sucesso',
          texto: 'Se o e-mail estiver cadastrado, enviamos um link para redefinir sua senha.',
        });
      } catch (error) {
        setFeedback({ tipo: 'erro', texto: traduzirErroAuth(error) });
      } finally {
        setCarregando(false);
      }
      return;
    }

    // Validações de Cadastro no Front-end
    if (isSignUp) {
      const nomeLimpo = nome.trim();
      const digitsWhatsapp = whatsapp.replace(/\D/g, '');

      if (nomeLimpo.length < 3) {
        setFeedback({ tipo: 'erro', texto: 'Informe seu nome completo.' });
        return;
      }
      if (digitsWhatsapp.length < 10 || digitsWhatsapp.length > 11) {
        setFeedback({ tipo: 'erro', texto: 'Informe um número de WhatsApp válido com DDD.' });
        return;
      }
      if (!cidade.trim()) {
        setFeedback({ tipo: 'erro', texto: 'Selecione ou informe sua cidade.' });
        return;
      }
      if (password.length < 8) {
        setFeedback({ tipo: 'erro', texto: 'Crie uma senha com no mínimo 8 caracteres.' });
        return;
      }
    }

    setCarregando(true);

    try {
      if (isSignUp) {
        const nomeLimpo = nome.trim();
        const ufLimpa = uf.trim().toUpperCase();
        const cidadeLimpa = cidade.trim();

        // Envia metadados para a Trigger do banco criar o cliente de forma atômica
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: emailLimpo,
          password,
          options: {
            data: {
              nome: nomeLimpo,
              whatsapp,
              cidade: cidadeLimpa,
              uf: ufLimpa,
            },
          },
        });

        if (authError) throw authError;

        // Mensagem neutra (anti-enumeração) quando confirmação de e-mail está ativa
        if (!authData?.session) {
          setFeedback({
            tipo: 'sucesso',
            texto: 'Solicitação recebida! Verifique sua caixa de entrada ou spam para confirmar seu e-mail.',
          });
          setPassword('');
          return;
        }

        // Fallback seguro caso a Trigger no banco ainda não esteja configurada
        if (authData?.user) {
          const { error: dbError } = await supabase
            .from('clientes')
            .upsert(
              {
                nome: nomeLimpo,
                whatsapp,
                email: emailLimpo,
                cidade: cidadeLimpa,
                uf: ufLimpa,
                notas: 'Cadastrado via Loja Online.',
                auth_user_id: authData.user.id,
              },
              { onConflict: 'auth_user_id', ignoreDuplicates: true }
            );

          if (dbError) {
            console.error('Aviso ao sincronizar cliente:', dbError.message);
          }

          if (typeof setUserRole === 'function') setUserRole('cliente');
          if (typeof onLogin === 'function') onLogin('loja');
        }
      } else {
        // --- LOGIN ---
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: emailLimpo,
          password,
        });

        if (authError) throw authError;

        if (authData?.user) {
          const { data: perfil, error: perfilError } = await supabase
            .from('perfis')
            .select('role')
            .eq('id', authData.user.id)
            .maybeSingle();

          // Encerra a sessão para evitar estado "zumbi" caso falhe a leitura de permissões
          if (perfilError) {
            await supabase.auth.signOut();
            throw new Error('Não foi possível validar suas permissões de acesso. Tente novamente.');
          }

          if (perfil && (perfil.role === 'admin' || perfil.role === 'vendedor')) {
            if (typeof setUserRole === 'function') setUserRole(perfil.role);
            if (typeof onLogin === 'function') onLogin('sistema');
            return;
          }

          if (typeof setUserRole === 'function') setUserRole('cliente');
          if (typeof onLogin === 'function') onLogin('loja');
        }
      }
    } catch (error) {
      console.error('Erro na autenticação:', error.message);
      setFeedback({
        tipo: 'erro',
        texto: error.message?.includes('permissões') ? error.message : traduzirErroAuth(error),
      });
    } finally {
      setCarregando(false);
    }
  };

  const inputBaseClass =
    'w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all';

  return (
    <div className="bg-[#FAF7F5] min-h-[75vh] py-8 md:py-14 px-4 rounded-3xl flex items-center justify-center animate-fade-in">
      <div className="w-full max-w-md bg-white border border-stone-200/75 p-6 md:p-9 rounded-3xl shadow-sm transition-all text-left">
        {/* Cabeçalho da Marca */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-[#FAF7F5] border border-lua-gold/30 flex items-center justify-center text-lua-gold">
            <IconeLua className="w-6 h-6" />
          </div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block mb-1">
            Lua de Pijama
          </span>
          <h1 className="font-serif text-2xl md:text-[28px] font-normal text-stone-900 tracking-tight">
            {isRecovery
              ? 'Recuperar Senha'
              : isSignUp
              ? 'Criar sua Conta'
              : 'Bem-vindo de volta'}
          </h1>
          <p className="text-xs text-stone-500 mt-1.5 leading-relaxed max-w-xs mx-auto">
            {isRecovery
              ? 'Informe seu e-mail para receber o link de redefinição.'
              : isSignUp
              ? 'Cadastre-se para finalizar pedidos e acompanhar suas entregas.'
              : 'Acesse sua conta para comprar ou gerenciar a loja.'}
          </p>
        </div>

        {/* Seletor de Modo Editorial (Abas com Linha Inferior) */}
        {!isRecovery && (
          <div className="grid grid-cols-2 border-b border-stone-200/80 mb-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              onClick={() => trocarModo('login')}
              className={`relative py-3 text-xs uppercase tracking-[0.16em] transition-colors ${
                !isSignUp
                  ? 'text-stone-900 font-semibold'
                  : 'text-stone-400 hover:text-stone-700 font-medium'
              }`}
            >
              Entrar
              {!isSignUp && (
                <span className="absolute inset-x-4 bottom-0 h-[2px] bg-stone-900 rounded-full" />
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              onClick={() => trocarModo('signup')}
              className={`relative py-3 text-xs uppercase tracking-[0.16em] transition-colors ${
                isSignUp
                  ? 'text-lua-rose-dark font-semibold'
                  : 'text-stone-400 hover:text-stone-700 font-medium'
              }`}
            >
              Criar Conta
              {isSignUp && (
                <span className="absolute inset-x-4 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
              )}
            </button>
          </div>
        )}

        {/* Banner de Feedback Inline */}
        {feedback.texto && (
          <div
            role="alert"
            className={`mb-5 p-3.5 rounded-xl text-xs leading-relaxed border flex items-start gap-2.5 ${
              feedback.tipo === 'erro'
                ? 'bg-rose-50/80 border-rose-200/80 text-rose-800'
                : 'bg-emerald-50/80 border-emerald-200/80 text-emerald-800'
            }`}
          >
            <span className="shrink-0 mt-0.5">
              {feedback.tipo === 'erro' ? <IconeAlerta /> : <IconeCheck />}
            </span>
            <span>{feedback.texto}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label
                  htmlFor="login-nome"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  Nome Completo
                </label>
                <input
                  id="login-nome"
                  type="text"
                  autoComplete="name"
                  placeholder="Ex: Maria Clara Silva"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login-whatsapp"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                >
                  WhatsApp
                </label>
                <input
                  id="login-whatsapp"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(85) 99999-0000"
                  value={whatsapp}
                  onChange={handleWhatsappChange}
                  className={inputBaseClass}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="login-uf"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    UF
                  </label>
                  <select
                    id="login-uf"
                    value={uf}
                    onChange={(e) => setUf(e.target.value)}
                    className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-2.5 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                    required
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
                    htmlFor="login-cidade"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                  >
                    Cidade
                  </label>
                  {erroIbge ? (
                    <input
                      id="login-cidade"
                      type="text"
                      placeholder="Digite sua cidade"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      className={inputBaseClass}
                      required
                    />
                  ) : (
                    <select
                      id="login-cidade"
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      disabled={carregandoCidades}
                      className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all disabled:opacity-50"
                      required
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
            </>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
            >
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="seuemail@provedor.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputBaseClass}
              required
            />
          </div>

          {!isRecovery && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500"
                >
                  Senha
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => trocarModo('recovery')}
                    className="text-[11px] text-lua-rose-dark hover:underline font-medium"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>

              <div className="relative">
                <input
                  id="login-password"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder={isSignUp ? 'Mínimo de 8 caracteres' : '••••••••'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FAF7F5] border border-stone-200/80 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 transition-colors"
                >
                  <IconeOlho visivel={mostrarSenha} />
                </button>
              </div>

              {/* Indicador de Força da Senha no Cadastro */}
              {isSignUp && password.length > 0 && (
                <div className="mt-2">
                  <div className="flex gap-1.5 h-1">
                    {[1, 2, 3].map((nivel) => (
                      <div
                        key={nivel}
                        className={`flex-1 rounded-full transition-colors ${
                          forcaSenha >= nivel
                            ? forcaSenha === 1
                              ? 'bg-rose-400'
                              : forcaSenha === 2
                              ? 'bg-amber-400'
                              : 'bg-emerald-500'
                            : 'bg-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    {forcaSenha <= 1
                      ? 'Senha fraca — use 8+ caracteres, letras e números'
                      : forcaSenha === 2
                      ? 'Senha média — adicione um símbolo ou letra maiúscula'
                      : 'Senha forte'}
                  </p>
                </div>
              )}
            </div>
          )}

          <Button
            variant="primary"
            type="submit"
            className="w-full mt-2 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.18em]"
            disabled={carregando}
          >
            {carregando
              ? 'Processando...'
              : isRecovery
              ? 'Enviar link de recuperação'
              : isSignUp
              ? 'Concluir cadastro'
              : 'Entrar'}
          </Button>
        </form>

        {/* Rodapé */}
        <div className="mt-6 text-center border-t border-stone-100 pt-5 space-y-3">
          {isRecovery ? (
            <button
              type="button"
              onClick={() => trocarModo('login')}
              className="inline-flex items-center gap-1.5 text-xs text-lua-rose-dark hover:underline font-medium"
            >
              <IconeVoltar />
              Voltar para o login
            </button>
          ) : (
            <>
              {typeof setView === 'function' && (
                <button
                  type="button"
                  onClick={() => setView('loja')}
                  className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-lua-rose-dark transition-colors font-medium"
                >
                  <IconeVoltar />
                  Continuar navegando na loja
                </button>
              )}
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
                <IconeEscudo className="w-3.5 h-3.5 text-stone-400" />
                <span>Ambiente protegido • Lua de Pijama</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}