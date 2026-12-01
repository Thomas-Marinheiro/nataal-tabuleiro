import {
  ACESSORIOS,
  CORES_TRAJE,
  EFEITOS_PERSONALIZADOS,
  IMAGENS_CENARIOS,
  MAXIMO_JOGADORES,
  MINIMO_JOGADORES,
  NOMES_PADRAO,
  PERSONAGENS,
} from '../constantes.js';
import { criarAvatarPersonagemSvg } from '../ilustracoes.js';
import { escaparHtml, revisarRegraPersonalizada, revisarTextoSeguro } from '../moderacao.js';
import { tocarClique, tocarPresente, tocarAtencao } from '../audio.js';

/**
 * Cria a lista inicial padrão de 2 jogadores para começar rapidamente.
 */
export function criarJogadoresPadrao() {
  return [
    {
      id: 'j_1',
      nome: 'Estrela',
      personagem: 'elfo',
      cor: 'vermelho',
      acessorio: 'gorro',
    },
    {
      id: 'j_2',
      nome: 'Noelzinho',
      personagem: 'rena',
      cor: 'pinheiro',
      acessorio: 'cachecol',
    },
  ];
}

/**
 * Renderiza a tela de personalização de participantes e criação de casas personalizadas.
 * @param {HTMLElement} container
 * @param {{
 *   jogadores: Array<any>,
 *   regrasPersonalizadas: Array<any>,
 *   onAtualizarJogadores: (lista: Array<any>) => void,
 *   onAtualizarRegras: (lista: Array<any>) => void,
 *   onVoltar: () => void,
 *   onIniciarPartida: () => void,
 * }} contexto
 */
