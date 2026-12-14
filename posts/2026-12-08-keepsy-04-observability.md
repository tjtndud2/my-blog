---
title: "사용자 화면의 오류를 개발팀이 먼저 알기 — Keepsy 운영 · 관측 개선"
date: 2026-12-08
time: "18:01"
section: Projects
module: Module 3
categories: [Project]
tags: [Keepsy, 운영관측, Observability, 에러추적, ErrorBoundary, unhandledrejection, WebVitals, LCP, INP, CLS, FCP, keepalive, 로그인젝션, Sentry, Next.js, SpringBoot]
summary: "브라우저 콘솔에만 남던 화면 오류와 재지 않던 실사용 성능을, 외부 SaaS 없이 우리 백엔드 로그 한 줄로 모은 과정. 오류 3종을 일부러 주입해 서버 기록 0/3건 → 3/3건, Web Vitals 0개 → 4개로 바뀐 것을 같은 조건에서 측정했다"
---

> **TL;DR**
> - 프론트엔드 개선 스터디에서 제가 맡은 주제는 **4. 운영 · 관측**이었습니다. 한 줄로 줄이면 **"사용자가 겪은 문제를 개발팀이 먼저 알게 만드는 것"** 입니다.
> - 적용 전에는 화면 오류가 **매장 PC의 브라우저 콘솔에만** 남았습니다. 오류 3종(화면 그리기 · 이벤트 처리 · Promise 거부)을 일부러 주입했더니 **서버 기록 0 / 3건, 성능 지표 0개**였습니다.
> - Sentry 대신 **`lib/monitoring.ts` → `POST /api/client-logs` → 백엔드 로그 한 줄**로 직접 모았습니다. 고객 개인정보를 다루는 CRM이라 "밖으로 안 보내기"를 가장 앞에 두었고, 추가 의존성은 0입니다.
> - 같은 조건에서 다시 재 보니 **서버 기록 3 / 3건, Web Vitals 4개(LCP · INP · CLS · FCP)** 가 남았습니다. 대시보드 LCP 397ms는 dev 모드 참고값이지만, 이제 비교할 **기준선**이 생겼습니다.

**Keepsy 프로젝트 시리즈**: 01. 프로젝트 소개 · 쇼케이스 → 02. 기획 · 설계 → 03. 도메인 전문가로 맡은 일 → **04. 운영 · 관측 개선** → 05. 트러블슈팅 · 협업 회고 → 06. 기획 과정 기록

---


<div style="margin:1.5em 0;border:1px solid var(--border);border-radius:12px;padding:.75rem 0 .25rem;background:var(--bg-light)"><div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:0 1rem;font-size:.9rem"><strong>📑 발표 자료 — 운영 · 관측 개선 발표 (2026.12.08)</strong><span style="color:var(--text-light);font-size:.8rem;white-space:nowrap">10장 · 옆으로 넘겨 보세요 →</span></div><div style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 4%;-webkit-overflow-scrolling:touch"><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/01.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 1/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">1 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/02.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 2/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">2 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/03.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 3/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">3 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/04.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 4/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">4 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/05.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 5/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">5 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/06.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 6/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">6 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/07.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 7/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">7 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/08.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 8/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">8 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/09.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 9/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">9 / 10</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/observability/10.jpg" alt="운영 · 관측 개선 발표 (2026.12.08) 슬라이드 10/10" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">10 / 10</div></div></div></div>

## 1. 운영 · 관측이란

**운영 · 관측(Observability)** 은 서비스에서 무슨 일이 일어나는지 **밖에서 볼 수 있게** 만드는 일입니다. 서버라면 로그 · 지표 · 추적을 떠올리지만, 프론트엔드는 코드가 **사용자의 브라우저**에서 돌기 때문에 일부러 가져오지 않으면 개발팀은 아무것도 볼 수 없습니다.

저는 이렇게 정의하고 시작했습니다.

> 사용자가 겪은 문제를 개발팀이 먼저 알게 만드는 것

