"use strict";
const stage=document.getElementById("cgStage"),grid=document.getElementById("cgGrid");
const GAMES=[
{id:"krillion",name:"Krillion Dive",desc:"Name something that fits — rarer answers score more, down to One in a Krillion.",color:"#0ea5e9",icon:'<path d="M12 3v18M5 10l7 7 7-7"/>'},
{id:"akinator",name:"Mind Reader",desc:"Think of an animal or thing. Answer my questions and I'll guess it, Akinator-style.",color:"#7c3aed",icon:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>'},
{id:"scramble",name:"Word Scramble",desc:"Unscramble the word before the timer runs out.",color:"#f59e0b",icon:'<path d="M4 7h16M4 12h10M4 17h13"/>'},
{id:"higher",name:"Higher or Lower",desc:"Will the next number be higher or lower? Build your streak.",color:"#22c55e",icon:'<path d="M5 15l7-7 7 7M5 21l7-7 7 7"/>'},
];
grid.innerHTML=GAMES.map(g=>`<button class="cg-card" data-game="${g.id}"><span class="cg-icon" style="background:${g.color}22;color:${g.color}"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${g.icon}</svg></span><h3>${g.name}</h3><p>${g.desc}</p></button>`).join("");
grid.addEventListener("click",e=>{const b=e.target.closest("[data-game]");if(b)start(b.dataset.game);});
function start(id){({krillion,akinator,scramble,higher}[id])();}
/* Krillion */
const PROMPTS=[
{q:"Name a fruit",a:{apple:10,banana:10,orange:15,grape:20,strawberry:25,mango:35,peach:35,kiwi:50,papaya:65,dragonfruit:80,rambutan:100}},
{q:"Name an animal with stripes",a:{tiger:10,zebra:15,bee:30,skunk:45,lemur:60,okapi:85,"striped hyena":100}},
{q:"Name something in a classroom",a:{desk:10,chair:10,teacher:15,pencil:20,whiteboard:30,globe:50,abacus:75,protractor:90}},
{q:"Name a planet or space thing",a:{earth:10,mars:15,moon:20,sun:25,saturn:35,neptune:50,pluto:60,quasar:90,pulsar:100}},
{q:"Name a breakfast food",a:{toast:10,eggs:10,cereal:15,pancakes:25,bacon:30,oatmeal:45,crepe:65,shakshuka:95}},
{q:"Name something that flies",a:{bird:10,plane:15,bee:25,kite:35,bat:45,glider:65,puffin:85,archaeopteryx:100}},
];
function krillion(){let score=0,round=0;const order=[...PROMPTS].sort(()=>Math.random()-.5);
function show(){if(round>=order.length){stage.innerHTML=`<h2>Krillion Dive</h2><p class="cg-big">Final score: ${score}</p><p class="cg-muted">${score>=300?"Deep-sea legend!":score>=180?"Great dive!":"Nice try — rarer answers score more."}</p><div class="cg-row"><button class="cg-btn primary" onclick="location.reload()">Play again</button></div>`;return;}
const p=order[round];stage.innerHTML=`<h2>Krillion Dive</h2><p class="cg-muted">Round ${round+1} of ${order.length} · Score ${score}</p><p class="cg-big">${p.q}</p><div class="cg-row"><input class="cg-input" id="cgAns" placeholder="Your answer…" autocomplete="off"><button class="cg-btn primary" id="cgGo">Dive!</button></div><p class="cg-score" id="cgMsg"></p>`;
const go=()=>{const v=document.getElementById("cgAns").value.trim().toLowerCase();const pts=p.a[v];
if(pts){score+=pts;document.getElementById("cgMsg").textContent=`${pts>=90?"ONE IN A KRILLION!":pts>=60?"Deep cut!":pts>=35?"Nice and rare!":"Got it!"} +${pts} points`;}
else document.getElementById("cgMsg").textContent="Not in my list — 0 points. Rarest was: "+Object.entries(p.a).sort((a,b)=>b[1]-a[1])[0][0];
round++;setTimeout(show,1600);};
document.getElementById("cgGo").onclick=go;document.getElementById("cgAns").onkeydown=e=>{if(e.key==="Enter")go();};document.getElementById("cgAns").focus();}
show();}
/* Akinator-style */
const THINGS=[
["dog",{animal:1,pet:1,fur:1,legs4:1}],["cat",{animal:1,pet:1,fur:1,legs4:1,small:1}],
["elephant",{animal:1,fur:0,legs4:1,big:1}],["penguin",{animal:1,bird:1,swims:1}],
["shark",{animal:1,swims:1,big:1}],["butterfly",{animal:1,flies:1,small:1}],
["spider",{animal:1,small:1,legs8:1}],["horse",{animal:1,fur:1,legs4:1,big:1}],
["pizza",{food:1,round:1}],["apple",{food:1,round:1,small:1}],["banana",{food:1,small:1}],
["car",{vehicle:1,wheels:1,big:1}],["bicycle",{vehicle:1,wheels:2,small:1}],
["airplane",{vehicle:1,flies:1,big:1}],["phone",{tech:1,small:1,screen:1}],
["computer",{tech:1,screen:1}],["guitar",{music:1}],["piano",{music:1,big:1}],
["soccer ball",{sport:1,round:1}],["book",{small:1,pages:1}],["tree",{plant:1,big:1}],["flower",{plant:1,small:1}]];
const QUESTIONS=[["animal","Is it an animal?"],["food","Can you eat it?"],["vehicle","Is it a vehicle?"],["tech","Is it electronic?"],["plant","Is it a plant?"],["music","Is it a musical instrument?"],["pet","Could it be a pet?"],["flies","Can it fly?"],["swims","Can it swim?"],["fur","Does it have fur?"],["big","Is it bigger than a person?"],["small","Can you hold it in one hand?"],["round","Is it round?"],["screen","Does it have a screen?"],["wheels","Does it have wheels?"],["legs4","Does it have four legs?"]];
function akinator(){let cand=THINGS.map(t=>({name:t[0],f:t[1],score:0})),qi=0;
function ask(){if(qi>=QUESTIONS.length||cand.length===1){guess();return;}
const[key,q]=QUESTIONS[qi];stage.innerHTML=`<h2>Mind Reader</h2><p class="cg-muted">Question ${qi+1} · ${cand.length} possibilities left</p><p class="cg-big">${q}</p><div class="cg-row"><button class="cg-btn primary" id="cgYes">Yes</button><button class="cg-btn" id="cgNo">No</button><button class="cg-btn" id="cgDunno">Don't know</button></div>`;
const ans=v=>{cand.forEach(c=>{const has=!!c.f[key];if(v===1&&has)c.score+=2;if(v===1&&!has)c.score-=2;if(v===0&&has)c.score-=2;if(v===0&&!has)c.score+=1;});
cand.sort((a,b)=>b.score-a.score);cand=cand.filter(c=>c.score>=cand[0].score-3);qi++;ask();};
document.getElementById("cgYes").onclick=()=>ans(1);document.getElementById("cgNo").onclick=()=>ans(0);document.getElementById("cgDunno").onclick=()=>ans(-1);}
function guess(){const g=cand[0].name;stage.innerHTML=`<h2>Mind Reader</h2><p class="cg-big">I'm guessing… a ${g}!</p><div class="cg-row"><button class="cg-btn primary" id="cgRight">You got it!</button><button class="cg-btn" id="cgWrong">Nope</button></div><p class="cg-score" id="cgMsg"></p>`;
document.getElementById("cgRight").onclick=()=>document.getElementById("cgMsg").textContent="I knew it. Play again anytime!";
document.getElementById("cgWrong").onclick=()=>{cand.shift();if(cand.length)guess();else document.getElementById("cgMsg").textContent="You stumped me this time!";};}
stage.innerHTML=`<h2>Mind Reader</h2><p class="cg-big">Think of an animal or a thing…</p><p class="cg-muted">Keep it secret. I'll ask up to ${QUESTIONS.length} questions.</p><div class="cg-row"><button class="cg-btn primary" id="cgStart">I'm ready</button></div>`;
document.getElementById("cgStart").onclick=ask;}
/* Scramble */
const WORDS=["banner","proxy","planet","guitar","rocket","puzzle","dragon","castle","monkey","winter","jungle","pirate","wizard","turtle","rainbow"];
function scramble(){let score=0,round=0;const order=[...WORDS].sort(()=>Math.random()-.5).slice(0,8);
function show(){if(round>=order.length){stage.innerHTML=`<h2>Word Scramble</h2><p class="cg-big">You got ${score} of ${order.length}!</p><div class="cg-row"><button class="cg-btn primary" onclick="location.reload()">Play again</button></div>`;return;}
const w=order[round],scr=w.split("").sort(()=>Math.random()-.5).join("").toUpperCase();
stage.innerHTML=`<h2>Word Scramble</h2><p class="cg-muted">Word ${round+1} of ${order.length} · Score ${score}</p><p class="cg-big" style="letter-spacing:6px">${scr}</p><div class="cg-row"><input class="cg-input" id="cgAns" placeholder="Unscrambled word…" autocomplete="off"><button class="cg-btn primary" id="cgGo">Guess</button><button class="cg-btn" id="cgSkip">Skip</button></div><p class="cg-score" id="cgMsg"></p>`;
const go=()=>{const v=document.getElementById("cgAns").value.trim().toLowerCase();
if(v===w){score++;document.getElementById("cgMsg").textContent="Correct!";round++;setTimeout(show,900);}
else document.getElementById("cgMsg").textContent="Not quite — try again!";};
document.getElementById("cgGo").onclick=go;document.getElementById("cgAns").onkeydown=e=>{if(e.key==="Enter")go();};
document.getElementById("cgSkip").onclick=()=>{document.getElementById("cgMsg").textContent="It was: "+w;round++;setTimeout(show,1100);};
document.getElementById("cgAns").focus();}
show();}
/* Higher/Lower */
function higher(){let cur=1+Math.floor(Math.random()*100),streak=0,best=+(localStorage.getItem("banner.custom.higherBest")||0);
function show(msg){stage.innerHTML=`<h2>Higher or Lower</h2><p class="cg-muted">Streak ${streak} · Best ${best}</p><p class="cg-big" style="font-size:64px">${cur}</p><p class="cg-muted">Next number (1–100): higher or lower?</p><div class="cg-row"><button class="cg-btn primary" id="cgHi">Higher ↑</button><button class="cg-btn" id="cgLo">Lower ↓</button></div><p class="cg-score">${msg||""}</p>`;
const pick=hi=>{const next=1+Math.floor(Math.random()*100);const ok=next===cur||(hi?next>cur:next<cur);
if(ok){streak++;best=Math.max(best,streak);localStorage.setItem("banner.custom.higherBest",best);cur=next;show("Correct!");}
else{const s=streak;streak=0;cur=next;show(`It was ${next} — streak ended at ${s}. Go again!`);}};
document.getElementById("cgHi").onclick=()=>pick(true);document.getElementById("cgLo").onclick=()=>pick(false);}
show();}
