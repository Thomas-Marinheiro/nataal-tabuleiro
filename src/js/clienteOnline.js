import Peer from 'peerjs';
import {
  adicionarRegraNaSala,
  atualizarPerfilNaSala,
  criarSalaOnline,
  desconectarParticipanteSala,
  entrarNaSalaOnline,
  executarRolagemNaSala,
  exportarEstadoPublicoSala,
  iniciarPartidaSala,
  normalizarCodigoSala,
  pularJogadorAusenteNaSala,
  reiniciarPartidaSala,
  removerRegraNaSala,
  resolverCartaNaSala,
  resolverDesafioCasaNaSala,
  responderEtapaFinalNaSala,
} from './salasOnline.js';

const PREFIXO_PEER = 'natal-ms-sala-';
const CONFIG_ICE = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  },
};

/**
 * Cliente online híbrido:
 * - Usa WebSocket (/ws) quando há servidor Node ativo.
 * - Alterna automaticamente para PeerJS (WebRTC P2P no navegador) em hospedagens estáticas como GitHub Pages.
 * Tokens de sessão ficam apenas em memória (nunca em localStorage).
 */
export function criarClienteOnline(handlers = {}) {
  let modoTransporte = null; // 'ws' | 'p2p-host' | 'p2p-guest' | null

  // Estado WebSocket
  let ws = null;
  let codigoSalaAtual = null;
  let jogadorIdAtual = null;
  let tokenSessaoMemoria = null;
  let encerradoManual = false;
  let tentativasReconexao = 0;
  let timerReconexao = null;

  // Estado PeerJS (P2P)
  let peer = null;
  let connConvidado = null;
  let salasHostP2P = new Map();
  let salaHostP2P = null;
  const conexoesHostP2P = new Map(); // conn -> { jogadorId }

  function obterUrlWs() {
    const protocolo = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocolo}//${window.location.host}/ws`;
  }

  function ehHospedagemEstaticaConhecida() {
    const host = window.location.hostname.toLowerCase();
    return host.endsWith('.github.io') || host.endsWith('.gitlab.io') || host.endsWith('.pages.dev');
  }

  function limparP2P() {
    for (const conn of conexoesHostP2P.keys()) {
      try {
        conn.close();
      } catch {
        // ignora erro ao fechar conexão
      }
    }
    conexoesHostP2P.clear();
    if (connConvidado) {
      try {
        connConvidado.close();
      } catch {
        // ignora
      }
      connConvidado = null;
    }
    if (peer) {
      try {
        peer.destroy();
      } catch {
        // ignora
      }
      peer = null;
    }
    salasHostP2P = new Map();
    salaHostP2P = null;
  }

  function processarMensagemRecebida(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.tipo === 'sala:identidade') {
      codigoSalaAtual = msg.codigo;
      jogadorIdAtual = msg.jogadorId;
      tokenSessaoMemoria = msg.tokenSessao;
      handlers.onStatusConexao?.('conectado');
      handlers.onIdentidade?.({
        codigo: msg.codigo,
        jogadorId: msg.jogadorId,
      });
    } else if (msg.tipo === 'sala:estado') {
      handlers.onEstadoSala?.(msg.sala);
    } else if (msg.tipo === 'regra:aprovada') {
      handlers.onRegraFeedback?.({
        tipo: 'sucesso',
        texto: `"${msg.regra?.nome}" foi aprovada e adicionada à sala!`,
      });
    } else if (msg.tipo === 'regra:erro') {
      handlers.onRegraFeedback?.({
        tipo: 'erro',
        texto: msg.mensagem,
      });
    } else if (msg.tipo === 'erro') {
      handlers.onErro?.(msg.mensagem);
    }
  }

  // ==========================
  // MODO P2P (ANFITRIÃO)
  // ==========================
  function transmitirEstadoHostP2P() {
    if (!salaHostP2P) return;
    const estadoPublico = exportarEstadoPublicoSala(salaHostP2P);
    const pacote = { tipo: 'sala:estado', sala: estadoPublico };
    for (const conn of conexoesHostP2P.keys()) {
      if (conn.open) {
        conn.send(pacote);
      }
    }
    handlers.onEstadoSala?.(estadoPublico);
  }

  function executarAcaoNoHost(atorJogadorId, tipo, dados = {}, responderPrivado) {
    if (!salaHostP2P || !atorJogadorId) return;

    switch (tipo) {
      case 'jogador:atualizar': {
        const res = atualizarPerfilNaSala(salaHostP2P, atorJogadorId, dados.perfil || {});
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'regra:adicionar': {
        const res = adicionarRegraNaSala(salaHostP2P, atorJogadorId, dados.regra || {});
        if (!res.ok) {
          responderPrivado?.({ tipo: 'regra:erro', mensagem: res.erro });
          return;
        }
        responderPrivado?.({ tipo: 'regra:aprovada', regra: res.regra });
        transmitirEstadoHostP2P();
        break;
      }
      case 'regra:remover': {
        const res = removerRegraNaSala(salaHostP2P, atorJogadorId, dados.regraId);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:iniciar': {
        const res = iniciarPartidaSala(salaHostP2P, atorJogadorId);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:reiniciar': {
        const res = reiniciarPartidaSala(salaHostP2P, atorJogadorId);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:rolar_dado': {
        const res = executarRolagemNaSala(salaHostP2P, atorJogadorId);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:resolver_carta': {
        const res = resolverCartaNaSala(salaHostP2P, atorJogadorId, dados.resposta || {});
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:resolver_desafio_casa': {
        const res = resolverDesafioCasaNaSala(salaHostP2P, atorJogadorId, dados.opcaoIdx);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:responder_final': {
        const res = responderEtapaFinalNaSala(salaHostP2P, atorJogadorId, dados.opcaoIdx);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      case 'partida:pular_ausente': {
        const res = pularJogadorAusenteNaSala(salaHostP2P, atorJogadorId);
        if (!res.ok) {
          responderPrivado?.({ tipo: 'erro', mensagem: res.erro });
          return;
        }
        transmitirEstadoHostP2P();
        break;
      }
      default:
        break;
    }
  }

  function iniciarHostP2P(perfil, tentativa = 0) {
    limparP2P();
    modoTransporte = 'p2p-host';
    handlers.onStatusConexao?.('conectando');

    const { sala, participante } = criarSalaOnline(salasHostP2P, perfil || {});
    salaHostP2P = sala;
    codigoSalaAtual = sala.codigo;
    jogadorIdAtual = participante.id;
    tokenSessaoMemoria = participante.tokenSessao;

    const peerId = `${PREFIXO_PEER}${sala.codigo}`;
    const p = new Peer(peerId, CONFIG_ICE);
    peer = p;

    let abriu = false;
    const timeoutAbertura = setTimeout(() => {
      if (!abriu) {
        handlers.onStatusConexao?.('erro');
        handlers.onErro?.('Não foi possível abrir a sala P2P. Verifique sua conexão e tente novamente.');
        limparP2P();
      }
    }, 10000);

    p.on('open', () => {
      abriu = true;
      clearTimeout(timeoutAbertura);
      handlers.onStatusConexao?.('conectado');
      handlers.onIdentidade?.({
        codigo: sala.codigo,
        jogadorId: participante.id,
      });
      transmitirEstadoHostP2P();
    });

    p.on('connection', (conn) => {
      const metaConn = { jogadorId: null };
      conexoesHostP2P.set(conn, metaConn);

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object' || typeof msg.tipo !== 'string') return;

        if (msg.tipo === 'sala:entrar') {
          const res = entrarNaSalaOnline(salaHostP2P, {
            nome: msg.perfil?.nome,
            personagem: msg.perfil?.personagem,
            cor: msg.perfil?.cor,
            acessorio: msg.perfil?.acessorio,
            tokenSessao: msg.tokenSessao,
          });
          if (!res.ok || !res.participante) {
            conn.send({ tipo: 'erro', mensagem: res.erro || 'Não foi possível entrar na sala.' });
            return;
          }
          metaConn.jogadorId = res.participante.id;
          conn.send({
            tipo: 'sala:identidade',
            codigo: salaHostP2P.codigo,
            jogadorId: res.participante.id,
            tokenSessao: res.participante.tokenSessao,
          });
          transmitirEstadoHostP2P();
          return;
        }

        if (msg.tipo === 'sala:sair') {
          if (metaConn.jogadorId) {
            desconectarParticipanteSala(salaHostP2P, metaConn.jogadorId);
            conexoesHostP2P.delete(conn);
            transmitirEstadoHostP2P();
          }
          try {
            conn.close();
          } catch {
            // ignora
          }
          return;
        }

        if (metaConn.jogadorId) {
          executarAcaoNoHost(metaConn.jogadorId, msg.tipo, msg, (resposta) => {
            if (conn.open) conn.send(resposta);
          });
        }
      });

      conn.on('close', () => {
        conexoesHostP2P.delete(conn);
        if (metaConn.jogadorId && salaHostP2P) {
          desconectarParticipanteSala(salaHostP2P, metaConn.jogadorId);
          transmitirEstadoHostP2P();
        }
      });
    });

    p.on('error', (err) => {
      clearTimeout(timeoutAbertura);
      if (!abriu && err?.type === 'unavailable-id' && tentativa < 3) {
        iniciarHostP2P(perfil, tentativa + 1);
        return;
      }
      if (!abriu) {
        handlers.onStatusConexao?.('erro');
        handlers.onErro?.('Não foi possível criar a sala online agora. Tente novamente em instantes.');
      }
    });
  }

  // ==========================
  // MODO P2P (CONVIDADO)
  // ==========================
  function iniciarConvidadoP2P(codigoBruto, perfil, tokenReconexao = null) {
    limparP2P();
    const codigo = normalizarCodigoSala(codigoBruto);
    if (!codigo || codigo.length < 4) {
      handlers.onErro?.('Código de sala inválido.');
      return;
    }

    modoTransporte = 'p2p-guest';
    handlers.onStatusConexao?.('conectando');

    const p = new Peer(CONFIG_ICE);
    peer = p;
    let entrou = false;

    const timeoutConexao = setTimeout(() => {
      if (!entrou) {
        handlers.onStatusConexao?.('erro');
        handlers.onErro?.('Tempo esgotado. Confira se o código está certo e se o anfitrião está com a sala aberta.');
        limparP2P();
      }
    }, 10000);

    p.on('open', () => {
      const conn = p.connect(`${PREFIXO_PEER}${codigo}`, { reliable: true });
      connConvidado = conn;

      conn.on('open', () => {
        conn.send({
          tipo: 'sala:entrar',
          codigo,
          perfil,
          tokenSessao: tokenReconexao || tokenSessaoMemoria,
        });
      });

      conn.on('data', (msg) => {
        if (msg?.tipo === 'sala:identidade' || msg?.tipo === 'sala:estado') {
          entrou = true;
          clearTimeout(timeoutConexao);
        } else if (msg?.tipo === 'erro' && !entrou) {
          clearTimeout(timeoutConexao);
        }
        processarMensagemRecebida(msg);
      });

      conn.on('close', () => {
        if (!encerradoManual && entrou) {
          handlers.onStatusConexao?.('reconectando');
        }
      });

      conn.on('error', () => {
        clearTimeout(timeoutConexao);
        if (!entrou) {
          handlers.onStatusConexao?.('erro');
          handlers.onErro?.('Não foi possível conectar ao anfitrião desta sala.');
        }
      });
    });

    p.on('error', (err) => {
      clearTimeout(timeoutConexao);
      if (err?.type === 'peer-unavailable') {
        handlers.onStatusConexao?.('erro');
        handlers.onErro?.('Sala não encontrada ou o anfitrião fechou a aba.');
        limparP2P();
        return;
      }
      if (!entrou) {
        handlers.onStatusConexao?.('erro');
        handlers.onErro?.('Falha de conexão com a sala. Tente novamente.');
      }
    });
  }

  // ==========================
  // MODO WEBSOCKET COM FALLBACK AUTOMÁTICO P2P
  // ==========================
  function tentarConectarWs(aoAbrir, aoFalharSemServidor) {
    if (ehHospedagemEstaticaConhecida()) {
      aoFalharSemServidor?.();
      return;
    }

    if (ws && ws.readyState === WebSocket.OPEN) {
      aoAbrir?.();
      return;
    }

    if (ws && ws.readyState === WebSocket.CONNECTING) {
      ws.addEventListener('open', () => aoAbrir?.(), { once: true });
      return;
    }

    encerradoManual = false;
    modoTransporte = 'ws';
    handlers.onStatusConexao?.('conectando');

    let abriuWs = false;
    let falhouWs = false;
    const socket = new WebSocket(obterUrlWs());
    ws = socket;

    const timerTimeoutWs = setTimeout(() => {
      if (!abriuWs && !falhouWs) {
        falhouWs = true;
        try {
          socket.close();
        } catch {
          // ignora
        }
        ws = null;
        aoFalharSemServidor?.();
      }
    }, 2000);

    socket.addEventListener('open', () => {
      abriuWs = true;
      clearTimeout(timerTimeoutWs);
      tentativasReconexao = 0;
      handlers.onStatusConexao?.('conectado');
      aoAbrir?.();
    });

    socket.addEventListener('message', (evento) => {
      let msg;
      try {
        msg = JSON.parse(evento.data);
      } catch {
        return;
      }
      processarMensagemRecebida(msg);
    });

    socket.addEventListener('close', () => {
      clearTimeout(timerTimeoutWs);
      if (encerradoManual) {
        handlers.onStatusConexao?.('desconectado');
        return;
      }
      if (!abriuWs) {
        if (!falhouWs) {
          falhouWs = true;
          ws = null;
          aoFalharSemServidor?.();
        }
        return;
      }

      handlers.onStatusConexao?.('reconectando');
      if (codigoSalaAtual && tokenSessaoMemoria && tentativasReconexao < 5) {
        const atraso = Math.min(4000, 600 * Math.pow(2, tentativasReconexao));
        tentativasReconexao += 1;
        timerReconexao = setTimeout(() => {
          tentarConectarWs(
            () => {
              enviarWs('sala:entrar', {
                codigo: codigoSalaAtual,
                tokenSessao: tokenSessaoMemoria,
              });
            },
            () => {
              handlers.onStatusConexao?.('erro');
              handlers.onErro?.('Conexão perdida com o servidor.');
            },
          );
        }, atraso);
      }
    });

    socket.addEventListener('error', () => {
      clearTimeout(timerTimeoutWs);
      if (!abriuWs && !falhouWs) {
        falhouWs = true;
        ws = null;
        aoFalharSemServidor?.();
      } else if (abriuWs) {
        handlers.onStatusConexao?.('erro');
      }
    });
  }

  function enviarWs(tipo, dados = {}) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ tipo, ...dados }));
    }
  }

  function enviarAcao(tipo, dados = {}) {
    if (modoTransporte === 'p2p-host') {
      executarAcaoNoHost(jogadorIdAtual, tipo, dados, (resposta) => processarMensagemRecebida(resposta));
      return;
    }
    if (modoTransporte === 'p2p-guest') {
      if (connConvidado && connConvidado.open) {
        connConvidado.send({ tipo, ...dados });
      } else {
        handlers.onErro?.('Sem conexão com o anfitrião da sala.');
      }
      return;
    }
    if (ws && ws.readyState === WebSocket.OPEN) {
      enviarWs(tipo, dados);
    }
  }

  function desconectar() {
    encerradoManual = true;
    if (timerReconexao) {
      clearTimeout(timerReconexao);
      timerReconexao = null;
    }
    if (ws) {
      if (ws.readyState === WebSocket.OPEN && codigoSalaAtual) {
        ws.send(JSON.stringify({ tipo: 'sala:sair' }));
      }
      ws.close();
      ws = null;
    }
    if (modoTransporte === 'p2p-guest' && connConvidado?.open) {
      try {
        connConvidado.send({ tipo: 'sala:sair' });
      } catch {
        // ignora
      }
    }
    limparP2P();
    modoTransporte = null;
    codigoSalaAtual = null;
    jogadorIdAtual = null;
    tokenSessaoMemoria = null;
    handlers.onStatusConexao?.('desconectado');
  }

  return {
    criarSala: (perfil) => {
      encerradoManual = false;
      tentarConectarWs(
        () => enviarWs('sala:criar', { perfil }),
        () => iniciarHostP2P(perfil),
      );
    },
    entrarSala: (codigo, perfil) => {
      encerradoManual = false;
      tentarConectarWs(
        () => enviarWs('sala:entrar', { codigo, perfil }),
        () => iniciarConvidadoP2P(codigo, perfil),
      );
    },
    atualizarPerfil: (perfil) => enviarAcao('jogador:atualizar', { perfil }),
    adicionarRegra: (regra) => enviarAcao('regra:adicionar', { regra }),
    removerRegra: (regraId) => enviarAcao('regra:remover', { regraId }),
    iniciarPartida: () => enviarAcao('partida:iniciar'),
    reiniciarPartida: () => enviarAcao('partida:reiniciar'),
    rolarDado: () => enviarAcao('partida:rolar_dado'),
    resolverCarta: (resposta) => enviarAcao('partida:resolver_carta', { resposta }),
    resolverDesafioCasa: (opcaoIdx) => enviarAcao('partida:resolver_desafio_casa', { opcaoIdx }),
    responderFinal: (opcaoIdx) => enviarAcao('partida:responder_final', { opcaoIdx }),
    pularAusente: () => enviarAcao('partida:pular_ausente'),
    desconectar,
    obterMeuJogadorId: () => jogadorIdAtual,
    obterCodigoSala: () => codigoSalaAtual,
  };
}
