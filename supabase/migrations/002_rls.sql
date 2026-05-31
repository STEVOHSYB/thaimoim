-- ============================================================
-- ThaiMoim - 002_rls.sql
-- Row Level Security 정책 정의
-- ============================================================

-- ============================================================
-- RLS 활성화
-- ============================================================
ALTER TABLE profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings         ENABLE ROW LEVEL SECURITY;
ALTER TABLE regions               ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE host_applications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE host_profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups                ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members         ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_join_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_photo_posts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_photo_post_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_photo_comments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_photo_likes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_chat_rooms      ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_chat_messages   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_threads            ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_participants       ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_requests      ENABLE ROW LEVEL SECURITY;
ALTER TABLE dm_messages           ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports               ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks                ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements         ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites             ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows               ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE terms_versions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_terms_agreements ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- profiles
-- ============================================================
-- 삭제되지 않은 프로필은 인증된 사용자 누구나 조회 가능
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    deleted_at IS NULL
    AND auth.role() = 'authenticated'
  );

-- 본인만 INSERT (트리거로 자동 생성되므로 service role 필요)
CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- 본인만 수정
CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 관리자만 삭제/정지 처리 (실제 DELETE 없이 soft delete)
-- 관리자 업데이트는 서버사이드(service role)로만 처리

-- ============================================================
-- user_settings
-- ============================================================
CREATE POLICY "user_settings_select" ON user_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_settings_insert" ON user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings_update" ON user_settings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- regions (공개 읽기, 쓰기는 관리자만)
-- ============================================================
CREATE POLICY "regions_select" ON regions
  FOR SELECT USING (is_active = true);

-- ============================================================
-- group_categories (공개 읽기)
-- ============================================================
CREATE POLICY "categories_select" ON group_categories
  FOR SELECT USING (is_active = true);

-- ============================================================
-- host_applications
-- ============================================================
-- 본인 신청 내역 조회
CREATE POLICY "host_app_select_own" ON host_applications
  FOR SELECT USING (auth.uid() = user_id);

-- 본인만 신청
CREATE POLICY "host_app_insert" ON host_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 관리자만 처리 (서버사이드 service role)

-- ============================================================
-- host_profiles (공개 읽기)
-- ============================================================
CREATE POLICY "host_profiles_select" ON host_profiles
  FOR SELECT USING (true);

-- ============================================================
-- groups
-- ============================================================
-- 공개 모임 조회 (삭제/숨김 제외)
CREATE POLICY "groups_select_public" ON groups
  FOR SELECT USING (
    is_public = true
    AND is_hidden = false
    AND deleted_at IS NULL
  );

-- 내가 참여 중인 모임은 비공개여도 조회 가능
CREATE POLICY "groups_select_member" ON groups
  FOR SELECT USING (
    deleted_at IS NULL
    AND is_hidden = false
    AND is_approved_member(id)
  );

-- 호스트(is_host=true)만 모임 생성 가능, 정지된 사용자 제외
CREATE POLICY "groups_insert" ON groups
  FOR INSERT WITH CHECK (
    auth.uid() = host_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
        AND is_host = true
        AND is_suspended = false
    )
  );

-- 모임장만 수정
CREATE POLICY "groups_update" ON groups
  FOR UPDATE USING (
    auth.uid() = host_id
    AND deleted_at IS NULL
  )
  WITH CHECK (auth.uid() = host_id);

-- ============================================================
-- group_members
-- ============================================================
-- 본인 멤버십 조회
CREATE POLICY "group_members_select_own" ON group_members
  FOR SELECT USING (auth.uid() = user_id);

-- 모임장은 전체 멤버 조회 가능
CREATE POLICY "group_members_select_host" ON group_members
  FOR SELECT USING (is_group_host(group_id));

-- 승인된 멤버는 같은 모임 멤버 목록 조회 가능
CREATE POLICY "group_members_select_member" ON group_members
  FOR SELECT USING (is_approved_member(group_id));

-- 관리자 조회 (서버사이드)

-- 본인만 멤버십 생성 (참가 신청 시)
CREATE POLICY "group_members_insert" ON group_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 모임장만 멤버 상태 변경 (승인/거절)
CREATE POLICY "group_members_update" ON group_members
  FOR UPDATE USING (
    auth.uid() = user_id  -- 본인이 탈퇴
    OR is_group_host(group_id)  -- 모임장
  );

