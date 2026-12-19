---
title: "[Next.js] 01. App Router 라우팅 — 파일 기반 라우팅, 레이아웃, 동적 라우트와 searchParams"
date: 2026-12-01
time: "09:01"
section: Study Notes
module: Module 3
categories: [Next.js]
tags: [Next.js, AppRouter, 파일기반라우팅, page.tsx, layout.tsx, not-found, 라우트그룹, 프라이빗폴더, 동적라우트, params, searchParams, Link, prefetch, usePathname, useRouter, notFound, next/form]
summary: "React 라이브러리에서 Next.js 프레임워크로: CSR과 SSR, 폴더가 곧 URL이 되는 App Router, 중첩 레이아웃, 라우트 그룹과 프라이빗 폴더, Link, 동적 라우트 params와 searchParams (Next.js 16 기준)"
---

> **이번 글에서 다루는 것**
> 1. **Next.js**란? React(라이브러리)와 Next.js(프레임워크), **CSR vs SSR**
> 2. **파일 기반 라우팅**: 폴더 = URL, `page.tsx` = 화면
> 3. **특수 파일**: `page` · `layout` · `not-found` · `loading` · `error`
> 4. **루트 레이아웃**과 **중첩 레이아웃** (`{children}` = `<Outlet/>`)
> 5. **특수 폴더**: `_프라이빗`, `(라우트 그룹)`, `[동적]`
> 6. **`Link`** vs `<a>`, `usePathname` · `useRouter`
> 7. **동적 라우트** `[id]`와 `params` (Promise), `notFound()`
> 8. **쿼리 스트링** `searchParams`와 `next/form`
>
> React 수업에서는 `react-router-dom`으로 라우터를 직접 등록했다. Next.js는 **폴더 구조가 곧 라우터**다. Spring MVC의 `@GetMapping`, `@PathVariable`, `@RequestParam`과 하나씩 비교하며 익힌다.

**Next.js 시리즈**: **01. App Router 라우팅** → 02. 서버·클라이언트 컴포넌트 → 03. 데이터 패칭과 렌더링 전략 → 04. Server Actions

```
next-app-skeleton                          (next 16 · react 19 · typescript 7)
├── next.config.ts                         ← Next.js 설정 (수업은 기본값)
├── lib
│   └── posts.ts                           ← 게시글 더미 데이터 + getPost()
└── app
    ├── layout.tsx                         ← 루트 레이아웃 (<html>, <body>, Navbar)
    ├── page.tsx                           ← "/" 메인 : Next.js 개요, CSR vs SSR
    ├── not-found.tsx                      ← 404 화면
    ├── _components
    │   └── Navbar.tsx                     ← 프라이빗 폴더 : URL 없음, Link + usePathname
    └── (01_routing)                       ← 라우트 그룹 : URL에 포함되지 않음
        └── routing
            ├── layout.tsx                 ← 중첩 레이아웃 (챕터 제목 + 탭)
            ├── page.tsx                   ← /routing : App Router 개요, Link vs a
            ├── about/page.tsx             ← /routing/about : 중첩 라우트
            ├── posts
            │   ├── page.tsx               ← /routing/posts : 목록
            │   └── [id]/page.tsx          ← /routing/posts/1 : 동적 라우트 + notFound()
            └── search/page.tsx            ← /routing/search?keyword= : searchParams + Form
```

---

## 1. Next.js란? — React 라이브러리 → React 프레임워크

| | React (Vite) | Next.js |
|---|---|---|
| 정체 | 화면(UI)을 컴포넌트로 만드는 **라이브러리** | React로 웹 서비스를 만드는 데 필요한 것을 다 갖춘 **프레임워크** |
| 라우팅 | `react-router-dom`을 골라 설치하고 직접 등록 | **파일 기반 라우팅** (01장, 이번 글) |
| 컴포넌트 실행 위치 | 브라우저만 | **서버 컴포넌트** (02장) |
| 데이터 요청 | `useEffect` + `fetch` 직접 조합 | 서버에서 받아 HTML 생성 (03장) |
| 서버 API | 별도 백엔드 필요 | **Server Actions** (04장) |
| 렌더링 기본값 | **CSR** | **SSR** (서버에서 HTML 생성) |

> 💡 Java 진영으로 비유하면 React는 **Servlet API**, Next.js는 **Spring Boot**에 가깝다. 필요한 부품을 직접 고르던 것을, 정해진 규칙(Convention)을 따르면 프레임워크가 알아서 연결해 준다.

> 💡 **라이브러리 vs 프레임워크의 차이는 "누가 누구를 부르느냐"다.** 라이브러리(React)는 내 코드가 필요할 때 **불러 쓰는** 도구다. 프레임워크(Next.js)는 반대로 **프레임워크가 내 코드를 부른다.** 내가 `app/about/page.tsx`를 만들어 두기만 하면, `/about` 요청이 왔을 때 Next.js가 알아서 그 컴포넌트를 실행한다. Spring에서 `@Controller`를 만들어 두면 `DispatcherServlet`이 호출해 주던 것과 같은 **제어의 역전(IoC)** 이다.

### CSR vs SSR

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant V as Vite 서버 (React CSR)
    participant N as Next.js 서버 (SSR)
    Note over B,V: React(Vite) : CSR
    B->>V: GET /
    V-->>B: 빈 HTML (div id=root) + JS 번들
    Note over B: JS 다운로드·실행이 끝나야<br/>화면이 그려짐 (그 전엔 빈 화면)
    Note over B,N: Next.js : SSR
    B->>N: GET /
    Note over N: 서버에서 컴포넌트 실행<br/>→ 내용이 채워진 HTML 생성
    N-->>B: 완성된 HTML (+ 필요한 JS)
    Note over B: 받자마자 내용 표시<br/>검색엔진도 내용을 읽음 (SEO)
