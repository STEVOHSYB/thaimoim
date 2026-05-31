-- 기존 지역 삭제 후 6개 권역으로 교체
TRUNCATE TABLE regions RESTART IDENTITY CASCADE;

INSERT INTO regions (name_th, name_en, name_ko, sort_order) VALUES
  ('ภาคกลาง',     'Central',   '중부',   1),
  ('ภาคเหนือ',    'Northern',  '북부',   2),
  ('ภาคอีสาน',   'Northeast', '동북부', 3),
  ('ภาคตะวันออก', 'Eastern',   '동부',   4),
  ('ภาคตะวันตก',  'Western',   '서부',   5),
  ('ภาคใต้',      'Southern',  '남부',   6);