-- ============================================================
-- group_join_requests
-- ============================================================
-- 본인 신청 내역 조회
CREATE POLICY "join_request_select_own" ON group_join_requests
  FOR SELECT USING (auth.uid() = user_id);

-- 모임장은 해당 모임 신청 전체 조회
CREATE POLICY "join_request_select_host" ON group_join_requests
  FOR SELECT USING (is_group_host(group_id));

-- 로그인 사용자만 신청 가능
CREATE POLICY "join_request_insert" ON group_join_requests
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_suspended = true
    )
  );

-- 본인 취소 또는 모임장 처리
CREATE POLICY "join_request_update" ON group_join_requests
  FOR UPDATE USING (
    auth.uid() = user_id
    OR is_group_host(group_id)
  );

-- ============================================================
-- group_photo_posts
-- ============================================================
-- 승인된 멤버만 조회 (숨김/삭제 제외, 차단 필터)
CREATE POLICY "photo_posts_select" ON group_photo_posts
  FOR SELECT USING (
    is_approved_member(group_id)
    AND is_hidden = false
    AND deleted_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE blocker_id = auth.uid()
        AND blocked_id = author_id
    )
  );

-- 승인된 멤버만 게시물 작성
CREATE POLICY "photo_posts_insert" ON group_photo_posts
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND is_approved_member(group_id)
  );

-- 본인 또는 모임장만 수정/삭제(soft)
CREATE POLICY "photo_posts_update" ON group_photo_posts
  FOR UPDATE USING (
    auth.uid() = author_id
    OR is_group_host(group_id)
  );

-- ============================================================
-- group_photo_post_images
-- ============================================================
CREATE POLICY "photo_images_select" ON group_photo_post_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM group_photo_posts p
      WHERE p.id = post_id
        AND is_approved_member(p.group_id)
        AND p.is_hidden = false
        AND p.deleted_at IS NULL
    )
  );

CREATE POLICY "photo_images_insert" ON group_photo_post_images
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM group_photo_posts p
      WHERE p.id = post_id
        AND p.author_id = auth.uid()
    )
  );

-- ============================================================
-- group_photo_comments
-- ============================================================
CREATE POLICY "photo_comments_select" ON group_photo_comments
  FOR SELECT USING (
    is_approved_member(group_id)
    AND is_hidden = false
    AND deleted_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE blocker_id = auth.uid()
        AND blocked_id = author_id
    )
  );

CREATE POLICY "photo_comments_insert" ON group_photo_comments
  FOR INSERT WITH CHECK (
    auth.uid() = author_id
    AND is_approved_member(group_id)
  );

CREATE POLICY "photo_comments_update" ON group_photo_comments
  FOR UPDATE USING (
    auth.uid() = author_id
    OR is_group_host(group_id)
  );

-- ============================================================
-- group_photo_likes
-- ============================================================
CREATE POLICY "photo_likes_select" ON group_photo_likes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM group_photo_posts p
      WHERE p.id = post_id
        AND is_approved_member(p.group_id)
    )
  );

CREATE POLICY "photo_likes_insert" ON group_photo_likes
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM group_photo_posts p
      WHERE p.id = post_id
        AND is_approved_member(p.group_id)
    )
  );

CREATE POLICY "photo_likes_delete" ON group_photo_likes
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- group_chat_rooms
-- ============================================================
CREATE POLICY "chat_rooms_select" ON group_chat_rooms
  FOR SELECT USING (is_approved_member(group_id));

-- ============================================================
-- group_chat_messages
-- ============================================================
CREATE POLICY "chat_messages_select" ON group_chat_messages
  FOR SELECT USING (
    is_approved_member(group_id)
    AND is_hidden = false
    AND deleted_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE blocker_id = auth.uid()
        AND blocked_id = sender_id
    )
  );

CREATE POLICY "chat_messages_insert" ON group_chat_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND is_approved_member(group_id)
  );

-- 본인 메시지 soft delete
CREATE POLICY "chat_messages_update" ON group_chat_messages
  FOR UPDATE USING (auth.uid() = sender_id);

-- ============================================================
-- dm_threads
-- ============================================================
CREATE POLICY "dm_threads_select" ON dm_threads
  FOR SELECT USING (is_dm_participant(id));

CREATE POLICY "dm_threads_insert" ON dm_threads
  FOR INSERT WITH CHECK (true); -- 함수에서 제어

-- ============================================================
-- dm_participants
-- ============================================================
CREATE POLICY "dm_participants_select" ON dm_participants
  FOR SELECT USING (is_dm_participant(thread_id));

