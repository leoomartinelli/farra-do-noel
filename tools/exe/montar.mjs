// Monta o programa de dois cliques: no Windows, Node + jogo num .exe só; no Mac, um .app com o Node oficial e o jogo dentro. Roda no GitHub Actions; cada sistema monta o seu.
// uso: npm i --no-save esbuild postject rcedit && node tools/exe/montar.mjs   -> saida/
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const SAIDA = 'saida'; const TMP = 'saida/tmp'; fs.rmSync(SAIDA, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const { version } = JSON.parse(fs.readFileSync('package.json')); const roda = (c, ...a) => execFileSync(c, a, { stdio: 'inherit' });
const mac = process.platform === 'darwin';
await build({ entryPoints: [mac ? 'tools/exe/entrada-mac.mjs' : 'tools/exe/entrada.mjs'], bundle: true, platform: 'node', format: 'cjs', outfile: TMP + '/jogo.cjs', external: ['bufferutil', 'utf-8-validate'], logOverride: { 'empty-import-meta': 'silent' } });
const arquivos = fs.readdirSync('public', { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => path.join(e.parentPath, e.name).split(path.sep).join('/')); arquivos.push('node_modules/qrcode-generator/dist/qrcode.mjs');

if (process.platform === 'win32') {
  const { inject } = await import('postject');
  fs.writeFileSync(TMP + '/lista.json', JSON.stringify(arquivos));
  fs.writeFileSync(TMP + '/sea.json', JSON.stringify({ main: TMP + '/jogo.cjs', output: TMP + '/jogo.blob', disableExperimentalSEAWarning: true, useCodeCache: false, assets: { lista: TMP + '/lista.json', ...Object.fromEntries(arquivos.map((a) => [a, a])) } }));
  roda(process.execPath, '--experimental-sea-config', TMP + '/sea.json'); const blob = fs.readFileSync(TMP + '/jogo.blob');
  const exe = SAIDA + '/Farra-do-Noel.exe'; fs.copyFileSync(process.execPath, exe);
  const { rcedit } = await import('rcedit'); await rcedit(exe, { icon: 'tools/exe/icone.ico', 'file-version': version, 'product-version': version, 'version-string': { ProductName: 'Farra do Noel', FileDescription: 'Farra do Noel', CompanyName: 'leoomartinelli', OriginalFilename: 'Farra-do-Noel.exe', InternalName: 'Farra do Noel', LegalCopyright: 'Léo Martinelli. Inclui Node.js (licença MIT).' } });
  await inject(exe, 'NODE_SEA_BLOB', blob, { sentinelFuse: 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2' });
} else if (mac) {
  const app = SAIDA + '/Farra do Noel.app/Contents'; fs.mkdirSync(app + '/MacOS', { recursive: true }); fs.mkdirSync(app + '/Resources'); const partes = [];
  for (const arq of ['arm64', 'x64']) { // um programa só para Mac com chip Apple e com Intel
    const nome = `node-${process.version}-darwin-${arq}.tar.gz`; const base = `https://nodejs.org/dist/${process.version}/`;
    const pega = async (u) => { const r = await fetch(base + u); if (!r.ok) throw new Error(u + ' ' + r.status); return Buffer.from(await r.arrayBuffer()); };
    const [tar, somas] = await Promise.all([pega(nome), pega('SHASUMS256.txt')]); const soma = crypto.createHash('sha256').update(tar).digest('hex'); if (!somas.toString().includes(`${soma}  ${nome}`)) throw new Error('soma não confere: ' + nome);
    fs.writeFileSync(`${TMP}/${nome}`, tar); roda('tar', '-xzf', `${TMP}/${nome}`, '-C', TMP); partes.push(`${TMP}/node-${process.version}-darwin-${arq}/bin/node`);
  }
  roda('lipo', '-create', '-output', app + '/MacOS/node', ...partes); fs.copyFileSync('tools/exe/icone.icns', app + '/Resources/icone.icns');
  roda('clang', '-O2', '-arch', 'arm64', '-arch', 'x86_64', '-mmacosx-version-min=11.0', '-o', app + '/MacOS/farra', 'tools/exe/abrir-mac.c');
  fs.copyFileSync(TMP + '/jogo.cjs', app + '/Resources/jogo.cjs'); for (const a of arquivos) fs.cpSync(a, app + '/Resources/arquivos/' + a);
  fs.copyFileSync(`${TMP}/node-${process.version}-darwin-arm64/LICENSE`, app + '/Resources/LICENCA-Node.txt');
  fs.writeFileSync(app + '/Info.plist', `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>Farra do Noel</string><key>CFBundleDisplayName</key><string>Farra do Noel</string><key>CFBundleIdentifier</key><string>io.github.leoomartinelli.farra-do-noel</string><key>CFBundleExecutable</key><string>farra</string><key>CFBundleIconFile</key><string>icone</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>${version}</string><key>CFBundleVersion</key><string>${version}</string><key>LSMinimumSystemVersion</key><string>13.5</string><key>LSUIElement</key><true/><key>NSLocalNetworkUsageDescription</key><string>Para os celulares do mesmo Wi-Fi virarem controles.</string></dict></plist>`);
  fs.writeFileSync(TMP + '/permissoes.plist', '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/><key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/></dict></plist>');
  roda('codesign', '--force', '--sign', '-', '--entitlements', TMP + '/permissoes.plist', app + '/MacOS/node'); roda('codesign', '--force', '--sign', '-', SAIDA + '/Farra do Noel.app'); roda('codesign', '--verify', '--strict', SAIDA + '/Farra do Noel.app');
  fs.mkdirSync(TMP + '/disco'); roda('ditto', SAIDA + '/Farra do Noel.app', TMP + '/disco/Farra do Noel.app');
  roda('hdiutil', 'create', '-volname', 'Farra do Noel', '-srcfolder', TMP + '/disco', '-format', 'UDZO', '-ov', SAIDA + '/Farra-do-Noel.dmg');
}
for (const f of fs.readdirSync(SAIDA)) if (/\.(exe|dmg)$/.test(f)) console.log(f, (fs.statSync(SAIDA + '/' + f).size / 1e6).toFixed(0) + ' MB');
