"use strict";
/*
 * Game Creator — 100% homemade AI. No outside service, no key, no network.
 *
 * The brain reads your description, works out the genre, theme, speed,
 * difficulty and special features (boss, double jump, power-ups,
 * 2-player…), then writes a complete playable game from its own
 * game-making knowledge. Tweaks re-read your words and rebuild.
 * Saved games live in banner.createdGames on this device; games play
 * in a sandboxed iframe.
 */
(function () {
	const $ = (id) => document.getElementById(id);
	const GAMES_STORE = "banner.createdGames";
	const MAX_GAMES = 20;

	const IDEAS = [
		"Neon space shooter with a boss every 5 levels",
		"Geometry Dash-style cube runner with spikes and double jump",
		"Snake that gets faster and spawns golden apples",
		"Tower defense with 3 towers and waves of robots",
		"Flappy bird in space with gravity flips",
		"2-player pong with power-ups (W/S vs arrows)",
		"Clicker game: build a cookie empire",
		"Maze escape with a timer and keys to collect",
		"Brick breaker with power-ups",
		"Racing game dodging traffic at night",
	];

	/* ---------------- The brain: read the description ---------------- */
	const THEMES = {
		neon: { bg: "#0b0620", panel: "#1a0f3c", accent: "#00f5d4", accent2: "#f15bb5", player: "#fee440", enemy: "#ff3860", text: "#ffffff" },
		space: { bg: "#050914", panel: "#101a33", accent: "#6ee7ff", accent2: "#a78bfa", player: "#ffffff", enemy: "#fb7185", text: "#e8f4ff" },
		ocean: { bg: "#04263b", panel: "#0a3d5c", accent: "#38e1c6", accent2: "#ffd166", player: "#ffffff", enemy: "#ff7b54", text: "#e6fbff" },
		forest: { bg: "#0d2818", panel: "#17452a", accent: "#8be04e", accent2: "#ffd166", player: "#fff7d6", enemy: "#e4572e", text: "#f2ffe8" },
		candy: { bg: "#fff0f6", panel: "#ffd6e8", accent: "#ff5d8f", accent2: "#7b61ff", player: "#ff8fab", enemy: "#5a189a", text: "#571c3f" },
		desert: { bg: "#f7e3b0", panel: "#eecf8a", accent: "#e07a2f", accent2: "#2a9d8f", player: "#9c4a12", enemy: "#6d2e1f", text: "#4a2c10" },
		ice: { bg: "#dff4ff", panel: "#b8e4ff", accent: "#1d8fe0", accent2: "#7b61ff", player: "#ffffff", enemy: "#274690", text: "#123a5c" },
		lava: { bg: "#1a0505", panel: "#3d0c0c", accent: "#ff7b00", accent2: "#ffd60a", player: "#ffe8d6", enemy: "#d00000", text: "#fff1e6" },
		default: { bg: "#10131f", panel: "#1d2338", accent: "#6366f1", accent2: "#22d3ee", player: "#facc15", enemy: "#f43f5e", text: "#f1f5f9" },
	};

	const GENRES = [
		["snake", /\bsnake\b/],
		["flappy", /flappy|flap\b/],
		["pong", /\bpong\b|ping.?pong/],
		["clicker", /clicker|cookie|idle|empire|tycoon/],
		["tower", /tower defense|tower defence|\btd\b|defend.*(base|castle|tower)/],
		["maze", /\bmaze\b|labyrinth/],
		["breakout", /brick|breakout|arkanoid/],
		["racing", /racing|race car|traffic|driving|drive\b|road/],
		["catcher", /catch|falling (fruit|stars|apples)|basket/],
		["memory", /memory|matching|match (the )?cards|pairs/],
		["runner", /geometry dash|cube|runner|platformer|jump(ing)? (over|game)|endless run|parkour|dino/],
		["shooter", /shooter|shoot|space|alien|invader|asteroid|galaga|blaster|laser|gun/],
	];

	function parseDescription(desc) {
		const d = " " + String(desc || "").toLowerCase() + " ";
		let genre = "shooter";
		for (const [name, re] of GENRES) {
			if (re.test(d)) { genre = name; break; }
		}
		let theme = "default";
		for (const name of Object.keys(THEMES)) {
			if (name !== "default" && d.includes(name)) { theme = name; break; }
		}
		if (theme === "default") {
			if (/space|alien|star|galaxy|rocket|planet/.test(d)) theme = "space";
			else if (/ocean|sea|underwater|fish|pirate/.test(d)) theme = "ocean";
			else if (/forest|jungle|tree|nature/.test(d)) theme = "forest";
			else if (/candy|sweet|cupcake|cookie/.test(d)) theme = "candy";
			else if (/desert|sand|cactus|wild west/.test(d)) theme = "desert";
			else if (/ice|snow|winter|frozen|penguin/.test(d)) theme = "ice";
			else if (/lava|volcano|fire|dragon/.test(d)) theme = "lava";
			else if (/neon|cyber|glow|retro/.test(d)) theme = "neon";
		}
		const cfg = {
			genre,
			theme,
			speed: /super fast|very fast|lightning|turbo/.test(d) ? 1.6
				: /\bfast\b|speedy|quick/.test(d) ? 1.3
				: /\bslow\b|chill|relax/.test(d) ? 0.7 : 1,
			difficulty: /impossible|brutal|insane/.test(d) ? 1.8
				: /\bhard\b|difficult|challenging/.test(d) ? 1.4
				: /\beasy\b|simple|for kids|beginner/.test(d) ? 0.65 : 1,
			boss: /\bboss\b/.test(d),
			doubleJump: /double jump|double-jump/.test(d),
			powerups: /power-?ups?|powerups/.test(d),
			twoPlayer: /2[ -]?player|two player|versus|vs\.?\b|multiplayer/.test(d),
			gravityFlip: /gravity flip|flip gravity|upside down/.test(d),
			golden: /golden|gold\b/.test(d),
			levels: /levels?|waves?|stages?/.test(d),
			seed: [...String(desc)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7),
		};
		return cfg;
	}

	function applyTweak(cfg, tweak) {
		const t = " " + String(tweak || "").toLowerCase() + " ";
		const next = { ...cfg };
		if (/faster|speed up|quicker/.test(t)) next.speed = Math.min(2.2, cfg.speed * 1.3);
		if (/slower|slow down/.test(t)) next.speed = Math.max(0.4, cfg.speed * 0.75);
		if (/harder|more difficult|more enemies/.test(t)) next.difficulty = Math.min(2.4, cfg.difficulty * 1.35);
		if (/easier|less difficult|fewer enemies/.test(t)) next.difficulty = Math.max(0.4, cfg.difficulty * 0.7);
		if (/\bboss\b/.test(t)) next.boss = !/no boss|remove.*boss/.test(t);
		if (/double jump/.test(t)) next.doubleJump = true;
		if (/power-?ups?/.test(t)) next.powerups = true;
		if (/2[ -]?player|two player/.test(t)) next.twoPlayer = true;
		if (/gravity/.test(t)) next.gravityFlip = true;
		if (/golden|gold\b/.test(t)) next.golden = true;
		for (const name of Object.keys(THEMES)) {
			if (name !== "default" && t.includes(name)) next.theme = name;
		}
		for (const [name, re] of GENRES) {
			if (re.test(t) && /make it|change|turn|instead/.test(t)) { next.genre = name; break; }
		}
		next.seed = (cfg.seed * 31 + t.length * 17) >>> 0;
		return next;
	}

	function titleFor(desc, cfg) {
		const words = String(desc || "").replace(/[^a-zA-Z0-9 ]/g, "").split(/\s+/)
			.filter((w) => w.length > 2 && !/^(the|and|with|game|where|you|your|that|this|make|play)$/i.test(w));
		const core = words.slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
		return core || (cfg.genre[0].toUpperCase() + cfg.genre.slice(1) + " Game");
	}

	/* ---------------- Game writer ---------------- */
	// Each genre is a complete game written by the brain. CFG carries the
	// choices it made from your description.
	const SHELL = (title, cfg, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
html,body{margin:0;height:100%;background:${THEMES[cfg.theme].bg};color:${THEMES[cfg.theme].text};font-family:system-ui,sans-serif;overflow:hidden}
#wrap{display:flex;flex-direction:column;height:100%}
#hud{display:flex;gap:16px;align-items:center;padding:8px 14px;font-weight:700;flex-wrap:wrap}
#hud .sp{flex:1}
button{background:${THEMES[cfg.theme].accent};color:#fff;border:0;border-radius:8px;padding:6px 14px;font:inherit;font-weight:700;cursor:pointer}
canvas{flex:1;width:100%;min-height:0;display:block;touch-action:none}
#msg{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;background:rgba(0,0,0,.45);text-align:center;padding:20px}
#msg.hidden{display:none}
#msg h1{margin:0;font-size:34px}
</style></head><body>
<div id="wrap"><div id="hud"></div><canvas id="c" width="800" height="500"></canvas></div>
<div id="msg"><h1>${title}</h1><div id="how"></div><button id="start">Play</button></div>
<script>
"use strict";
const CFG=${JSON.stringify(cfg)};
const T=${JSON.stringify(THEMES[cfg.theme])};
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const hud=document.getElementById('hud'),msg=document.getElementById('msg');
let W=800,H=500;
function fit(){const r=cv.getBoundingClientRect();cv.width=Math.max(320,r.width);cv.height=Math.max(240,r.height);W=cv.width;H=cv.height;}
addEventListener('resize',fit);fit();
let seed=CFG.seed||7;
function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
function rr(a,b){return a+rnd()*(b-a);}
const keys={};
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
let touchX=null,touchY=null,touchDown=false;
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();touchX=e.clientX-r.left;touchY=e.clientY-r.top;touchDown=true;});
cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();touchX=e.clientX-r.left;touchY=e.clientY-r.top;});
addEventListener('pointerup',()=>{touchDown=false;});
let audio=null;
function beep(f,d){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.type='square';g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+(d||.12));o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+(d||.12));}catch(e){}}
function setHud(html){hud.innerHTML=html;}
function showMsg(title,how,btn){msg.querySelector('h1').textContent=title;document.getElementById('how').innerHTML=how;document.getElementById('start').textContent=btn||'Play again';msg.classList.remove('hidden');}
function hideMsg(){msg.classList.add('hidden');}
function circle(x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h);}
function text(s,x,y,size,col,align){ctx.fillStyle=col||T.text;ctx.font='700 '+(size||18)+'px system-ui';ctx.textAlign=align||'center';ctx.fillText(s,x,y);}
${body}
</script></body></html>`;

	const GENRE_CODE = {
		shooter: `
