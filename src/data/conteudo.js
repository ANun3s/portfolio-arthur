// Conteúdo editável do portfólio.
// Altere textos, links e imagens aqui; o restante da página se atualiza sozinho.
// Imagens ficam em assets/projects/. Use somente capturas autorizadas e com dados fictícios.

export const perfil = {
  nome: 'Arthur Nunes Freitas',
  github: 'https://github.com/ANun3s',
  email: 'arthurnunesfreitas7@gmail.com',
};

// Projetos em destaque, na ordem em que aparecem.
// codigoPrivado: true mostra o selo "Código privado" e omite o link do repositório.
export const destaques = [
  {
    id: 'clinicos',
    nome: 'ClinicOS',
    categoria: 'Sistema web · gestão clínica',
    status: 'Em desenvolvimento',
    resumo:
      'Plataforma de gestão clínica que estou desenvolvendo, com agenda, cadastro de pacientes e profissionais e prontuários.',
    detalhes: [
      'Agenda com visões de dia, semana, mês e programação',
      'Cadastro de pacientes e de profissionais',
      'Prontuários e fichas de atendimento',
    ],
    stack: ['.NET', 'React', 'PostgreSQL'],
    codigoPrivado: true,
    repositorio: '',
    site: '',
    imagens: {
      principal: { src: 'assets/projects/clinicos-agenda.jpg', alt: 'Agenda semanal do ClinicOS com atendimentos de uma clínica fictícia de demonstração' },
      secundaria: { src: 'assets/projects/clinicos-pacientes.jpg', alt: 'Lista de pacientes fictícios no ClinicOS' },
      celular: { src: 'assets/projects/clinicos-celular.jpg', alt: 'Agenda do ClinicOS na versão para celular' },
    },
    aviso: 'Capturas da clínica de demonstração, com dados fictícios.',
  },
  {
    id: 'nd-food',
    nome: 'ND Food',
    categoria: 'Site demonstrativo · delivery',
    status: 'Publicado',
    resumo:
      'Site de delivery para descobrir restaurantes e pratos, montar pedidos e acompanhar a entrega, com cenas 3D e animações guiadas pela rolagem.',
    detalhes: [
      'Cadastro e perfil do cliente com preenchimento de endereço pelo CEP',
      'API de demonstração com json-server para produtos, pedidos e entregas',
      'Assistente de suporte com respostas locais e integração opcional com a Gemini API',
      'Cenas em Three.js: hambúrguer montado na rolagem e cozinha da massa ao forno',
    ],
    stack: ['React', 'Vite', 'Three.js', 'Motion', 'json-server'],
    codigoPrivado: false,
    repositorio: 'https://github.com/ANun3s/ND_Food',
    site: 'https://anun3s.github.io/ND_Food/',
    imagens: {
      principal: { src: 'assets/projects/nd-food.jpg', alt: 'Página inicial do ND Food com um hambúrguer ilustrado em 3D' },
    },
    aviso: 'Projeto de estudo. Restaurantes, pedidos e dados são fictícios.',
  },
  {
    id: 'nexo',
    nome: 'Nexo',
    categoria: 'Site institucional · finanças e IA',
    status: 'Publicado',
    resumo:
      'Landing page para uma empresa fictícia que cuida do financeiro dos clientes e oferece agentes de IA para vendas, atendimento e orientação. O visitante entende a proposta, explora as telas e prepara um briefing localmente.',
    detalhes: [
      'Seções de soluções, agentes, integrações e perguntas frequentes',
      'Galerias e animações de rolagem com GSAP e Framer Motion',
      'Testes de acessibilidade com Playwright e axe',
    ],
    stack: ['React', 'Vite', 'GSAP', 'Framer Motion', 'Playwright'],
    codigoPrivado: false,
    repositorio: 'https://github.com/ANun3s/nexo',
    site: 'https://anun3s.github.io/nexo/',
    imagens: {
      principal: { src: 'assets/projects/nexo.jpg', alt: 'Abertura do site Nexo com o título Finanças em foco, negócios em movimento' },
    },
    aviso: 'Demonstração: não conecta contas bancárias nem executa agentes reais.',
  },
];

// Outros trabalhos públicos no GitHub. imagem é opcional.
export const outros = [
  {
    nome: 'Entrelinhas',
    descricao: 'Acervo editorial de clássicos brasileiros com leitura por capítulo.',
    stack: ['JavaScript'],
    repositorio: 'https://github.com/ANun3s/entrelinhas',
    site: 'https://anun3s.github.io/entrelinhas/',
    imagem: 'assets/projects/entrelinhas.jpg',
  },
  {
    nome: 'elo',
    descricao: 'Site conceitual de internet por fibra, com serviços e experiências dos clientes.',
    stack: ['HTML', 'CSS', 'JavaScript'],
    repositorio: 'https://github.com/ANun3s/elo-fibra',
    site: 'https://anun3s.github.io/elo-fibra/',
    imagem: 'assets/projects/elo.jpg',
  },
  {
    nome: 'Sete Passos',
    descricao: 'Site institucional de fisioterapia e estética avançada.',
    stack: ['JavaScript'],
    repositorio: 'https://github.com/ANun3s/sete-passos-site',
    site: 'https://anun3s.github.io/sete-passos-site/',
    imagem: 'assets/projects/sete-passos.jpg',
  },
  {
    nome: 'Núcleo Hardware',
    descricao: 'Site educativo sobre 15 peças e periféricos de computador, com imagens, animações e balões interativos.',
    stack: ['TypeScript'],
    repositorio: 'https://github.com/ANun3s/nucleo-hardware',
    site: '',
    imagem: '',
  },
];

// Projetos futuros. visual: 'maos' ou 'scanner' (ilustrações em src/future-art.js).
export const futuros = [
  {
    rotulo: 'Protótipo',
    nome: 'Controle do mouse por gestos',
    texto:
      'Protótipo em Python com MediaPipe. A webcam acompanha a mão: o indicador move o cursor e juntar o polegar e o indicador faz o clique. Arrastar e rolar são os próximos passos.',
    itens: ['Python', 'MediaPipe', 'Webcam', 'Próximo: arrastar e rolar'],
    visual: 'maos',
  },
  {
    rotulo: 'Planejado',
    nome: 'Scanner 3D de pessoas',
    texto:
      'A ideia é caminhar ao redor de uma pessoa com a câmera do celular e ver no computador uma prévia 3D que evolui conforme novos ângulos são capturados.',
    itens: ['Câmera do celular', 'Prévia 3D no computador', 'Reconstrução por ângulos'],
    visual: 'scanner',
  },
];
