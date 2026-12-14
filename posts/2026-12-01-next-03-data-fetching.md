---
title: "[Next.js] 03. 데이터 패칭과 렌더링 전략 — async 서버 컴포넌트, CSR·SSR·SSG·ISR, 스트리밍"
date: 2026-12-01
time: "09:03"
section: Study Notes
module: Module 3
categories: [Next.js]
tags: [Next.js, App Router, 데이터패칭, fetch, 서버컴포넌트, CSR, SSR, SSG, ISR, revalidate, loading.tsx, error.tsx, notFound, Suspense, 스트리밍, Promise.all, generateStaticParams]
summary: "useEffect 없이 async 서버 컴포넌트에서 await fetch로 데이터를 받고, loading·error 특수 파일, CSR·SSR·SSG·ISR 렌더링 전략과 fetch 캐시 옵션, Suspense 스트리밍, 포켓몬 도감 종합 예제까지"
---

> **이번 글에서 다루는 것**
> 1. **서버 컴포넌트에서 fetch**: `async` 컴포넌트 + `await` (useEffect 없이)
> 2. 같은 화면을 **CSR**(`useEffect` + `fetch`)로 만들어 비교하기
> 3. 특수 파일 **`loading.tsx`**(= Suspense)와 **`error.tsx`**(= ErrorBoundary)
> 4. **렌더링 전략**: HTML을 *언제* 만들 것인가 — CSR · SSR · SSG · ISR
> 5. **fetch 캐시 옵션**과 버전별 기본값, 정적/동적 렌더링이 갈리는 조건
> 6. **스트리밍**과 `<Suspense>`
> 7. **병렬 fetch**와 워터폴(`Promise.all`)
> 8. (종합) **포켓몬 도감**: `params`, `notFound()`, `Link`
>
> 02장에서 "컴포넌트가 서버에서 실행된다"는 것을 배웠다. 이번에는 그 서버 컴포넌트에서 **데이터를 가져오는 방법**과, 가져온 데이터로 만든 HTML을 **언제 만들고 얼마나 재사용할지** 정하는 방법을 정리한다. 수업 프로젝트는 `next ^16.4` + `react ^19.3` 기준이다.

**Next.js 시리즈**: 01. App Router 라우팅 → 02. 서버·클라이언트 컴포넌트 → **03. 데이터 패칭과 렌더링 전략** → 04. Server Actions

```
next-app-skeleton
├── app
│   ├── layout.tsx                          ← 루트 레이아웃 (Navbar + children)
│   ├── not-found.tsx                       ← notFound() 호출 시 보이는 404 화면
│   └── (03_fetching)/fetching
│       ├── page.tsx                        ← async 서버 컴포넌트에서 await fetch
│       ├── loading.tsx                     ← 로딩 화면 (= Suspense fallback)
│       ├── error.tsx                       ← 에러 화면 ('use client', reset)
│       ├── _components/UserCard.tsx        ← 서버·클라이언트 양쪽에서 쓰는 카드
│       ├── csr/page.tsx                    ← 같은 화면을 useEffect + fetch(CSR)로
│       ├── strategy
│       │   ├── page.tsx                    ← CSR / SSR / SSG / ISR 설명
│       │   ├── _components/RenderInfo.tsx  ← 렌더링 시각 + 무작위 게시글
│       │   ├── ssg/page.tsx                ← dynamic = 'force-static'
│       │   ├── ssr/page.tsx                ← dynamic = 'force-dynamic'
│       │   └── isr/page.tsx                ← revalidate = 10
│       ├── streaming/page.tsx              ← <Suspense>로 부분 스트리밍
│       └── pokemon/[id]/page.tsx           ← 종합: 포켓몬 도감
├── lib/users.ts                            ← User 타입
├── next.config.ts                          ← 기본값 (설정 없음)
└── package.json                            ← next ^16.4 · react ^19.3
```

---

## 1. 서버 컴포넌트에서 fetch — `async` 컴포넌트 + `await`

React 수업에서는 데이터를 이렇게 받았다.

```jsx
// React 수업 (06_fetch.jsx) : 브라우저에서 실행
const [users, setUsers] = useState([]);
useEffect(() => {
    async function loadUsers() {
        const res = await fetch('https://jsonplaceholder.typicode.com/users');
        setUsers(await res.json());
    }
    loadUsers();
}, []);
if (users.length === 0) return <h3>불러오는 중...</h3>;
```

Next.js의 서버 컴포넌트는 **컴포넌트 함수 자체를 `async`로** 만들 수 있다. 그래서 `await`로 데이터를 받고 그대로 그리면 끝이다.

```tsx
// app/(03_fetching)/fetching/page.tsx — TODO 1, 2 완성본
import type { User } from '@/lib/users';
import UserCard from './_components/UserCard';

export default async function FetchingPage() {
    // loading.tsx 를 확인하기 위한 1초 지연 (실제 코드에서는 사용하지 않는다)
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // TODO 1 : await fetch 로 회원 목록 받기
    const res = await fetch('https://jsonplaceholder.typicode.com/users');

    // TODO 2 : fetch 는 404·500 에도 에러를 던지지 않는다 → 직접 확인해서 throw
    if (!res.ok) {
        throw new Error(`회원 목록을 불러오지 못했습니다. (${res.status})`);
    }

    const users: User[] = await res.json();

    return (
        <>
            <h1>03. 서버 컴포넌트에서 데이터 가져오기</h1>
            <div>
                {users.map((user) => (
                    <UserCard key={user.id} user={user} />
                ))}
            </div>
        </>
    );
}
```

`useState`, `useEffect`, 의존성 배열, "로딩 중" state가 **전부 사라졌다**. 로딩 화면은 같은 폴더의 `loading.tsx`가, 에러 화면은 `error.tsx`가 대신 맡는다(3장).

### 어디서 실행되는가: 두 방식의 타이밍 비교

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant N as Next 서버
    participant A as jsonplaceholder API
    Note over B,A: CSR (/fetching/csr) - React 수업 방식
    B->>N: GET /fetching/csr
    N-->>B: HTML (불러오는 중... 만 있음) + JS 번들
    Note over B: JS 다운로드 · 실행 (하이드레이션)
    B->>A: useEffect 안에서 fetch /users
    A-->>B: JSON
    Note over B: setUsers → 다시 렌더링<br/>이제서야 회원 목록 표시