document.getElementById('how').textContent='Move with arrows / WASD or drag. Shoot with Space (or hold touch).'+(CFG.boss?' A boss appears every 5 levels!':'');
let px,py,hp,score,level,bullets,enemies,stars,frame,over,boss;
function reset(){px=W/2;py=H-60;hp=3;score=0;level=1;bullets=[];enemies=[];boss=null;frame=0;over=false;
stars=Array.from({length:70},()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()*2+0.5}));hideMsg();loop();}
function spawn(){enemies.push({x:rr(30,W-30),y:-30,r:rr(14,24),vy:rr(1.2,2.4)*CFG.speed*(0.8+level*0.12)*CFG.difficulty,vx:rr(-1,1),hp:level>3?2:1});}
function loop(){if(over)return;frame++;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(const s of stars){s.y+=s.s*CFG.speed;if(s.y>H){s.y=0;s.x=Math.random()*W;}rect(s.x,s.y,2,2,T.accent2);}
const sp=5*CFG.speed;
if(keys['arrowleft']||keys['a'])px-=sp;if(keys['arrowright']||keys['d'])px+=sp;
if(keys['arrowup']||keys['w'])py-=sp;if(keys['arrowdown']||keys['s'])py+=sp;
if(touchDown&&touchX!==null){px+=(touchX-px)*0.2;py+=(touchY-py)*0.2;}
px=Math.max(20,Math.min(W-20,px));py=Math.max(30,Math.min(H-20,py));
if((keys[' ']||touchDown)&&frame%9===0){bullets.push({x:px,y:py-24,vy:-9});beep(880,.06);}
if(CFG.boss&&level%5===0&&!boss&&enemies.length===0){boss={x:W/2,y:90,r:52,hp:30+level*6,max:30+level*6,t:0};}
if(!boss&&frame%Math.max(18,52-level*4)===0)spawn();
bullets=bullets.filter(b=>b.y>-20);
for(const b of bullets){b.y+=b.vy;rect(b.x-2,b.y-8,4,12,T.accent);}
for(const e of enemies){e.x+=e.vx;e.y+=e.vy;if(e.x<e.r||e.x>W-e.r)e.vx*=-1;
circle(e.x,e.y,e.r,T.enemy);circle(e.x-e.r*0.35,e.y-3,3,'#fff');circle(e.x+e.r*0.35,e.y-3,3,'#fff');}
if(boss){boss.t++;boss.x=W/2+Math.sin(boss.t/40)*(W/3);
circle(boss.x,boss.y,boss.r,T.enemy);circle(boss.x-18,boss.y-8,7,'#fff');circle(boss.x+18,boss.y-8,7,'#fff');
rect(W/2-150,16,300,12,T.panel);rect(W/2-150,16,300*Math.max(0,boss.hp/boss.max),12,T.accent2);
text('BOSS',W/2,44,16,T.accent2);
if(boss.t%70===0)enemies.push({x:boss.x,y:boss.y+boss.r,r:13,vy:2.6*CFG.speed,vx:rr(-1.4,1.4),hp:1});}
for(const b of bullets){for(const e of enemies){if(Math.hypot(b.x-e.x,b.y-e.y)<e.r+6){e.hp--;b.y=-99;if(e.hp<=0){e.dead=true;score+=10;beep(220,.1);}}}
if(boss&&Math.hypot(b.x-boss.x,b.y-boss.y)<boss.r+6){boss.hp--;b.y=-99;score+=5;if(boss.hp<=0){score+=200;boss=null;level++;beep(1200,.3);}}}
enemies=enemies.filter(e=>!e.dead&&e.y<H+40);
for(const e of enemies){if(Math.hypot(e.x-px,e.y-py)<e.r+16){e.dead=true;hp--;beep(110,.25);if(hp<=0)return gameOver();}}
// ship
ctx.fillStyle=T.player;ctx.beginPath();ctx.moveTo(px,py-24);ctx.lineTo(px-18,py+16);ctx.lineTo(px,py+7);ctx.lineTo(px+18,py+16);ctx.closePath();ctx.fill();
circle(px,py-4,6,T.accent);
if(score>=level*150&&!boss)level++;
setHud('<span>Score '+score+'</span><span>Level '+level+'</span><span>Lives '+'♥'.repeat(Math.max(0,hp))+'</span><span class="sp"></span><span>Arrows/WASD + Space</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Game over','Final score: <b>'+score+'</b> · reached level '+level);}
document.getElementById('start').onclick=reset;`,

		runner: `
