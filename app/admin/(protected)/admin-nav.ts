// 관리자 메뉴 (ready: false 는 4단계에서 만들 화면)
export const ADMIN_MENU = [
  { href: "/admin", label: "홈", desc: "관리자 첫 화면", ready: true },
  { href: "/admin/matches", label: "경기", desc: "일정 등록 · 결과 입력", ready: false },
  { href: "/admin/teams", label: "팀", desc: "팀 등록 · 수정 · 삭제", ready: false },
  { href: "/admin/players", label: "선수", desc: "선수 등록 · 수정", ready: false },
  { href: "/admin/announcements", label: "공지", desc: "공지사항 작성 · 수정", ready: false },
  { href: "/admin/seasons", label: "시즌", desc: "시즌 · 리그 관리", ready: false },
  { href: "/admin/security", label: "보안", desc: "2단계 인증 · 비밀번호", ready: true },
] as const;