```

수업의 메인 페이지(`app/page.tsx`)로 직접 확인한다.

```tsx
// app/page.tsx  →  "/" 주소의 페이지 (React 수업의 Main.jsx 역할)
export default function Home() {
    // 이 코드는 브라우저가 아닌 "서버"에서 실행된다. (02 챕터에서 자세히)
    const renderedAt = new Date().toLocaleTimeString('ko-KR');

    return (
        <>
            <h1>Next.js 챕터</h1>
            <p>왼쪽 메뉴에서 챕터를 선택하세요.</p>
            <p className="box">이 문장은 서버에서 {renderedAt} 에 HTML 로 만들어졌습니다.</p>
        </>
    );
}
```

> 💡 **TODO 1 확인법**: 브라우저에서 **페이지 소스 보기(Ctrl + U)**. React(Vite) 앱은 `<div id="root"></div>`만 있었지만, Next.js는 "이 문장은 서버에서 ... 만들어졌습니다"가 **HTML 안에 이미 들어 있다.**

| | Thymeleaf (Spring MVC) | React (Vite) | Next.js |
|---|---|---|---|
| HTML 생성 위치 | 서버 | 브라우저 | **서버** (+ 브라우저에서 상호작용 연결) |
| 첫 화면 | 빠름 | 느림 (JS 실행 대기) | 빠름 |
| 페이지 이동 | 매번 전체 새로고침 | 새로고침 없음 | **새로고침 없음** |
| 화면 코드 | HTML 템플릿 + 따로 쓰는 JS | JSX 컴포넌트 | JSX 컴포넌트 (서버·브라우저 공용) |

Next.js는 **Thymeleaf의 장점(서버 HTML, SEO)** 과 **React SPA의 장점(새로고침 없는 이동, 컴포넌트)** 을 합친 셈이다.

### 첫 화면이 뜨기까지 — 타임라인으로 보기

CSR과 SSR의 차이는 "**무엇이 빠른가**"를 헷갈리기 쉽다. 시간 순서로 놓고 보면 분명해진다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 260" width="100%" role="img" aria-label="CSR에서는 빈 HTML을 빠르게 받지만 JS 번들 다운로드, 실행, API 요청이 끝나야 내용이 보여서 첫 화면이 늦다. SSR에서는 서버가 데이터를 받아 HTML을 완성하는 시간이 들지만 HTML이 도착하자마자 내용이 보이고, 이후 하이드레이션이 끝나면 버튼 등이 동작한다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><rect width="720" height="260" rx="12" fill="#fbf8f1"/><text x="24" y="34" font-size="14" font-weight="700" fill="#b5523b">CSR (React · Vite)</text><text x="24" y="134" font-size="14" font-weight="700" fill="#2f7f73">SSR (Next.js)</text><g stroke-width="1.2" font-size="11.5" text-anchor="middle" fill="#2b2724"><rect x="24" y="48" width="80" height="34" rx="6" fill="#fff" stroke="#8a8178"/><text x="64" y="69">빈 HTML</text><rect x="104" y="48" width="170" height="34" rx="6" fill="#f8e1dc" stroke="#b5523b"/><text x="189" y="69">JS 번들 다운로드</text><rect x="274" y="48" width="110" height="34" rx="6" fill="#f8e1dc" stroke="#b5523b"/><text x="329" y="69">JS 실행</text><rect x="384" y="48" width="140" height="34" rx="6" fill="#f8e1dc" stroke="#b5523b"/><text x="454" y="69">API 요청 (JSON)</text><rect x="524" y="48" width="172" height="34" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="610" y="69">✓ 내용 보임 + 동작</text><rect x="24" y="148" width="170" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="109" y="169">서버: 데이터 받아 HTML 완성</text><rect x="194" y="148" width="190" height="34" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="289" y="169">✓ 내용 보임 (HTML 도착)</text><rect x="384" y="148" width="150" height="34" rx="6" fill="#fff" stroke="#8a8178"/><text x="459" y="169">JS 받아 하이드레이션</text><rect x="534" y="148" width="162" height="34" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="615" y="169">✓ 버튼 등 동작</text></g><g font-size="11" fill="#5a534c"><text x="24" y="102">그 전까지는 <tspan font-weight="700" fill="#b5523b">빈 화면</tspan> · 검색엔진 크롤러도 빈 HTML을 볼 수 있다</text><text x="24" y="202">HTML 안에 내용이 <tspan font-weight="700" fill="#2f7f73">이미 들어 있다</tspan> · 크롤러도 바로 읽는다</text></g><line x1="24" y1="226" x2="696" y2="226" stroke="#d8d0c4"/><text x="24" y="246" font-size="11" fill="#8a8178">시간 →</text><text x="696" y="246" text-anchor="end" font-size="11" fill="#8a8178">페이지 이동 이후는 둘 다 새로고침 없이 빠르다 (SPA처럼 동작)</text></svg></div>

수업 필기에서 헷갈리기 쉬운 부분을 바로잡으면 이렇다.

| 흔한 오해 | 실제 |
|---|---|
| "CSR은 로딩 속도가 빠르다" | **빈 HTML이 빨리 올 뿐**, 내용은 JS 다운로드 · 실행 · API 요청이 끝나야 보인다. **첫 화면은 오히려 느리다.** 대신 한 번 뜨고 나면 페이지 이동이 빠르다. |
| "SSR은 빌드가 오래 걸린다" | SSR은 **요청이 올 때마다** 서버에서 HTML을 만든다(빌드가 아니라 요청 시점). 빌드할 때 HTML을 미리 다 만드는 것은 **SSG**이고, 페이지가 많으면 이쪽이 빌드가 오래 걸린다. (03편 렌더링 전략) |
| "SSR은 한번 로딩되면 빠르다" | SSR의 강점은 반대로 **첫 화면**이다. 내용이 담긴 HTML이 바로 오기 때문이다. 이후 이동은 Next.js가 CSR처럼 처리해서 빠르다. |
| "브라우저의 검색엔진이 HTML을 본다" | HTML을 읽는 것은 브라우저가 아니라 구글 · 네이버의 **크롤러(검색 로봇)** 다. |

### SSR의 가장 큰 장점 — SEO(검색엔진 최적화)

검색엔진은 크롤러로 사이트의 HTML을 수집해서, 사용자가 검색했을 때 관련 있는 페이지를 상단에 보여준다. **HTML 안에 내용이 이미 채워져 있어야** 크롤러가 "이 페이지는 무엇에 관한 것인지" 알 수 있다.

```html
<!-- CSR 앱을 크롤러가 받았을 때 -->
<div id="root"></div>
<script src="/assets/index-a1b2.js"></script>          ← 내용이 없다

<!-- SSR 앱을 크롤러가 받았을 때 -->
<h1>App Router 이해하기</h1><p>폴더가 곧 URL이 되는...</p>   ← 내용이 그대로 있다
```

> 💡 구글 크롤러는 JS를 실행해서 CSR 페이지도 읽을 수 있지만, 실행은 나중으로 미뤄지고 모든 경우를 보장하지 않는다. **카카오톡 · 슬랙 링크 미리보기**처럼 JS를 아예 실행하지 않고 HTML만 읽는 곳도 많다. 그래서 외부에 공개하는 페이지라면 SSR이 안전하다. Next.js는 `export const metadata`로 `<title>`, 미리보기용 `og:` 태그도 서버 HTML에 넣어 준다.

### 어떤 상황에서 React와 Next.js를 고를까

```mermaid
flowchart TB
    Q{"외부 사용자가 검색해서<br/>들어와야 하는 서비스인가?"}
    Q -->|"아니오<br/>로그인한 내부 직원만 사용"| R["React SPA (Vite)<br/>사내 관리자 · 대시보드 · 백오피스"]
    Q -->|"예<br/>다양한 사람이 찾아와야 함"| N["Next.js<br/>쇼핑몰 · 블로그 · 서비스 소개 · 커뮤니티"]
