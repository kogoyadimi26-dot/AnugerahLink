'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { decide } = require('../scripts/update');

test('versi terbaru: tidak ada tindakan', () => {
  assert.equal(decide({ branch: 'main', dirty: false, behind: 0, fetchOk: true }).action, 'none');
});

test('tertinggal dan bersih di main: diperbarui otomatis', () => {
  assert.equal(decide({ branch: 'main', dirty: false, behind: 3, fetchOk: true }).action, 'update');
});

test('tertinggal tetapi ada perubahan lokal: hanya peringatan, tidak menimpa', () => {
  const d = decide({ branch: 'main', dirty: true, behind: 3, fetchOk: true });
  assert.equal(d.action, 'warn');
  assert.match(d.message, /git stash/);
});

test('cabang selain main: peringatan dengan cara pindah ke main', () => {
  const d = decide({ branch: 'claude/funny-bardeen-qdrlqc', dirty: false, behind: 5, fetchOk: true });
  assert.equal(d.action, 'warn');
  assert.match(d.message, /git checkout main/);
});

test('tidak ada koneksi: lanjut dengan versi yang ada', () => {
  const d = decide({ branch: 'main', dirty: false, behind: 0, fetchOk: false });
  assert.equal(d.action, 'warn');
  assert.match(d.message, /koneksi/);
});
