-- ============================================================
-- ThaiMoim - 003_seed.sql
-- 초기 데이터 (지역, 카테고리, 앱 설정, 약관)
-- ============================================================

-- ============================================================
-- 태국 지역
-- ============================================================
INSERT INTO regions (name_th, name_en, name_ko, sort_order) VALUES
  ('กรุงเทพมหานคร', 'Bangkok', '방콕', 1),
  ('เชียงใหม่', 'Chiang Mai', '치앙마이', 2),
  ('พัทยา', 'Pattaya', '파타야', 3),
  ('ภูเก็ต', 'Phuket', '푸켓', 4),
  ('นนทบุรี', 'Nonthaburi', '논타부리', 5),
  ('สมุทรปราการ', 'Samut Prakan', '사뭇프라깐', 6),
  ('ขอนแก่น', 'Khon Kaen', '콘깬', 7),
  ('เชียงราย', 'Chiang Rai', '치앙라이', 8),
  ('หัวหิน', 'Hua Hin', '후아힌', 9),
  ('อื่นๆ', 'Other', '기타 지역', 10);

-- ============================================================
-- 모임 카테고리
-- ============================================================
INSERT INTO group_categories (slug, name_th, name_en, name_ko, icon_name, sort_order) VALUES
  ('food_cafe',     'อาหาร/คาเฟ่',       'Food & Cafe',         '맛집/카페',     'utensils',       1),
  ('sport_running', 'กีฬา/วิ่ง/ฟิตเนส', 'Sport & Running',     '운동/러닝/헬스', 'dumbbell',       2),
  ('golf',          'กอล์ฟ',              'Golf',                '골프',          'golf',            3),
  ('language',      'แลกเปลี่ยนภาษา',    'Language Exchange',   '언어교환',      'languages',      4),
  ('travel',        'ท่องเที่ยว/ทริป',   'Travel & Trip',       '여행/근교투어', 'map-pin',        5),
  ('kpop_korean',   'K-pop/วัฒนธรรมเกาหลี', 'K-pop & Korean Culture', 'K-pop/한국문화', 'music',    6),
  ('hobby',         'งานอดิเรก',          'Hobby',               '취미',          'palette',        7),
  ('study',         'อ่านหนังสือ/เรียน',  'Study',               '스터디',        'book-open',      8),
  ('selfdev',       'พัฒนาตัวเอง',       'Self Development',    '자기계발',      'trending-up',    9),
  ('book',          'อ่านหนังสือ',        'Book Club',           '독서',          'book',           10),
  ('movie_show',    'หนัง/การแสดง',      'Movie & Show',        '영화/공연',     'film',           11),
  ('game',          'เกม',               'Game',                '게임',          'gamepad-2',      12),
  ('pet',           'สัตว์เลี้ยง',       'Pet',                 '반려동물',      'heart',          13),
  ('photo_video',   'ถ่ายภาพ/วิดีโอ',    'Photo & Video',       '사진/영상',     'camera',         14),
  ('business',      'ธุรกิจ/สตาร์ทอัพ',  'Business & Startup',  '창업/비즈니스', 'briefcase',      15),
  ('free',          'ทั่วไป',             'General',             '자유모임',      'users',          16);

-- ============================================================
-- 앱 설정값
-- ============================================================
INSERT INTO app_settings (key, value, description) VALUES
  -- 모임 생성 권한 정책: 'host_only' = 방식B, 'all_users' = 방식A
  ('group_creation_policy', 'host_only',    '모임 생성 권한 정책 (host_only / all_users)'),
  -- 채팅방 유지 여부 (모임 종료 후)
  ('chat_keep_after_end',   'true',         '모임 종료 후 채팅방 유지 여부'),
  -- 이미지 업로드 최대 용량 (MB)
  ('max_image_size_mb',     '10',           '이미지 업로드 최대 용량 (MB)'),
  -- 게시물당 이미지 최대 수량
  ('max_images_per_post',   '10',           '게시물당 이미지 최대 수'),
  -- 쪽지 가능 조건: 'same_group' = 같은 모임 참여자끼리만
  ('dm_policy',             'same_group',   '쪽지 발송 조건 (same_group)'),
  -- 앱 최소 버전
  ('min_app_version_ios',   '1.0.0',        'iOS 최소 지원 버전'),
  ('min_app_version_android','1.0.0',       'Android 최소 지원 버전'),
  -- 점검 모드
  ('maintenance_mode',      'false',        '점검 모드 활성화 여부'),
  ('maintenance_message_th','ระบบอยู่ในช่วงปรับปรุง กรุณารอสักครู่', '태국어 점검 메시지'),
  ('maintenance_message_en','System is under maintenance. Please wait.', '영어 점검 메시지'),
  -- 신규 가입 환영 메시지
  ('welcome_bonus_enabled', 'false',        '신규 가입 보너스 활성화');

-- ============================================================
-- 약관 초기 버전 (빈 내용, 실제 약관은 관리자 페이지에서 등록)
-- ============================================================
INSERT INTO terms_versions (type, version, content_th, content_en, content_ko, is_active, published_at) VALUES
  ('terms_of_service',      '1.0', 'ข้อกำหนดการใช้บริการ ThaiMoim เวอร์ชัน 1.0', 'ThaiMoim Terms of Service v1.0', 'ThaiMoim 이용약관 v1.0', true, now()),
  ('privacy_policy',        '1.0', 'นโยบายความเป็นส่วนตัว ThaiMoim เวอร์ชัน 1.0', 'ThaiMoim Privacy Policy v1.0', 'ThaiMoim 개인정보처리방침 v1.0', true, now()),
  ('community_guidelines',  '1.0', 'แนวทางชุมชน ThaiMoim เวอร์ชัน 1.0', 'ThaiMoim Community Guidelines v1.0', 'ThaiMoim 커뮤니티 가이드라인 v1.0', true, now());
