let recorder = null, audioCtx = null, chunks = [], meta = null, recTabId = null;

function stamp() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

function safeName(t) {
  return (t || 'tab').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'tab';
}

function videoConstraints(streamId, res, fps, exact) {
  const R = RESOLUTIONS[res] || RESOLUTIONS['1440'];
  const video = {
    mandatory: {
      chromeMediaSource: 'tab',
      chromeMediaSourceId: streamId,
      maxWidth: R.w,
      maxHeight: R.h,
      maxFrameRate: fps,
      minFrameRate: Math.min(fps, 30)
    }
  };
  // Asking for the same minimum makes Chrome render the tab at the full target size
  // (high-DPI capture) instead of the window's own, smaller pixel size.
  if (exact) { video.mandatory.minWidth = R.w; video.mandatory.minHeight = R.h; }
  return video;
}

// Named work: exactly "name.ext". Otherwise tab title + time + resolution.
function fileName(job, title, res, ext) {
  const base = job ? safeName(job) : `${safeName(title)}_${stamp()}` + (res ? `_${res}p` : '');
  return `TabRec/${base}.${ext}`;
}

/* ============ recording pipeline ============
   The recorder never records a tab directly. It records:
   - video: a MediaStreamTrackGenerator that the current tab's frames are copied into
   - audio: a Web Audio mix bus that the current tab's sound is connected to
   so the source tab can be swapped (pause → change tab or address → resume) and everything
   ends up in one continuous file. Navigating inside the recorded tab needs no swap at all. */

let srcStream = null;   // capture of the tab being recorded right now
let srcNode = null;     // its audio, connected to mixIn
let mixIn = null;       // audio mix bus → recording + speakers
let generator = null, genWriter = null, pump = null;
let activeMs = 0, segStart = 0;

const canSwapVideo = typeof MediaStreamTrackProcessor !== 'undefined' && typeof MediaStreamTrackGenerator !== 'undefined';

async function captureTab(streamId, withVideo, withAudio) {
  return navigator.mediaDevices.getUserMedia({
    video: withVideo ? videoConstraints(streamId, meta.res, meta.fps, meta.exact) : false,
    audio: withAudio ? { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } } : false
  });
}

// Copy frames from a tab's video track into the generator, with steadily rising timestamps.
function startPump(track) {
  const reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
  const p = { reader, alive: true };
  (async () => {
    try {
      while (p.alive) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!p.alive || !genWriter) { value.close(); break; }
        let f = value;
        try { f = new VideoFrame(value, { timestamp: Math.round(performance.now() * 1000) }); value.close(); } catch (e) {}
        try { await genWriter.write(f); } catch (e) { f.close(); break; }
      }
    } catch (e) {}
  })();
  return p;
}

function stopPump() {
  if (!pump) return;
  pump.alive = false;
  pump.reader.cancel().catch(() => {});
  pump = null;
}

function attachSource(stream, tabId) {
  srcStream = stream;
  recTabId = tabId;
  if (mixIn && stream.getAudioTracks().length) {
    srcNode = audioCtx.createMediaStreamSource(stream);
    srcNode.connect(mixIn);
  }
  const v = stream.getVideoTracks()[0];
  if (v && generator) pump = startPump(v);
  // the recorded tab was closed: pause, so recording can go on in another tab
  const t = v || stream.getAudioTracks()[0];
  if (t) t.addEventListener('ended', () => { if (srcStream === stream) sourceLost(); });
}

function detachSource() {
  stopPump();
  if (srcNode) { try { srcNode.disconnect(); } catch (e) {} srcNode = null; }
  if (srcStream) srcStream.getTracks().forEach(t => t.stop());
  srcStream = null;
  recTabId = null;
}

function sourceLost() {
  detachSource();
  if (recorder && recorder.state === 'recording') pause();
  chrome.runtime.sendMessage({ target: 'background', type: 'autopaused' });
}

/* ============ MP3 (audio only) ============ */

// Same interface as MediaRecorder (state, pause, resume, stop, ondataavailable, onstop, onerror),
// so pausing, stopping, cancelling and saving work the same way as for video.
class Mp3Recorder {
  constructor(ctx, input, kbps) {
    this.mimeType = 'audio/mpeg';
    this.state = 'recording';
    this.ondataavailable = null; this.onstop = null; this.onerror = null;
    this.enc = new lamejs.Mp3Encoder(2, ctx.sampleRate, kbps);
    this.input = input;
    this.proc = ctx.createScriptProcessor(4096, 2, 2);
    this.proc.onaudioprocess = e => {
      if (this.state !== 'recording') return;
      try {
        const b = e.inputBuffer;
        const l = toInt16(b.getChannelData(0));
        const r = b.numberOfChannels > 1 ? toInt16(b.getChannelData(1)) : l;
        this.emit(this.enc.encodeBuffer(l, r));
      } catch (err) {
        this.state = 'inactive';
        if (this.onerror) this.onerror({ error: err });
      }
    };
    input.connect(this.proc);
    this.proc.connect(ctx.destination); // the processor only runs while connected; it outputs silence
  }
  emit(buf) {
    if (buf && buf.length && this.ondataavailable) this.ondataavailable({ data: new Blob([new Uint8Array(buf)]) });
  }
  start() {}
  pause() { if (this.state === 'recording') this.state = 'paused'; }
  resume() { if (this.state === 'paused') this.state = 'recording'; }
  stop() {
    if (this.state === 'inactive') return;
    this.state = 'inactive';
    try { this.input.disconnect(this.proc); this.proc.disconnect(); } catch (e) {}
    this.emit(this.enc.flush());
    const done = this.onstop;
    if (done) setTimeout(done, 0);
  }
}

