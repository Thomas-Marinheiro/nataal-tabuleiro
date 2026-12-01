import test from 'node:test';
import assert from 'node:assert/strict';
import {
  revisarTextoSeguro,
  revisarRegraPersonalizada,
  escaparHtml,
} from './moderacao.js';
import {
  construirTabuleiro,
  calcularMetaPresentes,
  criarEstadoInicialPartida,
  calcularNovaPosicao,
  calcularEstrelas,
  avancarParaProximoTurno,
  obterEfeitoCasa,
  podeIniciarDesafioFinal,
  gerarPodioFinal,
} from './regrasJogo.js';
import { TOTAL_CASAS_TABULEIRO } from './constantes.js';

test('moderacao: bloqueia palavras inadequadas, links e scripts', () => {
  const resPalavrao = revisarTextoSeguro('Você é um idiota!', { rotulo: 'Nome' });
  assert.equal(resPalavrao.aprovado, false);

  const resViolencia = revisarTextoSeguro('bater no amigo', { rotulo: 'Descrição' });
  assert.equal(resViolencia.aprovado, false);

  const resXss = revisarTextoSeguro('<script>alert(1)</script>', { rotulo: 'Nome' });
  assert.equal(resXss.aprovado, false);

  const resLink = revisarTextoSeguro('https://malicioso.com', { rotulo: 'Descrição' });
  assert.equal(resLink.aprovado, false);

  assert.equal(escaparHtml('<b>Natal</b>'), '&lt;b&gt;Natal&lt;/b&gt;');
});

test('moderacao: aprova regra personalizada saudavel e bloqueia regra invalida', () => {
  const reprovada = revisarRegraPersonalizada({
    nome: 'Casa da arma',
    descricao: 'Pegue algo perigoso',
    efeito: 'avancar_2',
  });
  assert.equal(reprovada.aprovado, false);
  assert.ok(reprovada.erros.length > 0);

  const aprovada = revisarRegraPersonalizada({
    nome: 'Atalho do Trenó',
    descricao: 'Pegou carona no trenó mágico da oficina!',
    efeito: 'avancar_2',
    autor: 'Estrela',
  });
  assert.equal(aprovada.aprovado, true);
  assert.equal(aprovada.regraLimpa?.nome, 'Atalho do Trenó');
  assert.equal(aprovada.regraLimpa?.efeito, 'avancar_2');
});

test('tabuleiro: integra regras personalizadas nos slots reservados mantendo 28 casas', () => {
  const regras = [
    {
      id: 'r1',
      nome: 'Biscoito Turbo',
      descricao: 'Ganhe energia de gengibre e avance 3 casas!',
      efeito: 'avancar_3',
      autor: 'Floco',
    },
  ];
  const tabuleiro = construirTabuleiro(regras);
  assert.equal(tabuleiro.length, TOTAL_CASAS_TABULEIRO);
  const casa4 = tabuleiro[4];
  assert.equal(casa4.tipo, 'personalizada');
  assert.equal(casa4.titulo, 'Biscoito Turbo');
  assert.equal(casa4.personalizadaAtiva, true);

  const efeito = obterEfeitoCasa(casa4);
  assert.equal(efeito.acao, 'mover');
  assert.equal(efeito.deltaCasas, 3);
});

test('regrasJogo: calculo de meta, limites de movimento e piso de estrelas', () => {
  assert.equal(calcularMetaPresentes(2), 6);
  assert.equal(calcularMetaPresentes(5), 12);
  assert.equal(calcularMetaPresentes(10), 18);

  assert.equal(calcularNovaPosicao(25, 5), TOTAL_CASAS_TABULEIRO - 1);
  assert.equal(calcularNovaPosicao(1, -4), 0);

  assert.equal(calcularEstrelas(5, -20), 0);
  assert.equal(calcularEstrelas(15, 25), 40);
});

test('regrasJogo: turnos alternam corretamente e pulam rodada perdida sem eliminar ninguem', () => {
  const estado = criarEstadoInicialPartida([
    { nome: 'Ana', personagem: 'elfo', cor: 'vermelho', acessorio: 'gorro' },
    { nome: 'Beto', personagem: 'rena', cor: 'pinheiro', acessorio: 'cachecol' },
    { nome: 'Caio', personagem: 'boneco', cor: 'glacial', acessorio: 'oculos' },
  ]);

  estado.jogadores[1].rodadasPerdidas = 1;
  const turno1 = avancarParaProximoTurno(estado);
  assert.equal(turno1.proximoIndice, 2); // pulou Beto (indice 1)
  assert.equal(turno1.pulos.length, 1);
  assert.equal(estado.jogadores[1].rodadasPerdidas, 0);

  // Mesmo se todos perderem 1 rodada, nao entra em loop e mantem todos no jogo
  estado.jogadores[0].rodadasPerdidas = 1;
  estado.jogadores[1].rodadasPerdidas = 1;
  estado.jogadores[2].rodadasPerdidas = 1;
  const turnoSeguro = avancarParaProximoTurno(estado);
  assert.ok(turnoSeguro.proximoIndice >= 0 && turnoSeguro.proximoIndice < 3);
});

test('regrasJogo: desafio final exige chegada ao treno e meta de presentes', () => {
  const estado = criarEstadoInicialPartida([
    { nome: 'Ana', personagem: 'elfo', cor: 'vermelho', acessorio: 'gorro' },
    { nome: 'Beto', personagem: 'rena', cor: 'pinheiro', acessorio: 'cachecol' },
  ]);

  assert.equal(podeIniciarDesafioFinal(estado), false);

  estado.jogadores[0].posicao = TOTAL_CASAS_TABULEIRO - 1;
  estado.presentesColetivos = 4; // meta e 6
  assert.equal(podeIniciarDesafioFinal(estado), false);

  estado.presentesColetivos = 6;
  assert.equal(podeIniciarDesafioFinal(estado), true);

  estado.jogadores[0].estrelas = 90;
  estado.jogadores[1].estrelas = 120;
  const podio = gerarPodioFinal(estado.jogadores);
  assert.equal(podio[0].nome, 'Beto');
  assert.equal(podio[0].colocacao, 1);
  assert.equal(podio[1].colocacao, 2);
});

