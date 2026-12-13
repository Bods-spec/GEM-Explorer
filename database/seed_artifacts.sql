-- Complete catalogue seed: first three records, then the original 17.
-- Run on a fresh database AFTER schema.sql. Existing records are preserved.
BEGIN;
INSERT INTO public.artifacts
(section_id,title_en,title_ar,era,source_url,image_url,image_credit,is_published)
SELECT s.id,v.title_en,v.title_ar,v.era,'https://gem.eg/en/collection/',
       '/assets/brand-mark.svg','GEM Explorer placeholder - not an artifact photo',true
FROM (VALUES
 ('grand-hall','Colossal Statue of Ramesses II','تمثال الملك رمسيس الثاني الضخم','New Kingdom'),
 ('tutankhamun-galleries','Gold Mask of Tutankhamun','القناع الذهبي لتوت عنخ آمون','New Kingdom'),
 ('khufu-boats','Khufu Solar Boat','مركب الشمس للملك خوفو','Old Kingdom')
) AS v(slug,title_en,title_ar,era)
JOIN public.museum_sections s ON s.slug=v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.artifacts a WHERE a.title_en=v.title_en);
COMMIT;

-- GEM Explorer: add 17 catalogue records to the existing three.
-- Existing artifact IDs, favorites and image paths are preserved.
-- The local brand mark is a temporary placeholder, not a photograph.
BEGIN;

INSERT INTO public.museum_sections (slug, title_en, title_ar, source_url)
VALUES ('hanging-obelisk', 'Hanging Obelisk', 'المسلة المعلقة', 'https://gem.eg/en/collection/')
ON CONFLICT (slug) DO NOTHING;

