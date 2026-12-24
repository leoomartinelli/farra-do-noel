import { falaDe, AVISOS } from '../../public/js/bingo/falas.js';
const f = { ...AVISOS }; for (let n = 1; n <= 75; n++) f[n] = falaDe(n);
console.log(JSON.stringify(f));
