import type { MetadataRoute } from "next";

// 검색엔진 안내: 관리자 주소(/admin)는 수집하지 않도록 요청
// (실제 보호는 proxy.ts 와 DB 보안 정책이 담당하고, 이 파일은 검색 노출만 막습니다)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/admin" }],
  };
}