WITH new_artifacts (slug, title_en, title_ar, era, description_en, description_ar, source_url) AS (
  VALUES
  ('hanging-obelisk', 'Hanging Obelisk of Ramesses II', 'المسلة المعلقة للملك رمسيس الثاني', 'New Kingdom',
   'An obelisk of Ramesses II raised above its base at the museum entrance.', 'مسلة للملك رمسيس الثاني ترتفع فوق قاعدتها عند مدخل المتحف.', 'https://gem.eg/en/whats-on/news/grand-egyptian-museum-announces-trial-operations-of-main-galleries/'),
  ('grand-hall', 'Victory Column of King Merneptah', 'عمود النصر للملك مرنبتاح', 'New Kingdom',
   'A royal monument with inscriptions commemorating a military victory.', 'أثر ملكي يحمل نقوشًا تخلد انتصارًا عسكريًا للملك مرنبتاح.', 'https://gem.eg/en/collection/artefacts/column-of-king-merenptah'),
  ('grand-hall', 'Statues of King Senusret I', 'تماثيل الملك سنوسرت الأول', 'Middle Kingdom',
   'A group of seated royal statues discovered at the funerary temple of Senusret I at El-Lisht.', 'مجموعة تماثيل ملكية جالسة اكتُشفت في المعبد الجنائزي لسنوسرت الأول في اللشت.', 'https://gem.eg/en/collection/artefacts/seated-statue-of-senwosert-i'),
  ('grand-stairs', 'Statue of Queen Hatshepsut', 'تمثال الملكة حتشبسوت', 'New Kingdom',
   'A royal sculpture of Hatshepsut, a ruler of the Eighteenth Dynasty.', 'تمثال ملكي لحتشبسوت، إحدى حكام الأسرة الثامنة عشرة.', 'https://gem.eg/en/collection/artefacts/statue-of-queen-hatshepsut'),
  ('grand-stairs', 'Seated Statue of Thutmose III', 'تمثال الملك تحتمس الثالث الجالس', 'New Kingdom',
   'A granite sculpture depicting Thutmose III seated on a throne.', 'تمثال من الجرانيت يصور تحتمس الثالث جالسًا على العرش.', 'https://gem.eg/en/collection/artefacts/seated-statue-of-thutmose-iii'),
  ('grand-hall', 'Colossal Ptolemaic King and Queen', 'تمثالا ملك وملكة من العصر البطلمي', 'Ptolemaic Period',
   'Two monumental royal sculptures displayed in the Grand Hall.', 'تمثالان ملكيان ضخمان معروضان في البهو العظيم.', 'https://gem.eg/en/whats-on/news/grand-egyptian-museum-announces-trial-operations-of-main-galleries/'),
  ('grand-stairs', 'Triad of Ptah, Ramesses II, and Sekhmet', 'ثالوث بتاح ورمسيس الثاني وسخمت', 'New Kingdom',
   'A red granite group depicting Ramesses II with Ptah and Sekhmet.', 'مجموعة نحتية من الجرانيت الأحمر تصور رمسيس الثاني مع بتاح وسخمت.', 'https://gem.eg/en/collection/artefacts/statue-of-god-ptah-king-ramesses-ii-and-sekhmet'),
  ('tutankhamun-galleries', 'Innermost Solid Gold Coffin of Tutankhamun', 'التابوت الذهبي الداخلي لتوت عنخ آمون', 'New Kingdom',
   'The innermost of the three royal coffins from the burial of Tutankhamun.', 'التابوت الأعمق من بين التوابيت الملكية الثلاثة الخاصة بدفن توت عنخ آمون.', 'https://egymonuments.gov.eg/news/gilded-coffin-of-king-tutankhamun/'),
  ('tutankhamun-galleries', 'Golden Throne of Tutankhamun', 'العرش الذهبي لتوت عنخ آمون', 'New Kingdom',
   'A richly decorated royal chair recovered from the tomb of Tutankhamun.', 'كرسي ملكي غني بالزخارف عُثر عليه في مقبرة توت عنخ آمون.', 'https://gem.eg/en/collection/artefacts/golden-throne'),
  ('tutankhamun-galleries', 'Canopic Shrine of Tutankhamun', 'مقصورة الأواني الكانوبية لتوت عنخ آمون', 'New Kingdom',
   'A gilded wooden shrine that protected the equipment used to preserve the king''s internal organs.', 'مقصورة خشبية مذهبة لحماية الأدوات المخصصة لحفظ أحشاء الملك.', 'https://gem.eg/en/collection/artefacts/canopic-shrine-on-a-sledge'),
  ('tutankhamun-galleries', 'Chariots of Tutankhamun', 'عجلات توت عنخ آمون الحربية', 'New Kingdom',
   'Chariots from the royal funerary collection, conserved for display at GEM.', 'عجلات من المجموعة الجنائزية الملكية خضعت لأعمال الحفظ استعدادًا للعرض في المتحف.', 'https://gem.eg/research/conservation-centre/technical-projects/'),
  ('tutankhamun-galleries', 'Anubis Shrine of Tutankhamun', 'مقصورة أنوبيس لتوت عنخ آمون', 'New Kingdom',
   'A funerary chest topped with a figure of Anubis.', 'صندوق جنائزي يعلوه تمثال للإله أنوبيس.', 'https://gem.eg/en/collection/artefacts/anubis-on-a-chest'),
  -- Five substitutions for original entries with unconfirmed GEM location or identity.
  ('main-galleries', 'Statue of Ishetji', 'تمثال إشتجي', 'Old Kingdom',
   'A statue of an official of the Old Kingdom.', 'تمثال لأحد كبار المسؤولين في عصر الدولة القديمة.', 'https://gem.eg/en/collection/artefacts/statue-of-ishetji'),
  ('main-galleries', 'Group Statue of Kai and Family', 'تمثال جماعي لكاي وأسرته', 'Old Kingdom',
   'A family sculpture discovered at the Giza necropolis.', 'تمثال عائلي اكتُشف في جبانة الجيزة.', 'https://gem.eg/en/collection/artefacts/group-statue-of-kai-and-family'),
  ('grand-stairs', 'Pyramidion of an Obelisk of Queen Hatshepsut', 'قمة مسلة الملكة حتشبسوت', 'New Kingdom',
   'A granite obelisk tip originating from the Karnak temple complex.', 'قمة مسلة من الجرانيت تعود إلى مجمع معابد الكرنك.', 'https://gem.eg/en/collection/artefacts/pyramidion-of-an-obelisk-of-queen-hatshepsut'),
  ('main-galleries', 'Statue of the Royal Scribe Rahotep', 'تمثال الكاتب الملكي رع حوتب', 'Old Kingdom',
   'A statue of a royal scribe of the Fifth Dynasty associated with a tomb at Saqqara.', 'تمثال لكاتب ملكي من الأسرة الخامسة يرتبط بمقبرة في سقارة.', 'https://gem.eg/en/collection/artefacts/statue-of-the-royal-scribe-rahotep'),
  ('main-galleries', 'Collar Necklace (Treasure of Tod)', 'قلادة من كنز الطود', 'Middle Kingdom',
   'A necklace from the Treasure of Tod collection.', 'قلادة من مجموعة كنز الطود.', 'https://gem.eg/en/collection/artefacts/collar-necklace-treasure-of-tod')
)
INSERT INTO public.artifacts
(section_id, title_en, title_ar, era, description_en, description_ar, image_url, image_credit, source_url, is_published)
SELECT s.id, v.title_en, v.title_ar, v.era, v.description_en, v.description_ar,
       '/assets/brand-mark.svg', 'GEM Explorer placeholder - not an artifact photo', v.source_url, true
FROM new_artifacts v
JOIN public.museum_sections s ON s.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.artifacts a WHERE a.title_en = v.title_en);

COMMIT;

SELECT count(*) AS published_artifacts FROM public.artifacts WHERE is_published = true;
