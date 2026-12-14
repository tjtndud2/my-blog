---
title: "[Next.js] 04. Server Actions — API 없이 form으로 서버 함수 호출하기, useFormStatus와 useActionState"
date: 2026-12-01
time: "09:04"
section: Study Notes
module: Module 3
categories: [Next.js]
tags: [Next.js, App Router, Server Actions, use server, form action, FormData, revalidatePath, redirect, bind, useFormStatus, useActionState, 서버검증, 점진적향상, 보안, 직렬화]
summary: "'use server' 함수를 form action에 연결해 API·fetch·useState 없이 데이터를 변경하고, revalidatePath로 화면을 갱신하며, useFormStatus·useActionState로 처리 중 상태와 서버 검증 결과를 보여주는 방법. 액션이 공개 엔드포인트라는 보안 관점까지"
---

> **이번 글에서 다루는 것**
> 1. **Server Action**이란: `'use server'` 함수와 기존 REST API 방식 비교
> 2. **할 일 추가**: `<form action={함수}>` + `FormData` + 타입 좁히기
> 3. **`revalidatePath`** 로 화면 갱신하기, `redirect`와 PRG 패턴
> 4. **할 일 삭제**: `bind`로 인자 미리 넣기
> 5. **`useFormStatus`**: 제출 중 버튼 처리
> 6. **`useActionState`**: 서버 처리 결과(검증 에러 · 성공 메시지)를 화면에
> 7. **서버 검증**: `@Valid` + `BindingResult`와 비교
> 8. **보안**: Server Action은 누구나 호출할 수 있는 공개 POST 엔드포인트다
> 9. **직렬화 제한**과 `'use server'` 파일 규칙
> 10. **점진적 향상**: JS가 꺼져 있어도 동작하는 form
>
> 03장이 데이터 **조회**였다면, 이번에는 데이터 **변경**이다. Spring MVC에서 `@PostMapping` 컨트롤러 + `<form method="post">` + `redirect:`로 하던 일을, Next.js에서는 **서버 함수 하나와 `<form action>`** 으로 끝낸다.

**Next.js 시리즈**: 01. App Router 라우팅 → 02. 서버·클라이언트 컴포넌트 → 03. 데이터 패칭과 렌더링 전략 → **04. Server Actions**

```
next-app-skeleton
├── app/(04_actions)/actions
│   ├── page.tsx            ← 할 일 목록 (서버 컴포넌트 + form action)
│   ├── actions.ts          ← 'use server' createTodo / deleteTodo + revalidatePath
│   ├── SubmitButton.tsx    ← useFormStatus 로 처리 중 표시 ('use client')
│   └── form
│       ├── page.tsx        ← 회원가입 페이지 (서버 컴포넌트)
│       ├── SignupForm.tsx  ← useActionState ('use client')
│       ├── actions.ts      ← signup(prevState, formData) + 서버 검증
│       └── types.ts        ← SignupState 타입 (분리한 이유는 9장)
└── lib/todos.ts            ← 서버 메모리 배열을 DB 대신 사용
```

---

## 1. Server Action이란 — 브라우저에서 부르고, 서버에서 실행되는 함수

React 수업에서 데이터를 **변경**하려면 다음 과정이 필요했다.

1. 백엔드에 POST / DELETE API를 만든다 (Spring `@RestController` 등)
2. 프론트에서 `useState`로 입력값을 관리하고, `onSubmit`에서 `e.preventDefault()` 후 `fetch`로 API 호출
3. 응답이 오면 목록을 다시 요청하거나 state를 직접 수정

Server Action을 쓰면 이렇게 줄어든다.

```mermaid
flowchart LR
    subgraph R["React + REST API (기존)"]
        direction TB
        R1["useState 로 입력값 관리"] --> R2["onSubmit + e.preventDefault()"]
        R2 --> R3["fetch('/api/todos', POST)"]
        R3 --> R4["Spring @PostMapping 컨트롤러"]
        R4 --> R5["응답 후 목록 재요청 또는 setState"]
    end
    subgraph S["Next.js Server Action"]
        direction TB
        S1["form action = createTodo"] --> S2["createTodo(formData)<br/>서버에서 실행"]
        S2 --> S3["revalidatePath('/actions')"]
        S3 --> S4["새 화면이 같은 응답으로 도착"]
    end
```

**API 주소, `fetch`, `useState`, `onSubmit`, `e.preventDefault()`가 모두 필요 없다.**

### `'use server'`

```ts
// app/(04_actions)/actions/actions.ts
'use server';   // ← 이 파일에서 export 하는 모든 async 함수 = Server Action

import { revalidatePath } from 'next/cache';
import { addTodo, removeTodo } from '@/lib/todos';
```

| 지시어 | 의미 | 02장과 비교 |
|---|---|---|
| `'use client'` | 이 파일부터는 **브라우저로 보내는** 컴포넌트 | 서버 → 클라이언트 경계 |
| `'use server'` | 이 파일의 함수는 **브라우저에서 호출할 수 있는 서버 함수** | 클라이언트 → 서버 호출 통로 |

> ⚠️ **`'use server'`는 "서버 컴포넌트"를 만드는 지시어가 아니다.** 서버 컴포넌트는 아무것도 안 붙인 기본값이다. `'use server'`는 "이 함수를 **클라이언트가 부를 수 있게 열어 준다**"는 뜻이다. 그래서 8장의 보안 이야기가 따라온다.

