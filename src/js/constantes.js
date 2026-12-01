export const MAXIMO_JOGADORES = 10;
export const MINIMO_JOGADORES = 1;
export const TOTAL_CASAS_TABULEIRO = 28;

export const IMAGENS_CENARIOS = {
  titulo: './src/assets/images/cenario_titulo_1796077678562.jpg',
  vila: './src/assets/images/cenario_vila_1796077680004.jpg',
  oficina: './src/assets/images/cenario_oficina_1796077680573.jpg',
  vitoria: './src/assets/images/cenario_vitoria_1796077680742.jpg',
};

export const PERSONAGENS = [
  { id: 'elfo', nome: 'Elfo da Oficina', lema: 'Rápido com laços e brinquedos' },
  { id: 'rena', nome: 'Rena Veloz', lema: 'Salta nevascas com facilidade' },
  { id: 'boneco', nome: 'Boneco de Neve', lema: 'Cheio de energia gelada' },
  { id: 'pinguim', nome: 'Pinguim Polar', lema: 'Mestre em deslizar no gelo' },
  { id: 'biscoito', nome: 'Biscoito de Gengibre', lema: 'Doce, esperto e corajoso' },
  { id: 'urso', nome: 'Urso Polar', lema: 'Guardião forte do Polo Norte' },
];

export const CORES_TRAJE = [
  { id: 'vermelho', nome: 'Vermelho Natal', hex: '#c82333', borda: '#8b121e', clara: '#fde2e4' },
  { id: 'pinheiro', nome: 'Verde Pinheiro', hex: '#146c43', borda: '#0b4429', clara: '#d7f3e3' },
  { id: 'glacial', nome: 'Azul Glacial', hex: '#1d6fa5', borda: '#10466b', clara: '#d8eefc' },
  { id: 'dourado', nome: 'Dourado Estrela', hex: '#d99100', borda: '#946100', clara: '#fff2cc' },
  { id: 'ameixa', nome: 'Roxo Ameixa', hex: '#6f389c', borda: '#472166', clara: '#efe2fa' },
  { id: 'aurora', nome: 'Turquesa Aurora', hex: '#0d8c7f', borda: '#075950', clara: '#d3f5f1' },
  { id: 'canela', nome: 'Laranja Canela', hex: '#d65f18', borda: '#913c09', clara: '#ffe6d5' },
  { id: 'framboesa', nome: 'Rosa Framboesa', hex: '#bd2b6b', borda: '#7c1843', clara: '#fbdce9' },
];

export const ACESSORIOS = [
  { id: 'gorro', nome: 'Gorro do Noel' },
  { id: 'cachecol', nome: 'Cachecol Listado' },
  { id: 'oculos', nome: 'Óculos de Neve' },
  { id: 'coroa', nome: 'Coroa de Azevinho' },
  { id: 'sininho', nome: 'Sininho Dourado' },
  { id: 'mochila', nome: 'Saco de Presentes' },
];

export const NOMES_PADRAO = [
  'Estrela',
  'Noelzinho',
  'Floco',
  'Canela',
  'Aurora',
  'Biscoito',
  'Pinho',
  'Relâmpago',
  'Neve',
  'Guizo',
];

export const EFEITOS_PERSONALIZADOS = [
  {
    id: 'avancar_1',
    nome: 'Avançar 1 casa',
    resumo: 'O jogador avança +1 casa no caminho.',
    tipo: 'positivo',
  },
  {
    id: 'avancar_2',
    nome: 'Avançar 2 casas',
    resumo: 'Impulso mágico! Avança +2 casas.',
    tipo: 'positivo',
  },
  {
    id: 'avancar_3',
    nome: 'Avançar 3 casas',
    resumo: 'Atalho veloz! Avança +3 casas.',
    tipo: 'positivo',
  },
  {
    id: 'voltar_1',
    nome: 'Voltar 1 casa',
    resumo: 'Pequeno escorregão: volta 1 casa.',
    tipo: 'atencao',
  },
  {
    id: 'voltar_2',
    nome: 'Voltar 2 casas',
    resumo: 'Vento forte! Volta 2 casas.',
    tipo: 'atencao',
  },
  {
    id: 'ganhar_presente',
    nome: '+1 Presente e +20 Estrelas',
    resumo: 'Recupera 1 presente para o Natal e ganha 20 estrelas.',
    tipo: 'positivo',
  },
  {
    id: 'ganhar_pontos',
    nome: '+25 Estrelas Mágicas',
    resumo: 'Concede +25 estrelas para o participante.',
    tipo: 'positivo',
  },
  {
    id: 'perder_rodada',
    nome: 'Pausa de 1 rodada',
    resumo: 'Descansa quentinho por 1 rodada sem ser eliminado.',
    tipo: 'atencao',
  },
  {
    id: 'comprar_carta',
    nome: 'Comprar Carta Natalina',
    resumo: 'Puxa imediatamente uma carta do baralho.',
    tipo: 'neutro',
  },
];

