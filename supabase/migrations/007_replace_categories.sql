UPDATE group_categories SET name_ko='아웃도어',  slug='outdoor'        WHERE sort_order=1;
UPDATE group_categories SET name_ko='피트니스',  slug='fitness'        WHERE sort_order=2;
UPDATE group_categories SET name_ko='뷰티',      slug='beauty'         WHERE sort_order=3;
UPDATE group_categories SET name_ko='공예/DIY',  slug='craft_diy'      WHERE sort_order=4;
UPDATE group_categories SET name_ko='스포츠',    slug='sports'         WHERE sort_order=5;
UPDATE group_categories SET name_ko='베이킹',    slug='baking'         WHERE sort_order=6;
UPDATE group_categories SET name_ko='문화예술',  slug='culture_art'    WHERE sort_order=7;
UPDATE group_categories SET name_ko='온라인',    slug='online'         WHERE sort_order=8;
UPDATE group_categories SET name_ko='자기계발',  slug='selfdev'        WHERE sort_order=9;
UPDATE group_categories SET name_ko='모임',      slug='meetup'         WHERE sort_order=10;
UPDATE group_categories SET name_ko='스토어',    slug='store'          WHERE sort_order=11;
UPDATE group_categories SET name_ko='심리/상담', slug='counseling'     WHERE sort_order=12;
UPDATE group_categories SET name_ko='수상레포츠',slug='water_sports'   WHERE sort_order=13;
UPDATE group_categories SET name_ko='음료',      slug='drinks'         WHERE sort_order=14;
UPDATE group_categories SET name_ko='요리',      slug='cooking'        WHERE sort_order=15;
UPDATE group_categories SET name_ko='국내여행',  slug='local_travel'   WHERE sort_order=16;

INSERT INTO group_categories (slug, name_th, name_en, name_ko, icon_name, sort_order)
VALUES ('overseas_travel', 'ท่องเที่ยวต่างประเทศ', 'Overseas Travel', '해외여행', 'airplane', 17)
ON CONFLICT (slug) DO UPDATE SET name_ko='해외여행', sort_order=17;
