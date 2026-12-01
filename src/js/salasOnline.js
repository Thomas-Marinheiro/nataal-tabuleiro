import {
  ACESSORIOS,
  CORES_TRAJE,
  ETAPAS_DESAFIO_FINAL,
  MAXIMO_JOGADORES,
  NOMES_PADRAO,
  PERSONAGENS,
} from './constantes.js';
import { sortearCarta } from './cartas.js';
import { revisarRegraPersonalizada, revisarTextoSeguro } from './moderacao.js';
import {
  avancarParaProximoTurno,
  calcularEstrelas,
  calcularNovaPosicao,
  criarEstadoInicialPartida,
  obterEfeitoCasa,
  podeIniciarDesafioFinal,
} from './regrasJogo.js';

const ALFABETO_SALA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const DESAFIOS_DE_CASA = [
  {
    titulo: 'Lanterna Mágica da Vila',
    pergunta: 'Qual destas especiarias é famosa no aroma dos biscoitos de Natal?',
    opcoes: [
      { texto: 'Canela e Gengibre', correta: true },
      { texto: 'Pimenta-malagueta', correta: false },
      { texto: 'Alho assado', correta: false },
    ],
  },
  {
    titulo: 'Engrenagem da Oficina',
    pergunta: 'Se uma caixa guarda 4 carrinhos e temos 3 caixas iguais, quantos carrinhos vão para o trenó?',
    opcoes: [
      { texto: '10 carrinhos', correta: false },
      { texto: '12 carrinhos', correta: true },
      { texto: '14 carrinhos', correta: false },
    ],
  },
  {
    titulo: 'Portão das Renas',
    pergunta: 'Como se chama o veículo mágico voador que o Papai Noel usa para entregar presentes?',
    opcoes: [
      { texto: 'Submarino Polar', correta: false },
      { texto: 'Trenó', correta: true },
      { texto: 'Patinete de Gelo', correta: false },
    ],
  },
];

function randomIntSeguro(min, max) {
  const intervalo = max - min;
  const buf = new Uint32Array(1);
  const limite = Math.floor(0x100000000 / intervalo) * intervalo;
  let valor = 0;
  do {
    globalThis.crypto.getRandomValues(buf);
    valor = buf[0];
  } while (valor >= limite);
  return min + (valor % intervalo);
}

