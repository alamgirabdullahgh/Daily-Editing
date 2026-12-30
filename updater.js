const lsGet=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function drUpdater(){
 const ver=$("drVer"),shr=$("drShare"),fl=$("drUfl"),btn=$("drUbtn"),ph=$("drUph"),pt=$("drUpt");
 const C=window.Capacitor,P=C&&C.Plugins&&C.Plugins.AppUpdater,native=!!(C&&C.isNativePlatform&&C.isNativePlatform()&&P);
 const NAME="Daily Editing",WEB=location.href.split("#")[0];
 ver.textContent=NAME;
 shr.onclick=async()=>{
  if(native){try{await P.share();return}catch(e){}}
  try{if(navigator.share){await navigator.share({title:NAME,url:WEB});return}}catch(e){return}
  try{await navigator.clipboard.writeText(WEB);{const ic=shr.innerHTML;shr.textContent="✓";setTimeout(()=>shr.innerHTML=ic,1800)}}catch(e){}};
 if(!native)return; // ওয়েবে ব্রাউজার নিজেই নতুন করে; আপডেট বোতাম শুধু ইনস্টল করা অ্যাপে
 let cur=null,nw=null,busy=false,pend=false,can=true,t0=0;
 // আপডেট বোতাম: আকার একই থাকে। চাপলে "Update" ঝাপসা প্লেসহোল্ডার হয়ে যায়, বোতামের ভেতরেই পার্সেন্টেজ/Installing… দেখায় ও বোতামটাই প্রগ্রেস বার
 const label=()=>{btn.classList.remove("msg");ph.textContent=can?"Update":"Allow update"};
 const show=()=>{const has=!!(nw&&cur&&nw.versionCode>cur.versionCode);fl.hidden=!(has||busy);if(!busy)label()};
 const setP=(p,t)=>{btn.style.setProperty("--p",p+"%");pt.textContent=t==null?p+"%":t};
 const idle=()=>{busy=false;btn.disabled=false;btn.classList.remove("busy");btn.style.removeProperty("--p");pt.textContent="";show()};
 const toast=t=>{btn.classList.add("msg");ph.textContent=t;setTimeout(()=>{if(!busy)label()},3500)};
 const closeSide=()=>{};
 const check=async()=>{if(busy)return;
  try{cur=await P.info();can=!!cur.canInstall;nw=await P.check();lsSet("drChk",String(Date.now()))}catch(e){}
  show();
  if(nw&&cur&&nw.versionCode>cur.versionCode&&can&&!busy&&lsGet("drAutoV","")!==nw.tag){lsSet("drAutoV",nw.tag);go(true)}};
 const go=async auto=>{if(busy||!nw)return;
  let i;try{i=await P.info()}catch(e){return}
  can=!!i.canInstall;
  if(!can){if(auto)return;pend=true;closeSide();try{await P.openSettings()}catch(e){}return}
  busy=true;label();btn.disabled=true;btn.classList.add("busy");fl.hidden=false;t0=Date.now();setP(0);
  let h=null;try{h=await P.addListener("progress",e=>setP(e.pct))}catch(e){}
  try{await P.install({url:nw.url});setP(100,"Installing…");setTimeout(idle,60000)}
  catch(e){idle();toast("ব্যর্থ — আবার চাপুন")}
  if(h&&h.remove)try{h.remove()}catch(e){}};
 btn.onclick=()=>go(false);
 document.addEventListener("visibilitychange",async()=>{if(document.hidden)return;
  if(pend){try{const i=await P.info();if(i.canInstall){pend=false;can=true;go(false);return}}catch(e){}}
  if(Date.now()-(+lsGet("drChk","0")||0)>5*1000)check()});
 setInterval(()=>{if(!document.hidden)check()},5*1000);
 P.info().then(i=>{cur=i;ver.textContent=NAME+" v"+i.versionName}).catch(()=>{});
 setTimeout(check,4000)}
drUpdater();
