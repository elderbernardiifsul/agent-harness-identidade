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
