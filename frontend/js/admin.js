'use strict';
(() => {
  // Use the same PUBLIC configuration as frontend/js/auth.js. Never use sb_secret_.
  const SUPABASE_URL = 'https://soyijwicfymzbvsbarpt.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_cEIqkZu63Mqzr-6VjDyubg_4NnSSpwA';
  const $ = id => document.getElementById(id);
  const dashboard = $('dashboard');
  const refresh = $('refresh');
  const login = $('login');
  let client;
  function hideData() {
    dashboard.hidden = true;
    $('identity').textContent = '';
    for (const name of ['artifacts','users','bookings','favorites']) $(name).textContent = '—';
  }
  async function load() {
    hideData(); login.hidden = true; refresh.disabled = true;
    $('status').textContent = 'Checking administrator access…';
    try {
      const {data, error} = await client.auth.getSession();
      if (error || !data.session) {
        $('status').textContent = 'Sign in to continue (401).'; login.hidden = false; return;
      }
      const response = await fetch('/api/admin/stats', {
        headers: {Authorization: `Bearer ${data.session.access_token}`}, cache:'no-store'
      });
      if (response.status === 401) { $('status').textContent = 'Session not authorized (401). Please sign in again.'; login.hidden = false; return; }
      if (response.status === 403) { $('status').textContent = 'Access denied (403). Administrator permission required.'; return; }
      if (!response.ok) { $('status').textContent = `Could not load statistics (HTTP ${response.status}).`; return; }
      const result = await response.json();
      if (!result.success || !result.stats) throw new Error('Invalid response');
      for (const name of ['artifacts','users','bookings','favorites']) {
        if (!Number.isSafeInteger(result.stats[name]) || result.stats[name] < 0) throw new Error('Invalid count');
      }
      for (const name of ['artifacts','users','bookings','favorites']) $(name).textContent = result.stats[name].toLocaleString('en');
      $('status').textContent = 'Administrator access granted (200).';
      $('identity').textContent = data.session.user.email || '';
      $('updated').textContent = 'Updated: ' + new Date().toLocaleTimeString();
      dashboard.hidden = false;
    } catch (_) {
      hideData(); $('status').textContent = 'Could not connect to the administration API. Check the server and try again.';
    } finally { refresh.disabled = false; }
  }
  if (!window.supabase || !SUPABASE_KEY.startsWith('sb_publishable_')) {
    $('status').textContent = 'Setup required: check the Supabase library and publishable key in js/admin.js.'; return;
  }
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  refresh.hidden = false; refresh.addEventListener('click', load);
  client.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT') { hideData(); $('status').textContent = 'Signed out. Sign in to continue.'; login.hidden = false; } });
  load();
})();