```

| | React (CSR) | Next.js (SSR) |
|---|---|---|
| 잘 맞는 곳 | **사내 서비스**, 관리자 페이지 — 외부인이 검색해서 들어올 필요가 없다 | **불특정 다수가 찾아오는** 서비스 — 검색 노출이 곧 사용자 유입 |
| SEO | 불리 | 유리 |
| 첫 화면 | 느림 (JS 실행 대기) | 빠름 |
| 서버 | 정적 파일만 올리면 끝 (S3, GitHub Pages 등) | **Node.js 서버**가 필요 (Vercel 등) |
| 배울 것 | 적음 | 서버/클라이언트 컴포넌트, 캐시 등 (02 · 03편) |

> 💡 **최신화 메모**: React 공식 문서는 새 프로젝트를 시작할 때 Next.js 같은 **프레임워크 사용을 권장**한다(2025년 Create React App 공식 지원 종료). 다만 로그인 뒤에만 쓰는 사내 도구처럼 SEO가 필요 없다면 **Vite + React SPA**도 여전히 좋은 선택이다. 이 블로그(정적 HTML + JS)도 같은 이유로 서버 없이 GitHub Pages에 올라가 있다.

---

## 2. 파일 기반 라우팅 — 폴더가 곧 URL

Next.js의 라우터는 두 가지다.

| | App Router ✅ | Pages Router |
|---|---|---|
| 폴더 | `app/` | `pages/` |
| 등장 | Next 13+ (현재 권장) | 예전 방식 (지금도 지원) |
| 알아보는 법 | `page.tsx`, `layout.tsx`, 서버 컴포넌트 | `getServerSideProps`, `_app.tsx` |

이 수업은 **App Router**를 쓴다. React 수업에서는 `App.jsx`에 `<Route path="..." element={...}/>`를 일일이 등록했지만, App Router에는 **라우터 설정 코드가 없다.** `app` 폴더 안의 폴더 구조가 그대로 URL이 된다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 340" width="100%" role="img" aria-label="app 폴더 안의 page.tsx 파일 위치가 그대로 URL이 되며, 괄호 폴더는 URL에서 빠지고 대괄호 폴더는 동적 값이 되고 밑줄 폴더는 라우팅에서 제외된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx1-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="340" rx="12" fill="#fbf8f1"/><text x="220" y="36" text-anchor="middle" font-size="14.5" font-weight="700" fill="#3d6a9e">app 폴더 구조 (파일 위치)</text><text x="590" y="36" text-anchor="middle" font-size="14.5" font-weight="700" fill="#2f7f73">브라우저 주소 (URL)</text><rect x="20" y="50" width="400" height="248" rx="8" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="480" y="50" width="220" height="248" rx="8" fill="#e3f1ee" stroke="#2f7f73"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12" fill="#2b2724"><text x="34" y="78">app/page.tsx</text><text x="34" y="112">app/<tspan fill="#9a9086">(01_routing)/</tspan>routing/page.tsx</text><text x="34" y="146">app/<tspan fill="#9a9086">(01_routing)/</tspan>routing/about/page.tsx</text><text x="34" y="180">app/<tspan fill="#9a9086">(01_routing)/</tspan>routing/posts/page.tsx</text><text x="34" y="214">app/<tspan fill="#9a9086">(01_routing)/</tspan>routing/posts/<tspan fill="#b5523b" font-weight="700">[id]</tspan>/page.tsx</text><text x="34" y="248">app/<tspan fill="#9a9086">(01_routing)/</tspan>routing/search/page.tsx</text><text x="34" y="282">app/<tspan fill="#c47f22" font-weight="700">_components</tspan>/Navbar.tsx</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="425" y1="74" x2="472" y2="74" marker-end="url(#nx1-a1)"/><line x1="425" y1="108" x2="472" y2="108" marker-end="url(#nx1-a1)"/><line x1="425" y1="142" x2="472" y2="142" marker-end="url(#nx1-a1)"/><line x1="425" y1="176" x2="472" y2="176" marker-end="url(#nx1-a1)"/><line x1="425" y1="210" x2="472" y2="210" marker-end="url(#nx1-a1)"/><line x1="425" y1="244" x2="472" y2="244" marker-end="url(#nx1-a1)"/></g><line x1="425" y1="278" x2="472" y2="278" stroke="#b5523b" stroke-width="1.5" stroke-dasharray="4 3"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12" fill="#2b2724"><text x="492" y="78">/</text><text x="492" y="112">/routing</text><text x="492" y="146">/routing/about</text><text x="492" y="180">/routing/posts</text><text x="492" y="214">/routing/posts/<tspan fill="#b5523b" font-weight="700">1</tspan> · /<tspan fill="#b5523b" font-weight="700">2</tspan> …</text><text x="492" y="248">/routing/search?keyword=…</text></g><text x="492" y="282" font-size="12" font-weight="700" fill="#b5523b">✕ URL 없음 (404)</text><g font-size="11.5" text-anchor="middle"><text x="140" y="324" fill="#6b625a">(그룹) : URL에서 사라짐</text><text x="360" y="324" fill="#b5523b">[id] : 그 자리의 아무 값</text><text x="580" y="324" fill="#c47f22">_폴더 : 라우팅에서 제외</text></g></svg></div>

### 규칙 3가지

1. **폴더 = URL 경로**, 폴더 안의 `page.tsx` = 그 주소에서 보여 줄 화면
2. **`page.tsx`가 없는 폴더는 URL로 접근할 수 없다.** (컴포넌트 파일 등을 같이 두어도 안전하다)
3. `page.tsx`는 컴포넌트를 **`export default`** 해야 한다.

```tsx
// app/(01_routing)/routing/about/page.tsx  →  /routing/about
export default function AboutPage() {
    return (
        <>
            <h2>About 페이지!</h2>
            <p>해당 페이지의 위치는 app/routing/about/page.tsx 파일이다!</p>
        </>
    );
}
```

`about` 폴더는 `routing`의 자식이자 `app`의 자손이라서, **두 곳의 `layout.tsx`가 모두 적용된다** (4장).

### Spring MVC · react-router와 비교

| 하고 싶은 것 | Spring MVC | react-router-dom | Next.js App Router |
|---|---|---|---|
| URL 등록 | `@GetMapping("/routing/about")` | `<Route path="/routing/about" element={<About/>}/>` | `app/routing/about/page.tsx` **파일 생성** |
| URL 경로 변수 | `@GetMapping("/posts/{id}")` + `@PathVariable` | `path="posts/:id"` + `useParams()` | `posts/[id]/page.tsx` + `await params` |
| 쿼리 스트링 | `@RequestParam` | `useSearchParams()` | `await searchParams` |
| 공통 레이아웃 | Thymeleaf Layout Dialect / fragment | `<Outlet/>` | `layout.tsx`의 `{children}` |
| 404 | `ResponseStatusException(NOT_FOUND)` | `<Route path="*">` | `not-found.tsx` / `notFound()` |
| 설정 위치 | 컨트롤러 애너테이션 | `App.jsx` 한 곳 | **파일 시스템 자체** |

> 💡 **장점**: 주소를 보면 파일 위치를, 파일 위치를 보면 주소를 바로 안다. 라우터 설정 파일과 실제 컴포넌트가 따로 놀 일이 없다.

---

## 3. 특수 파일 — 이름이 정해진 파일들

폴더 안에 **정해진 이름**으로 파일을 만들면 Next.js가 알아서 역할을 부여한다.

| 파일 | 역할 | 챕터 |
|---|---|---|
| `page.tsx` | 해당 주소의 화면 (이게 있어야 URL이 열린다) | 01 |
| `layout.tsx` | 하위 페이지를 감싸는 공통 레이아웃 (이동해도 유지) | 01 |
| `not-found.tsx` | 404 화면 | 01 |
| `loading.tsx` | 페이지를 준비하는 동안 보여 줄 로딩 화면 | 03 |
| `error.tsx` | 에러가 발생했을 때 보여 줄 화면 | 03 |

### 추가로 알아두면 좋은 것 — 특수 파일이 겹치는 순서

한 폴더에 특수 파일이 여러 개 있으면 Next.js는 이 순서로 **겹겹이 감싸서** 화면을 만든다.

```mermaid
flowchart TB
    L["layout.tsx<br/>공통 틀 · 이동해도 유지"] --> T["template.tsx (선택)<br/>layout과 같지만 이동마다 새로 마운트"]
    T --> E["error.tsx<br/>= React Error Boundary<br/>아래에서 에러가 나면 대신 표시"]
    E --> LD["loading.tsx<br/>= React Suspense fallback<br/>아래가 준비될 때까지 표시"]
    LD --> NF["not-found.tsx<br/>notFound() 호출 시 표시"]
    NF --> P["page.tsx<br/>실제 화면"]