function toInt16(f) {
  const o = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const s = Math.max(-1, Math.min(1, f[i]));
    o[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return o;
}

// Recorded time without pauses
function recordedMs() {
  return activeMs + (recorder && recorder.state === 'recording' ? Date.now() - segStart : 0);
}

// Quick recording: "hotkey" + recorded length as MMSS, e.g. hotkey0512.mp4 = 5 min 12 s
function quickName(ms, ext) {
  const s = Math.max(0, Math.round(ms / 1000)), p = n => String(n).padStart(2, '0');
  return `TabRec/hotkey${p(Math.floor(s / 60))}${p(s % 60)}.${ext}`;
}

async function start({ streamId, settings, title, tabId }) {
  if (recorder) return { ok: false, error: 'A recording is already running.' };
  const mp3 = settings.format === 'mp3';
  if (mp3 && typeof lamejs === 'undefined') return { ok: false, error: 'MP3 encoder is missing.' };
  meta = {
    res: mp3 ? null : settings.res, fps: settings.fps, exact: settings.exact, mp3,
    audio: mp3 || settings.audio, title, job: (settings.jobName || '').trim(), quick: !!settings.quick, ext: 'mp3'
  };

  let stream;
  try {
    stream = await captureTab(streamId, !mp3, meta.audio);
  } catch (e) {
    meta = null;
    return { ok: false, error: 'Capture was blocked: ' + (e.message || e.name) };
  }
  if (mp3 && !stream.getAudioTracks().length) {
    stream.getTracks().forEach(t => t.stop()); meta = null;
    return { ok: false, error: 'The tab has no audio to record.' };
  }

  const tracks = [];
  let recDest = null;
  if (meta.audio && stream.getAudioTracks().length) {
    audioCtx = new AudioContext();
    mixIn = audioCtx.createGain();
    // tab capture mutes the tab: play the sound back so you still hear it
    mixIn.connect(audioCtx.destination);
    if (!mp3) { recDest = audioCtx.createMediaStreamDestination(); mixIn.connect(recDest); }
  }
  if (!mp3) {
    if (canSwapVideo) {
      generator = new MediaStreamTrackGenerator({ kind: 'video' });
      genWriter = generator.writable.getWriter();
      tracks.push(generator);
    } else {
      tracks.push(stream.getVideoTracks()[0]); // older browser: pause works, changing tab doesn't
    }
    if (recDest) tracks.push(recDest.stream.getAudioTracks()[0]);
  }
  attachSource(stream, tabId);

  let mime = '';
  try {
    if (mp3) {
      recorder = new Mp3Recorder(audioCtx, mixIn, settings.mp3Kbps || 192);
      mime = `audio/mpeg; ${settings.mp3Kbps || 192} kbps`;
    } else {
      mime = pickMime(settings.format, !!recDest);
      const opts = { videoBitsPerSecond: bitrateFor(settings), audioBitsPerSecond: 192000 };
      if (mime) opts.mimeType = mime;
      recorder = new MediaRecorder(new MediaStream(tracks), opts);
      meta.ext = (recorder.mimeType || mime).includes('mp4') ? 'mp4' : 'webm';
      mime = recorder.mimeType || mime;
    }
  } catch (e) {
    cleanup();
    return { ok: false, error: 'Could not create the recorder: ' + (e.message || e.name) };
  }

  chunks = [];
  activeMs = 0; segStart = Date.now();
  recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = finish;
  recorder.onerror = e => fail('Recording error: ' + (e.error && e.error.message || 'unknown'));
  recorder.start(1000);

  let actual;
  if (mp3) actual = `${audioCtx.sampleRate} Hz stereo`;
  else { const vs = stream.getVideoTracks()[0].getSettings(); actual = `${vs.width}×${vs.height}`; }
  return { ok: true, actual, mime, audioOnly: mp3, canSwitch: mp3 || canSwapVideo };
}

function pause() {
  if (!recorder || recorder.state !== 'recording') return { ok: false, error: 'Nothing to pause.' };
  recorder.pause();
  activeMs += Date.now() - segStart;
  return { ok: true };
}

// Move the recording to another tab (the new tab's capture replaces the old one).
async function switchTo({ streamId, tabId }) {
  if (!recorder || recorder.state === 'inactive') return { ok: false, error: 'No recording is running.' };
  if (tabId === recTabId && srcStream) return { ok: true };
  if (!meta.mp3 && !canSwapVideo) return { ok: false, error: 'This browser can\'t change the recorded tab. Update Chrome / Edge.' };
  if (!streamId) return { ok: false, error: 'Capture id is missing.' };
  let stream;
  try {
    stream = await captureTab(streamId, !meta.mp3, meta.audio);
  } catch (e) {
    return { ok: false, error: 'Capture was blocked: ' + (e.message || e.name) };
  }
  detachSource();
  attachSource(stream, tabId);
  return { ok: true };
}

async function resume(msg) {
  if (!recorder || recorder.state !== 'paused') return { ok: false, error: 'The recording is not paused.' };
  if (msg.tabId !== recTabId || !srcStream) {
    const r = await switchTo(msg);
    if (!r.ok) return r;
  }
  recorder.resume();
  segStart = Date.now();
  return { ok: true };
}

function finish() {
  const type = (recorder && recorder.mimeType) || (meta.ext === 'mp4' ? 'video/mp4' : 'video/webm');
  const blob = new Blob(chunks, { type });
  chunks = [];
  const url = URL.createObjectURL(blob);
  const filename = meta.quick ? quickName(activeMs, meta.ext) : fileName(meta.job, meta.title, meta.res, meta.ext);
  cleanup();
  chrome.runtime.sendMessage({ target: 'background', type: 'saved', url, filename, size: blob.size });
}

function stopRec() {
  if (!recorder || recorder.state === 'inactive') return;
  if (recorder.state === 'recording') activeMs += Date.now() - segStart;
  recorder.stop();
}

// Cancel: stop without saving anything; the recorded data is thrown away.
function cancel() {
  if (!recorder) return { ok: false, error: 'No recording is running.' };
  if (recorder.state === 'inactive') return { ok: false, error: 'The recording is already finishing and can no longer be cancelled.' };
  recorder.onstop = null;
  recorder.ondataavailable = null;
  recorder.onerror = null;
  recorder.stop();
  chunks = [];
  cleanup();
  return { ok: true };
}

/* ============ screenshot (JPG) ============ */

// Draw one real frame of a video track onto a canvas and encode it as JPG.
async function frameToJpeg(track, quality, skipFrames) {
  const v = document.createElement('video');
  v.muted = true;
  v.srcObject = new MediaStream([track]);
  await v.play();
  // a fresh capture can start with a blank frame: wait a few frames first
  for (let i = 0; i < skipFrames; i++) {
    await new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => r()) : setTimeout(r, 50));
  }
  const c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(v, 0, 0, c.width, c.height);
  v.pause(); v.srcObject = null;
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', Math.max(0.5, Math.min(1, quality / 100))));
  if (!blob) throw new Error('JPG encoding failed');
  // a data URL survives closing this document, unlike a blob URL
  const url = await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(blob);
  });
  return { url, size: blob.size, w: c.width, h: c.height };
}

