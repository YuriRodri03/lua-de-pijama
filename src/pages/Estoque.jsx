import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import { supabase } from '../services/supabase';

const TAMANHOS_GRADE = ['PP', 'P', 'M', 'G', 'GG'];
const MAX_FOTOS_PRODUTO = 8;
const MAX_TAMANHO_ARQUIVO_MB = 15;

function criarGradeVazia() {
  return {
    PP: { qtd: '', acrescimo: '' },
    P: { qtd: '', acrescimo: '' },
    M: { qtd: '', acrescimo: '' },
    G: { qtd: '', acrescimo: '' },
    GG: { qtd: '', acrescimo: '' },
  };
}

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

function parseFotos(fotoUrl) {
  if (!fotoUrl) return [];
  if (Array.isArray(fotoUrl)) return fotoUrl.filter(Boolean);
  if (typeof fotoUrl === 'string') {
    try {
      const parsed = JSON.parse(fotoUrl);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      // Segue como string única
    }
    return [fotoUrl];
  }
  return [];
}

function extrairCaminhoStorage(url) {
  if (!url || typeof url !== 'string') return null;
  const partes = url.split('/storage/v1/object/public/produtos/');
  return partes.length > 1 ? decodeURIComponent(partes[1]) : null;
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

// Compressor nativo para WebP (reduz ~5MB para ~100KB)
const comprimirImagem = (file, maxWidth = 1000, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Erro ao comprimir imagem'));
              return;
            }
            const nomeLimpo = file.name.replace(/\.[^/.]+$/, '');
            const arquivoComprimido = new File([blob], `${nomeLimpo}.webp`, {
              type: 'image/webp',
              lastModified: Date.now(),
            });
            resolve(arquivoComprimido);
          },
          'image/webp',
          quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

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

const IconeRaio = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
  </svg>
);

const IconeDuplicar = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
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

const IconeImagem = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
  </svg>
);

const IconeAjustes = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
  </svg>
);

const IconeAlerta = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
  </svg>
);