```

> 💡 `layout.tsx`는 `error.tsx` **바깥**에 있으므로, 같은 폴더의 `error.tsx`는 그 폴더 레이아웃에서 난 에러를 잡지 못한다(부모 폴더의 `error.tsx`가 잡는다). 또 `error.tsx`는 브라우저에서 동작하는 에러 경계라 반드시 `'use client'`를 붙인다. 자세한 것은 03장에서.

> 💡 이 외에도 `route.ts`(API 엔드포인트, Spring의 `@RestController` 같은 역할), `icon.svg`(파비콘), `globals.css` 등이 있다. 수업 프로젝트의 `app/icon.svg`가 탭 아이콘이 되는 것도 파일 규칙 덕분이다.

---

## 4. 레이아웃 — 루트 레이아웃과 중첩 레이아웃

### 루트 레이아웃 `app/layout.tsx`

```tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Navbar from './_components/Navbar';
import './globals.css';

// <head> 안의 <title>, <meta> 를 객체로 작성하면 Next.js 가 만들어준다
export const metadata: Metadata = {
    title: 'Next.js 챕터',
    description: 'TypeScript + Next.js 수업 예제',
};

// children 의 타입 : 화면에 그릴 수 있는 모든 것(JSX, 문자열, 숫자, null 등) = ReactNode
export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="ko">
            <body>
                <div className="layout">
                    <Navbar />
                    <main className="content">{children}</main>
                </div>
            </body>
        </html>
    );
}
```

| React (Vite) 프로젝트 | Next.js |
|---|---|
| `index.html` | 루트 레이아웃의 `<html>`, `<body>` (index.html 파일이 **없다**) |
| `main.jsx`의 `createRoot(...)` | Next.js가 알아서 처리 |
| `App.jsx`의 `BrowserRouter`, `Routes`, `Route` | 폴더 구조 |
| `Layout.jsx`의 `<Outlet/>` | 레이아웃의 **`{children}`** |

**루트 레이아웃 규칙**
1. `app` 폴더 최상위에 **반드시 하나** 있어야 한다.
2. `<html>`과 `<body>` 태그를 **직접** 작성해야 한다.
3. 페이지를 이동해도 레이아웃은 **다시 렌더링되지 않는다.** (Navbar는 그대로, `children`만 교체)

> 💡 **TS 복습**: `{ children }: { children: ReactNode }`는 "props 객체를 구조 분해하면서, 그 객체의 타입은 `children` 속성을 가진 객체"라는 뜻이다. 타입 별칭으로 빼면 `type Props = { children: ReactNode }`. 그리고 `import type`은 **타입만** 가져온다는 표시라, 컴파일 후 import 문 자체가 지워진다(타입 소거).

### 중첩 레이아웃 `routing/layout.tsx`

폴더 안에 `layout.tsx`를 만들면 **그 폴더와 모든 하위 폴더**의 페이지에 적용된다. 레이아웃은 바깥에서 안쪽으로 겹겹이 감싼다.

```tsx
// app/(01_routing)/routing/layout.tsx  (TODO 4 완성 예시)
import Link from 'next/link';
import type { ReactNode } from 'react';

export default function RoutingLayout({ children }: { children: ReactNode }) {
    return (
        <>
            <h1>01. 라우팅 시스템</h1>

            {/* 하위 페이지로 이동하는 탭 메뉴. 탭을 이동해도 이 영역은 그대로다 */}
            <nav className="tabs">
                <Link href="/routing">개요</Link>
                <Link href="/routing/about">About</Link>
                <Link href="/routing/posts">게시글</Link>
                <Link href="/routing/search">검색</Link>
            </nav>

            {children}
        </>
    );
}
```

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 300" width="100%" role="img" aria-label="루트 레이아웃이 Navbar와 main을 그리고, main 안에서 routing 레이아웃이 제목과 탭을 그리며, 탭을 이동하면 가장 안쪽 page만 바뀐다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx1-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="300" rx="12" fill="#fbf8f1"/><rect x="20" y="20" width="680" height="262" rx="10" fill="#fff" stroke="#3d6a9e" stroke-width="1.5"/><text x="34" y="42" font-size="12.5" font-weight="700" fill="#3d6a9e">app/layout.tsx · RootLayout (html · body)</text><rect x="34" y="54" width="140" height="214" rx="8" fill="#e2eaf5" stroke="#3d6a9e"/><text x="104" y="84" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">Navbar</text><g font-size="11.5" fill="#6b625a" text-anchor="middle"><text x="104" y="114">01. 라우팅</text><text x="104" y="134">02. 서버/클라이언트</text><text x="104" y="154">03. 데이터 페칭</text><text x="104" y="174">04. Server Actions</text></g><text x="104" y="250" text-anchor="middle" font-size="11" fill="#3d6a9e">이동해도 유지</text><rect x="188" y="54" width="498" height="214" rx="8" fill="#fbf8f1" stroke="#8a8178" stroke-dasharray="5 4"/><text x="200" y="72" font-size="11.5" fill="#6b625a" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">&lt;main&gt;{children}&lt;/main&gt;</text><rect x="202" y="82" width="470" height="172" rx="8" fill="#fff" stroke="#2f7f73" stroke-width="1.5"/><text x="216" y="102" font-size="12" font-weight="700" fill="#2f7f73">routing/layout.tsx · RoutingLayout</text><text x="216" y="126" font-size="15" font-weight="700" fill="#2b2724">01. 라우팅 시스템</text><g font-size="11.5" text-anchor="middle"><rect x="216" y="136" width="70" height="24" rx="12" fill="#e3f1ee" stroke="#2f7f73"/><text x="251" y="152" fill="#2b2724">개요</text><rect x="294" y="136" width="70" height="24" rx="12" fill="#e3f1ee" stroke="#2f7f73"/><text x="329" y="152" fill="#2b2724">About</text><rect x="372" y="136" width="70" height="24" rx="12" fill="#2f7f73" stroke="#2f7f73"/><text x="407" y="152" fill="#fff" font-weight="700">게시글</text><rect x="450" y="136" width="70" height="24" rx="12" fill="#e3f1ee" stroke="#2f7f73"/><text x="485" y="152" fill="#2b2724">검색</text></g><rect x="216" y="170" width="442" height="72" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="437" y="198" text-anchor="middle" font-size="13" font-weight="700" fill="#b5523b">posts/page.tsx</text><text x="437" y="220" text-anchor="middle" font-size="11.5" fill="#2b2724">탭을 누르면 이 상자만 다른 page.tsx로 교체</text><path d="M560 148 C600 148 610 175 600 190" fill="none" stroke="#b5523b" stroke-width="1.5" marker-end="url(#nx1-a2)"/></svg></div>

```mermaid
flowchart TB
    R["app/layout.tsx<br/>Navbar + main"] --> RL["routing/layout.tsx<br/>챕터 제목 + 탭"]
    RL --> P1["routing/page.tsx<br/>/routing"]
    RL --> P2["about/page.tsx<br/>/routing/about"]
    RL --> P3["posts/page.tsx<br/>/routing/posts"]
    RL --> P4["posts/[id]/page.tsx<br/>/routing/posts/1"]
    RL --> P5["search/page.tsx<br/>/routing/search"]
    R --> H["app/page.tsx<br/>/ (routing 레이아웃 적용 X)"]