```

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant N as Next 서버
    participant A as jsonplaceholder API
    Note over B,A: 서버 컴포넌트 (/fetching)
    B->>N: GET /fetching
    N->>A: await fetch /users (서버끼리 통신)
    A-->>N: JSON
    Note over N: async 컴포넌트가 HTML 완성
    N-->>B: 회원 목록이 채워진 HTML
    Note over B: 바로 화면 표시<br/>fetch 코드는 JS 번들에 없음
```

| | CSR (`/fetching/csr`) | 서버 컴포넌트 (`/fetching`) |
|---|---|---|
| `fetch`를 실행하는 곳 | **브라우저** | **서버** |
| 서버가 보낸 HTML(페이지 소스 보기) | "불러오는 중..."만 있음 | 회원 목록이 **이미 들어 있음** |
| 네트워크 탭에 jsonplaceholder 요청 | 보인다 | **보이지 않는다** (서버끼리 통신) |
| 필요한 것 | `'use client'`, `useState`, `useEffect` | `async` / `await` 뿐 |
| API 주소 · 인증 키 노출 | 브라우저에 노출 | 노출되지 않음 |
| 데이터 요청 코드 | JS 번들에 포함 | 번들에 포함되지 않음 (JS 용량 감소) |
| SEO | 불리 (크롤러가 빈 HTML을 볼 수 있음) | 유리 |

> 💡 **Spring MVC + Thymeleaf와 같은 그림이다.** 컨트롤러에서 `model.addAttribute("users", userService.findAll())` 하고 템플릿에서 `th:each`로 그리면, 브라우저는 데이터가 채워진 HTML을 받는다. async 서버 컴포넌트는 **"컨트롤러 + 템플릿"을 컴포넌트 하나로 합친 것**이라고 보면 된다. 차이는 그 결과가 React 컴포넌트 트리라서 화면 일부만 교체하거나 클라이언트 컴포넌트와 섞을 수 있다는 점이다.

### `fetch`는 404에도 에러를 던지지 않는다

| 상황 | `fetch`의 동작 | `res.ok` |
|---|---|---|
| 200 ~ 299 응답 | 정상 resolve | `true` |
| 404, 500 등 응답 | **정상 resolve** (에러 아님!) | `false` |
| 네트워크 끊김, DNS 실패 | reject (TypeError 발생) | — |

그래서 `res.ok`를 직접 확인하고 `throw`해야 `error.tsx`가 동작한다. 수업 TODO 2처럼 주소를 `users` → `userss`로 일부러 틀리게 바꿔 보면 404가 나고, 에러 화면이 보인다.

> 💡 Java의 `RestTemplate`은 4xx/5xx에서 `HttpClientErrorException`을 던지지만, 브라우저 표준 `fetch`는 **"응답을 받았으면 성공"** 으로 본다. Spring의 `WebClient`에서 `.retrieve()` 대신 `.exchangeToMono()`를 쓴 것과 비슷하다.

### 추가로 알아두면 좋은 것

- **서버 fetch는 절대 URL이 필요하다.** 브라우저는 현재 주소를 기준으로 `/api/users`를 해석하지만, 서버에는 "현재 주소"가 없다. `fetch('/api/users')`는 서버 컴포넌트에서 실패한다.
- **내 서버의 Route Handler를 서버 컴포넌트에서 fetch하지 말자.** 같은 서버 안이라면 HTTP를 한 번 더 거칠 이유가 없다. DB 조회 함수나 `lib/`의 함수를 **직접 호출**하면 된다 (04장의 `getTodos()`가 그렇다).
- **환경 변수**: `process.env.API_KEY`처럼 접두사가 없는 변수는 **서버에서만** 읽힌다. `NEXT_PUBLIC_`으로 시작하는 변수만 브라우저 번들에 들어간다. 비밀 키는 절대 `NEXT_PUBLIC_`을 붙이지 않는다.
- **요청 메모이제이션**: 한 번의 렌더링 안에서 여러 컴포넌트가 **같은 URL로 GET fetch**를 하면 Next.js(React)가 한 번만 실제로 요청한다. 그래서 "데이터를 위에서 받아 props로 내려줘야 하나?" 고민할 필요가 줄어든다. 필요한 컴포넌트가 각자 fetch해도 된다.

---

## 2. CSR 페이지 — React 수업 방식 그대로 비교하기

`/fetching/csr`은 같은 화면을 **React 수업 방식**으로 만든 페이지다.

```tsx
// app/(03_fetching)/fetching/csr/page.tsx — TODO 1 완성본
'use client';

import { useEffect, useState } from 'react';
import type { User } from '@/lib/users';
import UserCard from '../_components/UserCard';

export default function CsrPage() {
    // TODO 1 : 제네릭으로 User[] 지정 (없으면 never[] 로 추론되어 setUsers(json) 에 빨간 줄)
    const [users, setUsers] = useState<User[]>([]);

    useEffect(() => {
        async function loadUsers() {
            const res = await fetch('https://jsonplaceholder.typicode.com/users');
            const json: User[] = await res.json();
            setUsers(json);
        }
        loadUsers();
    }, []);

    if (users.length === 0) return <h3>불러오는 중... (useEffect 방식)</h3>;

    return (/* ... UserCard 목록 ... */);
}
```

> ⚠️ **`useState([])`의 함정**: 빈 배열 리터럴만 주면 TypeScript는 원소 타입을 알 수 없어서 `never[]`(아무것도 넣을 수 없는 배열)로 추론한다. `useState<User[]>([])`처럼 **제네릭으로 타입을 알려줘야** 한다.

### 같은 `UserCard`를 양쪽에서 쓴다

`UserCard.tsx`에는 `'use client'`가 없다. 그런데 서버 페이지(`/fetching`)와 클라이언트 페이지(`/fetching/csr`) 양쪽에서 import된다.

| import한 쪽 | `UserCard`의 동작 |
|---|---|
| 서버 컴포넌트 (`/fetching/page.tsx`) | 서버 컴포넌트로 실행 → HTML만 전송, JS 없음 |
| 클라이언트 컴포넌트 (`/fetching/csr/page.tsx`) | 클라이언트 번들에 포함되어 브라우저에서도 실행 |

