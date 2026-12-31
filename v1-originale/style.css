/*
 * Dependency-free Canvas preview host. Original code, MIT licensed.
 * This is NOT the p5.js library or a complete p5 implementation.
 * It supplies only the lifecycle and five canvas helpers used by sketch.js.
 * The normal host uses real p5.js when its CDN is reachable; this fallback
 * permits an offline preview and reproducible browser tests without a CDN.
 */
'use strict';
function startCityOfflineHost() {
  if (window.CITY_OFFLINE_HOST || window.cityDebug?.ready) return;
  window.CITY_OFFLINE_HOST = true;
  let mainCanvas = null, target = 45, last = 0, running = true;
  window.windowWidth = window.innerWidth;
  window.windowHeight = window.innerHeight;
  window.width = window.windowWidth;
  window.height = window.windowHeight;
  window.deltaTime = 1000 / target;
  window.pixelDensity = value => {
    if (value !== undefined && value !== 1) throw new Error('Offline preview supports pixelDensity(1) only.');
    return 1;
  };
  window.createCanvas = (w, h) => {
    mainCanvas = document.createElement('canvas');
    mainCanvas.width = w; mainCanvas.height = h;
    document.body.appendChild(mainCanvas);
    window.width = w; window.height = h;
    window.drawingContext = mainCanvas.getContext('2d');
    return {elt: mainCanvas};
  };
  window.resizeCanvas = (w, h) => {
    mainCanvas.width = w; mainCanvas.height = h;
    window.width = w; window.height = h;
    window.drawingContext = mainCanvas.getContext('2d');
  };
  window.createGraphics = (w, h) => {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    return {canvas, drawingContext: canvas.getContext('2d'),
      pixelDensity: window.pixelDensity, remove: () => canvas.remove()};
  };
  window.frameRate = fps => { if (fps !== undefined) target = fps; return target; };
  function fail(error) {
    running = false;
    console.error(error);
    const box = document.createElement('pre');
    box.textContent = `Preview stopped: ${error.message}`;
    box.style.cssText = 'position:fixed;z-index:999;background:#23151b;color:#fff;padding:20px;inset:20px;white-space:pre-wrap';
    document.body.appendChild(box);
  }
  try { window.setup(); } catch (error) { fail(error); return; }
  // Match the sketch's lifecycle without pretending to supply the p5 library.
  window.addEventListener('resize', () => {
    window.windowWidth = window.innerWidth;
    window.windowHeight = window.innerHeight;
    if (window.windowResized) window.windowResized();
  });
  function frame(now) {
    if (!running) return;
    if (!last || now - last >= 1000 / target - 0.5) {
      window.deltaTime = last ? now - last : 1000 / target;
      last = now;
      try { window.draw(); } catch (error) { fail(error); return; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
