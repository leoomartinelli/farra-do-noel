import fs from 'node:fs'; import path from 'node:path';
const raiz = path.join(__dirname, 'arquivos'); // __dirname: o esbuild gera CommonJS
globalThis.FARRA_ARQUIVOS = new Map(fs.readdirSync(raiz, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => { const f = path.join(e.parentPath, e.name); return [path.relative(raiz, f), fs.readFileSync(f)]; }));