훅도, 서버 전용 기능도 쓰지 않는 **순수한 표시용 컴포넌트**는 이렇게 양쪽에서 재사용할 수 있다. (`'use client'`는 "이 파일부터 아래로는 클라이언트"라는 **경계 선언**이기 때문이다 — 02장)

> 💡 **CSR은 언제 쓸까?** 로그인한 사용자만 보는 화면, 실시간으로 자주 바뀌는 데이터, 검색엔진 노출이 필요 없는 관리자 화면 등. 실무에서는 `useEffect` + `fetch`를 직접 쓰기보다 **TanStack Query**나 **SWR** 같은 라이브러리로 캐싱 · 재시도 · 경쟁 상태(race condition)를 처리하는 경우가 많다.

---

## 3. `loading.tsx`와 `error.tsx` — 로딩 · 에러 화면을 파일로

### `loading.tsx` = 페이지를 감싼 `<Suspense>`

```tsx
// app/(03_fetching)/fetching/loading.tsx
export default function Loading() {
    return (
        <>
            <h3>불러오는 중...</h3>
            <p>(app/(03_fetching)/fetching/loading.tsx)</p>
        </>
    );
}
```

`page.tsx`가 `await`로 데이터를 기다리는 동안 이 화면이 **먼저** 전송되고, 데이터가 준비되면 실제 페이지로 교체된다. React 수업의 `if (users.length === 0) return <h3>불러오는 중...</h3>`을 대신한다.

### `error.tsx` = 페이지를 감싼 ErrorBoundary

```tsx
// app/(03_fetching)/fetching/error.tsx
'use client';   // ← 반드시 클라이언트 컴포넌트

type Props = {
    error: Error & { digest?: string };
    reset: () => void;
};

export default function FetchingError({ error, reset }: Props) {
    return (
        <>
            <h3 className="error">에러가 발생했습니다.</h3>
            <p>{error.message}</p>
            <button onClick={() => reset()}>다시 시도</button>
        </>
    );
}
```

| 규칙 | 이유 |
|---|---|
| 반드시 `'use client'` | ErrorBoundary는 클라이언트에서 동작하고, "다시 시도" 버튼에 `onClick`이 필요하다 |
| props로 `error`, `reset`을 받는다 | `reset()` = 에러가 난 영역을 **다시 렌더링 시도** |
| `error.digest` | 서버 로그에서 같은 에러를 찾기 위한 식별자 |
| 배포(production) 환경 | 보안을 위해 서버 에러의 **실제 메시지 대신 일반 메시지**가 전달된다 (`digest`로 서버 로그와 대조) |

### 파일들이 만들어 내는 실제 구조

Next.js는 특수 파일을 보고 다음과 같은 컴포넌트 트리를 자동으로 만든다.

```tsx
<Layout>                                 {/* layout.tsx : 이동해도 유지 */}
    <ErrorBoundary fallback={<Error />}> {/* error.tsx */}
        <Suspense fallback={<Loading />}>{/* loading.tsx */}
            <Page />                     {/* page.tsx */}
        </Suspense>
    </ErrorBoundary>
</Layout>
```

```mermaid
flowchart TB
    L["layout.tsx (Navbar 포함)<br/>에러가 나도 그대로 유지"] --> E["error.tsx<br/>= ErrorBoundary"]
    E --> S["loading.tsx<br/>= Suspense fallback"]
    S --> P["page.tsx<br/>async 서버 컴포넌트"]
    P -.->|"await 중"| S
    P -.->|"throw new Error"| E
    P -.->|"notFound() 호출"| NF["가장 가까운 not-found.tsx"]
```

에러가 나도 **이 영역만** 에러 화면으로 바뀌고 `Navbar`는 그대로 남는다. Spring의 `@ControllerAdvice` + `@ExceptionHandler`가 "에러를 받아 에러 페이지로" 보내는 것과 목적은 같지만, Next.js는 **화면의 일부 영역 단위**로 에러를 가둔다는 점이 다르다.

### 추가로 알아두면 좋은 것

- **하위 폴더에도 적용된다.** `/fetching/loading.tsx`는 `/fetching/csr`, `/fetching/strategy/...`, `/fetching/streaming`에도 적용된다. 하위 폴더에 같은 파일을 두면 더 가까운 것이 이긴다.
- **같은 폴더의 `layout.tsx` 에러는 잡지 못한다.** ErrorBoundary가 레이아웃 *안쪽*에 있기 때문이다. 레이아웃 에러는 **상위 폴더의 `error.tsx`** 가, 루트 레이아웃의 에러는 **`app/global-error.tsx`** 가 처리한다.
- **이벤트 핸들러 안의 에러는 잡지 않는다.** ErrorBoundary는 *렌더링 중* 발생한 에러만 잡는다. `onClick` 안의 에러는 `try/catch`로 직접 처리한다.
- **`notFound()`** 는 에러가 아니라 404 신호다. `error.tsx`가 아니라 가장 가까운 **`not-found.tsx`** 를 보여준다 (8장 포켓몬 도감).

---

## 4. 렌더링 전략 — HTML을 *언제* 만들 것인가 ⭐

