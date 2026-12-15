import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssetPath } from '../src/utils/media';

test('resolveAssetPath builds relative paths for production ./ base', () => {
  assert.equal(resolveAssetPath('images/1.jpg', './'), './images/1.jpg');
  assert.equal(resolveAssetPath('/images/1.jpg', './'), './images/1.jpg');
  assert.equal(resolveAssetPath('./images/template.jpg', './'), './images/template.jpg');
});

test('resolveAssetPath builds root paths for dev / base', () => {
  assert.equal(resolveAssetPath('images/1.jpg', '/'), '/images/1.jpg');
  assert.equal(resolveAssetPath('/images/icon.png', '/'), '/images/icon.png');
});

test('resolveAssetPath supports explicit subpath bases', () => {
  assert.equal(resolveAssetPath('/images/1.jpg', '/resala/'), '/resala/images/1.jpg');
  assert.equal(resolveAssetPath('images/1.jpg', '/resala'), '/resala/images/1.jpg');
});

test('resolveAssetPath leaves absolute, data, and blob URLs untouched', () => {
  assert.equal(
    resolveAssetPath('https://example.com/a.jpg', './'),
    'https://example.com/a.jpg'
  );
  assert.equal(
    resolveAssetPath('data:image/png;base64,AAA', '/resala/'),
    'data:image/png;base64,AAA'
  );
  assert.equal(
    resolveAssetPath('blob:https://example.com/123', './'),
    'blob:https://example.com/123'
  );
});
