/**
 * Cliente WebSocket para salas online em tempo real (sem armazenamento de token em localStorage).
 */

export function criarClienteOnline(handlers = {}) {
  let ws = null;
  let codigoSalaAtual = null;
  let jogadorIdAtual = null;
  let tokenSessaoMemoria = null;
  let encerradoManual = false;
  let tentativasReconexao = 0;
  let timerReconexao = null;

  function obterUrlWs() {
    const protocolo = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocolo}//${window.location.host}/ws`;
  }

  function conectar(aoAbrir) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      aoAbrir?.();
      return;
    }

    if (ws && ws.readyState === WebSocket.CONNECTING) {
      ws.addEventListener('open', () => aoAbrir?.(), { once: true });
      return;
    }

    encerradoManual = false;
    ws = new WebSocket(obterUrlWs());

    ws.addEventListener('open', () => {
      tentativasReconexao = 0;
      handlers.onStatusConexao?.('conectado');
      aoAbrir?.();
    });

    ws.addEventListener('message', (evento) => {
      let msg;
      try {
        msg = JSON.parse(evento.data);
      } catch {
        return;
      }

      if (msg.tipo === 'sala:identidade') {
        codigoSalaAtual = msg.codigo;
        jogadorIdAtual = msg.jogadorId;
        tokenSessaoMemoria = msg.tokenSessao;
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
    });

    ws.addEventListener('close', () => {
      if (encerradoManual) {
        handlers.onStatusConexao?.('desconectado');
        return;
      }
      handlers.onStatusConexao?.('reconectando');
      if (codigoSalaAtual && tokenSessaoMemoria && tentativasReconexao < 5) {
        const atraso = Math.min(4000, 600 * Math.pow(2, tentativasReconexao));
        tentativasReconexao += 1;
        timerReconexao = setTimeout(() => {
          conectar(() => {
            enviar('sala:entrar', {
              codigo: codigoSalaAtual,
              tokenSessao: tokenSessaoMemoria,
            });
          });
        }, atraso);
      }
    });

    ws.addEventListener('error', () => {
      handlers.onStatusConexao?.('erro');
    });
  }

  function enviar(tipo, dados = {}) {
    conectar(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ tipo, ...dados }));
      }
    });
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
    codigoSalaAtual = null;
    jogadorIdAtual = null;
    tokenSessaoMemoria = null;
  }

  return {
    criarSala: (perfil) => enviar('sala:criar', { perfil }),
    entrarSala: (codigo, perfil) => enviar('sala:entrar', { codigo, perfil }),
    atualizarPerfil: (perfil) => enviar('jogador:atualizar', { perfil }),
    adicionarRegra: (regra) => enviar('regra:adicionar', { regra }),
    removerRegra: (regraId) => enviar('regra:remover', { regraId }),
    iniciarPartida: () => enviar('partida:iniciar'),
    reiniciarPartida: () => enviar('partida:reiniciar'),
    rolarDado: () => enviar('partida:rolar_dado'),
    resolverCarta: (resposta) => enviar('partida:resolver_carta', { resposta }),
    resolverDesafioCasa: (opcaoIdx) => enviar('partida:resolver_desafio_casa', { opcaoIdx }),
    responderFinal: (opcaoIdx) => enviar('partida:responder_final', { opcaoIdx }),
    pularAusente: () => enviar('partida:pular_ausente'),
    desconectar,
    obterMeuJogadorId: () => jogadorIdAtual,
    obterCodigoSala: () => codigoSalaAtual,
  };
}
