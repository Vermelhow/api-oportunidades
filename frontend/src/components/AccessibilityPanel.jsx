import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useAccessibility from '../hooks/useAccessibility';
import useFocusTrap from '../hooks/useFocusTrap';
import useSpeechReader from '../hooks/useSpeechReader';
import CategoryIcon from './CategoryIcon';
import { getSpacingPreset, withSpacingPreset } from '../accessibility/preferences';
import { CATEGORIES, DEFAULT_CATEGORY, getAlwaysOn, getControls } from '../accessibility/resources';
import '../styles/AccessibilityPanel.css';

const TEXT_CHOICES = [
  { value: '100', label: 'Padrão', hint: '100%' },
  { value: '125', label: 'Grande', hint: '125%' },
  { value: '150', label: 'Maior', hint: '150%' },
];

const SPACING_CHOICES = [
  { value: 'default', label: 'Padrão' },
  { value: 'medium', label: 'Moderado' },
  { value: 'wide', label: 'Amplo' },
];

const SPACING_FIELDS = [
  { key: 'lineHeight', label: 'Entre linhas' },
  { key: 'letterSpacing', label: 'Entre letras' },
  { key: 'wordSpacing', label: 'Entre palavras' },
  { key: 'paragraphSpacing', label: 'Entre parágrafos' },
];

const STORAGE_WARNING =
  'Não foi possível salvar suas preferências neste navegador; elas valem apenas enquanto esta aba estiver aberta.';

const UN_SYMBOL_PAGE = 'https://commons.wikimedia.org/wiki/File:Accessibility_logo.svg';
const CC_BY_SA_PAGE = 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br';

function choiceLabel(choices, value) {
  return choices.find((choice) => choice.value === value)?.label ?? value;
}

/* ---------------------------------------------------------------------------
   Ajustes escolhidos pelo usuário. Cada um é um bloco independente; em qual grupo
   aparece é decidido em accessibility/resources.js. Só um grupo fica na tela por vez,
   então nomes de campos e ids não se repetem.
   --------------------------------------------------------------------------- */