```

> 💡 **레이아웃이 유지된다는 것의 의미**: 레이아웃 안에 `useState`를 가진 클라이언트 컴포넌트(예: 검색창, 펼침 메뉴)가 있으면, 하위 페이지를 이동해도 **그 상태가 초기화되지 않는다.** 이동할 때마다 새로 그리고 싶다면 `layout.tsx` 대신 `template.tsx`를 쓴다.

---

## 5. 특수 폴더 — `_프라이빗`, `(그룹)`, `[동적]`

| 표기 | 이름 | 효과 | 수업 예 |
|---|---|---|---|
| `_폴더` | **프라이빗 폴더** | 라우팅에서 제외 (URL로 접근 불가) | `app/_components` |
| `(폴더)` | **라우트 그룹** | URL에 포함되지 않음. 폴더 정리용 | `app/(01_routing)/routing` → `/routing` |
| `[폴더]` | **동적 라우트** | 그 자리에 오는 값을 변수로 받음 | `posts/[id]` → `/routing/posts/1` |

```mermaid
flowchart LR
    A["app/(01_routing)/routing/posts/[id]/page.tsx"] --> B["(01_routing) 제거<br/>라우트 그룹"]
    B --> C["[id] 자리에<br/>아무 값이나 매칭"]
    C --> D["/routing/posts/1<br/>/routing/posts/abc"]
```

> 💡 **라우트 그룹의 쓰임**: 수업 프로젝트는 `(01_routing)`, `(02_rsc)`, `(03_fetching)`, `(04_actions)`처럼 **챕터 순서대로 폴더를 정렬**하려고 썼다. 실무에서는 `(marketing)`과 `(shop)`처럼 URL은 그대로 두고 **영역별로 다른 레이아웃**을 적용할 때 많이 쓴다. 그룹 폴더 안에 `layout.tsx`를 두면 그 그룹에만 적용된다.

> ⚠️ 라우트 그룹은 URL에서 사라지므로, 서로 다른 그룹에 **같은 URL이 되는 `page.tsx`** 를 두면(`(a)/about/page.tsx`와 `(b)/about/page.tsx`) 충돌 에러가 난다.

### 추가로 알아두면 좋은 것 — `lib` 폴더와 `@` 경로 별칭

```typescript
// lib/posts.ts : app 폴더 밖이라 라우팅과 무관. 공통 데이터·함수·타입을 모아 둔다
export type Post = {
    id: number;
    title: string;
    content: string;
    author: string;
};

export const posts: Post[] = [
    { id: 1, title: 'Next.js 시작하기', content: 'Next.js 는 React 프레임워크이다.', author: '홍길동' },
    { id: 2, title: 'App Router 이해하기', content: '폴더 구조가 곧 URL 이 된다.', author: '유관순' },
    // ... 5개
];

export function getPost(id: number): Post | undefined {   // 못 찾으면 undefined (TS 유니온)
    return posts.find((post) => post.id === id);
}
```

```tsx
import { getPost } from '@/lib/posts';   // @ = 프로젝트 최상위 (tsconfig.json의 "paths": { "@/*": ["./*"] })
```

`../../../../lib/posts`처럼 상대 경로를 세지 않아도 된다. Java의 패키지 경로(`com.example.lib.Posts`)처럼 **어디서든 같은 경로**로 import 한다.

---

## 6. `Link` — 새로고침 없는 페이지 이동

```tsx
import Link from 'next/link';

<Link href="/routing/about">Link로 이동</Link>   {/* 새로고침 없이 필요한 부분만 교체 */}
<a href="/routing/about">a 태그로 이동</a>        {/* 페이지 전체를 새로 불러옴 */}
```

수업 TODO 2처럼 둘을 나란히 두고 개발자 도구 **Network** 탭을 보면 차이가 확실하다.

```mermaid
sequenceDiagram
    autonumber
    participant U as 사용자
    participant B as 브라우저
    participant S as Next.js 서버
    Note over U,S: a 태그 클릭
    U->>B: 클릭
    B->>S: GET /routing/about (문서 전체)
    S-->>B: HTML 전체 + CSS + JS 다시
    Note over B: 화면 깜빡임 · 모든 상태 초기화<br/>Navbar도 처음부터 다시 그림
    Note over U,S: Link 클릭
    U->>B: 클릭
    B->>S: 바뀐 부분의 데이터만 요청 (RSC 페이로드)
    S-->>B: page 부분만
    Note over B: 레이아웃 유지 · 상태 유지<br/>children만 교체
```

| | `<a href>` | `<Link href>` |
|---|---|---|
| 이동 방식 | 브라우저 기본 이동 (전체 새로고침) | **클라이언트 측 이동** (SPA처럼) |
| 레이아웃·상태 | 전부 초기화 | 유지 |
| 미리 불러오기 | 없음 | **prefetch** (배포 환경에서 화면에 보이는 링크를 미리 불러옴) |
| react-router와 비교 | — | `<Link to="/about">` → `<Link href="/about">` |
| 언제 쓰나 | **외부 사이트** 링크 | **앱 내부** 이동 |

```tsx
// TODO 3 : 없는 주소로 이동해 app/not-found.tsx 확인
// 배포(build) 환경의 Link 는 화면에 보이는 링크를 미리 불러온다(prefetch).
// 없는 주소를 미리 불러오면 콘솔에 404 에러가 찍히므로 prefetch={false} 로 끈다.
<Link href="/routing/abc" prefetch={false}>
    없는 페이지로 이동
</Link>
```

> 💡 **prefetch**는 `next dev`(개발 모드)에서는 동작하지 않고 `next build` + `next start`(배포 모드)에서 동작한다. 사용자가 클릭하기 전에 미리 받아 두므로 클릭 즉시 이동한다.

### `usePathname`으로 현재 메뉴 표시하기 — Navbar

react-router의 `NavLink`에는 `isActive`가 있었지만 Next.js의 `Link`에는 없다. 대신 **`usePathname()`** 으로 현재 주소를 읽어 직접 비교한다.

```tsx
'use client';   // 훅(usePathname)은 클라이언트 컴포넌트에서만 사용 가능 (02장)

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type MenuItem = {
    href: string;
    label: string;
    match?: string;   // 이 경로로 시작하는 주소에서도 선택 표시 (ex. /fetching/pokemon/2)
};

