// ভিডিও/অডিও → লেখা: অডিও বের করা → ভাষা চেনা (tinylid) → TinyASR। সব ফোনেই চলে; মডেল একবার নামে।
const ASR_BASE='https://raw.githubusercontent.com/dkaraush/tinyasr/82df8aaa266baacd80f54f80459028dd24e55b31/models/';
const ASR_FILES={'en ru uk':'en-ru-uk','es it pt':'en-es-it-pt',uz:'uz',fa:'fa',km:'en-km',ar:'ar','id ms':'id-ms','fr de':'fr-de',zh:'zh','tr az':'tr-az','hi mr ur':'hi-mr-ur','pl cs sk':'pl-cs-sk','bg sr hr bs sl mk':'bg-sr-hr-bs-sl-mk',ko:'ko',vi:'vi','nl sv no nn da is af':'nl-sv-no-da-is-af',ja:'ja',he:'he','kk ky':'kk-ky','th lo':'th-lo',my:'my','gu pa si or as':'gu-bn-pa-si-or-as',bn:'bn','ta te kn ml':'ta-te-kn-ml','hu fi et':'hu-fi-et','ro sq':'ro-sq',el:'el','ka hy':'ka-hy',yue:'yue','lt lv':'lt-lv',ku:'ku','tt ba':'tt-ba',mn:'mn',tg:'tg',tk:'tk',am:'am',be:'be'};
const ASR_OF={};for(const[k,f]of Object.entries(ASR_FILES))for(const l of k.split(' '))ASR_OF[l]=f+'.tzf';
// মডেলের নিজের কোড যেখানে ভাষার কোড থেকে আলাদা
const ASR_CODE={zh:'zh-Hans',uz:'uz-Latn',no:'no-Bokmål',nn:'no-Nynorsk',ku:'ku-Kurmanji',kmr:'ku-Kurmanji',ckb:'ku-Sorani'};
ASR_OF.kmr=ASR_OF.ckb=ASR_OF.ku;
const langName=l=>{try{return new Intl.DisplayNames(['en'],{type:'language'}).of(l)}catch{return l}};
for(const l of Object.keys(ASR_OF).filter(l=>!['kmr','ckb','nn'].includes(l)).sort((a,b)=>langName(a).localeCompare(langName(b))))$('lang').add(new Option(langName(l),l));

async function asrGet(name,label){const url=ASR_BASE+name+'.gz',c=await caches.open('tinyasr');let r=await c.match(url);
if(!r){const n=await fetch(url).catch(()=>null);if(!n||!n.ok)throw Error('Could not download '+label+'. Check the internet');
const rd=n.body.getReader(),total=+n.headers.get('content-length')||36e6,parts=[];for(let got=0;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;say('Downloading '+label+' (first time only)',Math.min(100,got/total*100))}
const blob=new Blob(parts);await c.put(url,new Response(blob));r=new Response(blob)}
const buf=await r.arrayBuffer(),h=new Uint8Array(buf,0,2);
return h[0]==31&&h[1]==139?new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():buf}
const asrWasm=()=>fetch('tinyasr.wasm').then(r=>r.arrayBuffer());
// worker থেকে চাওয়া ধরনের বার্তা আসা পর্যন্ত অপেক্ষা; Stop চাপলে বা ত্রুটি হলে থামে
function asrWait(w,type,onMsg){return new Promise((ok,no)=>{const end=f=>{clearInterval(t);f()};
const t=setInterval(()=>{if(cancel)end(()=>no(Error('Stopped')))},300);
w.onerror=e=>end(()=>no(Error(e.message||'Speech engine crashed')));
w.onmessage=({data:m})=>{if(m.type=='error')return end(()=>no(Error(m.text)));onMsg?.(m);if(m.type==type)end(()=>ok(m))}})}