데이터를 가져와 HTML을 만드는 것까지는 같다. 전략의 차이는 **"그 HTML을 언제 만들고, 얼마나 재사용하느냐"** 다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 340" width="100%" role="img" aria-label="SSG, ISR, SSR, CSR이 HTML을 만드는 시점을 빌드 시점과 요청 시점으로 나누어 비교한 타임라인" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx3-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="340" rx="12" fill="#fbf8f1"/><text x="175" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">빌드 시점</text><text x="477" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#3d6a9e">요청 시점 (배포 후)</text><g font-size="11" fill="#6b625a" text-anchor="middle"><text x="175" y="52" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">npm run build</text><text x="305" y="52">요청 1 (+3초)</text><text x="420" y="52">요청 2 (+5초)</text><text x="535" y="52">요청 3 (+12초)</text><text x="650" y="52">요청 4 (+13초)</text></g><line x1="240" y1="18" x2="240" y2="300" stroke="#d8d0c4" stroke-dasharray="4 4"/><g font-size="15" font-weight="700" fill="#2b2724"><text x="24" y="93">SSG</text><text x="24" y="153">ISR</text><text x="24" y="213">SSR</text><text x="24" y="273">CSR</text></g><g font-size="10.5" fill="#6b625a"><text x="24" y="109">force-static</text><text x="24" y="169">revalidate 10</text><text x="24" y="229">force-dynamic</text><text x="24" y="289">use client</text></g><g stroke-width="1.3"><rect x="125" y="66" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="255" y="66" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="370" y="66" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="485" y="66" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="600" y="66" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="125" y="126" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="255" y="126" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="370" y="126" width="100" height="44" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="485" y="126" width="100" height="44" rx="7" fill="#fbecd6" stroke="#c47f22"/><rect x="600" y="126" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="125" y="186" width="100" height="44" rx="7" fill="none" stroke="#d8d0c4" stroke-dasharray="4 3"/><rect x="255" y="186" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="370" y="186" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="485" y="186" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="600" y="186" width="100" height="44" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="125" y="246" width="100" height="44" rx="7" fill="#fff" stroke="#8a8178"/><rect x="255" y="246" width="100" height="44" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="370" y="246" width="100" height="44" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="485" y="246" width="100" height="44" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="600" y="246" width="100" height="44" rx="7" fill="#f8e1dc" stroke="#b5523b"/></g><g font-size="12" text-anchor="middle" fill="#2b2724"><text x="175" y="93" font-weight="700" fill="#3d6a9e">HTML 생성</text><text x="305" y="93">재사용</text><text x="420" y="93">재사용</text><text x="535" y="93">재사용</text><text x="650" y="93">재사용</text><text x="175" y="153" font-weight="700" fill="#3d6a9e">HTML v1 생성</text><text x="305" y="153">v1 재사용</text><text x="420" y="153">v1 재사용</text><text x="650" y="153" font-weight="700" fill="#3d6a9e">v2 응답</text><text x="175" y="213" fill="#8a8178">(만들지 않음)</text><text x="305" y="213" font-weight="700" fill="#3d6a9e">HTML 생성</text><text x="420" y="213" font-weight="700" fill="#3d6a9e">HTML 생성</text><text x="535" y="213" font-weight="700" fill="#3d6a9e">HTML 생성</text><text x="650" y="213" font-weight="700" fill="#3d6a9e">HTML 생성</text><text x="175" y="273">빈 껍데기 HTML</text></g><g font-size="10.5" text-anchor="middle" fill="#2b2724"><text x="535" y="144">v1 응답 +</text><text x="535" y="160" fill="#c47f22" font-weight="700">뒤에서 v2 생성</text><text x="305" y="264">브라우저 JS 실행</text><text x="305" y="280">→ fetch → 그리기</text><text x="420" y="264">브라우저 JS 실행</text><text x="420" y="280">→ fetch → 그리기</text><text x="535" y="264">브라우저 JS 실행</text><text x="535" y="280">→ fetch → 그리기</text><text x="650" y="264">브라우저 JS 실행</text><text x="650" y="280">→ fetch → 그리기</text></g><line x1="255" y1="315" x2="705" y2="315" stroke="#3a3530" stroke-width="1.5" marker-end="url(#nx3-a1)"/><text x="255" y="332" font-size="11" fill="#6b625a">시간 →  (ISR은 10초가 지난 뒤 첫 요청이 재생성을 시작한다)</text></svg></div>

| | CSR | SSR | SSG | ISR |
|---|---|---|---|---|
| 이름 | Client Side Rendering | Server Side Rendering | Static Site Generation | Incremental Static Regeneration |
| HTML을 만드는 시점 | 브라우저에서 JS 실행 후 | **요청마다** 서버에서 | **빌드할 때 한 번** | 빌드 + **정해진 시간마다** 다시 |
| TTFB (첫 바이트까지) | 빠름 (빈 껍데기) | 느림 (데이터를 기다림) | **가장 빠름** (CDN 캐시 가능) | 빠름 |
| 첫 화면에 데이터가 보이는 시점 | 늦음 (JS + API 왕복 후) | HTML 도착 즉시 | HTML 도착 즉시 | HTML 도착 즉시 |
| SEO | 불리 | 유리 | 유리 | 유리 |
| 데이터 신선도 | 항상 최신 | 항상 최신 | 빌드 시점에 **고정** | 최대 N초 늦을 수 있음 |
| 서버 부담 | 낮음 (API만) | **높음** | 최소 | 낮음 |
| 사용자별 화면 | 가능 | 가능 | 불가 (모두 같은 HTML) | 불가 |
| 사용 예 | 관리자 화면, 마이페이지 | 실시간 주문 현황, 검색 결과 | 회사 소개, 공지, 블로그 글 | 상품 목록, 뉴스 목록 |

> 💡 **Spring 개발자 관점**: Thymeleaf로 매 요청 렌더링하던 것이 **SSR**이다. `static/` 폴더의 HTML 파일이 **SSG**에 가깝고, 렌더링 결과를 `@Cacheable` + TTL 10초로 캐싱한 것이 **ISR**의 느낌이다.

### App Router에서 전략을 정하는 방법 ① — 라우트 세그먼트 설정

페이지(또는 레이아웃) 파일에서 **약속된 이름의 변수를 export** 하면 된다. 수업 TODO의 정답이다.

```tsx
// strategy/ssg/page.tsx — SSG
export const dynamic = 'force-static';

// strategy/ssr/page.tsx — SSR
export const dynamic = 'force-dynamic';

// strategy/isr/page.tsx — ISR (10초)
export const revalidate = 10;
```

세 페이지는 모두 같은 `RenderInfo` 컴포넌트를 그린다. `RenderInfo`는 **렌더링 시각**과 **무작위 번호(1~100)의 게시글**을 보여 주므로, 새로고침했을 때 값이 바뀌는지로 "HTML이 새로 만들어졌는가"를 눈으로 확인할 수 있다.