function TextSizeSection({ onAnnounce }) {
  const { preferences, updatePreferences } = useAccessibility();

  function handleChange(value) {
    onAnnounce(`Tamanho do texto: ${choiceLabel(TEXT_CHOICES, value)}, ${value}%.`, updatePreferences({ text: value }));
  }

  return (
    <fieldset className="a11y-group">
      <legend className="a11y-legend">Tamanho do texto</legend>
      <div className="a11y-choices">
        {TEXT_CHOICES.map((choice) => (
          <label className="a11y-choice" key={choice.value}>
            <input
              type="radio"
              name="a11y-text-size"
              value={choice.value}
              checked={preferences.text === choice.value}
              onChange={() => handleChange(choice.value)}
            />
            <span>
              {choice.label} <span className="a11y-choice-hint">({choice.hint})</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ContrastSection({ onAnnounce }) {
  const { preferences, updatePreferences } = useAccessibility();
  const contrastId = useId();
  const contrastGroupId = useId();
  const contrastHintId = useId();

  const highContrast = preferences.contrast === 'high';
  const forcedColors =
    typeof window.matchMedia === 'function' && window.matchMedia('(forced-colors: active)').matches;

  function handleChange(event) {
    const high = event.target.checked;
    onAnnounce(
      high ? 'Alto contraste ativado.' : 'Alto contraste desativado.',
      updatePreferences({ contrast: high ? 'high' : 'default' })
    );
  }

  return (
    <div className="a11y-group" role="group" aria-labelledby={contrastGroupId}>
      <p className="a11y-legend" id={contrastGroupId}>Contraste</p>
      <div className="a11y-switch-row">
        <input
          id={contrastId}
          type="checkbox"
          role="switch"
          className="a11y-switch-input"
          checked={highContrast}
          onChange={handleChange}
          aria-describedby={contrastHintId}
        />
        <label htmlFor={contrastId} className="a11y-switch-label">
          Alto contraste
          <span className="a11y-switch-state" aria-hidden="true">{highContrast ? 'Ativado' : 'Desativado'}</span>
        </label>
      </div>
      <p className="a11y-hint" id={contrastHintId}>
        Modo escuro: fundo preto, texto branco, destaques em amarelo e foco bem visível.
        {forcedColors && ' O sistema está usando cores forçadas, que têm prioridade sobre esta opção.'}
      </p>
    </div>
  );
}

function SpacingSection({ onAnnounce }) {
  const { preferences, updatePreferences } = useAccessibility();
  const spacingPresetHintId = useId();
  const fieldIdBase = useId();

  const spacingPreset = getSpacingPreset(preferences);

  function handlePreset(level) {
    onAnnounce(
      `Espaçamento do texto: ${choiceLabel(SPACING_CHOICES, level)}.`,
      updatePreferences(withSpacingPreset(preferences, level))
    );
  }

  function handleField(field, value) {
    onAnnounce(
      `Espaçamento ${field.label.toLowerCase()}: ${choiceLabel(SPACING_CHOICES, value)}.`,
      updatePreferences({ [field.key]: value })
    );
  }

  return (
    <fieldset className="a11y-group" aria-describedby={spacingPreset === 'custom' ? spacingPresetHintId : undefined}>
      <legend className="a11y-legend">Espaçamento do texto</legend>
      <div className="a11y-choices">
        {SPACING_CHOICES.map((choice) => (
          <label className="a11y-choice" key={choice.value}>
            <input
              type="radio"
              name="a11y-spacing-preset"
              value={choice.value}
              checked={spacingPreset === choice.value}
              onChange={() => handlePreset(choice.value)}
            />
            <span>{choice.label}</span>
          </label>
        ))}
      </div>
      {spacingPreset === 'custom' && (
        <p className="a11y-hint" id={spacingPresetHintId}>
          Personalizado: os ajustes individuais abaixo são diferentes entre si.
        </p>
      )}

      <div className="a11y-fields">
        {SPACING_FIELDS.map((field) => {
          const selectId = `${fieldIdBase}-${field.key}`;
          return (
            <div className="a11y-field" key={field.key}>
              <label htmlFor={selectId}>{field.label}</label>
              <select
                id={selectId}
                className="a11y-select"
                value={preferences[field.key]}
                onChange={(event) => handleField(field, event.target.value)}
              >
                {SPACING_CHOICES.map((choice) => (
                  <option key={choice.value} value={choice.value}>{choice.label}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

// REQ-A33: só orienta e informa suporte. Os controles de leitura ficam na página da oportunidade, para não duplicá-los aqui
function ReadAloudSection() {
  const { supported: speechSupported, voiceMissing } = useSpeechReader();
  const speechGroupId = useId();

  return (
    <div className="a11y-group" role="group" aria-labelledby={speechGroupId}>
      <p className="a11y-legend" id={speechGroupId}>Leitura em voz alta</p>
      <p className="a11y-hint">
        Na página de uma oportunidade, use o botão “Ouvir oportunidade” para ouvir o título, as informações
        principais e a descrição em português do Brasil. A leitura só começa quando você pedir.
      </p>
      {!speechSupported && (
        <p className="a11y-note">Este navegador não oferece leitura em voz alta. As demais opções continuam funcionando.</p>
      )}
      {speechSupported && voiceMissing && (
        <p className="a11y-note">
          Este dispositivo não tem voz em português instalada; a leitura pode usar outra voz e a pronúncia pode ficar
          diferente.
        </p>
      )}
    </div>
  );
}

const CONTROL_SECTIONS = {
  'text-size': TextSizeSection,
  'high-contrast': ContrastSection,
  'text-spacing': SpacingSection,
  'read-aloud': ReadAloudSection,
};

/* ---------------------------------------------------------------------------
   Grupos (abas)
   --------------------------------------------------------------------------- */

function CategoryTabs({ selected, onSelect, idBase }) {
  const tabRefs = useRef({});

  // Padrão WAI-ARIA de abas (ativação automática): só a aba selecionada entra na ordem do Tab;
  // setas, Home e End movem o foco entre as abas
  function handleKeyDown(event) {
    const current = CATEGORIES.findIndex((category) => category.id === selected);
    let next;
    if (event.key === 'ArrowRight') next = (current + 1) % CATEGORIES.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + CATEGORIES.length) % CATEGORIES.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = CATEGORIES.length - 1;
    else return;

    event.preventDefault();
    const target = CATEGORIES[next].id;
    onSelect(target);
    tabRefs.current[target]?.focus();
  }

  return (
    <div className="a11y-tabs-wrap">
      <div className="a11y-tabs" role="tablist" aria-label="Categorias de recursos" onKeyDown={handleKeyDown}>
        {CATEGORIES.map((category) => {
          const isSelected = category.id === selected;
          return (
            <button
              key={category.id}
              ref={(node) => {
                tabRefs.current[category.id] = node;
              }}
              type="button"
              role="tab"
              id={`${idBase}-tab-${category.id}`}
              className="a11y-tab"
              aria-selected={isSelected}
              aria-controls={`${idBase}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(category.id)}
            >
              <CategoryIcon name={category.icon} />
              <span className="a11y-tab-label">{category.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CategoryPanel({ categoryId, idBase, onAnnounce }) {
  const category = CATEGORIES.find((item) => item.id === categoryId);
  const controls = getControls(categoryId);
  const alwaysOn = getAlwaysOn(categoryId);
  const alwaysOnTitleId = `${idBase}-always-title`;

  return (
    <div
      className="a11y-tabpanel"
      role="tabpanel"
      id={`${idBase}-panel`}
      aria-labelledby={`${idBase}-tab-${categoryId}`}
    >
      <div className="a11y-category-head">
        <h3 className="a11y-category-title">
          <CategoryIcon name={category.icon} />
          <span>{category.label}</span>
        </h3>
        <p className="a11y-hint">{category.description}</p>
      </div>

      {controls.length > 0 && (
        <section className="a11y-section">
          <h4 className="a11y-section-title">Ajustes para você escolher</h4>
          {controls.map((resource) => {
            const Section = CONTROL_SECTIONS[resource.id];
            return <Section key={resource.id} onAnnounce={onAnnounce} />;
          })}
        </section>
      )}

      {alwaysOn.length > 0 && (
        <section className="a11y-section" aria-labelledby={alwaysOnTitleId}>
          <h4 className="a11y-section-title" id={alwaysOnTitleId}>Sempre ativos</h4>
          <p className="a11y-hint">Funcionam o tempo todo, sem precisar ativar nada.</p>
          <ul className="a11y-always-list">
            {alwaysOn.map((resource) => (
              <li className="a11y-always-item" key={resource.id}>
                <p className="a11y-always-title">
                  <span className="a11y-always-check" aria-hidden="true">✓</span>
                  {resource.title}
                </p>
                <p className="a11y-always-summary">{resource.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function CloseIcon() {
  return (
    <svg
      className="a11y-panel-close-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

function PanelContent() {
  const { resetPreferences, storageFailed, closePanel, panelId } = useAccessibility();
  const [category, setCategory] = useState(DEFAULT_CATEGORY);
  // Montado só com o painel aberto: o texto anunciado começa vazio a cada abertura
  const [announcement, setAnnouncement] = useState('');
  const idBase = useId();

  function announce(message, saved) {
    setAnnouncement(saved ? message : `${message} ${STORAGE_WARNING}`);
  }

  function handleReset() {
    announce('Preferências restauradas para o padrão.', resetPreferences());
  }

  return (
    <>
      <div className="a11y-panel-header">
        <h2 className="a11y-panel-title" id={`${panelId}-title`}>Central de acessibilidade</h2>
        <button type="button" className="a11y-panel-close" onClick={closePanel}>
          <CloseIcon />
          <span>Fechar</span>
        </button>
      </div>

      <div className="a11y-panel-body">
        <p className="a11y-panel-intro" id={`${panelId}-intro`}>
          Escolha uma categoria para encontrar os recursos que facilitam sua navegação. Você pode acessar qualquer
          opção, sem precisar informar nenhuma condição.
        </p>

        {storageFailed && (
          <p className="a11y-note">{STORAGE_WARNING}</p>
        )}

        <CategoryTabs selected={category} onSelect={setCategory} idBase={idBase} />
        <CategoryPanel categoryId={category} idBase={idBase} onAnnounce={announce} />
      </div>

      <div className="a11y-panel-footer">
        <p className="a11y-save-note">
          Suas escolhas ficam salvas neste navegador e valem antes e depois do login.
        </p>
        <button type="button" className="a11y-reset" onClick={handleReset}>
          Restaurar padrão
        </button>
        <p className="a11y-credit">
          Símbolo de acessibilidade da ONU, desenhado pela Unidade de Design Gráfico da ONU e vetorizado por Pablo
          Busatto (
          <a href={CC_BY_SA_PAGE} target="_blank" rel="noopener noreferrer">
            CC BY-SA 4.0<span className="sr-only"> (abre em nova aba)</span>
          </a>
          ). O uso do símbolo não indica endosso da ONU.{' '}
          <a href={UN_SYMBOL_PAGE} target="_blank" rel="noopener noreferrer">
            Origem do símbolo<span className="sr-only"> (abre em nova aba)</span>
          </a>
          .
        </p>
      </div>

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
    </>
  );
}

export default function AccessibilityPanel() {
  const { isPanelOpen, closePanel, panelId, triggerRef } = useAccessibility();

  // Foco para dentro ao abrir, Tab preso, Esc fecha e o foco volta para quem abriu
  const panelRef = useFocusTrap(isPanelOpen, closePanel);

  // Safari e Firefox no macOS não focam botões ao clicar: devolve o foco ao gatilho explicitamente.
  // Declarado depois de useFocusTrap, então este cleanup roda depois do dele.
  useEffect(() => {
    if (!isPanelOpen) return undefined;
    const trigger = triggerRef.current;
    return () => {
      if (trigger?.isConnected) trigger.focus();
    };
  }, [isPanelOpen, triggerRef]);

  if (!isPanelOpen) return null;

  // Portal: a Sidebar e o Header têm transform/overflow que alterariam o position:fixed do painel
  return createPortal(
    <>
      <div className="a11y-panel-overlay" onClick={closePanel} aria-hidden="true" />
      <div
        id={panelId}
        ref={panelRef}
        className="a11y-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${panelId}-title`}
        aria-describedby={`${panelId}-intro`}
        tabIndex={-1}
      >
        <PanelContent />
      </div>
    </>,
    document.body
  );
}
