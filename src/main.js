// App entry: fonts are bundled so the game works without internet, then the city loads.
import '@fontsource/noto-sans-ethiopic/500.css';
import '@fontsource/noto-sans-ethiopic/700.css';
import '@fontsource/noto-sans-ethiopic/900.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/700.css';
import '@fontsource/figtree/900.css';

const start = document.getElementById('start');
try {
  await import('./game.js');
  start.disabled = false;
  start.innerHTML = 'ጀምር<small>Start</small>';
} catch (e) {
  console.error(e);
  start.hidden = true;
  document.getElementById('intro').textContent = 'The 3D city could not start on this device. Update Android System WebView and Chrome in the Play Store, then open the game again.';
}
