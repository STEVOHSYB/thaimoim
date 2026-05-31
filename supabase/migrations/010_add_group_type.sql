-- groups 테이블에 group_type 컬럼 추가
ALTER TABLE groups
  ADD COLUMN IF NOT EXISTS group_type VARCHAR(10) NOT NULL DEFAULT 'moim'
  CHECK (group_type IN ('moim', 'class'));

-- 기존 데이터는 기본값 'moim' 적용됨