type MenuGroup = { title: string; items: MenuItem[] };

const menus: MenuGroup[] = [ /* 01 ~ 04 챕터 메뉴 */ ];

export default function Navbar() {
    // 반환 타입이 string | null 이므로 null 이면 빈 문자열 (TS 유니온 + ??)
    const pathname = usePathname() ?? '';

    // 현재 주소와 "가장 길게" 일치하는 메뉴 하나만 선택
    // /routing/posts/1 → '/routing' 이 아니라 '/routing/posts' 메뉴가 선택된다
    const activeHref = menus
        .flatMap((menu) => menu.items)                                    // 그룹을 풀어 메뉴 1차원 배열로
        .map((item) => ({ href: item.href, base: item.match ?? item.href }))
        .filter(({ base }) => pathname === base || pathname.startsWith(`${base}/`))
        .sort((a, b) => b.base.length - a.base.length)[0]?.href;           // 긴 것 우선, 없으면 undefined

    const isActive = (href: string) => href === activeHref;
    // ... menus.map 으로 Link 렌더링, isActive 면 className="active"
}
```

```mermaid
flowchart LR
    P["pathname<br/>/routing/posts/1"] --> F["filter<br/>일치하거나 base/로 시작"]
    F --> C1["/routing<br/>길이 8"]
    F --> C2["/routing/posts<br/>길이 14"]
    C1 --> S["sort<br/>길이 내림차순"]
    C2 --> S
    S --> R["[0]?.href<br/>/routing/posts 선택 ✅"]
```

> 💡 JavaScript 글에서 배운 `map` · `filter` · `sort` 체이닝과 TypeScript 글의 `?.` · `??`가 실전에서 한꺼번에 등장하는 예제다. `` startsWith(`${base}/`) ``처럼 끝에 `/`를 붙인 이유는 `/routing`이 `/routingXYZ` 같은 주소에 잘못 일치하지 않게 하기 위해서다.

### 추가로 알아두면 좋은 것 — 코드로 이동하기 `useRouter`

```tsx
'use client';
import { useRouter } from 'next/navigation';   // ⚠️ App Router는 'next/navigation' ('next/router'는 Pages Router용)

export default function LoginButton() {
    const router = useRouter();
    return <button onClick={() => router.push('/routing/posts')}>로그인 후 이동</button>;
}
```

| `next/navigation` 훅 | 하는 일 | react-router에서 |
|---|---|---|
| `useRouter()` | `push` · `replace` · `back` · `refresh` | `useNavigate()` |
| `usePathname()` | 현재 경로 문자열 | `useLocation().pathname` |
| `useSearchParams()` | 쿼리 스트링 읽기 (클라이언트) | `useSearchParams()` |
| `useParams()` | 동적 라우트 값 읽기 (클라이언트) | `useParams()` |

> 💡 모두 **훅**이라 클라이언트 컴포넌트에서만 쓴다. 서버 컴포넌트인 `page.tsx`에서는 훅 대신 props로 받은 `params`, `searchParams`를 쓴다 (7·8장). 서버에서 이동이 필요하면 `redirect('/경로')` 함수를 쓴다.

---

## 7. 동적 라우트 `[id]` — URL 경로 값 받기 ⭐

폴더 이름을 **`[변수명]`** 으로 만들면, 그 자리에 오는 어떤 값이든 하나의 `page.tsx`가 처리한다.

```
/routing/posts/1    →  params = { id: '1' }
/routing/posts/abc  →  params = { id: 'abc' }
```

먼저 목록 페이지에서 각 게시글로 링크를 건다.

```tsx
// app/(01_routing)/routing/posts/page.tsx  →  /routing/posts
import Link from 'next/link';
import { posts } from '@/lib/posts';

export default function PostListPage() {
    return (
        <>
            <h2>게시글 목록</h2>
            <ul>
                {posts.map(post => (
                    <li key={post.id}>
                        <Link href={`/routing/posts/${post.id}`}>
                            {post.id}번. {post.title}, 저자 : {post.author}
                        </Link>
                    </li>
                ))}
            </ul>
        </>
    );
}
```

```tsx
// app/(01_routing)/routing/posts/[id]/page.tsx  →  /routing/posts/1, /2, ...
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPost } from '@/lib/posts';

// [id] 폴더이므로 params 는 { id: string } 을 담은 Promise
type Props = {
    params: Promise<{ id: string }>;
};

export default async function PostDetailPage({ params }: Props) {
    const { id } = await params;              // Promise 를 풀고 구조 분해
    console.log('id :', id);                  // 브라우저가 아닌 "터미널"에 출력 (서버 컴포넌트)

    // URL 값은 항상 string → 숫자로 변환
    const post = getPost(Number(id));         // post: Post | undefined

    // 사용자가 /routing/posts/aslbdgiah 처럼 URL을 조작할 수 있다 → 없는 데이터면 404
    if (!post) notFound();

    // 여기서부터 post 는 Post 타입 (notFound 의 반환 타입이 never 라서)
    return (
        <>
            <h2>{post.title}</h2>
            <p>작성자 : {post.author}</p>
            <p className="box">{post.content}</p>
            <Link href="/routing/posts">목록으로</Link>
        </>
    );
}
```

### 꼭 알아야 할 두 가지

| 주의점 | 이유 | 코드 |
|---|---|---|
| **`params`는 Promise** | Next.js 15부터 비동기로 바뀌었고, **Next.js 16에서는 예전처럼 동기로 바로 꺼내는 호환 방식도 제거**되었다 | 컴포넌트를 `async`로 만들고 `await params` |
| **값은 항상 `string`** | URL은 문자열이다 | `Number(id)`로 변환. `Number('abc')`는 `NaN`이라 `getPost`가 `undefined` → 404 |

```mermaid
flowchart TB
    U["GET /routing/posts/100"] --> M["[id] 폴더에 매칭<br/>params = Promise of { id: '100' }"]
    M --> A["const { id } = await params<br/>id = '100' (string)"]
    A --> G["getPost(Number(id))"]
    G --> Q{"post가 있나?"}
    Q -->|"있음 (1~5)"| OK["게시글 화면 렌더링<br/>post: Post 로 좁혀짐"]
    Q -->|"없음 (100, abc)"| NF["notFound() 호출<br/>렌더링 즉시 중단"]
    NF --> P404["가장 가까운 not-found.tsx<br/>→ app/not-found.tsx (404)"]
