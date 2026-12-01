import {
  CASAS_FIXAS_BASE,
  EFEITOS_PERSONALIZADOS,
  TOTAL_CASAS_TABULEIRO,
} from './constantes.js';

/**
 * Constrói o tabuleiro de 28 casas integrando as casas fixas e as regras personalizadas aprovadas.
 * @param {Array<{ id: string, nome: string, descricao: string, efeito: string, autor: string }>} regrasPersonalizadas
 */
export function construirTabuleiro(regrasPersonalizadas = []) {
  const indicesPersonalizados = CASAS_FIXAS_BASE
    .filter((c) => c.tipo === 'personalizada')
    .map((c) => c.indice);

  // Caso haja mais de 6 regras personalizadas, também substitui casas neutras extras (exceto início e final)
  const indicesExtras = [2, 7, 18, 22];
  const todosSlots = [...indicesPersonalizados, ...indicesExtras];

  return CASAS_FIXAS_BASE.map((casaBase) => {
    const posSlot = todosSlots.indexOf(casaBase.indice);
    if (posSlot !== -1 && regrasPersonalizadas[posSlot]) {
      const regra = regrasPersonalizadas[posSlot];
      const defEfeito = EFEITOS_PERSONALIZADOS.find((e) => e.id === regra.efeito);
      return {
        ...casaBase,
        tipo: 'personalizada',
        titulo: regra.nome,
        descricao: regra.descricao,
        efeitoPersonalizado: regra.efeito,
        autorRegra: regra.autor,
        resumoEfeito: defEfeito ? defEfeito.nome : 'Efeito especial',
        personalizadaAtiva: true,
      };
    }

    return {
      ...casaBase,
      efeitoPersonalizado: casaBase.tipo === 'personalizada' ? 'ganhar_pontos' : null,
      autorRegra: null,
      resumoEfeito: null,
      personalizadaAtiva: false,
    };
  });
}

/**
 * Calcula a meta coletiva de presentes proporcional à quantidade de jogadores.
 * @param {number} numJogadores
 * @returns {number}
 */
export function calcularMetaPresentes(numJogadores) {
  const qtd = Math.max(1, numJogadores);
  return Math.max(6, Math.min(18, qtd * 2 + 2));
}

/**
 * Cria o estado inicial completo de uma nova partida.
 * @param {Array<{ id?: string, nome: string, personagem: string, cor: string, acessorio: string }>} jogadoresConfig
 * @param {Array<{ id: string, nome: string, descricao: string, efeito: string, autor: string }>} regrasPersonalizadas
 */
export function criarEstadoInicialPartida(jogadoresConfig, regrasPersonalizadas = []) {
  const tabuleiro = construirTabuleiro(regrasPersonalizadas);
  const jogadores = jogadoresConfig.map((j, idx) => ({
    id: j.id || `jogador_${idx + 1}`,
    nome: j.nome,
    personagem: j.personagem,
    cor: j.cor,
    acessorio: j.acessorio,
    posicao: 0,
    estrelas: 0,
    presentesResgatados: 0,
    rodadasPerdidas: 0,
    chegouAoTreno: false,
    turnosJogados: 0,
  }));

  return {
    versao: 1,
    fase: 'playing', // 'playing' | 'final_challenge' | 'victory'
    jogadores,
    indiceJogadorAtual: 0,
    rodadaAtual: 1,
    ultimoDado: 6,
    presentesColetivos: 0,
    metaPresentes: calcularMetaPresentes(jogadores.length),
    tabuleiro,
    regrasPersonalizadas: [...regrasPersonalizadas],
    ultimasCartasIds: [],
    etapaDesafioFinal: 0,
    historico: [
      {
        id: `log_inicio_${Date.now()}`,
        rodada: 1,
        tipo: 'sistema',
        mensagem: `A missão começou com ${jogadores.length} ajudante(s)! Meta: recuperar ${calcularMetaPresentes(jogadores.length)} presentes.`,
      },
    ],
    criadoEm: new Date().toISOString(),
  };
}

