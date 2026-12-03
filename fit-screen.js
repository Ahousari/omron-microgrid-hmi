const fitScreenButton = document.getElementById('fit-screen');
const hmiWorkspace = document.querySelector('main');
const fitPreferenceKey = 'hmi-fit-screen';
let fitScreenEnabled = true;
let fitFrame = 0;

try {
  fitScreenEnabled = localStorage.getItem(fitPreferenceKey) !== 'off';
} catch {}

function applyHmiFit() {
  const viewport = document.documentElement;
  let zoom = 1;
  hmiWorkspace.style.zoom = '';
  if (!fitScreenEnabled || window.innerWidth < 760) return;

  // Keep controls readable on very small windows, where scrolling is still available.
  const minimumZoom = 0.72;
  const availableHeight = viewport.clientHeight - 2;
  for (let attempt = 0; attempt < 4; attempt++) {
    const workspaceHeight = hmiWorkspace.getBoundingClientRect().height;
    if (workspaceHeight <= availableHeight || zoom <= minimumZoom) break;
    const fit = Math.floor(100 * zoom * availableHeight / workspaceHeight) / 100;
    zoom = Math.max(minimumZoom, Math.min(zoom - 0.01, fit));
    hmiWorkspace.style.zoom = String(zoom);
  }
}

function queueHmiFit() {
  if (fitFrame) cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(() => {
    fitFrame = 0;
    // Measure with the one-screen layout in place before the browser paints.
    applyHmiFit();
  });
}

function updateFitButton() {
  fitScreenButton.setAttribute('aria-pressed', String(fitScreenEnabled));
  fitScreenButton.title = fitScreenEnabled ? 'Turn off automatic screen fit' : 'Fit the HMI to this window';
}

updateFitButton();
fitScreenButton.addEventListener('click', () => {
  fitScreenEnabled = !fitScreenEnabled;
  try { localStorage.setItem(fitPreferenceKey, fitScreenEnabled ? 'on' : 'off'); } catch {}
  updateFitButton();
  queueHmiFit();
});
window.addEventListener('resize', queueHmiFit);
document.fonts?.ready.then(queueHmiFit);

