import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ALL_CATEGORY,
  CATEGORIES,
  DEFAULT_CATEGORY,
  RESOURCES,
  getAlwaysOn,
  getControls,
  getResources,
  isCategoryId,
} from './resources.js';

const ids = (list) => list.map((resource) => resource.id);

describe('central de acessibilidade: catálogo de recursos', () => {
  it('tem os quatro grupos pedidos, na ordem, e abre em "Todos os recursos"', () => {
    assert.deepEqual(
      CATEGORIES.map((category) => category.label),
      ['Visão', 'Mobilidade', 'Leitura e compreensão', 'Todos os recursos']
    );
    assert.equal(DEFAULT_CATEGORY, ALL_CATEGORY);
    assert.ok(isCategoryId('motora'));
    assert.ok(!isCategoryId('cegueira'));
  });

  it('cada grupo tem um ícone próprio e o componente de ícones sabe desenhá-lo', () => {
    const icons = CATEGORIES.map((category) => category.icon);
    assert.deepEqual(icons, ['eye', 'hand', 'book', 'sliders']);
    const fonte = readFileSync(fileURLToPath(new URL('../components/CategoryIcon.jsx', import.meta.url)), 'utf8');
    for (const icon of icons) {
      assert.ok(fonte.includes(`${icon}:`), `CategoryIcon.jsx não desenha o ícone ${icon}`);
    }
  });

  it('ids de recursos são únicos e cada recurso pertence a pelo menos um grupo existente', () => {
    assert.equal(new Set(ids(RESOURCES)).size, RESOURCES.length);
    const groups = CATEGORIES.filter((category) => category.id !== ALL_CATEGORY).map((category) => category.id);
    for (const resource of RESOURCES) {
      assert.ok(resource.categories.length > 0, `${resource.id} sem grupo`);
      for (const category of resource.categories) {
        assert.ok(groups.includes(category), `${resource.id}: grupo desconhecido "${category}"`);
      }
    }
  });

  it('"Todos os recursos" reúne todos os recursos, sem repetir os que estão em mais de um grupo', () => {
    assert.deepEqual(ids(getResources(ALL_CATEGORY)), ids(RESOURCES));
    const multiGroup = RESOURCES.filter((resource) => resource.categories.length > 1);
    assert.ok(multiGroup.length > 0, 'nenhum recurso aparece em mais de um grupo');
    for (const resource of multiGroup) {
      assert.equal(getResources(ALL_CATEGORY).filter((item) => item.id === resource.id).length, 1);
    }
  });

  it('todo grupo tem recursos e todo recurso aparece em todos os grupos que declara', () => {
    for (const category of CATEGORIES) {
      assert.ok(getResources(category.id).length > 0, `grupo vazio: ${category.id}`);
    }
    for (const resource of RESOURCES) {
      for (const category of resource.categories) {
        assert.ok(ids(getResources(category)).includes(resource.id));
      }
    }
  });

  it('preserva os quatro ajustes que já existiam, com o texto e o contraste no grupo visual', () => {
    assert.deepEqual(ids(getControls(ALL_CATEGORY)), ['text-size', 'high-contrast', 'text-spacing', 'read-aloud']);
    assert.ok(ids(getControls('visual')).includes('text-size'));
    assert.ok(ids(getControls('visual')).includes('high-contrast'));
    assert.ok(ids(getControls('leitura')).includes('text-spacing'));
    assert.ok(ids(getControls('leitura')).includes('read-aloud'));
  });

  it('navegação por teclado e foco visível são recursos "sempre ativos", sem ajuste a ligar', () => {
    for (const id of ['keyboard', 'focus-visible']) {
      const resource = RESOURCES.find((item) => item.id === id);
      assert.ok(resource, `${id} ausente do catálogo`);
      assert.equal(resource.kind, 'always');
      assert.ok(resource.categories.includes('motora'));
      assert.ok(ids(getAlwaysOn('motora')).includes(id));
    }
    assert.ok(getAlwaysOn(ALL_CATEGORY).every((resource) => resource.summary));
  });

  it('o painel sabe desenhar cada ajuste do catálogo', () => {
    const fonte = readFileSync(fileURLToPath(new URL('../components/AccessibilityPanel.jsx', import.meta.url)), 'utf8');
    for (const resource of getControls(ALL_CATEGORY)) {
      assert.ok(fonte.includes(`'${resource.id}':`), `AccessibilityPanel.jsx não desenha o ajuste ${resource.id}`);
    }
  });
});
