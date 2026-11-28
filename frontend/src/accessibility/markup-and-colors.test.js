import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../', import.meta.url));

// Ignora os arquivos "._*" (AppleDouble) que o macOS cria em discos ExFAT e remove comentários /* */
// (o Footer cita "<nav>" num comentário)
function arquivosJsx(pasta) {
  return readdirSync(join(SRC, pasta))
    .filter((nome) => nome.endsWith('.jsx') && !nome.startsWith('._'))
    .map((nome) => ({
      nome: `${pasta}/${nome}`,
      texto: readFileSync(join(SRC, pasta, nome), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
    }));
}

const FONTES = [...arquivosJsx('pages'), ...arquivosJsx('components')];

describe('REQ-A03: estrutura semântica', () => {
  it('todo elemento com id="main-content" é um <main>', () => {
    const invalidos = [];
    for (const { nome, texto } of FONTES) {
      for (const [, tag] of texto.matchAll(/<(\w+)\b[^<>]*\bid="main-content"/g)) {
        if (tag !== 'main') invalidos.push(`${nome}: <${tag}>`);
      }
    }
    assert.deepEqual(invalidos, []);
  });

  it('toda <nav> tem nome acessível (aria-label ou aria-labelledby)', () => {
    const semNome = [];
    for (const { nome, texto } of FONTES) {
      for (const [abertura] of texto.matchAll(/<nav\b[^>]*>/g)) {
        if (!/aria-label(?:ledby)?=/.test(abertura)) semNome.push(`${nome}: ${abertura.replace(/\s+/g, ' ').slice(0, 60)}`);
      }
    }
    assert.deepEqual(semNome, []);
  });
});

function tokenDeCor(css, nome) {
  const m = css.match(new RegExp(`${nome}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(m, `token ${nome} não encontrado em index.css`);
  return m[1];
}

function luminancia(hex) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(n >> 16) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

function contraste(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

describe('REQ-A19: tokens de cor com contraste AA (4,5:1)', () => {
  const css = readFileSync(join(SRC, 'styles/index.css'), 'utf8');
  const BRANCO = '#ffffff';
  const BG_LIGHT = tokenDeCor(css, '--bg-light');
  // Extremo mais escuro do degradê do fundo cinza da página (body em index.css)
  const FUNDO_PAGINA_ESCURO = '#bec3c9';

  it('--text-medium é legível sobre branco, --bg-light e o fundo cinza da página', () => {
    const texto = tokenDeCor(css, '--text-medium');
    for (const fundo of [BRANCO, BG_LIGHT, FUNDO_PAGINA_ESCURO]) {
      assert.ok(contraste(texto, fundo) >= 4.5, `${texto} sobre ${fundo} = ${contraste(texto, fundo).toFixed(2)}:1`);
    }
  });

  it('--indigo-fill suporta texto branco e --indigo-text é legível sobre branco', () => {
    assert.ok(contraste(BRANCO, tokenDeCor(css, '--indigo-fill')) >= 4.5);
    assert.ok(contraste(tokenDeCor(css, '--indigo-text'), BRANCO) >= 4.5);
  });
});