document.getElementById('how').textContent='Jump with Space / click / tap.'+(CFG.doubleJump?' You can double jump!':'')+' Dodge the spikes, grab the orbs.';
let y,vy,jumps,score,obs,orbs,frame,over,ground;
function reset(){ground=H-70;y=ground-34;vy=0;jumps=0;score=0;obs=[];orbs=[];frame=0;over=false;hideMsg();loop();}
let pressLock=false;
function jump(){const max=CFG.doubleJump?2:1;if(jumps<max){vy=-13.5;jumps++;beep(600,.08);}}
function loop(){if(over)return;frame++;ground=H-70;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let i=0;i<8;i++){const x=((i*160-frame*2)%(W+160)+W+160)%(W+160)-80;rect(x,ground-90-(i%3)*36,60,90+(i%3)*36,T.panel);}
rect(0,ground,W,H-ground,T.panel);rect(0,ground,W,4,T.accent);
const press=keys[' ']||keys['arrowup']||touchDown;
if(press&&!pressLock)jump();pressLock=press;
vy+=0.65*CFG.speed;y+=vy;
if(y>=ground-34){y=ground-34;vy=0;jumps=0;}
const speed=(5.5+score/220)*CFG.speed*CFG.difficulty;
if(frame%Math.max(42,86-Math.floor(score/60))===0){const h=rr(26,52);obs.push({x:W+30,w:26,h});if(rnd()<0.5)orbs.push({x:W+rr(120,260),y:ground-rr(70,130),got:false});}
const px=110;
for(const o of obs){o.x-=speed;
ctx.fillStyle=T.enemy;ctx.beginPath();ctx.moveTo(o.x,ground);ctx.lineTo(o.x+o.w/2,ground-o.h);ctx.lineTo(o.x+o.w,ground);ctx.closePath();ctx.fill();
if(px+30>o.x+4&&px<o.x+o.w-4&&y+34>ground-o.h+6)return gameOver();}
obs=obs.filter(o=>o.x>-50);
for(const o of orbs){o.x-=speed;if(!o.got){circle(o.x,o.y,11,CFG.golden?'#ffd60a':T.accent2);if(Math.hypot(o.x-(px+17),o.y-(y+17))<32){o.got=true;score+=25;beep(990,.12);}}}
orbs=orbs.filter(o=>o.x>-30&&!o.got);
score+=0.4;
// cube
ctx.save();ctx.translate(px+17,y+17);ctx.rotate(y<ground-34?frame/9:0);
rect(-17,-17,34,34,T.player);rect(-10,-8,7,7,T.bg);rect(4,-8,7,7,T.bg);rect(-7,6,14,4,T.bg);ctx.restore();
setHud('<span>Score '+Math.floor(score)+'</span><span class="sp"></span><span>Space / tap to jump'+(CFG.doubleJump?' ×2':'')+'</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Crashed!','Score: <b>'+Math.floor(score)+'</b>');beep(140,.3);}
document.getElementById('start').onclick=reset;`,

		snake: `
document.getElementById('how').textContent='Steer with arrows / WASD or swipe-drag.'+(CFG.golden?' Golden apples are worth 50!':'');
const N=24;let snake,dir,nextDir,food,gold,score,frame,over,tick;
function cell(){return Math.min(W,H)/N;}
function place(){return{x:Math.floor(rnd()*N),y:Math.floor(rnd()*N)};}
function reset(){snake=[{x:8,y:12},{x:7,y:12},{x:6,y:12}];dir={x:1,y:0};nextDir=dir;food=place();gold=null;score=0;frame=0;over=false;tick=0;hideMsg();loop();}
function loop(){if(over)return;frame++;
if(keys['arrowup']||keys['w'])nextDir={x:0,y:-1};
if(keys['arrowdown']||keys['s'])nextDir={x:0,y:1};
if(keys['arrowleft']||keys['a'])nextDir={x:-1,y:0};
if(keys['arrowright']||keys['d'])nextDir={x:1,y:0};
if(touchDown&&touchX!==null){const c=cell(),hx=(snake[0].x+0.5)*c+(W-Math.min(W,H))/2,hy=(snake[0].y+0.5)*c;
const dx=touchX-hx,dy=touchY-hy;if(Math.abs(dx)>Math.abs(dy))nextDir={x:dx>0?1:-1,y:0};else nextDir={x:0,y:dy>0?1:-1};}
const step=Math.max(4,Math.round(11/(CFG.speed*(1+score/300))));
if(frame%step===0){
if(nextDir.x!==-dir.x||nextDir.y!==-dir.y)dir=nextDir;
const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
if(head.x<0||head.y<0||head.x>=N||head.y>=N||snake.some(s=>s.x===head.x&&s.y===head.y))return gameOver();
snake.unshift(head);
if(head.x===food.x&&head.y===food.y){score+=10;food=place();beep(760,.08);
if(CFG.golden&&!gold&&rnd()<0.35)gold=place();}
else if(gold&&head.x===gold.x&&head.y===gold.y){score+=50;gold=null;beep(1250,.18);}
else snake.pop();}
const c=cell(),ox=(W-Math.min(W,H))/2;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
rect(ox,0,N*c,N*c,T.panel);
circle(ox+(food.x+0.5)*c,(food.y+0.5)*c,c*0.38,T.enemy);
if(gold)circle(ox+(gold.x+0.5)*c,(gold.y+0.5)*c,c*0.42,'#ffd60a');
snake.forEach((s,i)=>{rect(ox+s.x*c+1,s.y*c+1,c-2,c-2,i===0?T.player:T.accent);});
setHud('<span>Score '+score+'</span><span>Length '+snake.length+'</span><span class="sp"></span><span>Arrows / WASD</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Game over','Score: <b>'+score+'</b> · length '+snake.length);beep(140,.3);}
document.getElementById('start').onclick=reset;`,

		flappy: `