// Coordenadas em porcentagem (x, y) formando uma trilha sinuosa de 7x4 (28 casas)
export const TRILHA_COORDENADAS = [
  // Linha inferior (0 -> 6: esquerda para direita)
  { x: 10.5, y: 84 },
  { x: 23.6, y: 84 },
  { x: 36.8, y: 84 },
  { x: 50.0, y: 84 },
  { x: 63.2, y: 84 },
  { x: 76.4, y: 84 },
  { x: 89.5, y: 84 },
  // Segunda linha de baixo (7 -> 13: direita para esquerda)
  { x: 89.5, y: 62 },
  { x: 76.4, y: 62 },
  { x: 63.2, y: 62 },
  { x: 50.0, y: 62 },
  { x: 36.8, y: 62 },
  { x: 23.6, y: 62 },
  { x: 10.5, y: 62 },
  // Terceira linha (14 -> 20: esquerda para direita)
  { x: 10.5, y: 40 },
  { x: 23.6, y: 40 },
  { x: 36.8, y: 40 },
  { x: 50.0, y: 40 },
  { x: 63.2, y: 40 },
  { x: 76.4, y: 40 },
  { x: 89.5, y: 40 },
  // Linha superior (21 -> 27: direita para esquerda)
  { x: 89.5, y: 18 },
  { x: 76.4, y: 18 },
  { x: 63.2, y: 18 },
  { x: 50.0, y: 18 },
  { x: 36.8, y: 18 },
  { x: 23.6, y: 18 },
  { x: 10.5, y: 18 },
];

