-- ============================================================
-- ThaiMoim - 001_schema.sql
-- 전체 테이블 스키마 정의
-- ============================================================

-- UUID 확장
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUM 타입 정의
-- ============================================================

CREATE TYPE lang_code AS ENUM ('th', 'en', 'ko');
CREATE TYPE gender_type AS ENUM ('male', 'female', 'other', 'prefer_not');
CREATE TYPE group_status AS ENUM ('recruiting', 'ongoing', 'ended');
CREATE TYPE join_type AS ENUM ('free', 'approval');
CREATE TYPE group_type AS ENUM ('one_time', 'regular');
CREATE TYPE meeting_type AS ENUM ('offline', 'online');
CREATE TYPE member_status AS ENUM ('pending', 'approved', 'rejected', 'left', 'banned');
CREATE TYPE member_role AS ENUM ('host', 'member');
CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE host_app_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE report_target AS ENUM ('user', 'group', 'photo_post', 'photo_comment', 'chat_message', 'dm_message', 'host');
CREATE TYPE report_reason AS ENUM ('abuse', 'sexual_harassment', 'fraud', 'spam', 'inappropriate_photo', 'privacy_leak', 'violence', 'hate_speech', 'illegal', 'other');
CREATE TYPE report_status AS ENUM ('received', 'reviewing', 'resolved', 'dismissed');
CREATE TYPE notification_type AS ENUM (
  'join_request', 'join_approved', 'join_rejected', 'waitlist_approved',
  'photo_comment', 'photo_like',
  'chat_message',
  'dm_request', 'dm_accepted', 'dm_message',
  'report_processed', 'host_approved', 'host_rejected',
  'announcement'
);
CREATE TYPE terms_type AS ENUM ('terms_of_service', 'privacy_policy', 'community_guidelines');
CREATE TYPE admin_role AS ENUM ('super_admin', 'admin', 'moderator');
CREATE TYPE action_type AS ENUM (
  'suspend_user', 'unsuspend_user',
  'approve_host', 'reject_host', 'revoke_host',
  'hide_group', 'close_group',
  'hide_post', 'delete_post',
  'hide_comment', 'delete_comment',
  'hide_chat_message', 'delete_chat_message',
  'resolve_report', 'dismiss_report'
);

-- ============================================================
-- 1. profiles (사용자 프로필)
-- ============================================================
CREATE TABLE profiles (
  id                uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname          text NOT NULL,
  avatar_url        text,
  bio               text,
  region_id         int,
  preferred_lang    lang_code NOT NULL DEFAULT 'th',
  gender            gender_type,
  birth_year        smallint,
  is_host           bool NOT NULL DEFAULT false,
  is_suspended      bool NOT NULL DEFAULT false,
  suspended_until   timestamptz,
  report_count      int NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,

  CONSTRAINT nickname_length CHECK (char_length(nickname) BETWEEN 2 AND 30)
);

-- ============================================================
-- 2. user_settings (사용자 설정)
-- ============================================================
CREATE TABLE user_settings (
  id                    uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notification_join     bool NOT NULL DEFAULT true,
  notification_chat     bool NOT NULL DEFAULT true,
  notification_dm       bool NOT NULL DEFAULT true,
  notification_like     bool NOT NULL DEFAULT true,
  notification_comment  bool NOT NULL DEFAULT true,
  notification_announce bool NOT NULL DEFAULT true,
  language              lang_code NOT NULL DEFAULT 'th',
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),

  UNIQUE(user_id)
);

-- ============================================================
-- 3. regions (태국 지역)
-- ============================================================
CREATE TABLE regions (
  id          serial PRIMARY KEY,
  name_th     text NOT NULL,
  name_en     text NOT NULL,
  name_ko     text NOT NULL,
  is_active   bool NOT NULL DEFAULT true,
  sort_order  smallint NOT NULL DEFAULT 0
);

-- ============================================================
-- 4. group_categories (모임 카테고리)
-- ============================================================
CREATE TABLE group_categories (
  id          serial PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  name_th     text NOT NULL,
  name_en     text NOT NULL,
  name_ko     text NOT NULL,
  icon_name   text,
  is_active   bool NOT NULL DEFAULT true,
  sort_order  smallint NOT NULL DEFAULT 0
);

