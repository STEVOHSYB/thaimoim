# ThaiMoim

태국인을 위한 관심사 기반 소모임 앱

## 프로젝트 구조

```
thaimoim/
├── mobile/          # Expo React Native 앱 (iOS / Android)
├── admin/           # Next.js 관리자 웹
└── supabase/
    └── migrations/
        ├── 001_schema.sql   # 전체 테이블 스키마 (30개 테이블)
        ├── 002_rls.sql      # Row Level Security 정책
        └── 003_seed.sql     # 초기 데이터 (지역, 카테고리, 설정)
```

## 기술 스택

| 영역 | 기술 |
|------|------|
| 모바일 앱 | Expo React Native + TypeScript |
| 백엔드/DB | Supabase (Auth, PostgreSQL, Storage, Realtime) |
| 상태 관리 | Zustand |
| 다국어 | i18next (태국어 기본, 영어, 한국어) |
| 관리자 웹 | Next.js + Tailwind CSS |
| 배포 | App Store / Google Play / Vercel |

## 개발 시작

### 1. Supabase 프로젝트 설정

1. https://supabase.com 에서 새 프로젝트 생성
2. SQL Editor에서 아래 순서로 실행:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/migrations/003_seed.sql`
3. Project URL과 anon key 복사

### 2. 모바일 앱 실행

```bash
cd mobile
cp .env.local .env.local   # .env.local 파일에 Supabase 키 입력
npm install
npx expo start
```

### 3. 관리자 웹 실행

```bash
cd admin
# .env.local 파일에 Supabase 키 3개 입력
npm install
npm run dev
```

## 환경변수

### mobile/.env.local
```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### admin/.env.local
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # 절대 앱에 포함 금지
```

## 보안 주의사항

- `SUPABASE_SERVICE_ROLE_KEY`는 관리자 웹 서버사이드에서만 사용
- 모바일 앱에는 `EXPO_PUBLIC_SUPABASE_ANON_KEY`만 포함
- 모든 데이터 접근은 RLS 정책으로 제어

## 개발 단계

- [x] 1단계: 아키텍처 설계
- [x] 2단계: DB 스키마 작성
- [x] 3단계: RLS 정책 작성
- [x] 4단계: Expo 앱 프로젝트 생성
- [x] 5단계: i18n 구조 (태국어/영어/한국어)
- [ ] 6단계: 로그인/회원가입
- [ ] 7단계: 프로필
- [ ] 8단계: 홈 + 모임 목록/상세
- [ ] 9단계: 모임 생성
- [ ] 10단계: 호스트 신청/승인
- [ ] 11단계: 참가 신청/승인
- [ ] 12단계: 사진 피드
- [ ] 13단계: 댓글/좋아요
- [ ] 14단계: 신고/차단
- [ ] 15단계: 단체채팅
- [ ] 16단계: 1:1 쪽지
- [ ] 17단계: 찜/검색/알림
- [ ] 18단계: 관리자 페이지
- [ ] 19단계: 약관/정책 화면
- [ ] 20단계: 테스트 데이터
- [ ] 21단계: 앱스토어 출시