```tsx
// strategy/_components/RenderInfo.tsx (요약)
export default async function RenderInfo({ strategy, description }: Props) {
    const randomId = Math.floor(Math.random() * 100) + 1;
    const res = await fetch(`https://jsonplaceholder.typicode.com/posts/${randomId}`);
    const post: RandomPost = await res.json();
    return (/* 렌더링 시각 : new Date().toLocaleTimeString('ko-KR') / 게시글 N번 */);
}
```

| 페이지 | 새로고침(F5)했을 때 |
|---|---|
| `/fetching/strategy/ssg` | 계속 **같은 값** (빌드 때 만든 HTML 재사용) |
| `/fetching/strategy/ssr` | 새로고침할 때마다 **바뀜** |
| `/fetching/strategy/isr` | 10초가 지난 뒤 **두 번** 새로고침하면 바뀜 |

> ⚠️ **개발 모드에서는 차이가 보이지 않는다!** `npm run dev`는 코드 수정을 바로 반영하려고 **모든 페이지를 요청마다 새로** 만든다. 전략의 차이는 반드시 배포용으로 빌드해서 확인한다.
> ```bash
> npm run build   # 빌드 로그의 라우트 목록에서 ○ (Static) / ƒ (Dynamic) 표시를 확인
> npm run start   # http://localhost:3000/fetching/strategy
> ```

### ISR의 동작 — stale-while-revalidate

ISR에서 "10초가 지나고 **두 번** 새로고침해야 바뀐다"는 것이 가장 헷갈린다. 10초가 지난 뒤의 첫 요청은 **일단 예전 HTML로 빠르게 응답**하고, 새 HTML은 **뒤에서** 만들기 때문이다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant N as Next 서버 (캐시)
    participant A as 데이터 API
    Note over N: 0초 - npm run build 로 HTML v1 생성
    U->>N: 요청 (3초)
    N-->>U: HTML v1 (캐시 HIT)
    U->>N: 요청 (12초, 10초 경과)
    N-->>U: HTML v1 (오래됐지만 일단 응답)
    N->>A: 백그라운드에서 다시 fetch
    A-->>N: 새 데이터
    Note over N: HTML v2 로 교체 저장
    U->>N: 요청 (13초)
    N-->>U: HTML v2
```

> 💡 **왜 이렇게 할까?** 재생성을 기다리게 하면 그 사용자만 SSR처럼 느려진다. "조금 오래된 데이터를 빠르게 주고, 다음 사람부터 새것을 준다"는 절충이다. 그래서 `revalidate`는 "**최대** 이만큼까지 오래된 데이터를 허용하겠다"는 뜻으로 읽으면 정확하다.

### Pages Router(예전 방식)와의 대응

기존 프로젝트나 옛 블로그 글에서는 다음 함수들을 보게 된다.

| Pages Router | App Router | 전략 |
|---|---|---|
| `getStaticProps` | 기본값(동적 API 없음) 또는 `dynamic = 'force-static'` | SSG |
| `getStaticProps` + `revalidate: 10` | `export const revalidate = 10` | ISR |
| `getServerSideProps` | `dynamic = 'force-dynamic'` 또는 동적 API 사용 | SSR |
| `getStaticPaths` | `generateStaticParams` | 동적 경로 미리 만들기 (8장) |

---

## 5. fetch 캐시 옵션과 정적/동적 렌더링이 갈리는 조건

### App Router에서 전략을 정하는 방법 ② — fetch 옵션 (요청 단위)

```tsx
fetch(url, { cache: 'force-cache' });        // 결과를 저장해서 재사용 (SSG처럼)
fetch(url, { cache: 'no-store' });           // 매번 새로 요청 (SSR처럼, 라우트도 동적이 됨)
fetch(url, { next: { revalidate: 10 } });    // 10초 동안 재사용 후 재검증 (ISR처럼)
fetch(url, { next: { tags: ['posts'] } });   // 태그를 붙여 두고 revalidateTag 로 무효화
```

| 옵션 | 의미 | Spring 비유 |
|---|---|---|
| `cache: 'force-cache'` | 결과를 서버의 **Data Cache**에 저장해 재사용 | `@Cacheable` (만료 없음) |
| `cache: 'no-store'` | 매번 원본에 요청. 이 fetch가 있으면 **라우트가 동적**이 된다 | 캐시 없음 |
| `next: { revalidate: N }` | N초 동안 재사용, 지나면 재검증 | `@Cacheable` + TTL |
| `next: { tags: [...] }` | 태그 단위로 무효화 가능 (04장 Server Actions에서 사용) | `@CacheEvict` 대상 키 |
| 옵션 없음 (Next 15 이후) | **캐시하지 않는다.** 단, 라우트가 정적이면 빌드 때 1번 실행되어 그 결과가 HTML에 고정된다 | — |

> ⚠️ **마지막 줄이 중요하다.** 수업의 `RenderInfo`는 fetch에 옵션을 주지 않았다. 그래서 수업 주석처럼 "이 컴포넌트의 fetch도 페이지의 렌더링 전략 설정(`dynamic`, `revalidate`)을 그대로 따른다". SSG 페이지에서는 빌드 때 한 번, SSR 페이지에서는 요청마다, ISR 페이지에서는 10초마다 실행된다.

### 버전에 따라 기본값이 바뀌었다

| 버전 | fetch 기본 동작 | 함께 알아둘 변화 |
|---|---|---|
| Next 13 · 14 | **`force-cache`** (기본으로 캐싱) | "왜 데이터가 안 바뀌지?" 혼란이 많았다 |
| Next 15 | **캐시하지 않음** | `params`, `searchParams`, `cookies()`, `headers()`가 **비동기(Promise)** 로 바뀜 |
| **Next 16 (이 수업)** | 캐시하지 않음 (15와 같음) | 동기 접근 호환이 제거되어 `await params`가 필수. **Cache Components**(`next.config`의 `cacheComponents: true` + `'use cache'` 지시어)가 옵트인으로 도입 |

> 💡 **Cache Components (Next 16, 참고)**: 켜면 "기본은 요청 시점 실행, 캐시하고 싶은 함수·컴포넌트에만 `'use cache'`를 붙인다"는 모델로 바뀐다. 이때는 `dynamic`/`revalidate` 세그먼트 설정 대신 `'use cache'` + `cacheLife()`를 쓴다. 수업 프로젝트의 `next.config.ts`는 비어 있으므로(설정 없음) **이 글의 방식(세그먼트 설정 + fetch 옵션)** 이 그대로 적용된다. 인터넷 예제를 볼 때 어느 모델인지 먼저 확인하자.

### 정적 렌더링 vs 동적 렌더링 — 무엇이 라우트를 동적으로 만드나

아무 설정을 하지 않으면 Next.js는 **가능한 한 정적(SSG)** 으로 만들려고 한다. 다음 중 하나라도 있으면 그 라우트는 **동적(요청마다 렌더링)** 이 된다.

