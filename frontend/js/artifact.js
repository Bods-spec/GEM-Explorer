(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let currentLang = localStorage.getItem('gem_lang') || 'en';

  const I18N = {
    en: {
      navHome: 'Home',
      navCollection: 'Collections',
      aiGuide: '✦ AI Guide',
      backToCollections: 'Back to Collections',
      loadingArtifact: 'Loading artifact record...',
      notFoundTitle: 'Artifact Not Found',
      notFoundDesc: 'The requested artifact ID does not exist or has not been published yet.',
      browseAll: 'Browse All Artifacts',
      sourceLabel: 'Verified Historical Source',
      viewSource: 'View Official Source Reference',
      toggleText: 'عربي'
    },
    ar: {
      navHome: 'الرئيسية',
      navCollection: 'المقتنيات',
      aiGuide: '✦ المرشد الذكي',
      backToCollections: 'العودة إلى المقتنيات',
      loadingArtifact: 'جاري تحميل بيانات القطعة الأثرية...',
      notFoundTitle: 'القطعة الأثرية غير موجودة',
      notFoundDesc: 'رقم القطعة المطلوب غير موجود أو لم يتم نشره بعد.',
      browseAll: 'تصفح كل المقتنيات',
      sourceLabel: 'المصدر التاريخي الموثق',
      viewSource: 'عرض مرجع المصدر الرسمي',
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

  async function loadArtifact() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    if (!id || !/^[1-9]\d*$/.test(id)) {
      $('detail-loading').hidden = true;
      $('detail-not-found').hidden = false;
      return;
    }

    try {
      const [artRes, secRes] = await Promise.all([
        fetch(`/api/artifacts/${encodeURIComponent(id)}`),
        fetch('/api/sections').catch(() => null)
      ]);

      if (!artRes.ok) {
        $('detail-loading').hidden = true;
        $('detail-not-found').hidden = false;
        return;
      }

      const artJson = await artRes.json();
      const item = artJson.data;

      let sectionName = '';
      if (secRes && secRes.ok && item.section_id) {
        const secJson = await secRes.json();
        const found = (secJson.data || []).find((s) => s.id === item.section_id);
        if (found) sectionName = `${found.title_en} · ${found.title_ar}`;
      }

      document.title = `${item.title_en} | GEM Explorer`;
      $('art-image').src = item.image_url || 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Grand_Egyptian_Museum_Facade.jpg/1280px-Grand_Egyptian_Museum_Facade.jpg';
      $('art-image').alt = item.title_en;
      $('art-credit').textContent = item.image_credit ? `Image Credit: ${item.image_credit}` : '';

      $('art-era').textContent = item.era || 'Ancient Egypt';
      $('art-era').hidden = !item.era;

      $('art-section').textContent = sectionName;
      $('art-section').hidden = !sectionName;

      $('art-title').textContent = item.title_en;
      $('art-subtitle').textContent = item.title_ar;
      $('art-desc-primary').textContent = item.description_en || '';
      $('art-desc-secondary').textContent = item.description_ar || '';
      $('art-desc-secondary').hidden = !item.description_ar;

      const sourceLink = $('art-source');
      if (item.source_url) {
        sourceLink.href = item.source_url;
      } else {
        sourceLink.parentElement.hidden = true;
      }

      $('detail-loading').hidden = true;
      $('detail-content').hidden = false;
    } catch (_) {
      $('detail-loading').hidden = true;
      $('detail-not-found').hidden = false;
    }
  }

  $('lang-toggle').addEventListener('click', () => {
    applyLanguage(currentLang === 'en' ? 'ar' : 'en');
  });

  applyLanguage(currentLang);
  loadArtifact();
})();