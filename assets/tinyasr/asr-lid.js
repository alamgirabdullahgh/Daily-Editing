// From github.com/dkaraush/tinyasr@82df8aa (Apache-2.0), web/index.html
// Each engine has its own memory and helpers: live recognition and language ID can run concurrently.
let MEM, H = 0, ctl, runTask;
const mem = () => new Uint8Array(MEM.buffer);
function str(p) { if (!p) return null; const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); }
const SPIN = 2000;  // checks before sleeping (the next step usually comes within microseconds)
function parallel_for(n, task, ctx) {
  ctl[1] = n; ctl[4] = task; ctl[5] = ctx; Atomics.store(ctl, 2, 0); Atomics.store(ctl, 3, 0);
  Atomics.add(ctl, 0, 1); Atomics.notify(ctl, 0);
  for (;;) { const i = Atomics.add(ctl, 2, 1); if (i >= n) break; runTask(task, ctx, i); }
  // every helper reports once per step (all of them started before the first): ctx is not used after this returns
  for (let k = 0, done; (done = Atomics.load(ctl, 3)) < H; k++) if (k > SPIN) Atomics.wait(ctl, 3, done, 1);
}
async function instantiate(m, name) {
  const now = () => performance.now() / 1000;
  if (m.mt && m.threads > 1 && self.crossOriginIsolated && typeof SharedArrayBuffer === "function") {
    const helpers = [];
    let src, timeout;
    try {
      MEM = new WebAssembly.Memory({ initial: 1024, maximum: 16384, shared: true });
      ctl = new Int32Array(new SharedArrayBuffer(64));  // step, n, next task, helpers done, task, ctx
      const mod = new WebAssembly.Module(m.mt);
      const ex = new WebAssembly.Instance(mod, { env: { memory: MEM, now, parallel_for } }).exports;
      runTask = ex[name + "_web_task"];
      if (!runTask) throw new Error("not a threaded build");
      const STACK = 1 << 20, alloc = ex[name + "_alloc"];
      src = URL.createObjectURL(new Blob([m.helper], { type: "text/javascript" }));
      await new Promise((resolve, reject) => {
        let up = 0;
        timeout = setTimeout(() => reject(new Error("helper startup timed out")), 10000);
        for (let k = 1; k < m.threads; k++) {
          const w = new Worker(src);
          helpers.push(w);
          w.onerror = w.onmessageerror = e => { e.preventDefault(); reject(e); };
          w.onmessage = () => { if (++up === m.threads - 1) resolve(); };
          w.postMessage({ mod, name, memory: MEM, ctl, top: alloc(STACK) + STACK, tls: alloc(ex.__tls_size.value), spin: SPIN });
        }
      });
      H = helpers.length;
      for (const w of helpers) w.onerror = w.onmessageerror = w.onmessage = null;
      return ex;
    } catch (err) {
      helpers.forEach(w => w.terminate());
      runTask = null;
      console.warn(name + ": using one thread", err);
    } finally {
      clearTimeout(timeout);
      if (src) URL.revokeObjectURL(src);
    }
  }
  const ex = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), { env: { now } }).exports;
  MEM = ex.memory;
  return ex;
}
// tinylid (spoken language ID; in tinyasr's WebAssembly, its own instance and helpers here): {type:"init", wasm,
// model} -> {type:"ready", langs};
// {type:"predict", id, x} -> {type:"probs", id, probs} (16 kHz mono, the clip's real length)
let ex, h, n;
onmessage = async ev => {
  const m = ev.data;
  if (m.type === "init") {
    ex = await instantiate(m, "tinyasr");
    const b = new Uint8Array(m.model), p = ex.tinylid_alloc(b.length);
    mem().set(b, p);
    h = ex.tinylid_load(p, b.length); ex.tinylid_dealloc(p, b.length);
    if (H) ex.tinylid_set_parallel_for(h, ex.tinyasr_web_parallel_for(), 0, H + 1);
    n = ex.tinylid_num_languages(h);
    const langs = [];
    for (let i = 0; i < n; i++) langs.push(str(ex.tinylid_language(h, i)));
    postMessage({ type: "ready", langs, threads: H + 1 });
  } else if (m.type === "predict") {
    const a = ex.tinylid_alloc(m.x.length * 4), o = ex.tinylid_alloc(n * 4);
    new Float32Array(MEM.buffer, a, m.x.length).set(m.x);
    const predict = H ? ex.tinylid_predict_parallel : ex.tinylid_predict;
    const rc = predict(h, a, m.x.length, 16000, 0, o);
    const probs = new Float32Array(MEM.buffer, o, n).slice();
    ex.tinylid_dealloc(a, m.x.length * 4); ex.tinylid_dealloc(o, n * 4);
    postMessage({ type: "probs", id: m.id, probs: rc === 0 ? probs : null });
  }
};
