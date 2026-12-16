/** Original, brief synthetic game chirp. Never a recording or a real bird voice.
 * No context is created until unlockFromGesture() is explicitly invoked.
 */
export function createCareAudio({ Context = globalThis.AudioContext || globalThis.webkitAudioContext, activationTimeoutMs = 1200 } = {}) {
  let enabled = false, disposed = false, context = null, generation = 0;
  let ready = Promise.resolve(false);
  const active = new Set(), pendingActivations = new Set(), petBuffers = new Map();
  const activationLimit = Number.isFinite(activationTimeoutMs) ? Math.max(1, Math.min(1200, activationTimeoutMs)) : 1200;
  function waitForActivation(resumed, token) {
    return new Promise(resolve => {
      let settled=false;
      const pending={timer:null,finish:null};
      const finish=ok=>{
        if(settled)return;settled=true;clearTimeout(pending.timer);pendingActivations.delete(pending);
        resolve(ok&&enabled&&!disposed&&token===generation&&context?.state==='running');
      };
      pending.finish=()=>finish(false);pendingActivations.add(pending);
      // A native resume promise may remain pending when an output device or
      // browser activation is unavailable. Never hang or play a stale chirp.
      pending.timer=setTimeout(pending.finish,activationLimit);
      Promise.resolve(resumed).then(()=>finish(true),()=>finish(false));
    });
  }
  function stopNodes() {
    for (const entry of active) {
      try { entry.gain.gain.cancelScheduledValues(context?.currentTime || 0); entry.gain.gain.setValueAtTime(0, context?.currentTime || 0); } catch {}
      try { entry.osc.stop(); } catch {}
      try { entry.osc.disconnect(); entry.gain.disconnect(); } catch {}
    }
    active.clear();
  }
  function cancel() { generation++; for(const pending of [...pendingActivations])pending.finish(); ready = Promise.resolve(false); stopNodes(); }
  function setEnabled(value) {
    const next = value === true && !disposed;
    if (!next) cancel();
    enabled = next;
  }
  function unlockFromGesture() {
    if (!enabled || disposed || typeof Context !== 'function') return Promise.resolve(false);
    const token = generation;
    try {
      if (!context) context = new Context();
      const resumed = context.state === 'running' ? undefined : context.resume();
      ready = waitForActivation(resumed, token);
    } catch { ready = Promise.resolve(false); }
    return ready;
  }
  async function chirp(isCurrent = () => true, tone) {
    const token = generation, activation = ready;
    if (!enabled || disposed || !context || !isCurrent()) return false;
    if (!(await activation) || !enabled || disposed || token !== generation || context.state !== 'running' || !isCurrent()) return false;
    // Two soft notes, under 0.3 seconds in total; no ongoing scheduler.
    try {
      const start = context.currentTime + 0.005;
      const notes = tone === 'soft' ? [[0, 1450, 1150], [.17, 1250, 1050]]
        : tone === 'rising' ? [[0, 1250, 1450], [.16, 1400, 2300]]
        : tone === 'bright' ? [[0, 1500, 2100], [.115, 1550, 2150]]
        : [[0, 1300, 1900], [.13, 1650, 2250]];
      for (const [offset, low, high] of notes) {
        const osc = context.createOscillator(), gain = context.createGain();
        const entry = { osc, gain }; active.add(entry);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(low, start + offset);
        osc.frequency.exponentialRampToValueAtTime(high, start + offset + .07);
        gain.gain.setValueAtTime(0, start + offset);
        gain.gain.linearRampToValueAtTime(.035, start + offset + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, start + offset + .10);
        osc.connect(gain); gain.connect(context.destination);
        osc.onended = () => { active.delete(entry); try { osc.disconnect(); gain.disconnect(); } catch {} };
        osc.start(start + offset); osc.stop(start + offset + .11);
      }
      return true;
    } catch { stopNodes(); return false; }
  }
  /** One approved PCM motif, independent of motion and the BGM player. */
  async function chime(isCurrent = () => true, samples = null) {
    const token=generation,activation=ready;
    if(!enabled||disposed||!context||!samples?.length||!isCurrent())return false;
    if(!(context.state==='running'||await activation)||!enabled||disposed||token!==generation||context.state!=='running'||!isCurrent())return false;
    try {
      let buffer=petBuffers.get(samples);if(!buffer){buffer=context.createBuffer(1,samples.length,48000);buffer.getChannelData(0).set(samples);petBuffers.set(samples,buffer);}
      stopNodes();const start=context.currentTime+.005,osc=context.createBufferSource(),gain=context.createGain(),entry={osc,gain};active.add(entry);
      osc.buffer=buffer;gain.gain.setValueAtTime(1,start);
      osc.connect(gain);gain.connect(context.destination);osc.onended=()=>{active.delete(entry);try{osc.disconnect();gain.disconnect();}catch{}};
      osc.start(start);osc.stop(start+buffer.duration);return true;
    } catch {stopNodes();return false;}
  }
  function close() {
    if (disposed) return;
    disposed = true; enabled = false; cancel(); petBuffers.clear();
    try { const closing = context?.close(); closing?.catch?.(() => {}); } catch {}
    context = null;
  }
  return { setEnabled, unlockFromGesture, chirp, chime, cancel, close };
}