```mermaid
flowchart TB
    Q0["next build 가 라우트를 검사"] --> Q1{"dynamic = 'force-dynamic' ?"}
    Q1 -->|예| D["ƒ 동적 렌더링<br/>요청마다 HTML 생성 (SSR)"]
    Q1 -->|아니오| Q2{"cookies() · headers() · connection()<br/>searchParams 를 쓰는가?"}
    Q2 -->|예| D
    Q2 -->|아니오| Q3{"fetch 에 cache: 'no-store' ?"}
    Q3 -->|예| D
    Q3 -->|아니오| Q4{"revalidate 설정이 있는가?"}
    Q4 -->|예| I["○ 정적 + 주기적 재생성 (ISR)"]
    Q4 -->|아니오| S["○ 정적 렌더링 (SSG)<br/>빌드 때 HTML 생성"]
```

| 동적으로 만드는 것 | 이유 |
|---|---|
| `cookies()`, `headers()` | 로그인 정보처럼 **요청마다 다른 값**을 읽는다 |
| `searchParams` prop | `?q=검색어`는 요청이 와야 알 수 있다 (01장 검색 페이지) |
| `connection()` | "여기부터는 요청 시점에 실행"이라고 명시 |
| `fetch(..., { cache: 'no-store' })` | 매번 새 데이터가 필요하다고 선언 |
| `export const dynamic = 'force-dynamic'` | 라우트 전체를 강제로 동적으로 |

> 💡 **SSG 페이지 주석의 의미**: "동적 API를 사용하지 않는 페이지는 아무 설정을 하지 않아도 정적 페이지(SSG)로 만든다." 즉 1장의 `/fetching`도 빌드하면 **정적 페이지**가 된다! 빌드 때 jsonplaceholder를 한 번 호출해 HTML을 만들어 두고, 이후에는 그 HTML을 재사용한다. 회원 목록이 바뀌어도 반영되지 않는다는 뜻이므로, 항상 최신이어야 하면 `no-store`나 `revalidate`를 명시해야 한다.

> ⚠️ 반대로 `dynamic = 'force-static'`을 준 페이지에서 `cookies()`나 `headers()`를 호출하면 **빈 값**이 돌아온다. 빌드 때는 요청이 없기 때문이다.

---

## 6. 스트리밍과 `<Suspense>` — 준비된 부분부터 먼저 보내기

SSR의 약점은 **페이지 안의 데이터를 전부 받아야 HTML을 보낼 수 있다**는 것이다. 가장 느린 API 하나 때문에 페이지 전체가 늦게 보인다.

**스트리밍**은 HTML을 한 번에 보내지 않고 **조각(chunk)으로 나누어** 보낸다. 준비된 부분부터 먼저 보내고, 느린 부분은 준비되는 대로 이어서 보낸다. 방법은 느린 컴포넌트를 `<Suspense fallback={...}>`으로 감싸기만 하면 된다.

```tsx
// app/(03_fetching)/fetching/streaming/page.tsx — TODO 2 완성본
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';   // 빌드 후에도 요청마다 만들어야 스트리밍을 볼 수 있다

async function SlowBox({ label, delay }: SlowBoxProps) {
    await sleep(delay);   // 느린 API 흉내
    return <div className="box">{label} 데이터 도착! ({delay / 1000}초 걸림)</div>;
}

export default function StreamingPage() {
    return (
        <>
            <h1>03. 스트리밍 (Suspense)</h1>
            <p>이 문장은 바로 보인다. 아래 영역들은 준비되는 순서대로 나타난다.</p>

            <Suspense fallback={<div className="box">A 불러오는 중...</div>}>
                <SlowBox label="A" delay={1000} />
            </Suspense>
            <Suspense fallback={<div className="box">B 불러오는 중...</div>}>
                <SlowBox label="B" delay={3000} />
            </Suspense>
        </>
    );
}
```

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant N as Next 서버
    B->>N: GET /fetching/streaming
    Note over N: SlowBox A, B 동시에 시작
    N-->>B: 1번째 조각 - 제목, 문장, fallback 두 개
    Note over B: 0초 - 바로 화면 표시
    N-->>B: 2번째 조각 - A 의 실제 HTML
    Note over B: 1초 - A 의 fallback 이 내용으로 교체
    N-->>B: 3번째 조각 - B 의 실제 HTML
    Note over B: 3초 - B 교체, 응답 종료
```

| | TODO 1 (Suspense 없음) | TODO 2 (각각 Suspense) |
|---|---|---|
| 제목·문장이 보이는 시점 | 3초 후 | **즉시** |
| A가 보이는 시점 | 3초 후 | **1초 후** |
| B가 보이는 시점 | 3초 후 | 3초 후 |
| 응답 방식 | 다 만들고 한 번에 | 조각으로 이어서 (HTTP 연결 유지) |

> 💡 **TODO 1에서 실제로 보이는 화면**: 수업 주석은 "3초 동안 페이지 전체가 보이지 않는다"인데, 실제로 돌려 보면 3초 동안 **`/fetching/loading.tsx`의 "불러오는 중..."** 이 보인다. 상위 폴더의 `loading.tsx`가 하위 페이지 전체를 감싸는 Suspense이기 때문이다(3장). 즉 `loading.tsx`는 **페이지 전체**를, `<Suspense>`를 직접 쓰면 **원하는 부분만** 따로 로딩 처리하는 것이다.

> 💡 TODO 1에서도 기다리는 시간이 **1 + 3 = 4초가 아니라 3초**인 점에 주목하자. 형제 컴포넌트인 두 `SlowBox`는 **동시에** 렌더링을 시작한다. 4초가 걸리는 경우는 다음 장에서 본다.

### 추가로 알아두면 좋은 것

- **Thymeleaf와의 차이**: Thymeleaf는 템플릿을 끝까지 렌더링한 뒤 응답을 보낸다. 스트리밍은 HTTP 응답을 열어 둔 채로 HTML 조각을 계속 흘려보내고, 브라우저는 도착한 조각의 작은 스크립트로 fallback 자리를 실제 내용으로 바꿔 끼운다.
- **어디를 Suspense로 감쌀까?** 데이터를 기다리는 **가장 작은 단위**를 감싸는 것이 좋다. 페이지 레이아웃(제목, 메뉴)은 즉시 보이고, 느린 카드만 스켈레톤으로 대신한다.
- 스트리밍 중에는 이미 응답 헤더와 상태 코드(200)를 보냈으므로, 그 뒤에 일어난 에러는 상태 코드를 바꿀 수 없고 **화면의 해당 영역**에서 `error.tsx`로 처리된다.

---

## 7. 병렬 fetch와 워터폴 — `Promise.all`

한 컴포넌트에서 `await`를 **연달아** 쓰면, 앞의 요청이 끝나야 다음 요청이 **시작**된다. 이렇게 폭포처럼 줄줄이 이어지는 모양을 **워터폴(waterfall)** 이라고 한다.

```tsx
// ❌ 순차 : 서로 관계없는 요청인데 줄 서서 기다린다 → 1초 + 3초 = 4초
const user = await getUser(id);       // 1초
const posts = await getPosts(id);     // 3초

