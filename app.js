/* Loads the gzip-compressed NOVA TUNE community app bundle published with this site. */
(async function () {
  try {
    if (!('DecompressionStream' in window)) throw new Error('This browser does not support gzip app loading. Please update your browser.');
    const response = await fetch('./app.bundle.gz.b64?v=2', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not download the NOVA TUNE app bundle.');
    const encoded = (await response.text()).trim();
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const compressed = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const source = await new Response(compressed).text();
    const appUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    const script = document.createElement('script');
    script.src = appUrl;
    script.onload = () => URL.revokeObjectURL(appUrl);
    script.onerror = () => { URL.revokeObjectURL(appUrl); throw new Error('Could not start the NOVA TUNE app.'); };
    document.head.appendChild(script);
  } catch (error) {
    console.error(error);
    const label = document.getElementById('connection-label');
    if (label) label.textContent = 'App loading failed';
    const region = document.getElementById('toast-region');
    if (region) {
      const message = document.createElement('div');
      message.className = 'toast error';
      message.textContent = error.message || 'NOVA TUNE could not be loaded.';
      region.appendChild(message);
    }
  }
})();