-- profiles에 region FK 추가 (regions 생성 후)
ALTER TABLE profiles ADD CONSTRAINT profiles_region_fk
  FOREIGN KEY (region_id) REFERENCES regions(id);

-- ============================================================
-- 5. host_applications (호스트 신청)
-- ============================================================
CREATE TABLE host_applications (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  introduction  text NOT NULL,
  motivation    text NOT NULL,
  sns_url       text,
  status        host_app_status NOT NULL DEFAULT 'pending',
  reviewed_by   uuid REFERENCES profiles(id),
  reviewed_at   timestamptz,
  reject_reason text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. host_profiles (호스트 정보)
-- ============================================================
CREATE TABLE host_profiles (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  introduction    text,
  hosting_count   int NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. groups (모임)
-- ============================================================
CREATE TABLE groups (
  id                uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title             text NOT NULL,
  description       text NOT NULL,
  category_id       int NOT NULL REFERENCES group_categories(id),
  region_id         int NOT NULL REFERENCES regions(id),
  host_id           uuid NOT NULL REFERENCES profiles(id),
  cover_image_url   text,
  max_members       smallint NOT NULL DEFAULT 20,
  member_count      int NOT NULL DEFAULT 1,
  status            group_status NOT NULL DEFAULT 'recruiting',
  join_type         join_type NOT NULL DEFAULT 'approval',
  group_type        group_type NOT NULL DEFAULT 'one_time',
  meeting_type      meeting_type NOT NULL DEFAULT 'offline',
  is_paid           bool NOT NULL DEFAULT false,
  fee_amount        numeric(10,2),
  fee_currency      text DEFAULT 'THB',
  scheduled_at      timestamptz,
  location_name     text,
  location_address  text,
  is_public         bool NOT NULL DEFAULT true,
  is_hidden         bool NOT NULL DEFAULT false,
  view_count        int NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,

  CONSTRAINT title_length CHECK (char_length(title) BETWEEN 2 AND 100),
  CONSTRAINT max_members_range CHECK (max_members BETWEEN 2 AND 1000)
);

-- ============================================================
-- 8. group_members (모임 참여자)
-- ============================================================
CREATE TABLE group_members (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id    uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role        member_role NOT NULL DEFAULT 'member',
  status      member_status NOT NULL DEFAULT 'pending',
  joined_at   timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),

  UNIQUE(group_id, user_id)
);

-- ============================================================
-- 9. group_join_requests (모임 참가 신청)
-- ============================================================
CREATE TABLE group_join_requests (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id        uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message         text,
  status          request_status NOT NULL DEFAULT 'pending',
  processed_by    uuid REFERENCES profiles(id),
  processed_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),

  UNIQUE(group_id, user_id)
);

-- ============================================================
-- 10. group_photo_posts (모임 사진 피드 게시물)
-- ============================================================
CREATE TABLE group_photo_posts (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id      uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content       text,
  like_count    int NOT NULL DEFAULT 0,
  comment_count int NOT NULL DEFAULT 0,
  is_hidden     bool NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz
);

-- ============================================================
-- 11. group_photo_post_images (사진 게시물 이미지)
-- ============================================================
CREATE TABLE group_photo_post_images (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id       uuid NOT NULL REFERENCES group_photo_posts(id) ON DELETE CASCADE,
  storage_path  text NOT NULL,
  sort_order    smallint NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 12. group_photo_comments (사진 게시물 댓글)
-- ============================================================
CREATE TABLE group_photo_comments (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     uuid NOT NULL REFERENCES group_photo_posts(id) ON DELETE CASCADE,
  group_id    uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content     text NOT NULL,
  is_hidden   bool NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,

  CONSTRAINT comment_length CHECK (char_length(content) BETWEEN 1 AND 1000)
);

-- ============================================================
-- 13. group_photo_likes (사진 게시물 좋아요)
-- ============================================================
CREATE TABLE group_photo_likes (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     uuid NOT NULL REFERENCES group_photo_posts(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),

  UNIQUE(post_id, user_id)
);

-- ============================================================
-- 14. group_chat_rooms (모임 단체채팅방)
-- ============================================================
CREATE TABLE group_chat_rooms (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id    uuid NOT NULL UNIQUE REFERENCES groups(id) ON DELETE CASCADE,
  is_active   bool NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 15. group_chat_messages (모임 단체채팅 메시지)
-- ============================================================
CREATE TABLE group_chat_messages (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id       uuid NOT NULL REFERENCES group_chat_rooms(id) ON DELETE CASCADE,
  group_id      uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  sender_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content       text NOT NULL,
  message_type  text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'system')),
  is_hidden     bool NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,

  CONSTRAINT message_length CHECK (char_length(content) <= 2000)
);

