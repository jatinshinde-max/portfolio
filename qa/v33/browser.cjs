// Shared launcher for the v3.3 QA scripts. BROWSER=chromium (default) | firefox | webkit.
// Firefox and WebKit are Playwright's own builds, downloaded separately (not via
// `playwright install`); point PW_FIREFOX / PW_WEBKIT at their executables.
const pw = require('playwright');
const NAME = process.env.BROWSER || 'chromium';
async function launch() {
  if (NAME === 'chromium') return pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  if (NAME === 'firefox') {
    const b = await pw.firefox.launch({ executablePath: process.env.PW_FIREFOX, firefoxUserPrefs: { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 } });
    // Firefox has no mobile emulation: keep viewport, touch and user agent, drop isMobile
    const nc = b.newContext.bind(b);
    b.newContext = (o = {}) => { const c = { ...o }; delete c.isMobile; return nc(c); };
    return b;
  }
  if (NAME === 'webkit') return pw.webkit.launch({ executablePath: process.env.PW_WEBKIT });
  throw new Error('unknown BROWSER ' + NAME);
}
module.exports = { launch, NAME };
