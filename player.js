const get = selector => document.querySelector(selector);
const audio = get('#audio');
const seek = get('#seek');
const skip = get('#skip');
const note = get('.note');
const lines = [...document.querySelectorAll('[data-time]')];
const startAd = Number(lines[2].dataset.time);
const endAd = Number(lines[3].dataset.time);
const duration = Number(seek.max);
const rail = get('.sponsor');
rail.style.left = 100 * startAd / duration + '%';
rail.style.width = 100 * (endAd - startAd) / duration + '%';
let undoPosition = null;
let queued = false;

function stamp(seconds) {
  return '0:' + String(Math.floor(seconds)).padStart(2, '0');
}

function sync() {
  if (queued && audio.currentTime >= startAd) {
    queued = false;
    if (audio.currentTime < endAd) {
      undoPosition = startAd;
      audio.currentTime = endAd;
    }
  }
  const t = Math.min(duration, audio.currentTime);
  seek.value = t;
  seek.setAttribute('aria-valuetext', stamp(t) + ' of ' + stamp(duration));
  get('#played').style.width = (100 * t / duration) + '%';
  get('#at').textContent = stamp(t);
  get('#left').textContent = '−' + stamp(Math.ceil(duration - t));
  lines.forEach((line, i) => {
    const current = t >= Number(line.dataset.time) && (!lines[i + 1] || t < Number(lines[i + 1].dataset.time));
    line.classList.toggle('current', current);
  });
  const inAd = t >= startAd && t < endAd;
  const canUndo = undoPosition !== null;
  const pastAd = t >= endAd;
  const message = queued ? 'Will skip ad at 0:10' : canUndo ? 'Ad skipped' : inAd ? 'Sample ad' :
    pastAd ? 'Sample ad finished' : '1 sample ad marked';
  if (note.textContent !== message) note.textContent = message;
  note.classList.toggle('success', canUndo);
  const label = (queued || canUndo) ? 'Undo' : pastAd ? 'Replay ad' : 'Skip ad';
  if (skip.querySelector('span').textContent !== label) skip.querySelector('span').textContent = label;
}

function seekTo(t) {
  queued = false;
  undoPosition = null;
  audio.currentTime = Math.max(0, Math.min(t, duration));
  sync();
}
function play() {
  audio.play().catch(error => {
    if (error.name !== 'AbortError') note.textContent = 'Audio unavailable';
  });
}
function toggle() {
  if (!audio.paused) return audio.pause();
  if (audio.ended) seekTo(0);
  play();
}
function showState() {
  const label = audio.paused ? 'Play demo' : 'Pause demo';
  document.body.classList.toggle('playing', !audio.paused);
  get('#play').setAttribute('aria-label', label);
  get('#listen span').textContent = label;
}
get('#listen').onclick = () => {
  toggle();
  if (matchMedia('(max-width: 790px)').matches && !audio.paused) {
    get('#player').scrollIntoView({block:'center'});
  }
};
get('#play').onclick = toggle;
audio.onplay = audio.onpause = showState;
audio.ontimeupdate = sync;
audio.onended = () => {
  undoPosition = null;
  showState();
  sync();
};
seek.oninput = () => seekTo(Number(seek.value));
get('#back').onclick = () => seekTo(audio.currentTime - 10);
get('#forward').onclick = () => seekTo(audio.currentTime + 10);
skip.onclick = () => {
  if (audio.currentTime < startAd) {
    queued = !queued;
    sync();
  } else if (undoPosition !== null) {
    seekTo(undoPosition);
  } else if (audio.currentTime >= endAd) {
    seekTo(startAd);
    play();
  } else {
    undoPosition = audio.currentTime;
    audio.currentTime = endAd;
    sync();
  }
};
const speeds = [1, 1.2, 1.5, 2, 0.8];
get('#speed').onclick = () => {
  audio.playbackRate = speeds[(speeds.indexOf(audio.playbackRate) + 1) % speeds.length];
  get('#speed strong').textContent = audio.playbackRate + '×';
};
get('#info').onclick = () => get('#help').showModal();
get('#read').onclick = () => get('#transcript').showModal();
lines.forEach(line => line.onclick = () => {
  seekTo(Number(line.dataset.time));
  play();
  get('#transcript').close();
});
sync();

const chapters = document.querySelectorAll('.chapters details');
const image = get('#shot');
chapters.forEach(section => section.ontoggle = () => {
  if (!section.open) return;
  chapters.forEach(other => {
    if (other !== section) other.open = false;
  });
  image.src = 'img/' + section.dataset.img + '.jpg';
  image.alt = section.dataset.alt;
});
get('#enlarge').onclick = () => {
  get('#viewer img').src = image.src;
  get('#viewer img').alt = image.alt;
  get('#viewer').showModal();
};
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
});