async function screenshot({ streamId, settings, title, tabId }) {
  let track, temp = null, res = settings.shotRes;
  try {
    if (recorder && srcStream && tabId === recTabId && srcStream.getVideoTracks().length) {
      // the tab is already being recorded and can't be captured twice: use the recording's picture
      track = srcStream.getVideoTracks()[0].clone();
      res = meta.res;
    } else if (recorder && tabId === recTabId) {
      return { ok: false, error: 'This tab is being recorded as MP3.' };
    } else {
      if (!streamId) return { ok: false, error: 'Capture id is missing.' };
      temp = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints(streamId, settings.shotRes, 30, settings.exact),
        audio: false
      });
      track = temp.getVideoTracks()[0];
    }
    const shot = await frameToJpeg(track, settings.shotQuality, temp ? 3 : 1);
    const filename = fileName((settings.jobName || '').trim(), title, res, 'jpg');
    return { ok: true, url: shot.url, filename, size: shot.size, actual: `${shot.w}×${shot.h}` };
  } catch (e) {
    return { ok: false, error: 'Screenshot failed: ' + (e.message || e.name || e) };
  } finally {
    if (track) track.stop();
    if (temp) temp.getTracks().forEach(t => t.stop());
  }
}

function fail(error) {
  cleanup();
  chrome.runtime.sendMessage({ target: 'background', type: 'failed', error });
}

function cleanup() {
  detachSource();
  if (genWriter) { genWriter.close().catch(() => {}); genWriter = null; }
  if (generator) { generator.stop(); generator = null; }
  if (audioCtx) audioCtx.close().catch(() => {});
  audioCtx = null; mixIn = null; recorder = null;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.target !== 'offscreen') return;
  if (msg.type === 'start') { start(msg).then(reply); return true; }
  if (msg.type === 'screenshot') { screenshot(msg).then(reply); return true; }
  if (msg.type === 'cancel') { reply(cancel()); return; }
  if (msg.type === 'pause') { reply(pause()); return; }
  if (msg.type === 'resume') { resume(msg).then(reply); return true; }
  if (msg.type === 'switch') { switchTo(msg).then(reply); return true; }
  if (msg.type === 'stop') { stopRec(); reply({ ok: true }); }
});