export function renderizarTelaPersonalizacao(container, contexto) {
  let jogadores = contexto.jogadores.map((j) => ({ ...j }));
  let regras = contexto.regrasPersonalizadas.map((r) => ({ ...r }));
  let indiceSelecionado = 0;
  let mensagemErroJogador = '';
  let feedbackRegra = null; // { tipo: 'sucesso' | 'erro', texto: string }

  function atualizarTela() {
    if (indiceSelecionado >= jogadores.length) {
      indiceSelecionado = Math.max(0, jogadores.length - 1);
    }
    const atual = jogadores[indiceSelecionado];
    const persInfo = PERSONAGENS.find((p) => p.id === atual.personagem) || PERSONAGENS[0];

    container.innerHTML = `
      <section class="tela-personalizacao" aria-label="Personalização de jogadores e tabuleiro">
        <div class="fundo-cenario-suave">
          <img src="${IMAGENS_CENARIOS.oficina}" alt="" class="fundo-cenario-img" />
          <div class="fundo-cenario-escuro"></div>
        </div>

        <header class="topo-oficina">
          <div class="topo-oficina-esq">
            <button type="button" id="btn-voltar-titulo" class="btn-fantasma-natal">
              ← Voltar
            </button>
            <div>
              <h1 class="titulo-pagina">Oficina de Preparação</h1>
              <p class="subtitulo-pagina">Personalize até ${MAXIMO_JOGADORES} participantes e crie regras seguras para o tabuleiro</p>
            </div>
          </div>

          <button type="button" id="btn-comecar-jogo" class="btn-primario-natal">
            Começar Aventura →
          </button>
        </header>

        <div class="grade-personalizacao">
          <!-- COLUNA ESQUERDA: JOGADORES -->
          <section class="painel-oficina" aria-labelledby="titulo-jogadores">
            <div class="painel-cabecalho">
              <div>
                <h2 id="titulo-jogadores" class="painel-titulo">Participantes (${jogadores.length}/${MAXIMO_JOGADORES})</h2>
                <p class="painel-dica">Cada pessoa escolhe nome, personagem, cor e acessório.</p>
              </div>
              <button
                type="button"
                id="btn-adicionar-jogador"
                class="btn-secundario-natal btn-compacto"
                ${jogadores.length >= MAXIMO_JOGADORES ? 'disabled' : ''}
              >
                + Adicionar Jogador
              </button>
            </div>

            <div class="lista-abas-jogadores" role="tablist" aria-label="Lista de participantes">
              ${jogadores
                .map((j, idx) => {
                  const ativo = idx === indiceSelecionado;
                  return `
                    <button
                      type="button"
                      role="tab"
                      aria-selected="${ativo ? 'true' : 'false'}"
                      class="aba-jogador ${ativo ? 'ativa' : ''}"
                      data-indice-jogador="${idx}"
                    >
                      <span class="aba-avatar-mini">${criarAvatarPersonagemSvg({ ...j, tamanho: 32 })}</span>
                      <span class="aba-nome">${escaparHtml(j.nome)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div class="editor-jogador">
              <div class="preview-personagem-cartao">
                <div class="preview-avatar-grande" id="preview-avatar-box">
                  ${criarAvatarPersonagemSvg({ ...atual, tamanho: 124 })}
                </div>
                <strong class="preview-nome-destaque">${escaparHtml(atual.nome)}</strong>
                <span class="preview-lema">${escaparHtml(persInfo.nome)} · ${escaparHtml(persInfo.lema)}</span>
                ${
                  jogadores.length > MINIMO_JOGADORES
                    ? `<button type="button" id="btn-remover-jogador" class="btn-perigo-suave">Remover ${escaparHtml(atual.nome)}</button>`
                    : ''
                }
              </div>

              <div class="controles-jogador">
                <div class="campo-grupo">
                  <label for="input-nome-jogador" class="campo-rotulo">Nome do Participante</label>
                  <input
                    id="input-nome-jogador"
                    type="text"
                    maxlength="18"
                    class="campo-entrada"
                    value="${escaparHtml(atual.nome)}"
                    placeholder="Ex: Estrela"
                  />
                  ${mensagemErroJogador ? `<p class="msg-erro" role="alert">${escaparHtml(mensagemErroJogador)}</p>` : ''}
                </div>

                <div class="campo-grupo">
                  <span class="campo-rotulo">Personagem</span>
                  <div class="grade-opcoes-personagem">
                    ${PERSONAGENS.map(
                      (p) => `
                        <button
                          type="button"
                          class="opcao-chip ${atual.personagem === p.id ? 'selecionado' : ''}"
                          data-personagem="${p.id}"
                        >
                          <span class="chip-mini-avatar">${criarAvatarPersonagemSvg({ personagem: p.id, cor: atual.cor, acessorio: atual.acessorio, tamanho: 28 })}</span>
                          <span>${escaparHtml(p.nome)}</span>
                        </button>
                      `,
                    ).join('')}
                  </div>
                </div>

                <div class="campo-grupo">
                  <span class="campo-rotulo">Cor do Traje</span>
                  <div class="grade-cores">
                    ${CORES_TRAJE.map(
                      (c) => `
                        <button
                          type="button"
                          class="bolinha-cor ${atual.cor === c.id ? 'selecionada' : ''}"
                          style="background-color: ${c.hex}; border-color: ${c.borda};"
                          data-cor="${c.id}"
                          aria-label="Cor ${escaparHtml(c.nome)}"
                          title="${escaparHtml(c.nome)}"
                        ></button>
                      `,
                    ).join('')}
                  </div>
                </div>

                <div class="campo-grupo">
                  <span class="campo-rotulo">Acessório Especial</span>
                  <div class="grade-opcoes-acessorio">
                    ${ACESSORIOS.map(
                      (a) => `
                        <button
                          type="button"
                          class="opcao-chip ${atual.acessorio === a.id ? 'selecionado' : ''}"
                          data-acessorio="${a.id}"
                        >
                          ${escaparHtml(a.nome)}
                        </button>
                      `,
                    ).join('')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- COLUNA DIREITA: CASAS PERSONALIZADAS COM REVISÃO -->
          <section class="painel-oficina" aria-labelledby="titulo-regras">
            <div class="painel-cabecalho">
              <div>
                <h2 id="titulo-regras" class="painel-titulo">Casas Personalizadas (${regras.length}/10)</h2>
                <p class="painel-dica">Crie casas especiais para o tabuleiro. Toda regra passa por revisão automática de segurança.</p>
              </div>
            </div>

            <form id="form-regra-personalizada" class="form-regra" novalidate>
              <div class="linha-dupla">
                <div class="campo-grupo">
                  <label for="input-regra-nome" class="campo-rotulo">Nome da Casa</label>
                  <input
                    id="input-regra-nome"
                    type="text"
                    maxlength="32"
                    class="campo-entrada"
                    placeholder="Ex: Atalho de Trenó"
                    required
                  />
                </div>

                <div class="campo-grupo">
                  <label for="select-regra-autor" class="campo-rotulo">Criada por</label>
                  <select id="select-regra-autor" class="campo-entrada">
                    ${jogadores
                      .map((j) => `<option value="${escaparHtml(j.nome)}">${escaparHtml(j.nome)}</option>`)
                      .join('')}
                    <option value="Grupo">Todo o Grupo</option>
                  </select>
                </div>
              </div>

              <div class="campo-grupo">
                <label for="input-regra-desc" class="campo-rotulo">Descrição da Regra</label>
                <input
                  id="input-regra-desc"
                  type="text"
                  maxlength="110"
                  class="campo-entrada"
                  placeholder="Ex: Pegou carona no trenó mágico da oficina!"
                  required
                />
              </div>

              <div class="campo-grupo">
                <label for="select-regra-efeito" class="campo-rotulo">Efeito Automático no Tabuleiro</label>
                <select id="select-regra-efeito" class="campo-entrada">
                  ${EFEITOS_PERSONALIZADOS.map(
                    (e) => `<option value="${e.id}">${escaparHtml(e.nome)} — ${escaparHtml(e.resumo)}</option>`,
                  ).join('')}
                </select>
              </div>

              ${
                feedbackRegra
                  ? `<div class="alerta-revisao ${feedbackRegra.tipo}" role="status">
                       <strong>${feedbackRegra.tipo === 'sucesso' ? 'Aprovada na Revisão:' : 'Bloqueada na Revisão:'}</strong>
                       <span>${escaparHtml(feedbackRegra.texto)}</span>
                     </div>`
                  : ''
              }

              <button type="submit" id="btn-adicionar-regra" class="btn-secundario-natal">
                Revisar e Adicionar Casa
              </button>
            </form>

            <div class="lista-regras-wrap">
              <h3 class="subtitulo-lista">Regras Aprovadas para o Tabuleiro</h3>
              ${
                regras.length === 0
                  ? `<p class="lista-vazia">Nenhuma casa personalizada criada ainda. As 6 casas especiais do tabuleiro darão +15 Estrelas se ficarem vazias.</p>`
                  : `<ul class="lista-regras">
                      ${regras
                        .map((r, idx) => {
                          const ef = EFEITOS_PERSONALIZADOS.find((e) => e.id === r.efeito);
                          return `
                            <li class="item-regra">
                              <div class="item-regra-info">
                                <div class="item-regra-topo">
                                  <strong>${escaparHtml(r.nome)}</strong>
                                  <span class="regra-meta">por ${escaparHtml(r.autor)} · ${escaparHtml(ef ? ef.nome : r.efeito)}</span>
                                </div>
                                <p class="item-regra-desc">${escaparHtml(r.descricao)}</p>
                              </div>
                              <button
                                type="button"
                                class="btn-remover-regra"
                                data-remover-regra="${idx}"
                                aria-label="Remover regra ${escaparHtml(r.nome)}"
                              >
                                Excluir
                              </button>
                            </li>
                          `;
                        })
                        .join('')}
                    </ul>`
              }
            </div>
          </section>
        </div>
      </section>
    `;

    vincularEventos();
  }

  function vincularEventos() {
    container.querySelector('#btn-voltar-titulo')?.addEventListener('click', () => {
      tocarClique();
      contexto.onVoltar();
    });

    container.querySelector('#btn-comecar-jogo')?.addEventListener('click', () => {
      // Valida nomes de todos os jogadores antes de iniciar
      for (let i = 0; i < jogadores.length; i++) {
        const rev = revisarTextoSeguro(jogadores[i].nome, {
          minimo: 2,
          maximo: 18,
          rotulo: `O nome do jogador ${i + 1}`,
        });
        if (!rev.aprovado) {
          indiceSelecionado = i;
          mensagemErroJogador = rev.motivo;
          tocarAtencao();
          atualizarTela();
          return;
        }
        jogadores[i].nome = rev.textoLimpo;
      }
      contexto.onAtualizarJogadores(jogadores);
      contexto.onAtualizarRegras(regras);
      tocarPresente();
      contexto.onIniciarPartida();
    });

    container.querySelectorAll('[data-indice-jogador]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        indiceSelecionado = Number(btn.getAttribute('data-indice-jogador'));
        mensagemErroJogador = '';
        atualizarTela();
      });
    });

    container.querySelector('#btn-adicionar-jogador')?.addEventListener('click', () => {
      if (jogadores.length >= MAXIMO_JOGADORES) return;
      tocarClique();
      const idx = jogadores.length;
      jogadores.push({
        id: `j_${Date.now()}_${idx}`,
        nome: NOMES_PADRAO[idx] || `Ajudante ${idx + 1}`,
        personagem: PERSONAGENS[idx % PERSONAGENS.length].id,
        cor: CORES_TRAJE[idx % CORES_TRAJE.length].id,
        acessorio: ACESSORIOS[idx % ACESSORIOS.length].id,
      });
      indiceSelecionado = jogadores.length - 1;
      mensagemErroJogador = '';
      contexto.onAtualizarJogadores(jogadores);
      atualizarTela();
    });

    container.querySelector('#btn-remover-jogador')?.addEventListener('click', () => {
      if (jogadores.length <= MINIMO_JOGADORES) return;
      tocarClique();
      jogadores.splice(indiceSelecionado, 1);
      indiceSelecionado = Math.max(0, indiceSelecionado - 1);
      mensagemErroJogador = '';
      contexto.onAtualizarJogadores(jogadores);
      atualizarTela();
    });

    const inputNome = /** @type {HTMLInputElement | null} */ (
      container.querySelector('#input-nome-jogador')
    );
    inputNome?.addEventListener('input', () => {
      const valor = inputNome.value;
      jogadores[indiceSelecionado].nome = valor;
      const rev = revisarTextoSeguro(valor, { minimo: 2, maximo: 18, rotulo: 'O nome' });
      mensagemErroJogador = rev.aprovado ? '' : rev.motivo;
      const nomeDestaque = container.querySelector('.preview-nome-destaque');
      if (nomeDestaque) nomeDestaque.textContent = valor || 'Sem nome';
      const abaAtiva = container.querySelector(`.aba-jogador[data-indice-jogador="${indiceSelecionado}"] .aba-nome`);
      if (abaAtiva) abaAtiva.textContent = valor || 'Sem nome';
      contexto.onAtualizarJogadores(jogadores);
    });

    container.querySelectorAll('[data-personagem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        jogadores[indiceSelecionado].personagem = btn.getAttribute('data-personagem');
        contexto.onAtualizarJogadores(jogadores);
        atualizarTela();
      });
    });

    container.querySelectorAll('[data-cor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        jogadores[indiceSelecionado].cor = btn.getAttribute('data-cor');
        contexto.onAtualizarJogadores(jogadores);
        atualizarTela();
      });
    });

    container.querySelectorAll('[data-acessorio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        jogadores[indiceSelecionado].acessorio = btn.getAttribute('data-acessorio');
        contexto.onAtualizarJogadores(jogadores);
        atualizarTela();
      });
    });

    const formRegra = container.querySelector('#form-regra-personalizada');
    formRegra?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (regras.length >= 10) {
        feedbackRegra = {
          tipo: 'erro',
          texto: 'Limite máximo de 10 regras personalizadas atingido.',
        };
        tocarAtencao();
        atualizarTela();
        return;
      }

      const nome = /** @type {HTMLInputElement} */ (container.querySelector('#input-regra-nome')).value;
      const descricao = /** @type {HTMLInputElement} */ (container.querySelector('#input-regra-desc')).value;
      const efeito = /** @type {HTMLSelectElement} */ (container.querySelector('#select-regra-efeito')).value;
      const autor = /** @type {HTMLSelectElement} */ (container.querySelector('#select-regra-autor')).value;

      const resultado = revisarRegraPersonalizada({ nome, descricao, efeito, autor });
      if (!resultado.aprovado || !resultado.regraLimpa) {
        feedbackRegra = {
          tipo: 'erro',
          texto: resultado.erros.join(' '),
        };
        tocarAtencao();
        atualizarTela();
        return;
      }

      regras.push(resultado.regraLimpa);
      feedbackRegra = {
        tipo: 'sucesso',
        texto: `"${resultado.regraLimpa.nome}" foi aprovada e adicionada ao tabuleiro!`,
      };
      contexto.onAtualizarRegras(regras);
      tocarPresente();
      atualizarTela();
    });

    container.querySelectorAll('[data-remover-regra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        const idx = Number(btn.getAttribute('data-remover-regra'));
        regras.splice(idx, 1);
        feedbackRegra = null;
        contexto.onAtualizarRegras(regras);
        atualizarTela();
      });
    });
  }

  atualizarTela();
}
