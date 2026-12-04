const $ = id => document.getElementById(id);
let settings = Object.assign({}, DEFAULTS), tick = null;

for (const [sel, def] of [['res', DEFAULTS.res], ['shotRes', DEFAULTS.shotRes]]) {
  for (const [k, r] of Object.entries(RESOLUTIONS)) {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = r.label + (k === def ? ' – default' : '');
    $(sel).appendChild(o);
  }
}

function fill() {
  $('res').value = settings.res;
  $('fps').value = String(settings.fps);
  $('format').value = settings.format;
  $('audio').checked = settings.audio;
  $('exact').checked = settings.exact;
  $('shotRes').value = settings.shotRes;
  $('shotQuality').value = String(settings.shotQuality);
  $('jobName').value = settings.jobName || '';
  $('mp3Kbps').value = String(settings.mp3Kbps);
  mode();
}

// MP3 records sound only: hide the video settings
function mode() { document.body.classList.toggle('mp3mode', $('format').value === 'mp3'); }

function read() {
  settings = {
    res: $('res').value,
    fps: +$('fps').value,
    format: $('format').value,
    audio: $('audio').checked,
    exact: $('exact').checked,
    shotRes: $('shotRes').value,
    shotQuality: +$('shotQuality').value,
    jobName: $('jobName').value,
    mp3Kbps: +$('mp3Kbps').value
  };
  mode();
  chrome.storage.local.set({ settings });
}

$('jobName').addEventListener('input', read);
$('jobName').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
for (const id of ['res', 'fps', 'format', 'audio', 'exact', 'shotRes', 'shotQuality', 'mp3Kbps']) $(id).addEventListener('change', read);

function status(text, err) {
  $('status').textContent = text || '';
  $('status').className = 'status' + (err ? ' err' : '');
}

