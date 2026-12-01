import {
  CORES_TRAJE,
  ETAPAS_DESAFIO_FINAL,
  IMAGENS_CENARIOS,
  TOTAL_CASAS_TABULEIRO,
  TRILHA_COORDENADAS,
} from '../constantes.js';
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
  tocarPresente,
  tocarRolagemDado,
} from '../audio.js';

/**
 * Controlador da partida online sincronizada via WebSocket (estado autoritativo no servidor).
 */
export function criarControladorTabuleiroOnline(container, camadaModal, callbacks) {
  let salaAtual = null;
  let meuJogadorId = null;
  let abaLateral = 'jogadores';
  let indiceCasaInspecionada = 0;
  let ultimoIdJogadaTocada = null;
  let resultadoVisivel = false;

  function gerarCaminhoTrilhaSvg() {
    const pontos = TRILHA_COORDENADAS.map((c) => `${c.x * 10},${c.y * 6}`).join(' L ');
    return `
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" class="trilha-svg-conector" aria-hidden="true">
        <path d="M ${pontos}" fill="none" stroke="rgba(120, 63, 24, 0.25)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M ${pontos}" fill="none" stroke="#fff7ed" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="14 10"/>
      </svg>
    `;
  }

  function calcularDeslocamentoPeao(estado, indiceCasa, indiceJogador) {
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

  function renderizarModalPendencia() {
    const pend = salaAtual?.pendenciaAtual;
    if (!pend) {
      camadaModal.hidden = true;
      camadaModal.innerHTML = '';
      return;
    }

    const estado = salaAtual.estadoPartida;
    const ehMinhaVez = pend.jogadorId === meuJogadorId;
    const jogadorAlvo = estado.jogadores.find((j) => j.id === pend.jogadorId);

    if (pend.tipo === 'carta') {
      const carta = pend.carta;
      const nomesCategoria = {
        sorte: 'Carta de Sorte',
        azar: 'Carta de Imprevisto',
        desafio: 'Carta de Desafio',
        coletiva: 'Atividade Coletiva',
      };

      let acoesHtml = `<p class="aviso-aguardando-modal">Aguardando ${escaparHtml(jogadorAlvo?.nome || 'o jogador')} resolver esta carta...</p>`;
      if (ehMinhaVez) {
        if (carta.categoria === 'desafio') {
          if (carta.modoGrupo) {
            acoesHtml = `
              <div class="modal-opcoes-desafio">
                <button type="button" class="btn-primario-natal" data-online-carta-grupo="1">Desafio Cumprido! (+1 Presente e +25 ★)</button>
                <button type="button" class="btn-fantasma-natal" data-online-carta-grupo="0">Pular desta vez (+10 ★)</button>
              </div>
            `;
          } else {
            acoesHtml = `
              <div class="modal-opcoes-desafio">
                ${carta.opcoes
                  .map(
                    (op, i) => `
                      <button type="button" class="btn-opcao-enigma" data-online-carta-opcao="${i}">
                        ${escaparHtml(op.texto)}
                      </button>
                    `,
                  )
                  .join('')}
              </div>
            `;
          }
        } else {
          acoesHtml = `<button type="button" id="btn-online-aplicar-carta" class="btn-primario-natal">Aplicar Carta e Continuar</button>`;
        }
      }

      camadaModal.hidden = false;
      camadaModal.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-cartao carta-tematica-${carta.categoria}" role="dialog" aria-modal="true" aria-labelledby="modal-carta-titulo">
            <div class="carta-topo">
              <span class="carta-categoria-texto">${nomesCategoria[carta.categoria]}</span>
              <span class="carta-jogador-alvo">Para: ${escaparHtml(jogadorAlvo?.nome || '')}</span>
            </div>
            <h2 id="modal-carta-titulo" class="modal-titulo">${escaparHtml(carta.titulo)}</h2>
            <p class="modal-texto-principal">${escaparHtml(carta.texto)}</p>
            <div>${acoesHtml}</div>
          </div>
        </div>
      `;

      camadaModal.querySelector('#btn-online-aplicar-carta')?.addEventListener('click', () => {
        callbacks.onResolverCarta({});
      });
      camadaModal.querySelectorAll('[data-online-carta-grupo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onResolverCarta({ venceu: btn.getAttribute('data-online-carta-grupo') === '1' });
        });
      });
      camadaModal.querySelectorAll('[data-online-carta-opcao]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onResolverCarta({ opcaoIdx: Number(btn.getAttribute('data-online-carta-opcao')) });
        });
      });
      return;
    }

    if (pend.tipo === 'desafio_casa') {
      const desafio = pend.desafio;
      camadaModal.hidden = false;
      camadaModal.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-cartao carta-tematica-desafio" role="dialog" aria-modal="true" aria-labelledby="modal-desafio-titulo">
            <div class="carta-topo">
              <span class="carta-categoria-texto">Desafio da Casa</span>
              <span class="carta-jogador-alvo">${escaparHtml(jogadorAlvo?.nome || '')}</span>
            </div>
            <h2 id="modal-desafio-titulo" class="modal-titulo">${escaparHtml(desafio.titulo)}</h2>
            <p class="modal-texto-principal">${escaparHtml(desafio.pergunta)}</p>
            ${
              ehMinhaVez
                ? `<div class="modal-opcoes-desafio">
                    ${desafio.opcoes
                      .map(
                        (op, i) => `
                          <button type="button" class="btn-opcao-enigma" data-online-desafio-casa="${i}">
                            ${escaparHtml(op.texto)}
                          </button>
                        `,
                      )
                      .join('')}
                  </div>`
                : `<p class="aviso-aguardando-modal">Aguardando ${escaparHtml(jogadorAlvo?.nome || 'o jogador')} responder...</p>`
            }
          </div>
        </div>
      `;
      camadaModal.querySelectorAll('[data-online-desafio-casa]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onResolverDesafioCasa(Number(btn.getAttribute('data-online-desafio-casa')));
        });
      });
      return;
    }

    if (pend.tipo === 'final_challenge') {
      const etapaIdx = pend.etapaIdx || 0;
      const etapa = ETAPAS_DESAFIO_FINAL[etapaIdx];
      if (!etapa) return;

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
              pend.dicaVisivel
                ? `<p class="dica-final" role="status">Dica do Noel: ${escaparHtml(etapa.dica)}</p>`
                : ''
            }
            <div class="modal-opcoes-desafio">
              ${etapa.opcoes
                .map(
                  (op, i) => `
                    <button type="button" class="btn-opcao-enigma" data-online-final="${i}">
                      ${escaparHtml(op.texto)}
                    </button>
                  `,
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
      camadaModal.querySelectorAll('[data-online-final]').forEach((btn) => {
        btn.addEventListener('click', () => {
          callbacks.onResponderFinal(Number(btn.getAttribute('data-online-final')));
        });
      });
    }
  }

  function renderizar() {
    if (!salaAtual || !salaAtual.estadoPartida) return;
    const estado = salaAtual.estadoPartida;
    const jogadorAtual = estado.jogadores[estado.indiceJogadorAtual];
    const ehMinhaVez = jogadorAtual?.id === meuJogadorId && !salaAtual.pendenciaAtual;
    const ehAnfitriao = salaAtual.hostJogadorId === meuJogadorId;
    const participanteAtual = salaAtual.participantes.find((p) => p.id === jogadorAtual?.id);
    const jogadorAtualAusente = Boolean(participanteAtual && !participanteAtual.conectado);

    const casaInspecionada = estado.tabuleiro[indiceCasaInspecionada] || estado.tabuleiro[0];
    const progressoPct = Math.min(
      100,
      Math.round((estado.presentesColetivos / estado.metaPresentes) * 100),
    );
    const somLigado = estaSomAtivo();
    const feedback = salaAtual.ultimaJogada?.feedback || {
      tipo: 'neutro',
      titulo: `Vez de ${jogadorAtual.nome}`,
      texto: ehMinhaVez ? 'Sua vez! Role o dado de 6 faces!' : `Aguardando ${jogadorAtual.nome} rolar o dado.`,
    };

    container.innerHTML = `
      <div class="tela-jogo" aria-label="Tabuleiro Online Missão: Salvar o Natal">
        <header class="hud-topo">
          <div class="hud-bloco-marca">
            <span class="hud-titulo-jogo">Sala ${escaparHtml(salaAtual.codigo)}</span>
            <span class="hud-rodada tabular-nums">Rodada ${estado.rodadaAtual}</span>
          </div>

          <div class="hud-meta-coletiva" aria-label="Progresso coletivo de presentes">
            <div class="hud-meta-rotulo">
              <span class="hud-meta-icone">${criarIconePresenteSvg(22)}</span>
              <span>Presentes Recuperados</span>
              <strong class="tabular-nums">${estado.presentesColetivos} / ${estado.metaPresentes}</strong>
            </div>
            <div class="barra-progresso-trilha" role="progressbar" aria-valuenow="${estado.presentesColetivos}" aria-valuemin="0" aria-valuemax="${estado.metaPresentes}">
              <div class="barra-progresso-preenchimento" style="width: ${progressoPct}%"></div>
            </div>
          </div>

          <div class="hud-turno-ativo">
            <div class="hud-turno-avatar">${criarAvatarPersonagemSvg({ ...jogadorAtual, tamanho: 38 })}</div>
            <div class="hud-turno-texto">
              <span class="hud-turno-kicker">Turno Atual</span>
              <strong>${escaparHtml(jogadorAtual.nome)}${jogadorAtual.id === meuJogadorId ? ' (Você)' : ''}</strong>
            </div>
            <div class="hud-turno-estrelas tabular-nums">
              ${criarIconeEstrelaSvg(18)}
              <span>${jogadorAtual.estrelas}</span>
            </div>
          </div>

          <div class="hud-utilidades">
            <button type="button" id="btn-online-regras" class="btn-hud-texto">Regras</button>
            <button type="button" id="btn-online-som" class="btn-icone-hud" aria-label="${somLigado ? 'Desativar som' : 'Ativar som'}">
              ${somLigado ? '🔊' : '🔇'}
            </button>
            <button type="button" id="btn-online-sair" class="btn-hud-texto">Sair</button>
          </div>
        </header>

        <div class="jogo-corpo">
          <section class="palco-tabuleiro-wrap" aria-label="Tabuleiro da Vila Natalina e Oficina">
            <div class="palco-tabuleiro">
              <img src="${IMAGENS_CENARIOS.vila}" alt="" class="tabuleiro-fundo-img" />
              <div class="tabuleiro-filtro-suave" aria-hidden="true"></div>

              <div class="zona-etiqueta zona-vila">Vila Nevada (1–10)</div>
              <div class="zona-etiqueta zona-oficina">Oficina do Noel (11–20)</div>
              <div class="zona-etiqueta zona-cume">Cume do Trenó (21–28)</div>

              ${gerarCaminhoTrilhaSvg()}

              <div class="camada-casas">
                ${estado.tabuleiro
                  .map((casa, idx) => {
                    const coord = TRILHA_COORDENADAS[idx];
                    const temJogadorAtual = jogadorAtual.posicao === idx;
                    const selecionada = indiceCasaInspecionada === idx;
                    return `
                      <button
                        type="button"
                        class="casa-nodo tipo-${casa.tipo} ${casa.personalizadaAtiva ? 'custom-ativa' : ''} ${temJogadorAtual ? 'casa-ativa' : ''} ${selecionada ? 'casa-selecionada' : ''}"
                        style="left: ${coord.x}%; top: ${coord.y}%;"
                        data-online-casa="${idx}"
                        aria-label="Casa ${idx + 1}: ${escaparHtml(casa.titulo)}"
                      >
                        <span class="casa-numero tabular-nums">${idx + 1}</span>
                        <span class="casa-icone">${criarIconeCasaSvg(casa.tipo)}</span>
                        <span class="casa-rotulo-curto">${escaparHtml(casa.titulo)}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>

              <div class="camada-peoes">
                ${estado.jogadores
                  .map((j, idx) => {
                    const coord = TRILHA_COORDENADAS[j.posicao];
                    const offset = calcularDeslocamentoPeao(estado, j.posicao, idx);
                    const paleta = CORES_TRAJE.find((c) => c.id === j.cor) || CORES_TRAJE[0];
                    const ativo = idx === estado.indiceJogadorAtual;
                    return `
                      <div
                        class="peao-jogador ${ativo ? 'peao-ativo' : ''}"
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
                resultadoVisivel && salaAtual.ultimaJogada && !salaAtual.pendenciaAtual
                  ? (() => {
                      const jg = salaAtual.ultimaJogada;
                      const fb = jg.feedback || feedback;
                      return `
                        <div class="overlay-resultado-board" id="overlay-resultado-board" role="status" aria-live="polite">
                          <div class="cartao-resultado-board tipo-${fb.tipo}">
                            <div class="resultado-board-topo">
                              <div class="resultado-jogador-badge">
                                ${criarAvatarPersonagemSvg({
                                  personagem: jg.personagem || jogadorAtual.personagem,
                                  cor: jg.cor || jogadorAtual.cor,
                                  acessorio: jg.acessorio || jogadorAtual.acessorio,
                                  tamanho: 42,
                                })}
                                <div>
                                  <span class="resultado-kicker">${jg.dado ? `Tirou ${jg.dado} no dado` : 'Resultado da Jogada'}</span>
                                  <strong class="resultado-jogador-nome">${escaparHtml(jg.jogadorNome || jogadorAtual.nome)}</strong>
                                </div>
                              </div>
                              ${
                                jg.dado
                                  ? `<div class="resultado-dado-mini" aria-label="Dado ${jg.dado}">${renderizarDadoFaces(jg.dado)}</div>`
                                  : ''
                              }
                            </div>

                            <div class="resultado-casa-destaque">
                              <span class="resultado-casa-icone tipo-${jg.casaTipo || 'inicio'}">
                                ${criarIconeCasaSvg(jg.casaTipo || 'inicio')}
                              </span>
                              <div>
                                <span class="resultado-casa-tag">Casa ${jg.casaNumero || 1}</span>
                                <h3 class="resultado-titulo">${escaparHtml(jg.casaTitulo || fb.titulo)}</h3>
                              </div>
                            </div>

                            <p class="resultado-descricao">${escaparHtml(fb.texto)}</p>

                            ${
                              jg.chips?.length
                                ? `<div class="resultado-chips">
                                    ${jg.chips.map((c) => `<span class="resultado-chip">${escaparHtml(c)}</span>`).join('')}
                                  </div>`
                                : ''
                            }

                            <button type="button" id="btn-fechar-resultado-jogada" class="btn-primario-natal btn-grande">
                              Continuar (Espaço)
                            </button>
                          </div>
                        </div>
                      `;
                    })()
                  : ''
              }
            </div>

            <div class="rodape-tabuleiro-duplo">
              <div class="faixa-resultado-board tipo-${feedback.tipo}" id="faixa-resultado-board" role="status">
                <div class="faixa-resultado-texto">
                  <span class="faixa-resultado-kicker">Último Acontecimento</span>
                  <strong>${escaparHtml(feedback.titulo)}</strong>
                  <span>${escaparHtml(feedback.texto)}</span>
                </div>
              </div>

              <div class="inspetor-casa">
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

          <aside class="dock-lateral">
            <div class="painel-dado">
              <div class="dado-palco">
                <div class="dado-visual" aria-live="polite" aria-label="Resultado do dado: ${estado.ultimoDado}">
                  ${renderizarDadoFaces(estado.ultimoDado)}
                </div>
                <div class="dado-acoes">
                  <button
                    type="button"
                    id="btn-online-rolar"
                    class="btn-primario-natal btn-rolar"
                    ${ehMinhaVez ? '' : 'disabled'}
                  >
                    ${
                      ehMinhaVez
                        ? jogadorAtual.chegouAoTreno && estado.presentesColetivos < estado.metaPresentes
                          ? 'Buscar Presente no Trenó'
                          : 'Rolar Dado (Espaço)'
                        : `Vez de ${escaparHtml(jogadorAtual.nome)}`
                    }
                  </button>
                  <span class="dado-dica-turno">
                    ${ehMinhaVez ? 'É a sua vez de jogar!' : `Aguardando ${escaparHtml(jogadorAtual.nome)}...`}
                  </span>
                </div>
              </div>

              ${
                ehAnfitriao && jogadorAtualAusente
                  ? `<button type="button" id="btn-online-pular-ausente" class="btn-perigo-suave">
                       Avançar Turno (${escaparHtml(jogadorAtual.nome)} ausente)
                     </button>`
                  : ''
              }

              <div class="cartao-feedback feedback-${feedback.tipo}" role="status">
                <strong>${escaparHtml(feedback.titulo)}</strong>
                <p>${escaparHtml(feedback.texto)}</p>
              </div>
            </div>

            <div class="painel-abas-dock">
              <div class="abas-dock-topo" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected="${abaLateral === 'jogadores' ? 'true' : 'false'}"
                  class="aba-dock-btn ${abaLateral === 'jogadores' ? 'ativa' : ''}"
                  data-online-aba="jogadores"
                >
                  Jogadores (${estado.jogadores.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected="${abaLateral === 'historico' ? 'true' : 'false'}"
                  class="aba-dock-btn ${abaLateral === 'historico' ? 'ativa' : ''}"
                  data-online-aba="historico"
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
                            const part = salaAtual.participantes.find((p) => p.id === j.id);
                            return `
                              <li class="item-jogador-dock ${ativo ? 'ativo' : ''}">
                                <div class="jogador-dock-avatar">${criarAvatarPersonagemSvg({ ...j, tamanho: 36 })}</div>
                                <div class="jogador-dock-info">
                                  <div class="jogador-dock-linha1">
                                    <strong>${escaparHtml(j.nome)}${j.id === meuJogadorId ? ' (Você)' : ''}</strong>
                                    ${part && !part.conectado ? '<span class="tag-pausa">Ausente</span>' : j.rodadasPerdidas > 0 ? '<span class="tag-pausa">Pausa 1 turno</span>' : ''}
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

    container.querySelector('#btn-online-regras')?.addEventListener('click', () => {
      tocarClique();
      callbacks.onAbrirRegras();
    });

    container.querySelector('#btn-online-som')?.addEventListener('click', () => {
      alternarSom();
      renderizar();
    });

    container.querySelector('#btn-online-sair')?.addEventListener('click', () => {
      tocarClique();
      callbacks.onSairSala();
    });

    container.querySelector('#btn-online-rolar')?.addEventListener('click', () => {
      resultadoVisivel = false;
      tocarRolagemDado();
      callbacks.onRolarDado();
    });

    container.querySelector('#btn-fechar-resultado-jogada')?.addEventListener('click', () => {
      tocarClique();
      resultadoVisivel = false;
      renderizar();
    });

    container.querySelector('#btn-online-pular-ausente')?.addEventListener('click', () => {
      tocarClique();
      callbacks.onPularAusente();
    });

    container.querySelectorAll('[data-online-casa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        indiceCasaInspecionada = Number(btn.getAttribute('data-online-casa'));
        renderizar();
      });
    });

    container.querySelectorAll('[data-online-aba]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        abaLateral = btn.getAttribute('data-online-aba') || 'jogadores';
        renderizar();
      });
    });

    renderizarModalPendencia();
  }

  return {
    atualizarSala: (novaSala, idJogador) => {
      salaAtual = novaSala;
      meuJogadorId = idJogador;

      const jogadaId = novaSala?.ultimaJogada?.id;
      if (jogadaId && jogadaId !== ultimoIdJogadaTocada) {
        ultimoIdJogadaTocada = jogadaId;
        const origem = novaSala.ultimaJogada?.origem;
        const tipoFb = novaSala.ultimaJogada?.feedback?.tipo;
        if (novaSala.pendenciaAtual?.tipo === 'carta' || novaSala.pendenciaAtual?.tipo === 'desafio_casa') {
          resultadoVisivel = false;
          tocarCarta();
        } else {
          if (origem === 'casa' || origem === 'treno' || origem === 'desafio') {
            resultadoVisivel = true;
          }
          if (tipoFb === 'positivo') {
            tocarPresente();
          } else if (tipoFb === 'atencao') {
            tocarAtencao();
          }
        }
        const jogadorDaVez = novaSala.estadoPartida?.jogadores?.[novaSala.estadoPartida.indiceJogadorAtual];
        if (jogadorDaVez) {
          indiceCasaInspecionada = jogadorDaVez.posicao;
        }
      } else if (novaSala?.pendenciaAtual) {
        resultadoVisivel = false;
      }

      renderizar();
    },
    rolarPeloTeclado: () => {
      if (!salaAtual || salaAtual.pendenciaAtual || resultadoVisivel) return;
      const estado = salaAtual.estadoPartida;
      const jogadorAtual = estado?.jogadores?.[estado.indiceJogadorAtual];
      if (jogadorAtual?.id === meuJogadorId) {
        tocarRolagemDado();
        callbacks.onRolarDado();
      }
    },
    confirmarPeloTeclado: () => {
      if (resultadoVisivel && !salaAtual?.pendenciaAtual) {
        tocarClique();
        resultadoVisivel = false;
        renderizar();
        return true;
      }
      return false;
    },
    reRenderizar: () => renderizar(),
    estaModalAberto: () => Boolean(salaAtual?.pendenciaAtual) || resultadoVisivel,
  };
}
