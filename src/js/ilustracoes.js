import { CORES_TRAJE } from './constantes.js';

function obterPaletaCor(corId) {
  return CORES_TRAJE.find((c) => c.id === corId) || CORES_TRAJE[0];
}

/**
 * Gera um avatar SVG ilustrado com personagem, cor de traje e acessório combinados.
 * @param {{ personagem?: string, cor?: string, acessorio?: string, tamanho?: number }} config
 * @returns {string}
 */
export function criarAvatarPersonagemSvg(config = {}) {
  const personagem = config.personagem || 'elfo';
  const paleta = obterPaletaCor(config.cor);
  const acessorio = config.acessorio || 'gorro';
  const tamanho = config.tamanho || 72;

  const corpoBase = renderCorpoPersonagem(personagem, paleta);
  const camadaAcessorio = renderAcessorio(acessorio, paleta);

  return `
    <svg viewBox="0 0 100 100" width="${tamanho}" height="${tamanho}" class="avatar-svg" aria-hidden="true">
      <defs>
        <radialGradient id="brilho_${personagem}_${paleta.id}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.1"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="44" fill="${paleta.clara}" stroke="${paleta.borda}" stroke-width="3"/>
      <circle cx="50" cy="52" r="44" fill="url(#brilho_${personagem}_${paleta.id})"/>
      ${corpoBase}
      ${camadaAcessorio}
    </svg>
  `;
}