| 핵심 개념 | 설명 | 해당 코드 |
|---|---|---|
| 에러 추적 | 어떤 화면에서 어떤 오류가 났는지 서버에 기록을 남긴다 | error boundary · `window.error` · `unhandledrejection` |
| 에러 화면 처리 | 오류가 나도 흰 화면 대신 다시 시도할 길을 보여 준다 | `error.tsx` · `global-error.tsx` (이슈 #407 · PR #412, 이미 적용) |
| 실사용 성능 수집 | 실제 사용자의 체감 속도를 지표로 남긴다 | Web Vitals: LCP · INP · CLS · FCP |

세 가지 중 **에러 화면 처리**는 앞서 제가 #407 작업에서 만들어 두었습니다. 이번 글은 비어 있던 **에러 추적**과 **실사용 성능 수집**을 채운 이야기입니다.

---

## 2. 개선의 근거 — 오류 기록은 사용자 PC 콘솔에만

### 2-1. 적용 전 흐름

```mermaid
flowchart LR
  A["매장 PC에서 오류 발생"] --> B["원장님 화면\n'문제가 생겼어요'"]
  A --> C["console.error\n그 PC의 개발자 도구에만"]
  C -. "전송 없음" .-> D["개발팀\n기록 0건"]
  B -. "원장님이 캡처해서 제보해야" .-> D
```

기존 에러 화면(`ErrorView`)은 이렇게 동작했습니다.

```tsx
useEffect(() => {
  // 개발자 도구에서 원인을 볼 수 있게 남긴다 (화면에는 내용을 보여 주지 않음)
  console.error(error);
}, [error]);
```

`console.error`는 **그 브라우저의 개발자 도구**에만 찍힙니다. 매장 PC에서 원장님이 개발자 도구를 열어 볼 리는 없으니, 바쁜 원장님이 직접 캡처해서 제보해 주기 전까지 개발팀은 오류가 났다는 사실조차 알 수 없었습니다.

### 2-2. 더 큰 문제 — error boundary가 잡는 범위

더 큰 문제는, 에러 화면을 띄우는 **error boundary가 화면을 그리다가 난 오류만** 잡는다는 점이었습니다.

```mermaid
flowchart TB
  subgraph Caught["error boundary가 잡는 것"]
    R["렌더링 중 예외\n(컴포넌트 함수 실행 중)"]
    L["생명주기 · 자식 컴포넌트 렌더 중 예외"]
  end
  subgraph Missed["error boundary가 못 잡는 것"]
    E["이벤트 핸들러 안의 예외\n(버튼 onClick 등)"]
    P["비동기 코드\n(Promise, setTimeout)"]
    S["error boundary 자신의 오류"]
  end
  Caught --> EV["에러 화면 표시"]
  Missed --> SILENT["화면 변화 없음\n조용히 실패"]
```

즉 **예약 버튼을 눌렀을 때 난 오류**나 **서버와 통신하다 처리되지 않은 Promise 오류**는 에러 화면도 없이 조용히 묻혔습니다. 그리고 화면 속도는 **아예 재지 않고** 있었습니다.

### 추가로 알아두면 좋은 것 — error boundary의 범위

- **error boundary는 React가 "렌더링하다가" 만난 예외만 받는다**: React는 컴포넌트를 그리는 도중에 예외가 나면 가장 가까운 boundary를 찾아 대체 화면으로 바꿉니다. 그런데 `onClick` 핸들러는 렌더링이 끝난 **뒤에** 브라우저 이벤트로 실행되므로 React의 렌더링 흐름 밖입니다. `fetch().then(...)` 안에서 던진 예외도 마찬가지입니다.
- **Next.js App Router의 `error.tsx`는 error boundary를 파일로 만든 것**입니다. 해당 라우트 세그먼트를 boundary로 감싸고, `global-error.tsx`는 루트 layout까지 실패했을 때를 맡습니다. Keepsy는 세 곳에 두었습니다.

| 파일 | 맡는 범위 |
|---|---|
| `app/(shop)/error.tsx` | 매장 화면 본문. 사이드바 · 상단바는 그대로 남고 본문 자리에 카드만 |
| `app/error.tsx` | 셸 밖 화면(소개 · 로그인 · 가입 · 근무자 전환 등) |
| `app/global-error.tsx` | 루트 layout까지 실패했을 때. `<html>` · `<body>` · 글꼴을 직접 넣음 |

- **boundary 밖의 오류를 잡는 곳**: 브라우저 전역 이벤트 두 개입니다.
  - `window`의 `error` 이벤트: 잡히지 않은 **동기** 예외(이벤트 핸들러 안의 `throw` 등)
  - `window`의 `unhandledrejection` 이벤트: `.catch()`가 없는 **Promise 거부**. `async` 함수 안의 `throw`도 결국 Promise 거부라 여기로 옵니다.

---

## 3. 적용 전 측정 — 오류 3종 주입

"오류가 묻힌다"를 말로만 하지 않고 숫자로 남기기 위해, 개선 전 상태에서 오류를 **일부러** 만들어 보았습니다.

- **측정 조건**: 로컬 `next dev` · 앱 내 Chrome 1440×900 · 데모 DB. 원장 계정으로 로그인 → 대시보드, 콘솔에서 오류 주입
- **주입한 오류**: E1 화면 그리기 중 예외, E2 이벤트 처리 중 예외, E3 Promise 거부

| 주입한 오류 | 사용자 화면 | 서버 기록 |
|---|---|---|
| E1 화면 그리기 중 예외 | 에러 화면 O | 없음 |
| E2 이벤트 처리 중 예외 | 변화 없음 | 없음 |
| E3 Promise 거부 | 변화 없음 | 없음 |
| Web Vitals 수집 | — | **0개 지표** |

**서버 기록 0 / 3건.**

![Keepsy 로고](./images/keepsy/keepsy-logo.png)

E1을 주입하면 에러 화면은 정상적으로 뜹니다. 하지만 네트워크 탭을 보면 `/api`로 나가는 오류 보고 요청은 0건이었습니다.

---

## 4. 선택한 방안 — Sentry 대신 백엔드 로그로 직접 수집

프론트엔드 오류 추적이라면 보통 **Sentry** 같은 외부 SaaS를 먼저 떠올립니다. 두 방향을 같은 기준으로 비교했습니다.

| 기준 | Sentry (외부 SaaS) | 자체 수집 → 서버 로그 (선택) |
|---|---|---|
| 고객 개인정보가 밖으로 나가는가 | ✕ 오류 메시지가 외부 서버로 전송 | ✓ 우리 서버 안에만 |
| 추가 의존성 · 계정 | ✕ SDK + 외부 계정 · DSN 키 | ✓ 의존성 0 (`next/web-vitals` 내장) |
| 정적 빌드 · 로컬 실행과 맞는가 | ✕ 업로드 · 연동 설정 필요 | ✓ 기존 `/api` 규칙 그대로 |
| 기능 (대시보드 · 알림 · 소스맵) | ✓ 풍부함 | − 로그 한 줄 (검색은 grep) |

Keepsy는 고객 연락처와 시술 · 건강 주의사항을 다루는 CRM입니다. 오류 메시지에 고객 정보가 섞여 들어갈 가능성을 0으로 만들 수 없으니, **"밖으로 안 보내기"를 가장 앞에** 두었습니다. 그리고 Keepsy 프론트는 `output: 'export'` 정적 빌드라 백엔드 한 대가 화면 파일과 `/api`를 함께 서비스합니다. 같은 출처의 `/api`로 보내면 CORS · 인증 설정을 새로 만들 필요가 없습니다.

기능이 부족한 건 맞습니다. 대시보드도 알림도 소스맵도 없습니다. 하지만 지금 팀 규모에서는 핵심만 담은 로그 한 줄이 더 실용적이라고 판단했고, 나중에 운영 규모가 커지면 Sentry로 옮기기 쉽게 **보내는 데이터의 모양**(종류 · 이름 · 메시지 · 스택 · 경로 · 값)을 맞춰 두었습니다.

### 추가로 알아두면 좋은 것 — 왜 라이브러리(SDK)를 쓰지 않았나

- **"쓸 수 있다"와 "써야 한다"는 다르다**: 외부 SDK는 기능이 많지만 데이터가 어디로 가는지, 무엇이 기본으로 수집되는지(브라우저 정보, 이동 경로, 콘솔 로그 등)를 팀이 관리해야 합니다.
- **필요한 것만 직접 만들면 범위가 작다**: 이번에 필요한 건 "어디서 · 무슨 오류가 · 몇 번 났는가"와 "화면이 얼마나 빨랐는가"뿐이었습니다. 프론트 수집 로직은 `monitoring.ts` 50줄 안팎과 수집용 컴포넌트 하나, 백엔드는 컨트롤러 클래스 하나였습니다.
- **옮길 길을 열어 두기**: 수집 지점(`report()` 한 곳)만 바꾸면 보내는 곳을 바꿀 수 있게 통로를 하나로 모았습니다.

---

## 5. 적용 — 오류 3곳 + 성능 1곳을 한 통로로

### 5-1. 적용 후 흐름

```mermaid
flowchart LR
  subgraph Browser["브라우저 (매장 PC)"]
    EB["error boundary\nErrorView"]
    WE["window.error\n이벤트 처리 오류"]
    UR["unhandledrejection\nPromise 거부"]
    WV["useReportWebVitals\nLCP · INP · CLS · FCP"]
    M["lib/monitoring.ts\nreport()"]
    EB --> M
    WE --> M
    UR --> M
    WV --> M
  end
  M -- "POST /api/client-logs\nkeepalive" --> C["ClientLogController"]
  C --> LOG["백엔드 로그 한 줄\nWARN client-error\nINFO web-vital"]
  LOG --> DEV["개발팀\ngrep client-error"]
```

수집 지점은 네 곳이고, 모두 `monitoring.ts`의 `report()` 하나를 거칩니다.

### 5-2. `lib/monitoring.ts` — 하나의 창구

```ts
// 화면 오류 · 실사용 성능(Web Vitals)을 백엔드 로그로 보낸다 (운영 · 관측).
// 보내는 것: 종류 · 이름 · 오류 메시지 · 스택 앞부분 · 화면 경로(쿼리 제외) · 측정값. 화면 입력값 · 쿼리(?id=)는 보내지 않는다.
import { CSRF_COOKIE, CSRF_HEADER, readCookie } from './api.ts';

export const CLIENT_LOG_PATH = '/api/client-logs';
export const MAX_REPORTS = 20;   // 한 페이지에서 보내는 최대 건수

export type ClientLog =
  | { kind: 'error'; name: string; message: string; stack: string; path: string }
  | { kind: 'vital'; name: string; value: number; rating: string; path: string };

const MESSAGE_MAX = 300;
const STACK_LINES = 5;

/** 어떤 값이 던져져도 (Error가 아니어도) 보낼 모양으로 바꾼다 */
export function toErrorLog(source: string, error: unknown, path: string): ClientLog {
  const e = error instanceof Error ? error : new Error(String(error));
  return {
    kind: 'error',
    name: source,
    message: e.message.slice(0, MESSAGE_MAX),
    stack: (e.stack ?? '').split('\n').slice(1, 1 + STACK_LINES).join('\n'),
    path,
  };
}

const sent = new Set<string>();
let count = 0;

/** 같은 오류는 한 번만, 페이지당 MAX_REPORTS건까지. 보내기 실패는 조용히 버린다 (관측이 화면을 깨면 안 된다) */
export function report(log: ClientLog): void {
  const key = log.kind === 'error' ? `${log.name}|${log.message}|${log.path}` : `${log.name}|${log.path}|${log.value}`;
  if (sent.has(key) || count >= MAX_REPORTS) return;
  sent.add(key);
  count++;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = readCookie(CSRF_COOKIE);
  if (token) headers[CSRF_HEADER] = token;
  // keepalive: 페이지를 떠나는 순간(LCP · CLS는 이때 확정된다)에도 요청이 끝까지 간다
  fetch(CLIENT_LOG_PATH, { method: 'POST', headers, body: JSON.stringify(log),
                           credentials: 'same-origin', keepalive: true }).catch(() => {});
}
```

현장 운영을 생각해 건 안전장치를 정리하면 이렇습니다.

| 안전장치 | 왜 필요한가 |
|---|---|
| 같은 오류는 한 번, 페이지당 20건까지 | 렌더링 루프에서 같은 오류가 수백 번 나면 서버 로그가 넘친다 |
| 메시지 300자 · 스택 5줄로 자르기 | 로그 한 줄이 지나치게 커지지 않게 |
| 경로에서 쿼리(`?id=`) 빼기 (`location.pathname`만) | 고객 상세는 `/customers/detail?id=12`처럼 열려서, 쿼리에 고객 ID가 들어간다 |
| `keepalive: true` | 오류가 나자마자 창을 닫아도 전송이 끝까지 간다 |
| 보내기 실패는 `.catch(() => {})`로 버림 | 관측 때문에 실제 화면이 깨지면 안 된다 |
| `api()`가 아닌 `fetch` 직접 사용 | `api()`는 실패 시 오류창을 띄우거나 로그인 화면으로 보낸다. 관측 요청이 사용자 화면에 영향을 주면 안 된다 |

> `api.ts`에서 쓰던 `readCookie`를 export해서 CSRF 헤더 읽는 방식을 그대로 재사용했습니다.

### 5-3. 수집 지점 — 루트 layout에 한 번, ErrorView에 한 줄

boundary 밖의 오류와 Web Vitals는 루트 `layout.tsx`에 넣은 `ClientMonitoring` 컴포넌트가 맡습니다.

```tsx
'use client';
import { useEffect } from 'react';
import { useReportWebVitals } from 'next/web-vitals';
import { report, toErrorLog } from '@/lib/monitoring';

export function ClientMonitoring() {
  useReportWebVitals((m) => {
    report({ kind: 'vital', name: m.name,
             value: m.name === 'CLS' ? Math.round(m.value * 1000) / 1000 : Math.round(m.value),
             rating: m.rating ?? '', path: location.pathname });
  });
  useEffect(() => {
    const onError = (e: ErrorEvent) => report(toErrorLog('window.error', e.error ?? e.message, location.pathname));
    const onRejection = (e: PromiseRejectionEvent) => report(toErrorLog('unhandledrejection', e.reason, location.pathname));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);
  return null;   // 화면에는 아무것도 그리지 않는다
}
```

error boundary 쪽은 기존 `ErrorView`에 **한 줄만** 더했습니다.

```tsx
useEffect(() => {
  console.error(error);
  // 개발팀이 알 수 있게 백엔드 로그로도 보낸다 (운영 · 관측)
  report(toErrorLog('error-boundary', error, window.location.pathname));
}, [error]);
```

`error.tsx` · `(shop)/error.tsx` · `global-error.tsx`가 모두 `ErrorView`를 쓰기 때문에, 이 한 줄로 세 boundary가 모두 보고하게 됩니다. 그리고 `ClientMonitoring`이 루트 layout에 있으니 **새 화면을 만들어도 추가 작업 없이** 자동으로 적용됩니다.

### 5-4. 백엔드 — `ClientLogController`

```java
/**
 * 화면 오류 · 실사용 성능(Web Vitals)을 받아 서버 로그에 한 줄로 남긴다 (운영 · 관측).
 * 로그인 전 화면(소개 · 로그인 · 가입)의 오류도 받아야 해서 비로그인 허용이다. CSRF는 다른 POST와 같이 검사한다.
 */
@Slf4j
@RestController
public class ClientLogController {

    record ClientLogRequest(
            @NotBlank @Pattern(regexp = "error|vital") String kind,
            @NotBlank @Size(max = 40) String name,
            @Size(max = 300) String message,
            @Size(max = 2000) String stack,
            @Size(max = 200) String path,
            Double value,
            @Size(max = 20) String rating) {}

    @PostMapping("/api/client-logs")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void receive(@Valid @RequestBody ClientLogRequest r) {
        if ("error".equals(r.kind())) {
            log.warn("client-error source={} path={} message={} stack={}",
                    r.name(), oneLine(r.path()), oneLine(r.message()), oneLine(r.stack()));
        } else {
            log.info("web-vital name={} value={} rating={} path={}",
                    r.name(), r.value(), oneLine(r.rating()), oneLine(r.path()));
        }
    }

    private static String oneLine(String s) {
        return s == null ? "" : s.replaceAll("[\\r\\n]+", " ⏎ ");
    }
}
```

```java
// SecurityConfig — 비로그인 허용 POST 목록에 추가
.requestMatchers(HttpMethod.POST, "/api/shops", "/api/session", "/api/password-reset",
        // 로그인 전 화면의 오류도 받는다 (ClientLogController)
        "/api/client-logs")
.permitAll()
```

| 백엔드 설계 | 이유 |
|---|---|
| 비로그인 허용 (`permitAll`) | 로그인 · 가입 화면에서 난 오류도 받아야 한다 |
| CSRF는 그대로 검사 | 로그인 없이 받는 대신, 다른 사이트에서 우리 로그를 채우는 요청은 막는다 |
| `kind`는 `error`/`vital`만, 길이 제한 | 프론트가 잘라 보내도 **서버에서 다시 검증**한다 (요청은 누구나 만들 수 있다) |
| 줄바꿈을 ` ⏎ `로 바꿈 | 로그 위조(log injection) 차단. 로그 한 줄 = 사건 하나를 지킨다 |
| DB에 저장하지 않고 로그만 | 테이블 · 보관 정책을 새로 만들지 않는다. 검색은 grep |
| 오류는 `WARN`, 성능은 `INFO` | 로그 레벨로 걸러 볼 수 있다 |

테스트도 붙였습니다. 백엔드는 `@WebMvcTest`로 "로그인 전이어도 화면 오류를 받는다", "Web Vitals를 받는다", "정해진 종류가 아니면 400" 세 가지, 프론트는 `node --test`로 "메시지 · 스택 자르기", "CSRF 헤더 · keepalive로 보내고 같은 오류는 한 번만", "한 페이지에서 20건까지만" 세 가지입니다.

```mermaid
sequenceDiagram
  participant U as 사용자 화면
  participant M as monitoring.ts
  participant C as ClientLogController
  participant L as 백엔드 로그
  U->>M: 예약 버튼 onClick에서 예외 (window.error)
  M->>M: toErrorLog - 메시지 300자, 스택 5줄, 쿼리 없는 경로
  M->>M: 중복 키 확인, 20건 한도 확인
  M->>C: POST /api/client-logs (CSRF 헤더, keepalive)
  C->>C: Valid 검증 - kind, 길이
  C->>L: WARN client-error source=window.error path=/dashboard ...
  C-->>M: 204 No Content
  Note over M: 실패해도 catch로 버림 - 화면에는 영향 없음
```

### 추가로 알아두면 좋은 것 — keepalive, sendBeacon, 로그 위조

- **왜 `keepalive`인가**: 사용자가 탭을 닫거나 다른 페이지로 이동하면, 진행 중인 일반 `fetch`는 브라우저가 취소할 수 있습니다. `keepalive: true`를 주면 페이지가 사라져도 브라우저가 요청을 끝까지 보냅니다. 특히 **LCP와 CLS는 페이지를 떠나거나 숨길 때 최종값이 확정**되므로, 이 순간에 보내는 요청이 살아남아야 합니다. (keepalive 요청은 본문 크기 제한이 있어서, 메시지 · 스택을 잘라 보내는 것이 여기서도 도움이 됩니다.)
- **`navigator.sendBeacon`과의 차이**: `sendBeacon`도 페이지를 떠날 때 보내기 위한 API지만 **사용자 정의 헤더를 붙일 수 없습니다**. Keepsy 백엔드는 모든 POST에 CSRF 헤더(`X-XSRF-TOKEN`)를 요구하므로, 헤더를 붙일 수 있는 `fetch` + `keepalive`가 맞았습니다.
- **로그 위조(log injection)**: 로그는 보통 "한 줄 = 한 사건"으로 읽습니다. 그런데 사용자가 보낸 문자열에 줄바꿈이 들어 있으면, 공격자가 `message`에 `\nINFO 관리자 로그인 성공`처럼 **가짜 로그 줄**을 끼워 넣을 수 있습니다. 비로그인으로 열어 둔 엔드포인트라 더 중요합니다. 그래서 서버에서 `\r` · `\n`을 ` ⏎ `로 바꿔 항상 한 줄로 남깁니다. 스택처럼 원래 여러 줄인 값도 ` ⏎ `로 구분돼 읽을 수 있습니다.
- **프론트 검증은 편의, 서버 검증은 보장**: 프론트가 300자로 잘라 보내도, 누구나 `curl`로 이 엔드포인트를 부를 수 있습니다. 그래서 `@Size` · `@Pattern`으로 서버에서 다시 막습니다.

---

## 6. 적용 후 측정 — 같은 조건, 같은 오류 3종

적용 뒤 **같은 조건**(로컬 `next dev` · 1440×900 · 데모 DB · 원장 로그인 → 대시보드)에서 E1 · E2 · E3를 다시 주입했습니다. 백엔드 콘솔에 이렇게 찍혔습니다.

```text
WARN  ClientLogController : client-error source=window.error path=/dashboard message=[측정 E2] 이벤트 처리 중 예외
WARN  ClientLogController : client-error source=unhandledrejection path=/dashboard message=[측정 E3] 처리되지 않은 Promise 거부
WARN  ClientLogController : client-error source=error-boundary path=/dashboard message=[측정 E1] 화면 그리기 중 예외 stack= at Number.toLocaleString ⏎ at CountUp ...
INFO  ClientLogController : web-vital name=FCP value=145.0 rating=good path=/dashboard
INFO  ClientLogController : web-vital name=LCP value=397.0 rating=good path=/dashboard
INFO  ClientLogController : web-vital name=INP value=8.0 rating=good path=/dashboard
```

**서버 로그 기록 3 / 3건.** 어느 화면(`path=/dashboard`)에서 어떤 종류(`source=`)의 오류인지 바로 보이고, E1은 스택 덕분에 **숫자 카운트 애니메이션(`CountUp`)을 처리하다가** 난 오류라는 위치까지 알 수 있었습니다. 그 아래로 대시보드의 체감 속도 지표도 나란히 남았습니다.

### 6-1. 트러블슈팅 — CLS가 27로 찍혔다

측정하다가 CLS 로그에서 이상한 값을 봤습니다. `value=27.0`이 찍힌 것입니다.

CLS는 0에 가까울수록 좋은 **단위 없는 비율 값**이고, "좋음" 기준이 0.1 이하입니다. 대시보드처럼 화면이 크게 흔들리지 않는 페이지에서 27은 말이 되지 않는 숫자라, 측정이 아니라 **보내는 쪽에서 값이 바뀌었다**고 의심했습니다.

```mermaid
flowchart LR
  A["증상\nCLS value=27.0"] --> B["가설\n측정값이 아니라\n보낼 때 바뀜"]
  B --> C["원인\n정수로 만들려고\n× 1000 해서 보냄"]
  C --> D["해결\n원래 값을 소수 셋째 자리로\n반올림해 보냄"]
  D --> E["결과\n0.027"]
```

원인은 제 코드였습니다. 다른 지표(밀리초)처럼 정수로 보내려고 CLS에 1000을 곱했던 것입니다. 원래 값은 0.027이었고, 값만 1000배가 돼 있었습니다.

```ts
// 수정 전 (개념): 모든 지표를 정수로 → CLS 0.027이 27이 됨
value: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value)

// 수정 후: CLS는 원래 단위 그대로, 소수 셋째 자리로 반올림
value: m.name === 'CLS' ? Math.round(m.value * 1000) / 1000 : Math.round(m.value)
```

교훈은 **단위가 다른 지표를 한 규칙으로 다루지 말 것**, 그리고 **로그를 받는 사람이 단위를 따로 알 필요가 없게 원래 단위로 보낼 것**이었습니다. 로그를 읽는 사람이 "CLS는 1000으로 나눠서 봐야 한다"를 기억해야 한다면 언젠가 잘못 읽힙니다.

### 추가로 알아두면 좋은 것 — Web Vitals 네 지표

**Web Vitals**는 Google이 정리한 "사용자가 체감하는 품질" 지표입니다. 서버 응답 시간이 아니라 **사용자의 브라우저에서 실제로 잰 값**이라는 점이 중요합니다.

| 지표 | 이름 | 무엇을 재나 | 좋음 기준 (web.dev) | Keepsy 대시보드 (dev, 참고) |
|---|---|---|---|---|
| **LCP** | Largest Contentful Paint | 화면에서 **가장 큰 콘텐츠**(큰 이미지 · 제목 블록)가 그려진 시각. "주요 내용이 떴다"의 체감 | 2.5초 이하 | 397ms |
| **INP** | Interaction to Next Paint | 클릭 · 키 입력 뒤 **다음 화면이 그려지기까지** 걸린 시간 중 나쁜 쪽. "눌렀는데 반응이 느리다"의 체감 | 200ms 이하 | 8ms |
| **CLS** | Cumulative Layout Shift | 화면 요소가 **예상치 않게 밀린 정도**의 누적값(단위 없는 비율). "읽다가 버튼이 밀려서 잘못 눌렀다"의 체감 | 0.1 이하 | 0.027 |
| **FCP** | First Contentful Paint | **첫 글자 · 이미지**가 그려진 시각. "뭔가 뜨기 시작했다"의 체감 | 1.8초 이하 | 145ms |

- **LCP · INP · CLS**가 Core Web Vitals(핵심 3지표)이고, FCP는 보조 지표입니다. INP는 2024년에 FID(첫 입력 지연)를 대신하게 됐습니다.
- **`useReportWebVitals`** 는 Next.js가 내장한 훅으로, 측정은 브라우저 API(`PerformanceObserver`)가 하고 결과를 콜백으로 넘겨 줍니다. 그래서 별도 패키지 설치가 필요 없었습니다.
- **dev 모드 수치는 참고값**입니다. `next dev`는 코드 압축 · 최적화가 없고 개발용 도구가 함께 돌기 때문에 실제 배포 환경과 다릅니다. 다만 **같은 조건에서 반복해 재면 비교 기준선**으로는 쓸 수 있습니다.

---

## 7. 전 · 후 비교

**알 수 있는 오류 0건 → 3건, 성능 지표 0개 → 4개**

| 지표 | BEFORE | AFTER | 변화 |
|---|---|---|---|
| 화면 그리기 오류(E1) 기록 | 콘솔에만 | 서버 로그 + 스택 | 0 → 1 |
| 이벤트 · 비동기 오류(E2 · E3) 기록 | 어디에도 없음 | 서버 로그 | 0 → 2 |
| Web Vitals 수집 | 0개 | LCP · FCP · INP · CLS | 0 → 4개 |
| 대시보드 실측 (참고, dev 모드) | 모름 | LCP 397ms · INP 8ms | 기준선 확보 |

```mermaid
flowchart TB
  subgraph Before["BEFORE"]
    b1["E1 화면 그리기"] --> b2["에러 화면 + console.error"]
    b3["E2 이벤트 처리"] --> b4["아무 일 없음"]
    b5["E3 Promise 거부"] --> b4
    b2 --> b6["서버 기록 0 / 3"]
    b4 --> b6
  end
  subgraph After["AFTER"]
    a1["E1 화면 그리기"] --> a2["에러 화면 + report()"]
    a3["E2 이벤트 처리"] --> a4["window.error → report()"]
    a5["E3 Promise 거부"] --> a6["unhandledrejection → report()"]
    a2 --> a7["서버 기록 3 / 3 + Web Vitals 4개"]
    a4 --> a7
    a6 --> a7
  end
```

397ms라는 숫자 자체보다 중요한 것은, 이제 **기준선**이 생겼다는 점입니다. 새 기능을 넣은 뒤 같은 조건에서 다시 재면 "느려진 것 같다"가 아니라 숫자로 비교할 수 있습니다.

---

## 8. 사용해야 하는 이유 — 제보보다 로그가 먼저

| 이유 | 내용 |
|---|---|
| 원인 파악 단축 | 어느 화면 · 어떤 종류 · 스택까지 남아, "어떤 버튼을 누르셨어요?"부터 재현하지 않아도 된다 |
| 개인정보 외부 전송 없음 | 우리 서버에만 남고, 쿼리 · 입력값은 애초에 보내지 않는다 |
| 새 화면 추가 작업 없음 | 루트 layout에 들어가 있어 모든 화면에 자동으로 적용된다 |

팀원에게 부탁한 것은 하나입니다.

> 버그 제보가 오면 코드를 열기 전에 먼저 백엔드 콘솔에서 `client-error path=/화면경로`를 검색해 보세요.

직접 `try/catch`로 잡은 오류도 남기고 싶다면 `report(toErrorLog('출처', error, location.pathname))` 한 줄이면 같은 곳에 쌓입니다.

**주의할 점**: 오류 메시지에 고객 이름 · 연락처를 넣지 마세요. 메시지는 그대로 로그에 남습니다. 쿼리를 빼는 것은 코드가 해 주지만, 메시지 안의 문자열까지는 걸러 주지 않습니다.

---

## 9. 한계와 다음 단계

솔직하게 남은 한계도 정리합니다.

- **알림이 없다**: 로그에 쌓일 뿐, 오류가 나도 누가 알려 주지는 않습니다. 개발팀이 로그를 봐야 압니다.
- **검색은 grep**: 화면별 · 기간별 집계나 대시보드가 없습니다.
- **소스맵이 없다**: 배포 빌드에서는 코드가 압축돼 스택의 함수 이름이 짧게 바뀝니다. dev에서는 `CountUp`처럼 보였지만 배포에서는 읽기 어려울 수 있습니다.
- **측정은 dev 모드 한 화면**: 397ms는 로컬 dev · 대시보드 한 화면의 참고값이지 실제 매장 환경의 값이 아닙니다.
- **샘플링이 없다**: 지금 규모에서는 페이지당 20건 제한으로 충분하지만, 사용자가 많아지면 일부만 보내는 샘플링이 필요합니다.

운영 규모가 커지면 보내는 모양을 맞춰 둔 덕분에 `report()` 안쪽만 바꿔 Sentry 같은 도구로 옮길 수 있습니다.

---

## 10. 정리

- **오류 기록 0 → 3건 · 성능 지표 0 → 4개**
- 원장님의 제보보다 먼저 도착하는 오류 로그
- 외부 서비스 없이, 의존성 0으로, 고객 정보를 밖으로 내보내지 않고

이 작업을 하면서 가장 크게 배운 것은 **"개선했다"를 숫자로 말하려면 개선 전에 먼저 재야 한다**는 것이었습니다. 오류 3종을 일부러 넣어 0 / 3을 기록해 두지 않았다면, 3 / 3이 얼마나 달라진 것인지 보여 줄 수 없었을 것입니다.

**참고 문서**
- Next.js — `useReportWebVitals`: https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals
- web.dev — Web Vitals: https://web.dev/articles/vitals
- Next.js — Error Handling: https://nextjs.org/docs/app/getting-started/error-handling