CREATE POLICY "dm_participants_insert" ON dm_participants
  FOR INSERT WITH CHECK (true); -- 함수에서 제어

CREATE POLICY "dm_participants_update" ON dm_participants
  FOR UPDATE USING (auth.uid() = user_id); -- 본인 숨김 처리

-- ============================================================
-- message_requests
-- ============================================================
CREATE POLICY "msg_requests_select" ON message_requests
  FOR SELECT USING (
    auth.uid() = requester_id
    OR auth.uid() = target_id
  );

CREATE POLICY "msg_requests_insert" ON message_requests
  FOR INSERT WITH CHECK (
    auth.uid() = requester_id
    AND has_shared_group(target_id)
    AND NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE blocker_id = target_id
        AND blocked_id = auth.uid()
    )
  );

-- 수신자가 수락/거절
CREATE POLICY "msg_requests_update" ON message_requests
  FOR UPDATE USING (auth.uid() = target_id);

-- ============================================================
-- dm_messages
-- ============================================================
CREATE POLICY "dm_messages_select" ON dm_messages
  FOR SELECT USING (
    is_dm_participant(thread_id)
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM message_requests mr
      WHERE mr.thread_id = dm_messages.thread_id
        AND mr.status = 'approved'
      UNION ALL
      SELECT 1 FROM message_requests mr
      WHERE mr.thread_id = dm_messages.thread_id
        AND mr.requester_id = auth.uid()
    )
  );

CREATE POLICY "dm_messages_insert" ON dm_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND is_dm_participant(thread_id)
    AND EXISTS (
      SELECT 1 FROM message_requests
      WHERE thread_id = dm_messages.thread_id
        AND status = 'approved'
    )
  );

CREATE POLICY "dm_messages_update" ON dm_messages
  FOR UPDATE USING (auth.uid() = sender_id);

-- ============================================================
-- reports
-- ============================================================
-- 본인 신고 내역만 조회 (관리자는 서버사이드)
CREATE POLICY "reports_select" ON reports
  FOR SELECT USING (auth.uid() = reporter_id);

-- 로그인 사용자면 신고 가능
CREATE POLICY "reports_insert" ON reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- ============================================================
-- blocks
-- ============================================================
CREATE POLICY "blocks_select" ON blocks
  FOR SELECT USING (auth.uid() = blocker_id);

CREATE POLICY "blocks_insert" ON blocks
  FOR INSERT WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY "blocks_delete" ON blocks
  FOR DELETE USING (auth.uid() = blocker_id);

-- ============================================================
-- notifications
-- ============================================================
CREATE POLICY "notifications_select" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE USING (auth.uid() = user_id); -- 읽음 처리

-- ============================================================
-- announcements (공개 읽기)
-- ============================================================
CREATE POLICY "announcements_select" ON announcements
  FOR SELECT USING (is_published = true);

-- ============================================================
-- favorites
-- ============================================================
CREATE POLICY "favorites_select" ON favorites
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "favorites_insert" ON favorites
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "favorites_delete" ON favorites
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- follows
-- ============================================================
CREATE POLICY "follows_select" ON follows
  FOR SELECT USING (
    auth.uid() = follower_id
    OR auth.uid() = following_id
  );

CREATE POLICY "follows_insert" ON follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "follows_delete" ON follows
  FOR DELETE USING (auth.uid() = follower_id);

-- ============================================================
-- admin_users (서버사이드만 접근)
-- ============================================================
CREATE POLICY "admin_users_select" ON admin_users
  FOR SELECT USING (is_admin());

-- ============================================================
-- admin_actions (서버사이드만 접근)
-- ============================================================
CREATE POLICY "admin_actions_select" ON admin_actions
  FOR SELECT USING (is_admin());

-- ============================================================
-- app_settings (읽기는 인증된 사용자 모두)
-- ============================================================
CREATE POLICY "app_settings_select" ON app_settings
  FOR SELECT USING (auth.role() = 'authenticated');

-- ============================================================
-- terms_versions (공개 읽기)
-- ============================================================
CREATE POLICY "terms_select" ON terms_versions
  FOR SELECT USING (is_active = true);

-- ============================================================
-- user_terms_agreements
-- ============================================================
CREATE POLICY "terms_agreements_select" ON user_terms_agreements
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "terms_agreements_insert" ON user_terms_agreements
  FOR INSERT WITH CHECK (auth.uid() = user_id);
