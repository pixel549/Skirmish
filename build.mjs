// Builds the one-file game: dist/Skirmish_v<version>.html
import { build } from 'esbuild';
import fs from 'fs';
const VERSION = '1.2.1';
// where online matches are kept, and where the game lives. Set by: DB=https://... SITE=https://... node build.mjs
const DB = process.env.DB ?? 'https://skirmish-134eb-default-rtdb.asia-southeast1.firebasedatabase.app', SITE = process.env.SITE ?? 'https://pixel549.github.io/Skirmish/';
// the Android app offered for download (android/build.sh makes it). It loads the site, so it rarely needs a new one.
const APK = process.env.APK ?? 'Skirmish_v1.0.apk', APPBUILD = +/versionCode="(\d+)"/.exec(fs.readFileSync('android/AndroidManifest.xml', 'utf8'))[1];
if (!fs.readFileSync('android/src/dev/jake/skirmish/MainActivity.java', 'utf8').includes(`return ${APPBUILD};`)) throw new Error('MainActivity build() must match versionCode');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', minify: true, define: { __DB__: JSON.stringify(DB), __SITE__: JSON.stringify(SITE), __APK__: JSON.stringify(APK), __APPBUILD__: String(APPBUILD) }, target: 'es2020', nodePaths: ['node_modules'], legalComments: 'inline', logLevel: 'warning' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = (name, weight, f) => `@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/@fontsource/' + f).toString('base64')}) format('woff2')}`;
const fonts = font('Head', '400 900', 'bowlby-one/files/bowlby-one-latin-400-normal.woff2') + font('Body', 500, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-500-normal.woff2') + font('Body', 700, 'barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2');
const page = fs.readFileSync('src/page.html', 'utf8').replace('/*GAME*/', () => js).replace('/*FONTS*/', () => fonts);
fs.writeFileSync(`dist/Skirmish_v${VERSION}.html`, page);
fs.writeFileSync('index.html', page);   // what the website serves
console.log((page.length / 1e6).toFixed(2) + ' MB');
// the text version, for browsers without 3D
const plain = await build({ entryPoints: ['src/plain.js'], bundle: true, write: false, format: 'iife', minify: true, define: { __DB__: JSON.stringify(DB) } });
fs.writeFileSync('plain.html', fs.readFileSync('src/plain.html', 'utf8').replace('/*GAME*/', () => plain.outputFiles[0].text.replace(/<\/script/g, '<\\/script')));
