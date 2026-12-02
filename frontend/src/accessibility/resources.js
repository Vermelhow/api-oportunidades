/**
 * Catálogo dos recursos da central de acessibilidade, agrupados por necessidade.
 *
 * Módulo sem dependência de React (testável com node:test). O painel só decide COMO
 * desenhar cada recurso; QUAIS recursos aparecem em cada grupo é definido aqui.
 *
 * - O usuário nunca informa uma condição: os grupos são atalhos de leitura e o grupo
 *   "Todos os recursos" (padrão) mostra tudo.
 * - Um recurso pode estar em mais de um grupo (campo `categories`).
 * - kind "control": ajuste escolhido pelo usuário e salvo em preferences.js
 *   (REQ-A29 a REQ-A33).
 * - kind "always": já funciona sempre, sem ativação (não há interruptor);
 *   o painel apenas informa. `reqs` aponta os requisitos de acessibilidade atendidos.
 */

export const ALL_CATEGORY = 'todos';
export const DEFAULT_CATEGORY = ALL_CATEGORY;

export const CATEGORIES = Object.freeze([
  {
    id: 'visual',
    label: 'Visão',
    icon: 'eye',
    description: 'Para baixa visão, cegueira, daltonismo e sensibilidade à luz.',
  },
  {
    id: 'motora',
    label: 'Mobilidade',
    icon: 'hand',
    description: 'Para quem usa o teclado ou tem pouca precisão ao tocar e clicar.',
  },
  {
    id: 'leitura',
    label: 'Leitura e compreensão',
    icon: 'book',
    description: 'Para dislexia e outras dificuldades de leitura, atenção ou compreensão de textos.',
  },
  {
    id: ALL_CATEGORY,
    label: 'Todos os recursos',
    icon: 'sliders',
    description: 'Todos os ajustes da plataforma em um só lugar.',
  },
]);

export const RESOURCES = Object.freeze([
  // Ajustes escolhidos pelo usuário (a ordem é a mesma do painel anterior)
  {
    id: 'text-size',
    kind: 'control',
    title: 'Tamanho do texto',
    categories: ['visual', 'leitura'],
    reqs: ['REQ-A29'],
  },
  {
    id: 'high-contrast',
    kind: 'control',
    title: 'Contraste',
    categories: ['visual'],
    reqs: ['REQ-A30'],
  },
  {
    id: 'text-spacing',
    kind: 'control',
    title: 'Espaçamento do texto',
    categories: ['visual', 'leitura'],
    reqs: ['REQ-A31'],
  },
  {
    id: 'read-aloud',
    kind: 'control',
    title: 'Leitura em voz alta',
    categories: ['visual', 'leitura'],
    reqs: ['REQ-A33'],
  },

  // Recursos que funcionam sempre, sem ativação
  {
    id: 'keyboard',
    kind: 'always',
    title: 'Navegação por teclado',
    summary:
      'Use Tab e Shift+Tab para percorrer a página, Enter ou Espaço para ativar e Esc para fechar menus e janelas. O primeiro item da página é o atalho “Pular para o conteúdo principal”.',
    categories: ['motora', 'visual'],
    reqs: ['REQ-A02', 'REQ-A06', 'REQ-A07', 'REQ-A08', 'REQ-A09'],
  },
  {
    id: 'focus-visible',
    kind: 'always',
    title: 'Foco visível',
    summary: 'O item selecionado pelo teclado fica sempre destacado por um contorno bem visível.',
    categories: ['motora', 'visual'],
    reqs: ['REQ-A05'],
  },
  {
    id: 'touch-targets',
    kind: 'always',
    title: 'Botões e links fáceis de tocar',
    summary: 'Botões e links têm área ampliada para facilitar o toque e o clique com pouca precisão.',
    categories: ['motora'],
    reqs: ['REQ-A25'],
  },
  {
    id: 'forms',
    kind: 'always',
    title: 'Formulários guiados',
    summary:
      'Cada campo tem rótulo, os erros são descritos em texto e o navegador pode preencher seus dados automaticamente.',
    categories: ['motora', 'leitura'],
    reqs: ['REQ-A12', 'REQ-A13', 'REQ-A14', 'REQ-A17'],
  },
  {
    id: 'screen-reader',
    kind: 'always',
    title: 'Compatível com leitores de tela',
    summary:
      'Idioma, regiões da página, títulos, rótulos, avisos de carregamento e mensagens de erro são identificados para os leitores de tela.',
    categories: ['visual'],
    reqs: ['REQ-A01', 'REQ-A03', 'REQ-A04', 'REQ-A10', 'REQ-A11', 'REQ-A15', 'REQ-A16', 'REQ-A18', 'REQ-A26', 'REQ-A28'],
  },
  {
    id: 'color-contrast',
    kind: 'always',
    title: 'Contraste e cores',
    summary: 'Textos e controles seguem o contraste mínimo de 4,5:1 e nenhuma informação depende só da cor.',
    categories: ['visual'],
    reqs: ['REQ-A19', 'REQ-A20', 'REQ-A21'],
  },
  {
    id: 'zoom-reflow',
    kind: 'always',
    title: 'Zoom e texto ampliado',
    summary: 'O conteúdo se reorganiza com o zoom do navegador até 400%, sem perder informações.',
    categories: ['visual', 'leitura'],
    reqs: ['REQ-A23', 'REQ-A24'],
  },
  {
    id: 'reduced-motion',
    kind: 'always',
    title: 'Menos movimento',
    summary: 'Se o seu dispositivo pede redução de movimento, as animações da plataforma são reduzidas automaticamente.',
    categories: ['leitura', 'visual'],
    reqs: ['REQ-A22'],
  },
]);

export function isCategoryId(value) {
  return CATEGORIES.some((category) => category.id === value);
}

/** Recursos de um grupo, na ordem do catálogo. "Todos os recursos" devolve o catálogo inteiro. */
export function getResources(categoryId) {
  if (categoryId === ALL_CATEGORY) return [...RESOURCES];
  return RESOURCES.filter((resource) => resource.categories.includes(categoryId));
}

export function getControls(categoryId) {
  return getResources(categoryId).filter((resource) => resource.kind === 'control');
}

export function getAlwaysOn(categoryId) {
  return getResources(categoryId).filter((resource) => resource.kind === 'always');
}
