import { IMAGENS_CENARIOS } from '../constantes.js';
import { criarEmblemaTituloSvg } from '../ilustracoes.js';
import { estaSomAtivo, alternarSom, tocarClique } from '../audio.js';

/**
 * Renderiza a tela inicial do jogo.
 * @param {HTMLElement} container
 * @param {{
 *   temPartidaSalva: boolean,
 *   onNovaMissao: () => void,
 *   onJogarOnline: () => void,
 *   onContinuarPartida: () => void,
 *   onAbrirComoJogar: () => void,
 * }} acoes
 */
export function renderizarTelaTitulo(container, acoes) {
  const somLigado = estaSomAtivo();

  container.innerHTML = `
    <section class="tela-titulo" aria-label="Tela inicial de Missão: Salvar o Natal">
      <div class="titulo-fundo-wrap">
        <img
          src="${IMAGENS_CENARIOS.titulo}"
          alt="Vila natalina nevada sob a aurora boreal com a oficina do Papai Noel iluminada"
          class="titulo-fundo-img"
        />
        <div class="titulo-scrim" aria-hidden="true"></div>
      </div>

      <div class="titulo-barra-topo">
        <button
          type="button"
          class="btn-icone-hud"
          id="btn-som-titulo"
          aria-label="${somLigado ? 'Desativar som' : 'Ativar som'}"
          title="Alternar som (M)"
        >
          ${iconeSom(somLigado)}
        </button>
      </div>

      <div class="titulo-conteudo">
        <div class="titulo-bloco-principal">
          <div class="titulo-emblema-wrap">
            ${criarEmblemaTituloSvg()}
          </div>

          <p class="titulo-subtitulo">
            Reúna até 10 ajudantes no mesmo computador ou crie uma sala online com link de convite para recuperar os presentes antes da meia-noite!
          </p>

          <div class="titulo-acoes">
            <button
              type="button"
              id="btn-nova-missao"
              class="btn-primario-natal btn-grande"
              data-start="true"
            >
              Nova Missão Local
            </button>

            <button
              type="button"
              id="btn-jogar-online"
              class="btn-secundario-natal btn-grande"
            >
              Jogar Online (Com Link)
            </button>

            ${
              acoes.temPartidaSalva
                ? `<button type="button" id="btn-continuar-partida" class="btn-secundario-natal btn-grande">
                     Continuar Partida
                   </button>`
                : ''
            }

            <button type="button" id="btn-como-jogar" class="btn-fantasma-natal">
              Como Jogar
            </button>
          </div>
        </div>
      </div>

      <p class="titulo-dica-teclado">
        Enter ou Espaço para começar · M para som · Local ou Online via Link
      </p>
    </section>
  `;

  const btnSom = container.querySelector('#btn-som-titulo');
  btnSom?.addEventListener('click', () => {
    const ativo = alternarSom();
    btnSom.innerHTML = iconeSom(ativo);
    btnSom.setAttribute('aria-label', ativo ? 'Desativar som' : 'Ativar som');
  });

  container.querySelector('#btn-nova-missao')?.addEventListener('click', () => {
    tocarClique();
    acoes.onNovaMissao();
  });

  container.querySelector('#btn-jogar-online')?.addEventListener('click', () => {
    tocarClique();
    acoes.onJogarOnline?.();
  });

  container.querySelector('#btn-continuar-partida')?.addEventListener('click', () => {
    tocarClique();
    acoes.onContinuarPartida();
  });

  container.querySelector('#btn-como-jogar')?.addEventListener('click', () => {
    tocarClique();
    acoes.onAbrirComoJogar();
  });
}

function iconeSom(ativo) {
  if (ativo) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3c0-1.8-1-3.3-2.5-4v8c1.5-.7 2.5-2.2 2.5-4zm2.5 0c0 3.2-1.8 6-4.5 7.3v-2.2c1.5-1 2.5-2.9 2.5-5.1s-1-4.1-2.5-5.1V4.7c2.7 1.3 4.5 4.1 4.5 7.3z" fill="currentColor"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm13.4 3l2.3 2.3-1.4 1.4L16 13.4l-2.3 2.3-1.4-1.4L14.6 12l-2.3-2.3 1.4-1.4L16 10.6l2.3-2.3 1.4 1.4L17.4 12z" fill="currentColor"/></svg>`;
}
