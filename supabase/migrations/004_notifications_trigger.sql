-- 참가 신청 시 호스트에게 알림 생성
CREATE OR REPLACE FUNCTION notify_join_request()
RETURNS TRIGGER AS $$
DECLARE
  v_host_id uuid;
  v_group_title text;
  v_nickname text;
BEGIN
  -- 신청 상태일 때만 알림
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;

  SELECT g.host_id, g.title INTO v_host_id, v_group_title
  FROM groups g WHERE g.id = NEW.group_id;

  SELECT nickname INTO v_nickname
  FROM profiles WHERE id = NEW.user_id;

  INSERT INTO notifications (user_id, type, title, body, target_type, target_id)
  VALUES (
    v_host_id,
    'join_request',
    '새 참가 신청',
    v_nickname || '님이 "' || v_group_title || '" 참가를 신청했습니다.',
    'group',
    NEW.group_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_notify_join_request ON group_members;
CREATE TRIGGER trg_notify_join_request
  AFTER INSERT ON group_members
  FOR EACH ROW EXECUTE FUNCTION notify_join_request();

-- 참가 승인/거절 시 신청자에게 알림
CREATE OR REPLACE FUNCTION notify_join_result()
RETURNS TRIGGER AS $$
DECLARE
  v_group_title text;
BEGIN
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  SELECT title INTO v_group_title FROM groups WHERE id = NEW.group_id;

  IF NEW.status = 'approved' THEN
    INSERT INTO notifications (user_id, type, title, body, target_type, target_id)
    VALUES (
      NEW.user_id,
      'join_approved',
      '참가 신청 승인',
      '"' || v_group_title || '" 모임 참가가 승인되었습니다!',
      'group',
      NEW.group_id
    );
  ELSIF NEW.status = 'rejected' THEN
    INSERT INTO notifications (user_id, type, title, body, target_type, target_id)
    VALUES (
      NEW.user_id,
      'join_rejected',
      '참가 신청 거절',
      '"' || v_group_title || '" 모임 참가 신청이 거절되었습니다.',
      'group',
      NEW.group_id
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_notify_join_result ON group_members;
CREATE TRIGGER trg_notify_join_result
  AFTER UPDATE OF status ON group_members
  FOR EACH ROW EXECUTE FUNCTION notify_join_result();