function renderCorpoPersonagem(personagem, paleta) {
  switch (personagem) {
    case 'rena':
      return `
        <!-- Galhada -->
        <path d="M32 30 L24 14 M28 21 L20 20 M25 16 L31 12" stroke="#6b4423" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M68 30 L76 14 M72 21 L80 20 M75 16 L69 12" stroke="#6b4423" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <!-- Orelhas -->
        <ellipse cx="26" cy="40" rx="7" ry="4" transform="rotate(-25 26 40)" fill="#a66e3d" stroke="#5e3a1c" stroke-width="2"/>
        <ellipse cx="74" cy="40" rx="7" ry="4" transform="rotate(25 74 40)" fill="#a66e3d" stroke="#5e3a1c" stroke-width="2"/>
        <!-- Tronco / Traje -->
        <path d="M27 88 C27 67 73 67 73 88 Z" fill="${paleta.hex}" stroke="${paleta.borda}" stroke-width="2.5"/>
        <!-- Cabeça -->
        <ellipse cx="50" cy="50" rx="22" ry="20" fill="#b97b45" stroke="#5e3a1c" stroke-width="2.5"/>
        <ellipse cx="50" cy="56" rx="13" ry="10" fill="#e9c8a6"/>
        <!-- Olhos -->
        <circle cx="41" cy="44" r="3.2" fill="#1e1b18"/>
        <circle cx="59" cy="44" r="3.2" fill="#1e1b18"/>
        <circle cx="42" cy="43" r="1.1" fill="#fff"/>
        <circle cx="60" cy="43" r="1.1" fill="#fff"/>
        <!-- Nariz brilhante -->
        <circle cx="50" cy="54" r="5" fill="#e11d48" stroke="#881337" stroke-width="1.5"/>
        <circle cx="48.5" cy="52.5" r="1.5" fill="#fda4af"/>
        <path d="M44 61 Q50 65 56 61" stroke="#5e3a1c" stroke-width="2" fill="none" stroke-linecap="round"/>
      `;

    case 'boneco':
      return `
        <!-- Corpo de neve -->
        <path d="M26 89 C26 65 74 65 74 89 Z" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5"/>
        <circle cx="50" cy="76" r="2.6" fill="${paleta.hex}"/>
        <circle cx="50" cy="84" r="2.6" fill="${paleta.hex}"/>
        <!-- Cabeça -->
        <circle cx="50" cy="48" r="20" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5"/>
        <!-- Bochechas -->
        <circle cx="37" cy="51" r="3.5" fill="#fda4af" opacity="0.7"/>
        <circle cx="63" cy="51" r="3.5" fill="#fda4af" opacity="0.7"/>
        <!-- Olhos de carvão -->
        <circle cx="42" cy="44" r="3" fill="#1e293b"/>
        <circle cx="58" cy="44" r="3" fill="#1e293b"/>
        <!-- Nariz de cenoura -->
        <polygon points="50,48 64,51 50,54" fill="#f97316" stroke="#c2410c" stroke-width="1.4" stroke-linejoin="round"/>
        <!-- Sorriso -->
        <circle cx="43" cy="57" r="1.4" fill="#1e293b"/>
        <circle cx="47" cy="59" r="1.4" fill="#1e293b"/>
        <circle cx="53" cy="59" r="1.4" fill="#1e293b"/>
        <circle cx="57" cy="57" r="1.4" fill="#1e293b"/>
      `;

    case 'pinguim':
      return `
        <!-- Asas -->
        <ellipse cx="26" cy="74" rx="8" ry="15" transform="rotate(18 26 74)" fill="#1e293b"/>
        <ellipse cx="74" cy="74" rx="8" ry="15" transform="rotate(-18 74 74)" fill="#1e293b"/>
        <!-- Corpo -->
        <path d="M27 89 C27 63 73 63 73 89 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <path d="M35 89 C35 71 65 71 65 89 Z" fill="#f8fafc"/>
        <!-- Cabeça -->
        <circle cx="50" cy="48" r="21" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <path d="M34 49 C34 37 46 37 50 44 C54 37 66 37 66 49 C66 61 59 66 50 66 C41 66 34 61 34 49 Z" fill="#ffffff"/>
        <!-- Olhos -->
        <circle cx="42" cy="47" r="3" fill="#0f172a"/>
        <circle cx="58" cy="47" r="3" fill="#0f172a"/>
        <circle cx="43" cy="46" r="1" fill="#fff"/>
        <circle cx="59" cy="46" r="1" fill="#fff"/>
        <!-- Bico -->
        <polygon points="44,52 56,52 50,59" fill="#f59e0b" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>
        <!-- Gravata do traje -->
        <polygon points="50,67 42,72 42,64" fill="${paleta.hex}"/>
        <polygon points="50,67 58,72 58,64" fill="${paleta.hex}"/>
      `;

    case 'biscoito':
      return `
        <!-- Corpo gengibre -->
        <path d="M27 89 C27 66 73 66 73 89 Z" fill="#b4692e" stroke="#6d3a13" stroke-width="2.5"/>
        <!-- Glacê no traje -->
        <path d="M34 75 Q42 80 50 75 Q58 80 66 75" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="50" cy="83" r="3" fill="${paleta.hex}"/>
        <!-- Cabeça -->
        <circle cx="50" cy="48" r="20" fill="#c67838" stroke="#6d3a13" stroke-width="2.5"/>
        <!-- Sobrancelhas glacê -->
        <path d="M37 40 Q42 37 46 40" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M54 40 Q58 37 63 40" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <circle cx="42" cy="46" r="3" fill="#291709"/>
        <circle cx="58" cy="46" r="3" fill="#291709"/>
        <circle cx="36" cy="52" r="3.2" fill="#fb7185" opacity="0.75"/>
        <circle cx="64" cy="52" r="3.2" fill="#fb7185" opacity="0.75"/>
        <path d="M42 56 Q50 63 58 56" stroke="#ffffff" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      `;

    case 'urso':
      return `
        <!-- Orelhas -->
        <circle cx="31" cy="33" r="7.5" fill="#f8fafc" stroke="#64748b" stroke-width="2.2"/>
        <circle cx="31" cy="33" r="3.5" fill="#fbcfe8"/>
        <circle cx="69" cy="33" r="7.5" fill="#f8fafc" stroke="#64748b" stroke-width="2.2"/>
        <circle cx="69" cy="33" r="3.5" fill="#fbcfe8"/>
        <!-- Traje -->
        <path d="M26 89 C26 66 74 66 74 89 Z" fill="${paleta.hex}" stroke="${paleta.borda}" stroke-width="2.5"/>
        <!-- Cabeça -->
        <circle cx="50" cy="49" r="21" fill="#ffffff" stroke="#64748b" stroke-width="2.2"/>
        <ellipse cx="50" cy="55" rx="10" ry="8" fill="#e2e8f0"/>
        <circle cx="41" cy="45" r="3" fill="#0f172a"/>
        <circle cx="59" cy="45" r="3" fill="#0f172a"/>
        <ellipse cx="50" cy="52" rx="4.5" ry="3.2" fill="#1e293b"/>
        <path d="M45 58 Q50 62 55 58" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
      `;

    case 'elfo':
    default:
      return `
        <!-- Orelhas pontudas -->
        <polygon points="29,46 19,40 27,54" fill="#fcd5b5" stroke="#a16a46" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="71,46 81,40 73,54" fill="#fcd5b5" stroke="#a16a46" stroke-width="2" stroke-linejoin="round"/>
        <!-- Traje de elfo -->
        <path d="M27 89 C27 66 73 66 73 89 Z" fill="${paleta.hex}" stroke="${paleta.borda}" stroke-width="2.5"/>
        <polygon points="36,68 43,76 50,68 57,76 64,68" fill="#fbbf24" stroke="${paleta.borda}" stroke-width="1.5"/>
        <!-- Cabeça -->
        <circle cx="50" cy="49" r="20" fill="#fde0c6" stroke="#a16a46" stroke-width="2.2"/>
        <circle cx="42" cy="47" r="3" fill="#1e293b"/>
        <circle cx="58" cy="47" r="3" fill="#1e293b"/>
        <circle cx="43" cy="46" r="1" fill="#fff"/>
        <circle cx="59" cy="46" r="1" fill="#fff"/>
        <circle cx="37" cy="53" r="3.2" fill="#fda4af" opacity="0.7"/>
        <circle cx="63" cy="53" r="3.2" fill="#fda4af" opacity="0.7"/>
        <path d="M43 56 Q50 62 57 56" stroke="#7c2d12" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      `;
  }
}