document.getElementById('how').textContent='Flap with Space / click / tap. Thread the gaps!'+(CFG.gravityFlip?' Press F to flip gravity!':'');
let y,vy,pipes,score,frame,over,grav,lock,flock;
function reset(){y=H/2;vy=0;pipes=[];score=0;frame=0;over=false;grav=1;lock=false;flock=false;hideMsg();loop();}
function loop(){if(over)return;frame++;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let i=0;i<6;i++){const x=((i*220-frame)%(W+220)+W+220)%(W+220)-110;circle(x,60+(i%3)*50,26,T.panel);circle(x+30,66+(i%3)*50,20,T.panel);}
const press=keys[' ']||keys['arrowup']||touchDown;
if(press&&!lock){vy=-8.6*grav;beep(700,.07);}lock=press;
if(CFG.gravityFlip){const f=keys['f'];if(f&&!flock){grav*=-1;beep(400,.15);}flock=f;}
vy+=0.45*grav*CFG.speed;y+=vy;
const gap=Math.max(120,175-14*CFG.difficulty);
if(frame%Math.round(105/CFG.speed)===0)pipes.push({x:W+40,gy:rr(90,H-90),passed:false});
const px=W*0.28;
for(const p of pipes){p.x-=3.4*CFG.speed*CFG.difficulty;
rect(p.x,0,64,p.gy-gap/2,T.accent);rect(p.x,p.gy+gap/2,64,H,T.accent);
rect(p.x-4,p.gy-gap/2-18,72,18,T.accent2);rect(p.x-4,p.gy+gap/2,72,18,T.accent2);
if(!p.passed&&p.x+64<px){p.passed=true;score++;beep(990,.1);}
if(px+16>p.x&&px-16<p.x+64&&(y-16<p.gy-gap/2||y+16>p.gy+gap/2))return gameOver();}
pipes=pipes.filter(p=>p.x>-90);
if(y<16||y>H-16)return gameOver();
circle(px,y,17,T.player);circle(px+6,y-4,4,T.bg);
ctx.fillStyle=T.accent2;ctx.beginPath();ctx.moveTo(px+14,y+2);ctx.lineTo(px+28,y+6);ctx.lineTo(px+14,y+10);ctx.fill();
text(score,W/2,54,40,T.text);
setHud('<span>Score '+score+'</span><span class="sp"></span><span>Space / tap'+(CFG.gravityFlip?' · F flips gravity':'')+'</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Bonk!','Score: <b>'+score+'</b>');beep(140,.3);}
document.getElementById('start').onclick=reset;`,

		pong: `
document.getElementById('how').textContent=CFG.twoPlayer?'Player 1: W/S · Player 2: Arrow keys. First to 7!':'Move with mouse / touch or W/S + arrows. First to 7!';
let p1,p2,bx,by,vx,vy,s1,s2,over;
function serve(dir){bx=W/2;by=H/2;const a=rr(-0.5,0.5);vx=dir*5.2*CFG.speed;vy=Math.sin(a)*5;}
function reset(){p1=H/2;p2=H/2;s1=0;s2=0;over=false;serve(1);hideMsg();loop();}
function loop(){if(over)return;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let y=8;y<H;y+=34)rect(W/2-2,y,4,18,T.panel);
const ph=92,sp=6*CFG.speed;
if(keys['w'])p1-=sp;if(keys['s'])p1+=sp;
if(!CFG.twoPlayer&&touchY!==null)p1+=(touchY-p1)*0.25;
if(CFG.twoPlayer){if(keys['arrowup'])p2-=sp;if(keys['arrowdown'])p2+=sp;}
else{const ai=4.4*CFG.difficulty*CFG.speed;p2+=Math.max(-ai,Math.min(ai,by-p2));}
p1=Math.max(ph/2,Math.min(H-ph/2,p1));p2=Math.max(ph/2,Math.min(H-ph/2,p2));
bx+=vx;by+=vy;
if(by<12||by>H-12){vy*=-1;beep(500,.05);}
if(bx<44&&Math.abs(by-p1)<ph/2+8&&vx<0){vx=Math.abs(vx)*1.05;vy+=(by-p1)/9;beep(760,.06);}
if(bx>W-44&&Math.abs(by-p2)<ph/2+8&&vx>0){vx=-Math.abs(vx)*1.05;vy+=(by-p2)/9;beep(760,.06);}
if(CFG.powerups&&Math.random()<0.002){vx*=1.35;beep(1300,.15);}
if(bx<-20){s2++;beep(200,.2);serve(1);}
if(bx>W+20){s1++;beep(200,.2);serve(-1);}
rect(26,p1-ph/2,12,ph,T.accent);rect(W-38,p2-ph/2,12,ph,T.accent2);
circle(bx,by,10,T.player);
text(s1,W/2-60,58,42,T.text);text(s2,W/2+60,58,42,T.text);
setHud('<span>'+(CFG.twoPlayer?'P1':'You')+' '+s1+'</span><span>'+(CFG.twoPlayer?'P2':'CPU')+' '+s2+'</span><span class="sp"></span><span>First to 7</span>');
if(s1>=7||s2>=7){over=true;showMsg((CFG.twoPlayer?(s1>s2?'Player 1 wins!':'Player 2 wins!'):(s1>s2?'You win!':'CPU wins')),s1+' — '+s2);return;}
requestAnimationFrame(loop);}
document.getElementById('start').onclick=reset;`,

		clicker: `
