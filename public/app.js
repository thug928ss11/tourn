const entry = document.querySelector('#entry');
const site = document.querySelector('#site');
const backdrop = document.querySelector('.backdrop');
const video = document.querySelector('#background-video');
const iveraVideo = document.querySelector('#ivera-background');
const audio = document.querySelector('#soundtrack');
const openButton = document.querySelector('#open-site');
const announcement = document.querySelector('#announcement');
const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
const showcaseClips = window.XFOV_MEDIA?.clips || ['ivera-1029.mp4', 'ivera-1103.mp4'];
let clipIndex = 0;
let opened = false;
let currentPanel = 'info-panel';
document.documentElement.dataset.motion = 'full';

function playSilently(player) {
  player.muted = true;
  player.defaultMuted = true;
  player.volume = 0;
  return player.play().catch(() => {});
}
function activateBackground() {
  if (currentPanel === 'ivera-panel') {
    video.pause();
    if (!iveraVideo.getAttribute('src')) iveraVideo.src = showcaseClips[clipIndex];
    playSilently(iveraVideo);
    if (iveraVideo.readyState >= 2) backdrop.classList.add('ivera-active');
  } else {
    iveraVideo.pause();
    backdrop.classList.remove('ivera-active');
    playSilently(video);
  }
}
iveraVideo.addEventListener('playing', () => {
  if (currentPanel === 'ivera-panel') backdrop.classList.add('ivera-active');
});
iveraVideo.addEventListener('ended', () => {
  if (currentPanel !== 'ivera-panel') return;
  clipIndex = (clipIndex + 1) % showcaseClips.length;
  iveraVideo.src = showcaseClips[clipIndex];
  playSilently(iveraVideo);
});
iveraVideo.addEventListener('error', () => {
  backdrop.classList.remove('ivera-active');
  if (currentPanel === 'ivera-panel') playSilently(video);
});

function showTab(tab, focus = false) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  }
  currentPanel = tab.getAttribute('aria-controls');
  activateBackground();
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

// Background video starts muted immediately; the entry gesture starts the music.
playSilently(video);
openButton.addEventListener('click', () => {
  if (opened) return;
  opened = true;
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   document.querySelectorAll('.masthead,.tabs,#info-panel,.page-footer').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(28px)',filter:'blur(8px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:1100,delay:160+i*140,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
  }
  site.hidden = false;
  site.inert = false;
  entry.classList.add('leaving');
  entry.inert = true;
  tabs[0].focus({preventScroll: true});
  audio.volume = 0.25;
  audio.play().catch(() => {});
  activateBackground();
  setTimeout(() => { entry.hidden = true; }, 850);
});

for (const button of document.querySelectorAll('[data-copy]')) {
  const original = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'copied';
      announcement.textContent = `${original} copied to clipboard`;
      setTimeout(() => { button.textContent = original; }, 1600);
    } catch { announcement.textContent = `Discord username: ${original}`; }
  });
}

const searchForm = document.querySelector('#roster-search');
const searchInput = document.querySelector('#user-search');
const memberRows = [...document.querySelectorAll('[data-member]')];
function filterRoster() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const row of memberRows) {
    row.hidden = !`${row.dataset.member} ${row.dataset.role}`.toLocaleLowerCase().includes(query);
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