```

### Spring MVC와 비교

```java
// Spring MVC
@GetMapping("/routing/posts/{id}")
public String detail(@PathVariable Long id, Model model) {
    Post post = postService.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    model.addAttribute("post", post);
    return "posts/detail";
}
```

| | Spring MVC | Next.js |
|---|---|---|
| 경로 변수 선언 | `{id}` in `@GetMapping` | **폴더 이름** `[id]` |
| 값 받기 | `@PathVariable Long id` | `const { id } = await params` |
| 타입 변환 | 프레임워크가 **자동** (`Long`) | **직접** `Number(id)` |
| 없는 데이터 | `orElseThrow(... NOT_FOUND)` | `if (!post) notFound()` |
| 화면 | `return "posts/detail"` (Thymeleaf) | JSX를 바로 `return` |

> 💡 **`notFound()`와 `never`**: `notFound()`는 내부에서 특수한 에러를 던져서 렌더링을 멈추므로 **절대 정상적으로 돌아오지 않는다.** 그래서 반환 타입이 `never`이고, TS는 `if (!post) notFound();` 아랫줄에서 `post`가 `undefined`일 수 없다고 판단한다. TypeScript 글의 **타입 좁히기**가 그대로 적용된 것이다.

### 404 화면 — `app/not-found.tsx`

```tsx
import Link from 'next/link';

// 1. 존재하지 않는 주소로 접속했을 때   2. 페이지에서 notFound() 를 호출했을 때
// (React 수업의 <Route path="*" element={<Error404/>}/> 역할)
export default function NotFound() {
    return (
        <>
            <h1>404 NOT FOUND</h1>
            <h3>준비가 안 된 페이지 입니다.</h3>
            <Link href="/">메인으로</Link>
        </>
    );
}
```

### 추가로 알아두면 좋은 것

```tsx
// 1) 자동 생성 타입 PageProps : 라우트 문자열만 주면 params 타입을 Next.js가 만들어 준다
//    (next dev / next build 시 타입이 생성됨)
export default async function Page(props: PageProps<'/routing/posts/[id]'>) {
    const { id } = await props.params;   // id: string
}

// 2) 빌드 시점에 미리 만들 페이지 목록 (정적 생성, 03장 렌더링 전략과 연결)
export async function generateStaticParams() {
    return posts.map((post) => ({ id: String(post.id) }));
}

// 3) 그 밖의 동적 세그먼트
//    [...slug]   → /docs/a/b/c   params = { slug: ['a', 'b', 'c'] }   (catch-all)
//    [[...slug]] → /docs 도 포함 (optional catch-all)
```

---

## 8. 쿼리 스트링 `searchParams`와 `next/form`

`page.tsx`는 props로 `params`(동적 라우트 값) 외에 **`searchParams`(`?` 뒤의 값)** 도 받는다. 마찬가지로 **Promise**다.

```
/routing/search?keyword=Next&page=2  →  searchParams = { keyword: 'Next', page: '2' }
```

```tsx
// app/(01_routing)/routing/search/page.tsx
import Form from 'next/form';
import Link from 'next/link';
import { posts } from '@/lib/posts';

type Props = {
    // ?keyword= 가 없을 수도 있으므로 선택적 속성
    searchParams: Promise<{ keyword?: string }>;
};

export default async function SearchPage({ searchParams }: Props) {
    // 구조 분해 + 기본값 : keyword 가 없으면(undefined) '' 사용
    const { keyword = '' } = await searchParams;

    // 제목에 keyword 가 포함된 게시글만 (빈 문자열은 모든 문자열에 포함 → 전체 목록)
    const result = posts.filter(post => post.title.includes(keyword));

    return (
        <>
            <h2>게시글 검색</h2>

            {/* GET 제출 → /routing/search?keyword=입력값 */}
            <Form action="/routing/search">
                {/* name 속성이 쿼리 스트링의 key 가 된다 ⭐ */}
                <input name="keyword" defaultValue={keyword} placeholder="제목 검색" />
                <button type="submit">검색</button>
            </Form>

            <p>검색어 : <b>{keyword || '(전체)'}</b> / 결과 {result.length}건</p>
            <ul>
                {result.map((post) => (
                    <li key={post.id}>
                        <Link href={`/routing/posts/${post.id}`}>{post.title}</Link>
                    </li>
                ))}
            </ul>
        </>
    );
}
```

```mermaid
sequenceDiagram
    autonumber
    participant U as 사용자
    participant F as Form (next/form)
    participant S as SearchPage (서버)
    U->>F: 입력 "App" 후 검색 클릭
    Note over F: input name="keyword"<br/>→ ?keyword=App 조립
    F->>S: /routing/search?keyword=App 로 이동 (새로고침 없이)
    Note over S: await searchParams<br/>→ { keyword: 'App' }<br/>posts.filter(제목에 포함)
    S-->>U: 결과 1건 (App Router 이해하기)
    Note over U: 주소창 URL을 복사해 공유하면<br/>상대도 같은 결과를 본다