-- ============================================================
-- 16. dm_threads (1:1 쪽지방)
-- ============================================================
CREATE TABLE dm_threads (
  id                    uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  last_message_at       timestamptz,
  last_message_preview  text,
  created_at            timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 17. dm_participants (쪽지 참여자)
-- ============================================================
CREATE TABLE dm_participants (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id   uuid NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_hidden   bool NOT NULL DEFAULT false,
  joined_at   timestamptz NOT NULL DEFAULT now(),

  UNIQUE(thread_id, user_id)
);

-- ============================================================
-- 18. message_requests (첫 쪽지 요청)
-- ============================================================
CREATE TABLE message_requests (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id       uuid NOT NULL UNIQUE REFERENCES dm_threads(id) ON DELETE CASCADE,
  requester_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_id       uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status          request_status NOT NULL DEFAULT 'pending',
  processed_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 19. dm_messages (1:1 쪽지 메시지)
-- ============================================================
CREATE TABLE dm_messages (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id     uuid NOT NULL REFERENCES dm_threads(id) ON DELETE CASCADE,
  sender_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content       text NOT NULL,
  message_type  text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image')),
  is_read       bool NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,

  CONSTRAINT dm_message_length CHECK (char_length(content) <= 2000)
);

-- ============================================================
-- 20. reports (신고)
-- ============================================================
CREATE TABLE reports (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_type     report_target NOT NULL,
  target_id       uuid NOT NULL,
  reason          report_reason NOT NULL,
  description     text,
  status          report_status NOT NULL DEFAULT 'received',
  processed_by    uuid REFERENCES profiles(id),
  processed_at    timestamptz,
  admin_note      text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 21. blocks (사용자 차단)
-- ============================================================
CREATE TABLE blocks (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id  uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),

  UNIQUE(blocker_id, blocked_id),
  CONSTRAINT no_self_block CHECK (blocker_id != blocked_id)
);

-- ============================================================
-- 22. notifications (알림)
-- ============================================================
CREATE TABLE notifications (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        notification_type NOT NULL,
  target_type text,
  target_id   uuid,
  title_th    text,
  title_en    text,
  title_ko    text,
  body_th     text,
  body_en     text,
  body_ko     text,
  is_read     bool NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 23. announcements (공지사항)
-- ============================================================
CREATE TABLE announcements (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_th        text NOT NULL,
  title_en        text,
  title_ko        text,
  content_th      text NOT NULL,
  content_en      text,
  content_ko      text,
  is_published    bool NOT NULL DEFAULT false,
  published_at    timestamptz,
  created_by      uuid NOT NULL REFERENCES profiles(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 24. favorites (찜한 모임)
-- ============================================================
CREATE TABLE favorites (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  group_id    uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),

  UNIQUE(user_id, group_id)
);

-- ============================================================
-- 25. follows (팔로우)
-- ============================================================
CREATE TABLE follows (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),

  UNIQUE(follower_id, following_id),
  CONSTRAINT no_self_follow CHECK (follower_id != following_id)
);

-- ============================================================
-- 26. admin_users (관리자 계정)
-- ============================================================
CREATE TABLE admin_users (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  role        admin_role NOT NULL DEFAULT 'moderator',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 27. admin_actions (관리자 조치 로그)
-- ============================================================
CREATE TABLE admin_actions (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id      uuid NOT NULL REFERENCES profiles(id),
  action_type   action_type NOT NULL,
  target_type   text NOT NULL,
  target_id     uuid NOT NULL,
  reason        text,
  note          text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 28. app_settings (앱 설정값)
-- ============================================================
CREATE TABLE app_settings (
  id            serial PRIMARY KEY,
  key           text NOT NULL UNIQUE,
  value         text NOT NULL,
  description   text,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 29. terms_versions (약관 버전)
-- ============================================================
CREATE TABLE terms_versions (
  id            uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  type          terms_type NOT NULL,
  version       text NOT NULL,
  content_th    text NOT NULL,
  content_en    text,
  content_ko    text,
  is_active     bool NOT NULL DEFAULT false,
  published_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),

  UNIQUE(type, version)
);

-- ============================================================
-- 30. user_terms_agreements (약관 동의 이력)
-- ============================================================
CREATE TABLE user_terms_agreements (
  id                uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  terms_version_id  uuid NOT NULL REFERENCES terms_versions(id),
  agreed_at         timestamptz NOT NULL DEFAULT now(),

  UNIQUE(user_id, terms_version_id)
);

-- ============================================================
-- 인덱스 (조회 성능)
-- ============================================================

-- profiles
CREATE INDEX idx_profiles_region ON profiles(region_id);
CREATE INDEX idx_profiles_is_host ON profiles(is_host) WHERE is_host = true;
CREATE INDEX idx_profiles_deleted ON profiles(deleted_at) WHERE deleted_at IS NULL;

-- groups
CREATE INDEX idx_groups_host ON groups(host_id);
CREATE INDEX idx_groups_category ON groups(category_id);
CREATE INDEX idx_groups_region ON groups(region_id);
CREATE INDEX idx_groups_status ON groups(status);
CREATE INDEX idx_groups_public ON groups(is_public, is_hidden, deleted_at);
CREATE INDEX idx_groups_created ON groups(created_at DESC);
CREATE INDEX idx_groups_scheduled ON groups(scheduled_at);

-- group_members
CREATE INDEX idx_group_members_group ON group_members(group_id);
CREATE INDEX idx_group_members_user ON group_members(user_id);
CREATE INDEX idx_group_members_status ON group_members(group_id, status);

-- group_photo_posts
CREATE INDEX idx_photo_posts_group ON group_photo_posts(group_id);
CREATE INDEX idx_photo_posts_author ON group_photo_posts(author_id);
CREATE INDEX idx_photo_posts_created ON group_photo_posts(created_at DESC);

-- group_photo_comments
CREATE INDEX idx_photo_comments_post ON group_photo_comments(post_id);

-- group_chat_messages
CREATE INDEX idx_chat_messages_room ON group_chat_messages(room_id);
CREATE INDEX idx_chat_messages_created ON group_chat_messages(room_id, created_at DESC);

-- dm_messages
CREATE INDEX idx_dm_messages_thread ON dm_messages(thread_id);
CREATE INDEX idx_dm_messages_created ON dm_messages(thread_id, created_at DESC);

-- notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- reports
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_reporter ON reports(reporter_id);

-- favorites
CREATE INDEX idx_favorites_user ON favorites(user_id);

-- ============================================================
-- 트리거 함수: updated_at 자동 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_groups_updated_at
  BEFORE UPDATE ON groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_photo_posts_updated_at
  BEFORE UPDATE ON group_photo_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 트리거: 모임 member_count 자동 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION update_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE groups
  SET member_count = (
    SELECT COUNT(*) FROM group_members
    WHERE group_id = COALESCE(NEW.group_id, OLD.group_id)
      AND status = 'approved'
  )
  WHERE id = COALESCE(NEW.group_id, OLD.group_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_member_count
  AFTER INSERT OR UPDATE OR DELETE ON group_members
  FOR EACH ROW EXECUTE FUNCTION update_group_member_count();

-- ============================================================
-- 트리거: 사진 게시물 like_count 자동 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION update_post_like_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE group_photo_posts
  SET like_count = (
    SELECT COUNT(*) FROM group_photo_likes
    WHERE post_id = COALESCE(NEW.post_id, OLD.post_id)
  )
  WHERE id = COALESCE(NEW.post_id, OLD.post_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_post_like_count
  AFTER INSERT OR DELETE ON group_photo_likes
  FOR EACH ROW EXECUTE FUNCTION update_post_like_count();

-- ============================================================
-- 트리거: 사진 게시물 comment_count 자동 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION update_post_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE group_photo_posts
  SET comment_count = (
    SELECT COUNT(*) FROM group_photo_comments
    WHERE post_id = COALESCE(NEW.post_id, OLD.post_id)
      AND deleted_at IS NULL
  )
  WHERE id = COALESCE(NEW.post_id, OLD.post_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_post_comment_count
  AFTER INSERT OR UPDATE OR DELETE ON group_photo_comments
  FOR EACH ROW EXECUTE FUNCTION update_post_comment_count();

-- ============================================================
-- 트리거: 신규 가입 시 profiles + user_settings 자동 생성
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, nickname, preferred_lang)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nickname', 'user_' || substr(NEW.id::text, 1, 8)),
    'th'
  );

  INSERT INTO user_settings (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- 트리거: 모임 생성 시 채팅방 자동 생성 + 호스트 멤버 추가
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_group()
RETURNS TRIGGER AS $$
BEGIN
  -- 단체채팅방 자동 생성
  INSERT INTO group_chat_rooms (group_id)
  VALUES (NEW.id);

  -- 호스트를 승인된 멤버로 자동 추가
  INSERT INTO group_members (group_id, user_id, role, status, joined_at)
  VALUES (NEW.id, NEW.host_id, 'host', 'approved', now());

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_new_group
  AFTER INSERT ON groups
  FOR EACH ROW EXECUTE FUNCTION handle_new_group();

-- ============================================================
-- 트리거: DM 메시지 전송 시 thread 미리보기 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION update_dm_thread_preview()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE dm_threads
  SET
    last_message_at = NEW.created_at,
    last_message_preview = substr(NEW.content, 1, 100)
  WHERE id = NEW.thread_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dm_thread_preview
  AFTER INSERT ON dm_messages
  FOR EACH ROW EXECUTE FUNCTION update_dm_thread_preview();

-- ============================================================
-- 헬퍼 함수 (RLS에서 사용)
-- ============================================================

-- 현재 사용자가 해당 모임의 승인된 멤버인지 확인
CREATE OR REPLACE FUNCTION is_approved_member(p_group_id uuid)
RETURNS bool AS $$
  SELECT EXISTS (
    SELECT 1 FROM group_members
    WHERE group_id = p_group_id
      AND user_id = auth.uid()
      AND status = 'approved'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 현재 사용자가 해당 모임의 호스트인지 확인
CREATE OR REPLACE FUNCTION is_group_host(p_group_id uuid)
RETURNS bool AS $$
  SELECT EXISTS (
    SELECT 1 FROM group_members
    WHERE group_id = p_group_id
      AND user_id = auth.uid()
      AND role = 'host'
      AND status = 'approved'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 현재 사용자가 관리자인지 확인
CREATE OR REPLACE FUNCTION is_admin()
RETURNS bool AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 현재 사용자가 해당 쪽지방의 참여자인지 확인
CREATE OR REPLACE FUNCTION is_dm_participant(p_thread_id uuid)
RETURNS bool AS $$
  SELECT EXISTS (
    SELECT 1 FROM dm_participants
    WHERE thread_id = p_thread_id
      AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 두 사용자가 같은 모임에 참여한 이력이 있는지 확인
CREATE OR REPLACE FUNCTION has_shared_group(p_target_id uuid)
RETURNS bool AS $$
  SELECT EXISTS (
    SELECT 1 FROM group_members gm1
    JOIN group_members gm2
      ON gm1.group_id = gm2.group_id
      AND gm1.user_id = auth.uid()
      AND gm2.user_id = p_target_id
    WHERE gm1.status = 'approved'
      AND gm2.status = 'approved'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;
