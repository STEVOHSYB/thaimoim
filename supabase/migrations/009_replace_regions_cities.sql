-- 6개 권역 → 9개 도시로 교체
TRUNCATE TABLE regions RESTART IDENTITY CASCADE;

INSERT INTO regions (name_th, name_en, name_ko, sort_order) VALUES
  ('กรุงเทพมหานคร', 'Bangkok',     '방콕',   1),
  ('เชียงใหม่',     'Chiang Mai',  '치앙마이', 2),
  ('พัทยา',         'Pattaya',     '파타야',  3),
  ('ภูเก็ต',        'Phuket',      '푸켓',   4),
  ('หัวหิน',        'Hua Hin',     '후아힌',  5),
  ('เกาะสมุย',      'Koh Samui',   '코사무이', 6),
  ('กระบี่',        'Krabi',       '끄라비',  7),
  ('หาดใหญ่',       'Hat Yai',     '핫야이',  8),
  ('อื่นๆ',         'Other',       '기타',   9);