export default function Estoque() {
  const fileInputRef = useRef(null);

  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  const [abaAtual, setAbaAtual] = useState('catalogo');
  const [buscaCatalogo, setBuscaCatalogo] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [toast, setToast] = useState({ tipo: '', texto: '' });

  // Confirmações inline
  const [confirmandoDeleteId, setConfirmandoDeleteId] = useState(null);
  const [deletandoId, setDeletandoId] = useState(null);
  const [confirmandoOtimizacao, setConfirmandoOtimizacao] = useState(false);
  const [otimizando, setOtimizando] = useState(false);
  const [progressoOtimizacao, setProgressoOtimizacao] = useState('');

  // Estados do Formulário
  const [nome, setNome] = useState('');
  const [precoVarejo, setPrecoVarejo] = useState('');
  const [precoAtacado, setPrecoAtacado] = useState('');
  const [categoria, setCategoria] = useState('');
  const [fotosArquivos, setFotosArquivos] = useState([]);
  const [fotosExistentes, setFotosExistentes] = useState([]);
  const [fotosParaRemoverStorage, setFotosParaRemoverStorage] = useState([]);
  const [tag, setTag] = useState('Novidade');
  const [erroFormulario, setErroFormulario] = useState('');

  // Estados de Categorias
  const [categorias, setCategorias] = useState([]);
  const [modalCatAberto, setModalCatAberto] = useState(false);
  const [catNomeInput, setCatNomeInput] = useState('');
  const [catEditandoId, setCatEditandoId] = useState(null);
  const [salvandoCat, setSalvandoCat] = useState(false);
  const [erroCat, setErroCat] = useState('');
  const [confirmandoDeleteCatId, setConfirmandoDeleteCatId] = useState(null);

  // Estados da Grade de Variações
  const [variacoesInput, setVariacoesInput] = useState([]);
  const [novaCor, setNovaCor] = useState('');
  const [grade, setGrade] = useState(criarGradeVazia);

  const mostrarToast = useCallback((texto, tipo = 'sucesso') => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual.texto === texto ? { tipo: '', texto: '' } : atual));
    }, 3200);
  }, []);

  // Gera URLs temporárias para pré-visualização das novas fotos selecionadas
  const previewsNovasFotos = useMemo(
    () => fotosArquivos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [fotosArquivos]
  );

  useEffect(() => {
    return () => {
      previewsNovasFotos.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previewsNovasFotos]);

  // Fecha modal de categorias com ESC
  useEffect(() => {
    if (!modalCatAberto) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') fecharModalCategoria();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalCatAberto]);

  // 1. Buscar Dados
  const buscarCategorias = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('categorias_produto')
        .select('id, nome')
        .order('nome');
      if (error) throw error;
      setCategorias(data || []);
      setCategoria((atual) => atual || data?.[0]?.nome || '');
    } catch (error) {
      console.error('Erro ao buscar categorias:', error.message);
    }
  }, []);

  const buscarEstoque = useCallback(async () => {
    try {
      setCarregando(true);
      setErroLista('');
      const { data, error } = await supabase
        .from('produtos')
        .select('id, nome, preco_varejo, preco_atacado, categoria, tag, variacoes, foto_url, criado_em')
        .order('criado_em', { ascending: false });
      if (error) throw error;
      setItens(data || []);
    } catch (error) {
      console.error('Erro ao buscar estoque:', error.message);
      setErroLista('Não foi possível carregar o catálogo agora. Verifique sua conexão.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    buscarCategorias();
    buscarEstoque();
  }, [buscarCategorias, buscarEstoque]);

  // Quantos produtos ainda têm fotos fora do padrão WebP
  const qtdProdutosNaoWebp = useMemo(() => {
    return itens.filter((prod) =>
      parseFotos(prod.foto_url).some((url) => !url.toLowerCase().includes('.webp'))
    ).length;
  }, [itens]);

  // 2. Otimizador em Lote (JPG/PNG -> WebP)
  const handleOtimizarCatalogoAntigo = async () => {
    setConfirmandoOtimizacao(false);
    setOtimizando(true);
    let fotosConvertidas = 0;
    let produtosAtualizados = 0;

    try {
      for (let pIndex = 0; pIndex < itens.length; pIndex++) {
        const prod = itens[pIndex];
        const listaUrls = parseFotos(prod.foto_url);
        if (listaUrls.length === 0) continue;

        const precisaOtimizar = listaUrls.some((url) => !url.toLowerCase().includes('.webp'));
        if (!precisaOtimizar) continue;

        setProgressoOtimizacao(`Otimizando "${prod.nome}" (${pIndex + 1} de ${itens.length})...`);

        const novasUrlsDoProduto = [];
        const caminhosAntigosParaDeletar = [];

        for (let fIndex = 0; fIndex < listaUrls.length; fIndex++) {
          const urlAtual = listaUrls[fIndex];

          if (urlAtual.toLowerCase().includes('.webp')) {
            novasUrlsDoProduto.push(urlAtual);
            continue;
          }

          try {
            const resposta = await fetch(urlAtual);
            if (!resposta.ok) throw new Error('Falha ao baixar imagem');
            const blobAntigo = await resposta.blob();

            const arquivoTemp = new File([blobAntigo], `otimizado_${fIndex}.jpg`, {
              type: blobAntigo.type || 'image/jpeg',
            });
            const arquivoOtimizado = await comprimirImagem(arquivoTemp, 1000, 0.8);

            const novoCaminho = `produtos/${prod.id}_opt_${Date.now()}_${fIndex}.webp`;
            const { error: uploadError } = await supabase.storage
              .from('produtos')
              .upload(novoCaminho, arquivoOtimizado, {
                cacheControl: '31536000',
                contentType: 'image/webp',
              });

            if (uploadError) throw uploadError;

            const { data: linkData } = supabase.storage.from('produtos').getPublicUrl(novoCaminho);
            novasUrlsDoProduto.push(linkData.publicUrl);
            fotosConvertidas++;

            const caminhoAntigo = extrairCaminhoStorage(urlAtual);
            if (caminhoAntigo) caminhosAntigosParaDeletar.push(caminhoAntigo);
          } catch (errFoto) {
            console.warn(`Mantendo original em ${prod.nome}:`, errFoto);
            novasUrlsDoProduto.push(urlAtual);
          }
        }

        const valorFinalFotoUrl =
          novasUrlsDoProduto.length === 1
            ? novasUrlsDoProduto[0]
            : JSON.stringify(novasUrlsDoProduto);

        const { error: updateError } = await supabase
          .from('produtos')
          .update({ foto_url: valorFinalFotoUrl })
          .eq('id', prod.id);

        if (!updateError) {
          produtosAtualizados++;
          if (caminhosAntigosParaDeletar.length > 0) {
            await supabase.storage.from('produtos').remove(caminhosAntigosParaDeletar);
          }
        }
      }

      mostrarToast(
        `Otimização concluída: ${fotosConvertidas} foto(s) em ${produtosAtualizados} produto(s).`
      );
      buscarEstoque();
    } catch (error) {
      console.error('Erro na otimização:', error);
      mostrarToast('Ocorreu um erro durante a otimização em lote.', 'erro');
    } finally {
      setOtimizando(false);
      setProgressoOtimizacao('');
    }
  };

  // 3. Gestão de Categorias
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
          .from('categorias_produto')
          .update({ nome: nomeLimpo })
          .eq('id', catEditandoId);
        if (error) throw error;
        if (categoria === nomeAntigo) setCategoria(nomeLimpo);
        mostrarToast('Categoria atualizada.');
      } else {
        const { error } = await supabase
          .from('categorias_produto')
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
      const { error } = await supabase.from('categorias_produto').delete().eq('id', id);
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

  // 4. Gestão da Grade de Variações
  const handleGradeChange = (tamanho, campo, valor) => {
    setGrade((prev) => ({ ...prev, [tamanho]: { ...prev[tamanho], [campo]: valor } }));
  };

  const adicionarGradeDaCor = () => {
    setErroFormulario('');
    const corLimpa = novaCor.trim();

    if (!corLimpa) {
      setErroFormulario('Digite o nome da cor antes de adicionar a grade.');
      return;
    }

    let adicionouAlgo = false;
    const variacoesAtualizadas = [...variacoesInput];

    Object.entries(grade).forEach(([tamanho, dados]) => {
      const qtd = parseInt(dados.qtd, 10);
      const acrescimo = Math.max(0, parseFloat(dados.acrescimo) || 0);

      if (qtd > 0) {
        const indexExistente = variacoesAtualizadas.findIndex(
          (v) => v.cor.toLowerCase() === corLimpa.toLowerCase() && v.tamanho === tamanho
        );

        if (indexExistente >= 0) {
          variacoesAtualizadas[indexExistente] = {
            ...variacoesAtualizadas[indexExistente],
            quantidade: Number(variacoesAtualizadas[indexExistente].quantidade || 0) + qtd,
            preco_adicional:
              dados.acrescimo !== ''
                ? acrescimo
                : variacoesAtualizadas[indexExistente].preco_adicional,
          };
        } else {
          variacoesAtualizadas.push({
            id_local: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            cor: corLimpa,
            tamanho,
            quantidade: qtd,
            preco_adicional: acrescimo,
          });
        }
        adicionouAlgo = true;
      }
    });

    if (!adicionouAlgo) {
      setErroFormulario('Informe a quantidade (maior que 0) em pelo menos um tamanho.');
      return;
    }

    setVariacoesInput(variacoesAtualizadas);
    setNovaCor('');
    setGrade(criarGradeVazia());
  };

  const ajustarQuantidadeVariacao = (idLocal, novaQtd) => {
    const valorSeguro = Math.max(0, parseInt(novaQtd, 10) || 0);
    setVariacoesInput((prev) =>
      prev.map((v) => (v.id_local === idLocal ? { ...v, quantidade: valorSeguro } : v))
    );
  };

  const removerVariacao = (idLocal) => {
    setVariacoesInput((prev) => prev.filter((v) => v.id_local !== idLocal));
  };

  // 5. Seleção e Validação de Novas Fotos
  const handleSelecionarFotos = (e) => {
    setErroFormulario('');
    const selecionados = Array.from(e.target.files || []);
    if (selecionados.length === 0) return;

    const validos = [];
    for (const file of selecionados) {
      if (!file.type.startsWith('image/')) {
        setErroFormulario(`O arquivo "${file.name}" não é uma imagem válida.`);
        continue;
      }
      if (file.size > MAX_TAMANHO_ARQUIVO_MB * 1024 * 1024) {
        setErroFormulario(`"${file.name}" excede o limite de ${MAX_TAMANHO_ARQUIVO_MB}MB.`);
        continue;
      }
      validos.push(file);
    }

    const totalPrevisto = fotosExistentes.length + fotosArquivos.length + validos.length;
    if (totalPrevisto > MAX_FOTOS_PRODUTO) {
      setErroFormulario(`Limite máximo de ${MAX_FOTOS_PRODUTO} fotos por produto.`);
      const espacoLivre = Math.max(0, MAX_FOTOS_PRODUTO - fotosExistentes.length - fotosArquivos.length);
      setFotosArquivos((prev) => [...prev, ...validos.slice(0, espacoLivre)]);
    } else {
      setFotosArquivos((prev) => [...prev, ...validos]);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removerNovaFoto = (index) => {
    setFotosArquivos((prev) => prev.filter((_, i) => i !== index));
  };

  const removerFotoExistente = (index) => {
    const urlRemovida = fotosExistentes[index];
    setFotosExistentes((prev) => prev.filter((_, i) => i !== index));
    if (urlRemovida) {
      setFotosParaRemoverStorage((prev) => [...prev, urlRemovida]);
    }
  };

  const tornarCapa = (index) => {
    if (index === 0) return;
    setFotosExistentes((prev) => {
      const copia = [...prev];
      const [movida] = copia.splice(index, 1);
      copia.unshift(movida);
      return copia;
    });
  };

  // 6. Iniciar Edição / Duplicação / Cancelar
  const iniciarEdicao = (produto, isDuplicacao = false) => {
    setErroFormulario('');
    setEditandoId(isDuplicacao ? null : produto.id);
    setNome(isDuplicacao ? `${produto.nome} (Cópia)` : produto.nome);
    setPrecoVarejo(produto.preco_varejo ?? '');
    setPrecoAtacado(produto.preco_atacado ?? '');
    setCategoria(produto.categoria || categorias[0]?.nome || '');
    setTag(produto.tag || '');

    const varsArray = parseVariacoes(produto.variacoes).map((v) => ({
      ...v,
      id_local: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    }));
    setVariacoesInput(varsArray);

    setFotosExistentes(!isDuplicacao ? parseFotos(produto.foto_url) : []);
    setFotosParaRemoverStorage([]);
    setFotosArquivos([]);
    if (fileInputRef.current) fileInputRef.current.value = '';

    setAbaAtual('cadastro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const limparFormulario = () => {
    setEditandoId(null);
    setNome('');
    setPrecoVarejo('');
    setPrecoAtacado('');
    setTag('Novidade');
    setVariacoesInput([]);
    setNovaCor('');
    setGrade(criarGradeVazia());
    setFotosExistentes([]);
    setFotosParaRemoverStorage([]);
    setFotosArquivos([]);
    setErroFormulario('');
    if (categorias.length > 0) setCategoria(categorias[0].nome);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cancelarEdicao = () => {
    limparFormulario();
    setAbaAtual('catalogo');
  };

  // 7. Salvar Produto (Cadastro ou Edição com limpeza segura do Storage)
  const handleCadastrar = async (e) => {
    e.preventDefault();
    setErroFormulario('');

    const nomeLimpo = nome.trim();
    const varejoNum = parseFloat(precoVarejo);
    const atacadoNum = precoAtacado === '' ? 0 : parseFloat(precoAtacado);

    if (nomeLimpo.length < 2) {
      setErroFormulario('Informe o nome do modelo.');
      return;
    }
    if (Number.isNaN(varejoNum) || varejoNum <= 0) {
      setErroFormulario('Informe um preço de varejo válido (maior que zero).');
      return;
    }
    if (Number.isNaN(atacadoNum) || atacadoNum < 0) {
      setErroFormulario('O preço de atacado não pode ser negativo.');
      return;
    }
    if (variacoesInput.length === 0) {
      setErroFormulario('Adicione pelo menos uma variação (cor e tamanho) antes de salvar.');
      return;
    }

    setSalvando(true);
    const urlsImagensNovas = [];

    try {
      if (fotosArquivos.length > 0) {
        for (let i = 0; i < fotosArquivos.length; i++) {
          const fileOtimizado = await comprimirImagem(fotosArquivos[i], 1000, 0.8);
          const caminhoArquivo = `produtos/${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}.webp`;

          const { error: uploadError } = await supabase.storage
            .from('produtos')
            .upload(caminhoArquivo, fileOtimizado, {
              cacheControl: '31536000',
              contentType: 'image/webp',
            });

          if (uploadError) throw uploadError;

          const { data: linkData } = supabase.storage
            .from('produtos')
            .getPublicUrl(caminhoArquivo);

          urlsImagensNovas.push(linkData.publicUrl);
        }
      }

      const todasAsFotos = [...fotosExistentes, ...urlsImagensNovas];
      const valorFinalFotoUrl =
        todasAsFotos.length === 1
          ? todasAsFotos[0]
          : todasAsFotos.length > 1
          ? JSON.stringify(todasAsFotos)
          : null;

      const variacoesLimpasParaOBanco = variacoesInput.map(
        ({ cor, tamanho, quantidade, preco_adicional }) => ({
          cor,
          tamanho,
          quantidade: Math.max(0, Number(quantidade) || 0),
          preco_adicional: Math.max(0, Number(preco_adicional) || 0),
        })
      );

      const dadosProduto = {
        nome: nomeLimpo,
        preco_varejo: varejoNum,
        preco_atacado: atacadoNum,
        categoria: categoria || null,
        tag: tag.trim() || null,
        variacoes: variacoesLimpasParaOBanco,
        foto_url: valorFinalFotoUrl,
      };

      if (editandoId) {
        const { error } = await supabase
          .from('produtos')
          .update(dadosProduto)
          .eq('id', editandoId);
        if (error) throw error;

        // Remove fotos excluídas do Storage somente após o banco confirmar
        const caminhosRemover = fotosParaRemoverStorage
          .map(extrairCaminhoStorage)
          .filter(Boolean);
        if (caminhosRemover.length > 0) {
          await supabase.storage.from('produtos').remove(caminhosRemover);
        }

        mostrarToast('Produto atualizado com sucesso.');
      } else {
        const { error } = await supabase.from('produtos').insert([dadosProduto]);
        if (error) throw error;
        mostrarToast('Produto cadastrado no catálogo.');
      }

      await buscarEstoque();
      cancelarEdicao();
    } catch (error) {
      console.error('Erro ao salvar produto:', error.message);
      setErroFormulario('Não foi possível salvar o produto. Verifique suas permissões ou conexão.');
    } finally {
      setSalvando(false);
    }
  };

  // 8. Excluir Produto com Limpeza de Storage
  const handleDeletar = async (id) => {
    setDeletandoId(id);
    try {
      const produtoParaDeletar = itens.find((item) => item.id === id);

      const { error } = await supabase.from('produtos').delete().eq('id', id);
      if (error) throw error;

      const caminhosParaRemover = parseFotos(produtoParaDeletar?.foto_url)
        .map(extrairCaminhoStorage)
        .filter(Boolean);

      if (caminhosParaRemover.length > 0) {
        await supabase.storage.from('produtos').remove(caminhosParaRemover);
      }

      setItens((prev) => prev.filter((item) => item.id !== id));
      setConfirmandoDeleteId(null);
      mostrarToast('Produto removido do estoque.');
    } catch (error) {
      console.error('Erro ao deletar produto:', error.message);
      mostrarToast('Não foi possível excluir este produto agora.', 'erro');
    } finally {
      setDeletandoId(null);
    }
  };

  const calcularTotalEstoqueProduto = (variacoes) =>
    parseVariacoes(variacoes).reduce((acc, v) => acc + (Number(v.quantidade) || 0), 0);

  // Métricas e Filtro do Catálogo
  const { totalPecas, custoPatrimonial } = useMemo(() => {
    let pecas = 0;
    let valor = 0;
    itens.forEach((curr) => {
      const qtd = calcularTotalEstoqueProduto(curr.variacoes);
      pecas += qtd;
      valor += Number(curr.preco_varejo || 0) * qtd;
    });
    return { totalPecas: pecas, custoPatrimonial: valor };
  }, [itens]);

  const itensFiltrados = useMemo(() => {
    const termo = buscaCatalogo.toLowerCase().trim();
    return itens.filter((item) => {
      if (categoriaFiltro && item.categoria !== categoriaFiltro) return false;
      if (!termo) return true;

      const bateNome = (item.nome || '').toLowerCase().includes(termo);
      const bateRef = formatarCodigoRef(item.id).toLowerCase().includes(termo);
      const bateTag = (item.tag || '').toLowerCase().includes(termo);
      return bateNome || bateRef || bateTag;
    });
  }, [itens, buscaCatalogo, categoriaFiltro]);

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
          aria-label="Categorias de Produtos"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-stone-950/55 backdrop-blur-xs"
            onClick={fecharModalCategoria}
          />
          <div className="relative z-10 bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[88vh] border border-stone-200/80 animate-fade-in">
            <div className="flex justify-between items-center px-6 py-5 border-b border-stone-100">
              <h3 className="font-serif text-xl text-stone-900">Categorias de Produtos</h3>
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

              <form onSubmit={handleSalvarCategoria} className="flex gap-2">
                <input
                  type="text"
                  value={catNomeInput}
                  onChange={(e) => {
                    setCatNomeInput(e.target.value);
                    setErroCat('');
                  }}
                  placeholder="Ex: Pijamas Curtos"
                  className="flex-1 bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark"
                  required
                />
                <button
                  type="submit"
                  disabled={salvandoCat}
                  className="bg-stone-900 hover:bg-lua-rose-dark text-white px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-60 shrink-0"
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
                    className="text-xs text-stone-400 hover:text-stone-700 px-2"
                  >
                    Cancelar
                  </button>
                )}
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
                      <span className="text-sm font-medium text-stone-800">{cat.nome}</span>
                      <div className="flex items-center gap-1.5">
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

      <div className="max-w-6xl mx-auto">
        {/* NAVEGAÇÃO EDITORIAL DE ABAS */}
        <nav className="flex gap-7 border-b border-stone-200/80 mb-6 md:mb-8">
          <button
            type="button"
            onClick={() => {
              setAbaAtual('catalogo');
              limparFormulario();
            }}
            className={`relative pb-3.5 text-xs md:text-sm uppercase tracking-[0.16em] transition-colors ${
              abaAtual === 'catalogo'
                ? 'text-stone-900 font-semibold'
                : 'text-stone-400 hover:text-stone-700 font-medium'
            }`}
          >
            Catálogo e Estoque
            {abaAtual === 'catalogo' && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900 rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setAbaAtual('cadastro')}
            className={`relative pb-3.5 text-xs md:text-sm uppercase tracking-[0.16em] transition-colors ${
              abaAtual === 'cadastro'
                ? 'text-lua-rose-dark font-semibold'
                : 'text-stone-400 hover:text-stone-700 font-medium'
            }`}
          >
            {editandoId ? 'Editar Produto' : 'Novo Produto'}
            {abaAtual === 'cadastro' && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-lua-rose-dark rounded-full" />
            )}
          </button>
        </nav>

        {/* ================================================================= */}
        {/* ABA 1: CATÁLOGO */}
        {/* ================================================================= */}
        {abaAtual === 'catalogo' && (
          <div className="space-y-6 md:space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              <StatCard
                label="Total de Peças"
                value={carregando ? '...' : `${totalPecas} unidades`}
                statusText="Em todas as variações"
                statusType="neutral"
              />
              <StatCard
                label="Patrimônio em Estoque"
                value={carregando ? '...' : formatarMoeda(custoPatrimonial)}
                statusText="Valor de venda (Varejo)"
                statusType="gold"
              />
              <StatCard
                label="Modelos Cadastrados"
                value={carregando ? '...' : `${itens.length} modelos`}
                statusText="Catálogo ativo"
                statusType="alert"
              />
            </div>

            <div className="bg-white border border-stone-200/75 p-4 sm:p-6 md:p-7 rounded-3xl shadow-2xs space-y-5">
              {/* Cabeçalho + Ações */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-stone-100">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-medium block mb-1">
                    Gestão de Inventário
                  </span>
                  <h2 className="font-serif text-2xl md:text-3xl text-stone-900 font-normal tracking-tight">
                    Catálogo Cadastrado
                  </h2>
                  {otimizando && (
                    <p className="text-xs text-amber-700 font-medium mt-1.5 animate-pulse">
                      {progressoOtimizacao}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {qtdProdutosNaoWebp > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmandoOtimizacao((prev) => !prev)}
                      disabled={otimizando || carregando}
                      className="inline-flex items-center gap-1.5 text-xs bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/90 font-semibold py-2.5 px-3.5 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <IconeRaio />
                      <span>
                        {otimizando
                          ? 'Comprimindo...'
                          : `Otimizar ${qtdProdutosNaoWebp} ${qtdProdutosNaoWebp === 1 ? 'produto' : 'produtos'}`}
                      </span>
                    </button>
                  )}

                  <Button
                    variant="primary"
                    onClick={() => {
                      limparFormulario();
                      setAbaAtual('cadastro');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold py-2.5 px-4 rounded-xl cursor-pointer"
                  >
                    <IconeMais className="w-4 h-4" />
                    <span>Novo Produto</span>
                  </Button>
                </div>
              </div>

              {/* Confirmação Inline do Otimizador em Lote */}
              {confirmandoOtimizacao && !otimizando && (
                <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-amber-950 leading-relaxed">
                    Converter as imagens antigas (JPG/PNG) de <strong>{qtdProdutosNaoWebp}</strong>{' '}
                    {qtdProdutosNaoWebp === 1 ? 'produto' : 'produtos'} para WebP leve e remover os arquivos pesados do Storage?
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmandoOtimizacao(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-stone-600 border border-stone-200"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleOtimizarCatalogoAntigo}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-700 hover:bg-amber-800 text-white"
                    >
                      Iniciar otimização
                    </button>
                  </div>
                </div>
              )}

              {/* Busca e Filtro por Categoria */}
              {!carregando && itens.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none">
                      <IconeBusca />
                    </span>
                    <input
                      type="search"
                      aria-label="Buscar no catálogo"
                      placeholder="Buscar por nome, código REF ou tag..."
                      value={buscaCatalogo}
                      onChange={(e) => setBuscaCatalogo(e.target.value)}
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  <select
                    aria-label="Filtrar por categoria"
                    value={categoriaFiltro}
                    onChange={(e) => setCategoriaFiltro(e.target.value)}
                    className="sm:w-52 bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                  >
                    <option value="">Todas as categorias</option>
                    {categorias.map((cat) => (
                      <option key={cat.id} value={cat.nome}>
                        {cat.nome}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Tabela de Produtos */}
              {carregando ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 bg-stone-100 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : erroLista ? (
                <div className="text-center py-12 rounded-2xl border border-rose-100 bg-rose-50/40 px-4">
                  <p className="text-sm text-rose-800 font-medium">{erroLista}</p>
                  <button
                    type="button"
                    onClick={buscarEstoque}
                    className="mt-4 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold uppercase tracking-[0.14em]"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : itensFiltrados.length === 0 ? (
                <div className="text-center py-14 rounded-2xl border border-dashed border-stone-200 px-4">
                  <IconeImagem className="w-8 h-8 mx-auto mb-3 text-stone-300" />
                  <p className="text-sm text-stone-500 mb-4">
                    {itens.length === 0
                      ? 'Nenhum produto cadastrado no momento.'
                      : 'Nenhum produto encontrado com esses filtros.'}
                  </p>
                  {itens.length === 0 && (
                    <Button variant="primary" onClick={() => setAbaAtual('cadastro')}>
                      Cadastrar o primeiro
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 pb-2">
                  <table className="w-full text-left text-sm text-stone-600 min-w-[820px]">
                    <thead>
                      <tr className="bg-[#FAF7F5] border-y border-stone-200/70 text-stone-500 text-[10px] uppercase tracking-[0.14em] whitespace-nowrap">
                        <th className="py-3 px-3">Produto Base</th>
                        <th className="py-3 px-3">Varejo / Atacado</th>
                        <th className="py-3 px-3">Variações e Estoque</th>
                        <th className="py-3 px-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {itensFiltrados.map((item) => {
                        const variacoesDoItem = parseVariacoes(item.variacoes);
                        const fotoCapa = parseFotos(item.foto_url)[0] || null;
                        const totalItem = calcularTotalEstoqueProduto(variacoesDoItem);
                        const confirmandoEste = confirmandoDeleteId === item.id;

                        return (
                          <React.Fragment key={item.id}>
                            <tr className="hover:bg-[#FAF7F5]/60 transition-colors align-top">
                              <td className="py-4 px-3 flex gap-3.5">
                                {fotoCapa ? (
                                  <img
                                    src={fotoCapa}
                                    alt={item.nome}
                                    loading="lazy"
                                    className="w-14 h-16 rounded-xl object-cover border border-stone-200/80 shrink-0 bg-[#F3EFEA]"
                                  />
                                ) : (
                                  <div className="w-14 h-16 rounded-xl bg-[#F3EFEA] border border-stone-200/70 flex items-center justify-center shrink-0 text-stone-300">
                                    <IconeImagem />
                                  </div>
                                )}
                                <div className="flex flex-col justify-center min-w-0">
                                  <span className="text-[10px] font-mono font-semibold text-stone-400 tracking-widest uppercase">
                                    {formatarCodigoRef(item.id)}
                                  </span>
                                  <span className="font-serif text-stone-900 text-sm md:text-base leading-snug max-w-[220px] truncate mt-0.5">
                                    {item.nome}
                                  </span>
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span className="text-[10px] text-stone-400">
                                      {item.categoria || 'Sem categoria'}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                                        totalItem === 0
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-stone-100 text-stone-700'
                                      }`}
                                    >
                                      {totalItem} un
                                    </span>
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-3 whitespace-nowrap align-middle tabular-nums">
                                <div className="font-semibold text-stone-900 text-sm">
                                  {formatarMoeda(item.preco_varejo)}
                                </div>
                                <div className="text-xs text-stone-400 mt-0.5">
                                  {Number(item.preco_atacado) > 0
                                    ? `Atacado: ${formatarMoeda(item.preco_atacado)}`
                                    : 'Sem atacado'}
                                </div>
                              </td>

                              <td className="py-4 px-3 align-middle">
                                <div className="flex flex-wrap gap-1.5 max-w-[360px]">
                                  {variacoesDoItem.length === 0 ? (
                                    <span className="text-[10px] text-rose-500 italic bg-rose-50 px-2.5 py-1 rounded-lg">
                                      Sem variações
                                    </span>
                                  ) : (
                                    variacoesDoItem.map((v, i) => (
                                      <span
                                        key={`${v.cor}-${v.tamanho}-${i}`}
                                        className={`text-[10px] px-2 py-1 rounded-lg border inline-flex items-center gap-1.5 ${
                                          Number(v.quantidade) <= 2
                                            ? 'bg-rose-50/90 border-rose-200/80 text-rose-800'
                                            : 'bg-white border-stone-200/80 text-stone-700'
                                        }`}
                                      >
                                        <span className="font-medium">{v.cor}</span>
                                        <span className="font-semibold border-l border-stone-200 pl-1.5">
                                          {v.tamanho}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                                            Number(v.quantidade) <= 2
                                              ? 'bg-rose-200/80 text-rose-900'
                                              : 'bg-stone-100 text-stone-800'
                                          }`}
                                        >
                                          {v.quantidade}
                                        </span>
                                      </span>
                                    ))
                                  )}
                                </div>
                              </td>

                              <td className="py-4 px-3 text-right whitespace-nowrap align-middle">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => iniciarEdicao(item, true)}
                                    title="Duplicar produto"
                                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-stone-900 font-medium bg-[#FAF7F5] hover:bg-stone-100 px-2.5 py-2 rounded-xl border border-stone-200/80 transition-colors cursor-pointer"
                                  >
                                    <IconeDuplicar />
                                    <span className="hidden xl:inline">Duplicar</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => iniciarEdicao(item, false)}
                                    className="inline-flex items-center gap-1 text-xs text-stone-800 hover:bg-stone-900 hover:text-white font-medium bg-white px-3 py-2 rounded-xl border border-stone-200/90 transition-colors cursor-pointer"
                                  >
                                    <IconeEditar />
                                    <span>Editar</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmandoDeleteId(confirmandoEste ? null : item.id)
                                    }
                                    aria-label={`Excluir ${item.nome}`}
                                    className="inline-flex items-center justify-center text-rose-600 hover:bg-rose-600 hover:text-white bg-rose-50 p-2 rounded-xl border border-rose-200/70 transition-colors cursor-pointer"
                                  >
                                    <IconeLixeira />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Linha de Confirmação Inline de Exclusão */}
                            {confirmandoEste && (
                              <tr className="bg-rose-50/70">
                                <td colSpan="4" className="px-4 py-3">
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                    <p className="text-xs text-rose-900">
                                      Remover permanentemente <strong>{item.nome}</strong>, suas variações e fotos do Storage?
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
                                        disabled={deletandoId === item.id}
                                        onClick={() => handleDeletar(item.id)}
                                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
                                      >
                                        {deletandoId === item.id ? 'Removendo...' : 'Confirmar exclusão'}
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
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* ABA 2: CADASTRO / EDIÇÃO */}
        {/* ================================================================= */}
        {abaAtual === 'cadastro' && (
          <div className="max-w-4xl mx-auto animate-fade-in">
            <div className="bg-white border border-stone-200/75 p-5 sm:p-7 md:p-8 rounded-3xl shadow-2xs">
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-100 pb-4 mb-6">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="font-serif text-xl md:text-2xl text-stone-900">
                    {editandoId ? 'Editar Produto' : 'Registrar Novo Produto'}
                  </h2>
                  {editandoId && (
                    <span className="bg-[#FAF7F5] text-stone-500 font-mono text-xs px-3 py-1 rounded-lg border border-stone-200/80">
                      {formatarCodigoRef(editandoId)}
                    </span>
                  )}
                </div>

                {(editandoId || nome.includes('(Cópia)')) && (
                  <button
                    type="button"
                    onClick={cancelarEdicao}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold uppercase tracking-wider bg-rose-50 px-3.5 py-1.5 rounded-xl border border-rose-200/70"
                  >
                    Cancelar
                  </button>
                )}
              </div>

              {erroFormulario && (
                <div
                  role="alert"
                  className="mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs flex items-start gap-2.5"
                >
                  <IconeAlerta className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{erroFormulario}</span>
                </div>
              )}

              <form onSubmit={handleCadastrar} className="space-y-6">
                {/* BLOCO 1: INFORMAÇÕES BÁSICAS E FOTOS */}
                <section className="p-5 bg-[#FAF7F5]/70 border border-stone-200/70 rounded-2xl space-y-5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500 border-b border-stone-200/70 pb-2.5">
                    1. Informações Básicas e Galeria
                  </h3>

                  <div>
                    <label
                      htmlFor="est-nome"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                    >
                      Nome do Modelo
                    </label>
                    <input
                      id="est-nome"
                      type="text"
                      placeholder="Ex: Pijama Americano Cetim"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark focus:ring-2 focus:ring-lua-rose-dark/15"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="est-varejo"
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                      >
                        Preço Varejo Base (R$)
                      </label>
                      <input
                        id="est-varejo"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="0,00"
                        value={precoVarejo}
                        onChange={(e) => setPrecoVarejo(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 tabular-nums focus:outline-none focus:border-lua-rose-dark"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="est-atacado"
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                      >
                        Preço Atacado (R$ • Opcional)
                      </label>
                      <input
                        id="est-atacado"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0,00"
                        value={precoAtacado}
                        onChange={(e) => setPrecoAtacado(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 tabular-nums focus:outline-none focus:border-lua-rose-dark"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label
                          htmlFor="est-categoria"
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
                        id="est-categoria"
                        value={categoria}
                        onChange={(e) => setCategoria(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark"
                        required
                      >
                        {categorias.length === 0 && <option value="">Carregando...</option>}
                        {categorias.map((cat) => (
                          <option key={cat.id} value={cat.nome}>
                            {cat.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="est-tag"
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                      >
                        Tag Vitrine (Opcional)
                      </label>
                      <input
                        id="est-tag"
                        type="text"
                        placeholder="Ex: Mais Vendido, Lançamento"
                        value={tag}
                        onChange={(e) => setTag(e.target.value)}
                        className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 focus:outline-none focus:border-lua-rose-dark"
                      />
                    </div>
                  </div>

                  {/* Fotos Já Salvas */}
                  {fotosExistentes.length > 0 && (
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400 block mb-2">
                        Imagens Salvas (A primeira é a capa da vitrine)
                      </span>
                      <div className="flex flex-wrap gap-3 p-3 bg-white border border-stone-200/80 rounded-xl">
                        {fotosExistentes.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className={`relative w-20 h-24 rounded-xl overflow-hidden group ${
                              idx === 0 ? 'ring-2 ring-lua-rose-dark' : 'border border-stone-200'
                            }`}
                          >
                            <img src={url} alt={`Foto ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                            {idx === 0 && (
                              <span className="absolute top-0 left-0 bg-lua-rose-dark text-white text-[9px] font-semibold uppercase px-2 py-0.5 rounded-br-lg z-10">
                                Capa
                              </span>
                            )}
                            <div className="absolute inset-0 bg-stone-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 z-20">
                              {idx !== 0 && (
                                <button
                                  type="button"
                                  onClick={() => tornarCapa(idx)}
                                  className="text-[9px] uppercase tracking-wider bg-white text-stone-900 px-2 py-1 rounded-md font-semibold w-14"
                                >
                                  Capa
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removerFotoExistente(idx)}
                                className="text-[9px] uppercase tracking-wider bg-rose-600 text-white px-2 py-1 rounded-md font-semibold w-14"
                              >
                                Excluir
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Upload de Novas Fotos com Pré-visualização */}
                  <div>
                    <label
                      htmlFor="input-foto"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                    >
                      {fotosExistentes.length > 0
                        ? `Adicionar Novas Fotos (máx. ${MAX_FOTOS_PRODUTO} no total • WebP automático)`
                        : `Fotos do Produto (máx. ${MAX_FOTOS_PRODUTO} • WebP automático)`}
                    </label>
                    <input
                      ref={fileInputRef}
                      id="input-foto"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSelecionarFotos}
                      className="w-full text-xs bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-stone-100 file:text-stone-700 hover:file:bg-stone-200 transition-all cursor-pointer"
                    />

                    {previewsNovasFotos.length > 0 && (
                      <div className="flex flex-wrap gap-2.5 mt-3">
                        {previewsNovasFotos.map((prev, idx) => (
                          <div
                            key={prev.url}
                            className="relative w-16 h-20 rounded-xl overflow-hidden border border-emerald-300 bg-white"
                          >
                            <img src={prev.url} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              aria-label="Remover foto selecionada"
                              onClick={() => removerNovaFoto(idx)}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-stone-900/80 text-white flex items-center justify-center text-[10px]"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* BLOCO 2: GRADE DE VARIAÇÕES E ESTOQUE */}
                <section className="p-5 border border-lua-rose-dark/25 bg-[#FAF7F5] rounded-2xl space-y-5">
                  <div className="border-b border-stone-200/80 pb-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-lua-rose-dark">
                      2. Grade de Variações e Estoque
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      Para repor estoque, digite a <strong>mesma cor</strong> e a quantidade nova (ela será somada).
                    </p>
                  </div>

                  <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/75 space-y-4">
                    <div>
                      <label
                        htmlFor="est-cor"
                        className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-1.5"
                      >
                        Cor da Peça
                      </label>
                      <input
                        id="est-cor"
                        type="text"
                        placeholder="Ex: Rosé, Azul Marinho, Off-White..."
                        value={novaCor}
                        onChange={(e) => setNovaCor(e.target.value)}
                        className="w-full md:w-1/2 bg-[#FAF7F5] border border-stone-200/80 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 focus:bg-white focus:outline-none focus:border-lua-rose-dark"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 block mb-2">
                        Quantidades e Acréscimos por Tamanho
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {TAMANHOS_GRADE.map((tam) => (
                          <div
                            key={tam}
                            className="bg-[#FAF7F5] border border-stone-200/80 rounded-xl p-3 flex flex-col items-center"
                          >
                            <span className="font-semibold text-stone-900 text-sm mb-2">{tam}</span>
                            <div className="w-full space-y-2">
                              <div>
                                <span className="text-[9px] uppercase tracking-wider text-stone-400 block mb-0.5 text-center">
                                  Qtd.
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="0"
                                  value={grade[tam].qtd}
                                  onChange={(e) => handleGradeChange(tam, 'qtd', e.target.value)}
                                  className="w-full bg-white border border-stone-200 rounded-lg text-center text-sm py-1.5 tabular-nums focus:border-lua-rose-dark focus:outline-none"
                                />
                              </div>
                              <div>
                                <span className="text-[9px] uppercase tracking-wider text-stone-400 block mb-0.5 text-center">
                                  Acréscimo R$
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="+ 0,00"
                                  value={grade[tam].acrescimo}
                                  onChange={(e) => handleGradeChange(tam, 'acrescimo', e.target.value)}
                                  className="w-full bg-white border border-stone-200 rounded-lg text-center text-xs py-1.5 text-emerald-700 tabular-nums focus:border-emerald-500 focus:outline-none placeholder:text-stone-300"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={adicionarGradeDaCor}
                      className="w-full bg-stone-900 hover:bg-lua-rose-dark text-white py-3 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                    >
                      Adicionar Grade / Somar Estoque
                    </button>
                  </div>

                  {/* Lista Final de Variações (com ajuste direto de quantidade) */}
                  {variacoesInput.length > 0 && (
                    <div className="bg-white border border-stone-200/75 rounded-2xl p-4">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 mb-3 border-b border-stone-100 pb-2">
                        Estoque Final ({variacoesInput.reduce((acc, v) => acc + (Number(v.quantidade) || 0), 0)} peças)
                      </h4>
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {variacoesInput.map((v) => (
                          <div
                            key={v.id_local}
                            className="flex flex-wrap justify-between items-center gap-3 bg-[#FAF7F5] px-4 py-2.5 rounded-xl border border-stone-200/60 text-sm"
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-stone-800">{v.cor}</span>
                              <span className="text-stone-300">•</span>
                              <span className="text-xs font-semibold bg-white border border-stone-200 px-2 py-0.5 rounded-md text-stone-700">
                                {v.tamanho}
                              </span>
                              {Number(v.preco_adicional) > 0 && (
                                <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                                  +{formatarMoeda(v.preco_adicional)}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2.5">
                              <div className="inline-flex items-center border border-stone-200 rounded-lg bg-white">
                                <button
                                  type="button"
                                  aria-label="Diminuir estoque"
                                  onClick={() => ajustarQuantidadeVariacao(v.id_local, Number(v.quantidade) - 1)}
                                  className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-stone-900"
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min="0"
                                  aria-label={`Quantidade ${v.cor} ${v.tamanho}`}
                                  value={v.quantidade}
                                  onChange={(e) => ajustarQuantidadeVariacao(v.id_local, e.target.value)}
                                  className="w-12 text-center text-xs font-semibold text-stone-800 tabular-nums focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label="Aumentar estoque"
                                  onClick={() => ajustarQuantidadeVariacao(v.id_local, Number(v.quantidade) + 1)}
                                  className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-stone-900"
                                >
                                  +
                                </button>
                              </div>

                              <button
                                type="button"
                                aria-label={`Remover variação ${v.cor} ${v.tamanho}`}
                                onClick={() => removerVariacao(v.id_local)}
                                className="text-rose-500 hover:bg-rose-600 hover:text-white bg-rose-50 w-7 h-7 rounded-lg flex items-center justify-center transition-colors border border-rose-200/70"
                              >
                                <IconeLixeira className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* Ações Finais */}
                <div className="pt-2 flex gap-3">
                  {(editandoId || nome.includes('(Cópia)')) && (
                    <button
                      type="button"
                      onClick={cancelarEdicao}
                      className="w-1/3 bg-[#FAF7F5] hover:bg-stone-100 text-stone-700 border border-stone-200 py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
                    >
                      Cancelar
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={salvando}
                    className={`${
                      editandoId || nome.includes('(Cópia)') ? 'w-2/3' : 'w-full'
                    } bg-stone-900 hover:bg-lua-rose-dark text-white py-3.5 rounded-xl text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-sm disabled:opacity-60`}
                  >
                    {salvando
                      ? 'Comprimindo e salvando...'
                      : editandoId
                      ? 'Concluir Edição'
                      : 'Cadastrar Produto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}