function randomHexSeguro(bytes) {
  const arr = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizarCodigoSala(codigo) {
  return String(codigo ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
}

export function gerarCodigoSala(salasExistentes = new Map()) {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    let codigo = '';
    for (let i = 0; i < 6; i++) {
      codigo += ALFABETO_SALA[randomIntSeguro(0, ALFABETO_SALA.length)];
    }
    if (!salasExistentes.has(codigo)) {
      return codigo;
    }
  }
  return `N${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function gerarTokenSessao() {
  return randomHexSeguro(24);
}

function criarParticipanteSala(indice, nomeSugerido) {
  return {
    id: `jog_${indice + 1}_${randomHexSeguro(3)}`,
    tokenSessao: gerarTokenSessao(),
    nome: nomeSugerido,
    personagem: PERSONAGENS[indice % PERSONAGENS.length].id,
    cor: CORES_TRAJE[indice % CORES_TRAJE.length].id,
    acessorio: ACESSORIOS[indice % ACESSORIOS.length].id,
    conectado: true,
  };
}

/**
 * Cria uma nova sala online com o anfitrião já posicionado.
 */
export function criarSalaOnline(salasMap, perfilHost = {}) {
  const codigo = gerarCodigoSala(salasMap);
  const revNome = revisarTextoSeguro(perfilHost.nome || NOMES_PADRAO[0], {
    minimo: 2,
    maximo: 18,
    rotulo: 'Nome',
  });
  const nomeHost = revNome.aprovado ? revNome.textoLimpo : NOMES_PADRAO[0];
  const host = criarParticipanteSala(0, nomeHost);

  if (PERSONAGENS.some((p) => p.id === perfilHost.personagem)) host.personagem = perfilHost.personagem;
  if (CORES_TRAJE.some((c) => c.id === perfilHost.cor)) host.cor = perfilHost.cor;
  if (ACESSORIOS.some((a) => a.id === perfilHost.acessorio)) host.acessorio = perfilHost.acessorio;

  const sala = {
    codigo,
    status: 'lobby', // 'lobby' | 'playing' | 'victory'
    hostJogadorId: host.id,
    participantes: [host],
    regrasPersonalizadas: [],
    estadoPartida: null,
    pendenciaAtual: null,
    ultimaJogada: null,
    atualizadaEm: Date.now(),
  };

  salasMap.set(codigo, sala);
  return { sala, participante: host };
}

/**
 * Adiciona um convidado a uma sala existente (ou reconecta se enviar token válido).
 */
export function entrarNaSalaOnline(sala, dadosEntrada = {}) {
  if (!sala) {
    return { ok: false, erro: 'Sala não encontrada. Verifique o código ou peça um novo link.' };
  }

  // Reconexão idempotente via token em memória
  if (dadosEntrada.tokenSessao) {
    const existente = sala.participantes.find((p) => p.tokenSessao === dadosEntrada.tokenSessao);
    if (existente) {
      existente.conectado = true;
      sala.atualizadaEm = Date.now();
      return { ok: true, participante: existente, reconectado: true };
    }
  }

  if (sala.status !== 'lobby') {
    return { ok: false, erro: 'Esta partida já começou. Peça ao anfitrião para criar ou reiniciar a sala.' };
  }

  if (sala.participantes.length >= MAXIMO_JOGADORES) {
    return { ok: false, erro: `A sala atingiu o limite máximo de ${MAXIMO_JOGADORES} participantes.` };
  }

  const idx = sala.participantes.length;
  const revNome = revisarTextoSeguro(dadosEntrada.nome || NOMES_PADRAO[idx] || `Ajudante ${idx + 1}`, {
    minimo: 2,
    maximo: 18,
    rotulo: 'Nome',
  });
  const nome = revNome.aprovado ? revNome.textoLimpo : NOMES_PADRAO[idx] || `Ajudante ${idx + 1}`;
  const novo = criarParticipanteSala(idx, nome);

  if (PERSONAGENS.some((p) => p.id === dadosEntrada.personagem)) novo.personagem = dadosEntrada.personagem;
  if (CORES_TRAJE.some((c) => c.id === dadosEntrada.cor)) novo.cor = dadosEntrada.cor;
  if (ACESSORIOS.some((a) => a.id === dadosEntrada.acessorio)) novo.acessorio = dadosEntrada.acessorio;

  sala.participantes.push(novo);
  sala.atualizadaEm = Date.now();
  return { ok: true, participante: novo, reconectado: false };
}

export function atualizarPerfilNaSala(sala, jogadorId, perfil) {
  if (!sala || sala.status !== 'lobby') {
    return { ok: false, erro: 'Só é possível alterar o personagem antes da partida começar.' };
  }
  const participante = sala.participantes.find((p) => p.id === jogadorId);
  if (!participante) {
    return { ok: false, erro: 'Participante não encontrado na sala.' };
  }

  if (perfil.nome !== undefined) {
    const rev = revisarTextoSeguro(perfil.nome, { minimo: 2, maximo: 18, rotulo: 'O nome' });
    if (!rev.aprovado) {
      return { ok: false, erro: rev.motivo };
    }
    participante.nome = rev.textoLimpo;
  }
  if (perfil.personagem && PERSONAGENS.some((p) => p.id === perfil.personagem)) {
    participante.personagem = perfil.personagem;
  }
  if (perfil.cor && CORES_TRAJE.some((c) => c.id === perfil.cor)) {
    participante.cor = perfil.cor;
  }
  if (perfil.acessorio && ACESSORIOS.some((a) => a.id === perfil.acessorio)) {
    participante.acessorio = perfil.acessorio;
  }

  sala.atualizadaEm = Date.now();
  return { ok: true };
}

export function adicionarRegraNaSala(sala, jogadorId, dadosRegra) {
  if (!sala || sala.status !== 'lobby') {
    return { ok: false, erro: 'Regras personalizadas só podem ser editadas na sala de espera.' };
  }
  if (sala.regrasPersonalizadas.length >= 10) {
    return { ok: false, erro: 'Limite máximo de 10 regras personalizadas atingido.' };
  }
  const autor = sala.participantes.find((p) => p.id === jogadorId);
  if (!autor) {
    return { ok: false, erro: 'Participante não pertence à sala.' };
  }

  const revisao = revisarRegraPersonalizada({
    nome: dadosRegra?.nome,
    descricao: dadosRegra?.descricao,
    efeito: dadosRegra?.efeito,
    autor: autor.nome,
  });

  if (!revisao.aprovado || !revisao.regraLimpa) {
    return { ok: false, erro: revisao.erros.join(' ') };
  }

  const regraComDono = {
    ...revisao.regraLimpa,
    criadorId: jogadorId,
  };
  sala.regrasPersonalizadas.push(regraComDono);
  sala.atualizadaEm = Date.now();
  return { ok: true, regra: regraComDono };
}

export function removerRegraNaSala(sala, jogadorId, regraId) {
  if (!sala || sala.status !== 'lobby') {
    return { ok: false, erro: 'Não é possível remover regras após iniciar a partida.' };
  }
  const idx = sala.regrasPersonalizadas.findIndex((r) => r.id === regraId);
  if (idx === -1) return { ok: true }; // idempotente

  const regra = sala.regrasPersonalizadas[idx];
  if (regra.criadorId !== jogadorId && sala.hostJogadorId !== jogadorId) {
    return { ok: false, erro: 'Apenas quem criou a regra ou o anfitrião pode removê-la.' };
  }
  sala.regrasPersonalizadas.splice(idx, 1);
  sala.atualizadaEm = Date.now();
  return { ok: true };
}

export function iniciarPartidaSala(sala, jogadorId) {
  if (!sala) return { ok: false, erro: 'Sala não encontrada.' };
  if (sala.hostJogadorId !== jogadorId) {
    return { ok: false, erro: 'Apenas o anfitrião da sala pode iniciar a partida.' };
  }
  if (sala.participantes.length < 1) {
    return { ok: false, erro: 'É necessário pelo menos 1 participante na sala.' };
  }

  sala.estadoPartida = criarEstadoInicialPartida(sala.participantes, sala.regrasPersonalizadas);
  sala.status = 'playing';
  sala.pendenciaAtual = null;
  sala.ultimaJogada = null;
  sala.atualizadaEm = Date.now();
  return { ok: true };
}

export function reiniciarPartidaSala(sala, jogadorId) {
  if (!sala) return { ok: false, erro: 'Sala não encontrada.' };
  if (sala.hostJogadorId !== jogadorId) {
    return { ok: false, erro: 'Apenas o anfitrião pode reiniciar a partida.' };
  }
  return iniciarPartidaSala(sala, jogadorId);
}

function registrarLogSala(estado, tipo, mensagem) {
  estado.historico.unshift({
    id: `log_${Date.now()}_${randomHexSeguro(2)}`,
    rodada: estado.rodadaAtual,
    tipo,
    mensagem,
  });
  if (estado.historico.length > 50) {
    estado.historico.length = 50;
  }
}

function concluirTurnoSala(sala, feedback, detalhes = {}) {
  const estado = sala.estadoPartida;
  const jogAtual = detalhes.jogador || estado.jogadores[estado.indiceJogadorAtual];
  const casaAlvo = detalhes.casa || estado.tabuleiro[jogAtual.posicao];
  const resumoJogada = {
    id: `jog_${Date.now()}_${randomHexSeguro(2)}`,
    origem: detalhes.origem || 'casa',
    jogadorId: jogAtual.id,
    jogadorNome: jogAtual.nome,
    personagem: jogAtual.personagem,
    cor: jogAtual.cor,
    acessorio: jogAtual.acessorio,
    dado: detalhes.dado ?? estado.ultimoDado,
    casaNumero: (casaAlvo?.indice ?? jogAtual.posicao) + 1,
    casaTitulo: casaAlvo?.titulo || '',
    casaTipo: casaAlvo?.tipo || 'inicio',
    chips: Array.isArray(detalhes.chips) ? detalhes.chips : [],
    feedback,
  };

  if (podeIniciarDesafioFinal(estado)) {
    estado.fase = 'final_challenge';
    sala.pendenciaAtual = {
      tipo: 'final_challenge',
      etapaIdx: estado.etapaDesafioFinal || 0,
      dicaVisivel: false,
    };
    sala.ultimaJogada = resumoJogada;
    sala.atualizadaEm = Date.now();
    return;
  }

  const res = avancarParaProximoTurno(estado);
  estado.indiceJogadorAtual = res.proximoIndice;
  estado.rodadaAtual = res.novaRodada;
  if (res.pulos.length > 0) {
    registrarLogSala(
      estado,
      'pausa',
      `${res.pulos.map((p) => p.nome).join(', ')} aproveitou a pausa na lareira e volta na próxima rodada.`,
    );
  }
  sala.pendenciaAtual = null;
  sala.ultimaJogada = resumoJogada;
  sala.atualizadaEm = Date.now();
}

export function executarRolagemNaSala(sala, jogadorId, dadoForcado = null) {
  if (!sala || sala.status !== 'playing' || !sala.estadoPartida) {
    return { ok: false, erro: 'A partida não está em andamento.' };
  }
  if (sala.pendenciaAtual) {
    return { ok: false, erro: 'Resolva a carta ou desafio atual antes de rolar o dado.' };
  }

  const estado = sala.estadoPartida;
  const jogador = estado.jogadores[estado.indiceJogadorAtual];
  if (!jogador || jogador.id !== jogadorId) {
    return { ok: false, erro: `Agora é a vez de ${jogador?.nome || 'outro jogador'}.` };
  }

  // Jogador já está no trenó ajudando na busca aérea
  if (jogador.chegouAoTreno && estado.presentesColetivos < estado.metaPresentes) {
    estado.presentesColetivos += 1;
    jogador.presentesResgatados += 1;
    jogador.estrelas = calcularEstrelas(jogador.estrelas, 15);
    jogador.turnosJogados += 1;
    registrarLogSala(estado, 'presente', `${jogador.nome} usou o Trenó Real para resgatar +1 Presente.`);
    concluirTurnoSala(
      sala,
      {
        tipo: 'positivo',
        titulo: `${jogador.nome} recuperou +1 Presente do Trenó!`,
        texto: `Mais +15 Estrelas! Faltam ${Math.max(0, estado.metaPresentes - estado.presentesColetivos)} presentes.`,
      },
      {
        origem: 'treno',
        jogador,
        dado: null,
        casa: estado.tabuleiro[jogador.posicao],
        chips: ['+1 Presente', '+15 ★'],
      },
    );
    return { ok: true };
  }

  const dado = dadoForcado ?? randomIntSeguro(1, 7);
  estado.ultimoDado = dado;
  jogador.turnosJogados += 1;
  const posicaoInicial = jogador.posicao;
  jogador.posicao = calcularNovaPosicao(posicaoInicial, dado);
  registrarLogSala(estado, 'dado', `${jogador.nome} rolou ${dado} no dado.`);

  const casa = estado.tabuleiro[jogador.posicao];
  const efeito = obterEfeitoCasa(casa);

  if (efeito.acao === 'carta') {
    const carta = sortearCarta(estado.ultimasCartasIds);
    estado.ultimasCartasIds = [carta.id, ...estado.ultimasCartasIds].slice(0, 6);
    sala.pendenciaAtual = {
      tipo: 'carta',
      jogadorId: jogador.id,
      carta,
    };
    sala.ultimaJogada = {
      id: `jog_${Date.now()}_${randomHexSeguro(2)}`,
      origem: 'pendente',
      dado,
      jogadorId: jogador.id,
      jogadorNome: jogador.nome,
      personagem: jogador.personagem,
      cor: jogador.cor,
      acessorio: jogador.acessorio,
      casaNumero: casa.indice + 1,
      casaTitulo: casa.titulo,
      casaTipo: casa.tipo,
      chips: [],
      posicaoInicial,
      posicaoFinal: jogador.posicao,
      feedback: {
        tipo: 'neutro',
        titulo: `${jogador.nome} tirou ${dado}!`,
        texto: `${casa.titulo}: puxou uma Carta Natalina.`,
      },
    };
    sala.atualizadaEm = Date.now();
    return { ok: true };
  }

  if (efeito.acao === 'desafio_casa') {
    const desafio = DESAFIOS_DE_CASA[randomIntSeguro(0, DESAFIOS_DE_CASA.length)];
    sala.pendenciaAtual = {
      tipo: 'desafio_casa',
      jogadorId: jogador.id,
      desafio,
    };
    sala.ultimaJogada = {
      id: `jog_${Date.now()}_${randomHexSeguro(2)}`,
      origem: 'pendente',
      dado,
      jogadorId: jogador.id,
      jogadorNome: jogador.nome,
      personagem: jogador.personagem,
      cor: jogador.cor,
      acessorio: jogador.acessorio,
      casaNumero: casa.indice + 1,
      casaTitulo: casa.titulo,
      casaTipo: casa.tipo,
      chips: [],
      posicaoInicial,
      posicaoFinal: jogador.posicao,
      feedback: {
        tipo: 'neutro',
        titulo: `${jogador.nome} tirou ${dado}!`,
        texto: `${casa.titulo}: desafio na casa!`,
      },
    };
    sala.atualizadaEm = Date.now();
    return { ok: true };
  }

  if (efeito.acao === 'final') {
    const chipsFinal = ['+30 ★'];
    if (!jogador.chegouAoTreno) {
      jogador.chegouAoTreno = true;
      jogador.estrelas = calcularEstrelas(jogador.estrelas, 30);
    }
    if (!podeIniciarDesafioFinal(estado)) {
      estado.presentesColetivos += 2;
      jogador.presentesResgatados += 2;
      chipsFinal.unshift('+2 Presentes');
      registrarLogSala(estado, 'final', `${jogador.nome} alcançou o Trenó Real e recuperou +2 Presentes de reserva!`);
    } else {
      registrarLogSala(estado, 'final', `${jogador.nome} chegou ao Trenó Real com todos os presentes!`);
    }
    concluirTurnoSala(
      sala,
      {
        tipo: 'positivo',
        titulo: `${jogador.nome} chegou ao Trenó Real!`,
        texto: chipsFinal.includes('+2 Presentes')
          ? `Ganhou +2 Presentes de reserva e +30 Estrelas!`
          : `Ganhou +30 Estrelas!`,
      },
      { origem: 'treno', jogador, dado, casa, chips: chipsFinal },
    );
    return { ok: true };
  }

  // Efeito automático de casa comum ou personalizada
  const chipsCasa = [];
  if (efeito.deltaPresentes > 0) {
    estado.presentesColetivos += efeito.deltaPresentes;
    jogador.presentesResgatados += efeito.deltaPresentes;
    chipsCasa.push(`+${efeito.deltaPresentes} Presente${efeito.deltaPresentes > 1 ? 's' : ''}`);
  }
  if (efeito.deltaEstrelas !== 0) {
    jogador.estrelas = calcularEstrelas(jogador.estrelas, efeito.deltaEstrelas);
    chipsCasa.push(`${efeito.deltaEstrelas > 0 ? '+' : ''}${efeito.deltaEstrelas} ★`);
  }
  if (efeito.perderRodada > 0) {
    jogador.rodadasPerdidas += efeito.perderRodada;
    chipsCasa.push('Pausa 1 rodada');
  }
  if (efeito.deltaCasas !== 0) {
    jogador.posicao = calcularNovaPosicao(jogador.posicao, efeito.deltaCasas);
    chipsCasa.push(
      efeito.deltaCasas > 0
        ? `Avançou +${efeito.deltaCasas} → Casa ${jogador.posicao + 1}`
        : `Voltou ${Math.abs(efeito.deltaCasas)} → Casa ${jogador.posicao + 1}`,
    );
  }

  registrarLogSala(estado, efeito.deltaPresentes > 0 ? 'presente' : 'casa', `${jogador.nome}: ${efeito.mensagem}`);
  concluirTurnoSala(
    sala,
    {
      tipo: efeito.deltaCasas < 0 || efeito.perderRodada > 0 ? 'atencao' : 'positivo',
      titulo: `${jogador.nome} tirou ${dado} · ${casa.titulo}`,
      texto: efeito.mensagem,
    },
    { origem: 'casa', jogador, dado, casa, chips: chipsCasa },
  );
  return { ok: true };
}

export function resolverCartaNaSala(sala, jogadorId, resposta = {}) {
  if (!sala || !sala.pendenciaAtual || sala.pendenciaAtual.tipo !== 'carta') {
    return { ok: false, erro: 'Nenhuma carta pendente no momento.' };
  }
  const pend = sala.pendenciaAtual;
  if (pend.jogadorId !== jogadorId) {
    return { ok: false, erro: 'Apenas o jogador da vez pode resolver esta carta.' };
  }

  const estado = sala.estadoPartida;
  const jogador = estado.jogadores.find((j) => j.id === jogadorId);
  const carta = pend.carta;
  const casaAtual = estado.tabuleiro[jogador.posicao];

  if (carta.categoria === 'desafio') {
    let venceu = false;
    if (carta.modoGrupo) {
      venceu = Boolean(resposta.venceu);
    } else {
      const idx = Number(resposta.opcaoIdx);
      venceu = Boolean(carta.opcoes?.[idx]?.correta);
    }
    const pacote = venceu ? carta.recompensa : carta.penalidade;
    estado.presentesColetivos += pacote.presentes || 0;
    jogador.presentesResgatados += pacote.presentes || 0;
    jogador.estrelas = calcularEstrelas(jogador.estrelas, pacote.pontos || 0);
    if (pacote.casas) {
      jogador.posicao = calcularNovaPosicao(jogador.posicao, pacote.casas);
    }
    const chips = [];
    if (pacote.presentes) chips.push(`+${pacote.presentes} Presente`);
    if (pacote.pontos) chips.push(`+${pacote.pontos} ★`);
    if (pacote.casas) chips.push(`Avançou +${pacote.casas}`);
    const titulo = venceu ? `Desafio vencido: ${carta.titulo}!` : `Quase lá em "${carta.titulo}"!`;
    registrarLogSala(estado, 'desafio', `${jogador.nome} — ${titulo}`);
    concluirTurnoSala(
      sala,
      {
        tipo: venceu ? 'positivo' : 'neutro',
        titulo,
        texto: venceu
          ? `${jogador.nome} ganhou +${pacote.presentes} Presente e +${pacote.pontos} Estrelas!`
          : `${jogador.nome} recebeu +${pacote.pontos} Estrelas de incentivo.`,
      },
      { origem: 'desafio', jogador, casa: casaAtual, chips },
    );
    return { ok: true };
  }

  const ef = carta.efeito;
  if (carta.categoria === 'coletiva') {
    estado.presentesColetivos += ef.presentes;
    estado.jogadores.forEach((j) => {
      j.estrelas = calcularEstrelas(j.estrelas, ef.pontosPorJogador);
      if (ef.casasTodos) {
        j.posicao = calcularNovaPosicao(j.posicao, ef.casasTodos);
      }
    });
    if (ef.presentes > 0) jogador.presentesResgatados += ef.presentes;
    const chipsCol = [];
    if (ef.presentes > 0) chipsCol.push(`+${ef.presentes} Presentes`);
    if (ef.pontosPorJogador) chipsCol.push(`+${ef.pontosPorJogador} ★ todos`);
    if (ef.casasTodos) chipsCol.push(`Todos +${ef.casasTodos} casa`);
    registrarLogSala(estado, 'coletiva', `${jogador.nome} tirou "${carta.titulo}": equipe inteira ganhou bônus!`);
    concluirTurnoSala(
      sala,
      {
        tipo: 'positivo',
        titulo: carta.titulo,
        texto: `Toda a equipe colaborou! +${ef.presentes} Presentes e +${ef.pontosPorJogador} ★ para todos!`,
      },
      { origem: 'carta', jogador, casa: casaAtual, chips: chipsCol },
    );
    return { ok: true };
  }

  const chipsCarta = [];
  if (ef.presentes > 0) {
    estado.presentesColetivos += ef.presentes;
    jogador.presentesResgatados += ef.presentes;
    chipsCarta.push(`+${ef.presentes} Presente`);
  }
  if (ef.pontos !== 0) {
    jogador.estrelas = calcularEstrelas(jogador.estrelas, ef.pontos);
    chipsCarta.push(`${ef.pontos > 0 ? '+' : ''}${ef.pontos} ★`);
  }
  if (ef.tipo === 'perder_rodada') {
    jogador.rodadasPerdidas += 1;
    chipsCarta.push('Pausa 1 rodada');
  }
  if (ef.casas !== 0) {
    jogador.posicao = calcularNovaPosicao(jogador.posicao, ef.casas);
    chipsCarta.push(ef.casas > 0 ? `Avançou +${ef.casas}` : `Voltou ${Math.abs(ef.casas)}`);
  }
  registrarLogSala(estado, 'carta', `${jogador.nome} usou "${carta.titulo}".`);
  concluirTurnoSala(
    sala,
    {
      tipo: ef.casas < 0 || ef.pontos < 0 || ef.tipo === 'perder_rodada' ? 'atencao' : 'positivo',
      titulo: carta.titulo,
      texto: carta.texto,
    },
    { origem: 'carta', jogador, casa: casaAtual, chips: chipsCarta },
  );
  return { ok: true };
}

export function resolverDesafioCasaNaSala(sala, jogadorId, opcaoIdx) {
  if (!sala || !sala.pendenciaAtual || sala.pendenciaAtual.tipo !== 'desafio_casa') {
    return { ok: false, erro: 'Nenhum desafio de casa pendente.' };
  }
  const pend = sala.pendenciaAtual;
  if (pend.jogadorId !== jogadorId) {
    return { ok: false, erro: 'Apenas o jogador da vez pode responder ao desafio.' };
  }

  const estado = sala.estadoPartida;
  const jogador = estado.jogadores.find((j) => j.id === jogadorId);
  const acertou = Boolean(pend.desafio.opcoes?.[Number(opcaoIdx)]?.correta);
  const pacote = acertou ? { pontos: 25, presentes: 1 } : { pontos: 10, presentes: 0 };

  estado.presentesColetivos += pacote.presentes;
  jogador.presentesResgatados += pacote.presentes;
  jogador.estrelas = calcularEstrelas(jogador.estrelas, pacote.pontos);
  const titulo = acertou ? `Desafio vencido: ${pend.desafio.titulo}!` : `Quase lá em "${pend.desafio.titulo}"!`;
  registrarLogSala(estado, 'desafio', `${jogador.nome} — ${titulo}`);
  concluirTurnoSala(
    sala,
    {
      tipo: acertou ? 'positivo' : 'neutro',
      titulo,
      texto: acertou
        ? `${jogador.nome} ganhou +1 Presente e +25 Estrelas!`
        : `${jogador.nome} ganhou +10 Estrelas de incentivo.`,
    },
    {
      origem: 'desafio',
      jogador,
      casa: estado.tabuleiro[jogador.posicao],
      chips: acertou ? ['+1 Presente', '+25 ★'] : ['+10 ★'],
    },
  );
  return { ok: true };
}

export function responderEtapaFinalNaSala(sala, jogadorId, opcaoIdx) {
  if (!sala || !sala.pendenciaAtual || sala.pendenciaAtual.tipo !== 'final_challenge') {
    return { ok: false, erro: 'O Desafio Final não está ativo.' };
  }
  const pertence = sala.participantes.some((p) => p.id === jogadorId);
  if (!pertence) return { ok: false, erro: 'Jogador não pertence à sala.' };

  const estado = sala.estadoPartida;
  const etapaIdx = sala.pendenciaAtual.etapaIdx || 0;
  const etapa = ETAPAS_DESAFIO_FINAL[etapaIdx];
  if (!etapa) return { ok: false, erro: 'Etapa inválida.' };

  if (etapa.opcoes[Number(opcaoIdx)]?.correta) {
    const proxima = etapaIdx + 1;
    estado.etapaDesafioFinal = proxima;
    if (proxima >= ETAPAS_DESAFIO_FINAL.length) {
      estado.fase = 'victory';
      sala.status = 'victory';
      sala.pendenciaAtual = null;
      estado.jogadores.forEach((j) => {
        j.estrelas = calcularEstrelas(j.estrelas, 50);
      });
      registrarLogSala(estado, 'final', 'O Desafio Final foi concluído! Todos os presentes decolaram e o Natal foi salvo!');
    } else {
      sala.pendenciaAtual = {
        tipo: 'final_challenge',
        etapaIdx: proxima,
        dicaVisivel: false,
      };
    }
  } else {
    sala.pendenciaAtual.dicaVisivel = true;
  }

  sala.atualizadaEm = Date.now();
  return { ok: true };
}

export function pularJogadorAusenteNaSala(sala, jogadorId) {
  if (!sala || sala.hostJogadorId !== jogadorId || sala.status !== 'playing') {
    return { ok: false, erro: 'Apenas o anfitrião pode avançar turno de jogador ausente.' };
  }
  const estado = sala.estadoPartida;
  const atual = estado.jogadores[estado.indiceJogadorAtual];
  const participante = sala.participantes.find((p) => p.id === atual?.id);
  if (participante?.conectado) {
    return { ok: false, erro: 'O jogador atual está conectado.' };
  }
  sala.pendenciaAtual = null;
  registrarLogSala(estado, 'sistema', `Turno de ${atual.nome} (ausente) foi avançado pelo anfitrião.`);
  concluirTurnoSala(sala, {
    tipo: 'neutro',
    titulo: `Turno avançado`,
    texto: `${atual.nome} estava desconectado e passou a vez.`,
  });
  return { ok: true };
}

export function desconectarParticipanteSala(sala, jogadorId) {
  if (!sala) return;
  const participante = sala.participantes.find((p) => p.id === jogadorId);
  if (participante) {
    participante.conectado = false;
  }
  // Se o anfitrião desconectar no lobby, transfere para o próximo conectado
  if (sala.status === 'lobby' && sala.hostJogadorId === jogadorId) {
    const proximo = sala.participantes.find((p) => p.conectado && p.id !== jogadorId);
    if (proximo) {
      sala.hostJogadorId = proximo.id;
    }
  }
  sala.atualizadaEm = Date.now();
}

export function exportarEstadoPublicoSala(sala) {
  return {
    codigo: sala.codigo,
    status: sala.status,
    hostJogadorId: sala.hostJogadorId,
    participantes: sala.participantes.map((p) => ({
      id: p.id,
      nome: p.nome,
      personagem: p.personagem,
      cor: p.cor,
      acessorio: p.acessorio,
      conectado: p.conectado,
      ehAnfitriao: p.id === sala.hostJogadorId,
    })),
    regrasPersonalizadas: sala.regrasPersonalizadas,
    estadoPartida: sala.estadoPartida,
    pendenciaAtual: sala.pendenciaAtual,
    ultimaJogada: sala.ultimaJogada,
  };
}