// ✅ 병렬 : 동시에 시작하고 둘 다 끝나기를 기다린다 → max(1초, 3초) = 3초
const [user2, posts2] = await Promise.all([getUser(id), getPosts(id)]);
```

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 260" width="100%" role="img" aria-label="순차 await는 1초와 3초 요청이 이어져 총 4초, Promise.all 병렬 요청은 동시에 시작해 총 3초가 걸린다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx3-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="260" rx="12" fill="#fbf8f1"/><g stroke="#e8e1d6"><line x1="150" y1="20" x2="150" y2="222"/><line x1="270" y1="20" x2="270" y2="222"/><line x1="390" y1="20" x2="390" y2="222"/><line x1="510" y1="20" x2="510" y2="222"/><line x1="630" y1="20" x2="630" y2="222"/></g><text x="20" y="32" font-size="14" font-weight="700" fill="#b5523b">① 순차 await (워터폴)</text><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#2b2724"><text x="20" y="62">getUser()</text><text x="20" y="96">getPosts()</text><text x="20" y="156">getUser()</text><text x="20" y="190">getPosts()</text></g><rect x="150" y="46" width="120" height="24" rx="5" fill="#e2eaf5" stroke="#3d6a9e"/><text x="210" y="62" text-anchor="middle" font-size="11" fill="#2b2724">1초</text><path d="M270,70 L270,80 L276,80" fill="none" stroke="#b5523b" stroke-width="1.5" marker-end="url(#nx3-a2)"/><rect x="270" y="80" width="360" height="24" rx="5" fill="#f8e1dc" stroke="#b5523b"/><text x="450" y="96" text-anchor="middle" font-size="11" fill="#2b2724">3초 (앞이 끝나야 시작)</text><line x1="630" y1="40" x2="630" y2="112" stroke="#b5523b" stroke-width="2" stroke-dasharray="4 3"/><text x="638" y="62" font-size="13" font-weight="700" fill="#b5523b">총 4초</text><line x1="20" y1="120" x2="700" y2="120" stroke="#d8d0c4" stroke-dasharray="4 4"/><text x="20" y="138" font-size="14" font-weight="700" fill="#2f7f73">② Promise.all (병렬)</text><rect x="150" y="140" width="120" height="24" rx="5" fill="#e2eaf5" stroke="#3d6a9e"/><text x="210" y="156" text-anchor="middle" font-size="11" fill="#2b2724">1초</text><rect x="150" y="174" width="360" height="24" rx="5" fill="#e3f1ee" stroke="#2f7f73"/><text x="330" y="190" text-anchor="middle" font-size="11" fill="#2b2724">3초 (동시에 시작)</text><line x1="510" y1="132" x2="510" y2="206" stroke="#2f7f73" stroke-width="2" stroke-dasharray="4 3"/><text x="518" y="156" font-size="13" font-weight="700" fill="#2f7f73">총 3초</text><line x1="150" y1="222" x2="640" y2="222" stroke="#3a3530" stroke-width="1.2"/><g font-size="11" fill="#6b625a" text-anchor="middle"><text x="150" y="240">0s</text><text x="270" y="240">1s</text><text x="390" y="240">2s</text><text x="510" y="240">3s</text><text x="630" y="240">4s</text></g></svg></div>

| 패턴 | 언제 쓰나 |
|---|---|
| 순차 `await` | 두 번째 요청이 첫 번째 결과를 **필요로 할 때** (예: 회원 조회 → 그 회원의 팀 ID로 팀 조회) |
| `Promise.all` | 서로 **독립적인** 요청일 때. 하나라도 실패하면 전체가 reject |
| `Promise.allSettled` | 일부가 실패해도 나머지 결과는 쓰고 싶을 때 |
| 컴포넌트를 나누고 각각 `<Suspense>` | 결과를 **도착하는 대로** 보여주고 싶을 때 (6장) |

> 💡 Java로 치면 `CompletableFuture.allOf(...)`로 여러 외부 API를 동시에 호출하는 것과 같은 최적화다. 서버 컴포넌트는 `await`를 쓰기가 너무 쉬워서 **무심코 워터폴을 만들기 쉽다**는 점을 기억하자.

---

## 8. 종합 — 포켓몬 도감 (React → Next.js)

`https://pokeapi.co/api/v2/pokemon/1`은 1번 포켓몬 정보를 준다. React 수업의 `07_pokemon.jsx`를 Next.js로 옮긴다.

```tsx
// app/(03_fetching)/fetching/pokemon/[id]/page.tsx — TODO 1, 2 완성본 (타입·PokemonCard는 미리 제공)
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
    params: Promise<{ id: string }>;   // Next 15+ : params 는 Promise
};

export default async function PokemonPage({ params }: Props) {
    // TODO 1 : params 에서 id 를 꺼내 요청, 없는 번호(404)면 notFound()
    const { id } = await params;
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);

    if (res.status === 404) notFound();   // → app/not-found.tsx
    if (!res.ok) throw new Error(`포켓몬 정보를 불러오지 못했습니다. (${res.status})`);  // → error.tsx

    const pokemon: Pokemon = await res.json();

    return (
        <>
            <h1>포켓몬 도감</h1>

            {/* TODO 2 : 이전 / 다음은 state 가 아니라 주소 이동(Link)으로 */}
            <p>
                {pokemon.id > 1 && <Link href={`/fetching/pokemon/${pokemon.id - 1}`}>← 이전</Link>}{' '}
                <Link href={`/fetching/pokemon/${pokemon.id + 1}`}>다음 →</Link>
            </p>

            <PokemonCard pokemon={pokemon} />
        </>
    );
}
```