Next.js가 내부적으로 **POST 요청을 만들어** 서버의 함수를 호출해 준다. 결국 Spring 컨트롤러의 `@PostMapping` 메서드를 "URL 없이 함수 이름으로" 부르는 것과 같다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 310" width="100%" role="img" aria-label="Spring MVC의 PRG 패턴은 POST 후 302 리다이렉트로 GET을 다시 보내 왕복 2번이 필요하고, Next.js Server Action은 POST 한 번의 응답에 갱신된 화면이 함께 온다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx4-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="310" rx="12" fill="#fbf8f1"/><text x="185" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="#b5523b">Spring MVC (PRG 패턴)</text><text x="535" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="#2f7f73">Next.js Server Action</text><line x1="360" y1="16" x2="360" y2="296" stroke="#d8d0c4" stroke-dasharray="4 4"/><g stroke-width="1.3"><rect x="30" y="46" width="310" height="34" rx="7" fill="#fff" stroke="#8a8178"/><rect x="30" y="92" width="310" height="34" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="30" y="138" width="310" height="34" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="30" y="184" width="310" height="34" rx="7" fill="#fff" stroke="#8a8178"/><rect x="30" y="230" width="310" height="34" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="380" y="46" width="310" height="34" rx="7" fill="#fff" stroke="#8a8178"/><rect x="380" y="92" width="310" height="34" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="380" y="138" width="310" height="34" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="380" y="184" width="310" height="34" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="380" y="230" width="310" height="34" rx="7" fill="#e2eaf5" stroke="#3d6a9e"/></g><g font-size="11.5" text-anchor="middle" fill="#2b2724"><text x="185" y="68" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">&lt;form method="post" action="/todos"&gt;</text><text x="185" y="114">① POST /todos → @PostMapping → save()</text><text x="185" y="160" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">return "redirect:/todos" → 302</text><text x="185" y="206">② 브라우저가 GET /todos 다시 요청</text><text x="185" y="252">Thymeleaf가 페이지 전체를 다시 렌더링</text><text x="535" y="68" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">&lt;form action={createTodo}&gt;</text><text x="535" y="114">① POST 현재 URL + Next-Action 헤더</text><text x="535" y="160" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">createTodo(formData) → addTodo()</text><text x="535" y="206" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">revalidatePath('/actions')</text><text x="535" y="252">같은 응답에 새 화면(RSC) → 목록만 교체</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="185" y1="80" x2="185" y2="91" marker-end="url(#nx4-a1)"/><line x1="185" y1="126" x2="185" y2="137" marker-end="url(#nx4-a1)"/><line x1="185" y1="172" x2="185" y2="183" marker-end="url(#nx4-a1)"/><line x1="185" y1="218" x2="185" y2="229" marker-end="url(#nx4-a1)"/><line x1="535" y1="80" x2="535" y2="91" marker-end="url(#nx4-a1)"/><line x1="535" y1="126" x2="535" y2="137" marker-end="url(#nx4-a1)"/><line x1="535" y1="172" x2="535" y2="183" marker-end="url(#nx4-a1)"/><line x1="535" y1="218" x2="535" y2="229" marker-end="url(#nx4-a1)"/></g><text x="185" y="288" text-anchor="middle" font-size="12.5" font-weight="700" fill="#b5523b">왕복 2번 · 페이지 전체 새로고침</text><text x="535" y="288" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2f7f73">왕복 1번 · 새로고침 없이 필요한 부분만</text></svg></div>

---

## 2. 할 일 추가 — `<form action={함수}>` + `FormData`

### 데이터 저장소: `lib/todos.ts`

```ts
// 수업에서는 서버 메모리(배열 변수)를 DB 대신 사용한다
let todos: Todo[] = [ /* 3개 */ ];
let nextId = 4;

export function getTodos(): Todo[] { return todos; }
export function addTodo(title: string): Todo { /* todos = [...todos, todo] */ }
export function removeTodo(id: number): void { /* todos = todos.filter(...) */ }
```

> ⚠️ 서버를 껐다 켜거나 이 파일을 수정하면 처음 데이터로 돌아간다. 또 실제 배포 환경(서버가 여러 대이거나 서버리스)에서는 서버마다 배열이 따로 있으므로 **절대 이렇게 저장하면 안 된다.** 수업용 "가짜 DB"다. 이 파일은 서버 컴포넌트와 Server Action에서만 import 한다.

### Server Action 작성

```ts
// actions.ts — TODO 1 완성본
export async function createTodo(formData: FormData) {
    // 이 로그는 브라우저가 아닌 "터미널"에 출력된다
    console.log('[Server Action] createTodo 실행');

    await sleep(500);   // 처리 중 상태 확인용 지연 (실제 코드에서는 사용하지 않는다)

    // formData.get() 의 반환 타입 : FormDataEntryValue | null  (= string | File | null)
    const title = formData.get('title');

    // 타입 좁히기 : 문자열이 아니거나 빈 값이면 아무것도 하지 않는다
    if (typeof title !== 'string' || title.trim() === '') return;

    addTodo(title.trim());       // 이 아래부터 title 은 string
    revalidatePath('/actions');  // /actions 화면을 다시 만들어라 (3장)
}
```

### 화면에 연결

```tsx
// page.tsx (서버 컴포넌트) — TODO 1
import { getTodos } from '@/lib/todos';
import { createTodo, deleteTodo } from './actions';
import SubmitButton from './SubmitButton';

export default function ActionsPage() {
    const todos = getTodos();   // 조회 : 서버 컴포넌트에서 바로 읽는다 (03장)

    return (
        <>
            {/* 변경 : form 의 action 에 Server Action 을 연결 (04장) */}
            <form action={createTodo}>
                <input name="title" placeholder="할 일을 입력하세요" required />
                <SubmitButton>추가</SubmitButton>
            </form>
            {/* ... 목록 ... */}
        </>
    );
}
```

**`<input>`의 `name`이 `FormData`의 키가 된다.** `name="title"` → `formData.get('title')`.

| Spring MVC | Next.js Server Action |
|---|---|
| `<form method="post" action="/todos">` | `<form action={createTodo}>` (URL 대신 **함수**) |
| `@PostMapping("/todos")` | `'use server'` 파일의 `export async function` |
| `@RequestParam String title` / `@ModelAttribute` | `formData.get('title')` |
| 바인딩 실패 시 타입 변환 예외 | `string \| File \| null` → **직접 타입 좁히기** |
| `log.info(...)` → 서버 콘솔 | `console.log(...)` → **터미널** (브라우저 콘솔 아님) |

### 실제로 무슨 일이 일어나는가

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저 (form)
    participant N as Next 서버
    participant D as lib/todos.ts
    B->>N: POST /actions<br/>헤더 Next-Action = createTodo 의 ID<br/>본문 FormData (title=...)
    Note over B: SubmitButton pending = true
    N->>N: createTodo(formData) 실행<br/>터미널에 로그 출력
    N->>D: addTodo(title)
    N->>N: revalidatePath('/actions')
    N-->>B: 응답 (RSC payload) - 새 목록으로 그린 /actions
    Note over B: 목록만 교체 (새로고침 없음)<br/>pending = false
```

> 💡 **개발자 도구 Network 탭에서 확인해 보자.** 추가 버튼을 누르면 `/actions`(현재 페이지 주소)로 **POST** 요청이 가고, 요청 헤더에 `Next-Action: (긴 해시값)`이 붙어 있다. 이 해시가 "어떤 서버 함수를 부를지"를 가리키는 **액션 ID**다. 응답은 HTML이 아니라 `text/x-component` 형식의 **RSC payload**(React가 화면을 갱신하는 데 쓰는 데이터)다.

### 추가로 알아두면 좋은 것

```ts
// 1) 여러 값 꺼내기
const tags = formData.getAll('tag');                 // 같은 name 이 여러 개 (체크박스)
const data = Object.fromEntries(formData);           // { title: '...', ... } 객체로

// 2) 숫자는 문자열로 온다 → 변환 + 검증
const price = Number(formData.get('price'));
if (!Number.isInteger(price) || price < 0) return;

// 3) Server Action 을 별도 파일이 아니라 서버 컴포넌트 안에 인라인으로 정의할 수도 있다
export default function Page() {
    async function create(formData: FormData) {
        'use server';               // ← 함수 본문 첫 줄
        // ...
    }
    return <form action={create}>...</form>;
}
```

> 💡 인라인 방식은 간단하지만, 재사용과 테스트를 생각하면 수업처럼 **`actions.ts` 파일로 분리**하는 것이 일반적이다. 클라이언트 컴포넌트에서는 인라인 정의가 불가능하고 별도 파일에서 import 해야 한다.

---

## 3. `revalidatePath` — 데이터가 바뀌었으니 화면을 다시 만들어라

`revalidatePath('/actions')`는 Next.js에 "**이 경로의 화면(과 캐시)이 낡았으니 다시 만들어라**"라고 알려준다. Server Action 안에서 호출하면, 액션의 응답에 **새로 그린 화면이 함께** 실려 온다.

### 수업 실험 (TODO 4): `revalidatePath`를 주석 처리하면?

| | `revalidatePath` 있음 | `revalidatePath` 주석 처리 |
|---|---|---|
| 데이터 (`todos` 배열) | 추가됨 | **추가됨** |
| 버튼을 누른 직후 화면 | 새 항목이 바로 보임 | **그대로** (이전 목록) |
| `npm run dev`에서 F5 | — | 새 항목이 보임 (개발 모드는 요청마다 렌더링) |
| 빌드 후(`npm run start`) F5 | — | 이 페이지는 동적 API가 없어 **정적 페이지**로 만들어졌을 수 있다 → 새로고침해도 예전 목록 (03장 5절) |

데이터는 바뀌었지만 **화면을 다시 그려야 한다는 사실은 Next.js가 모른다.** 그래서 변경 후에는 반드시 알려줘야 한다.

### `redirect` — PRG 패턴과의 비교

변경 후 **다른 페이지로 보내고 싶다면** `redirect()`를 쓴다.

```ts
import { redirect } from 'next/navigation';

export async function createPost(formData: FormData) {
    // ... 저장 ...
    revalidatePath('/posts');      // 목록 화면 갱신
    redirect('/posts');            // 목록으로 이동 (Spring 의 "redirect:/posts")
}
```

| | Spring MVC | Next.js |
|---|---|---|
| 같은 화면 갱신 | `return "redirect:/todos"` (PRG) | `revalidatePath('/todos')` |
| 다른 화면으로 이동 | `return "redirect:/posts"` | `redirect('/posts')` |
| 새로고침 시 중복 제출 방지 | PRG 패턴으로 해결 | JS 동작 시 애초에 페이지 POST가 아니라 문제 없음 |

> ⚠️ **`redirect()`는 내부적으로 특별한 에러를 던져서** 실행을 멈춘다(반환 타입 `never`, 03장의 `notFound()`와 같다). 그래서 `try { ... redirect() } catch {}` 안에서 부르면 catch에 잡혀 버린다. **`try/catch` 바깥, 함수 마지막**에서 호출하자.

### 추가로 알아두면 좋은 것 — 갱신 API 정리

| API | 하는 일 | 비고 |
|---|---|---|
| `revalidatePath('/actions')` | 그 경로를 무효화 | 수업에서 사용 |
| `revalidatePath('/', 'layout')` | 루트 레이아웃 아래 **전체** 무효화 | 범위가 넓어 신중히 |
| `revalidateTag('todos', 'max')` | `fetch(url, { next: { tags: ['todos'] } })`로 태그 붙인 데이터 무효화 | Next 16부터 두 번째 인자(cacheLife 프로필) 권장. stale-while-revalidate 방식 |
| `updateTag('todos')` | 태그를 즉시 만료하고, 다음 렌더링에서 **새 데이터를 기다려** 보여줌 | Next 16 추가, **Server Action 전용**. "내가 쓴 글이 바로 보여야" 할 때 |
| `refresh()` | 캐시되지 않은 데이터를 포함해 현재 화면을 다시 그림 | Next 16 추가, Server Action 전용 |

> 💡 같은 데이터를 여러 페이지가 보여 준다면 경로마다 `revalidatePath`를 부르는 것보다, fetch에 **태그**를 달고 태그로 무효화하는 편이 관리하기 쉽다. Spring의 `@CacheEvict(cacheNames = "todos")`와 같은 발상이다.

---

## 4. 할 일 삭제 — `bind`로 인자 미리 넣기

삭제에는 폼 입력값이 아니라 **`id`** 가 필요하다. `onClick={() => deleteTodo(todo.id)}`를 쓰고 싶지만, 그러면 클라이언트 컴포넌트가 되어야 하고 JS 없이는 동작하지 않는다. 대신 함수의 `bind`로 **인자를 미리 채운 새 함수**를 만들어 form에 넘긴다.

```ts
// actions.ts — TODO 2 완성본
export async function deleteTodo(id: number) {
    removeTodo(id);
    revalidatePath('/actions');
}
```

```tsx
// page.tsx — TODO 2
{todos.map((todo) => (
    <li key={todo.id}>
        {todo.title}{' '}
        <form action={deleteTodo.bind(null, todo.id)} style={{ display: 'inline' }}>
            <button type="submit">삭제</button>
        </form>
    </li>
))}
```

| 표현 | 뜻 |
|---|---|
| `deleteTodo.bind(null, 3)` | `this`는 `null`, **첫 번째 인자를 3으로 고정**한 새 함수 |
| form 제출 시 호출 | `deleteTodo(3, formData)` — bind한 인자가 먼저, `FormData`가 마지막 |
| `deleteTodo(id: number)` | 두 번째 인자(formData)는 받지 않아도 된다 (JS는 남는 인자를 무시) |

> 💡 **다른 방법: hidden input** — `<input type="hidden" name="id" value={todo.id} />`를 넣고 `Number(formData.get('id'))`로 꺼내도 된다. Spring + Thymeleaf에서 `th:value="${todo.id}"` hidden 필드를 쓰던 방식과 같다. 어느 쪽이든 **id는 브라우저를 거쳐 돌아오는 값**이라 사용자가 바꿀 수 있다. 8장에서 다시 본다.

---

## 5. `useFormStatus` — 제출 중인지 알려주는 훅

```tsx
// SubmitButton.tsx
'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';    // ← react 가 아니라 react-dom

export default function SubmitButton({ children }: { children: ReactNode }) {
    const { pending } = useFormStatus();      // 감싸고 있는 <form> 이 제출 중이면 true

    return (
        <button type="submit" disabled={pending}>
            {pending ? '처리 중...' : children}
        </button>
    );
}
```

```mermaid
stateDiagram-v2
    state "대기 (pending = false)" as Idle
    state "제출 중 (pending = true)" as Pending
    [*] --> Idle
    Idle --> Pending: 추가 클릭 (form 제출)
    Pending --> Idle: Server Action 완료 + 화면 갱신
    note right of Pending
        disabled = true 로 중복 클릭 방지
        버튼 문구 = 처리 중...
    end note
```

| 규칙 | 이유 |
|---|---|
| 훅이므로 **클라이언트 컴포넌트** | 그래서 폼(페이지)은 서버 컴포넌트로 두고 **버튼만** 클라이언트로 분리했다 (02장의 "클라이언트 경계는 잎사귀로") |
| 반드시 `<form>` **안쪽** 자식 컴포넌트에서 호출 | 자신을 감싼 form의 상태를 읽는다. form을 렌더링하는 **같은 컴포넌트**에서 호출하면 항상 `pending: false` |

> 💡 `useFormStatus()`는 `pending` 외에도 `data`(제출 중인 FormData), `method`, `action`을 돌려준다. 예를 들어 `data?.get('title')`로 "'○○' 추가 중..." 같은 문구를 만들 수 있다.

---

## 6. `useActionState` — 서버 처리 결과를 화면에 보여주기 ⭐

할 일 목록은 "결과를 화면에 다시 그리는 것"으로 충분했다. 하지만 회원가입처럼 **서버의 처리 결과(검증 에러, 성공 메시지)를 보여줘야** 할 때는 Server Action의 **반환값**이 필요하다. 그때 쓰는 훅이 `useActionState`다.

```ts
// form/types.ts — 'use server' 파일에서는 async 함수만 export 할 수 있으므로 타입은 분리
export type SignupState = {
    success: boolean;
    message: string;
};
```

### Server Action — 매개변수가 두 개

```ts
// form/actions.ts — TODO 1, 2 완성본
'use server';

import type { SignupState } from './types';

export async function signup(prevState: SignupState, formData: FormData): Promise<SignupState> {
    await sleep(1000);   // isPending 확인용 지연

    const username = String(formData.get('username') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();

    // TODO 1 : 서버 검증 — 실패하면 success: false + 에러 메시지
    if (username.length < 2) {
        return { success: false, message: '이름은 2글자 이상 입력하세요.' };
    }
    if (!email.includes('@')) {
        return { success: false, message: '이메일 형식이 올바르지 않습니다.' };
    }

    // 실제 프로젝트라면 여기서 DB 에 저장한다
    console.log('[Server Action] 회원가입 완료 :', username, email);

    // TODO 2 : 성공 메시지
    return { success: true, message: `${username}님, 회원가입이 완료되었습니다.` };
}
```

| | 일반 Server Action (`createTodo`) | `useActionState`용 (`signup`) |
|---|---|---|
| 매개변수 | `(formData)` | **`(prevState, formData)`** |
| 반환값 | 없음 (`void`) | **새 상태** → 화면의 `state`로 들어간다 |
| `prevState` | — | 직전에 반환했던 상태 (처음에는 초기값) |

### 클라이언트 컴포넌트에서 연결

```tsx
// form/SignupForm.tsx — TODO 1, 2, 3 완성본
'use client';

import { useActionState } from 'react';     // ← 이건 react (useFormStatus 는 react-dom)
import { signup } from './actions';         // 클라이언트에서 import 해도 실행은 서버
import type { SignupState } from './types';

const initialState: SignupState = { success: false, message: '' };

export default function SignupForm() {
    // TODO 1
    const [state, formAction, isPending] = useActionState(signup, initialState);

    return (
        <form action={formAction} className="client" style={{ width: 400 }}>
            <div><input name="username" placeholder="이름" /></div>
            <div><input name="email" placeholder="이메일" /></div>

            {/* TODO 2 : 처리 중에는 비활성화 + 문구 변경 */}
            <button type="submit" disabled={isPending}>
                {isPending ? '가입 처리 중...' : '회원가입'}
            </button>

            {/* TODO 3 : Server Action 이 반환한 message 출력 */}
            {state.message && (
                <p className={state.success ? undefined : 'error'}>{state.message}</p>
            )}
        </form>
    );
}
```

| 반환값 | 의미 |
|---|---|
| `state` | Server Action이 마지막으로 반환한 값 (처음엔 `initialState`) |
| `formAction` | `<form action={formAction}>`에 연결할 함수 (원래 `signup`을 감싼 것) |
| `isPending` | Server Action이 실행 중이면 `true` |

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 270" width="100%" role="img" aria-label="useActionState의 순환: 클라이언트 SignupForm이 formAction으로 제출하면 서버의 signup이 prevState와 formData를 받아 검증한 뒤 새 상태를 반환하고, 그 값이 state로 들어간다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="nx4-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3d6a9e"/></marker><marker id="nx4-a3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="270" rx="12" fill="#fbf8f1"/><rect x="25" y="40" width="280" height="180" rx="10" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.5"/><text x="165" y="64" text-anchor="middle" font-size="13.5" font-weight="700" fill="#3d6a9e">SignupForm ('use client')</text><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11" fill="#2b2724"><text x="40" y="90">const [state, formAction, isPending]</text><text x="52" y="108">= useActionState(signup, initialState)</text></g><rect x="40" y="122" width="250" height="30" rx="6" fill="#fff" stroke="#3d6a9e"/><text x="165" y="142" text-anchor="middle" font-size="11.5" font-family="'D2Coding','JetBrains Mono',Consolas,monospace" fill="#2b2724">&lt;form action={formAction}&gt;</text><rect x="40" y="166" width="250" height="40" rx="6" fill="#fff" stroke="#3d6a9e"/><text x="165" y="184" text-anchor="middle" font-size="11.5" fill="#2b2724">state.message 출력</text><text x="165" y="199" text-anchor="middle" font-size="10.5" fill="#6b625a">버튼 disabled = isPending</text><rect x="415" y="40" width="280" height="180" rx="10" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="555" y="64" text-anchor="middle" font-size="13.5" font-weight="700" fill="#b5523b">signup ('use server')</text><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11" fill="#2b2724"><text x="430" y="90">(prevState, formData)</text><text x="430" y="114">username.length &lt; 2 ?</text><text x="430" y="134">!email.includes('@') ?</text></g><rect x="430" y="150" width="250" height="26" rx="6" fill="#fff" stroke="#b5523b"/><text x="555" y="168" text-anchor="middle" font-size="11" fill="#b5523b">실패 → { success: false, message }</text><rect x="430" y="182" width="250" height="26" rx="6" fill="#fff" stroke="#2f7f73"/><text x="555" y="200" text-anchor="middle" font-size="11" fill="#2f7f73">성공 → { success: true, message }</text><line x1="292" y1="137" x2="412" y2="100" stroke="#3d6a9e" stroke-width="1.8" marker-end="url(#nx4-a2)"/><text x="360" y="100" text-anchor="middle" font-size="11.5" font-weight="700" fill="#3d6a9e">① 제출 (POST)</text><text x="360" y="132" text-anchor="middle" font-size="10.5" fill="#6b625a">isPending = true</text><line x1="428" y1="190" x2="294" y2="190" stroke="#b5523b" stroke-width="1.8" marker-end="url(#nx4-a3)"/><text x="360" y="182" text-anchor="middle" font-size="11.5" font-weight="700" fill="#b5523b">② return → state</text><text x="360" y="206" text-anchor="middle" font-size="10.5" fill="#6b625a">isPending = false</text><text x="360" y="250" text-anchor="middle" font-size="12" fill="#6b625a">반환한 state는 다음 제출 때 prevState(첫 번째 인자)로 다시 들어간다</text></svg></div>

```mermaid
sequenceDiagram
    autonumber
    participant F as SignupForm (클라이언트)
    participant S as signup (서버)
    Note over F: state = initialState<br/>success false, message 빈 문자열
    F->>S: formAction(formData) - 이름 '김'
    Note over F: isPending = true
    S->>S: username.length 가 2 미만
    S-->>F: success false, message '이름은 2글자 이상...'
    Note over F: state 갱신 → 에러 메시지 표시
    F->>S: 다시 제출 (prevState = 방금 받은 state)
    S->>S: 검증 통과 → 저장
    S-->>F: success true, message '...님, 회원가입이 완료되었습니다.'
```

### React 수업의 회원가입 폼과 비교

| React 수업 (`03_event.jsx`) | `useActionState` + Server Action |
|---|---|
| `useState`로 `{ username, email }` 관리 | 입력값을 state로 관리하지 **않는다** |
| `onChange`마다 state 변경 | 제출할 때 `FormData`로 한 번에 서버에 전달 |
| `onSubmit` + `e.preventDefault()` + `fetch` | `<form action={formAction}>` |
| 로딩 state를 직접 관리 | `isPending` 제공 |
| 결과 메시지 state를 직접 관리 | Server Action의 **반환값**이 곧 `state` |

> 💡 **`isPending` vs `useFormStatus`**: 둘 다 "처리 중"을 알려준다. `useActionState`를 쓰는 컴포넌트 안이라면 `isPending`을 바로 쓰면 되고, 버튼을 별도 컴포넌트로 분리해 여러 폼에서 재사용하려면 `useFormStatus`가 편하다.

---

## 7. 서버 검증 — `@Valid` + `BindingResult`와 같은 자리

> **입력값 검증은 반드시 서버에서 한다.** 브라우저의 검증(`required`, `type="email"`)은 개발자 도구로 속성을 지우거나, 요청을 직접 보내면 쉽게 우회된다. (수업 주석)

```mermaid
flowchart LR
    U["사용자 입력"] --> C{"브라우저 검증<br/>required · type=email"}
    C -->|"통과"| A["Server Action<br/>서버 검증"]
    C -.->|"개발자 도구 · curl 로 우회"| A
    A -->|"실패"| E["success false + 메시지 반환<br/>→ 같은 폼에 에러 표시"]
    A -->|"성공"| OK["DB 저장 → 성공 메시지"]
```

브라우저 검증은 **사용자 편의**(즉각적인 피드백), 서버 검증은 **데이터 보호**다. 둘 중 하나만 해야 한다면 서버 검증이다. Spring에서 했던 것과 똑같은 원칙이다.

```java
// Spring MVC
@PostMapping("/signup")
public String signup(@Valid @ModelAttribute SignupForm form, BindingResult bindingResult) {
    if (bindingResult.hasErrors()) {
        return "signup";              // 같은 폼 화면 + 에러 메시지
    }
    memberService.join(form);
    return "redirect:/";
}
```

| Spring MVC | Next.js Server Action |
|---|---|
| `@NotBlank`, `@Size(min = 2)`, `@Email` | `if` 문 또는 스키마 라이브러리(zod 등) |
| `BindingResult.hasErrors()` | 검증 실패 시 `return { success: false, ... }` |
| `return "signup"` + `th:errors` | 반환값이 `state` → `{state.message}` 출력 |
| `return "redirect:/"` | 성공 상태 반환 또는 `redirect('/')` |

### 추가로 알아두면 좋은 것

**① 필드별 에러 메시지** — 상태 타입을 넓히면 `th:errors="*{email}"`처럼 입력칸 옆에 따로 표시할 수 있다.

```ts
export type SignupState = {
    success: boolean;
    message: string;
    errors?: { username?: string; email?: string };   // 필드별 에러
};

// 화면
<input name="email" placeholder="이메일" />
{state.errors?.email && <p className="error">{state.errors.email}</p>}
```

**② 스키마 라이브러리 (zod)** — Bean Validation 애너테이션처럼 규칙을 선언적으로 쓴다.

```ts
import { z } from 'zod';

const SignupSchema = z.object({
    username: z.string().trim().min(2, '이름은 2글자 이상 입력하세요.'),
    email: z.string().trim().email('이메일 형식이 올바르지 않습니다.'),
});

const result = SignupSchema.safeParse(Object.fromEntries(formData));
if (!result.success) {
    return { success: false, message: result.error.issues[0].message };
}
// result.data 는 타입이 보장된 { username: string; email: string }
```

**③ ⚠️ 제출 후 입력칸이 비워진다** — React 19는 `<form action={함수}>`의 제출이 끝나면 **제어되지 않는(uncontrolled) 입력칸을 자동으로 초기화**한다. 검증에 실패해도 사용자가 입력한 값이 사라지는 셈이다. 입력값을 유지하려면 상태에 입력값을 함께 돌려주고 `defaultValue`로 채운다.

```ts
// actions.ts : 실패할 때 입력값도 돌려준다
return { success: false, message: '...', values: { username, email } };

// SignupForm.tsx
<input name="username" defaultValue={state.values?.username} />
```

---

## 8. 보안 — Server Action은 공개 POST 엔드포인트다 ⭐

수업 주석의 이 문장이 Server Action에서 가장 중요하다.

> 서버에서 실행되므로 DB, 비밀 키 등을 안전하게 사용할 수 있다. 단, **누구나 호출할 수 있는 공개 POST API와 같으므로** 입력값 검증과 권한 확인은 반드시 서버에서 한다.

"함수 호출처럼 보인다"는 것이 함정이다. 실제로는 2장에서 본 것처럼 **`Next-Action` 헤더가 붙은 HTTP POST 요청**이다. 브라우저 Network 탭에서 요청을 복사하면 누구든 **다른 값으로** 다시 보낼 수 있다.

```mermaid
flowchart TB
    subgraph CALLERS["누가 호출할 수 있나"]
        direction LR
        N1["정상 사용자<br/>(화면의 form)"]
        N2["다른 사용자<br/>(id 를 바꿔서)"]
        N3["스크립트 · curl<br/>(요청을 복사해서)"]
    end
    CALLERS --> ACT["deleteTodo(id)<br/>= 공개 POST 엔드포인트"]
    ACT --> V1{"① 입력값 검증<br/>타입 · 범위 · 형식"}
    V1 --> V2{"② 인증<br/>로그인했는가?"}
    V2 --> V3{"③ 인가<br/>이 데이터의 주인인가?"}
    V3 --> DB["DB 변경"]
```

수업의 `deleteTodo`는 로그인 개념이 없는 예제라 바로 지운다. 실제 서비스라면 이런 모양이 된다.

```ts
// 의사 코드 (인증 라이브러리 · DB 는 예시)
export async function deleteTodo(id: number) {
    if (!Number.isInteger(id)) throw new Error('잘못된 요청입니다.');   // ① 검증

    const session = await getSession();                                  // ② 인증
    if (!session) throw new Error('로그인이 필요합니다.');

    const todo = await db.todo.findById(id);                             // ③ 인가
    if (!todo || todo.ownerId !== session.userId) throw new Error('권한이 없습니다.');

    await db.todo.delete(id);
    revalidatePath('/actions');
}
```

> 💡 **Spring Security와 비교**: Spring에서는 `SecurityFilterChain`이 URL 단위로 막아 주고, 메서드 단위로는 `@PreAuthorize`를 붙였다. Server Action은 **페이지와 같은 주소로 POST**되기 때문에 "이 페이지는 로그인한 사람만 본다"는 페이지 단위 보호만 믿으면 안 된다. **액션 함수 안에서 매번 확인**하는 것이 원칙이다. (`@PreAuthorize`를 모든 서비스 메서드에 붙이는 느낌)

| Next.js가 기본으로 해 주는 것 | 개발자가 해야 하는 것 |
|---|---|
| 액션 ID를 추측하기 어려운 값으로 만들고, 쓰이지 않는 액션은 클라이언트에 노출하지 않음 | **입력값 검증** (`bind`한 id, hidden 값도 조작 가능) |
| POST만 허용, `Origin`과 `Host` 헤더를 비교해 다른 사이트에서의 호출(CSRF) 차단 | **인증 확인** (로그인 여부) |
| 요청 본문 크기 제한 (기본 1MB, `serverActions.bodySizeLimit`로 조정) | **인가 확인** (본인 데이터인지) |
| 인라인 액션이 클로저로 캡처한 값은 암호화해서 왕복 | 반환값에 **민감 정보를 담지 않기** (반환값은 브라우저로 간다) |

> ⚠️ **`bind`로 넣은 인자도 믿지 않는다.** `deleteTodo.bind(null, todo.id)`의 `todo.id`는 클라이언트를 거쳐 다시 서버로 돌아오는 값이다. 게다가 요청을 직접 만들면 액션에 **아무 인자나** 넣어 호출할 수 있으므로, 사용자가 조작할 수 있는 값이라고 가정해야 한다. Thymeleaf의 hidden 필드를 서버에서 다시 검증했던 것과 똑같이 다루자.

---

## 9. 직렬화 제한과 `'use server'` 파일 규칙

Server Action의 **인자와 반환값은 네트워크를 건너야** 한다. 그래서 React가 직렬화할 수 있는 값만 주고받을 수 있다. (02장에서 서버 컴포넌트가 클라이언트 컴포넌트에 넘기는 props와 같은 제한이다)

| 주고받을 수 있다 ✅ | 주고받을 수 없다 ❌ |
|---|---|
| `string`, `number`, `boolean`, `null`, `undefined`, `bigint` | 일반 함수 (Server Action 자신은 예외) |
| 배열, 평범한 객체(plain object) | **클래스 인스턴스** (메서드 · 프로토타입이 사라짐) |
| `Date`, `Map`, `Set` | DOM 요소, 이벤트 객체 |
| `FormData`, `File` (FormData 안) | `Symbol` (전역 등록된 것 제외) |
| `Promise`, TypedArray · ArrayBuffer | 순환 참조가 있는 복잡한 객체 (ORM 엔티티 등은 DTO로 변환 권장) |

> 💡 Spring에서 엔티티를 그대로 JSON으로 내보내지 않고 **DTO**로 바꾸던 습관이 여기서도 유효하다. 반환값은 `{ success, message }`처럼 **화면에 필요한 평범한 객체**로 만들자.

### `'use server'` 파일의 규칙

| 규칙 | 결과 |
|---|---|
| **async 함수만** export 할 수 있다 | 상수 · 객체를 export 하면 빌드 에러. 그래서 `initialState`는 `SignupForm.tsx`에, 타입은 `types.ts`에 분리했다 |
| export 한 함수는 모두 **호출 가능한 엔드포인트**가 된다 | 내부용 헬퍼(`sleep`)는 export 하지 않는다 |
| `<form action>`에 직접 연결하는 함수는 `void` 반환 | 반환값을 화면에서 쓰려면 `useActionState` |

---

## 10. 점진적 향상 (Progressive Enhancement) — JS가 없어도 동작한다

수업 주석: "JS가 로딩되기 전에도(또는 JS가 꺼져 있어도) 일반 HTML form처럼 동작한다."

서버 컴포넌트에서 `<form action={createTodo}>`를 렌더링하면, Next.js는 **진짜 HTML `<form method="POST">`** 를 만들고 어떤 액션을 부를지 숨은 필드로 넣어 둔다. 그래서 JS가 없어도 브라우저의 기본 form 제출(전체 페이지 POST)로 동작한다.

| | JS 로드 완료 | JS 로드 전 / JS 꺼짐 |
|---|---|---|
| 제출 방식 | `fetch`로 POST (페이지 유지) | 브라우저 기본 form POST (페이지 전체 이동) |
| 화면 갱신 | 응답의 RSC로 필요한 부분만 교체 | 서버가 새 HTML 전체를 응답 |
| `useFormStatus` 처리 중 표시 | 동작 | 동작하지 않음 (훅은 JS 필요) |
| 결과 | 할 일이 추가됨 | **할 일이 추가됨** |

> 💡 **직접 확인**: 크롬 개발자 도구 → `Ctrl + Shift + P` → "Disable JavaScript" → `/actions`에서 할 일을 추가해 보자. 처리 중 문구는 안 보이지만 추가와 삭제는 된다. React 수업의 `onSubmit` + `fetch` 방식은 JS가 없으면 아무 일도 일어나지 않는다. 이것이 Spring + Thymeleaf의 전통적인 form이 가진 장점을 React 쪽으로 다시 가져온 것이다.

> 💡 클라이언트 컴포넌트의 form(`useActionState`)도 하이드레이션이 끝나기 전의 제출을 처리하도록 설계되어 있다. 느린 네트워크에서 JS가 도착하기 전에 사용자가 버튼을 눌러도 제출이 사라지지 않는다.

---

## 11. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| Server Action | `'use server'` 파일의 async 함수. 브라우저에서 호출, **서버에서 실행**. 내부적으로 POST (`Next-Action` 헤더) |
| 연결 | `<form action={createTodo}>`. `input`의 `name`이 `FormData`의 키 |
| `FormData` | `get()`은 `string \| File \| null` → `typeof`로 **타입 좁히기** |
| 화면 갱신 | `revalidatePath('/actions')`. 안 부르면 데이터만 바뀌고 화면은 그대로 |
| 이동 | `redirect('/posts')` (`try/catch` 밖에서). Spring의 `redirect:` |
| 인자 전달 | `deleteTodo.bind(null, todo.id)` → `deleteTodo(id, formData)` |
| `useFormStatus` | `react-dom`. `<form>` **안쪽** 자식에서 `pending` 읽기 → 버튼 비활성화 |
| `useActionState` | `react`. `[state, formAction, isPending]`. 액션은 `(prevState, formData)`, 반환값이 `state` |
| 서버 검증 | 브라우저 검증은 편의, 서버 검증은 필수. `@Valid` + `BindingResult` 자리 |
| 보안 | 액션 = **공개 POST 엔드포인트**. 검증 · 인증 · 인가를 액션 안에서. `bind` 값도 조작 가능 |
| 직렬화 | 인자 · 반환값은 평범한 값 · 객체만. 클래스 인스턴스 · 함수 불가 |
| `'use server'` 규칙 | async 함수만 export → 타입 · 초기값은 다른 파일로 |
| 점진적 향상 | JS 없이도 일반 HTML form으로 동작 |

- **핵심 키워드** : Server Actions, `'use server'`, `<form action>`, `FormData`, 타입 좁히기, `revalidatePath`, `revalidateTag`, `redirect`, PRG, `bind`, `useFormStatus`, `pending`, `useActionState`, `prevState`, `isPending`, 서버 검증, zod, 공개 엔드포인트, 인증 · 인가, 직렬화, 점진적 향상
