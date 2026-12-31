// Builds the one-file game: dist/Skirmish_v<version>.html
import { build } from 'esbuild';
import fs from 'fs';
const VERSION = '0.8';
// where online matches are kept, and where the game lives. Set by: DB=https://... SITE=https://... node build.mjs
const DB = process.env.DB ?? 'https://skirmish-134eb-default-rtdb.asia-southeast1.firebasedatabase.app', SITE = process.env.SITE ?? 'https://pixel549.github.io/Skirmish/';
const out = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', minify: true, define: { __DB__: JSON.stringify(DB), __SITE__: JSON.stringify(SITE) }, target: 'es2020', nodePaths: ['node_modules'], legalComments: 'inline', logLevel: 'warning' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = (name, weight, f) => `@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/' + f).toString('base64')}) format('woff2')}`;
const fonts = font('Head', '400 900', 'bowlby-one/files/bowlby-one-latin-400-normal.woff2') + font('Body', 500, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-500-normal.woff2') + font('Body', 700, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2');
const page = fs.readFileSync('src/page.html', 'utf8').replace('/*GAME*/', () => js).replace('/*FONTS*/', () => fonts);
fs.writeFileSync(`dist/Skirmish_v${VERSION}.html`, page);
fs.writeFileSync('index.html', page);   // what the website serves
console.log((page.length / 1e6).toFixed(2) + ' MB');
