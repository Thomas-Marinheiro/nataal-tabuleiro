import {
  ACESSORIOS,
  CORES_TRAJE,
  EFEITOS_PERSONALIZADOS,
  IMAGENS_CENARIOS,
  MAXIMO_JOGADORES,
  PERSONAGENS,
} from '../constantes.js';
import { criarAvatarPersonagemSvg } from '../ilustracoes.js';
import { escaparHtml } from '../moderacao.js';
import { tocarAtencao, tocarClique, tocarPresente } from '../audio.js';

/**
 * Renderiza a tela inicial de Sala Online (criar sala ou entrar por código)
 * e, quando conectado, o lobby em tempo real com link de convite.
 */
export function renderizarTelaSalaOnline(container, contexto) {
  const {
    sala,
    meuJogadorId,
    codigoConviteInicial,
    erroSala,
    feedbackRegra,
    statusConexao,
    onCriarSala,
    onEntrarSala,
    onAtualizarPerfil,
    onAdicionarRegra,
    onRemoverRegra,
    onIniciarPartida,
    onVoltar,
  } = contexto;

  let avisoCopia = '';

  function gerarLinkConvite(codigo) {
    return `${window.location.origin}${window.location.pathname}?sala=${encodeURIComponent(codigo)}`;
  }

  function renderizarSemSala() {
    container.innerHTML = `
      <section class="tela-personalizacao" aria-label="Modo Online: Criar ou entrar em sala">
        <div class="fundo-cenario-suave">
          <img src="${IMAGENS_CENARIOS.oficina}" alt="" class="fundo-cenario-img" />
          <div class="fundo-cenario-escuro"></div>
        </div>

        <header class="topo-oficina">
          <div class="topo-oficina-esq">
            <button type="button" id="btn-online-voltar" class="btn-fantasma-natal">← Voltar</button>
            <div>
              <h1 class="titulo-pagina">Jogar Online com Amigos</h1>
              <p class="subtitulo-pagina">Crie uma sala para gerar seu link de convite ou entre usando o código de um amigo.</p>
            </div>
          </div>
        </header>

        <div class="grade-online-entrada">
          <section class="painel-oficina">
            <h2 class="painel-titulo">Criar Nova Sala</h2>
            <p class="painel-dica">Você será o anfitrião e receberá um link para compartilhar com até 9 amigos.</p>

            <form id="form-criar-sala" class="form-online-entrada">
              <div class="campo-grupo">
                <label for="input-host-nome" class="campo-rotulo">Seu Nome de Ajudante</label>
                <input id="input-host-nome" type="text" maxlength="18" class="campo-entrada" value="Estrela" required />
              </div>
              <button
                type="submit"
                id="btn-criar-sala"
                class="btn-primario-natal btn-grande"
                ${statusConexao === 'conectando' ? 'disabled' : ''}
              >
                ${statusConexao === 'conectando' ? 'Criando Sala...' : 'Criar Sala e Gerar Link'}
              </button>
            </form>
          </section>

          <section class="painel-oficina">
            <h2 class="painel-titulo">Entrar em uma Sala</h2>
            <p class="painel-dica">Recebeu um código ou link? Digite seu nome e o código abaixo.</p>

            <form id="form-entrar-sala" class="form-online-entrada">
              <div class="campo-grupo">
                <label for="input-convidado-nome" class="campo-rotulo">Seu Nome de Ajudante</label>
                <input id="input-convidado-nome" type="text" maxlength="18" class="campo-entrada" value="Noelzinho" required />
              </div>
              <div class="campo-grupo">
                <label for="input-codigo-sala" class="campo-rotulo">Código da Sala</label>
                <input
                  id="input-codigo-sala"
                  type="text"
                  maxlength="10"
                  class="campo-entrada campo-codigo"
                  placeholder="Ex: N4T7K2"
                  value="${escaparHtml(codigoConviteInicial || '')}"
                  required
                />
              </div>
              ${erroSala ? `<p class="msg-erro" role="alert">${escaparHtml(erroSala)}</p>` : ''}
              <button
                type="submit"
                id="btn-entrar-sala"
                class="btn-secundario-natal btn-grande"
                ${statusConexao === 'conectando' ? 'disabled' : ''}
              >
                ${statusConexao === 'conectando' ? 'Conectando...' : 'Entrar na Sala'}
              </button>
            </form>
          </section>
        </div>
        ${erroSala ? `<div class="faixa-erro-online" role="alert" style="margin-top: 16px;">${escaparHtml(erroSala)}</div>` : ''}
      </section>
    `;

    container.querySelector('#btn-online-voltar')?.addEventListener('click', () => {
      tocarClique();
      onVoltar();
    });

    container.querySelector('#form-criar-sala')?.addEventListener('submit', (e) => {
      e.preventDefault();
      tocarClique();
      const nome = /** @type {HTMLInputElement} */ (container.querySelector('#input-host-nome')).value;
      onCriarSala({ nome });
    });

    container.querySelector('#form-entrar-sala')?.addEventListener('submit', (e) => {
      e.preventDefault();
      tocarClique();
      const nome = /** @type {HTMLInputElement} */ (container.querySelector('#input-convidado-nome')).value;
      const codigo = /** @type {HTMLInputElement} */ (container.querySelector('#input-codigo-sala')).value;
      onEntrarSala(codigo, { nome });
    });
  }

  function renderizarLobby() {
    const eu = sala.participantes.find((p) => p.id === meuJogadorId) || sala.participantes[0];
    const ehAnfitriao = sala.hostJogadorId === meuJogadorId;
    const linkConvite = gerarLinkConvite(sala.codigo);
    const persInfo = PERSONAGENS.find((p) => p.id === eu.personagem) || PERSONAGENS[0];

    container.innerHTML = `
      <section class="tela-personalizacao" aria-label="Sala de espera online">
        <div class="fundo-cenario-suave">
          <img src="${IMAGENS_CENARIOS.oficina}" alt="" class="fundo-cenario-img" />
          <div class="fundo-cenario-escuro"></div>
        </div>

        <header class="topo-oficina">
          <div class="topo-oficina-esq">
            <button type="button" id="btn-sair-sala" class="btn-fantasma-natal">← Sair da Sala</button>
            <div>
              <h1 class="titulo-pagina">Sala Online · Código ${escaparHtml(sala.codigo)}</h1>
              <p class="subtitulo-pagina">
                ${statusConexao === 'reconectando' ? 'Reconectando ao servidor...' : `${sala.participantes.length}/${MAXIMO_JOGADORES} ajudantes na sala`}
              </p>
            </div>
          </div>

          ${
            ehAnfitriao
              ? `<button type="button" id="btn-iniciar-online" class="btn-primario-natal">
                   Iniciar Partida Online (${sala.participantes.length}) →
                 </button>`
              : `<span class="aviso-aguardando">Aguardando o anfitrião iniciar a partida...</span>`
          }
        </header>

        <!-- BARRA DO LINK DE CONVITE -->
        <div class="faixa-convite-online">
          <div class="convite-info">
            <strong class="convite-titulo">Convide seus amigos com este link:</strong>
            <span class="convite-sub">Quem abrir o link entra direto nesta sala para escolher personagem e jogar junto!</span>
          </div>
          <div class="convite-controles">
            <input
              type="text"
              id="input-link-convite"
              readonly
              aria-label="Link de convite da sala"
              class="campo-entrada campo-link-convite"
              value="${escaparHtml(linkConvite)}"
            />
            <button type="button" id="btn-copiar-link" class="btn-primario-natal">
              ${avisoCopia || 'Copiar Link'}
            </button>
          </div>
        </div>

        ${erroSala ? `<div class="faixa-erro-online" role="alert">${escaparHtml(erroSala)}</div>` : ''}

        <div class="grade-personalizacao">
          <!-- COLUNA ESQUERDA: JOGADORES NA SALA + SEU PERSONAGEM -->
          <section class="painel-oficina">
            <div class="painel-cabecalho">
              <div>
                <h2 class="painel-titulo">Jogadores na Sala (${sala.participantes.length}/${MAXIMO_JOGADORES})</h2>
                <p class="painel-dica">As escolhas aparecem ao vivo para todos os participantes.</p>
              </div>
            </div>

            <ul class="lista-sala-participantes">
              ${sala.participantes
                .map((p) => {
                  const souEu = p.id === meuJogadorId;
                  return `
                    <li class="item-participante-sala ${souEu ? 'meu-item' : ''}">
                      ${criarAvatarPersonagemSvg({ ...p, tamanho: 38 })}
                      <div class="participante-sala-texto">
                        <strong>${escaparHtml(p.nome)}${souEu ? ' (Você)' : ''}</strong>
                        <span>${p.ehAnfitriao ? 'Anfitrião' : 'Convidado'} · ${p.conectado ? 'Conectado' : 'Reconectando'}</span>
                      </div>
                    </li>
                  `;
                })
                .join('')}
            </ul>

            <h3 class="subtitulo-lista" style="margin-top: 16px;">Personalize seu Personagem</h3>
            <div class="editor-jogador">
              <div class="preview-personagem-cartao">
                <div class="preview-avatar-grande">
                  ${criarAvatarPersonagemSvg({ ...eu, tamanho: 112 })}
                </div>
                <strong class="preview-nome-destaque">${escaparHtml(eu.nome)}</strong>
                <span class="preview-lema">${escaparHtml(persInfo.nome)}</span>
              </div>

              <div class="controles-jogador">
                <div class="campo-grupo">
                  <label for="input-meu-nome-online" class="campo-rotulo">Seu Nome</label>
                  <div class="linha-nome-salvar">
                    <input
                      id="input-meu-nome-online"
                      type="text"
                      maxlength="18"
                      class="campo-entrada"
                      value="${escaparHtml(eu.nome)}"
                    />
                    <button type="button" id="btn-salvar-meu-nome" class="btn-secundario-natal btn-compacto">Atualizar</button>
                  </div>
                </div>

                <div class="campo-grupo">
                  <span class="campo-rotulo">Personagem</span>
                  <div class="grade-opcoes-personagem">
                    ${PERSONAGENS.map(
                      (p) => `
                        <button
                          type="button"
                          class="opcao-chip ${eu.personagem === p.id ? 'selecionado' : ''}"
                          data-online-personagem="${p.id}"
                        >
                          <span class="chip-mini-avatar">${criarAvatarPersonagemSvg({ personagem: p.id, cor: eu.cor, acessorio: eu.acessorio, tamanho: 26 })}</span>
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
                          class="bolinha-cor ${eu.cor === c.id ? 'selecionada' : ''}"
                          style="background-color: ${c.hex}; border-color: ${c.borda};"
                          data-online-cor="${c.id}"
                          aria-label="Cor ${escaparHtml(c.nome)}"
                        ></button>
                      `,
                    ).join('')}
                  </div>
                </div>

                <div class="campo-grupo">
                  <span class="campo-rotulo">Acessório</span>
                  <div class="grade-opcoes-acessorio">
                    ${ACESSORIOS.map(
                      (a) => `
                        <button
                          type="button"
                          class="opcao-chip ${eu.acessorio === a.id ? 'selecionado' : ''}"
                          data-online-acessorio="${a.id}"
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

          <!-- COLUNA DIREITA: CASAS PERSONALIZADAS DA SALA -->
          <section class="painel-oficina">
            <div class="painel-cabecalho">
              <div>
                <h2 class="painel-titulo">Casas da Sala (${sala.regrasPersonalizadas.length}/10)</h2>
                <p class="painel-dica">Todos podem propor regras personalizadas. O servidor revisa antes de publicar.</p>
              </div>
            </div>

            <form id="form-regra-online" class="form-regra" novalidate>
              <div class="campo-grupo">
                <label for="input-online-regra-nome" class="campo-rotulo">Nome da Casa</label>
                <input id="input-online-regra-nome" type="text" maxlength="32" class="campo-entrada" placeholder="Ex: Ponte de Doces" required />
              </div>
              <div class="campo-grupo">
                <label for="input-online-regra-desc" class="campo-rotulo">Descrição</label>
                <input id="input-online-regra-desc" type="text" maxlength="110" class="campo-entrada" placeholder="Ex: Encontrou bengalas doces pelo caminho!" required />
              </div>
              <div class="campo-grupo">
                <label for="select-online-regra-efeito" class="campo-rotulo">Efeito Automático</label>
                <select id="select-online-regra-efeito" class="campo-entrada">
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

              <button type="submit" id="btn-online-add-regra" class="btn-secundario-natal">
                Enviar Regra para Revisão
              </button>
            </form>

            <div class="lista-regras-wrap">
              <h3 class="subtitulo-lista">Regras Aprovadas na Sala</h3>
              ${
                sala.regrasPersonalizadas.length === 0
                  ? `<p class="lista-vazia">Nenhuma regra criada ainda. Proponha a primeira acima!</p>`
                  : `<ul class="lista-regras">
                      ${sala.regrasPersonalizadas
                        .map((r) => {
                          const ef = EFEITOS_PERSONALIZADOS.find((e) => e.id === r.efeito);
                          const podeRemover = ehAnfitriao || r.criadorId === meuJogadorId;
                          return `
                            <li class="item-regra">
                              <div class="item-regra-info">
                                <div class="item-regra-topo">
                                  <strong>${escaparHtml(r.nome)}</strong>
                                  <span class="regra-meta">por ${escaparHtml(r.autor)} · ${escaparHtml(ef ? ef.nome : r.efeito)}</span>
                                </div>
                                <p class="item-regra-desc">${escaparHtml(r.descricao)}</p>
                              </div>
                              ${
                                podeRemover
                                  ? `<button type="button" class="btn-remover-regra" data-online-remover-regra="${escaparHtml(r.id)}">Excluir</button>`
                                  : ''
                              }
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

    vincularEventosLobby(linkConvite);
  }

  function vincularEventosLobby(linkConvite) {
    container.querySelector('#btn-sair-sala')?.addEventListener('click', () => {
      tocarClique();
      onVoltar();
    });

    container.querySelector('#btn-iniciar-online')?.addEventListener('click', () => {
      tocarPresente();
      onIniciarPartida();
    });

    const btnCopiar = container.querySelector('#btn-copiar-link');
    btnCopiar?.addEventListener('click', async () => {
      tocarClique();
      const inputLink = /** @type {HTMLInputElement | null} */ (container.querySelector('#input-link-convite'));
      try {
        await navigator.clipboard.writeText(linkConvite);
        btnCopiar.textContent = 'Link Copiado!';
      } catch {
        inputLink?.select();
        btnCopiar.textContent = 'Selecione e Copie!';
      }
      setTimeout(() => {
        if (btnCopiar.isConnected) btnCopiar.textContent = 'Copiar Link';
      }, 2200);
    });

    container.querySelector('#btn-salvar-meu-nome')?.addEventListener('click', () => {
      tocarClique();
      const nome = /** @type {HTMLInputElement} */ (container.querySelector('#input-meu-nome-online')).value;
      onAtualizarPerfil({ nome });
    });

    container.querySelectorAll('[data-online-personagem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        onAtualizarPerfil({ personagem: btn.getAttribute('data-online-personagem') });
      });
    });

    container.querySelectorAll('[data-online-cor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        onAtualizarPerfil({ cor: btn.getAttribute('data-online-cor') });
      });
    });

    container.querySelectorAll('[data-online-acessorio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        onAtualizarPerfil({ acessorio: btn.getAttribute('data-online-acessorio') });
      });
    });

    container.querySelector('#form-regra-online')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = /** @type {HTMLInputElement} */ (container.querySelector('#input-online-regra-nome')).value;
      const descricao = /** @type {HTMLInputElement} */ (container.querySelector('#input-online-regra-desc')).value;
      const efeito = /** @type {HTMLSelectElement} */ (container.querySelector('#select-online-regra-efeito')).value;
      onAdicionarRegra({ nome, descricao, efeito });
    });

    container.querySelectorAll('[data-online-remover-regra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tocarClique();
        onRemoverRegra(btn.getAttribute('data-online-remover-regra'));
      });
    });
  }

  if (!sala) {
    renderizarSemSala();
  } else {
    renderizarLobby();
  }
}