// শুধু কথার অংশ (নীরবতা ও মৃদু শব্দ বাদ), ভাষা চেনার জন্য
function speechOnly(a){const hop=480,nf=Math.floor(a.length/hop);if(!nf)return a.slice(0,0);const db=new Float32Array(nf);
for(let f=0;f<nf;f++){let e=0;for(let i=f*hop;i<(f+1)*hop;i++)e+=a[i]*a[i];db[f]=10*Math.log10(e/hop+1e-12)}
const thr=Math.max([...db].sort((x,y)=>x-y)[Math.floor(nf*.1)]+12,-55),keep=new Uint8Array(nf);
for(let f=0;f<nf;f++)if(db[f]>thr)for(let g=Math.max(0,f-7);g<=Math.min(nf-1,f+7);g++)keep[g]=1;
const out=new Float32Array(keep.reduce((s,k)=>s+k,0)*hop);let o=0;for(let f=0;f<nf;f++)if(keep[f]){out.set(a.subarray(f*hop,(f+1)*hop),o);o+=hop}return out}
async function asrDetect(pcm){let sp=speechOnly(pcm);if(sp.length<8000)sp=pcm;sp=sp.slice(0,16000*30);
const model=await asrGet('tinylid.bin','language detector'),wasm=await asrWasm(),w=new Worker('asr-lid.js');
try{let p=asrWait(w,'ready');w.postMessage({type:'init',wasm,model,threads:1},[wasm,model]);const{langs}=await p;
p=asrWait(w,'probs');w.postMessage({type:'predict',id:1,x:sp},[sp.buffer]);const{probs}=await p;if(!probs)return null;
return[...probs].map((p,i)=>({lang:langs[i],p})).filter(x=>x.lang in ASR_OF).sort((a,b)=>b.p-a.p)[0]}finally{w.terminate()}}

async function toText(el){if(!el.file)throw Error('Add a file first');
say('Extracting audio from the file',2);const ac=new AudioContext({sampleRate:16000});let buf;
try{buf=await ac.decodeAudioData(await el.file.arrayBuffer())}catch{throw Error('No readable audio in this file, or it is too large')}finally{ac.close()}
const a=Math.max(0,+$('vs').value||0),b=+$('ve').value||buf.duration,from=Math.floor(a*16000),to=Math.min(buf.length,Math.floor(b*16000));
if(!(to>from))throw Error('Check the start and end time');
const pcm=buf.getChannelData(0).slice(from,to);for(let c=1;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<pcm.length;i++)pcm[i]+=d[from+i]}
if(buf.numberOfChannels>1)for(let i=0;i<pcm.length;i++)pcm[i]/=buf.numberOfChannels;
let lang=$('lang').value,note='';
if(lang=='auto'){say('Detecting the language');const r=await asrDetect(pcm);
if(r&&r.p>=.4){lang=r.lang;note=`${langName(lang)}, ${Math.round(r.p*100)}% sure`}else{lang='bn';note='language not clear, used Bengali; pick it in Options if wrong'}}
else note=langName(lang);
const file=ASR_OF[lang],model=await asrGet(file,langName(lang)+' model'),vad=await asrGet('silero_vad.onnx','voice detector'),para=await asrGet('tinypar.tpar','paragraph helper').catch(()=>null),wasm=await asrWasm(),w=new Worker('asr-worker.js');
try{let p=asrWait(w,'ready');w.postMessage({type:'init',wasm,vad,para,threads:1},[wasm,vad,...(para?[para]:[])]);await p;
p=asrWait(w,'loaded');w.postMessage({type:'model',file,buf:model},[model]);await p;
$('txt').value='';$('txw').hidden=false;say('Writing text ('+note+')',0);
p=asrWait(w,'filedone',m=>{if(m.type=='progress')say('Writing text ('+note+')',m.done*100);
if(m.type=='events')for(const e of m.ev)for(const x of e.words||[]){const t=$('txt'),br=x.text[0]=='\n';t.value+=(t.value&&!br&&!x.join&&!t.value.endsWith('\n')?' ':'')+x.text}});
w.postMessage({type:'file',file,x:pcm,lang:ASR_CODE[lang]||lang},[pcm.buffer]);await p}finally{w.terminate()}
say($('txt').value?'Text ready ('+note+')':'No speech found',100)}
