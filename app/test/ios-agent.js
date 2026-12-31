// Runs in every page of a test build on the iPhone: asks the test on this computer for the next step, does it, and answers.
(() => {
  const S = 'http://localhost:8787/_t/'; const nap = (ms) => new Promise((r) => { setTimeout(r, ms); }); let left = false; addEventListener('pagehide', () => { left = true; });
  const tell = (a) => fetch(`${S}answer`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(a) }).catch(() => {});
  (async () => {
    while (!left) {
      let job = null; try { job = await (await fetch(`${S}next`)).json(); } catch { await nap(500); } if (!job) continue;
      if (job.name === 'open') { await tell({ id: job.id, value: true }); const to = new URL(job.args[0], location.href); if (to.pathname + to.search === location.pathname + location.search) { location.hash = to.hash; location.reload(); } else location.assign(to.href); return; }
      try { await tell({ id: job.id, value: (await globalThis.T[job.name](...job.args)) ?? null }); } catch (e) { await tell({ id: job.id, error: String(e?.message ?? e) }); }
    }
  })();
})();