```

| | Spring MVC | Next.js |
|---|---|---|
| 값 받기 | `@RequestParam(defaultValue = "") String keyword` | `const { keyword = '' } = await searchParams` |
| 없을 수도 있음 표시 | `required = false` | 타입에 `keyword?: string` |
| 폼 | `<form th:action="@{/search}" method="get">` | `<Form action="/routing/search">` |
| 이동 방식 | 전체 새로고침 | **새로고침 없이** (Link처럼) |

> 💡 **URL 자체가 상태(state)가 된다.** React에서는 검색어를 `useState`로 관리했지만, 여기서는 검색어가 **URL에 들어 있으므로** 상태 관리 코드가 필요 없다. 새로고침해도, 링크를 공유해도, 뒤로 가기를 해도 같은 결과가 나온다. 검색·필터·페이지 번호처럼 "공유할 만한 화면 상태"는 URL에 두는 것이 좋다.

### `value` vs `defaultValue` — 검색창에 왜 `defaultValue`를 썼나 ⭐

React 수업에서는 입력창을 이렇게 만들었다.

```jsx
// React 수업 방식 : 제어 컴포넌트 (controlled)
const [keyword, setKeyword] = useState('');
<input value={keyword} onChange={(e) => setKeyword(e.target.value)} />
```

입력할 때마다 `onChange` → `setKeyword` → 다시 렌더링 → `value`에 반영. **입력값의 주인이 React 상태**다. 그런데 검색 페이지는 **서버 컴포넌트**라서 `useState`도 `onChange`도 쓸 수 없다. 여기서 `value`만 쓰면 두 가지 문제가 생긴다.

```tsx
<input name="keyword" value={keyword} />
```

1. **입력이 안 된다.** `value`를 주면 React가 그 값으로 입력창을 고정한다. 값을 바꿔 줄 `onChange`가 없으니 키보드를 눌러도 글자가 그대로다. (콘솔 경고: *You provided a `value` prop to a form field without an `onChange` handler.*)
2. **값이 없을 때 꼬인다.** `?keyword=`가 없어서 `keyword`가 `undefined`면 `value={undefined}`는 "값을 주지 않은 것"과 같아 제어되지 않는 입력창이 된다. 나중에 값이 생기면 React가 "제어되지 않던 입력창이 제어 상태로 바뀌었다"고 경고한다. 그래서 수업 코드는 `const { keyword = '' } = await searchParams`로 **기본값 `''`** 를 먼저 잡았다.

**`defaultValue`는 "처음 보여줄 값만 넣어 주고, 그다음은 브라우저에 맡긴다"** 는 뜻이다(비제어 컴포넌트, uncontrolled).

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 250" width="100%" role="img" aria-label="제어 컴포넌트는 입력할 때마다 onChange로 useState를 바꾸고 다시 렌더링해서 value에 넣으므로 입력값의 주인이 React 상태이고 클라이언트 컴포넌트에서만 가능하다. 비제어 컴포넌트는 defaultValue로 처음 값만 넣고 이후 입력은 브라우저의 input이 보관하며, 제출할 때 name 속성으로 값을 읽어 URL의 쿼리 스트링이 되므로 서버 컴포넌트에서도 쓸 수 있다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx1-dv" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="250" rx="12" fill="#fbf8f1"/><text x="180" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#3d6a9e">value + onChange (제어)</text><text x="540" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">defaultValue (비제어)</text><line x1="360" y1="14" x2="360" y2="236" stroke="#d8d0c4" stroke-dasharray="4 4"/><g stroke-width="1.3" font-size="11.5" text-anchor="middle" fill="#2b2724"><rect x="40" y="50" width="120" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="100" y="70">키보드 입력</text><rect x="200" y="50" width="120" height="32" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="260" y="70" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">onChange</text><rect x="200" y="118" width="120" height="32" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="260" y="138" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">setKeyword</text><rect x="40" y="118" width="120" height="32" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="100" y="138">다시 렌더링 → value</text><rect x="395" y="50" width="130" height="32" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="460" y="70">defaultValue (처음 1번)</text><rect x="565" y="50" width="130" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="630" y="70">브라우저 input이 보관</text><rect x="565" y="118" width="130" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="630" y="138">제출 : name=keyword</text><rect x="395" y="118" width="130" height="32" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="460" y="138" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">?keyword=App</text></g><g stroke="#3a3530" stroke-width="1.3" fill="none"><path d="M160,66 L198,66" marker-end="url(#nx1-dv)"/><path d="M260,82 L260,116" marker-end="url(#nx1-dv)"/><path d="M200,134 L162,134" marker-end="url(#nx1-dv)"/><path d="M100,118 L100,84" marker-end="url(#nx1-dv)"/><path d="M525,66 L563,66" marker-end="url(#nx1-dv)"/><path d="M630,82 L630,116" marker-end="url(#nx1-dv)"/><path d="M565,134 L527,134" marker-end="url(#nx1-dv)"/></g><g font-size="11.5" text-anchor="middle"><text x="180" y="180" fill="#3d6a9e">입력값의 주인 = React 상태 (useState)</text><text x="180" y="200" fill="#5a534c">클라이언트 컴포넌트에서만 가능</text><text x="540" y="180" fill="#2f7f73">입력값의 주인 = 브라우저 → 제출 후엔 URL</text><text x="540" y="200" fill="#5a534c">서버 컴포넌트에서도 사용 가능</text></g><text x="360" y="232" text-anchor="middle" font-size="11" fill="#8a8178">검색 후 다시 그려질 때 defaultValue={keyword} 덕분에 입력창에 방금 검색어가 남아 있다</text></svg></div>

| | `value` (+ `onChange`) | `defaultValue` |
|---|---|---|
| 입력값의 주인 | React 상태 (`useState`) | 브라우저의 `<input>` |
| 입력할 때마다 | 다시 렌더링 | 렌더링 없음 |
| 값 꺼내기 | 상태 변수에서 바로 | 제출 시 `name`으로 (FormData · 쿼리 스트링) |
| 서버 컴포넌트 | ❌ 불가 | ✅ 가능 |
| 잘 맞는 곳 | 입력 중 실시간 검증, 글자 수 표시 | 검색창, 제출할 때만 값이 필요한 폼 |

> ⚠️ 수업 필기의 "`next/form`의 `Form`이 자체 상태관리를 한다"는 정확히는 **"상태관리를 하지 않아도 된다"** 이다. 입력 중의 값은 브라우저 `<input>`이 들고 있고, 제출하면 `Form`이 `name`을 key로 쿼리 스트링(`?keyword=입력값`)을 만들어 이동한다. 그 뒤로는 앞에서 본 것처럼 **URL이 상태**가 된다.

> ⚠️ `searchParams`의 값은 `string`뿐 아니라 같은 key가 여러 번 오면(`?tag=a&tag=b`) **`string[]`** 이 될 수도 있다. 정확한 타입은 `{ [key: string]: string | string[] | undefined }`다. 수업 예제처럼 쓸 key만 좁혀서 선언해도 되지만, 배열 가능성은 기억해 두자.

### `next/form`의 `Form` vs 일반 `<form>`

| | `<form action="/routing/search">` | `<Form action="/routing/search">` |
|---|---|---|
| 제출 시 | 브라우저 기본 GET → **전체 새로고침** | **클라이언트 측 이동** (레이아웃·상태 유지) |
| 미리 불러오기 | 없음 | 폼이 화면에 보이면 이동할 페이지의 로딩 UI를 prefetch |
| 쿼리 스트링 조립 | 브라우저가 `name=value`로 | 동일 |

---

## 9. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| Next.js | React **프레임워크**. 파일 기반 라우팅 · 서버 컴포넌트 · 데이터 페칭 · Server Actions |
| CSR vs SSR | React(Vite)는 빈 HTML + JS, Next.js는 **서버에서 완성된 HTML** (Ctrl+U로 확인) |
| App Router | `app/` 폴더. **폴더 = URL**, `page.tsx` = 화면, `export default` 필수 |
| 특수 파일 | `page` · `layout` · `not-found` · `loading` · `error` (layout → error → loading → page 순으로 감쌈) |
| 루트 레이아웃 | 필수 1개, `<html>` · `<body>` 직접 작성, `metadata`로 head 설정 |
| 중첩 레이아웃 | 폴더의 `layout.tsx`가 하위 전체에 적용, `{children}` = `<Outlet/>`, 이동해도 **유지** |
| 특수 폴더 | `_폴더` 라우팅 제외 · `(폴더)` URL에서 빠지는 그룹 · `[폴더]` 동적 값 |
| `Link` | 새로고침 없는 이동 + 배포 시 prefetch. 외부 링크만 `<a>` |
| 내비게이션 훅 | `usePathname` · `useRouter` · `useSearchParams` (`next/navigation`, 클라이언트 전용) |
| 동적 라우트 | `[id]` → `params: Promise<{ id: string }>`, `await` 후 `Number()` 변환 (= `@PathVariable`) |
| `notFound()` | 반환 타입 `never` → 아래에서 타입이 좁혀짐, 가장 가까운 `not-found.tsx` 표시 |
| searchParams | `searchParams: Promise<{ keyword?: string }>`, 기본값 구조 분해 (= `@RequestParam`) |
| `next/form` | GET 폼을 새로고침 없이 제출. **URL이 곧 상태** |

- **핵심 키워드** : App Router, 파일 기반 라우팅, `page.tsx`, `layout.tsx`, `{children}`, `metadata`, `not-found.tsx`, `loading.tsx`, `error.tsx`, 라우트 그룹, 프라이빗 폴더, `@` 경로 별칭, `Link`, prefetch, `usePathname`, `useRouter`, 동적 라우트, `params`(Promise), `notFound()`, `never`, `searchParams`, `next/form`, CSR, SSR
