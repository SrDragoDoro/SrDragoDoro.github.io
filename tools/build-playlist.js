#!/usr/bin/env node
/*
 * Genera assets/audio/music/playlist.json a partir de los MP3 de la carpeta.
 *
 * Uso:
 *   node tools/build-playlist.js
 *
 * Para añadir una canción: copia el mp3 en
 * assets/audio/music/playlist/, ejecuta este script y recarga la página.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const playlistDir = path.join(root, 'assets', 'audio', 'music', 'playlist');
const outFile = path.join(root, 'assets', 'audio', 'music', 'playlist.json');

function cleanTitle(fileName) {
  return fileName
    .replace(/\.mp3$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/-+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(function (word) {
      if (/^[a-z]{2,4}$/i.test(word) && /^(fr|en|jp|ja|es|de|it)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

if (!fs.existsSync(playlistDir)) {
  console.error('No existe la carpeta: ' + playlistDir);
  process.exit(1);
}

const tracks = fs
  .readdirSync(playlistDir, { withFileTypes: true })
  .filter(function (entry) { return entry.isFile() && /\.mp3$/i.test(entry.name); })
  .map(function (entry) { return entry.name; })
  .sort(function (a, b) { return a.localeCompare(b, 'en'); })
  .map(function (name) {
    return {
      file: 'assets/audio/music/playlist/' + name,
      title: cleanTitle(name)
    };
  });

fs.writeFileSync(outFile, JSON.stringify(tracks, null, 2) + '\n', 'utf8');
console.log('Playlist generada: ' + path.relative(root, outFile) + ' (' + tracks.length + ' canciones)');