document.getElementById('how').textContent='Click the big button, buy upgrades, grow your empire!';
let coins,perClick,perSec,upgrades,frame;
const SHOP=[['Better finger',15,'click',1],['Helper',60,'sec',1],['Factory',300,'sec',6],['Golden glove',500,'click',8],['Robot army',2000,'sec',35],['Moon base',12000,'sec',220]];
function reset(){coins=0;perClick=1;perSec=0;upgrades=SHOP.map(()=>0);frame=0;hideMsg();draw();loop();}
function buy(i){const[name,cost,kind,amt]=SHOP[i];const price=Math.floor(cost*Math.pow(1.55,upgrades[i]));
if(coins<price)return;coins-=price;upgrades[i]++;if(kind==='click')perClick+=amt;else perSec+=amt;beep(990,.1);draw();}
function draw(){setHud('<span>Coins '+Math.floor(coins)+'</span><span>+'+perClick+'/click</span><span>+'+perSec+'/sec</span>');}
let pops=[];
function loop(){frame++;if(frame%60===0){coins+=perSec;draw();}
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
const cx=W*0.32,cy=H/2,r=Math.min(W,H)*0.21*(touchDown?0.94:1);
circle(cx,cy,r,T.accent2);circle(cx,cy,r*0.78,T.player);
text('★',cx,cy+r*0.32,r*0.8,T.bg);
text('CLICK!',cx,cy+r+36,20,T.text);
pops=pops.filter(p=>p.life>0);
for(const p of pops){p.y-=1.4;p.life--;text('+'+perClick,p.x,p.y,20,T.accent);}
SHOP.forEach((s,i)=>{const x=W*0.58,y=44+i*((H-70)/SHOP.length),w=W*0.38,h=(H-90)/SHOP.length;
const price=Math.floor(s[1]*Math.pow(1.55,upgrades[i]));
rect(x,y,w,h,coins>=price?T.panel:'#00000033');
text(s[0]+(upgrades[i]?' ×'+upgrades[i]:''),x+14,y+h/2-2,17,T.text,'left');
text(price+' coins · +'+s[3]+(s[2]==='click'?'/click':'/sec'),x+14,y+h/2+20,14,T.accent,'left');});
requestAnimationFrame(loop);}
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
const cx=W*0.32,cy=H/2,rad=Math.min(W,H)*0.21;
if(Math.hypot(x-cx,y-cy)<rad+8){coins+=perClick;pops.push({x,y,life:36});beep(660,.06);draw();return;}
SHOP.forEach((s,i)=>{const sx=W*0.58,sy=44+i*((H-70)/SHOP.length),w=W*0.38,h=(H-90)/SHOP.length;
if(x>sx&&x<sx+w&&y>sy&&y<sy+h)buy(i);});});
document.getElementById('start').onclick=reset;`,

		tower: `
document.getElementById('how').textContent='Click a tower card, then click the field to build. Stop the robots reaching the right side!';
let coins,lives,wave,towers,foes,shots,frame,over,selected,spawnLeft;
const TYPES=[['Blaster',50,130,1,16],['Frost',80,110,1,34],['Cannon',130,160,4,55]];
function reset(){coins=180;lives=10;wave=1;towers=[];foes=[];shots=[];frame=0;over=false;selected=0;spawnLeft=6;hideMsg();loop();}
function laneY(i){return 90+i*((H-150)/3);}
function loop(){if(over)return;frame++;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let i=0;i<4;i++){rect(0,laneY(i)-34,W,68,i%2?T.panel:'#00000022');}
rect(W-26,40,26,H-40,T.accent2);text('BASE',W-13,H/2,13,T.bg);
if(spawnLeft>0&&frame%Math.round(80/CFG.speed)===0){spawnLeft--;
foes.push({x:-30,lane:Math.floor(rnd()*4),hp:3+wave*2,max:3+wave*2,slow:0});}
if(spawnLeft===0&&foes.length===0){wave++;spawnLeft=5+wave*2;coins+=40+wave*8;beep(1100,.2);}
for(const f of foes){f.x+=(1.15+wave*0.1)*CFG.speed*CFG.difficulty*(f.slow>0?0.45:1);if(f.slow>0)f.slow--;
const y=laneY(f.lane);rect(f.x-16,y-20,32,40,T.enemy);circle(f.x-6,y-8,4,'#fff');circle(f.x+7,y-8,4,'#fff');
rect(f.x-18,y-30,36,6,'#0008');rect(f.x-18,y-30,36*Math.max(0,f.hp/f.max),6,T.accent);
if(f.x>W-30){f.dead=true;lives--;beep(120,.25);if(lives<=0)return gameOver();}}
foes=foes.filter(f=>!f.dead);
for(const t of towers){const[type,cost,range,dmg,rate]=TYPES[t.type];
rect(t.x-20,t.y-20,40,40,t.type===0?T.accent:t.type===1?'#7dd3fc':T.accent2);
circle(t.x,t.y,11,T.player);
t.cool--;
const target=foes.filter(f=>Math.hypot(f.x-t.x,laneY(f.lane)-t.y)<range).sort((a,b)=>b.x-a.x)[0];
if(target&&t.cool<=0){t.cool=rate;shots.push({x:t.x,y:t.y,target,dmg,frost:t.type===1});beep(840,.05);}}
for(const s of shots){if(!s.target||s.target.dead){s.dead=true;continue;}
const ty=laneY(s.target.lane),dx=s.target.x-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);
if(d<16){s.dead=true;s.target.hp-=s.dmg;if(s.frost)s.target.slow=130;
if(s.target.hp<=0&&!s.target.dead){s.target.dead=true;coins+=12+wave;beep(300,.08);}}
else{s.x+=dx/d*8;s.y+=dy/d*8;circle(s.x,s.y,5,T.player);}}
shots=shots.filter(s=>!s.dead);
TYPES.forEach((t,i)=>{const x=16+i*170,y=H-52;
rect(x,y,158,42,i===selected?T.accent:T.panel);
text(t[0]+' · '+t[1],x+79,y+27,16,i===selected?'#fff':T.text);});
setHud('<span>Coins '+coins+'</span><span>Lives '+lives+'</span><span>Wave '+wave+'</span><span class="sp"></span><span>Pick a card, click field to build</span>');
requestAnimationFrame(loop);}
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
if(y>H-60){const i=Math.floor((x-16)/170);if(i>=0&&i<3)selected=i;return;}
const cost=TYPES[selected][1];
if(coins<cost){beep(160,.15);return;}
if(towers.some(t=>Math.hypot(t.x-x,t.y-y)<46))return;
coins-=cost;towers.push({x,y,type:selected,cool:0});beep(700,.1);});
function gameOver(){over=true;showMsg('Base overrun!','You survived to wave <b>'+wave+'</b>');}
document.getElementById('start').onclick=reset;`,

		maze: `
