const CHAVE_PARTIDA = 'missao_natal_partida_v1';
const CHAVE_REGRAS = 'missao_natal_regras_personalizadas_v1';
const CHAVE_SOM = 'missao_natal_som_ativo_v1';

/**
 * Verifica se localStorage está disponível com segurança.
 * @returns {boolean}
 */
function storageDisponivel() {
  try {
    const teste = '__teste_natal__';
    window.localStorage.setItem(teste, '1');
    window.localStorage.removeItem(teste);
    return true;
  } catch {
    return false;
  }
}

export function salvarPartida(estado) {
  if (!storageDisponivel()) return false;
  try {
    window.localStorage.setItem(CHAVE_PARTIDA, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function carregarPartida() {
  if (!storageDisponivel()) return null;
  try {
    const bruto = window.localStorage.getItem(CHAVE_PARTIDA);
    if (!bruto) return null;
    const dados = JSON.parse(bruto);
    if (!dados || !Array.isArray(dados.jogadores) || !Array.isArray(dados.tabuleiro)) {
      return null;
    }
    return dados;
  } catch {
    return null;
  }
}

export function limparPartida() {
  if (!storageDisponivel()) return;
  try {
    window.localStorage.removeItem(CHAVE_PARTIDA);
  } catch {
    // ignora falha de storage
  }
}

export function salvarRegrasPersonalizadas(regras) {
  if (!storageDisponivel()) return false;
  try {
    window.localStorage.setItem(CHAVE_REGRAS, JSON.stringify(regras));
    return true;
  } catch {
    return false;
  }
}

export function carregarRegrasPersonalizadas() {
  if (!storageDisponivel()) return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE_REGRAS);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function salvarPreferenciaSom(ativo) {
  if (!storageDisponivel()) return;
  try {
    window.localStorage.setItem(CHAVE_SOM, ativo ? '1' : '0');
  } catch {
    // ignora
  }
}

export function carregarPreferenciaSom() {
  if (!storageDisponivel()) return true;
  try {
    const valor = window.localStorage.getItem(CHAVE_SOM);
    return valor !== '0';
  } catch {
    return true;
  }
}
