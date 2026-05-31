CREATE TABLE IF NOT EXISTS notices (
  id          bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title       text NOT NULL,
  body        text,
  image_url   text,
  link_url    text,
  is_active   boolean NOT NULL DEFAULT true,
  starts_at   timestamptz,
  ends_at     timestamptz,
  sort_order  int NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

-- 누구나 읽기 가능
CREATE POLICY "notices_public_read" ON notices
  FOR SELECT USING (is_active = true AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at >= now()));

-- 관리자만 쓰기
CREATE POLICY "notices_admin_write" ON notices
  FOR ALL USING (is_admin());

-- 샘플 공지
INSERT INTO notices (title, body, sort_order) VALUES
  ('🎉 ThaiMoim 오픈!', '태국 최초 한국인 소모임 앱 ThaiMoim이 오픈했습니다. 많은 참여 부탁드려요!', 1),
  ('📢 호스트 모집 중', '모임을 직접 만들고 싶으신 분은 호스트 신청을 해보세요.', 2);
