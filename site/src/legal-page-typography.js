const copy = document.querySelector('body.legal-page > main.legal-copy');
if (copy && document.fonts?.load) {
  // Start loading the actual locale face, not the temporary fallback. The page
  // stays visible and readable while typography waits for these measurements.
  const text = [...new Set(copy.textContent)].join('');
  const family = getComputedStyle(copy).fontFamily;
  try {
    const faces = await Promise.all([400, 700].map(weight =>
      document.fonts.load(`${weight} 16px ${family}`, text)));
    await document.fonts.ready;
    if (faces.every(group => group.length && group.every(face => face.status === 'loaded'))) {
      await import('./prose-spacing.js?v=c78f4c0b34e4');
    }
  } catch {
    // A failed font must not apply spacing measured in the fallback face.
  }
}