document.getElementById('how').textContent='Reach the flag! Arrows / WASD or drag. Grab keys to open doors.';
let grid,px,py,keysHeld,timeLeft,frame,over,level;
const COLS=21,ROWS=15;
function gen(){grid=Array.from({length:ROWS},()=>Array(COLS).fill(1));
const stack=[[1,1]];grid[1][1]=0;
while(stack.length){const[x,y]=stack[stack.length-1];
const dirs=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;
return nx>0&&ny>0&&nx<COLS-1&&ny<ROWS-1&&grid[ny][nx]===1;});
if(!dirs.length){stack.pop();continue;}
const[dx,dy]=dirs[Math.floor(rnd()*dirs.length)];
grid[y+dy/2][x+dx/2]=0;grid[y+dy][x+dx]=0;stack.push([x+dx,y+dy]);}
grid[ROWS-2][COLS-2]=3;
let placed=0;while(placed<2){const x=1+Math.floor(rnd()*(COLS-2)),y=1+Math.floor(rnd()*(ROWS-2));
if(grid[y][x]===0&&!(x===1&&y===1)){grid[y][x]=4;placed++;}}
placed=0;while(placed<2){const x=1+Math.floor(rnd()*(COLS-2)),y=1+Math.floor(rnd()*(ROWS-2));
if(grid[y][x]===0&&x>COLS/2){grid[y][x]=5;placed++;}}}
function reset(){level=1;startLevel();hideMsg();loop();}
function startLevel(){gen();px=1;py=1;keysHeld=0;timeLeft=Math.max(35,95-level*8)/CFG.difficulty;frame=0;over=false;}
function tryMove(dx,dy){const nx=px+dx,ny=py+dy,cell=grid[ny][nx];
if(cell===1)return;
if(cell===5){if(keysHeld<=0){beep(160,.12);return;}keysHeld--;grid[ny][nx]=0;}
if(cell===4){keysHeld++;grid[ny][nx]=0;beep(1150,.15);}
px=nx;py=ny;beep(520,.04);
if(cell===3){level++;beep(1300,.3);startLevel();}}
let moveLock=0;
function loop(){if(over)return;frame++;
if(frame%60===0){timeLeft--;if(timeLeft<=0)return gameOver();}
if(frame-moveLock>7){let moved=false;
if(keys['arrowup']||keys['w']){tryMove(0,-1);moved=true;}
else if(keys['arrowdown']||keys['s']){tryMove(0,1);moved=true;}
else if(keys['arrowleft']||keys['a']){tryMove(-1,0);moved=true;}
else if(keys['arrowright']||keys['d']){tryMove(1,0);moved=true;}
else if(touchDown&&touchX!==null){const cw=W/COLS,ch=H/ROWS;
const dx=touchX-(px+0.5)*cw,dy=touchY-(py+0.5)*ch;
if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>cw*0.6){tryMove(dx>0?1:-1,0);moved=true;}
else if(Math.abs(dy)>ch*0.6){tryMove(0,dy>0?1:-1);moved=true;}}
if(moved)moveLock=frame;}
const cw=W/COLS,ch=H/ROWS;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const c=grid[y][x];
if(c===1)rect(x*cw+1,y*ch+1,cw-2,ch-2,T.panel);
else if(c===3){text('⚑',(x+0.5)*cw,(y+0.72)*ch,ch*0.8,T.accent2);}
else if(c===4){circle((x+0.5)*cw,(y+0.5)*ch,Math.min(cw,ch)*0.26,'#ffd60a');}
else if(c===5){rect(x*cw+3,y*ch+3,cw-6,ch-6,T.enemy);text('🔒',(x+0.5)*cw,(y+0.7)*ch,ch*0.55,'#fff');}}
circle((px+0.5)*cw,(py+0.5)*ch,Math.min(cw,ch)*0.36,T.player);
circle((px+0.42)*cw,(py+0.44)*ch,3,T.bg);circle((px+0.58)*cw,(py+0.44)*ch,3,T.bg);
setHud('<span>Level '+level+'</span><span>Keys '+keysHeld+'</span><span>Time '+timeLeft+'s</span><span class="sp"></span><span>Reach the flag</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Out of time!','You reached maze level <b>'+level+'</b>');beep(140,.3);}
document.getElementById('start').onclick=reset;`,

		breakout: `
document.getElementById('how').textContent='Move the paddle with mouse / touch / arrows. Break every brick!';
let px,bx,by,vx,vy,bricks,score,lives,over,wide;
function reset(){px=W/2;score=0;lives=3;over=false;wide=0;serve();makeBricks();hideMsg();loop();}
function serve(){bx=W/2;by=H-90;vx=rr(-3,3)||2.4;vy=-4.6*CFG.speed;}
function makeBricks(){bricks=[];const cols=9,rows=5,bw=(W-60)/cols;
for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)
bricks.push({x:30+c*bw,y:56+r*30,w:bw-6,h:22,hp:r<1?2:1,row:r});}
const cols2=[T.enemy,T.accent2,T.accent,'#8be04e','#38bdf8'];
function loop(){if(over)return;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
const pw=wide>0?170:112;if(wide>0)wide--;
if(keys['arrowleft']||keys['a'])px-=7*CFG.speed;
if(keys['arrowright']||keys['d'])px+=7*CFG.speed;
if(touchX!==null&&(touchDown||true))px+=(touchX-px)*0.35;
px=Math.max(pw/2,Math.min(W-pw/2,px));
bx+=vx;by+=vy;
if(bx<10||bx>W-10)vx*=-1;
if(by<10)vy=Math.abs(vy);
if(by>H-44&&by<H-24&&Math.abs(bx-px)<pw/2+8&&vy>0){vy=-Math.abs(vy)*1.02;vx+=(bx-px)/14;beep(700,.06);}
if(by>H+16){lives--;beep(160,.25);if(lives<=0)return gameOver();serve();}
for(const b of bricks){if(b.hp<=0)continue;
rect(b.x,b.y,b.w,b.h,cols2[b.row%cols2.length]);
if(bx>b.x-8&&bx<b.x+b.w+8&&by>b.y-8&&by<b.y+b.h+8){b.hp--;vy*=-1;score+=10;beep(900,.06);
if(CFG.powerups&&rnd()<0.12){wide=900;beep(1400,.2);}break;}}
circle(bx,by,9,T.player);
rect(px-pw/2,H-36,pw,14,T.accent);
if(bricks.every(b=>b.hp<=0)){score+=200;makeBricks();serve();beep(1300,.3);}
setHud('<span>Score '+score+'</span><span>Lives '+lives+'</span>'+(wide>0?'<span>Wide paddle!</span>':'')+'<span class="sp"></span><span>Mouse / arrows</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Game over','Score: <b>'+score+'</b>');}
document.getElementById('start').onclick=reset;`,

		racing: `
