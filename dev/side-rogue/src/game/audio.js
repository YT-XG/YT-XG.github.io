let AC = null, master = null, rainNode = null, noiseBuf = null
export let muted = false
export function audioResume() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)()
      master = AC.createGain(); master.gain.value = .22; master.connect(AC.destination)
      // 预生成 1s 白噪声（挖掘 / 破碎 / 雷声共用）
      const len = AC.sampleRate, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0)
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
      noiseBuf = buf
    } catch (e) { }
  }
  if (AC && AC.state === 'suspended') AC.resume()
}
// 噪声爆破：碎石/凿击质感
function noiseHit(t, dur, freq, q, vol, type = 'bandpass') {
  const src = AC.createBufferSource(); src.buffer = noiseBuf
  src.playbackRate.value = .8 + Math.random() * .5
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const g = AC.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(.001, t + dur)
  src.connect(f); f.connect(g); g.connect(master)
  src.start(t, Math.random() * .5); src.stop(t + dur + .02)
}
export function sfx(kind) {
  if (!AC || muted) return
  const t = AC.currentTime
  if (kind === 'mine') { noiseHit(t, .07, 1500 + Math.random() * 900, 1.2, .5); return }
  if (kind === 'break') {
    noiseHit(t, .22, 700, .8, .7, 'lowpass')
    noiseHit(t, .12, 2600, 1.5, .3)
    const o = AC.createOscillator(), g = AC.createGain()
    o.connect(g); g.connect(master); o.type = 'triangle'
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + .2)
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .22)
    o.start(t); o.stop(t + .24)
    return
  }
  if (kind === 'thunder') {
    noiseHit(t, .9, 220, .6, .9, 'lowpass')
    noiseHit(t, .35, 1200, .9, .5)
    return
  }
  const o = AC.createOscillator(), g = AC.createGain()
  o.connect(g); g.connect(master)
  let f = 440, f2 = 220, d = .12, type = 'square', v = .5
  switch (kind) {
    case 'swing': type = 'triangle'; f = 300; f2 = 120; d = .09; v = .3; break
    case 'hit': type = 'square'; f = 220; f2 = 90; d = .1; v = .5; break
    case 'pickup': type = 'sine'; f = 660; f2 = 990; d = .1; v = .35; break
    case 'craft': type = 'sine'; f = 520; f2 = 780; d = .22; v = .4; break
    case 'hurt': type = 'sawtooth'; f = 140; f2 = 60; d = .2; v = .5; break
    case 'jump': type = 'triangle'; f = 260; f2 = 420; d = .1; v = .25; break
    case 'shoot': type = 'triangle'; f = 700; f2 = 300; d = .1; v = .3; break
    case 'roar': type = 'sawtooth'; f = 90; f2 = 40; d = .7; v = .7; break
    case 'poise': type = 'square'; f = 880; f2 = 440; d = .18; v = .4; break
    case 'potion': type = 'sine'; f = 440; f2 = 880; d = .25; v = .4; break
    case 'death': type = 'sawtooth'; f = 220; f2 = 40; d = .9; v = .6; break
    case 'coin': type = 'square'; f = 900; f2 = 1300; d = .09; v = .28; break
  }
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t + d)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d)
  o.start(t); o.stop(t + d + .02)
}
export function setRain(on) {
  if (!AC) return
  if (on && !rainNode && !muted) {
    const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900
    const g = AC.createGain(); g.gain.value = .06
    src.connect(f); f.connect(g); g.connect(master); src.start()
    rainNode = { src, g }
  } else if ((!on || muted) && rainNode) { try { rainNode.src.stop() } catch (e) { } rainNode = null }
}
export function toggleMute() { muted = !muted; if (muted) setRain(false); return muted }