export const CASAS_FIXAS_BASE = [
  { indice: 0, tipo: 'inicio', titulo: 'Portal da Vila', descricao: 'Ponto de partida da missão! Todos saem juntos para salvar o Natal.', zona: 'vila' },
  { indice: 1, tipo: 'presente', titulo: 'Caixa na Neve', descricao: 'Um presente caiu perto do pinheiro! +1 Presente e +15 Estrelas.', zona: 'vila' },
  { indice: 2, tipo: 'carta', titulo: 'Correio Polar', descricao: 'Pegue uma Carta Natalina surpresa do baralho.', zona: 'vila' },
  { indice: 3, tipo: 'avancar', titulo: 'Pista de Trenó', descricao: 'Deslize rápido pela descida nevada! Avance 2 casas.', zona: 'vila' },
  { indice: 4, tipo: 'personalizada', titulo: 'Vila Especial 1', descricao: 'Espaço reservado para uma regra criada pelos jogadores (ou ganhe +15 Estrelas).', zona: 'vila' },
  { indice: 5, tipo: 'desafio', titulo: 'Lanterna Mágica', descricao: 'Cumpra um mini-desafio natalino para ganhar +1 Presente e +25 Estrelas.', zona: 'vila' },
  { indice: 6, tipo: 'voltar', titulo: 'Lago Gelado', descricao: 'Opa, escorregou no gelo! Volte 2 casas com cuidado.', zona: 'vila' },
  { indice: 7, tipo: 'carta', titulo: 'Saco Mágico', descricao: 'Puxe uma Carta Natalina para descobrir seu próximo passo.', zona: 'vila' },
  { indice: 8, tipo: 'personalizada', titulo: 'Vila Especial 2', descricao: 'Espaço reservado para uma regra criada pelos jogadores (ou ganhe +15 Estrelas).', zona: 'vila' },
  { indice: 9, tipo: 'presente', titulo: 'Ponte Sinos', descricao: 'Você encontrou um pacote brilhante! +1 Presente e +15 Estrelas.', zona: 'vila' },

  { indice: 10, tipo: 'carta', titulo: 'Porta Oficina', descricao: 'Bem-vindo à Oficina do Noel! Compre 1 Carta Natalina.', zona: 'oficina' },
  { indice: 11, tipo: 'perder_rodada', titulo: 'Chocolate Quente', descricao: 'Hora de aquecer as mãos na lareira! Descanse 1 rodada.', zona: 'oficina' },
  { indice: 12, tipo: 'personalizada', titulo: 'Oficina Esp. 3', descricao: 'Espaço reservado para regra personalizada (ou ganhe +15 Estrelas).', zona: 'oficina' },
  { indice: 13, tipo: 'avancar', titulo: 'Esteira Veloz', descricao: 'A esteira de brinquedos deu turbo! Avance 2 casas.', zona: 'oficina' },
  { indice: 14, tipo: 'presente', titulo: 'Estante Ouro', descricao: 'Presente embalado com laço! +1 Presente e +15 Estrelas.', zona: 'oficina' },
  { indice: 15, tipo: 'desafio', titulo: 'Engrenagem', descricao: 'Resolva o desafio da oficina e conquiste +1 Presente e +25 Estrelas!', zona: 'oficina' },
  { indice: 16, tipo: 'personalizada', titulo: 'Oficina Esp. 4', descricao: 'Espaço reservado para regra personalizada (ou ganhe +15 Estrelas).', zona: 'oficina' },
  { indice: 17, tipo: 'voltar', titulo: 'Monte de Fitas', descricao: 'Se enroscou nos laços coloridos! Volte 2 casas.', zona: 'oficina' },
  { indice: 18, tipo: 'carta', titulo: 'Bancada Elfos', descricao: 'Os elfos deixaram uma Carta Natalina para você!', zona: 'oficina' },
  { indice: 19, tipo: 'presente', titulo: 'Baú do Noel', descricao: 'Dois pacotes estavam guardados aqui! +2 Presentes e +20 Estrelas.', zona: 'oficina', quantidadePresentes: 2 },

  { indice: 20, tipo: 'personalizada', titulo: 'Cume Esp. 5', descricao: 'Espaço reservado para regra personalizada (ou ganhe +15 Estrelas).', zona: 'cume' },
  { indice: 21, tipo: 'avancar', titulo: 'Vento Aurora', descricao: 'A aurora boreal impulsiona você! Avance 2 casas.', zona: 'cume' },
  { indice: 22, tipo: 'carta', titulo: 'Estrela Cadente', descricao: 'Puxe uma Carta Natalina sob o céu estrelado.', zona: 'cume' },
  { indice: 23, tipo: 'personalizada', titulo: 'Cume Esp. 6', descricao: 'Espaço reservado para regra personalizada (ou ganhe +15 Estrelas).', zona: 'cume' },
  { indice: 24, tipo: 'perder_rodada', titulo: 'Nevasca Suave', descricao: 'A neve cobriu a trilha! Espere 1 rodada para limpar a passagem.', zona: 'cume' },
  { indice: 25, tipo: 'presente', titulo: 'Rampa Renas', descricao: 'Presente especial encontrado perto do estábulo! +1 Presente e +20 Estrelas.', zona: 'cume' },
  { indice: 26, tipo: 'desafio', titulo: 'Portão Trenó', descricao: 'Último teste antes do trenó! Cumpra o desafio para +1 Presente e +25 Estrelas.', zona: 'cume' },
  { indice: 27, tipo: 'final', titulo: 'Trenó Real', descricao: 'Ponto de chegada! Reúnam os presentes e ativem o Desafio Final para salvar o Natal!', zona: 'cume' },
];

export const ETAPAS_DESAFIO_FINAL = [
  {
    id: 'etapa_1',
    titulo: 'Etapa 1: Preparar o Saco de Presentes',
    enunciado: 'Antes de o trenó sair da oficina, o que precisa ir bem guardado dentro do grande saco vermelho?',
    opcoes: [
      { texto: 'Os presentes embalados para as crianças', correta: true },
      { texto: 'Pedras geladas da montanha', correta: false },
      { texto: 'Folhas secas do quintal', correta: false },
    ],
    dica: 'Pense no que o Papai Noel entrega na Noite de Natal!',
  },
  {
    id: 'etapa_2',
    titulo: 'Etapa 2: Chamar a Equipe do Trenó',
    enunciado: 'Quem ajuda o Papai Noel a puxar o trenó pelo céu na Noite de Natal?',
    opcoes: [
      { texto: 'As tartarugas da praia', correta: false },
      { texto: 'As renas mágicas', correta: true },
      { texto: 'Os jacarés do rio', correta: false },
    ],
    dica: 'São animais com galhos na cabeça que voam com o trenó!',
  },
  {
    id: 'etapa_3',
    titulo: 'Etapa 3: Dar o Sinal da Decolagem',
    enunciado: 'Tudo pronto! Qual é a famosa saudação alegre do Papai Noel na hora em que o trenó levanta voo?',
    opcoes: [
      { texto: 'Psiu, silêncio total!', correta: false },
      { texto: 'Até o ano passado!', correta: false },
      { texto: 'Ho! Ho! Ho! Feliz Natal!', correta: true },
    ],
    dica: 'Todo mundo conhece a risada clássica do Papai Noel!',
  },
];
