import { EFEITOS_PERSONALIZADOS } from './constantes.js';

const PALAVRAS_BLOQUEADAS = [
  'idiota',
  'imbecil',
  'burro',
  'estupido',
  'estupida',
  'otario',
  'otaria',
  'babaca',
  'lixo',
  'merda',
  'porra',
  'caralho',
  'fdp',
  'puta',
  'desgraca',
  'desgracado',
  'inferno',
  'maldito',
  'maldita',
  'matar',
  'morte',
  'morrer',
  'assassinar',
  'violencia',
  'bater',
  'agredir',
  'soco',
  'chute',
  'arma',
  'faca',
  'tiro',
  'sangue',
  'droga',
  'alcool',
  'cerveja',
  'cigarro',
  'odio',
  'racismo',
  'preconceito',
  'perigo',
  'fogo',
  'queimar',
  'cortar',
  'pular janela',
  'beber',
  'roubar',
  'xingar',
  'palavrao',
];

const PADROES_INSEGUROS = [
  /<[^>]*>/i,
  /javascript:/i,
  /on\w+\s*=/i,
  /https?:\/\//i,
  /script/i,
];

/**
 * Escapa caracteres HTML especiais para exibição segura no DOM.
 * @param {string} texto
 * @returns {string}
 */
export function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normaliza acentos e caixa para checagem de moderação.
 * @param {string} texto
 * @returns {string}
 */
export function normalizarTextoModeracao(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Revisa qualquer texto inserido pelo jogador (nome ou regra personalizada).
 * @param {string} texto
 * @param {{ minimo?: number, maximo?: number, rotulo?: string }} [opcoes]
 * @returns {{ aprovado: boolean, motivo: string, textoLimpo: string }}
 */
export function revisarTextoSeguro(texto, opcoes = {}) {
  const minimo = opcoes.minimo ?? 2;
  const maximo = opcoes.maximo ?? 80;
  const rotulo = opcoes.rotulo ?? 'Texto';
  const bruto = String(texto ?? '').trim();

  if (!bruto) {
    return {
      aprovado: false,
      motivo: `${rotulo} não pode ficar em branco.`,
      textoLimpo: '',
    };
  }

  for (const padrao of PADROES_INSEGUROS) {
    if (padrao.test(bruto)) {
      return {
        aprovado: false,
        motivo: `${rotulo} contém código, link ou símbolo não permitido.`,
        textoLimpo: '',
      };
    }
  }

  if (bruto.length < minimo) {
    return {
      aprovado: false,
      motivo: `${rotulo} precisa ter pelo menos ${minimo} caracteres.`,
      textoLimpo: '',
    };
  }

  if (bruto.length > maximo) {
    return {
      aprovado: false,
      motivo: `${rotulo} deve ter no máximo ${maximo} caracteres.`,
      textoLimpo: '',
    };
  }

  const normalizado = normalizarTextoModeracao(bruto);
  const palavras = normalizado.split(' ');

  for (const termo of PALAVRAS_BLOQUEADAS) {
    if (termo.includes(' ')) {
      if (normalizado.includes(termo)) {
        return {
          aprovado: false,
          motivo: `${rotulo} contém conteúdo inadequado ou perigoso para a partida.`,
          textoLimpo: '',
        };
      }
    } else if (palavras.includes(termo)) {
      return {
        aprovado: false,
        motivo: `${rotulo} contém palavra inadequada ou ofensiva ("${termo}").`,
        textoLimpo: '',
      };
    }
  }

  // Evita repetição excessiva de caracteres tipo "aaaaaaa"
  if (/(.)\1{5,}/.test(normalizado.replace(/\s/g, ''))) {
    return {
      aprovado: false,
      motivo: `${rotulo} parece conter letras repetidas demais. Escreva uma frase clara.`,
      textoLimpo: '',
    };
  }

  return {
    aprovado: true,
    motivo: 'Conteúdo revisado e aprovado para crianças e famílias.',
    textoLimpo: bruto.replace(/\s+/g, ' '),
  };
}

/**
 * Valida e revisa uma regra completa de casa personalizada antes de entrar no tabuleiro.
 * @param {{ nome: string, descricao: string, efeito: string, autor?: string }} regra
 * @returns {{ aprovado: boolean, erros: string[], regraLimpa: null | { id: string, nome: string, descricao: string, efeito: string, autor: string, revisadaEm: string } }}
 */
export function revisarRegraPersonalizada(regra) {
  const erros = [];

  const revNome = revisarTextoSeguro(regra?.nome, {
    minimo: 3,
    maximo: 32,
    rotulo: 'O nome da casa',
  });
  if (!revNome.aprovado) erros.push(revNome.motivo);

  const revDesc = revisarTextoSeguro(regra?.descricao, {
    minimo: 6,
    maximo: 110,
    rotulo: 'A descrição',
  });
  if (!revDesc.aprovado) erros.push(revDesc.motivo);

  const efeitoValido = EFEITOS_PERSONALIZADOS.some((e) => e.id === regra?.efeito);
  if (!efeitoValido) {
    erros.push('Selecione um efeito válido para a casa personalizada.');
  }

  let autorLimpo = 'Grupo';
  if (regra?.autor && String(regra.autor).trim()) {
    const revAutor = revisarTextoSeguro(regra.autor, {
      minimo: 2,
      maximo: 20,
      rotulo: 'O nome do criador',
    });
    if (!revAutor.aprovado) {
      erros.push(revAutor.motivo);
    } else {
      autorLimpo = revAutor.textoLimpo;
    }
  }

  if (erros.length > 0) {
    return { aprovado: false, erros, regraLimpa: null };
  }

  return {
    aprovado: true,
    erros: [],
    regraLimpa: {
      id: `regra_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      nome: revNome.textoLimpo,
      descricao: revDesc.textoLimpo,
      efeito: regra.efeito,
      autor: autorLimpo,
      revisadaEm: new Date().toISOString(),
    },
  };
}
