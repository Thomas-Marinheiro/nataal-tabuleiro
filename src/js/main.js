import {
  carregarPartida,
  carregarRegrasPersonalizadas,
  limparPartida,
  salvarPartida,
  salvarRegrasPersonalizadas,
} from './armazenamento.js';
import { alternarSom, tocarClique } from './audio.js';
import { criarClienteOnline } from './clienteOnline.js';
import { criarEstadoInicialPartida } from './regrasJogo.js';
import {
  criarJogadoresPadrao,
  renderizarTelaPersonalizacao,
} from './telas/telaPersonalizacao.js';
import { renderizarTelaSalaOnline } from './telas/telaSalaOnline.js';
import { montarTelaTabuleiro } from './telas/telaTabuleiro.js';
import { criarControladorTabuleiroOnline } from './telas/telaTabuleiroOnline.js';
import { renderizarTelaTitulo } from './telas/telaTitulo.js';
import { renderizarTelaVitoria } from './telas/telaVitoria.js';

const palcoPrincipal = document.getElementById('palco-principal');
const camadaModal = document.getElementById('camada-modal');

let telaAtual = 'title'; // 'title' | 'customizing' | 'online-entry' | 'online-lobby' | 'playing' | 'paused' | 'gameover'
let jogadoresConfig = criarJogadoresPadrao();
let regrasPersonalizadas = carregarRegrasPersonalizadas();
let estadoPartida = null;
let controladorTabuleiro = null;

// Estado do modo online (somente em memória; sem tokens em localStorage)
let salaOnlineAtual = null;
let meuJogadorIdOnline = null;
let codigoConviteInicial = '';
let erroOnline = '';
let feedbackRegraOnline = null;
let statusConexaoOnline = 'desconectado';
let controladorTabuleiroOnline = null;

