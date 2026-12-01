import {
  CORES_TRAJE,
  ETAPAS_DESAFIO_FINAL,
  IMAGENS_CENARIOS,
  TOTAL_CASAS_TABULEIRO,
  TRILHA_COORDENADAS,
} from '../constantes.js';
import { sortearCarta } from '../cartas.js';
import {
  avancarParaProximoTurno,
  calcularEstrelas,
  calcularNovaPosicao,
  obterEfeitoCasa,
  podeIniciarDesafioFinal,
} from '../regrasJogo.js';
import {
  criarAvatarPersonagemSvg,
  criarIconeCasaSvg,
  criarIconeEstrelaSvg,
  criarIconePresenteSvg,
} from '../ilustracoes.js';
import { escaparHtml } from '../moderacao.js';
import {
  alternarSom,
  estaSomAtivo,
  tocarAtencao,
  tocarCarta,
  tocarClique,
  tocarPasso,
  tocarPresente,
  tocarRolagemDado,
} from '../audio.js';

const DESAFIOS_DE_CASA = [
  {
    titulo: 'Lanterna Mágica da Vila',
    pergunta: 'Qual destas frutas secas ou especiarias é famosa no aroma dos biscoitos de Natal?',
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

/**
 * Monta e controla toda a partida ativa no tabuleiro.
 * @param {HTMLElement} container
 * @param {HTMLElement} camadaModal
 * @param {{
 *   estado: any,
 *   onSalvarEstado: (estado: any) => void,
 *   onAbrirRegras: () => void,
 *   onAbrirPausa: () => void,
 *   onVitoria: (estado: any) => void,
 * }} callbacks
 */
export function montarTelaTabuleiro(container, camadaModal, callbacks) {
  const estado = callbacks.estado;
  let abaLateral = 'jogadores'; // 'jogadores' | 'historico'
  let bloqueado = false;
  let modalAberto = false;
  let resultadoDestaque = null; // exibido no centro do tabuleiro após rolar/resolver
  let aoFecharResultadoDestaque = null;
  let casaInspecionada = estado.tabuleiro[estado.jogadores[estado.indiceJogadorAtual].posicao];
  let feedbackTurno = {
    tipo: 'neutro',
    titulo: `Vez de ${estado.jogadores[estado.indiceJogadorAtual].nome}`,
    texto: 'Role o dado de 6 faces para avançar pela Vila Natalina!',
  };

  function registrarLog(tipo, mensagem) {
    estado.historico.unshift({
      id: `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      rodada: estado.rodadaAtual,
      tipo,
      mensagem,
    });
    if (estado.historico.length > 50) {
      estado.historico.length = 50;
    }
  }

  function salvar() {
    callbacks.onSalvarEstado(estado);
  }

  function gerarCaminhoTrilhaSvg() {
    const pontos = TRILHA_COORDENADAS.map((c) => `${c.x * 10},${c.y * 6}`).join(' L ');
    return `
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" class="trilha-svg-conector" aria-hidden="true">
        <path d="M ${pontos}" fill="none" stroke="rgba(120, 63, 24, 0.25)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M ${pontos}" fill="none" stroke="#fff7ed" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="14 10"/>
      </svg>
    `;
  }

  function calcularDeslocamentoPeao(indiceCasa, indiceJogador) {
    const naMesmaCasa = estado.jogadores
      .map((j, idx) => ({ pos: j.posicao, idx }))
      .filter((item) => item.pos === indiceCasa);

    if (naMesmaCasa.length <= 1) {
      return { dx: 0, dy: -6 };
    }
    const ordem = naMesmaCasa.findIndex((item) => item.idx === indiceJogador);
    const angulo = (ordem / naMesmaCasa.length) * Math.PI * 2;
    const raio = naMesmaCasa.length > 4 ? 18 : 13;
    return {
      dx: Math.round(Math.cos(angulo) * raio),
      dy: Math.round(Math.sin(angulo) * raio) - 4,
    };
  }

  function renderizarDadoFaces(valor) {
    const pontosPorFace = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9],
    };
    const ativos = pontosPorFace[valor] || pontosPorFace[6];
    let celulas = '';
    for (let i = 1; i <= 9; i++) {
      celulas += `<span class="dado-ponto ${ativos.includes(i) ? 'visivel' : ''}"></span>`;
    }
    return celulas;
  }

  function renderizar() {
    const jogadorAtual = estado.jogadores[estado.indiceJogadorAtual];
    const progressoPct = Math.min(
      100,
      Math.round((estado.presentesColetivos / estado.metaPresentes) * 100),
    );
    const somLigado = estaSomAtivo();

    container.innerHTML = `
      <div class="tela-jogo" aria-label="Tabuleiro Missão: Salvar o Natal">
        <!-- HUD PERIMETRAL SUPERIOR -->
        <header class="hud-topo">
          <div class="hud-bloco-marca">
            <span class="hud-titulo-jogo">Missão: Salvar o Natal</span>
            <span class="hud-rodada tabular-nums">Rodada ${estado.rodadaAtual}</span>
          </div>

          <div class="hud-meta-coletiva" aria-label="Progresso coletivo de presentes">
            <div class="hud-meta-rotulo">
              <span class="hud-meta-icone">${criarIconePresenteSvg(22)}</span>
              <span>Presentes Recuperados</span>
              <strong class="tabular-nums" id="hud-contador-presentes">${estado.presentesColetivos} / ${estado.metaPresentes}</strong>
            </div>
            <div class="barra-progresso-trilha" role="progressbar" aria-valuenow="${estado.presentesColetivos}" aria-valuemin="0" aria-valuemax="${estado.metaPresentes}">
              <div class="barra-progresso-preenchimento" style="width: ${progressoPct}%"></div>
            </div>
          </div>

          <div class="hud-turno-ativo">
            <div class="hud-turno-avatar">${criarAvatarPersonagemSvg({ ...jogadorAtual, tamanho: 38 })}</div>
            <div class="hud-turno-texto">
              <span class="hud-turno-kicker">Turno Atual</span>
              <strong id="hud-nome-jogador-atual">${escaparHtml(jogadorAtual.nome)}</strong>
            </div>
            <div class="hud-turno-estrelas tabular-nums" title="Estrelas mágicas do jogador">
              ${criarIconeEstrelaSvg(18)}
              <span>${jogadorAtual.estrelas}</span>
            </div>
          </div>

          <div class="hud-utilidades">
            <button type="button" id="btn-hud-regras" class="btn-hud-texto">Regras</button>
            <button type="button" id="btn-hud-som" class="btn-icone-hud" aria-label="${somLigado ? 'Desativar som' : 'Ativar som'}" title="Som (M)">
              ${somLigado ? '🔊' : '🔇'}
            </button>
            <button type="button" id="btn-hud-pausa" class="btn-hud-texto" title="Pausar (Esc ou P)">Pausar</button>
          </div>
        </header>

        <!-- ÁREA PRINCIPAL: TABULEIRO + PAINEL LATERAL -->
        <div class="jogo-corpo">
          <section class="palco-tabuleiro-wrap" aria-label="Tabuleiro da Vila Natalina e Oficina">
            <div class="palco-tabuleiro" id="palco-tabuleiro">
              <img src="${IMAGENS_CENARIOS.vila}" alt="" class="tabuleiro-fundo-img" />
              <div class="tabuleiro-filtro-suave" aria-hidden="true"></div>

              <div class="zona-etiqueta zona-vila">Vila Nevada (1–10)</div>
              <div class="zona-etiqueta zona-oficina">Oficina do Noel (11–20)</div>
              <div class="zona-etiqueta zona-cume">Cume do Trenó (21–28)</div>

              ${gerarCaminhoTrilhaSvg()}

              <!-- CASAS DO TABULEIRO -->
              <div class="camada-casas">
                ${estado.tabuleiro
                  .map((casa, idx) => {
                    const coord = TRILHA_COORDENADAS[idx];
                    const temJogadorAtual = jogadorAtual.posicao === idx;
                    const selecionada = casaInspecionada?.indice === idx;
                    return `
                      <button
                        type="button"
                        class="casa-nodo tipo-${casa.tipo} ${casa.personalizadaAtiva ? 'custom-ativa' : ''} ${temJogadorAtual ? 'casa-ativa' : ''} ${selecionada ? 'casa-selecionada' : ''}"
                        style="left: ${coord.x}%; top: ${coord.y}%;"
                        data-casa-indice="${idx}"
                        aria-label="Casa ${idx + 1}: ${escaparHtml(casa.titulo)}"
                        title="Casa ${idx + 1}: ${escaparHtml(casa.titulo)}"
                      >
                        <span class="casa-numero tabular-nums">${idx + 1}</span>
                        <span class="casa-icone">${criarIconeCasaSvg(casa.tipo)}</span>
                        <span class="casa-rotulo-curto">${escaparHtml(casa.titulo)}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              <!-- PEÕES DOS JOGADORES -->
              <div class="camada-peoes" id="camada-peoes">
                ${estado.jogadores
                  .map((j, idx) => {
                    const coord = TRILHA_COORDENADAS[j.posicao];
                    const offset = calcularDeslocamentoPeao(j.posicao, idx);
                    const paleta = CORES_TRAJE.find((c) => c.id === j.cor) || CORES_TRAJE[0];
                    const ativo = idx === estado.indiceJogadorAtual;
                    return `
                      <div
                        class="peao-jogador ${ativo ? 'peao-ativo' : ''}"
                        data-peao-id="${j.id}"
                        style="left: ${coord.x}%; top: ${coord.y}%; transform: translate(calc(-50% + ${offset.dx}px), calc(-50% + ${offset.dy}px)); --cor-peao: ${paleta.hex};"
                        title="${escaparHtml(j.nome)} (Casa ${j.posicao + 1})"
                      >
                        ${criarAvatarPersonagemSvg({ ...j, tamanho: ativo ? 42 : 34 })}
                      </div>
                    `;
                  })
                  .join('')}
              </div>

              ${
                resultadoDestaque
                  ? `<div class="overlay-resultado-board" id="overlay-resultado-board" role="status" aria-live="polite">
                      <div class="cartao-resultado-board tipo-${resultadoDestaque.tipo}">
                        <div class="resultado-board-topo">
                          <div class="resultado-jogador-badge">
                            ${criarAvatarPersonagemSvg({ ...resultadoDestaque.jogador, tamanho: 42 })}
                            <div>
                              <span class="resultado-kicker">${escaparHtml(resultadoDestaque.subtituloTopo)}</span>
                              <strong class="resultado-jogador-nome">${escaparHtml(resultadoDestaque.jogador.nome)}</strong>
                            </div>
                          </div>
                          ${
                            resultadoDestaque.dado
                              ? `<div class="resultado-dado-mini" aria-label="Dado ${resultadoDestaque.dado}">${renderizarDadoFaces(resultadoDestaque.dado)}</div>`
                              : ''
                          }
                        </div>

                        <div class="resultado-casa-destaque">
                          <span class="resultado-casa-icone tipo-${resultadoDestaque.casaTipo}">
                            ${criarIconeCasaSvg(resultadoDestaque.casaTipo)}
                          </span>
                          <div>
                            <span class="resultado-casa-tag">Casa ${resultadoDestaque.casaNumero}</span>
                            <h3 class="resultado-titulo">${escaparHtml(resultadoDestaque.titulo)}</h3>
                          </div>
                        </div>

                        <p class="resultado-descricao">${escaparHtml(resultadoDestaque.texto)}</p>

                        ${
                          resultadoDestaque.chips?.length
                            ? `<div class="resultado-chips">
                                ${resultadoDestaque.chips
                                  .map((c) => `<span class="resultado-chip">${escaparHtml(c)}</span>`)
                                  .join('')}
                              </div>`
                            : ''
                        }

                        <button type="button" id="btn-fechar-resultado-jogada" class="btn-primario-natal btn-grande">
                          Continuar (Espaço)
                        </button>
                      </div>
                    </div>`
                  : ''
              }
            </div>

            <!-- RODAPÉ DUPLO DO TABULEIRO: ÚLTIMO RESULTADO + INSPETOR DA CASA -->
            <div class="rodape-tabuleiro-duplo">
              <div class="faixa-resultado-board tipo-${feedbackTurno.tipo}" id="faixa-resultado-board" role="status">
                <div class="faixa-resultado-texto">
                  <span class="faixa-resultado-kicker">Último Acontecimento</span>
                  <strong>${escaparHtml(feedbackTurno.titulo)}</strong>
                  <span>${escaparHtml(feedbackTurno.texto)}</span>
                </div>
              </div>

              <div class="inspetor-casa" id="inspetor-casa">
                <div class="inspetor-icone tipo-${casaInspecionada.tipo}">
                  ${criarIconeCasaSvg(casaInspecionada.tipo)}
                </div>
                <div class="inspetor-texto">
                  <strong>Casa ${casaInspecionada.indice + 1} · ${escaparHtml(casaInspecionada.titulo)}</strong>
                  <span>${escaparHtml(casaInspecionada.descricao)}${casaInspecionada.autorRegra ? ` (Criada por ${escaparHtml(casaInspecionada.autorRegra)})` : ''}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- DOCK LATERAL: DADO, FEEDBACK, JOGADORES E HISTÓRICO -->
          <aside class="dock-lateral" aria-label="Controles da partida e participantes">
            <div class="painel-dado">
              <div class="dado-palco">
                <div class="dado-visual" id="dado-visual" data-valor="${estado.ultimoDado}" aria-live="polite" aria-label="Resultado do dado: ${estado.ultimoDado}">
                  ${renderizarDadoFaces(estado.ultimoDado)}
                </div>
                <div class="dado-acoes">
                  <button
                    type="button"
                    id="btn-rolar-dado"
                    class="btn-primario-natal btn-rolar"
                    ${bloqueado || modalAberto ? 'disabled' : ''}
                  >
                    ${jogadorAtual.chegouAoTreno && estado.presentesColetivos < estado.metaPresentes ? 'Buscar Presente no Trenó' : 'Rolar Dado (Espaço)'}
                  </button>
                  <span class="dado-dica-turno">Vez de <strong>${escaparHtml(jogadorAtual.nome)}</strong></span>
                </div>
              </div>

              <div class="cartao-feedback feedback-${feedbackTurno.tipo}" id="cartao-feedback" role="status">
                <strong>${escaparHtml(feedbackTurno.titulo)}</strong>
                <p>${escaparHtml(feedbackTurno.texto)}</p>
              </div>
            </div>

            <div class="painel-abas-dock">
              <div class="abas-dock-topo" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected="${abaLateral === 'jogadores' ? 'true' : 'false'}"
                  class="aba-dock-btn ${abaLateral === 'jogadores' ? 'ativa' : ''}"
                  data-aba-dock="jogadores"
                >
                  Jogadores (${estado.jogadores.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="${abaLateral === 'historico' ? 'true' : 'false'}"
                  class="aba-dock-btn ${abaLateral === 'historico' ? 'ativa' : ''}"
                  data-aba-dock="historico"
                >
                  Histórico (${estado.historico.length})
                </button>
              </div>

              <div class="aba-dock-conteudo">
                ${
                  abaLateral === 'jogadores'
                    ? `<ul class="lista-jogadores-dock">
                        ${estado.jogadores
                          .map((j, idx) => {
                            const ativo = idx === estado.indiceJogadorAtual;
                            return `
                              <li class="item-jogador-dock ${ativo ? 'ativo' : ''}">
                                <div class="jogador-dock-avatar">${criarAvatarPersonagemSvg({ ...j, tamanho: 36 })}</div>
                                <div class="jogador-dock-info">
                                  <div class="jogador-dock-linha1">
                                    <strong>${escaparHtml(j.nome)}</strong>
                                    ${j.rodadasPerdidas > 0 ? '<span class="tag-pausa">Pausa 1 turno</span>' : ''}
                                  </div>
                                  <span class="jogador-dock-meta tabular-nums">
                                    Casa ${j.posicao + 1}/${TOTAL_CASAS_TABULEIRO} · ${j.presentesResgatados} pres. · ${j.estrelas} ★
                                  </span>
                                </div>
                              </li>
                            `;
                          })
                          .join('')}
                      </ul>`
                    : `<ul class="lista-historico-dock">
                        ${estado.historico
                          .map(
                            (item) => `
                              <li class="item-historico tipo-${item.tipo}">
                                <span class="hist-rodada tabular-nums">R${item.rodada}</span>
                                <span class="hist-msg">${escaparHtml(item.mensagem)}</span>
                              </li>
                            `,
                          )
                          .join('')}
                      </ul>`
                }
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    vincularEventos();
  }

  function vincularEventos() {
    container.querySelector('#btn-hud-regras')?.addEventListener('click', () => {
      tocarClique();
      callbacks.onAbrirRegras();
    });

    container.querySelector('#btn-hud-som')?.addEventListener('click', () => {
      alternarSom();
      renderizar();
    });

    container.querySelector('#btn-hud-pausa')?.addEventListener('click', () => {
      tocarClique();
      callbacks.onAbrirPausa();
    });

    container.querySelector('#btn-rolar-dado')?.addEventListener('click', () => {
      executarTurnoRolagem();
    });

    container.querySelector('#btn-fechar-resultado-jogada')?.addEventListener('click', () => {
      tocarClique();
      fecharResultadoDestaque();
    });

    container.querySelectorAll('[data-casa-indice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        const idx = Number(btn.getAttribute('data-casa-indice'));
        casaInspecionada = estado.tabuleiro[idx];
        renderizar();
      });
    });

    container.querySelectorAll('[data-aba-dock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        abaLateral = btn.getAttribute('data-aba-dock') || 'jogadores';
        renderizar();
      });
    });
  }

  function mostrarResultadoDestaque(dados, aoContinuar) {
    resultadoDestaque = dados;
    aoFecharResultadoDestaque = aoContinuar;
    modalAberto = true;
    renderizar();
  }

  function fecharResultadoDestaque() {
    if (!resultadoDestaque) return false;
    const cb = aoFecharResultadoDestaque;
    resultadoDestaque = null;
    aoFecharResultadoDestaque = null;
    modalAberto = false;
    cb?.();
    return true;
  }

  function esperar(ms) {
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return new Promise((resolve) => setTimeout(resolve, reduzido ? Math.min(ms, 80) : ms));
  }

  async function animarMovimento(jogador, deslocamento) {
    if (deslocamento === 0) return;
    const direcao = deslocamento > 0 ? 1 : -1;
    const passos = Math.abs(deslocamento);

    for (let i = 0; i < passos; i++) {
      const proxima = calcularNovaPosicao(jogador.posicao, direcao);
      if (proxima === jogador.posicao) break;
      jogador.posicao = proxima;
      casaInspecionada = estado.tabuleiro[proxima];
      tocarPasso(i);
      renderizar();
      await esperar(280);
    }
  }

  async function executarTurnoRolagem() {
    if (bloqueado || modalAberto) return;
    const jogador = estado.jogadores[estado.indiceJogadorAtual];

    // Se o jogador já está no Trenó aguardando os presentes coletivos, ele ajuda na busca aérea!
    if (jogador.chegouAoTreno && estado.presentesColetivos < estado.metaPresentes) {
      bloqueado = true;
      tocarPresente();
      estado.presentesColetivos += 1;
      jogador.presentesResgatados += 1;
      jogador.estrelas = calcularEstrelas(jogador.estrelas, 15);
      jogador.turnosJogados += 1;
      feedbackTurno = {
        tipo: 'positivo',
        titulo: `${jogador.nome} recuperou +1 Presente do Trenó!`,
        texto: `Mais +15 Estrelas! Faltam ${Math.max(0, estado.metaPresentes - estado.presentesColetivos)} presentes para o Desafio Final.`,
      };
      registrarLog('presente', `${jogador.nome} usou o Trenó Real para resgatar +1 Presente.`);
      salvar();

      if (podeIniciarDesafioFinal(estado)) {
        bloqueado = false;
        abrirDesafioFinal();
        return;
      }

      const casaTreno = estado.tabuleiro[jogador.posicao];
      mostrarResultadoDestaque(
        {
          tipo: 'positivo',
          subtituloTopo: 'Busca Aérea no Trenó',
          jogador,
          dado: null,
          casaNumero: casaTreno.indice + 1,
          casaTipo: casaTreno.tipo,
          titulo: feedbackTurno.titulo,
          texto: feedbackTurno.texto,
          chips: ['+1 Presente', '+15 ★'],
        },
        () => finalizarTurno(),
      );
      return;
    }

    bloqueado = true;
    tocarRolagemDado();

    const dadoEl = container.querySelector('#dado-visual');
    dadoEl?.classList.add('rolando');

    const resultadoDado = Math.floor(Math.random() * 6) + 1;
    for (let f = 0; f < 5; f++) {
      if (dadoEl) {
        const faceTemp = ((resultadoDado + f) % 6) + 1;
        dadoEl.innerHTML = renderizarDadoFaces(faceTemp);
      }
      await esperar(85);
    }

    estado.ultimoDado = resultadoDado;
    jogador.turnosJogados += 1;
    if (dadoEl) {
      dadoEl.classList.remove('rolando');
      dadoEl.innerHTML = renderizarDadoFaces(resultadoDado);
    }

    feedbackTurno = {
      tipo: 'neutro',
      titulo: `${jogador.nome} tirou ${resultadoDado} no dado!`,
      texto: `Avançando ${resultadoDado} casa(s) pela trilha natalina...`,
    };
    registrarLog('dado', `${jogador.nome} rolou ${resultadoDado} no dado.`);
    renderizar();
    await esperar(240);

    await animarMovimento(jogador, resultadoDado);

    const casaAtual = estado.tabuleiro[jogador.posicao];
    await resolverPousoNaCasa(jogador, casaAtual);
  }

  async function resolverPousoNaCasa(jogador, casa) {
    const efeito = obterEfeitoCasa(casa);

    if (efeito.acao === 'carta') {
      tocarCarta();
      const carta = sortearCarta(estado.ultimasCartasIds);
      estado.ultimasCartasIds = [carta.id, ...estado.ultimasCartasIds].slice(0, 6);
      abrirModalCarta(jogador, carta);
      return;
    }

    if (efeito.acao === 'desafio_casa') {
      tocarCarta();
      const desafio = DESAFIOS_DE_CASA[Math.floor(Math.random() * DESAFIOS_DE_CASA.length)];
      abrirModalDesafioCasa(jogador, desafio);
      return;
    }

    if (efeito.acao === 'final') {
      if (!jogador.chegouAoTreno) {
        jogador.chegouAoTreno = true;
        jogador.estrelas = calcularEstrelas(jogador.estrelas, 30);
      }
      if (podeIniciarDesafioFinal(estado)) {
        tocarPresente();
        registrarLog('final', `${jogador.nome} chegou ao Trenó Real com todos os presentes! Desafio Final liberado!`);
        salvar();
        bloqueado = false;
        abrirDesafioFinal();
        return;
      } else {
        // Ajuda cooperativa para garantir ritmo divertido
        estado.presentesColetivos += 2;
        jogador.presentesResgatados += 2;
        tocarPresente();
        registrarLog('final', `${jogador.nome} alcançou o Trenó Real e recuperou +2 Presentes de reserva!`);
        if (podeIniciarDesafioFinal(estado)) {
          salvar();
          bloqueado = false;
          abrirDesafioFinal();
          return;
        }
        feedbackTurno = {
          tipo: 'positivo',
          titulo: `${jogador.nome} chegou ao Trenó Real!`,
          texto: `Ganhou +30 Estrelas e +2 Presentes! Faltam ${estado.metaPresentes - estado.presentesColetivos} presentes para ligar o trenó.`,
        };
        salvar();
        mostrarResultadoDestaque(
          {
            tipo: 'positivo',
            subtituloTopo: `Tirou ${estado.ultimoDado} no dado`,
            jogador,
            dado: estado.ultimoDado,
            casaNumero: casa.indice + 1,
            casaTipo: casa.tipo,
            titulo: casa.titulo,
            texto: feedbackTurno.texto,
            chips: ['+2 Presentes', '+30 ★'],
          },
          () => finalizarTurno(),
        );
        return;
      }
    }

    // Aplica efeito automático comum ou personalizado
    const chipsCasa = [];
    if (efeito.deltaPresentes > 0) {
      estado.presentesColetivos += efeito.deltaPresentes;
      jogador.presentesResgatados += efeito.deltaPresentes;
      chipsCasa.push(`+${efeito.deltaPresentes} Presente${efeito.deltaPresentes > 1 ? 's' : ''}`);
      tocarPresente();
    }
    if (efeito.deltaEstrelas !== 0) {
      jogador.estrelas = calcularEstrelas(jogador.estrelas, efeito.deltaEstrelas);
      chipsCasa.push(`${efeito.deltaEstrelas > 0 ? '+' : ''}${efeito.deltaEstrelas} ★`);
    }
    if (efeito.perderRodada > 0) {
      jogador.rodadasPerdidas += efeito.perderRodada;
      chipsCasa.push('Pausa 1 rodada');
      tocarAtencao();
    }
    if (efeito.deltaCasas !== 0) {
      if (efeito.deltaCasas < 0) tocarAtencao();
      else tocarPresente();
      feedbackTurno = {
        tipo: efeito.deltaCasas > 0 ? 'positivo' : 'atencao',
        titulo: `${jogador.nome} tirou ${estado.ultimoDado} · ${casa.titulo}`,
        texto: efeito.mensagem,
      };
      renderizar();
      await esperar(400);
      await animarMovimento(jogador, efeito.deltaCasas);
      chipsCasa.push(
        efeito.deltaCasas > 0
          ? `Avançou +${efeito.deltaCasas} → Casa ${jogador.posicao + 1}`
          : `Voltou ${Math.abs(efeito.deltaCasas)} → Casa ${jogador.posicao + 1}`,
      );
    } else {
      feedbackTurno = {
        tipo: efeito.perderRodada > 0 ? 'atencao' : 'positivo',
        titulo: `${jogador.nome} tirou ${estado.ultimoDado} · ${casa.titulo}`,
        texto: efeito.mensagem,
      };
    }

    registrarLog(efeito.deltaPresentes > 0 ? 'presente' : 'casa', `${jogador.nome}: ${efeito.mensagem}`);
    salvar();

    if (podeIniciarDesafioFinal(estado)) {
      bloqueado = false;
      abrirDesafioFinal();
      return;
    }

    mostrarResultadoDestaque(
      {
        tipo: feedbackTurno.tipo,
        subtituloTopo: `Tirou ${estado.ultimoDado} no dado`,
        jogador,
        dado: estado.ultimoDado,
        casaNumero: casa.indice + 1,
        casaTipo: casa.tipo,
        titulo: casa.titulo,
        texto: efeito.mensagem,
        chips: chipsCasa,
      },
      () => finalizarTurno(),
    );
  }

  function finalizarTurno() {
    const res = avancarParaProximoTurno(estado);
    estado.indiceJogadorAtual = res.proximoIndice;
    estado.rodadaAtual = res.novaRodada;

    if (res.pulos.length > 0) {
      const nomes = res.pulos.map((p) => p.nome).join(', ');
      registrarLog('pausa', `${nomes} aproveitou a pausa na lareira e volta na próxima rodada.`);
    }

    const proximo = estado.jogadores[estado.indiceJogadorAtual];
    casaInspecionada = estado.tabuleiro[proximo.posicao];
    bloqueado = false;
    salvar();
    renderizar();
  }

  function abrirModalCarta(jogador, carta) {
    modalAberto = true;
    const nomesCategoria = {
      sorte: 'Carta de Sorte',
      azar: 'Carta de Imprevisto',
      desafio: 'Carta de Desafio',
      coletiva: 'Atividade Coletiva',
    };

    let conteudoInteracao = '';
    if (carta.categoria === 'desafio') {
      if (carta.modoGrupo) {
        conteudoInteracao = `
          <div class="modal-opcoes-desafio">
            <button type="button" class="btn-primario-natal" data-desafio-ok="1">Desafio Cumprido! (+1 Presente e +25 ★)</button>
            <button type="button" class="btn-fantasma-natal" data-desafio-ok="0">Pular desta vez (+10 ★ de incentivo)</button>
          </div>
        `;
      } else {
        conteudoInteracao = `
          <div class="modal-opcoes-desafio">
            ${carta.opcoes
              .map(
                (op, i) => `
                  <button type="button" class="btn-opcao-enigma" data-opcao-carta="${i}">
                    ${escaparHtml(op.texto)}
                  </button>
                `,
              )
              .join('')}
          </div>
        `;
      }
    } else {
      conteudoInteracao = `
        <button type="button" id="btn-aplicar-carta" class="btn-primario-natal">
          Aplicar Carta e Continuar
        </button>
      `;
    }

    camadaModal.hidden = false;
    camadaModal.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-cartao carta-tematica-${carta.categoria}" role="dialog" aria-modal="true" aria-labelledby="modal-carta-titulo">
          <div class="carta-topo">
            <span class="carta-categoria-texto">${nomesCategoria[carta.categoria]}</span>
            <span class="carta-jogador-alvo">Para: ${escaparHtml(jogador.nome)}</span>
          </div>
          <h2 id="modal-carta-titulo" class="modal-titulo">${escaparHtml(carta.titulo)}</h2>
          <p class="modal-texto-principal">${escaparHtml(carta.texto)}</p>
          <div id="carta-area-acao">${conteudoInteracao}</div>
        </div>
      </div>
    `;

    const fecharModal = () => {
      camadaModal.hidden = true;
      camadaModal.innerHTML = '';
      modalAberto = false;
    };

    // Carta simples (sorte, azar, coletiva)
    camadaModal.querySelector('#btn-aplicar-carta')?.addEventListener('click', async () => {
      const ef = carta.efeito;
      fecharModal();

      if (carta.categoria === 'coletiva') {
        tocarPresente();
        estado.presentesColetivos += ef.presentes;
        estado.jogadores.forEach((j) => {
          j.estrelas = calcularEstrelas(j.estrelas, ef.pontosPorJogador);
          if (ef.casasTodos) {
            j.posicao = calcularNovaPosicao(j.posicao, ef.casasTodos);
          }
        });
        if (ef.presentes > 0) {
          jogador.presentesResgatados += ef.presentes;
        }
        feedbackTurno = {
          tipo: 'positivo',
          titulo: carta.titulo,
          texto: `Toda a equipe colaborou! +${ef.presentes} Presentes e +${ef.pontosPorJogador} ★ para todos!`,
        };
        registrarLog('coletiva', `${jogador.nome} tirou "${carta.titulo}": equipe inteira ganhou bônus!`);
      } else {
        if (ef.presentes > 0) {
          estado.presentesColetivos += ef.presentes;
          jogador.presentesResgatados += ef.presentes;
        }
        if (ef.pontos !== 0) {
          jogador.estrelas = calcularEstrelas(jogador.estrelas, ef.pontos);
        }
        if (ef.tipo === 'perder_rodada') {
          jogador.rodadasPerdidas += 1;
          tocarAtencao();
        } else if (ef.casas < 0 || ef.pontos < 0) {
          tocarAtencao();
        } else {
          tocarPresente();
        }

        if (ef.casas !== 0) {
          await animarMovimento(jogador, ef.casas);
        }
        feedbackTurno = {
          tipo: ef.casas < 0 || ef.pontos < 0 || ef.tipo === 'perder_rodada' ? 'atencao' : 'positivo',
          titulo: carta.titulo,
          texto: carta.texto,
        };
        registrarLog('carta', `${jogador.nome} usou "${carta.titulo}".`);
      }

      salvar();
      if (podeIniciarDesafioFinal(estado)) {
        bloqueado = false;
        abrirDesafioFinal();
        return;
      }
      renderizar();
      await esperar(400);
      finalizarTurno();
    });

    // Carta de desafio em grupo
    camadaModal.querySelectorAll('[data-desafio-ok]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const venceu = btn.getAttribute('data-desafio-ok') === '1';
        const pacote = venceu ? carta.recompensa : carta.penalidade;
        fecharModal();
        await aplicarRecompensaDesafio(jogador, carta.titulo, venceu, pacote);
      });
    });

    // Carta de enigma com alternativas
    camadaModal.querySelectorAll('[data-opcao-carta]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-opcao-carta'));
        const acertou = Boolean(carta.opcoes[idx]?.correta);
        const pacote = acertou ? carta.recompensa : carta.penalidade;
        fecharModal();
        await aplicarRecompensaDesafio(jogador, carta.titulo, acertou, pacote);
      });
    });
  }

  function abrirModalDesafioCasa(jogador, desafio) {
    modalAberto = true;
    camadaModal.hidden = false;
    camadaModal.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-cartao carta-tematica-desafio" role="dialog" aria-modal="true" aria-labelledby="modal-desafio-titulo">
          <div class="carta-topo">
            <span class="carta-categoria-texto">Desafio da Casa</span>
            <span class="carta-jogador-alvo">${escaparHtml(jogador.nome)}</span>
          </div>
          <h2 id="modal-desafio-titulo" class="modal-titulo">${escaparHtml(desafio.titulo)}</h2>
          <p class="modal-texto-principal">${escaparHtml(desafio.pergunta)}</p>
          <div class="modal-opcoes-desafio">
            ${desafio.opcoes
              .map(
                (op, i) => `
                  <button type="button" class="btn-opcao-enigma" data-opcao-casa="${i}">
                    ${escaparHtml(op.texto)}
                  </button>
                `,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    camadaModal.querySelectorAll('[data-opcao-casa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-opcao-casa'));
        const acertou = Boolean(desafio.opcoes[idx]?.correta);
        camadaModal.hidden = true;
        camadaModal.innerHTML = '';
        modalAberto = false;
        const pacote = acertou
          ? { pontos: 25, presentes: 1, casas: 0 }
          : { pontos: 10, presentes: 0, casas: 0 };
        await aplicarRecompensaDesafio(jogador, desafio.titulo, acertou, pacote);
      });
    });
  }

  async function aplicarRecompensaDesafio(jogador, titulo, acertou, pacote) {
    if (acertou) {
      tocarPresente();
    } else {
      tocarAtencao();
    }

    estado.presentesColetivos += pacote.presentes || 0;
    jogador.presentesResgatados += pacote.presentes || 0;
    jogador.estrelas = calcularEstrelas(jogador.estrelas, pacote.pontos || 0);

    if (pacote.casas) {
      await animarMovimento(jogador, pacote.casas);
    }

    const chipsDesafio = [];
    if (pacote.presentes) chipsDesafio.push(`+${pacote.presentes} Presente`);
    if (pacote.pontos) chipsDesafio.push(`+${pacote.pontos} ★`);
    if (pacote.casas) chipsDesafio.push(`Avançou +${pacote.casas} → Casa ${jogador.posicao + 1}`);

    feedbackTurno = {
      tipo: acertou ? 'positivo' : 'neutro',
      titulo: acertou ? `Desafio vencido: ${titulo}!` : `Quase lá em "${titulo}"!`,
      texto: acertou
        ? `${jogador.nome} ganhou +${pacote.presentes} Presente e +${pacote.pontos} Estrelas!`
        : `${jogador.nome} recebeu +${pacote.pontos} Estrelas de incentivo e segue firme na missão.`,
    };
    registrarLog('desafio', `${jogador.nome} — ${feedbackTurno.titulo}`);
    salvar();

    if (podeIniciarDesafioFinal(estado)) {
      bloqueado = false;
      abrirDesafioFinal();
      return;
    }

    const casaAtual = estado.tabuleiro[jogador.posicao];
    mostrarResultadoDestaque(
      {
        tipo: feedbackTurno.tipo,
        subtituloTopo: acertou ? 'Desafio Concluído!' : 'Incentivo da Oficina',
        jogador,
        dado: null,
        casaNumero: casaAtual.indice + 1,
        casaTipo: casaAtual.tipo,
        titulo: feedbackTurno.titulo,
        texto: feedbackTurno.texto,
        chips: chipsDesafio,
      },
      () => finalizarTurno(),
    );
  }

  function abrirDesafioFinal() {
    estado.fase = 'final_challenge';
    modalAberto = true;
    let etapaIdx = estado.etapaDesafioFinal || 0;
    let dicaVisivel = false;

    function renderizarEtapa() {
      const etapa = ETAPAS_DESAFIO_FINAL[etapaIdx];
      camadaModal.hidden = false;
      camadaModal.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-cartao modal-desafio-final" role="dialog" aria-modal="true" aria-labelledby="titulo-desafio-final">
            <div class="carta-topo">
              <span class="carta-categoria-texto">Missão Coletiva Final · Etapa ${etapaIdx + 1} de ${ETAPAS_DESAFIO_FINAL.length}</span>
              <span class="carta-jogador-alvo">${estado.presentesColetivos} Presentes Prontos!</span>
            </div>
            <h2 id="titulo-desafio-final" class="modal-titulo">${escaparHtml(etapa.titulo)}</h2>
            <p class="modal-texto-principal">${escaparHtml(etapa.enunciado)}</p>
            ${
              dicaVisivel
                ? `<p class="dica-final" role="status">Dica do Noel: ${escaparHtml(etapa.dica)}</p>`
                : ''
            }
            <div class="modal-opcoes-desafio">
              ${etapa.opcoes
                .map(
                  (op, i) => `
                    <button type="button" class="btn-opcao-enigma" data-final-opcao="${i}">
                      ${escaparHtml(op.texto)}
                    </button>
                  `,
                )
                .join('')}
            </div>
          </div>
        </div>
      `;

      camadaModal.querySelectorAll('[data-final-opcao]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-final-opcao'));
          if (etapa.opcoes[idx]?.correta) {
            tocarPresente();
            etapaIdx += 1;
            estado.etapaDesafioFinal = etapaIdx;
            dicaVisivel = false;
            if (etapaIdx >= ETAPAS_DESAFIO_FINAL.length) {
              camadaModal.hidden = true;
              camadaModal.innerHTML = '';
              modalAberto = false;
              estado.fase = 'victory';
              estado.jogadores.forEach((j) => {
                j.estrelas = calcularEstrelas(j.estrelas, 50);
              });
              registrarLog('final', 'O Desafio Final foi concluído! Todos os presentes decolaram e o Natal foi salvo!');
              salvar();
              callbacks.onVitoria(estado);
            } else {
              salvar();
              renderizarEtapa();
            }
          } else {
            tocarAtencao();
            dicaVisivel = true;
            renderizarEtapa();
          }
        });
      });
    }

    renderizarEtapa();
  }

  renderizar();

  if (estado.fase === 'final_challenge' || podeIniciarDesafioFinal(estado)) {
    abrirDesafioFinal();
  }

  return {
    rolarPeloTeclado: () => executarTurnoRolagem(),
    confirmarPeloTeclado: () => {
      if (resultadoDestaque) {
        tocarClique();
        return fecharResultadoDestaque();
      }
      return false;
    },
    reRenderizar: () => renderizar(),
    estaModalAberto: () => modalAberto,
  };
}