function renderAcessorio(acessorio, paleta) {
  switch (acessorio) {
    case 'gorro':
      return `
        <path d="M30 35 C34 15 62 12 72 28 L76 34 Z" fill="${paleta.hex}" stroke="${paleta.borda}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="75" cy="31" r="5.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="28" y="31" width="44" height="7" rx="3.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
      `;
    case 'cachecol':
      return `
        <path d="M30 65 Q50 74 70 65" stroke="${paleta.hex}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M32 65 Q50 73 68 65" stroke="#ffffff" stroke-width="3" stroke-dasharray="5 6" fill="none"/>
        <rect x="55" y="66" width="9" height="19" rx="3" fill="${paleta.hex}" stroke="${paleta.borda}" stroke-width="1.8"/>
        <line x1="56" y1="73" x2="63" y2="73" stroke="#ffffff" stroke-width="2.5"/>
      `;
    case 'oculos':
      return `
        <rect x="33" y="40" width="14" height="10" rx="3" fill="#bae6fd" fill-opacity="0.55" stroke="#0f172a" stroke-width="2.2"/>
        <rect x="53" y="40" width="14" height="10" rx="3" fill="#bae6fd" fill-opacity="0.55" stroke="#0f172a" stroke-width="2.2"/>
        <line x1="47" y1="45" x2="53" y2="45" stroke="#0f172a" stroke-width="2.2"/>
      `;
    case 'coroa':
      return `
        <polygon points="34,32 39,18 46,27 50,15 54,27 61,18 66,32" fill="#facc15" stroke="#a16207" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="50" cy="24" r="2.4" fill="#dc2626"/>
      `;
    case 'sininho':
      return `
        <path d="M44 68 L56 68 L59 79 L41 79 Z" fill="#facc15" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="50" cy="80" r="2.6" fill="#92400e"/>
        <circle cx="50" cy="67" r="2.5" fill="#dc2626"/>
      `;
    case 'mochila':
      return `
        <path d="M70 57 C83 57 86 78 75 84 L68 84 Z" fill="#92400e" stroke="#451a03" stroke-width="2"/>
        <rect x="72" y="54" width="8" height="7" rx="1.5" fill="#ef4444" stroke="#991b1b" stroke-width="1.4"/>
      `;
    default:
      return '';
  }
}

/**
 * Emblema SVG exclusivo da tela inicial.
 */
export function criarEmblemaTituloSvg() {
  return `
    <svg viewBox="0 0 560 190" class="titulo-emblema-svg" role="img" aria-label="Missão: Salvar o Natal">
      <defs>
        <linearGradient id="ouroNatal" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fff3b0"/>
          <stop offset="50%" stop-color="#f7c948"/>
          <stop offset="100%" stop-color="#d48806"/>
        </linearGradient>
        <filter id="sombraPlaca" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#04101f" flood-opacity="0.65"/>
        </filter>
      </defs>

      <!-- Estrela superior -->
      <g transform="translate(280, 28)">
        <polygon points="0,-24 6,-7 24,-7 10,4 15,21 0,11 -15,21 -10,4 -24,-7 -6,-7"
          fill="url(#ouroNatal)" stroke="#7c4a03" stroke-width="2.2" stroke-linejoin="round"/>
      </g>

      <!-- Faixa superior: MISSÃO -->
      <g filter="url(#sombraPlaca)">
        <path d="M165 44 L395 44 L382 78 L178 78 Z" fill="#b91c1c" stroke="#facc15" stroke-width="2.5"/>
        <text x="280" y="67" text-anchor="middle" fill="#fef3c7" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="bold" letter-spacing="4">
          MISSÃO
        </text>
      </g>

      <!-- Título principal -->
      <text x="280" y="138" text-anchor="middle"
        fill="#081526" stroke="#081526" stroke-width="11" stroke-linejoin="round"
        font-family="Georgia, 'Times New Roman', serif" font-size="58" font-weight="bold">
        Salvar o Natal
      </text>
      <text x="280" y="138" text-anchor="middle"
        fill="url(#ouroNatal)" stroke="#7c2d12" stroke-width="2" paint-order="stroke fill"
        font-family="Georgia, 'Times New Roman', serif" font-size="58" font-weight="bold">
        Salvar o Natal
      </text>

      <!-- Ramo de azevinho decorativo -->
      <g transform="translate(280, 166)">
        <path d="M-95 0 Q-50 -8 -18 0" stroke="#4ade80" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M95 0 Q50 -8 18 0" stroke="#4ade80" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="-6" cy="0" r="5" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>
        <circle cx="6" cy="0" r="5" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>
        <circle cx="0" cy="-6" r="5" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>
      </g>
    </svg>
  `;
}