function normalizarCodigoLink(codigo) {
  return String(codigo ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
}

function atualizarUrlSala(codigo) {
  if (!window.history?.replaceState) return;
  const basePath = window.location.pathname || '/';
  if (codigo) {
    window.history.replaceState(null, '', `${basePath}?sala=${encodeURIComponent(codigo)}`);
  } else if (window.location.search.includes('sala=')) {
    window.history.replaceState(null, '', basePath);
  }
}

const clienteOnline = criarClienteOnline({
  onIdentidade: ({ codigo, jogadorId }) => {
    meuJogadorIdOnline = jogadorId;
    erroOnline = '';
    atualizarUrlSala(codigo);
  },
  onEstadoSala: (sala) => {
    salaOnlineAtual = sala;
    erroOnline = '';

    if (sala.status === 'lobby') {
      if (camadaModal) {
        camadaModal.hidden = true;
        camadaModal.innerHTML = '';
      }
      controladorTabuleiroOnline = null;
      renderizarLobbyOnline();
      return;
    }

    if (sala.status === 'playing') {
      if (!controladorTabuleiroOnline || telaAtual !== 'playing') {
        definirEstadoBody('playing');
        controladorTabuleiroOnline = criarControladorTabuleiroOnline(palcoPrincipal, camadaModal, {
          onAbrirRegras: () => abrirModalComoJogar(),
          onSairSala: () => sairDoModoOnline(),
          onRolarDado: () => clienteOnline.rolarDado(),
          onResolverCarta: (resp) => clienteOnline.resolverCarta(resp),
          onResolverDesafioCasa: (idx) => clienteOnline.resolverDesafioCasa(idx),
          onResponderFinal: (idx) => clienteOnline.responderFinal(idx),
          onPularAusente: () => clienteOnline.pularAusente(),
        });
      }
      controladorTabuleiroOnline.atualizarSala(sala, meuJogadorIdOnline);
      return;
    }

    if (sala.status === 'victory') {
      if (camadaModal) {
        camadaModal.hidden = true;
        camadaModal.innerHTML = '';
      }
      controladorTabuleiroOnline = null;
      definirEstadoBody('gameover');
      renderizarTelaVitoria(palcoPrincipal, {
        estado: sala.estadoPartida,
        ehOnline: true,
        ehAnfitriao: sala.hostJogadorId === meuJogadorIdOnline,
        onJogarNovamente: () => clienteOnline.reiniciarPartida(),
        onPersonalizarNovo: () => sairDoModoOnline(),
        onSairSala: () => sairDoModoOnline(),
      });
    }
  },
  onRegraFeedback: (fb) => {
    feedbackRegraOnline = fb;
    if (telaAtual === 'online-lobby') {
      renderizarLobbyOnline();
    }
  },
  onErro: (mensagem) => {
    erroOnline = mensagem;
    if (telaAtual === 'online-entry' || telaAtual === 'online-lobby') {
      renderizarLobbyOnline();
    }
  },
  onStatusConexao: (status) => {
    const anterior = statusConexaoOnline;
    statusConexaoOnline = status;
    if (
      telaAtual === 'online-entry' &&
      (status === 'conectando' || status === 'erro' || anterior === 'conectando')
    ) {
      renderizarLobbyOnline();
      return;
    }
    if (
      telaAtual === 'online-lobby' &&
      (status === 'reconectando' || (anterior === 'reconectando' && status === 'conectado'))
    ) {
      renderizarLobbyOnline();
    }
  },
});

function definirEstadoBody(estado) {
  telaAtual = estado;
  document.body.dataset.state = estado;
}

function abrirModalComoJogar() {
  if (!camadaModal) return;
  camadaModal.hidden = false;
  camadaModal.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-cartao modal-regras" role="dialog" aria-modal="true" aria-labelledby="titulo-como-jogar">
        <h2 id="titulo-como-jogar" class="modal-titulo">Como Jogar — Missão: Salvar o Natal</h2>
        <ul class="lista-instrucoes">
          <li><strong>Objetivo Coletivo:</strong> Trabalhem juntos para recuperar os presentes espalhados pela Vila Natalina e pela Oficina antes de ativar o Trenó Real na Casa 28.</li>
          <li><strong>Local ou Online com Link:</strong> Jogue com até 10 pessoas no mesmo computador ou crie uma sala online e envie o link de convite para seus amigos entrarem em tempo real.</li>
          <li><strong>Ninguém é eliminado:</strong> Casas de imprevisto ou pausas na lareira fazem você descansar 1 rodada, mas todos chegam juntos ao final!</li>
          <li><strong>Casas Personalizadas:</strong> Na preparação ou no lobby online, cada jogador pode propor casas com regras próprias — todas passam por revisão automática de segurança.</li>
          <li><strong>Cartas e Desafio Final:</strong> Puxe cartas de Sorte, Azar, Desafio e Atividade Coletiva. Quando reunirem todos os presentes e alguém alcançar o Trenó Real, o Desafio Final libera a vitória!</li>
        </ul>
        <button type="button" id="btn-fechar-regras" class="btn-primario-natal">Entendi!</button>
      </div>
    </div>
  `;
  camadaModal.querySelector('#btn-fechar-regras')?.addEventListener('click', () => {
    tocarClique();
    camadaModal.hidden = true;
    camadaModal.innerHTML = '';
    if (salaOnlineAtual && telaAtual === 'playing') {
      controladorTabuleiroOnline?.reRenderizar();
    }
  });
}

function abrirModalPausa() {
  if (!camadaModal || telaAtual !== 'playing' || !controladorTabuleiro) return;
  definirEstadoBody('paused');
  camadaModal.hidden = false;
  camadaModal.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-cartao modal-pausa" role="dialog" aria-modal="true" aria-labelledby="titulo-pausa">
        <h2 id="titulo-pausa" class="modal-titulo">Partida Pausada</h2>
        <p class="modal-texto-principal">Seu progresso fica salvo automaticamente neste navegador.</p>
        <div class="modal-acoes-empilhadas">
          <button type="button" id="btn-pausa-continuar" class="btn-primario-natal">Continuar Missão</button>
          <button type="button" id="btn-pausa-reiniciar" class="btn-secundario-natal">Reiniciar do Começo</button>
          <button type="button" id="btn-pausa-inicio" class="btn-fantasma-natal">Voltar à Tela Inicial</button>
        </div>
      </div>
    </div>
  `;

  camadaModal.querySelector('#btn-pausa-continuar')?.addEventListener('click', () => {
    tocarClique();
    fecharModalPausa();
  });

  camadaModal.querySelector('#btn-pausa-reiniciar')?.addEventListener('click', () => {
    tocarClique();
    camadaModal.hidden = true;
    camadaModal.innerHTML = '';
    iniciarNovaPartidaComConfig();
  });

  camadaModal.querySelector('#btn-pausa-inicio')?.addEventListener('click', () => {
    tocarClique();
    camadaModal.hidden = true;
    camadaModal.innerHTML = '';
    irParaTitulo();
  });
}

function fecharModalPausa() {
  if (!camadaModal) return;
  camadaModal.hidden = true;
  camadaModal.innerHTML = '';
  definirEstadoBody('playing');
}

function sairDoModoOnline() {
  clienteOnline.desconectar();
  salaOnlineAtual = null;
  meuJogadorIdOnline = null;
  codigoConviteInicial = '';
  erroOnline = '';
  feedbackRegraOnline = null;
  controladorTabuleiroOnline = null;
  if (camadaModal) {
    camadaModal.hidden = true;
    camadaModal.innerHTML = '';
  }
  atualizarUrlSala('');
  irParaTitulo();
}

function renderizarLobbyOnline() {
  definirEstadoBody(salaOnlineAtual ? 'online-lobby' : 'online-entry');
  controladorTabuleiro = null;
  renderizarTelaSalaOnline(palcoPrincipal, {
    sala: salaOnlineAtual,
    meuJogadorId: meuJogadorIdOnline,
    codigoConviteInicial,
    erroSala: erroOnline,
    feedbackRegra: feedbackRegraOnline,
    statusConexao: statusConexaoOnline,
    onCriarSala: (perfil) => {
      erroOnline = '';
      feedbackRegraOnline = null;
      clienteOnline.criarSala(perfil);
    },
    onEntrarSala: (codigo, perfil) => {
      erroOnline = '';
      feedbackRegraOnline = null;
      clienteOnline.entrarSala(normalizarCodigoLink(codigo), perfil);
    },
    onAtualizarPerfil: (perfil) => clienteOnline.atualizarPerfil(perfil),
    onAdicionarRegra: (regra) => clienteOnline.adicionarRegra(regra),
    onRemoverRegra: (regraId) => clienteOnline.removerRegra(regraId),
    onIniciarPartida: () => clienteOnline.iniciarPartida(),
    onVoltar: () => sairDoModoOnline(),
  });
}

function irParaSalaOnline(codigoInicial = '') {
  salaOnlineAtual = null;
  meuJogadorIdOnline = null;
  codigoConviteInicial = normalizarCodigoLink(codigoInicial);
  erroOnline = '';
  feedbackRegraOnline = null;
  controladorTabuleiroOnline = null;
  renderizarLobbyOnline();
}

function irParaTitulo() {
  definirEstadoBody('title');
  controladorTabuleiro = null;
  controladorTabuleiroOnline = null;
  const salva = carregarPartida();
  renderizarTelaTitulo(palcoPrincipal, {
    temPartidaSalva: Boolean(salva && salva.fase !== 'victory'),
    onNovaMissao: () => irParaPersonalizacao(),
    onJogarOnline: () => irParaSalaOnline(''),
    onContinuarPartida: () => {
      const atual = carregarPartida();
      if (atual) {
        estadoPartida = atual;
        irParaTabuleiro();
      }
    },
    onAbrirComoJogar: () => abrirModalComoJogar(),
  });
}

function irParaPersonalizacao() {
  definirEstadoBody('customizing');
  controladorTabuleiro = null;
  renderizarTelaPersonalizacao(palcoPrincipal, {
    jogadores: jogadoresConfig,
    regrasPersonalizadas,
    onAtualizarJogadores: (lista) => {
      jogadoresConfig = lista;
    },
    onAtualizarRegras: (lista) => {
      regrasPersonalizadas = lista;
      salvarRegrasPersonalizadas(lista);
    },
    onVoltar: () => irParaTitulo(),
    onIniciarPartida: () => iniciarNovaPartidaComConfig(),
  });
}

function iniciarNovaPartidaComConfig() {
  estadoPartida = criarEstadoInicialPartida(jogadoresConfig, regrasPersonalizadas);
  salvarPartida(estadoPartida);
  irParaTabuleiro();
}

function irParaTabuleiro() {
  if (!estadoPartida) return;
  definirEstadoBody('playing');
  controladorTabuleiro = montarTelaTabuleiro(palcoPrincipal, camadaModal, {
    estado: estadoPartida,
    onSalvarEstado: (est) => {
      estadoPartida = est;
      salvarPartida(est);
    },
    onAbrirRegras: () => abrirModalComoJogar(),
    onAbrirPausa: () => abrirModalPausa(),
    onVitoria: (est) => {
      estadoPartida = est;
      limparPartida();
      irParaVitoria();
    },
  });
}

function irParaVitoria() {
  definirEstadoBody('gameover');
  controladorTabuleiro = null;
  renderizarTelaVitoria(palcoPrincipal, {
    estado: estadoPartida,
    ehOnline: false,
    onJogarNovamente: () => iniciarNovaPartidaComConfig(),
    onPersonalizarNovo: () => irParaPersonalizacao(),
  });
}

// Neve ambiente leve em Canvas 2D
function iniciarNeveFundo() {
  const canvas = /** @type {HTMLCanvasElement | null} */ (document.getElementById('canvas-neve'));
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const flocos = Array.from({ length: reduzido ? 18 : 48 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: 1.4 + Math.random() * 2.8,
    vy: 0.35 + Math.random() * 0.85,
    vx: -0.25 + Math.random() * 0.5,
    op: 0.3 + Math.random() * 0.55,
  }));

  function redimensionar() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);

  let ultimo = performance.now();
  function quadro(agora) {
    const dt = Math.min((agora - ultimo) / 16.67, 3);
    ultimo = agora;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flocos) {
      if (!reduzido) {
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        if (f.y > canvas.height + 6) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 6) f.x = -6;
        if (f.x < -6) f.x = canvas.width + 6;
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.op})`;
      ctx.fill();
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

// Atalhos globais de teclado
window.addEventListener('keydown', (e) => {
  const tag = (e.target && /** @type {HTMLElement} */ (e.target).tagName) || '';
  const digitando = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

  if (e.key.toLowerCase() === 'm' && !digitando) {
    alternarSom();
    controladorTabuleiro?.reRenderizar();
    controladorTabuleiroOnline?.reRenderizar();
    return;
  }

  if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && !digitando) {
    if (telaAtual === 'playing' && controladorTabuleiro && !controladorTabuleiro.estaModalAberto()) {
      abrirModalPausa();
    } else if (telaAtual === 'paused') {
      fecharModalPausa();
    } else if (camadaModal && !camadaModal.hidden && telaAtual !== 'playing') {
      camadaModal.hidden = true;
      camadaModal.innerHTML = '';
    }
    return;
  }

  if ((e.key === 'Enter' || e.key === ' ') && !digitando) {
    if (telaAtual === 'title' && camadaModal?.hidden) {
      e.preventDefault();
      irParaPersonalizacao();
    } else if (telaAtual === 'playing') {
      if (controladorTabuleiro) {
        if (controladorTabuleiro.confirmarPeloTeclado?.()) {
          e.preventDefault();
        } else if (!controladorTabuleiro.estaModalAberto()) {
          e.preventDefault();
          controladorTabuleiro.rolarPeloTeclado();
        }
      } else if (controladorTabuleiroOnline) {
        if (controladorTabuleiroOnline.confirmarPeloTeclado?.()) {
          e.preventDefault();
        } else if (!controladorTabuleiroOnline.estaModalAberto()) {
          e.preventDefault();
          controladorTabuleiroOnline.rolarPeloTeclado();
        }
      }
    }
  }
});

// Inicialização e suporte a ?autostart=1 ou ?sala=<CODIGO>
iniciarNeveFundo();
const params = new URLSearchParams(window.location.search);
const codigoSalaUrl = normalizarCodigoLink(params.get('sala'));
if (codigoSalaUrl.length >= 4) {
  irParaSalaOnline(codigoSalaUrl);
} else if (params.get('autostart') === '1') {
  iniciarNovaPartidaComConfig();
} else {
  irParaTitulo();
}
