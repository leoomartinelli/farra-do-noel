# Contrato do projeto (leia inteiro antes de escrever código)

Party game de Natal 2D. O navegador do computador ("TV", `/tv`) roda toda a simulação; os celulares (`/`) só mandam comandos.
JavaScript puro (ES modules), **sem build, sem CDN, sem dependência nova, funciona sem internet**. Textos em português do Brasil, simpáticos e curtos.
Público: família com crianças e avós, 1 a 10 jogadores nos minijogos (30 no bingo), TV vista de longe (nada de texto menor que 28px na TV).

## Regras de fluidez (inegociáveis)
- Meta: menos de 4 ms por quadro em 1920x1080 com 10 jogadores.
- Proibido por quadro: `shadowBlur`, `filter`, criar gradiente, `getImageData`, criar canvas, mexer no DOM. Desenho estático caro vai em `art.layer()` no `create()`.
- Evite alocar em laço quente; limite listas (partículas, projéteis). Nada de `setTimeout`/`setInterval`/`Date.now` em minijogo: use `dt` e `ctx.time`.
- Todo movimento multiplica por `dt`.

## Quem é dono de quê (NÃO edite arquivo de outro dono; se precisar de algo, resolva no seu arquivo e relate)
- Núcleo (coordenador): `server.js`, `public/js/main.js`, `public/js/core/{net,session,kit}.js`, `tools/simulate.mjs`, `tools/shot.mjs`, `package.json`, `public/*.html`
- Design: `public/js/core/art.js` (pode criar `public/js/core/art-*.js`)
- Pontuação: `public/js/core/{ranking,tournament}.js`, `tools/tournament.test.mjs`
- HUD: `public/js/ui/*`, `public/css/tv.css`
- Animação e som: `public/js/core/{fx,audio}.js`
- Controle: `public/js/controle.js`, `public/css/controle.css`
- Minijogos: um arquivo por jogo em `public/js/games/<id>.js` (carregado automaticamente)

As versões-base já funcionam. **Mantenha as assinaturas exportadas** e o arquivo sempre válido (escreva completo de uma vez: outros agentes usam seu módulo enquanto você trabalha).

## Minijogo
Exemplo completo e canônico: `public/js/games/gelo-fininho.js`. Leia também `core/session.js` (o `ctx`), `core/kit.js` (física), `core/art.js`, `core/fx.js`.

```js
export default {
  id: 'nome-do-arquivo', name: 'Nome', emoji: '🎁',
  desc: 'Uma frase com a regra (até ~60 letras).', howto: 'Joystick anda, A pula',
  category: 'corrida'|'sobrevivencia'|'arena'|'reflexo'|'habilidade'|'mente',
  win: 'race'|'survival'|'score', duration: 20..60, minPlayers: 1|2|3,
  controls: { kind:'stick', a:'Pular', b:'Empurrar' },     // a e b opcionais
  create(ctx) { return { update(dt), bot(p, inp, dt), draw(g) }; }
}
```
Controles (`kind`): `stick` (joystick, botões a/b opcionais) · `button` (um botão gigante, `a:'texto'`) · `lr` (dois botões grandes ◀ ▶ → `input.x` = -1/0/1, `a` opcional) · `dpad` (4 setas, x/y = -1/0/1, `a` opcional) · `choice` (`options:[{label, emoji?, color?}]` 2 a 6, `prompt?` → `input.choice` = índice só no quadro do toque, senão -1) · `espera` (`msg`).
`ctx.setLayout(p|null, layout)` troca durante o jogo (não chame todo quadro). `ctx.secret(p, texto)` mostra texto só naquele celular.

`p.input`: `x,y` (-1..1, y para baixo), `a,b` (segurando), `aPressed,bPressed,aReleased,bReleased` (só naquele quadro), `choice`.
`ctx`: W=1920, H=1080, players, time, timeLeft, rand, randInt, pick, shuffle, addScore(p,n,x,y), setScore, score(p), eliminate(p), finish(p), setProgress(p,v) (corridas: quem não chegou é ordenado por isso), isOut, isDone, active, alive, setTeams, teamOf, addTeamScore, teamScore, end(), say(texto), vibrate(p,ms), fx, sfx(nome), art, kit.
O motor termina a partida sozinho: tempo esgotado, todos fora/chegaram, ou último vivo (survival). 12s após o primeiro `finish` numa corrida.

Regras dos minijogos:
- Entende-se em 5 segundos. Diversão e boa sensação acima de complexidade. Dificuldade cresce aos poucos; rodada termina de forma emocionante.
- O HUD (tempo e placar) ocupa a faixa de cima: **não ponha nada importante em y < 130**.
- Tem que funcionar com 1 jogador (salvo minPlayers) e com 10; ninguém escondido atrás de ninguém; todos visíveis a tela toda.
- Personagens com pelo menos 80px (de preferência 100+), nome em cima (`art.nameTag`) ou raia identificada pela cor e nome.
- Eliminação só em `survival`, com jogo curto; nos outros, atordoar/renascer em até 2s.
- `bot(p, inp, dt)`: preenche `inp.x/y/a/b/choice` como uma pessoa mediana, com erros e atraso de reação variados (robôs não podem empatar sempre nem ser perfeitos). Também joga por quem perdeu a conexão. Para "apertar", alterne `inp.a` true/false.
- Tolerância a ~50 ms de atraso em jogos de reflexo/ritmo. Sem piscadas fortes (epilepsia) nem violência/gore.
- Capricho: use `fx.burst/float/ring/shake/trail`, `sfx`, `squash` via `sx/sy` do personagem, antecipação e celebração.
- O jogador parado sem tocar em nada não pode vencer nem quebrar o jogo.
- `draw(g)` não altera a lógica; todo `save` tem `restore`. `draw` também é chamado antes do início (tempo 0) e depois do fim.

## Protocolo do celular (JSON por WebSocket em `/ws`; ver `server.js`)
Envia: `{t:'hello', id, name, char}` (id aleatório persistente no localStorage) · binário de 3 bytes `[int8 x*127, int8 y*127, bits(1=A,2=B)]` quando muda · `{t:'ev', k:'choice', v:índice}` · `{t:'ev', k:'start'|'next'|'pause'|'lobby'}` (só vale do líder "vip") · `{t:'ev', k:'reacao', v:emoji}` · `{t:'profile', name, char}` · `{t:'leave'}` · `{t:'ping', ts}`.
Recebe: `welcome{slot,name,char,tv}` · `full` · `kicked` · `bye` · `replaced` · `tv{online}` · `pong{ts}` · `vip{vip}` · `fase{fase:'lobby'|'intro'|'countdown'|'play'|'finish'|'result'|'podium', vip, jogo:{nome,emoji,desc}|null, pausa}` · `layout{layout}` (kinds acima e `lobby`) · `secret{text}` · `vibra{ms}` · `resultado{lugar,ganho,total}` · `podio{lugar,total}`.
Cor do jogador = `COLORS[slot]` de `core/art.js`; personagens = `CHARS`.

## Testes
- `node tools/simulate.mjs [id...]` joga com robôs em vários números de jogadores e acusa defeitos. Tem que dar ✅.
- `node tools/shot.mjs <prefixo-saída> "jogo=<id>&bots=6&direto" 3,10` tira fotos reais; **olhe as fotos com Read** e corrija o visual. Salve em `/private/tmp/claude-501/s/691845916093/scratchpad/`. O script sobe servidor próprio em porta livre.
- Não faça commit, não instale nada, não mate processos que não iniciou.
