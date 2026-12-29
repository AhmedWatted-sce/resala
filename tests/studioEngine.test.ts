import assert from 'node:assert/strict';
import test from 'node:test';
import { StudioLayer } from '../src/types';
import {
  alignLayers,
  clampZoom,
  computeFitZoom,
  computeSnapPosition,
  duplicateLayers,
  expandSelectionWithGroups,
  formatZoomPercent,
  getLayerDisplayLabel,
  getLogicalArtboardSize,
  groupLayers,
  nudgeLayers,
  reorderLayerZIndex,
  toggleHideLayers,
  toggleLockLayers,
  ungroupLayers,
  zoomInStep,
  zoomOutStep,
} from '../src/utils/studioEngine';

const sampleLayers: StudioLayer[] = [
  {
    id: 'l1',
    type: 'text',
    x: 40,
    y: -30,
    scale: 1,
    rotation: 0,
    zIndex: 5,
    text: 'صباح الخير والسكينة',
  },
  {
    id: 'l2',
    type: 'shape',
    shapeKind: 'line',
    x: -15,
    y: 25,
    scale: 1,
    rotation: 0,
    zIndex: 6,
  },
  {
    id: 'l3',
    type: 'icon',
    iconName: 'feather',
    x: 10,
    y: 80,
    scale: 1,
    rotation: 0,
    zIndex: 7,
    locked: true,
  },
];

test('computeFitZoom fits entire artboard inside desktop and mobile viewports without clipping', () => {
  const story = getLogicalArtboardSize('9/16');
  assert.equal(story.width * story.exportScale, 1080);
  assert.equal(story.height * story.exportScale, 1920);

  const desktopZoom = computeFitZoom(820, 780, story.width, story.height);
  assert.ok(story.height * desktopZoom <= 780 - 50);
  assert.ok(story.width * desktopZoom <= 820 - 50);

  const mobileZoom = computeFitZoom(360, 320, story.width, story.height, 28, 28);
  assert.ok(story.height * mobileZoom <= 320 - 24);
  assert.ok(mobileZoom >= 0.25);

  assert.equal(clampZoom(10), 3);
  assert.equal(clampZoom(0.01), 0.25);
  assert.ok(zoomInStep(1) > 1);
  assert.ok(zoomOutStep(1) < 1);
  assert.equal(formatZoomPercent(0.85), '85%');
});

test('computeSnapPosition snaps to center and safe margins cleanly', () => {
  const art = getLogicalArtboardSize('9/16');
  const centerSnap = computeSnapPosition(4, -3, art, { threshold: 8 });
  assert.equal(centerSnap.x, 0);
  assert.equal(centerSnap.y, 0);
  assert.equal(centerSnap.guideCenterX, true);
  assert.equal(centerSnap.guideCenterY, true);

  const leftSafeEdge = -(art.width / 2 - 28);
  const safeSnap = computeSnapPosition(leftSafeEdge + 3, 50, art, {
    threshold: 8,
    snapToSafeMargins: true,
  });
  assert.equal(safeSnap.x, leftSafeEdge);
  assert.equal(safeSnap.guideSafeLeft, true);
  assert.equal(safeSnap.guideCenterY, false);
});

test('alignLayers and nudgeLayers honor locked layers', () => {
  const art = getLogicalArtboardSize('9/16');
  const aligned = alignLayers(sampleLayers, ['l1', 'l3'], 'center-x', art);
  assert.equal(aligned.find((l) => l.id === 'l1')?.x, 0);
  assert.equal(aligned.find((l) => l.id === 'l3')?.x, 10, 'Locked layer must not move');

  const nudged = nudgeLayers(sampleLayers, ['l1', 'l3'], 10, -5);
  assert.equal(nudged.find((l) => l.id === 'l1')?.x, 50);
  assert.equal(nudged.find((l) => l.id === 'l1')?.y, -35);
  assert.equal(nudged.find((l) => l.id === 'l3')?.x, 10, 'Locked layer must not nudge');
});

test('groupLayers, expandSelectionWithGroups, duplicateLayers, and ungroupLayers preserve group integrity', () => {
  const { layers: grouped, groupId } = groupLayers(sampleLayers, ['l1', 'l2'], 'grp-test');
  assert.equal(groupId, 'grp-test');

  const expanded = expandSelectionWithGroups(grouped, ['l1']);
  assert.deepEqual(expanded.sort(), ['l1', 'l2']);

  const { layers: duped, newIds } = duplicateLayers(grouped, ['l1', 'l2'], 18, 999);
  assert.equal(newIds.length, 2);
  const cloned = duped.filter((l) => newIds.includes(l.id));
  assert.ok(cloned[0].groupId && cloned[0].groupId !== 'grp-test');
  assert.equal(cloned[0].groupId, cloned[1].groupId);
  assert.equal(cloned[0].x, sampleLayers[0].x + 18);

  const ungrouped = ungroupLayers(grouped, ['l1']);
  assert.equal(ungrouped.find((l) => l.id === 'l1')?.groupId, undefined);
  assert.equal(ungrouped.find((l) => l.id === 'l2')?.groupId, undefined);
});

test('toggleLockLayers, toggleHideLayers, reorderLayerZIndex, and display labels work reliably', () => {
  const locked = toggleLockLayers(sampleLayers, ['l1', 'l2']);
  assert.equal(locked.every((l) => !['l1', 'l2'].includes(l.id) || l.locked), true);
  const unlocked = toggleLockLayers(locked, ['l1', 'l2']);
  assert.equal(unlocked.every((l) => !['l1', 'l2'].includes(l.id) || !l.locked), true);

  const hidden = toggleHideLayers(sampleLayers, ['l2']);
  assert.equal(hidden.find((l) => l.id === 'l2')?.hidden, true);
  const shown = toggleHideLayers(hidden, ['l2']);
  assert.equal(shown.find((l) => l.id === 'l2')?.hidden, false);

  const toFront = reorderLayerZIndex(sampleLayers, 'l1', 'front');
  const maxZ = Math.max(...toFront.map((l) => l.zIndex));
  assert.equal(toFront.find((l) => l.id === 'l1')?.zIndex, maxZ);

  const toBack = reorderLayerZIndex(sampleLayers, 'l3', 'back');
  const minZ = Math.min(...toBack.map((l) => l.zIndex));
  assert.equal(toBack.find((l) => l.id === 'l3')?.zIndex, minZ);

  assert.equal(getLayerDisplayLabel(sampleLayers[0]), 'صباح الخير والسكينة');
  assert.equal(getLayerDisplayLabel(sampleLayers[1]), 'خط فاصل');
});
