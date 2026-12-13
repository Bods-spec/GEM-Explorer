(() => {
  const syncLabels = () => {
    const ar = document.documentElement.lang === 'ar';
    document.querySelectorAll('[data-final-en]').forEach(a => { a.textContent = ar ? a.dataset.finalAr : a.dataset.finalEn; });
  };
  syncLabels();
  new MutationObserver(syncLabels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  // Only these pages lack an existing mobile-menu handler.
  if (['/collections.html','/artifact.html','/profile.html'].includes(location.pathname)) {
    const header=document.querySelector('.site-header'), button=document.getElementById('menu-toggle');
    if(header && button) {
      const setOpen = open => { header.classList.toggle('is-menu-open',open); button.setAttribute('aria-expanded',String(open)); };
      button.addEventListener('click',()=>setOpen(!header.classList.contains('is-menu-open')));
      header.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>setOpen(false)));
      document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false);});
    }
  }
  const admin=document.getElementById('gem-admin-link');
  if(admin && typeof supabaseClient !== 'undefined') {
    (async()=>{
      try {
        const {data,error}=await supabaseClient.auth.getSession();
        if(error || !data.session) return;
        const res=await fetch('/api/admin/stats',{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store'});
        if(res.ok) admin.hidden=false;
      } catch (_) { /* keep link hidden; backend remains authoritative */ }
    })();
  }
})();
