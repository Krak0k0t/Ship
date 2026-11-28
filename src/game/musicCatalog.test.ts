import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUBDUED_MUSIC_VOLUME,
  MUSIC_TRACKS,
  buildTrackAudioUrl,
  clampMusicVolume,
  findNextCarouselIndex,
  getMp3CompanionFilename,
  isTrackAvailable,
  resolvePlayableTrackFilename,
  stepCarouselIndex,
} from './musicCatalog';

test('MUSIC_TRACKS preserves exact 6 requested filenames including trailing space in Vår ära vår plikt .ogg', () => {
  assert.equal(MUSIC_TRACKS.length, 6);
  const filenames = MUSIC_TRACKS.map((t) => t.filename);
  assert.deepEqual(filenames, [
    'Drums of the Scarlet Witch.ogg',
    'Krig i havet.ogg',
    'Leviathan.ogg',
    'Vår ära vår plikt .ogg',
    'Aquatic Assault Theme.ogg',
    'Battle at the Gates.ogg',
  ]);
  for (const track of MUSIC_TRACKS) {
    assert.ok(track.defaultTitle.length > 3);
    assert.ok(track.defaultSituation.length > 3);
  }
});

test('buildTrackAudioUrl safely encodes spaces and Nordic diacritics', () => {
  const url = buildTrackAudioUrl('Vår ära vår plikt .ogg');
  assert.equal(url.startsWith('./music/'), true);
  assert.equal(url.includes('%20.ogg'), true);
  assert.equal(decodeURIComponent(url.replace('./music/', '')), 'Vår ära vår plikt .ogg');
});

test('stepCarouselIndex wraps cleanly in both directions', () => {
  assert.equal(stepCarouselIndex(0, -1, 6), 5);
  assert.equal(stepCarouselIndex(5, 1, 6), 0);
  assert.equal(stepCarouselIndex(2, 1, 6), 3);
});

test('findNextCarouselIndex skips missing files when partial set is available and steps normally otherwise', () => {
  const partial = ['Drums of the Scarlet Witch.ogg', 'Leviathan.ogg'];
  assert.equal(findNextCarouselIndex(0, 1, partial), 2);
  assert.equal(findNextCarouselIndex(2, -1, partial), 0);
  assert.equal(isTrackAvailable(MUSIC_TRACKS[3], partial), false);
  assert.equal(findNextCarouselIndex(0, 1, []), 1);
});

test('MP3 companions resolve cleanly for Safari/WebKit compatibility and MP3-only bundles', () => {
  assert.equal(
    getMp3CompanionFilename('Vår ära vår plikt .ogg'),
    'Vår ära vår plikt .mp3',
  );
  const both = [
    'Drums of the Scarlet Witch.ogg',
    'Drums of the Scarlet Witch.mp3',
    'Leviathan.mp3',
  ];
  assert.equal(
    resolvePlayableTrackFilename('Drums of the Scarlet Witch.ogg', both, false),
    'Drums of the Scarlet Witch.ogg',
  );
  assert.equal(
    resolvePlayableTrackFilename('Drums of the Scarlet Witch.ogg', both, true),
    'Drums of the Scarlet Witch.mp3',
  );
  assert.equal(
    resolvePlayableTrackFilename('Leviathan.ogg', both, false),
    'Leviathan.mp3',
  );
  assert.equal(isTrackAvailable(MUSIC_TRACKS[2], ['Leviathan.mp3']), true);
  assert.equal(resolvePlayableTrackFilename('Krig i havet.ogg', both, true), null);
});

test('subdued music volume defaults around 28% and clamps cleanly', () => {
  assert.ok(DEFAULT_SUBDUED_MUSIC_VOLUME > 0 && DEFAULT_SUBDUED_MUSIC_VOLUME <= 0.3);
  assert.equal(clampMusicVolume(-0.5), 0);
  assert.equal(clampMusicVolume(1.8), 1);
  assert.equal(clampMusicVolume(Number.NaN), DEFAULT_SUBDUED_MUSIC_VOLUME);
});
