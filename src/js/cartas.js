/**
 * Baralho natalino com 4 categorias: sorte, azar, desafio, coletiva.
 */

export const BARALHO_NATALINO = [
  // SORTE
  {
    id: 'sorte_po_renas',
    categoria: 'sorte',
    titulo: 'Pó Mágico das Renas',
    texto: 'Um brilho dourado envolveu seus pés! Você desliza pela neve como um raio.',
    efeito: { tipo: 'mover', casas: 2, pontos: 15, presentes: 0 },
  },
  {
    id: 'sorte_biscoito',
    categoria: 'sorte',
    titulo: 'Biscoito da Sorte Natalina',
    texto: 'Você encontrou um pacote extra escondido atrás do forno de biscoitos!',
    efeito: { tipo: 'presente', casas: 0, pontos: 20, presentes: 1 },
  },
  {
    id: 'sorte_estrela',
    categoria: 'sorte',
    titulo: 'Brilho da Estrela Guia',
    texto: 'A estrela iluminou um atalho secreto sem nenhum obstáculo.',
    efeito: { tipo: 'mover', casas: 3, pontos: 10, presentes: 0 },
  },
  {
    id: 'sorte_gorro_turbinado',
    categoria: 'sorte',
    titulo: 'Sino da Alegria',
    texto: 'Seu sino tocou tão alto que os elfos enviaram estrelas extras de incentivo!',
    efeito: { tipo: 'pontos', casas: 0, pontos: 30, presentes: 0 },
  },
  {
    id: 'sorte_trenozinho',
    categoria: 'sorte',
    titulo: 'Carona no Trenó Auxiliar',
    texto: 'Um duende motorista deu carona e ainda entregou um presente recuperado!',
    efeito: { tipo: 'mover_e_presente', casas: 1, pontos: 15, presentes: 1 },
  },

  // AZAR
  {
    id: 'azar_nevasca',
    categoria: 'azar',
    titulo: 'Rajada de Vento Polar',
    texto: 'O vento soprou forte na direção contrária e empurrou você para trás.',
    efeito: { tipo: 'mover', casas: -2, pontos: 0, presentes: 0 },
  },
  {
    id: 'azar_laco',
    categoria: 'azar',
    titulo: 'Laço de Fita Enrolado',
    texto: 'Você tropeçou numa fita gigante de presente e precisou desembaraçar tudo.',
    efeito: { tipo: 'mover', casas: -1, pontos: 0, presentes: 0 },
  },
  {
    id: 'azar_soneca',
    categoria: 'azar',
    titulo: 'Soneca na Almofada de Neve',
    texto: 'O cansaço bateu forte! Você tira um cochilo de 1 rodada e volta renovado.',
    efeito: { tipo: 'perder_rodada', casas: 0, pontos: 5, presentes: 0 },
  },
  {
    id: 'azar_meia_furada',
    categoria: 'azar',
    titulo: 'Meia de Natal Escorregadia',
    texto: 'Você perdeu 10 estrelas mágicas na neve fofa, mas ninguém sai do jogo!',
    efeito: { tipo: 'pontos', casas: 0, pontos: -10, presentes: 0 },
  },

  // DESAFIO (perguntas natalinas diretas e fáceis de entender)
  {
    id: 'desafio_chamine_noel',
    categoria: 'desafio',
    titulo: 'Entrada Secreta do Noel',
    texto: 'Por onde o Papai Noel costuma entrar nas casas na Noite de Natal para deixar os presentes?',
    opcoes: [
      { texto: 'Pela chaminé', correta: true },
      { texto: 'Pelo fundo do mar', correta: false },
      { texto: 'Pela geladeira', correta: false },
    ],
    recompensa: { pontos: 25, presentes: 1, casas: 1 },
    penalidade: { pontos: 5, presentes: 0, casas: 0 },
  },
  {
    id: 'desafio_arvore_natal',
    categoria: 'desafio',
    titulo: 'Enfeite do Topo da Árvore',
    texto: 'Qual enfeite brilhante costuma ficar bem no alto da árvore de Natal?',
    opcoes: [
      { texto: 'Uma panela de ferro', correta: false },
      { texto: 'Uma estrela dourada', correta: true },
      { texto: 'Um sapato de neve', correta: false },
    ],
    recompensa: { pontos: 25, presentes: 1, casas: 1 },
    penalidade: { pontos: 5, presentes: 0, casas: 0 },
  },
  {
    id: 'desafio_cancao',
    categoria: 'desafio',
    titulo: 'Ritmo dos Sinos em Grupo',
    texto: 'Desafio rápido na sala! Todos batem 3 palmas natalinas juntos ou clique na resposta certa: o que significa "Noel"?',
    opcoes: [
      { texto: 'Dia de nascimento / Natal', correta: true },
      { texto: 'Boneco de gelo', correta: false },
      { texto: 'Biscoito de mel', correta: false },
    ],
    recompensa: { pontos: 20, presentes: 1, casas: 0 },
    penalidade: { pontos: 5, presentes: 0, casas: 0 },
  },
  {
    id: 'desafio_memoria_cores',
    categoria: 'desafio',
    titulo: 'Código do Cadeado Polar',
    texto: 'Qual destas combinações reúne apenas símbolos clássicos do Natal?',
    opcoes: [
      { texto: 'Pinheiro, Sino e Estrela', correta: true },
      { texto: 'Âncora, Prancha e Sol', correta: false },
      { texto: 'Abóbora, Morcego e Teia', correta: false },
    ],
    recompensa: { pontos: 25, presentes: 1, casas: 1 },
    penalidade: { pontos: 5, presentes: 0, casas: 0 },
  },
  {
    id: 'desafio_imitacao',
    categoria: 'desafio',
    titulo: 'Mímica do Polo Norte',
    texto: 'Faça uma pose de rena saltando ou de Papai Noel rindo ("Ho! Ho! Ho!") para a turma aprovar!',
    modoGrupo: true,
    recompensa: { pontos: 25, presentes: 1, casas: 1 },
    penalidade: { pontos: 10, presentes: 0, casas: 0 },
  },

  // ATIVIDADE COLETIVA
  {
    id: 'coletiva_mutirao',
    categoria: 'coletiva',
    titulo: 'Mutirão da Oficina',
    texto: 'Todos os ajudantes formam uma corrente para carregar presentes! A equipe ganha +2 Presentes e cada jogador recebe +10 Estrelas.',
    efeito: { tipo: 'coletiva', pontosPorJogador: 10, presentes: 2, casasTodos: 0 },
  },
  {
    id: 'coletiva_coral',
    categoria: 'coletiva',
    titulo: 'Coral da Vila Nevada',
    texto: 'A cantoria aqueceu a vila inteira! Todos avançam +1 casa e ganham +15 Estrelas.',
    efeito: { tipo: 'coletiva', pontosPorJogador: 15, presentes: 0, casasTodos: 1 },
  },
  {
    id: 'coletiva_chocolate',
    categoria: 'coletiva',
    titulo: 'Fornada de Biscoitos para Todos',
    texto: 'O cheiro de canela atraiu os presentes perdidos! +2 Presentes para o saco coletivo e +10 Estrelas para todos.',
    efeito: { tipo: 'coletiva', pontosPorJogador: 10, presentes: 2, casasTodos: 0 },
  },
];

/**
 * Sorteia uma carta do baralho natalino, priorizando equilíbrio entre categorias.
 * @param {string[]} [ultimasIds]
 * @returns {typeof BARALHO_NATALINO[number]}
 */
export function sortearCarta(ultimasIds = []) {
  const disponiveis = BARALHO_NATALINO.filter((c) => !ultimasIds.includes(c.id));
  const lista = disponiveis.length > 0 ? disponiveis : BARALHO_NATALINO;
  const indice = Math.floor(Math.random() * lista.length);
  return lista[indice];
}
