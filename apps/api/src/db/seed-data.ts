/** Example content for development. Ids are fixed so the seed can run again. */
const id = (group: number, n: number) =>
  `00000000-0000-4000-8000-${String(group * 1000 + n).padStart(12, '0')}`;

export const SEED_PASSWORD = 'seed-password';

export const seedUsers = [
  { id: id(1, 1), name: 'Julio', email: 'julio@seed.local' },
  { id: id(1, 2), name: 'Márcia', email: 'marcia@seed.local' },
  { id: id(1, 3), name: 'Gabriel Luz', email: 'gabriel@seed.local' },
  { id: id(1, 4), name: 'Marcela Lins', email: 'marcela@seed.local' },
];

const [julio, marcia, gabriel, marcela] = seedUsers.map((user) => user.id);

type SeedPost = {
  title: string;
  description: string;
  tags: string[];
  code?: string;
  /** 1–6: a file of `seed/images`; 'missing': a key with no file. */
  image?: number | 'missing';
  authorId: string;
};

const content: SeedPost[] = [
  {
    title: 'Formulário de login acessível',
    description: 'Tela de login com rótulos, mensagens de erro anunciadas por leitores de tela e foco visível.',
    tags: ['React', 'Acessibilidade', 'Front-end'],
    code: "function LoginForm() {\n  const [error, setError] = useState('')\n  return (\n    <form noValidate>\n      <label htmlFor=\"email\">Email</label>\n      <input id=\"email\" type=\"email\" />\n      {error && <p role=\"alert\">{error}</p>}\n    </form>\n  )\n}",
    image: 1,
    authorId: julio,
  },
  {
    title: 'Kit de componentes para painéis',
    description: 'Upload de foto, notificações, calendário e gráficos em um tema escuro.',
    tags: ['Design System', 'Front-end', 'CSS'],
    code: ":root {\n  --surface: #171d1f;\n  --accent: #81fe88;\n}\n\n.card {\n  background: var(--surface);\n  border-radius: 8px;\n}",
    image: 2,
    authorId: marcia,
  },
  {
    title: 'Botões de jogo em SVG',
    description: 'Conjunto de botões redondos para menus de jogos, com estados de pressionado.',
    tags: ['SVG', 'Jogos', 'CSS'],
    image: 3,
    authorId: gabriel,
  },
  {
    title: 'Aplicativo de agendamento para barbearia',
    description: 'Protótipo mobile com escolha de horário, serviços e promoções.',
    tags: ['Mobile', 'React Native'],
    image: 4,
    authorId: marcela,
  },
  {
    title: 'Controles deslizantes com gradiente',
    description: 'Sliders de faixa única e dupla usando apenas CSS e um pouco de JavaScript.',
    tags: ['CSS', 'JavaScript', 'Front-end'],
    code: "const slider = document.querySelector('input[type=range]')\nslider.addEventListener('input', () => {\n  slider.style.setProperty('--value', `${slider.value}%`)\n})",
    image: 5,
    authorId: julio,
  },
  {
    title: 'Biblioteca de elementos de interface',
    description: 'Barras de progresso, menus, calendários e campos reunidos em um só lugar.',
    tags: ['Design System', 'UI'],
    image: 6,
    authorId: marcia,
  },
  {
    title: 'Funções utilitárias de programação funcional',
    description: 'pluckDeep, compose e unfold explicados com exemplos curtos.',
    tags: ['JavaScript', 'Programação Funcional'],
    code: "const pluckDeep = key => obj => key.split('.').reduce((accum, key) => accum[key], obj)\n\nconst compose = (...fns) => res => fns.reduce((accum, next) => next(accum), res)\n\nconst unfold = (f, seed) => {\n  const go = (f, seed, acc) => {\n    const res = f(seed)\n    return res ? go(f, res[1], acc.concat([res[0]])) : acc\n  }\n  return go(f, seed, [])\n}",
    authorId: julio,
  },
  {
    title: 'API REST com NestJS e Drizzle',
    description: 'Cadastro, autenticação com JWT e testes de ponta a ponta contra um Postgres real.',
    tags: ['NestJS', 'Back-end', 'Postgres'],
    code: "@Controller('posts')\nexport class PostsController {\n  @Get()\n  list(@Query() query: ListPostsDto) {\n    return this.posts.list(query)\n  }\n}",
    authorId: gabriel,
  },
  {
    title: 'Busca full-text em português com Postgres',
    description: 'Como configurar unaccent e stemming para que programação e programacao encontrem o mesmo resultado.',
    tags: ['Postgres', 'Back-end'],
    code: "select title from posts\nwhere search_vector @@ websearch_to_tsquery('pt_unaccent', 'programacao');",
    image: 'missing',
    authorId: marcela,
  },
  {
    title: 'Tema escuro com Tailwind',
    description: 'Tokens de cor em duas camadas: paleta e papéis usados pelos componentes.',
    tags: ['Tailwind', 'CSS', 'Front-end'],
    image: 2,
    authorId: marcela,
  },
  {
    title: 'Hooks para chamadas HTTP',
    description: 'Um hook que cancela respostas antigas e guarda o estado de carregamento.',
    tags: ['React', 'JavaScript'],
    image: 1,
    authorId: gabriel,
  },
  {
    title: 'Checklist de acessibilidade WCAG 2.2',
    description: 'O que testar antes de publicar: contraste, teclado, foco e leitores de tela.',
    tags: ['Acessibilidade'],
    image: 6,
    authorId: julio,
  },
];

export const seedPosts = content.map((post, index) => ({
  ...post,
  id: id(2, index + 1),
  createdAt: new Date(Date.UTC(2026, 10, 30 - index * 2, 12)),
}));

const root = (n: number, post: number, authorId: string, body: string) => ({
  id: id(3, n),
  postId: id(2, post),
  authorId,
  body,
  parentId: null as string | null,
  createdAt: new Date(Date.UTC(2026, 11, 1, 10, n)),
});

export const seedComments = [
  root(1, 1, marcia, 'Achei muito bom seu código, @julio, parabéns!'),
  root(2, 1, gabriel, 'Quanto tempo você levou para finalizar esse projeto?'),
  root(3, 1, marcela, 'Espero chegar um dia nesse nível! Muito bom!'),
  { ...root(4, 1, julio, 'Até que foi rápido, uns 3 dias!'), parentId: id(3, 2) },
  { ...root(5, 1, julio, 'Poxa, obrigado Marcela! Se precisar de ajuda é só chamar.'), parentId: id(3, 3) },
  { ...root(6, 1, marcela, 'Oba! Vou mandar uma mensagem!'), parentId: id(3, 3) },
  root(7, 2, julio, 'O calendário ficou ótimo.'),
  root(8, 7, gabriel, 'O unfold me salvou hoje.'),
];

/** [post number, how many of the seed users like it] */
export const seedLikes = [
  [1, 3],
  [2, 2],
  [5, 4],
  [7, 1],
  [9, 2],
].flatMap(([post, howMany]) =>
  seedUsers.slice(0, howMany).map((user) => ({ postId: id(2, post), userId: user.id })),
);
