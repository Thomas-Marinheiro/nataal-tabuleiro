import { IMAGENS_CENARIOS } from '../constantes.js';
import { criarAvatarPersonagemSvg, criarIconeEstrelaSvg, criarIconePresenteSvg } from '../ilustracoes.js';
import { gerarPodioFinal } from '../regrasJogo.js';
import { escaparHtml } from '../moderacao.js';
import { tocarClique, tocarVitoria } from '../audio.js';

/**
 * Renderiza a tela comemorativa de vitória após salvar o Natal.
 * @param {HTMLElement} container
 * @param {{
 *   estado: any,
 *   ehOnline?: boolean,
 *   ehAnfitriao?: boolean,
 *   onJogarNovamente: () => void,
 *   onPersonalizarNovo: () => void,
 *   onSairSala?: () => void,
 * }} callbacks
 */
export function renderizarTelaVitoria(container, callbacks) {
  const { estado, ehOnline, ehAnfitriao } = callbacks;
  const podio = gerarPodioFinal(estado.jogadores);
  tocarVitoria();

  const acoesHtml = ehOnline
    ? `
      ${
        ehAnfitriao
          ? `<button type="button" id="btn-jogar-novamente" class="btn-primario-natal btn-grande" data-start="true">
               Jogar Novamente na Sala
             </button>`
          : `<span class="aviso-aguardando">Aguardando o anfitrião iniciar uma nova rodada...</span>`
      }
      <button type="button" id="btn-sair-sala-vitoria" class="btn-secundario-natal btn-grande">
        Sair da Sala Online
      </button>
    `
    : `
      <button type="button" id="btn-jogar-novamente" class="btn-primario-natal btn-grande" data-start="true">
        Jogar Novamente
      </button>
      <button type="button" id="btn-personalizar-novo" class="btn-secundario-natal btn-grande">
        Mudar Jogadores e Regras
      </button>
    `;

  container.innerHTML = `
    <section class="tela-vitoria" aria-label="Vitória! O Natal foi salvo">
      <div class="vitoria-fundo-wrap">
        <img src="${IMAGENS_CENARIOS.vitoria}" alt="Trenó do Papai Noel voando sobre a vila natalina sob a aurora boreal" class="vitoria-fundo-img" />
        <div class="vitoria-scrim" aria-hidden="true"></div>
      </div>

      <div class="vitoria-conteudo">
        <header class="vitoria-cabecalho">
          <span class="vitoria-kicker">Missão Coletiva Concluída</span>
          <h1 class="vitoria-titulo">O Natal Foi Salvo!</h1>
          <p class="vitoria-subtitulo">
            O trenó decolou com brilho máximo graças à união de todos os ${estado.jogadores.length} ajudantes!
          </p>
        </header>

        <div class="vitoria-metricas">
          <div class="metrica-cartao">
            <span class="metrica-valor tabular-nums">${estado.presentesColetivos}</span>
            <span class="metrica-rotulo">Presentes Recuperados</span>
          </div>
          <div class="metrica-cartao">
            <span class="metrica-valor tabular-nums">${estado.rodadaAtual}</span>
            <span class="metrica-rotulo">Rodadas Jogadas</span>
          </div>
          <div class="metrica-cartao">
            <span class="metrica-valor tabular-nums">${estado.jogadores.length}</span>
            <span class="metrica-rotulo">Ajudantes na Equipe</span>
          </div>
        </div>

        <div class="podio-lista-wrap">
          <h2 class="podio-titulo">Quadro de Honra da Oficina</h2>
          <ul class="podio-lista">
            ${podio
              .map(
                (j) => `
                  <li class="podio-item ${j.colocacao === 1 ? 'primeiro' : ''}">
                    <span class="podio-posicao tabular-nums">${j.colocacao}º</span>
                    <div class="podio-avatar">${criarAvatarPersonagemSvg({ ...j, tamanho: 48 })}</div>
                    <div class="podio-info">
                      <strong>${escaparHtml(j.nome)}</strong>
                      <span>${escaparHtml(j.tituloEspecial)}</span>
                    </div>
                    <div class="podio-pontos tabular-nums">
                      <span>${criarIconePresenteSvg(16)} ${j.presentesResgatados}</span>
                      <span>${criarIconeEstrelaSvg(16)} ${j.estrelas}</span>
                    </div>
                  </li>
                `,
              )
              .join('')}
          </ul>
        </div>

        <div class="vitoria-acoes">
          ${acoesHtml}
        </div>
      </div>
    </section>
  `;

  container.querySelector('#btn-jogar-novamente')?.addEventListener('click', () => {
    tocarClique();
    callbacks.onJogarNovamente();
  });

  container.querySelector('#btn-personalizar-novo')?.addEventListener('click', () => {
    tocarClique();
    callbacks.onPersonalizarNovo();
  });

  container.querySelector('#btn-sair-sala-vitoria')?.addEventListener('click', () => {
    tocarClique();
    callbacks.onSairSala?.();
  });
}