function fmt(ms) {
  const s = Math.floor(ms / 1000), p = n => String(n).padStart(2, '0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}

function mb(b) { return (b / 1048576).toFixed(1) + ' MB'; }

let activeTab = null;

function elapsed(state) {
  const end = state.paused ? (state.pausedAt || Date.now()) : Date.now();
  return end - state.startedAt - (state.pausedTotal || 0);
}

function render(state) {
  const rec = !!(state && state.recording);
  const paused = rec && !!state.paused;
  const otherTab = rec && activeTab && activeTab.id !== state.tabId;
  $('setup').hidden = rec;
  $('live').hidden = !rec;
  $('go').textContent = rec ? 'Stop and save' : 'Start recording';
  $('go').className = rec ? 'stop' : '';
  $('cancel').hidden = !rec;
  $('pause').hidden = !rec;
  $('pause').textContent = paused ? (otherTab ? '▶ Resume recording on this tab' : '▶ Resume recording') : '❚❚ Pause';
  $('pause').className = paused ? 'resume' : 'pause';
  // a running recording can also be moved to the tab you're looking at
  $('switch').hidden = !(rec && !paused && otherTab && state.canSwitch !== false);
  $('pausedLbl').hidden = !paused;
  $('note').hidden = !(rec && state.note);
  $('note').textContent = (rec && state.note) || '';
  $('timer').className = 'timer' + (paused ? ' dim' : '');
  clearInterval(tick);
  if (rec) {
    $('liveName').hidden = !state.jobName;
    $('liveName').textContent = state.jobName || '';
    const R = RESOLUTIONS[state.res];
    $('liveInfo').textContent = state.audioOnly ? `MP3 · ${state.actual || ''} · ${(state.mime || '').split(';')[1] || ''}` : `${R ? R.label : state.res + 'p'} · capture ${state.actual || '?'} · ${(state.mime || '').split(';')[0]}`;
    const upd = () => { $('timer').textContent = fmt(elapsed(state)); };
    upd(); if (!paused) tick = setInterval(upd, 500);
  } else if (state && state.cancelled) {
    status('Recording cancelled, nothing was saved.');
  } else if (state && state.error) {
    status(state.error, true);
  } else if (state && state.lastFile) {
    status(`Saved: ${state.lastFile.split('/').pop()} (${mb(state.lastSize || 0)})`);
  }
}

async function refresh() {
  [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  render(await chrome.runtime.sendMessage({ target: 'background', type: 'state' }));
}

$('go').addEventListener('click', async () => {
  $('go').disabled = true;
  status('');
  try {
    const state = await chrome.runtime.sendMessage({ target: 'background', type: 'state' });
    if (state && state.recording) {
      await chrome.runtime.sendMessage({ target: 'background', type: 'stop' });
      status('Saving file…');
      setTimeout(refresh, 800);
    } else {
      read();
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      // the stream id has to be requested here, while the click still counts as a user gesture
      let streamId;
      try {
        streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
      } catch (e) {
        status('This tab can\'t be recorded: ' + (e.message || e), true);
        return;
      }
      const r = await chrome.runtime.sendMessage({ target: 'background', type: 'start', tab, streamId });
      if (!r || !r.ok) status((r && r.error) || 'Recording did not start.', true);
      await refresh();
    }
  } finally {
    $('go').disabled = false;
  }
});

$('cancel').addEventListener('click', async () => {
  $('cancel').disabled = true;
  try {
    const r = await chrome.runtime.sendMessage({ target: 'background', type: 'cancel' });
    if (!r || !r.ok) status((r && r.error) || 'Cancel failed.', true);
    await refresh();
  } finally {
    $('cancel').disabled = false;
  }
});

$('shot').addEventListener('click', async () => {
  $('shot').disabled = true;
  status('Taking screenshot…');
  try {
    read();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const state = await chrome.runtime.sendMessage({ target: 'background', type: 'state' });
    let streamId;
    // a tab being recorded is shot from the recording itself; otherwise ask for a capture now (user gesture)
    if (!(state && state.recording && state.tabId === tab.id)) {
      try {
        streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
      } catch (e) {
        status('This tab can\'t be captured: ' + (e.message || e), true);
        return;
      }
    }
    const r = await chrome.runtime.sendMessage({ target: 'background', type: 'screenshot', tab, streamId });
    if (!r || !r.ok) status((r && r.error) || 'Screenshot failed.', true);
    else status(`Image saved: ${r.filename.split('/').pop()} (${r.actual}, ${mb(r.size)})`);
  } finally {
    $('shot').disabled = false;
  }
});

// Capture id for the active tab, asked here while the click still counts as a user gesture.
async function streamIdIfOther(state) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id === state.tabId) return { tab };
  return { tab, streamId: await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id }) };
}

$('pause').addEventListener('click', async () => {
  $('pause').disabled = true;
  status('');
  try {
    const state = await chrome.runtime.sendMessage({ target: 'background', type: 'state' });
    let r;
    if (state && state.paused) {
      let t;
      try { t = await streamIdIfOther(state); } catch (e) { status('This tab can\'t be recorded: ' + (e.message || e), true); return; }
      r = await chrome.runtime.sendMessage({ target: 'background', type: 'resume', tab: t.tab, streamId: t.streamId });
    } else {
      r = await chrome.runtime.sendMessage({ target: 'background', type: 'pause' });
    }
    if (!r || !r.ok) status((r && r.error) || 'Failed.', true);
    await refresh();
  } finally {
    $('pause').disabled = false;
  }
});

$('switch').addEventListener('click', async () => {
  $('switch').disabled = true;
  status('');
  try {
    const state = await chrome.runtime.sendMessage({ target: 'background', type: 'state' });
    let t;
    try { t = await streamIdIfOther(state); } catch (e) { status('This tab can\'t be recorded: ' + (e.message || e), true); return; }
    const r = await chrome.runtime.sendMessage({ target: 'background', type: 'switch', tab: t.tab, streamId: t.streamId });
    if (!r || !r.ok) status((r && r.error) || 'Could not change the tab.', true);
    else status('Now recording this tab.');
    await refresh();
  } finally {
    $('switch').disabled = false;
  }
});

chrome.storage.local.get('settings').then(({ settings: s }) => {
  settings = Object.assign({}, DEFAULTS, s || {});
  fill();
});
refresh();
