import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { compile } from 'sass';

rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true, filter: (path) => !path.endsWith('.scss') });
mkdirSync('dist/css', { recursive: true });
writeFileSync('dist/css/main.css', compile('src/scss/main.scss', { style: 'compressed' }).css);
