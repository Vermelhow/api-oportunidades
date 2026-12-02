import useAccessibility from '../hooks/useAccessibility';
import AccessibilityIcon from './AccessibilityIcon';
import '../styles/AccessibilityButton.css';

/**
 * Botão flutuante da central de acessibilidade, com o símbolo de acessibilidade da ONU.
 *
 * Existe uma única instância (App.jsx), fixa no canto inferior direito em todas as telas, públicas,
 * autenticadas e administrativas. O painel (AccessibilityPanel) é único e vive no <body>.
 *
 * Fica logo depois do link "Pular para o conteúdo principal" na ordem do DOM, para quem usa teclado ou
 * leitor de tela chegar à central sem percorrer a página inteira; visualmente, é o botão do canto.
 * A <aside> dá a ele uma região própria para navegação por landmarks e não ocupa espaço no layout.
 */
export default function AccessibilityButton() {
  const { isPanelOpen, openPanel, panelId } = useAccessibility();

  return (
    <aside className="a11y-fab-region" aria-label="Acessibilidade">
      <button
        type="button"
        className="a11y-fab"
        aria-haspopup="dialog"
        aria-expanded={isPanelOpen}
        aria-controls={panelId}
        aria-label="Central de acessibilidade"
        title="Central de acessibilidade"
        onClick={(event) => openPanel(event.currentTarget)}
      >
        <AccessibilityIcon />
      </button>
    </aside>
  );
}
