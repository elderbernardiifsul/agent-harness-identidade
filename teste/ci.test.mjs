// O workflow é a única peça que não roda aqui: confere que os passos combinados continuam nele.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RAIZ } from './apoio/modelo.mjs';

test('o workflow testa em push e PR e solta release com dist/ em tag v*', () => {
  const ci = fs.readFileSync(`${RAIZ}/.github/workflows/ci.yml`, 'utf8');
  assert.match(ci, /pull_request:/);
  assert.match(ci, /tags: \['v\*'\]/);
  assert.match(ci, /run: npm test/);
  assert.match(ci, /git diff --exit-code -- dist\//);
  assert.match(ci, /node ferramentas\/mudanca\.mjs --tag "\$GITHUB_REF_NAME"/);
  assert.match(ci, /gh release create "\$GITHUB_REF_NAME" dist\/\*/);
});

test('o workflow tem permissão mínima, bash nos três sistemas e actions atuais', () => {
  const ci = fs.readFileSync(`${RAIZ}/.github/workflows/ci.yml`, 'utf8');
  assert.match(ci, /^permissions:\n  contents: read$/m, 'permissão de leitura por padrão; só a release escreve');
  assert.match(ci, /release:[\s\S]*permissions:\n      contents: write/);
  assert.match(ci, /^defaults:\n  run:\n    shell: bash/m, 'no Windows, o pwsh só confere o último comando de um bloco');
  assert.match(ci, /os: \[ubuntu-latest, windows-latest, macos-latest\]/);
  for (const uso of ci.matchAll(/uses: (actions\/[\w-]+)@v(\d+)/g)) assert.ok(Number(uso[2]) >= 7, `${uso[1]}@v${uso[2]} é anterior à v7 (as majors até a v4 rodam em Node 20, que o GitHub está descontinuando)`);
});