document.getElementById('how').textContent='Steer with arrows / A,D or drag. Dodge traffic, grab coins!';
let lane,x,cars,coinsArr,score,speed,frame,over,dist;
function reset(){lane=1;x=0;cars=[];coinsArr=[];score=0;frame=0;over=false;dist=0;hideMsg();loop();}
function laneX(i){return W/2+(i-1)*(W*0.24);}
function loop(){if(over)return;frame++;
speed=(5+dist/900)*CFG.speed*CFG.difficulty;dist+=speed;score=Math.floor(dist/12);
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
const roadW=W*0.72,rx=(W-roadW)/2;
rect(rx,0,roadW,H,T.panel);
for(let i=0;i<10;i++){const y=((i*90+dist*2)%(H+90)+H+90)%(H+90)-45;
rect(W/2-W*0.12-4,y,8,46,T.text);rect(W/2+W*0.12-4,y,8,46,T.text);}
rect(rx,0,6,H,T.accent2);rect(rx+roadW-6,0,6,H,T.accent2);
if((keys['arrowleft']||keys['a'])&&frame%9===0&&lane>0)lane--;
if((keys['arrowright']||keys['d'])&&frame%9===0&&lane<2)lane++;
if(touchDown&&touchX!==null){lane=touchX<W/3?0:touchX>W*2/3?2:1;}
const target=laneX(lane);x+=(target-x)*0.22;if(x===0)x=target;
if(frame%Math.max(34,64-Math.floor(dist/500))===0){
if(rnd()<0.72)cars.push({lane:Math.floor(rnd()*3),y:-110,col:[T.enemy,T.accent2,'#38bdf8','#8be04e'][Math.floor(rnd()*4)]});
else coinsArr.push({lane:Math.floor(rnd()*3),y:-40});}
const py=H-120;
for(const c of cars){c.y+=speed*1.35;const cx=laneX(c.lane);
rect(cx-34,c.y-52,68,104,c.col);rect(cx-26,c.y-30,52,34,T.bg);
circle(cx-20,c.y+40,8,'#111');circle(cx+20,c.y+40,8,'#111');
if(Math.abs(cx-x)<58&&Math.abs(c.y-py)<96)return gameOver();}
cars=cars.filter(c=>c.y<H+130);
for(const c of coinsArr){c.y+=speed*1.35;const cx=laneX(c.lane);
circle(cx,c.y,15,'#ffd60a');text('$',cx,c.y+6,16,'#7a5200');
if(Math.abs(cx-x)<46&&Math.abs(c.y-py)<70&&!c.got){c.got=true;score+=50;beep(1250,.12);}}
coinsArr=coinsArr.filter(c=>c.y<H+60&&!c.got);
// player car
rect(x-36,py-56,72,112,T.player);rect(x-27,py-34,54,38,T.bg);
rect(x-27,py+18,54,16,T.accent);
circle(x-22,py+44,9,'#111');circle(x+22,py+44,9,'#111');
circle(x-22,py-46,7,'#fff7ae');circle(x+22,py-46,7,'#fff7ae');
setHud('<span>Score '+score+'</span><span>Speed '+Math.round(speed*14)+' km/h</span><span class="sp"></span><span>Arrows / drag</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Crash!','Score: <b>'+score+'</b>');beep(110,.35);}
document.getElementById('start').onclick=reset;`,

		catcher: `
document.getElementById('how').textContent='Move the basket with mouse / touch / arrows. Catch the good stuff, dodge the bombs!';
let bx,items,score,lives,frame,over;
function reset(){bx=W/2;items=[];score=0;lives=3;frame=0;over=false;hideMsg();loop();}
function loop(){if(over)return;frame++;
ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
for(let i=0;i<7;i++){const x=((i*190-frame/2)%(W+190)+W+190)%(W+190)-95;circle(x,54+(i%3)*44,24,T.panel);}
if(keys['arrowleft']||keys['a'])bx-=7*CFG.speed;
if(keys['arrowright']||keys['d'])bx+=7*CFG.speed;
if(touchX!==null)bx+=(touchX-bx)*0.3;
bx=Math.max(46,Math.min(W-46,bx));
if(frame%Math.max(26,52-Math.floor(score/120))===0){
const bomb=rnd()<0.22*CFG.difficulty;
items.push({x:rr(30,W-30),y:-24,vy:rr(2.4,4.2)*CFG.speed*(1+score/900),bomb,gold:CFG.golden&&!bomb&&rnd()<0.15});}
for(const it of items){it.y+=it.vy;
if(it.bomb){circle(it.x,it.y,17,'#222');text('✸',it.x,it.y-16,18,T.accent2);}
else circle(it.x,it.y,15,it.gold?'#ffd60a':T.accent);
if(it.y>H-64&&it.y<H-26&&Math.abs(it.x-bx)<52&&!it.done){it.done=true;
if(it.bomb){lives--;beep(110,.3);if(lives<=0)return gameOver();}
else{score+=it.gold?50:10;beep(it.gold?1400:880,.1);}}
if(it.y>H+24&&!it.done){it.done=true;if(!it.bomb){lives--;beep(180,.2);if(lives<=0)return gameOver();}}}
items=items.filter(i=>!i.done);
// basket
ctx.fillStyle=T.accent2;ctx.beginPath();
ctx.moveTo(bx-48,H-62);ctx.lineTo(bx+48,H-62);ctx.lineTo(bx+34,H-18);ctx.lineTo(bx-34,H-18);ctx.closePath();ctx.fill();
rect(bx-52,H-70,104,12,T.player);
setHud('<span>Score '+score+'</span><span>Lives '+lives+'</span><span class="sp"></span><span>Mouse / arrows</span>');
requestAnimationFrame(loop);}
function gameOver(){over=true;showMsg('Game over','Score: <b>'+score+'</b>');}
document.getElementById('start').onclick=reset;`,

		memory: `