/**
 * Calcula a nova posição respeitando os limites do tabuleiro (0 a 27).
 * @param {number} posicaoAtual
 * @param {number} deslocamento
 * @returns {number}
 */
export function calcularNovaPosicao(posicaoAtual, deslocamento) {
  return Math.max(0, Math.min(TOTAL_CASAS_TABULEIRO - 1, posicaoAtual + deslocamento));
}

/**
 * Aplica pontos com piso mínimo em 0 (ninguém fica negativo nem é eliminado).
 * @param {number} estrelasAtuais
 * @param {number} delta
 * @returns {number}
 */
export function calcularEstrelas(estrelasAtuais, delta) {
  return Math.max(0, estrelasAtuais + delta);
}

/**
 * Avança o índice para o próximo jogador ativo. Se o próximo tiver rodada perdida,
 * consome a pausa e passa adiante, garantindo que nunca haja travamento infinito.
 * @param {object} estado
 * @returns {{ proximoIndice: number, novaRodada: number, pulos: Array<{ nome: string }> }}
 */
export function avancarParaProximoTurno(estado) {
  const total = estado.jogadores.length;
  let indice = estado.indiceJogadorAtual;
  let rodada = estado.rodadaAtual;
  const pulos = [];

  for (let tentativas = 0; tentativas < total; tentativas++) {
    indice = (indice + 1) % total;
    if (indice === 0) {
      rodada += 1;
    }

    const candidato = estado.jogadores[indice];
    if (candidato.rodadasPerdidas > 0) {
      candidato.rodadasPerdidas -= 1;
      pulos.push({ nome: candidato.nome });
      // Se todos os jogadores estiverem em pausa ao mesmo tempo, libera o último para evitar loop
      if (tentativas === total - 1) {
        return { proximoIndice: indice, novaRodada: rodada, pulos };
      }
      continue;
    }
    return { proximoIndice: indice, novaRodada: rodada, pulos };
  }

  return { proximoIndice: 0, novaRodada: rodada, pulos };
}

/**
 * Avalia o efeito automático de uma casa comum ou personalizada.
 * @param {object} casa
 * @returns {{ acao: string, deltaCasas: number, deltaEstrelas: number, deltaPresentes: number, perderRodada: number, mensagem: string }}
 */
