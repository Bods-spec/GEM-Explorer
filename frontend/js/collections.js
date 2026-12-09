(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const searchInput = $('search-input');
  const eraSelect = $('era-select');
  const sectionSelect = $('section-select');
  const resetBtn = $('reset-filters');
  const emptyResetBtn = $('empty-reset-btn');
  const retryBtn = $('retry-btn');
  const grid = $('artifacts-grid');
  const resultsCount = $('results-count');

  const stateLoading = $('state-loading');
  const stateError = $('state-error');
  const stateEmpty = $('state-empty');

  let sectionsMap = new Map();
  let currentLang = localStorage.getItem('gem_lang') || 'en';
  let debounceTimer = null;

  const I18N = {
    en: {
      navHome: 'Home',
      navCollection: 'Collections',
      aiGuide: '✦ AI Guide',
      eyebrow: 'VERIFIED MUSEUM ARCHIVE',
      headingA: 'Explore the',
      headingB: 'Collections.',
      lead: 'Search and filter verified ancient Egyptian treasures across museum galleries and historical eras.',
      searchLabel: 'Search by artifact name',
      eraLabel: 'Historical Era',
      allEras: 'All Eras',
      sectionLabel: 'Museum Section',
      allSections: 'All Sections',
      resetBtn: 'Reset',
      loadingMsg: 'Loading verified artifacts from the museum archive...',
      errorMsg: 'Could not connect to the museum server. Please check that the backend is running.',
      retryBtn: 'Try Again',
      emptyMsg: 'No artifacts matched your search or filter criteria.',
      clearFilters: 'Clear Filters',
      viewDetails: 'View Details',
      toggleText: 'عربي'
    },
    ar: {
      navHome: 'الرئيسية',
      navCollection: 'المقتنيات',
      aiGuide: '✦ المرشد الذكي',
      eyebrow: 'أرشيف المتحف الموثق',
      headingA: 'استكشف',
      headingB: 'المقتنيات الأثرية.',
      lead: 'ابحث وصفِّ الكنوز المصرية القديمة الموثقة حسب القاعات المتحفية والعصور التاريخية.',
      searchLabel: 'ابحث باسم القطعة الأثرية',
      eraLabel: 'العصر التاريخي',
      allEras: 'كل العصور',
      sectionLabel: 'قسم المتحف',
      allSections: 'كل الأقسام',
      resetBtn: 'إعادة ضبط',
      loadingMsg: 'جاري تحميل القطع الأثرية الموثقة...',
      errorMsg: 'تعذر الاتصال بالسيرفر. تأكد من تشغيل الباك إند محلياً.',
      retryBtn: 'إعادة المحاولة',
      emptyMsg: 'لا توجد قطع أثرية تطابق بحثك أو الفلاتر المختارة.',
      clearFilters: 'مسح الفلاتر',
      viewDetails: 'عرض التفاصيل',
      toggleText: 'EN'
    }
  };

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('gem_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const dict = I18N[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
    $('lang-toggle').textContent = dict.toggleText;
  }

  function showState(state) {
    stateLoading.hidden = state !== 'loading';
    stateError.hidden = state !== 'error';
    stateEmpty.hidden = state !== 'empty';
    grid.hidden = state !== 'ready';
  }

  async function loadSections() {
    try {
      const res = await fetch('/api/sections');
      if (!res.ok) return;
      const json = await res.json();
      const sections = json.data || [];
      sections.forEach((sec) => {
        sectionsMap.set(sec.id, sec);
        const opt = document.createElement('option');
        opt.value = sec.id;
        opt.textContent = `${sec.title_en} — ${sec.title_ar}`;
        sectionSelect.appendChild(opt);
      });
    } catch (_) {
      // Non-blocking if sections fail
    }
  }

  function renderArtifacts(items) {
    grid.innerHTML = '';
    if (!items.length) {
      resultsCount.textContent = currentLang === 'ar' ? '0 قطعة' : '0 artifacts found';
      showState('empty');
      return;
    }

    resultsCount.textContent =
      currentLang === 'ar'
        ? `عرض ${items.length} قطعة أثرية موثقة`
        : `Showing ${items.length} verified artifact${items.length === 1 ? '' : 's'}`;

    const dict = I18N[currentLang];
    items.forEach((item) => {
      const sec = sectionsMap.get(item.section_id);
      const secName = sec ? (currentLang === 'ar' ? sec.title_ar : sec.title_en) : '';

      const card = document.createElement('a');
      card.className = 'enc-card';
      card.href = `artifact.html?id=${encodeURIComponent(item.id)}`;

      const media = document.createElement('div');
      media.className = 'enc-card__media';

      const img = document.createElement('img');
      img.src = item.image_url || 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Grand_Egyptian_Museum_Facade.jpg/800px-Grand_Egyptian_Museum_Facade.jpg';
      img.alt = item.title_en;
      img.loading = 'lazy';
      media.appendChild(img);

      if (item.era) {
        const badge = document.createElement('span');
        badge.className = 'enc-card__badge';
        badge.textContent = item.era;
        media.appendChild(badge);
      }

      const body = document.createElement('div');
      body.className = 'enc-card__body';

      if (secName) {
        const secEl = document.createElement('span');
        secEl.className = 'enc-card__section';
        secEl.textContent = secName;
        body.appendChild(secEl);
      }

      const titleEn = document.createElement('h2');
      titleEn.className = 'enc-card__title';
      titleEn.textContent = item.title_en;

      const titleAr = document.createElement('p');
      titleAr.className = 'enc-card__title-ar';
      titleAr.textContent = item.title_ar;

      const cta = document.createElement('div');
      cta.className = 'enc-card__cta';
      cta.innerHTML = `<span>${dict.viewDetails}</span><span aria-hidden="true">↗</span>`;

      body.append(titleEn, titleAr, cta);
      card.append(media, body);
      grid.appendChild(card);
    });

    showState('ready');
  }

  async function fetchArtifacts() {
    showState('loading');
    resultsCount.textContent = '';

    const params = new URLSearchParams({ limit: '50' });
    const q = searchInput.value.trim();
    const era = eraSelect.value;
    const sectionId = sectionSelect.value;

    if (q) params.set('q', q);
    if (era) params.set('era', era);
    if (sectionId) params.set('section_id', sectionId);

    try {
      const response = await fetch(`/api/artifacts?${params.toString()}`);
      if (!response.ok) throw new Error('API_ERROR');
      const json = await response.json();
      renderArtifacts(json.data || []);
    } catch (err) {
      showState('error');
    }
  }

  function resetAll() {
    searchInput.value = '';
    eraSelect.value = '';
    sectionSelect.value = '';
    fetchArtifacts();
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(fetchArtifacts, 300);
  });

  eraSelect.addEventListener('change', fetchArtifacts);
  sectionSelect.addEventListener('change', fetchArtifacts);
  resetBtn.addEventListener('click', resetAll);
  emptyResetBtn.addEventListener('click', resetAll);
  retryBtn.addEventListener('click', fetchArtifacts);

  $('lang-toggle').addEventListener('click', () => {
    applyLanguage(currentLang === 'en' ? 'ar' : 'en');
    fetchArtifacts();
  });

  (async function init() {
    applyLanguage(currentLang);
    await loadSections();
    await fetchArtifacts();
  })();
})();