import {
  adicionarRegraNaSala,
  criarSalaOnline,
  desconectarParticipanteSala,
  entrarNaSalaOnline,
  executarRolagemNaSala,
  exportarEstadoPublicoSala,
  iniciarPartidaSala,
  normalizarCodigoSala,
  responderEtapaFinalNaSala,
  resolverCartaNaSala,
  resolverDesafioCasaNaSala,
} from './salasOnline.js';
import { ETAPAS_DESAFIO_FINAL } from './constantes.js';

test('salasOnline: cria sala, permite amigo entrar por codigo e oculta tokenSessao no estado publico', () => {
  const salas = new Map();
  const { sala, participante: host } = criarSalaOnline(salas, { nome: 'Clara' });
  assert.equal(normalizarCodigoSala(` ${sala.codigo.toLowerCase()}! `), sala.codigo);
  assert.equal(sala.participantes.length, 1);

  const entrada = entrarNaSalaOnline(sala, { nome: 'Lucas' });
  assert.equal(entrada.ok, true);
  assert.equal(sala.participantes.length, 2);

  const publico = exportarEstadoPublicoSala(sala);
  assert.equal(publico.participantes.length, 2);
  for (const p of publico.participantes) {
    assert.equal('tokenSessao' in p, false);
  }
  assert.equal(publico.hostJogadorId, host.id);
});

test('salasOnline: modera regras enviadas na sala e aplica controle de turno autoritativo', () => {
  const salas = new Map();
  const { sala, participante: host } = criarSalaOnline(salas, { nome: 'Host' });
  const { participante: amigo } = entrarNaSalaOnline(sala, { nome: 'Amigo' });

  const regraRuim = adicionarRegraNaSala(sala, amigo.id, {
    nome: 'Casa da arma',
    descricao: 'Texto proibido',
    efeito: 'avancar_2',
  });
  assert.equal(regraRuim.ok, false);

  const regraBoa = adicionarRegraNaSala(sala, amigo.id, {
    nome: 'Ponte de Canela',
    descricao: 'Ganhe energia natalina e avance!',
    efeito: 'avancar_2',
  });
  assert.equal(regraBoa.ok, true);

  // Apenas o anfitriao pode iniciar
  const inicioNaoHost = iniciarPartidaSala(sala, amigo.id);
  assert.equal(inicioNaoHost.ok, false);

  const inicioHost = iniciarPartidaSala(sala, host.id);
  assert.equal(inicioHost.ok, true);
  assert.equal(sala.status, 'playing');

  // Amigo nao pode rolar no turno do Host
  const rolagemForaDeHora = executarRolagemNaSala(sala, amigo.id, 3);
  assert.equal(rolagemForaDeHora.ok, false);

  // Host rola 1 (cai na Casa 2 - Carta Natalina ou outra casa)
  const rolagemHost = executarRolagemNaSala(sala, host.id, 1);
  assert.equal(rolagemHost.ok, true);

  if (sala.pendenciaAtual?.tipo === 'carta') {
    const res = resolverCartaNaSala(sala, host.id, { venceu: true, opcaoIdx: 0 });
    assert.equal(res.ok, true);
  } else if (sala.pendenciaAtual?.tipo === 'desafio_casa') {
    const res = resolverDesafioCasaNaSala(sala, host.id, 0);
    assert.equal(res.ok, true);
  }

  // Agora o turno passou para o amigo (indice 1)
  assert.equal(sala.estadoPartida.indiceJogadorAtual, 1);
});

test('salasOnline: promove novo anfitriao no lobby ao desconectar e conclui desafio final ate vitoria', () => {
  const salas = new Map();
  const { sala, participante: host } = criarSalaOnline(salas, { nome: 'Host' });
  const { participante: amigo } = entrarNaSalaOnline(sala, { nome: 'Amigo' });

  desconectarParticipanteSala(sala, host.id);
  assert.equal(sala.hostJogadorId, amigo.id);

  // Reconexao do host original via tokenSessao
  const reconexao = entrarNaSalaOnline(sala, { tokenSessao: host.tokenSessao });
  assert.equal(reconexao.ok, true);
  assert.equal(reconexao.reconectado, true);

  iniciarPartidaSala(sala, amigo.id);
  sala.estadoPartida.presentesColetivos = sala.estadoPartida.metaPresentes;
  const jogadorDaVez = sala.estadoPartida.jogadores[sala.estadoPartida.indiceJogadorAtual];
  jogadorDaVez.posicao = TOTAL_CASAS_TABULEIRO - 2;
  const rolFinal = executarRolagemNaSala(sala, jogadorDaVez.id, 1); // chega na casa 28 (Trenó Real)
  assert.equal(rolFinal.ok, true);

  assert.equal(sala.pendenciaAtual?.tipo, 'final_challenge');

  for (let i = 0; i < ETAPAS_DESAFIO_FINAL.length; i++) {
    const idxCorreta = ETAPAS_DESAFIO_FINAL[i].opcoes.findIndex((o) => o.correta);
    const res = responderEtapaFinalNaSala(sala, host.id, idxCorreta);
    assert.equal(res.ok, true);
  }

  assert.equal(sala.status, 'victory');
  assert.equal(sala.estadoPartida.fase, 'victory');
});