export function obterEfeitoCasa(casa) {
  if (!casa) {
    return {
      acao: 'nada',
      deltaCasas: 0,
      deltaEstrelas: 0,
      deltaPresentes: 0,
      perderRodada: 0,
      mensagem: 'Casa tranquila na neve.',
    };
  }

  if (casa.tipo === 'personalizada') {
    if (!casa.personalizadaAtiva) {
      return {
        acao: 'pontos',
        deltaCasas: 0,
        deltaEstrelas: 15,
        deltaPresentes: 0,
        perderRodada: 0,
        mensagem: `${casa.titulo}: espaço livre da comunidade! Você ganhou +15 Estrelas.`,
      };
    }

    switch (casa.efeitoPersonalizado) {
      case 'avancar_1':
        return { acao: 'mover', deltaCasas: 1, deltaEstrelas: 10, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: avançou 1 casa e ganhou +10 Estrelas!` };
      case 'avancar_2':
        return { acao: 'mover', deltaCasas: 2, deltaEstrelas: 10, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: avançou 2 casas e ganhou +10 Estrelas!` };
      case 'avancar_3':
        return { acao: 'mover', deltaCasas: 3, deltaEstrelas: 15, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: avançou 3 casas e ganhou +15 Estrelas!` };
      case 'voltar_1':
        return { acao: 'mover', deltaCasas: -1, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: voltou 1 casa!` };
      case 'voltar_2':
        return { acao: 'mover', deltaCasas: -2, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: voltou 2 casas!` };
      case 'ganhar_presente':
        return { acao: 'presente', deltaCasas: 0, deltaEstrelas: 20, deltaPresentes: 1, perderRodada: 0, mensagem: `${casa.titulo}: recuperou +1 Presente e ganhou +20 Estrelas!` };
      case 'ganhar_pontos':
        return { acao: 'pontos', deltaCasas: 0, deltaEstrelas: 25, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: ganhou +25 Estrelas Mágicas!` };
      case 'perder_rodada':
        return { acao: 'pausa', deltaCasas: 0, deltaEstrelas: 5, deltaPresentes: 0, perderRodada: 1, mensagem: `${casa.titulo}: descansa 1 rodada (+5 Estrelas de consolo).` };
      case 'comprar_carta':
        return { acao: 'carta', deltaCasas: 0, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: hora de puxar uma Carta Natalina!` };
      default:
        return { acao: 'pontos', deltaCasas: 0, deltaEstrelas: 15, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: ganhou +15 Estrelas!` };
    }
  }

  switch (casa.tipo) {
    case 'inicio':
      return { acao: 'pontos', deltaCasas: 0, deltaEstrelas: 10, deltaPresentes: 0, perderRodada: 0, mensagem: 'De volta ao Portal da Vila! +10 Estrelas de boas-vindas.' };
    case 'presente': {
      const qtd = casa.quantidadePresentes || 1;
      const estrelas = qtd > 1 ? 20 : 15;
      return {
        acao: 'presente',
        deltaCasas: 0,
        deltaEstrelas: estrelas,
        deltaPresentes: qtd,
        perderRodada: 0,
        mensagem: `${casa.titulo}: +${qtd} Presente(s) recuperado(s) e +${estrelas} Estrelas!`,
      };
    }
    case 'avancar':
      return { acao: 'mover', deltaCasas: 2, deltaEstrelas: 10, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: impulso natalino! Avançou +2 casas.` };
    case 'voltar':
      return { acao: 'mover', deltaCasas: -2, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: escorregou e voltou 2 casas.` };
    case 'perder_rodada':
      return { acao: 'pausa', deltaCasas: 0, deltaEstrelas: 5, deltaPresentes: 0, perderRodada: 1, mensagem: `${casa.titulo}: pausa quentinha de 1 rodada (+5 Estrelas).` };
    case 'carta':
      return { acao: 'carta', deltaCasas: 0, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: puxou uma Carta Natalina!` };
    case 'desafio':
      return { acao: 'desafio_casa', deltaCasas: 0, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: `${casa.titulo}: cumpra o desafio para ganhar presentes!` };
    case 'final':
      return { acao: 'final', deltaCasas: 0, deltaEstrelas: 30, deltaPresentes: 0, perderRodada: 0, mensagem: 'Chegou ao Trenó Real!' };
    default:
      return { acao: 'nada', deltaCasas: 0, deltaEstrelas: 0, deltaPresentes: 0, perderRodada: 0, mensagem: 'Casa segura.' };
  }
}

/**
 * Verifica se a condição para iniciar o Desafio Final foi atingida.
 * @param {object} estado
 * @returns {boolean}
 */
export function podeIniciarDesafioFinal(estado) {
  const alguemNoTreno = estado.jogadores.some((j) => j.posicao >= TOTAL_CASAS_TABULEIRO - 1 || j.chegouAoTreno);
  return alguemNoTreno && estado.presentesColetivos >= estado.metaPresentes;
}

/**
 * Gera a classificação final comemorativa (ninguém é eliminado; todos recebem um título especial).
 * @param {Array<object>} jogadores
 */
export function gerarPodioFinal(jogadores) {
  const ordenados = [...jogadores].sort((a, b) => {
    if (b.estrelas !== a.estrelas) return b.estrelas - a.estrelas;
    if (b.presentesResgatados !== a.presentesResgatados) return b.presentesResgatados - a.presentesResgatados;
    return b.posicao - a.posicao;
  });

  const titulos = [
    'Estrela-Guia do Natal',
    'Mestre dos Presentes',
    'Guardião do Trenó',
    'Herói da Oficina',
    'Espírito Natalino',
  ];

  return ordenados.map((j, idx) => ({
    ...j,
    colocacao: idx + 1,
    tituloEspecial: titulos[idx] || 'Ajudante Honorário do Noel',
  }));
}