document.getElementById('how').textContent='Flip two cards. Match all the pairs in as few moves as you can!';
const FACES=['★','♥','◆','●','▲','✿','☀','☾'];
let cards,open,matched,moves,lock,started;
function reset(){const deck=[...FACES,...FACES];
for(let i=deck.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
cards=deck.map(f=>({f,up:false,done:false}));open=[];matched=0;moves=0;lock=false;started=Date.now();
hideMsg();draw();}
function geom(){const cw=Math.min(W/4.6,H/4.6);return{cw,ox:(W-cw*4)/2,oy:(H-cw*4)/2};}
function draw(){ctx.fillStyle=T.bg;ctx.fillRect(0,0,W,H);
const{cw,ox,oy}=geom();
cards.forEach((c,i)=>{const x=ox+(i%4)*cw+6,y=oy+Math.floor(i/4)*cw+6;
rect(x,y,cw-12,cw-12,c.done?T.accent:c.up?T.player:T.panel);
text(c.up||c.done?c.f:'?',x+(cw-12)/2,y+(cw-12)/2+cw*0.16,cw*0.42,c.done?'#fff':T.bg);});
setHud('<span>Moves '+moves+'</span><span>Pairs '+matched+'/8</span><span class="sp"></span><span>Click cards</span>');}
cv.addEventListener('pointerdown',e=>{if(lock)return;
const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
const{cw,ox,oy}=geom();
const col=Math.floor((x-ox)/cw),row=Math.floor((y-oy)/cw);
if(col<0||col>3||row<0||row>3)return;
const c=cards[row*4+col];if(c.up||c.done)return;
c.up=true;open.push(c);beep(700,.06);draw();
if(open.length===2){moves++;const[a,b]=open;open=[];
if(a.f===b.f){a.done=b.done=true;matched++;beep(1200,.18);draw();
if(matched===8){const secs=Math.round((Date.now()-started)/1000);
showMsg('You matched them all!','<b>'+moves+'</b> moves · '+secs+' seconds');}}
else{lock=true;setTimeout(()=>{a.up=b.up=false;lock=false;draw();},750);}}});
document.getElementById('start').onclick=reset;`,
	};

	function buildGame(desc, cfg) {
		const title = titleFor(desc, cfg);
		const html = SHELL(title, cfg, GENRE_CODE[cfg.genre] || GENRE_CODE.shooter);
		return { title, prompt: desc, cfg, html, ts: Date.now() };
	}

	/* ---------------- UI ---------------- */
	let current = null;

	function loadGames() {
		try { return JSON.parse(localStorage.getItem(GAMES_STORE) || "[]"); }
		catch { return []; }
	}
	function storeGames(games) {
		try {
			localStorage.setItem(GAMES_STORE, JSON.stringify(games));
			return true;
		} catch { return false; }
	}

	function setStatus(msg, isError) {
		const el = $("buildStatus");
		el.textContent = msg || "";
		el.style.color = isError ? "var(--danger, #c62828)" : "";
	}

	function describeCfg(cfg) {
		const bits = [cfg.genre, cfg.theme + " theme"];
		if (cfg.speed !== 1) bits.push(cfg.speed > 1 ? "fast" : "chill speed");
		if (cfg.difficulty !== 1) bits.push(cfg.difficulty > 1 ? "hard" : "easy");
		if (cfg.boss) bits.push("boss fights");
		if (cfg.doubleJump) bits.push("double jump");
		if (cfg.powerups) bits.push("power-ups");
		if (cfg.twoPlayer) bits.push("2-player");
		if (cfg.golden) bits.push("golden bonuses");
		return bits.join(" · ");
	}

	function showGame(game) {
		current = game;
		$("playCard").classList.remove("hidden");
		$("playTitle").textContent = game.title;
		$("playFrame").srcdoc = game.html;
		$("playCard").scrollIntoView({ behavior: "smooth", block: "start" });
	}

	function build(desc, cfg) {
		const game = buildGame(desc, cfg);
		showGame(game);
		setStatus("Built by the homemade AI: " + describeCfg(cfg) + ". Tap Save game to keep it.");
	}

	function download(game) {
		const blob = new Blob([game.html], { type: "text/html" });
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = game.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".html";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 4000);
	}

	function renderMyGames() {
		const games = loadGames();
		const wrap = $("myGames");
		wrap.innerHTML = "";
		$("myGamesEmpty").classList.toggle("hidden", games.length > 0);
		games.forEach((g, i) => {
			const card = document.createElement("div");
			card.className = "creator-game-card";
			const name = document.createElement("strong");
			name.textContent = g.title;
			const desc = document.createElement("span");
			desc.className = "creator-note";
			desc.textContent = g.prompt;
			const row = document.createElement("div");
			row.className = "creator-row";
			const play = document.createElement("button");
			play.className = "tool-btn";
			play.textContent = "Play";
			play.addEventListener("click", () => showGame(g));
			const dl = document.createElement("button");
			dl.className = "tool-btn";
			dl.textContent = "Download";
			dl.addEventListener("click", () => download(g));
			const del = document.createElement("button");
			del.className = "tool-btn";
			del.textContent = "Delete";
			del.addEventListener("click", () => {
				const all = loadGames();
				all.splice(i, 1);
				storeGames(all);
				renderMyGames();
			});
			row.append(play, dl, del);
			card.append(name, desc, row);
			wrap.append(card);
		});
	}

	function init() {
		renderMyGames();
		const chips = $("ideaChips");
		IDEAS.forEach((idea) => {
			const b = document.createElement("button");
			b.type = "button";
			b.className = "creator-chip";
			b.textContent = idea;
			b.addEventListener("click", () => { $("promptInput").value = idea; });
			chips.append(b);
		});
		$("buildBtn").addEventListener("click", () => {
			const desc = $("promptInput").value.trim();
			if (!desc) {
				setStatus("Describe your game first — or tap an idea chip.", true);
				return;
			}
			build(desc, parseDescription(desc));
		});
		$("tweakBtn").addEventListener("click", () => {
			const tweak = $("tweakInput").value.trim();
			if (!current || !tweak) return;
			const cfg = current.cfg ? applyTweak(current.cfg, tweak)
				: parseDescription(current.prompt + " " + tweak);
			build(current.prompt, cfg);
			$("tweakInput").value = "";
		});
		$("saveBtn").addEventListener("click", () => {
			if (!current) return;
			const games = loadGames();
			games.unshift(current);
			while (games.length > MAX_GAMES) games.pop();
			if (storeGames(games)) {
				renderMyGames();
				setStatus("Saved to My games on this device.");
			} else {
				setStatus("Couldn't save — browser storage is full. Download it instead.", true);
			}
		});
		$("downloadBtn").addEventListener("click", () => current && download(current));
		$("fullscreenBtn").addEventListener("click", () => {
			const f = $("playFrame");
			if (f.requestFullscreen) f.requestFullscreen();
		});
	}

	// Exposed for logic tests.
	window.BannerCreator = { parseDescription, applyTweak, buildGame, titleFor };

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