/**
 * Ícone SVG correspondente ao tipo de casa no tabuleiro.
 * @param {string} tipo
 * @returns {string}
 */
export function criarIconeCasaSvg(tipo) {
  switch (tipo) {
    case 'inicio':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M4 20V9l8-6 8 6v11h-5v-6H9v6H4z" fill="currentColor"/></svg>`;
    case 'presente':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1" fill="currentColor"/><path d="M5 12h14v9H5v-9z" fill="currentColor" opacity="0.88"/><path d="M12 8v13M8.5 8C7 8 6 6.8 6 5.5S7.2 3 8.5 3C10.5 3 12 8 12 8zm7 0c1.5 0 2.5-1.2 2.5-2.5S16.8 3 15.5 3C13.5 3 12 8 12 8z" stroke="#fff3b0" stroke-width="1.8" fill="none"/></svg>`;
    case 'carta':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="currentColor"/><path d="M12 8l1.6 3.2 3.4.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.4-.5L12 8z" fill="#fff3b0"/></svg>`;
    case 'avancar':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M4 17l7-5-7-5v10zm9 0l7-5-7-5v10z" fill="currentColor"/></svg>`;
    case 'voltar':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M20 7l-7 5 7 5V7zm-9 0l-7 5 7 5V7z" fill="currentColor"/></svg>`;
    case 'perder_rodada':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M5 9h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V9zm11 1h2a2.5 2.5 0 0 1 0 5h-2v-5z" fill="currentColor"/><path d="M8 4c0 1.5 1.5 1.5 1.5 3M12 4c0 1.5 1.5 1.5 1.5 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`;
    case 'desafio':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M12 2l2.6 5.8 6.4.7-4.8 4.3 1.3 6.2L12 15.8 6.5 19l1.3-6.2L3 8.5l6.4-.7L12 2z" fill="currentColor"/></svg>`;
    case 'personalizada':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M14.5 3.5l6 6-10 10H4.5v-6l10-10z" fill="currentColor"/><path d="M12.5 5.5l6 6" stroke="#fff3b0" stroke-width="1.8"/></svg>`;
    case 'final':
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><path d="M3 14h15l2-4h-3l-2 2H6l-1-3H2l1 5zm2 3h14c1.7 0 3-1.1 3-2.5h-2c0 .4-.4.8-1 .8H5v1.7z" fill="currentColor"/><circle cx="12" cy="6" r="2.4" fill="#fde047"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" class="casa-icone-svg" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg>`;
  }
}

export function criarIconePresenteSvg(tamanho = 22) {
  return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1" fill="#e11d48"/><rect x="4.5" y="12" width="15" height="9" rx="1.5" fill="#be123c"/><rect x="10.5" y="8" width="3" height="13" fill="#facc15"/><path d="M12 8C10 8 7.5 6.5 7.5 4.8S9 2.5 10.3 3.2C11.4 3.8 12 8 12 8zm0 0c2 0 4.5-1.5 4.5-3.2S15 2.5 13.7 3.2C12.6 3.8 12 8 12 8z" stroke="#facc15" stroke-width="1.8" fill="none"/></svg>`;
}

export function criarIconeEstrelaSvg(tamanho = 20) {
  return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" aria-hidden="true"><polygon points="12,2 15,8.5 22,9.3 16.8,14 18.2,21 12,17.5 5.8,21 7.2,14 2,9.3 9,8.5" fill="#facc15" stroke="#a16207" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}
