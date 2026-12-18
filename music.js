"use strict";
let AC=null;const ac=()=>AC||(AC=new (window.AudioContext||window.webkitAudioContext)());
function tone(f,t=0.25,type="sine",vol=0.25,when=0,slide=0){const c=ac(),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),c.currentTime+when+t);g.gain.setValueAtTime(vol,c.currentTime+when);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+when+t);o.connect(g).connect(c.destination);o.start(c.currentTime+when);o.stop(c.currentTime+when+t+0.05);}
function noise(t=0.3,vol=0.3,when=0,fc=1200){const c=ac(),b=c.createBuffer(1,c.sampleRate*t,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type="bandpass";f.frequency.value=fc;const g=c.createGain();g.gain.setValueAtTime(vol,c.currentTime+when);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+when+t);s.connect(f).connect(g).connect(c.destination);s.start(c.currentTime+when);}
const PADS=[
["Air Horn","party",()=>{[466,554,698].forEach(f=>tone(f,0.7,"sawtooth",0.12));}],
["Drum Hit","boom",()=>{tone(120,0.35,"sine",0.5,0,-70);noise(0.15,0.15,0,400);}],
["Snare","snap",()=>noise(0.18,0.35,0,1800)],
["Hi-Hat","tss",()=>noise(0.06,0.2,0,8000)],
["Coin","ding",()=>{tone(988,0.12,"square",0.15);tone(1319,0.35,"square",0.15,0.12);}],
["Jump","boing",()=>tone(300,0.3,"square",0.15,0,600)],
["Laser","pew",()=>tone(1400,0.25,"sawtooth",0.15,0,-1100)],
["Power Up","level up",()=>{[523,659,784,1047].forEach((f,i)=>tone(f,0.18,"square",0.14,i*0.09));}],
["Fail","womp",()=>{[392,370,349,311].forEach((f,i)=>tone(f,0.3,"triangle",0.2,i*0.22));}],
["Applause","clap clap",()=>{for(let i=0;i<14;i++)noise(0.08,0.18,Math.random()*0.9,1500);}],
["Bell","ding dong",()=>{tone(784,0.6,"sine",0.25);tone(659,0.8,"sine",0.25,0.35);}],
["Siren","wee woo",()=>{for(let i=0;i<4;i++){tone(700,0.22,"triangle",0.18,i*0.44,500);tone(1200,0.22,"triangle",0.18,i*0.44+0.22,-500);}}}],
["Piano C","note",()=>tone(523,0.7,"triangle",0.3)],
["Piano E","note",()=>tone(659,0.7,"triangle",0.3)],
["Piano G","note",()=>tone(784,0.7,"triangle",0.3)],
["Bass Drop","wub",()=>tone(160,0.9,"sawtooth",0.3,0,-120)],
];
document.getElementById("muPads").innerHTML=PADS.map((p,i)=>`<button class="mu-pad" data-pad="${i}">${p[0]}<span>${p[1]}</span></button>`).join("");
document.getElementById("muPads").addEventListener("click",e=>{const b=e.target.closest("[data-pad]");if(b)PADS[+b.dataset.pad][2]();});
const TRACKS=[
{name:"Chill Lofi Loop",desc:"Soft chords + gentle beat",color:"#7c3aed",bpm:76,chords:[[261,329,392],[220,261,329],[174,220,261],[196,246,293]],wave:"triangle",beat:"soft"},
{name:"Arcade Run",desc:"Fast chiptune energy",color:"#0ea5e9",bpm:140,chords:[[523,659,784],[587,739,880],[659,784,988],[784,988,1175]],wave:"square",beat:"fast"},
{name:"Space Drift",desc:"Slow floating pads",color:"#312e81",bpm:60,chords:[[196,246,294],[174,220,261],[164,196,246],[146,174,220]],wave:"sine",beat:"none"},
{name:"Boss Fight",desc:"Heavy driving loop",color:"#dc2626",bpm:128,chords:[[110,165,220],[104,156,208],[98,146,196],[116,174,233]],wave:"sawtooth",beat:"hard"},
{name:"Happy Meadow",desc:"Bright and bouncy",color:"#22c55e",bpm:112,chords:[[392,493,587],[349,440,523],[330,415,494],[294,370,440]],wave:"triangle",beat:"soft"},
];
let playing=null,timer=null,step=0;
const box=document.getElementById("muTracks");
box.innerHTML=TRACKS.map((t,i)=>`<div class="mu-track"><button class="mu-play" data-track="${i}" style="background:${t.color}" aria-label="Play ${t.name}">▶</button><div><h3>${t.name}</h3><p>${t.desc} · ${t.bpm} BPM</p></div></div>`).join("");
function stop(){clearInterval(timer);timer=null;playing=null;box.querySelectorAll(".mu-play").forEach(b=>b.textContent="▶");}
box.addEventListener("click",e=>{const b=e.target.closest("[data-track]");if(!b)return;const i=+b.dataset.track;
if(playing===i){stop();return;}stop();playing=i;b.textContent="⏸";step=0;const t=TRACKS[i],spb=60/t.bpm/2;
const tick=()=>{const chord=t.chords[Math.floor(step/4)%4];
if(step%4===0)chord.forEach(f=>tone(f,spb*4,t.wave,0.10));
tone(chord[step%3]*2,spb*0.9,t.wave,0.07);
if(t.beat!=="none"){if(step%4===0)tone(110,0.2,"sine",0.35,0,-50);if(step%4===2)noise(0.1,0.16,0,1800);if(t.beat!=="soft"||step%2===0)noise(0.04,0.08,0,8000);}
step++;};
tick();timer=setInterval(tick,spb*1000);});
