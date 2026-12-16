(() => {
  const root = document.documentElement;
  const key = new URLSearchParams(location.search).get('legal');
  if (root.dataset.legalFirstFrame === 'dialog') {
    if (['legal', 'privacy', 'risks'].includes(key)) root.dataset.legalPreparing = '';
    return;
  }
  try {
    const item = JSON.parse(sessionStorage.getItem('vladimir1:transfer'));
    if (item?.target === location.pathname && Date.now() - item.time < 30000 &&
        item.reading && !item.reading.atStart) root.dataset.legalPreparing = '';
  } catch {}
})();
