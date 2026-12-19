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
["Siren","wee woo",()=>{for(let i=0;i<4;i++){tone(700,0.22,"triangle",0.18,i*0.44,500);tone(1200,0.22,"triangle",0.18,i*0.44+0.22,-500);}}],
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

const MEME_SOUNDS=[["Among Us Role Reveal Sound", "https://storage.soundinstants.com/among-us-role-reveal-sound.mp3"], ["Anime Wow", "https://storage.soundinstants.com/anime-wow.mp3"], ["Asian Meme Huh", "https://storage.soundinstants.com/asian-meme-huh.mp3"], ["Baby Laughing Meme", "https://storage.soundinstants.com/baby-laughing-meme.mp3"], ["Buzzer", "https://storage.soundinstants.com/buzzer.mp3"], ["Censor Beep", "https://storage.soundinstants.com/censor-beep.mp3"], ["Discord Leave Noise", "https://storage.soundinstants.com/discord-leave-noise.mp3"], ["Discord Notification", "https://storage.soundinstants.com/discord-notification.mp3"], ["Fahhh", "https://storage.soundinstants.com/fahhh.mp3"], ["Lagging Loading", "https://storage.soundinstants.com/lagging-loading.mp3"], ["Mario Jump", "https://storage.soundinstants.com/mario-jump.mp3"], ["Oh My God Bro Oh Hell Nah Man", "https://storage.soundinstants.com/oh-my-god-bro-oh-hell-nah-man.mp3"], ["Oh My God Meme", "https://storage.soundinstants.com/oh-my-god-meme.mp3"], ["Outro Song", "https://storage.soundinstants.com/outro-song.mp3"], ["Please Speed I Need This", "https://storage.soundinstants.com/please-speed-i-need-this.mp3"], ["Sad Meow Song", "https://storage.soundinstants.com/sad-meow-song.mp3"], ["Spiderman Meme Song", "https://storage.soundinstants.com/spiderman-meme-song.mp3"], ["Vine Boom Sound", "https://storage.soundinstants.com/vine-boom-sound.mp3"], ["Yaaaaaaaay", "https://storage.soundinstants.com/yaaaaaaaay.mp3"], ["Yeah Boiii I I I", "https://storage.soundinstants.com/yeah-boiii-i-i-i.mp3"], ["Asian Gong Music", "https://storage.soundinstants.com/asian-gong-music.mp3"], ["Discord Call", "https://storage.soundinstants.com/discord-call.mp3"], ["Fnaf 1 Music Box", "https://storage.soundinstants.com/fnaf-1-music-box.mp3"], ["Womp Womp Womp", "https://storage.soundinstants.com/womp-womp-womp.mp3"], ["Wow Anime Meme", "https://storage.soundinstants.com/wow-anime-meme.mp3"], ["67 Kid", "https://storage.soundinstants.com/67-kid.mp3"], ["67", "https://storage.soundinstants.com/67.mp3"], ["999 Social Credit Siren", "https://storage.soundinstants.com/999-social-credit-siren.mp3"], ["Apple Pay Sound", "https://storage.soundinstants.com/apple-pay-sound.mp3"], ["Apple Pay", "https://storage.soundinstants.com/apple-pay.mp3"], ["Awkward Cricket", "https://storage.soundinstants.com/awkward-cricket.mp3"], ["Cat Laugh Meme 1", "https://storage.soundinstants.com/cat-laugh-meme-1.mp3"], ["Ding Sound Effect", "https://storage.soundinstants.com/ding-sound-effect.mp3"], ["Faaah", "https://storage.soundinstants.com/faaah.mp3"], ["Fart", "https://storage.soundinstants.com/fart.mp3"], ["Galaxy Meme", "https://storage.soundinstants.com/galaxy-meme.mp3"], ["Goku Drip", "https://storage.soundinstants.com/goku-drip.mp3"], ["Gudok Poezda", "https://storage.soundinstants.com/gudok-poezda.mp3"], ["Huh Cat", "https://storage.soundinstants.com/huh-cat.mp3"], ["Iphone Notification", "https://storage.soundinstants.com/iphone-notification.mp3"], ["Lizard Button", "https://storage.soundinstants.com/lizard-button.mp3"], ["Lobotomy Sound Effect", "https://storage.soundinstants.com/lobotomy-sound-effect.mp3"], ["M E O W", "https://storage.soundinstants.com/m-e-o-w.mp3"], ["Mac Quack", "https://storage.soundinstants.com/mac-quack.mp3"], ["Mlg Air Horn", "https://storage.soundinstants.com/mlg-air-horn.mp3"], ["Mr Beast Give Me Sum Money", "https://storage.soundinstants.com/mr-beast-give-me-sum-money.mp3"], ["My Mommy Said No More Skibidi Toilet", "https://storage.soundinstants.com/my-mommy-said-no-more-skibidi-toilet.mp3"], ["Pluh", "https://storage.soundinstants.com/pluh.mp3"], ["Rizz Sound Effect", "https://storage.soundinstants.com/rizz-sound-effect.mp3"], ["Romanceeeeeeeeeeeeee", "https://storage.soundinstants.com/romanceeeeeeeeeeeeee.mp3"], ["Run Vine", "https://storage.soundinstants.com/run-vine.mp3"], ["Spongebob Fail", "https://storage.soundinstants.com/spongebob-fail.mp3"], ["Strawberry Elephant Spawn Troll Steal A Brainrot", "https://storage.soundinstants.com/strawberry-elephant-spawn-troll-steal-a-brainrot.mp3"], ["Taco Bell Bong", "https://storage.soundinstants.com/taco-bell-bong.mp3"], ["Tuco Get Out", "https://storage.soundinstants.com/tuco-get-out.mp3"], ["Vizg Svini", "https://storage.soundinstants.com/vizg-svini.mp3"], ["Your Phone Is Ringing Pick It Up Now", "https://storage.soundinstants.com/your-phone-is-ringing-pick-it-up-now.mp3"]];

const memeBox=document.getElementById("muMeme");
let memeAudio=null;
function renderMeme(filter=""){
 const list=MEME_SOUNDS.filter(([n])=>n.toLowerCase().includes(filter.toLowerCase()));
 memeBox.innerHTML=list.map(([n,u])=>`<button class="mu-pad" data-meme="${u}">${n}<span>instantsmeme</span></button>`).join("")||'<p>No sounds match.</p>';
}
renderMeme();
document.getElementById("muSearch").addEventListener("input",e=>renderMeme(e.target.value));
memeBox.addEventListener("click",e=>{const b=e.target.closest("[data-meme]");if(!b)return;
 if(memeAudio)memeAudio.pause();
 memeAudio=new Audio(b.dataset.meme);memeAudio.play().catch(()=>{b.querySelector("span").textContent="blocked — try again";});});

const ARTISTS=["Taylor Swift","Billie Eilish","Ed Sheeran","Bruno Mars","Imagine Dragons","Dua Lipa","The Weeknd","Ariana Grande","Justin Bieber","Shawn Mendes","Olivia Rodrigo","Harry Styles","Coldplay","Maroon 5","OneRepublic","Katy Perry"];
document.getElementById("muArtists").innerHTML=ARTISTS.map(a=>{
 const url="https://www.youtube.com/results?search_query="+encodeURIComponent(a+" top songs");
 return `<a class="mu-pad" style="text-decoration:none;text-align:center" href="index.html?go=${encodeURIComponent(url)}">${a}<span>top songs</span></a>`;
}).join("");
