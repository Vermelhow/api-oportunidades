/**
 * Ícones das categorias da central de acessibilidade.
 *
 * Desenhos próprios em SVG (24×24, só traço, cor herdada via currentColor), sem biblioteca de ícones e sem
 * emojis: assim acompanham a cor do texto em todos os estados (selecionado, foco, alto contraste).
 * São sempre decorativos (aria-hidden); o nome da categoria vem do texto ao lado.
 */
const ICONS = {
  // Olho
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  // Mão aberta
  hand: (
    <>
      <path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M10 11V4.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M13 11V5.5a1.5 1.5 0 0 1 3 0V12" />
      <path d="M16 12V8.5a1.5 1.5 0 0 1 3 0v5.5c0 4-2.6 7-6.6 7h-1.2c-2.3 0-3.9-.9-5.2-2.4l-2.6-3a1.5 1.5 0 0 1 2.3-1.9L7 15V12" />
    </>
  ),
  // Livro aberto
  book: (
    <>
      <path d="M12 7C10 5.4 7 4.8 3 5.2v12.6c4-.4 7 .2 9 1.8 2-1.6 5-2.2 9-1.8V5.2c-4-.4-7 .2-9 1.8z" />
      <path d="M12 7v12.6" />
    </>
  ),
  // Controles deslizantes (ajustes)
  sliders: (
    <>
      <path d="M4 6h3M11 6h9" />
      <circle cx="9" cy="6" r="2" />
      <path d="M4 12h9M17 12h3" />
      <circle cx="15" cy="12" r="2" />
      <path d="M4 18h2M10 18h10" />
      <circle cx="8" cy="18" r="2" />
    </>
  ),
};

export default function CategoryIcon({ name }) {
  return (
    <svg
      className="a11y-cat-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}
