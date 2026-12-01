const entry = document.querySelector('#entry');
const site = document.querySelector('#site');
const video = document.querySelector('#background-video');
const audio = document.querySelector('#soundtrack');
const videoToggle = document.querySelector('#video-toggle');
const openButton = document.querySelector('#open-site');
const playToggle = document.querySelector('#play-toggle');
const muteToggle = document.querySelector('#mute-toggle');
const volume = document.querySelector('#volume');
const announcement = document.querySelector('#announcement');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.querySelector('#motion-toggle');
let motionEnabled = !reducedMotion.matches;
function syncMotion() {
  document.documentElement.dataset.motion = motionEnabled ? 'full' : 'reduced';
  motionToggle.setAttribute('aria-pressed', String(motionEnabled));
  motionToggle.textContent = motionEnabled ? 'animation on' : 'enable animation';
}
motionToggle.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  syncMotion();
  if (opened) {
    if (motionEnabled) video.play().catch(syncMedia);
    else video.pause();
  }
});
syncMotion();
let opened = false;

function showTab(tab, focus = false) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  }
  if (focus) tab.focus();
}
for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => showTab(tab));
  tab.addEventListener('keydown', (event) => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next !== undefined) { event.preventDefault(); showTab(tabs[next], true); }
  });
}

function syncMedia() {
  const paused = audio.paused;
  const muted = audio.muted || audio.volume === 0;
  playToggle.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} music`);
  playToggle.title = playToggle.getAttribute('aria-label');
  document.querySelector('#play-icon').setAttribute('d', paused ? 'm7 4 8 6-8 6z' : 'M7 5v10M13 5v10');
  muteToggle.setAttribute('aria-label', `${muted ? 'Unmute' : 'Mute'} music`);
  muteToggle.title = muteToggle.getAttribute('aria-label');
  document.querySelector('#sound-icon').setAttribute('d', muted ? 'm14 8 4 4m0-4-4 4' : 'M13 7c2 1 2 5 0 6m3-9c4 3 4 9 0 12');
  videoToggle.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} background video`);
  videoToggle.title = videoToggle.getAttribute('aria-label');
  videoToggle.setAttribute('aria-pressed', String(!video.paused));
}

openButton.addEventListener('click', () => {
  if (opened) return;
  opened = true;
  site.hidden = false;
  site.inert = false;
  entry.classList.add('leaving');
  entry.inert = true;
  tabs[0].focus({preventScroll: true});
  audio.volume = Number(volume.value);
  audio.play().catch(() => {
    announcement.textContent = 'Press Play music to start the soundtrack.';
    syncMedia();
  });
  video.muted = true;
  if (motionEnabled) {
    video.preload = 'auto';
    video.play().catch(syncMedia);
  }
  syncMedia();
  setTimeout(() => { entry.hidden = true; }, 850);
});

playToggle.addEventListener('click', () => {
  if (audio.paused) audio.play().catch(() => { announcement.textContent = 'The soundtrack could not start. Try Play music again.'; syncMedia(); });
  else audio.pause();
});
muteToggle.addEventListener('click', () => { audio.muted = !audio.muted; syncMedia(); });
volume.addEventListener('input', () => { audio.volume = Number(volume.value); audio.muted = audio.volume === 0; syncMedia(); });
videoToggle.addEventListener('click', () => {
  if (video.paused) { video.classList.add('manual-play'); video.play().catch(syncMedia); }
  else video.pause();
});
for (const event of ['play', 'pause', 'volumechange', 'error']) audio.addEventListener(event, syncMedia);
for (const event of ['play', 'pause', 'volumechange', 'error']) video.addEventListener(event, syncMedia);
video.querySelector('source').addEventListener('error', () => {
  videoToggle.disabled = true;
  syncMedia();
});
reducedMotion.addEventListener('change', () => { motionEnabled = !reducedMotion.matches; syncMotion(); if (!motionEnabled) video.pause(); });

for (const button of document.querySelectorAll('[data-copy]')) {
  const original = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'copied';
      announcement.textContent = `${original} copied to clipboard`;
      setTimeout(() => { button.textContent = original; }, 1600);
    } catch {
      announcement.textContent = `Discord username: ${original}`;
    }
  });
}
syncMedia();

const searchForm = document.querySelector('#roster-search');
const searchInput = document.querySelector('#user-search');
const memberRows = [...document.querySelectorAll('[data-member]')];
function filterRoster() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const row of memberRows) {
    const searchable = `${row.dataset.member} ${row.dataset.role}`.toLocaleLowerCase();
    row.hidden = !searchable.includes(query);
    if (!row.hidden) matches++;
  }
  document.querySelector('#founder-group').hidden = matches === 0;
  document.querySelector('#ivera-group').hidden = query.length > 0;
  document.querySelector('#search-empty').hidden = matches > 0 || !query;
  document.querySelector('#search-status').textContent = `${matches} ${matches === 1 ? 'user' : 'users'} found`;
}
searchForm.addEventListener('submit', (event) => { event.preventDefault(); filterRoster(); });
searchInput.addEventListener('input', filterRoster);
searchInput.addEventListener('search', filterRoster);
