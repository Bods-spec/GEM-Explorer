-- OPTIONAL: run only for local images you have permission to use and that exist in frontend/assets/artifacts.
-- Credits reproduced from earlier project setup; confirm against original file pages before redistribution.
BEGIN;
UPDATE public.artifacts SET image_url='/assets/artifacts/tutankhamun.jpg', image_credit='Thomas Clouet / Wikimedia Commons / CC BY-SA 4.0' WHERE title_en='Gold Mask of Tutankhamun';
UPDATE public.artifacts SET image_url='/assets/artifacts/ramesses.jpg', image_credit='Slyronit / Wikimedia Commons / CC BY-SA 4.0' WHERE title_en='Colossal Statue of Ramesses II';
UPDATE public.artifacts SET image_url='/assets/artifacts/khufu.jpg', image_credit='Matthäus Wander / Wikimedia Commons / CC0 1.0' WHERE title_en='Khufu Solar Boat';
UPDATE public.artifacts SET image_url='/assets/artifacts/obelisk.jpg', image_credit='Slyronit / Wikimedia Commons / CC BY-SA 4.0' WHERE title_en='Hanging Obelisk of Ramesses II';
UPDATE public.artifacts SET image_url='/assets/artifacts/throne.jpg', image_credit='Djehouty / Wikimedia Commons / CC BY-SA 4.0' WHERE title_en='Golden Throne of Tutankhamun';
UPDATE public.artifacts SET image_url='/assets/artifacts/canopic.jpg', image_credit='Richard Mortel / Wikimedia Commons / CC BY 2.0' WHERE title_en='Canopic Shrine of Tutankhamun';
UPDATE public.artifacts SET image_url='/assets/artifacts/chariot.jpg', image_credit='Gary Todd / Wikimedia Commons / CC0 1.0' WHERE title_en='Chariots of Tutankhamun';
UPDATE public.artifacts SET image_url='/assets/artifacts/anubis.jpg', image_credit='Marie Therese Hebert & Jean Robert Thibault / Wikimedia Commons / CC BY-SA 2.0' WHERE title_en='Anubis Shrine of Tutankhamun';
UPDATE public.artifacts SET image_url='/assets/artifacts/triad.jpg', image_credit='Daniel Mayer; derivative by JMCC1 / Wikimedia Commons / CC BY-SA 3.0' WHERE title_en='Triad of Ptah, Ramesses II, and Sekhmet';
COMMIT;
