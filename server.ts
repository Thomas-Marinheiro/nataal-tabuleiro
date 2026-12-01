import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type { RawData } from 'ws';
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
} from './src/js/salasOnline.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORTA = Number(process.env.PORT) || 3000;
const ehProducao = process.env.NODE_ENV === 'production';

interface ClienteWsMeta {
  ws: WebSocket;
  codigoSala: string | null;
  jogadorId: string | null;
}

const salas = new Map<string, any>();
const conexoesPorSala = new Map<string, Set<ClienteWsMeta>>();

function enviarJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function transmitirEstadoSala(codigoSala: string) {
  const sala = salas.get(codigoSala);
  const grupo = conexoesPorSala.get(codigoSala);
  if (!sala || !grupo) return;

  const estadoPublico = exportarEstadoPublicoSala(sala);
  const mensagem = JSON.stringify({ tipo: 'sala:estado', sala: estadoPublico });
  for (const meta of grupo) {
    if (meta.ws.readyState === WebSocket.OPEN) {
      meta.ws.send(mensagem);
    }
  }
}

function vincularConexaoNaSala(meta: ClienteWsMeta, codigoSala: string, jogadorId: string) {
  if (meta.codigoSala && meta.codigoSala !== codigoSala) {
    const anterior = conexoesPorSala.get(meta.codigoSala);
    anterior?.delete(meta);
  }
  meta.codigoSala = codigoSala;
  meta.jogadorId = jogadorId;
  let grupo = conexoesPorSala.get(codigoSala);
  if (!grupo) {
    grupo = new Set();
    conexoesPorSala.set(codigoSala, grupo);
  }
  grupo.add(meta);
}

// Limpeza periódica de salas vazias e inativas (> 2 horas)
setInterval(() => {
  const limite = Date.now() - 2 * 60 * 60 * 1000;
  for (const [codigo, sala] of salas.entries()) {
    const grupo = conexoesPorSala.get(codigo);
    const ativos = grupo ? Array.from(grupo).filter((m) => m.ws.readyState === WebSocket.OPEN).length : 0;
    if (ativos === 0 && sala.atualizadaEm < limite) {
      salas.delete(codigo);
      conexoesPorSala.delete(codigo);
    }
  }
}, 10 * 60 * 1000).unref();

async function iniciarServidor() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/salas/:codigo', (req, res) => {
    const codigo = normalizarCodigoSala(req.params.codigo);
    if (!codigo || codigo.length < 4) {
      res.status(400).json({ existe: false, erro: 'Código de sala inválido.' });
      return;
    }
    const sala = salas.get(codigo);
    if (!sala) {
      res.status(404).json({ existe: false, erro: 'Sala não encontrada.' });
      return;
    }
    res.json({
      existe: true,
      codigo: sala.codigo,
      status: sala.status,
      totalJogadores: sala.participantes.length,
    });
  });

  if (ehProducao) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const servidorHttp = http.createServer(app);
  const wss = new WebSocketServer({
    server: servidorHttp,
    path: '/ws',
    maxPayload: 32 * 1024,
  });

  wss.on('connection', (ws: WebSocket) => {
    const meta: ClienteWsMeta = { ws, codigoSala: null, jogadorId: null };

    ws.on('message', (bruto: RawData) => {
      let msg: any;
      try {
        msg = JSON.parse(bruto.toString());
      } catch {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Mensagem inválida.' });
        return;
      }

      if (!msg || typeof msg.tipo !== 'string') {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Tipo de evento ausente.' });
        return;
      }

      switch (msg.tipo) {
        case 'sala:criar': {
          const { sala, participante } = criarSalaOnline(salas, msg.perfil || {});
          vincularConexaoNaSala(meta, sala.codigo, participante.id);
          enviarJson(ws, {
            tipo: 'sala:identidade',
            codigo: sala.codigo,
            jogadorId: participante.id,
            tokenSessao: participante.tokenSessao,
          });
          transmitirEstadoSala(sala.codigo);
          break;
        }

        case 'sala:entrar': {
          const codigo = normalizarCodigoSala(msg.codigo);
          const sala = salas.get(codigo);
          const res = entrarNaSalaOnline(sala, {
            nome: msg.perfil?.nome,
            personagem: msg.perfil?.personagem,
            cor: msg.perfil?.cor,
            acessorio: msg.perfil?.acessorio,
            tokenSessao: msg.tokenSessao,
          });
          if (!res.ok || !res.participante) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro || 'Não foi possível entrar na sala.' });
            return;
          }
          vincularConexaoNaSala(meta, sala.codigo, res.participante.id);
          enviarJson(ws, {
            tipo: 'sala:identidade',
            codigo: sala.codigo,
            jogadorId: res.participante.id,
            tokenSessao: res.participante.tokenSessao,
          });
          transmitirEstadoSala(sala.codigo);
          break;
        }

        case 'sala:sair': {
          if (meta.codigoSala && meta.jogadorId) {
            const sala = salas.get(meta.codigoSala);
            if (sala) {
              desconectarParticipanteSala(sala, meta.jogadorId);
              transmitirEstadoSala(sala.codigo);
            }
            conexoesPorSala.get(meta.codigoSala)?.delete(meta);
          }
          meta.codigoSala = null;
          meta.jogadorId = null;
          break;
        }

        case 'jogador:atualizar': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = atualizarPerfilNaSala(sala, meta.jogadorId, msg.perfil || {});
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'regra:adicionar': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = adicionarRegraNaSala(sala, meta.jogadorId, msg.regra || {});
          if (!res.ok) {
            enviarJson(ws, { tipo: 'regra:erro', mensagem: res.erro });
            return;
          }
          enviarJson(ws, { tipo: 'regra:aprovada', regra: res.regra });
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'regra:remover': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = removerRegraNaSala(sala, meta.jogadorId, msg.regraId);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:iniciar': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = iniciarPartidaSala(sala, meta.jogadorId);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:reiniciar': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = reiniciarPartidaSala(sala, meta.jogadorId);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:rolar_dado': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = executarRolagemNaSala(sala, meta.jogadorId);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:resolver_carta': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = resolverCartaNaSala(sala, meta.jogadorId, msg.resposta || {});
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:resolver_desafio_casa': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = resolverDesafioCasaNaSala(sala, meta.jogadorId, msg.opcaoIdx);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:responder_final': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = responderEtapaFinalNaSala(sala, meta.jogadorId, msg.opcaoIdx);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        case 'partida:pular_ausente': {
          if (!meta.codigoSala || !meta.jogadorId) return;
          const sala = salas.get(meta.codigoSala);
          const res = pularJogadorAusenteNaSala(sala, meta.jogadorId);
          if (!res.ok) {
            enviarJson(ws, { tipo: 'erro', mensagem: res.erro });
            return;
          }
          transmitirEstadoSala(meta.codigoSala);
          break;
        }

        default:
          enviarJson(ws, { tipo: 'erro', mensagem: 'Evento desconhecido.' });
      }
    });

    ws.on('close', () => {
      if (meta.codigoSala) {
        conexoesPorSala.get(meta.codigoSala)?.delete(meta);
        if (meta.jogadorId) {
          const sala = salas.get(meta.codigoSala);
          if (sala) {
            desconectarParticipanteSala(sala, meta.jogadorId);
            transmitirEstadoSala(meta.codigoSala);
          }
        }
      }
    });
  });

  servidorHttp.listen(PORTA, '0.0.0.0', () => {
    console.log(`Servidor Missão: Salvar o Natal ativo na porta ${PORTA}`);
  });
}

iniciarServidor();