| React (`07_pokemon.jsx`) | Next.js (이 파일) |
|---|---|
| `const [id, setId] = useState(1)` | **URL이 상태**다. `/fetching/pokemon/[id]` (01장) |
| `useEffect(() => { fetch... }, [id])` | 서버 컴포넌트에서 `await fetch` |
| 이전 / 다음 버튼 `onClick` → `setId` | `Link`로 주소 이동 |
| `ignore` 플래그로 이전 요청 결과 무시 | **필요 없다** (서버에서 완성된 화면만 전달) |
| 새로고침하면 다시 1번부터 | 주소가 남아 있으므로 그대로 · 링크 공유 가능 |

```mermaid
flowchart LR
    U["/fetching/pokemon/25"] --> P["await params<br/>id = '25'"]
    P --> F["await fetch<br/>pokeapi /pokemon/25"]
    F --> C1{"res.status"}
    C1 -->|"404"| NF["notFound()<br/>→ not-found.tsx"]
    C1 -->|"500 등"| ER["throw<br/>→ error.tsx"]
    C1 -->|"200"| OK["PokemonCard 렌더링<br/>+ 이전/다음 Link"]
    OK -->|"다음 → 클릭"| U2["/fetching/pokemon/26"]
```

> 💡 **`notFound()`의 타입은 `never`다.** 호출되면 함수가 거기서 끝나므로(내부적으로 throw), TypeScript는 그 아래 코드에서 `res.status !== 404`인 것으로 타입을 좁힌다. `return`을 따로 쓸 필요가 없다. 04장의 `redirect()`도 같은 방식이다.

> 💡 **경쟁 상태(race condition)가 사라진 이유**: React 버전은 버튼을 빠르게 연타하면 늦게 도착한 *이전* 요청의 결과가 화면을 덮어쓸 수 있어서 `ignore` 플래그가 필요했다. Next.js 버전은 주소가 바뀌면 라우터가 그 주소의 결과만 받아 화면을 교체하므로 이 문제를 신경 쓸 필요가 없다.

### 추가로 알아두면 좋은 것 — `generateStaticParams`

`[id]` 같은 동적 경로는 기본적으로 **요청이 왔을 때** 렌더링된다. 자주 보는 경로를 **빌드 때 미리** 만들어 두고 싶다면 `generateStaticParams`를 export한다. (Pages Router의 `getStaticPaths`)

```tsx
// 1세대 포켓몬 151마리를 빌드할 때 미리 HTML 로 만들어 둔다
export async function generateStaticParams() {
    return Array.from({ length: 151 }, (_, i) => ({ id: String(i + 1) }));
}

// 목록에 없는 id(152번 이후)를 요청하면? 기본값 true → 요청 시점에 만들어 준다
// false 로 하면 목록 밖의 id 는 404
export const dynamicParams = true;
```

| 설정 | 빌드 로그 | 동작 |
|---|---|---|
| `generateStaticParams` 없음 | `ƒ` (Dynamic) | 요청할 때마다 렌더링 |
| `generateStaticParams` 있음 | `●` (SSG) | 반환한 경로는 빌드 때 생성, 나머지는 `dynamicParams`에 따름 |

- **`<img>` vs `next/image`**: 수업은 일반 `<img>`를 썼다. `next/image`의 `<Image>`는 자동 리사이즈·지연 로딩·WebP 변환을 해 주지만, 외부 도메인(pokeapi의 이미지 서버) 이미지를 쓰려면 `next.config.ts`의 `images.remotePatterns`에 도메인을 등록해야 한다. 수업의 `next.config.ts`가 비어 있는 이유다.

---

## 9. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| 서버 컴포넌트 fetch | 컴포넌트를 `async`로, `await fetch`. `useState`·`useEffect` 불필요. 데이터가 채워진 HTML 전송 (SEO 유리, 키 비노출) |
| `res.ok` | `fetch`는 404·500에도 reject하지 않는다. 직접 확인하고 `throw` |
| CSR | `'use client'` + `useState<User[]>` + `useEffect`. 서버 HTML에는 데이터 없음 |
| `loading.tsx` | 페이지를 감싼 `<Suspense fallback>`. 하위 폴더까지 적용 |
| `error.tsx` | 페이지를 감싼 ErrorBoundary. **`'use client'` 필수**, `error`·`reset` props. 같은 폴더 layout 에러는 못 잡음 |
| `notFound()` | 가장 가까운 `not-found.tsx` 표시. 반환 타입 `never` |
| 렌더링 전략 | **SSG** 빌드 1회 · **SSR** 요청마다 · **ISR** 빌드 + N초마다 · **CSR** 브라우저에서 |
| 세그먼트 설정 | `dynamic = 'force-static'` / `'force-dynamic'`, `revalidate = 10` |
| fetch 옵션 | `cache: 'force-cache'` / `'no-store'`, `next: { revalidate, tags }`. **Next 15부터 기본은 캐시 안 함** |
| 동적 렌더링 조건 | `cookies()`·`headers()`·`searchParams`·`connection()`·`no-store`·`force-dynamic`. 없으면 정적 |
| ISR | stale-while-revalidate: 만료 후 첫 요청은 옛 HTML, 다음 요청부터 새 HTML |
| 확인 방법 | `npm run dev`에서는 전부 SSR처럼 동작. `npm run build` → `npm run start`로 확인 |
| 스트리밍 | 느린 부분을 `<Suspense>`로 감싸면 준비된 조각부터 전송 |
| 워터폴 | 독립적인 요청은 `Promise.all`로 병렬화 (4초 → 3초) |
| 동적 경로 | `params`는 Promise → `await params`. 미리 만들려면 `generateStaticParams` |

- **핵심 키워드** : async 서버 컴포넌트, `await fetch`, `res.ok`, CSR, SSR, SSG, ISR, TTFB, SEO, `dynamic`, `revalidate`, `force-cache`, `no-store`, stale-while-revalidate, 정적/동적 렌더링, `loading.tsx`, `error.tsx`, `reset`, `notFound()`, `<Suspense>`, 스트리밍, 워터폴, `Promise.all`, `generateStaticParams`, Cache Components
