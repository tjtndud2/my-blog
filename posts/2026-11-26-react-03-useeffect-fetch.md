---
title: "[React] 03. useEffect와 데이터 패칭 — 포켓몬·해리포터 도감과 라우팅"
date: 2026-11-26
time: "09:01"
section: Study Notes
module: Module 3
categories: [React]
tags: [React, useEffect, 의존성배열, cleanup, StrictMode, fetch, async, await, Promise.all, 경쟁상태, AbortController, 로딩상태, 에러처리, ReactRouter, Outlet, NavLink, 404]
summary: "렌더링 이후에 실행되는 useEffect의 의존성 배열과 정리 함수, fetch로 API 데이터를 불러오는 패턴, 경쟁 상태와 ignore 플래그, 로딩·에러 처리, 그리고 앱을 묶는 라우팅·레이아웃·404 구조"
---

> **이번 글에서 다루는 것**
> 1. **부수 효과(Side Effect)** 와 렌더링 이후에 실행되는 `useEffect`
> 2. **의존성 배열** 세 가지 형태와 실행 시점, StrictMode에서 두 번 실행되는 이유
> 3. **정리(cleanup) 함수**: 타이머 시작과 정리
> 4. **fetch**로 데이터 불러오기: `async`/`await`, 무한 요청 함정, 로딩·에러 상태
> 5. **포켓몬 도감**: `[id]` 의존성, **경쟁 상태(Race Condition)** 와 `ignore` 플래그, `AbortController`
> 6. **해리포터 도감**: `Promise.all`, `res.ok` 검사, `try/catch`로 에러 상태
> 7. 앱 구조: **라우팅 · 레이아웃 · 404** 와 SPA
>
> 02편까지의 컴포넌트는 "받은 데이터를 그리기"만 했다. 이번에는 **서버에서 데이터를 가져와** 그리는, 실무에서 가장 많이 쓰는 패턴을 익힌다.

**React 시리즈**: 01. React 시작과 JSX·컴포넌트 → 02. Props·State·이벤트·반복 렌더링 → **03. useEffect와 데이터 패칭·라우팅**

```
data-fetch-app-skeleton/src
├── main.jsx               ← createRoot(...).render(<App/>)  (StrictMode 없음)
├── App.jsx                ← BrowserRouter · 중첩 Route · path="*"
├── layouts/Layout.jsx     ← Navbar + <Outlet/>
├── components/Navbar.jsx  ← NavLink 8개 + activeStyle
├── pages/Main.jsx         ← index 페이지
├── errors/Error404.jsx    ← 없는 주소 → 404 + 메인으로 Link
└── chap
    ├── 01 ~ 04            ← 02편 (props · state · event · iteration)
    ├── 05_useEffect.jsx   ← 의존성 배열 3종, Timer 정리 함수
    ├── 06_fetch.jsx       ← jsonplaceholder 회원 목록
    ├── 07_pokemon.jsx     ← PokeAPI, [id] + ignore
    └── 08_harrypotter.jsx ← PotterDB, Promise.all + 에러 처리
```

---

## 1. 렌더링과 부수 효과 — 왜 `useEffect`가 필요한가

02편에서 본 것처럼 컴포넌트 함수는 **언제든, 몇 번이든 다시 호출**된다. 그래서 컴포넌트 본문(렌더링)은 **순수**해야 한다. 같은 props·state면 같은 JSX만 계산하고, 바깥 세상을 건드리지 않아야 한다.

그런데 실제 앱에는 바깥 세상을 건드리는 일이 반드시 있다.

| 부수 효과 (Side Effect) | 예 |
|---|---|
| 서버 통신 | 백엔드 API 호출 (`fetch`, axios) |
| 타이머 | `setInterval`, `setTimeout` |
| 브라우저 API | `document.title` 변경, 이벤트 리스너 등록, `localStorage` |
| 외부 라이브러리 | 지도·차트 라이브러리를 DOM에 붙이기 |

이런 일을 컴포넌트 본문에 바로 쓰면 **렌더링할 때마다** 실행된다. 특히 fetch 후 setState를 하면 "렌더 → 요청 → setState → 렌더 → 요청..."이 끝없이 반복된다. 그래서 React는 **"렌더링이 끝나고 화면에 반영된 뒤에 실행할 작업"** 을 따로 등록하는 `useEffect`를 제공한다.

```mermaid
flowchart LR
    A["렌더<br/>컴포넌트 함수 실행<br/>(순수해야 함)"] --> B["커밋<br/>DOM 반영"]
    B --> C["브라우저 페인트<br/>사용자가 화면을 봄"]
    C --> D["useEffect 실행<br/>API 요청 · 타이머 등"]
    D -->|"setState 하면"| A
```

> 💡 수업 주석의 핵심: *API 호출은 비동기라 언제 끝날지 알 수 없다. 그래서 컴포넌트를 먼저 띄우고, 응답이 오는 대로 데이터를 끼워 넣는다.* 사용자는 빈 화면 대신 "불러오는 중..."이라도 먼저 본다.

> 💡 **Thymeleaf와 비교**: 서버 렌더링은 컨트롤러가 DB 조회를 **끝낸 뒤** 완성된 HTML을 보낸다. 데이터가 늦으면 페이지 자체가 늦게 뜬다. React는 **빈 화면을 먼저** 그리고 데이터는 브라우저가 나중에 가져온다. 그래서 "로딩 중" 상태를 직접 그려야 한다.

---

## 2. 의존성 배열 — 언제 다시 실행할까 ⭐

```jsx
useEffect(() => { 실행할 코드 }, [의존성 배열]);
```

```jsx
function EffectTest() {
    const [count, setCount] = useState(0);
    const [text, setText] = useState('');

    // 1. 의존성 배열 없음 : 렌더링될 때마다 실행
    useEffect(() => {
        console.log("[의존성 배열 없음.] 렌더링 이후에 시작");
    });

    // 2. 빈 배열 : 마운트 시 1번만 실행
    useEffect(() => {
        console.log("[빈 배열.] 마운트 시 1번만 실행된다.");
    }, []);

    // 3. [count] : 마운트 + count가 바뀔 때만 실행
    useEffect(() => {
        console.log("[count] 관리하는 count 가 바뀔 때만 실행된다.");
    }, [count]);

    console.log("EffectTest 컴포넌트 렌더링!");

    return (
        <>
            <h2>count: {count}</h2>
            <button onClick={() => setCount(count + 1)}>+ 1</button>
            <br/>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="입력해서 콘솔 확인"/>
        </>
    );
}
```

| 형태 | 실행 시점 | 주 용도 |
|---|---|---|
| `useEffect(fn)` 배열 생략 | **매 렌더링 후** | 거의 쓰지 않는다 (렌더링마다 API 호출 위험) |
| `useEffect(fn, [])` 빈 배열 | **마운트 후 1번** | 화면 진입 시 초기 데이터 조회, 타이머 시작 |
| `useEffect(fn, [a, b])` | 마운트 후 + **a나 b가 바뀐 렌더 후** | 검색어·페이지 번호·id가 바뀔 때 다시 조회 |

### 콘솔로 확인하는 실행 순서

```mermaid
sequenceDiagram
    actor U as 사용자
    participant C as EffectTest
    participant E1 as effect 배열 없음
    participant E2 as effect []
    participant E3 as effect [count]
    Note over C: 마운트
    C->>C: "컴포넌트 렌더링!" (본문이 먼저)
    C->>E1: 실행
    C->>E2: 실행
    C->>E3: 실행
    U->>C: +1 클릭 (count 0 → 1)
    C->>C: "컴포넌트 렌더링!"
    C->>E1: 실행
    C->>E3: 실행 (count 바뀜)
    Note over E2: 실행 안 됨
    U->>C: input에 입력 (text 변경)
    C->>C: "컴포넌트 렌더링!"
    C->>E1: 실행
    Note over E2,E3: 실행 안 됨 (count 그대로)
```

- **본문의 `console.log`가 항상 effect들보다 먼저** 찍힌다. effect는 렌더링이 끝난 **뒤**에 실행되기 때문이다.
- 같은 컴포넌트의 effect들은 **작성한 순서대로** 실행된다.
- React는 의존성 배열의 각 값을 **이전 렌더의 값과 `Object.is`로 비교**해서 하나라도 다르면 다시 실행한다. 객체·배열을 의존성에 넣으면 렌더마다 새로 만들어지는 경우 **매번 다르다고 판단**하니 주의한다.

> 💡 수업 주석의 "실시간 검색 동기화" 예처럼 `[keyword]`에 매 키 입력마다 바뀌는 값을 넣으면 글자 하나 칠 때마다 API가 호출된다. 실무에서는 입력이 멈춘 뒤 일정 시간(예: 300ms) 후에 요청하는 **디바운스(debounce)** 를 함께 쓴다.

> ⚠️ **의존성 배열에 거짓말하지 않기**: effect 안에서 쓰는 props·state는 모두 의존성 배열에 넣는 것이 원칙이다. 빠뜨리면 effect가 **옛날 값(stale closure)** 을 계속 사용한다. ESLint의 `react-hooks/exhaustive-deps` 규칙이 이것을 경고해 준다.

### StrictMode에서 effect가 두 번 실행되는 이유

이 프로젝트의 `main.jsx`는 `<App />`만 렌더링한다. 그런데 `npm create vite`의 기본 템플릿은 다음처럼 **StrictMode**로 감싸져 있다.

```jsx
createRoot(document.getElementById('root')).render(
    <StrictMode>
        <App />
    </StrictMode>
)
```

StrictMode는 **개발 모드에서만** 컴포넌트를 마운트 → **즉시 언마운트(cleanup 실행)** → 다시 마운트한다. 그래서 `[]` effect의 로그와 API 요청이 **두 번** 보인다. 버그가 아니라, **정리 함수를 빠뜨린 effect를 일부러 드러내기 위한** 검사다. 배포(production) 빌드에서는 한 번만 실행된다.

| | StrictMode 없음 (수업 코드) | StrictMode 있음 (Vite 기본) |
|---|---|---|
| `[]` effect (개발 모드) | 1번 | effect → cleanup → effect |
| 컴포넌트 본문 (개발 모드) | 1번 | 2번 호출 (순수성 검사) |
| 배포 빌드 | 1번 | 1번 |

> 💡 "두 번 실행돼서 요청이 두 번 간다"는 이유로 StrictMode를 지우기보다, 3·5장의 **정리 함수**를 제대로 작성하면 두 번 실행돼도 결과가 같아진다. 그게 StrictMode가 원하는 것이다.

---

## 3. 정리(cleanup) 함수 — 시작한 것은 끝낸다

effect에서 **함수를 return** 하면 그것이 정리 함수다. 실행 시점은 두 번이다.

1. **effect가 다시 실행되기 직전** (의존성이 바뀌었을 때, 이전 effect를 정리)
2. **컴포넌트가 사라질 때** (언마운트)

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 265" width="100%" role="img" aria-label="마운트 때는 렌더, 커밋, effect 순서로 실행되고, 의존성 값이 바뀌면 렌더와 커밋 뒤 이전 cleanup과 새 effect가 실행되며, 언마운트 때는 마지막 cleanup이 실행된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re3-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="265" rx="12" fill="#fbf8f1"/><text x="360" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2b2724">useEffect의 생명주기</text><rect x="20" y="46" width="200" height="180" rx="10" fill="#fff" stroke="#3d6a9e" stroke-width="1.5"/><rect x="260" y="46" width="200" height="180" rx="10" fill="#fff" stroke="#c47f22" stroke-width="1.5"/><rect x="500" y="46" width="200" height="180" rx="10" fill="#fff" stroke="#b5523b" stroke-width="1.5"/><g font-size="13" font-weight="700" text-anchor="middle"><text x="120" y="68" fill="#3d6a9e">① 마운트 (처음 등장)</text><text x="360" y="68" fill="#c47f22">② 의존성 값 변경</text><text x="600" y="68" fill="#b5523b">③ 언마운트 (사라짐)</text></g><g fill="#f4f1ea" stroke="#8a8178"><rect x="35" y="82" width="170" height="26" rx="6"/><rect x="35" y="116" width="170" height="26" rx="6"/><rect x="275" y="82" width="170" height="26" rx="6"/><rect x="275" y="116" width="170" height="26" rx="6"/><rect x="515" y="82" width="170" height="26" rx="6"/></g><g fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"><rect x="35" y="150" width="170" height="26" rx="6"/><rect x="275" y="184" width="170" height="26" rx="6"/></g><g fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"><rect x="275" y="150" width="170" height="26" rx="6"/><rect x="515" y="116" width="170" height="26" rx="6"/></g><g font-size="12" fill="#2b2724" text-anchor="middle"><text x="120" y="99">render : 함수 실행</text><text x="120" y="133">commit : DOM 반영</text><text x="120" y="167" font-weight="700" fill="#2f7f73">effect 실행</text><text x="360" y="99">render : 함수 실행</text><text x="360" y="133">commit : DOM 반영</text><text x="360" y="167" font-weight="700" fill="#b5523b">이전 effect의 cleanup</text><text x="360" y="201" font-weight="700" fill="#2f7f73">새 effect 실행</text><text x="600" y="99">DOM에서 제거</text><text x="600" y="133" font-weight="700" fill="#b5523b">마지막 cleanup 실행</text></g><g font-size="11" fill="#6b625a" text-anchor="middle"><text x="120" y="200">예: setInterval 시작</text><text x="600" y="170">예: clearInterval</text><text x="600" y="188">ignore = true</text><text x="600" y="206">이벤트 리스너 제거</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="222" y1="136" x2="256" y2="136" marker-end="url(#re3-a1)"/><line x1="462" y1="136" x2="496" y2="136" marker-end="url(#re3-a1)"/></g><text x="360" y="250" text-anchor="middle" font-size="12" fill="#2b2724">cleanup은 항상 "이전" effect가 만든 것을 정리한다. 새 effect보다 먼저, 그리고 마지막에 한 번 더</text></svg></div>

### Timer — 정리 함수가 없으면 생기는 일

수업 코드의 `Timer`는 TODO 4가 비어 있어 시간이 멈춰 있다. 완성하면 다음과 같다.

```jsx
function Timer() {
    // 함수를 넘기면 첫 렌더에서 한 번만 계산 (지연 초기화)
    const [time, setTime] = useState(() => new Date().toLocaleTimeString());

    useEffect(() => {
        const timerId = setInterval(() => {
            console.log('tick');
            setTime(new Date().toLocaleTimeString());
        }, 1000);

        return () => clearInterval(timerId);   // 정리 함수 : 언마운트 시 타이머 종료
    }, []);

    return <h2>현재 시간: {time}</h2>;
}

export default function Effect() {
    const [isShow, setIsShow] = useState(false);
    return (
        <>
            <button onClick={() => setIsShow(!isShow)}>타이머 토글</button>
            {isShow && <Timer/>}          {/* false가 되면 Timer 언마운트 */}
        </>
    );
}
```

```mermaid
sequenceDiagram
    actor U as 사용자
    participant P as Effect (부모)
    participant T as Timer
    participant B as 브라우저 타이머
    U->>P: 토글 클릭 (isShow = true)
    P->>T: 마운트
    T->>B: setInterval 시작
    loop 1초마다
        B->>T: tick → setTime
    end
    U->>P: 토글 클릭 (isShow = false)
    P->>T: 언마운트
    alt 정리 함수 있음
        T->>B: clearInterval → tick 멈춤
    else 정리 함수 없음
        B->>B: tick 계속 찍힘 (사라진 컴포넌트의 타이머)
        Note over B: 토글할 때마다 타이머가 하나씩 늘어남
    end
```

> 💡 **Java와 비교**: `try-with-resources`나 `finally`에서 `close()`를 호출해 자원을 반납하는 것과 같다. effect가 무언가를 **열었다면**(타이머, 구독, 연결, 이벤트 리스너) 정리 함수에서 **닫는다**.

> 💡 `useState(() => new Date()...)`처럼 초기값 자리에 **함수**를 넘기면 **지연 초기화(lazy initialization)** 가 된다. 값을 직접 넘기면 `new Date().toLocaleTimeString()`이 렌더링될 때마다 계산되고(결과는 버려짐), 함수를 넘기면 첫 렌더에서만 호출된다. 계산이 무거운 초기값에 쓴다.

---

## 4. fetch로 데이터 불러오기 — 가장 많이 쓰는 패턴

```jsx
function UserCard({user}) {
    return (
        <div style={{display: 'inline-block', width: 300, margin: 10, padding: 10, background: 'powderblue'}}>
            <h4>{user.name}</h4>
            <p>
                email: {user.email}<br/>
                phone: {user.phone}<br/>
                city: {user.address.city}
            </p>
        </div>
    );
}

function UserList() {
    const [users, setUsers] = useState([]);          // ① 데이터를 담을 state (빈 값)

    useEffect(() => {                                // ② 마운트 시 한 번만
        async function loadUsers() {
            const res = await fetch("https://jsonplaceholder.typicode.com/users");
            const json = await res.json();           // 응답 본문(JSON 문자열) → JS 객체
            setUsers(json);                          // ③ state 저장 → 리렌더링
        }
        loadUsers();
    }, []);

    if (users.length === 0) return <h3>불러오는 중...</h3>;

    return (
        <div>
            {users.map(user => <UserCard key={user.id} user={user} />)}
        </div>
    );
}
```

`UserList`는 **데이터를 가져와 관리**하고, `UserCard`는 **받은 데이터를 그리기만** 한다. 02편의 props가 여기서 역할 분리에 쓰인다.

```mermaid
sequenceDiagram
    participant R as React
    participant UL as UserList
    participant API as jsonplaceholder
    R->>UL: 첫 렌더 (users = 빈 배열)
    UL-->>R: "불러오는 중..." 표시
    Note over R: 화면에 먼저 반영
    R->>UL: effect 실행 (빈 배열이라 1번만)
    UL->>API: fetch /users
    API-->>UL: Response (본문은 아직 스트림)
    UL->>UL: await res.json()
    UL->>R: setUsers(10명)
    R->>UL: 리렌더 (users = 10명)
    UL-->>R: UserCard × 10 표시
```

### `fetch`와 `async` / `await` 짚고 가기

| 단계 | 코드 | 결과 |
|---|---|---|
| 요청 | `fetch(url)` | **Promise** 반환 (응답이 오면 Response 객체로 채워질 "약속") |
| 응답 헤더 도착 | `await fetch(url)` | `Response` 객체 (`status`, `ok`, `headers`) |
| 본문 해석 | `await res.json()` | JSON 문자열을 파싱한 **JS 객체/배열** (이것도 Promise라 await) |

- `await`는 "Promise가 끝날 때까지 **이 함수 안에서만** 기다려"라는 뜻이다. 브라우저 전체가 멈추는 것이 아니라, 그동안 다른 일(렌더링, 클릭 처리)은 계속된다.
- `await`를 쓰려면 함수가 `async`여야 한다.

> 💡 **Java와 비교**: `CompletableFuture`를 `.get()`으로 기다리면 스레드가 막히지만, JavaScript의 `await`는 **싱글 스레드를 막지 않고** 함수 실행만 잠시 멈췄다가 응답이 오면 이어서 실행한다 (JavaScript 01편의 이벤트 루프). Spring의 `RestTemplate` 대신 브라우저 내장 `fetch`를 쓰는 셈이고, `WebClient`의 비동기 스타일과 더 비슷하다.

### 왜 effect 콜백을 `async`로 만들지 않을까?

```jsx
// ❌ 이렇게 쓰면 안 된다
useEffect(async () => {
    const res = await fetch(url);
    ...
}, []);
```

`async` 함수는 **항상 Promise를 반환**한다. 그런데 effect 콜백이 반환할 수 있는 것은 **정리 함수(또는 아무것도 없음)** 뿐이다. React는 Promise를 정리 함수로 쓸 수 없으므로 경고를 낸다. 그래서 수업 코드처럼 **안에 async 함수를 만들고 바로 호출**한다.

### 의존성 배열을 빼면: 무한 요청

```mermaid
flowchart LR
    A["렌더"] --> B["effect 실행<br/>(배열 없음 → 매번)"]
    B --> C["fetch 응답"]
    C --> D["setUsers(새 배열)"]
    D -->|"새 배열 = 새 참조<br/>→ 리렌더"| A
```

`json`은 요청할 때마다 **새로 만들어진 배열**이라 내용이 같아도 참조가 다르다. 그래서 리렌더링 → effect → 요청이 끝없이 반복된다. 네트워크 탭에 요청이 폭주한다.

### 로딩 · 에러 상태를 제대로 다루기

수업 코드는 `users.length === 0`을 로딩으로 판단한다. 간단하지만 두 가지 허점이 있다.

1. 서버가 **정상적으로 빈 목록**을 돌려주면 영원히 "불러오는 중..."이다.
2. **요청이 실패**해도 영원히 "불러오는 중..."이다.

| 상황 | `fetch`의 동작 |
|---|---|
| 네트워크 끊김, CORS 차단 | Promise가 **reject** → `catch`로 잡힘 |
| 서버가 **404 / 500** 응답 | Promise는 **정상 resolve**! `res.ok === false`, `res.status`로 직접 확인해야 함 |

```jsx
function UserList() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadUsers() {
            try {
                const res = await fetch("https://jsonplaceholder.typicode.com/users");
                if (!res.ok) throw new Error(`HTTP ${res.status}`);   // 4xx/5xx 직접 처리
                setUsers(await res.json());
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadUsers();
    }, []);

    if (loading) return <h3>불러오는 중...</h3>;
    if (error)   return <h3>에러: {error}</h3>;
    if (users.length === 0) return <p>회원이 없습니다.</p>;
    return <div>{users.map(user => <UserCard key={user.id} user={user}/>)}</div>;
}
```

```mermaid
stateDiagram-v2
    state "로딩 중 (loading = true)" as Loading
    state "응답 성공" as Success
    state "에러 표시 (error)" as Failed
    state "빈 목록 안내" as Empty
    state "목록 표시" as List
    [*] --> Loading
    Loading --> Success : res.ok
    Loading --> Failed : reject 또는 res.ok 아님
    Success --> Empty : 길이 0
    Success --> List : 길이 1 이상
```

> 💡 (참고) 실무에서는 **axios**를 많이 쓴다. JSON 변환이 자동(`res.data`)이고 4xx/5xx를 **에러로 throw** 해준다. 더 나아가 캐싱·재시도·로딩 상태를 관리해 주는 **TanStack Query(React Query)** 같은 라이브러리를 쓰면 이 장의 보일러플레이트가 대부분 사라진다. React 공식 문서도 effect에서 직접 fetch하는 것보다 이런 도구나 프레임워크 기능을 권한다. 다만 원리를 아는 것이 먼저다.

---

## 5. 포켓몬 도감 — `[id]` 의존성과 경쟁 상태 ⭐

지금까지 배운 것이 모두 모인다.

| 개념 | 포켓몬 도감에서 |
|---|---|
| state | 현재 번호 `id`, 받아온 데이터 `pokemon` |
| event | 이전 / 다음 버튼 |
| useEffect | **`id`가 바뀔 때마다** 다시 요청 → `[id]` |
| props | 받아온 데이터를 `PokemonCard`에 전달 |
| 반복 렌더링 | 타입 목록 `types.map` |

```jsx
function PokemonCard({pokemon}) {
    return (
        <div>
            <h2>{pokemon.name}</h2>
            <img src={pokemon.sprites.front_default} alt={pokemon.name}/>
            <p>키: {pokemon.height / 10}m / 몸무게: {pokemon.weight / 10}kg</p>
            <p>
                타입: {pokemon.types.map(t => <span key={t.type.name}> {t.type.name}</span>)}
            </p>
        </div>
    );
}

export default function Pokemon() {
    const [id, setId] = useState(1);
    const [pokemon, setPokemon] = useState(null);

    useEffect(() => {
        let ignore = false;                               // 이번 effect 전용 플래그
        async function loadPokemon() {
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
            const json = await res.json();
            if (!ignore) setPokemon(json);                // 아직 유효한 요청일 때만 반영
        }
        loadPokemon();
        return () => { ignore = true; };                  // 다음 effect 직전 / 언마운트 시
    }, [id]);

    return (
        <>
            <h1>포켓몬 도감</h1>
            <button onClick={() => setId(prev => prev - 1)} disabled={id === 1}>이전</button>
            <span> No.{id} </span>
            <button onClick={() => setId(prev => prev + 1)}>다음</button>

            {pokemon?.id === id ? <PokemonCard pokemon={pokemon}/> : <h3>불러오는 중...</h3>}
        </>
    );
}
```

> 💡 PokeAPI는 키(height)를 **데시미터**, 몸무게(weight)를 **헥토그램** 단위로 준다. 그래서 `/ 10`으로 m, kg로 바꾼다. API 응답의 단위는 항상 문서를 확인하자.

### 경쟁 상태 (Race Condition)

'다음'을 빠르게 두 번 누르면 요청 두 개가 동시에 날아간다. **응답은 요청 순서대로 온다는 보장이 없다.**

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 300" width="100%" role="img" aria-label="id 1 요청이 느리고 id 2 요청이 빠르면 늦게 도착한 id 1 응답이 화면을 덮어쓸 수 있는데, 정리 함수가 id 1 effect의 ignore를 true로 바꿔 두었기 때문에 무시된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re3-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker><marker id="re3-a3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#2f7f73"/></marker><marker id="re3-a4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="300" rx="12" fill="#fbf8f1"/><text x="360" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#2b2724">응답 도착 순서는 요청 순서와 다를 수 있다</text><g font-size="12" font-weight="700" fill="#2b2724"><text x="20" y="94">effect (id=1)</text><text x="20" y="154">effect (id=2)</text><text x="20" y="215">화면</text></g><line x1="230" y1="40" x2="230" y2="240" stroke="#8a8178" stroke-dasharray="4 4"/><text x="236" y="52" font-size="11.5" font-weight="700" fill="#3d6a9e">'다음' 클릭 → id = 2</text><rect x="140" y="76" width="420" height="26" rx="6" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="395" y="94" text-anchor="middle" font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#2b2724">fetch pokemon/1 (느린 응답)</text><text x="236" y="120" font-size="11" fill="#b5523b">cleanup 실행 → id=1 effect의 ignore = true</text><rect x="230" y="136" width="180" height="26" rx="6" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.5"/><text x="320" y="154" text-anchor="middle" font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#2b2724">fetch pokemon/2</text><rect x="140" y="198" width="268" height="28" rx="6" fill="#fff" stroke="#8a8178"/><text x="274" y="217" text-anchor="middle" font-size="12" fill="#6b625a">불러오는 중...</text><rect x="410" y="198" width="148" height="28" rx="6" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><text x="484" y="217" text-anchor="middle" font-size="12" font-weight="700" fill="#2f7f73">No.2 표시</text><rect x="562" y="198" width="143" height="28" rx="6" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><text x="633" y="217" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2f7f73">응답1 무시, No.2 유지</text><line x1="410" y1="162" x2="410" y2="195" stroke="#2f7f73" stroke-width="1.5" marker-end="url(#re3-a3)"/><line x1="560" y1="102" x2="560" y2="195" stroke="#b5523b" stroke-width="1.5" stroke-dasharray="5 3" marker-end="url(#re3-a4)"/><text x="633" y="246" text-anchor="middle" font-size="11" fill="#b5523b">ignore가 없으면 여기서</text><text x="633" y="261" text-anchor="middle" font-size="11" fill="#b5523b">No.1로 덮어쓴다</text><line x1="140" y1="278" x2="540" y2="278" stroke="#3a3530" stroke-width="1.2" marker-end="url(#re3-a2)"/><text x="548" y="282" font-size="11.5" fill="#3a3530">시간</text><text x="140" y="246" font-size="11" fill="#6b625a">요청 2가 먼저 끝나 No.2가 표시된 뒤</text><text x="140" y="261" font-size="11" fill="#6b625a">요청 1의 응답이 늦게 도착한다</text></svg></div>

```mermaid
sequenceDiagram
    actor U as 사용자
    participant E1 as effect (id=1)
    participant E2 as effect (id=2)
    participant API as PokeAPI
    participant S as pokemon state
    E1->>API: GET pokemon/1
    U->>E2: '다음' 클릭 (id = 2)
    Note over E1: cleanup → ignore1 = true
    E2->>API: GET pokemon/2
    API-->>E2: 2번 응답 (빠름)
    E2->>S: ignore2 = false → setPokemon(2번)
    API-->>E1: 1번 응답 (늦음)
    alt ignore 플래그 있음
        E1->>E1: ignore1 = true → 무시
    else 플래그 없음
        E1->>S: setPokemon(1번) → No.2 화면에 1번 데이터!
    end
```

**왜 이게 동작할까?** effect가 실행될 때마다 **그 실행만의 `ignore` 변수**가 새로 만들어진다(클로저). id가 2로 바뀌면 React는 새 effect를 실행하기 전에 **이전 effect의 정리 함수**를 호출하고, 그 정리 함수는 **이전 effect의 `ignore`** 를 `true`로 바꾼다. 늦게 도착한 1번 응답은 자기 `ignore`가 `true`라서 반영되지 않는다.

### `pokemon?.id === id` — 이전 데이터가 잠깐 보이는 문제까지 막기

```jsx
{pokemon?.id === id ? <PokemonCard pokemon={pokemon}/> : <h3>불러오는 중...</h3>}
```

- `?.` (**옵셔널 체이닝**): `pokemon`이 `null`이면 에러 대신 `undefined`를 반환한다. 첫 렌더에서 `pokemon`은 `null`이므로 `pokemon.id`라고 쓰면 *Cannot read properties of null* 에러가 난다.
- `id`가 2로 바뀐 직후에는 `pokemon`에 아직 **1번 데이터**가 들어 있다. id와 데이터의 id를 비교해서 **맞지 않으면 로딩 문구**를 보여준다. 그래서 "No.2인데 1번 포켓몬 그림"이 잠깐 보이는 일이 없다.

### 추가로 알아두면 좋은 것: `AbortController`로 요청 자체를 취소

`ignore`는 **응답을 무시**할 뿐 요청은 끝까지 진행된다. 아예 **네트워크 요청을 취소**하려면 `AbortController`를 쓴다.

```jsx
useEffect(() => {
    const controller = new AbortController();

    async function loadPokemon() {
        try {
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, {
                signal: controller.signal                  // 이 요청을 controller와 연결
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setPokemon(await res.json());
        } catch (err) {
            if (err.name === 'AbortError') return;        // 취소는 에러가 아니므로 무시
            setError(err.message);
        }
    }
    loadPokemon();

    return () => controller.abort();                      // 다음 effect 직전 / 언마운트 시 취소
}, [id]);
```

| | `ignore` 플래그 | `AbortController` |
|---|---|---|
| 하는 일 | 응답이 와도 **state에 반영하지 않음** | **요청 자체를 취소** (네트워크 탭에 canceled) |
| 네트워크 비용 | 그대로 소비 | 절약 |
| 코드 | 간단 | `AbortError`를 따로 걸러야 함 |
| fetch 외 비동기 작업 | 무엇이든 적용 가능 | `signal`을 지원하는 API만 |

---

## 6. 해리포터 도감 — 병렬 요청과 에러 처리

07과 같은 구조에 **두 API 동시 요청**과 **에러 상태**를 더한 응용이다.

```jsx
export default function HarryPotter() {
    const [index, setIndex] = useState(0);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let ignore = false;

        async function loadHarryPotter() {
            try {
                setError(null);
                // ① 두 요청을 동시에 보내고 둘 다 끝날 때까지 기다림
                const [charRes, spellRes] = await Promise.all([
                    fetch('https://api.potterdb.com/v1/characters?page%5Bsize%5D=100'),
                    fetch('https://api.potterdb.com/v1/spells?page%5Bsize%5D=100'),
                ]);

                // ② HTTP 에러는 직접 throw
                if (!charRes.ok || !spellRes.ok) {
                    throw new Error('Harry Potter API 요청에 실패했습니다.');
                }

                const [characterJson, spellJson] = await Promise.all([
                    charRes.json(),
                    spellRes.json(),
                ]);

                // ③ { id, attributes: {...} } → { id, ...attributes } 로 평탄화, 이미지 있는 인물만
                const characters = characterJson.data
                    .map(({ id, attributes }) => ({ id, ...attributes }))
                    .filter((character) => character.image);
                const allSpells = spellJson.data
                    .map(({ id, attributes }) => ({ id, ...attributes }));
                const currentCharacter = characters[index];

                if (!currentCharacter) {
                    throw new Error('표시할 인물 정보가 없습니다.');
                }

                // ④ 인물마다 서로 다른 주문 3개를 배정 (나머지 연산으로 순환)
                const start = allSpells.length ? (index * 3) % allSpells.length : 0;
                const favoriteSpells = allSpells.length
                    ? [
                        allSpells[start % allSpells.length],
                        allSpells[(start + 1) % allSpells.length],
                        allSpells[(start + 2) % allSpells.length],
                    ]
                    : [];

                if (!ignore) {
                    setData({ index, total: characters.length, character: currentCharacter, spells: favoriteSpells });
                }
            } catch (err) {
                if (!ignore) {
                    setError(err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.');
                }
            }
        }

        loadHarryPotter();
        return () => { ignore = true; };
    }, [index]);

    return (
        <>
            <h1>해리포터 인물 도감</h1>
            <button onClick={() => setIndex((prev) => prev - 1)} disabled={index === 0}>이전</button>
            <span> No.{index + 1} </span>
            <button onClick={() => setIndex((prev) => prev + 1)} disabled={data && index >= data.total - 1}>다음</button>

            {error ? (
                <h3>{error}</h3>
            ) : data?.index === index ? (
                <CharacterCard character={data.character} spells={data.spells} />
            ) : (
                <h3>마법부 기록을 불러오는 중...</h3>
            )}
        </>
    );
}
```

### `Promise.all` — 동시에 보내고 모두 기다리기

```mermaid
sequenceDiagram
    participant H as HarryPotter effect
    participant C as /characters
    participant SP as /spells
    par 동시에 요청
        H->>C: fetch characters
    and
        H->>SP: fetch spells
    end
    C-->>H: 응답
    SP-->>H: 응답
    Note over H: 둘 다 도착해야 다음 줄 실행<br/>하나라도 실패하면 catch로
    H->>H: res.ok 검사 → json 파싱 → 가공 → setData
```

| 방식 | 걸리는 시간 | 실패 시 |
|---|---|---|
| `await fetch(A)` 후 `await fetch(B)` (순차) | A + B | 각각 처리 |
| `await Promise.all([fetch(A), fetch(B)])` (병렬) | **max(A, B)** | **하나라도 실패하면 즉시 reject** |
| `Promise.allSettled([...])` | max(A, B) | 성공·실패를 각각 결과로 받음 |

### JSON:API 응답을 평탄화하기

PotterDB는 `{ data: [ { id, type, attributes: { name, house, image, ... } } ] }` 형태(JSON:API 규격)로 응답한다. 화면에서 `character.attributes.name`처럼 매번 파고들지 않도록, 구조 분해 + 스프레드로 한 단계 펼친다.

```javascript
.map(({ id, attributes }) => ({ id, ...attributes }))
// { id: 'abc', attributes: { name: 'Harry', house: 'Gryffindor' } }
//   → { id: 'abc', name: 'Harry', house: 'Gryffindor' }
```

> 💡 URL의 `page%5Bsize%5D=100`은 `page[size]=100`을 **URL 인코딩**한 것이다 (`[` → `%5B`, `]` → `%5D`). 한 페이지에 100개를 받겠다는 뜻이다.

### 세 갈래 조건부 렌더링과 기본값 표시

```mermaid
flowchart TB
    A{"error 있음?"} -->|"예"| E["h3 에러 메시지"]
    A -->|"아니오"| B{"data?.index === index ?"}
    B -->|"예"| C["CharacterCard"]
    B -->|"아니오 (요청 중)"| L["마법부 기록을 불러오는 중..."]
```

`CharacterCard`에서는 **비어 있을 수 있는 데이터**를 다루는 문법들이 쓰인다.

```jsx
{character.image ? <img .../> : <p>(이미지 없음)</p>}               // 삼항
{character.house || '무소속 / 정보 없음'}                            // || : falsy면 기본값
{character.wands?.length ? character.wands.join(' / ') : '정보 없음'}  // ?. + 길이 0 처리
{spell.effect || spell.incantation || '효과 정보 없음'}              // 첫 번째 truthy 값
```

> 💡 `||` 대신 `??`(null 병합)를 쓰면 `null`/`undefined`일 때만 기본값을 쓴다. `0`이나 `''`도 유효한 값이라면 `??`가 정확하다. 이 예제는 빈 문자열도 "정보 없음"으로 보여주려는 것이라 `||`가 맞다.

### 추가로 알아두면 좋은 것: 요청 횟수 줄이기

수업 코드는 **index가 바뀔 때마다** 인물 100명과 주문 100개를 **전부 다시** 받아온다. 실제로 바뀌는 것은 "몇 번째 인물을 보여줄지"뿐이다. 목록은 마운트 시 한 번만 받고, index는 **이미 받은 배열에서 고르기만** 하면 요청이 1번으로 줄어든다.

```jsx
const [characters, setCharacters] = useState([]);
const [spells, setSpells] = useState([]);

useEffect(() => {
    let ignore = false;
    async function load() { /* Promise.all로 받아 setCharacters, setSpells */ }
    load();
    return () => { ignore = true; };
}, []);                                       // 마운트 시 1번만

const character = characters[index];          // 렌더링 중에 계산 (effect 불필요)
```

> 💡 **"effect가 꼭 필요한가?"** 를 먼저 묻자. 이미 가진 state·props로 **계산할 수 있는 값은 effect가 아니라 렌더링 중에 계산**한다. effect는 **바깥 세상과 동기화**(서버, 타이머, 브라우저 API)할 때만 쓴다.

---

## 7. 앱 구조 — 라우팅 · 레이아웃 · 404

01편에서 맛본 라우팅이 이 앱 전체를 묶는다.

```jsx
// App.jsx
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Layout/>}>                  {/* 공통 레이아웃 */}
                    <Route index element={<Main/>}/>                    {/* "/" */}
                    <Route path="props" element={<Props/>}/>            {/* "/props" */}
                    <Route path="state" element={<State/>}/>
                    <Route path="event" element={<Event/>}/>
                    <Route path="iteration" element={<Iteration/>}/>
                    <Route path="effect" element={<Effect/>}/>
                    <Route path="fetch" element={<Fetch/>}/>
                    <Route path="pokemon" element={<Pokemon/>}/>
                    <Route path="harrypotter" element={<HarryPotter/>}/>
                </Route>
                <Route path="*" element={<Error404/>}/>                {/* 나머지 전부 */}
            </Routes>
        </BrowserRouter>
    );
}
```

```mermaid
flowchart TB
    BR["BrowserRouter"] --> RS["Routes"]
    RS --> L["path=/ → Layout<br/>(Navbar + Outlet)"]
    RS --> NF["path=* → Error404<br/>(Layout 밖 : Navbar 없음)"]
    L --> I["index → Main"]
    L --> G1["props · state · event · iteration<br/>(02편)"]
    L --> G2["effect · fetch<br/>pokemon · harrypotter<br/>(03편)"]
```

| 포인트 | 설명 |
|---|---|
| **중첩 Route** | 자식 Route의 `path`는 부모 기준 **상대 경로**다. `path="props"` → `/props` |
| **`index`** | 부모 주소 그 자체(`/`)일 때 `Outlet`에 들어갈 기본 화면 |
| **`path="*"`** | 어떤 Route와도 맞지 않는 주소. **Layout 바깥**에 두었으므로 404 화면에는 Navbar가 없다. 안쪽에 두면 Navbar가 있는 404가 된다 |
| 매칭 방식 | React Router v6+는 작성 순서가 아니라 **가장 구체적인 경로**를 고른다. `*`를 위에 써도 `/props`는 Props로 간다 |

```jsx
// errors/Error404.jsx
import { Link } from 'react-router-dom';

function Error404() {
    return (
        <>
            <h1>404 NOT FOUND</h1>
            <h3>준비가 안 된 페이지 입니다.</h3>
            <Link to="/">메인으로</Link>
        </>
    );
}
```

### `Layout` + `Outlet` + `NavLink`

```jsx
// layouts/Layout.jsx : 메뉴를 클릭하면 Navbar는 그대로, Outlet 부분만 바뀐다
function Layout() {
    return (
        <div className={styles.layout}>     {/* display: flex; min-height: 100vh */}
            <Navbar/>                        {/* width: 180px 고정 */}
            <main className={styles.content}>   {/* flex: 1 → 남은 폭 전부 */}
                <Outlet/>
            </main>
        </div>
    );
}

// components/Navbar.jsx
const activeStyle = ({isActive}) => isActive ? {backgroundColor: 'orangered', color: 'white'} : undefined;

<NavLink to="/props" style={activeStyle}>01. props</NavLink>
<NavLink to="/pokemon" style={activeStyle}>07. 포켓몬 도감</NavLink>
```

`NavLink`의 `style`(또는 `className`)에 **함수**를 넘기면 React Router가 `{ isActive }`를 인자로 넣어 호출한다. 현재 주소와 일치하는 메뉴만 주황색이 된다.

> ⚠️ `<NavLink to="/">`는 기본적으로 `/props`, `/pokemon` 등 **모든 하위 경로에서도 활성** 상태가 된다 (`/`로 시작하므로). 정확히 `/`일 때만 활성화하려면 `end` 속성을 준다: `<NavLink to="/" end>`. 수업 코드는 제목 링크에 `activeStyle`을 주지 않아서 이 문제가 드러나지 않는다.

### 클라이언트 라우팅 vs 서버 라우팅

```mermaid
sequenceDiagram
    actor U as 사용자
    participant B as 브라우저
    participant RR as React Router
    participant SV as 서버
    Note over U,SV: Spring MVC + Thymeleaf (서버 라우팅)
    U->>B: a href=/props 클릭
    B->>SV: GET /props
    SV-->>B: 새 HTML 전체
    B->>B: 페이지 전체 새로고침
    Note over U,SV: React Router (클라이언트 라우팅)
    U->>B: Link to=/props 클릭
    B->>RR: 기본 이동 막고 history.pushState
    RR->>RR: 주소에 맞는 Route 찾기
    RR-->>B: Outlet 자리만 Props로 교체
    Note over SV: 서버 요청 없음
```

| | Spring MVC (`@GetMapping`) | React Router (`<Route>`) |
|---|---|---|
| 주소 → 화면 매핑 위치 | **서버** 컨트롤러 | **브라우저** JS |
| 이동할 때 | 서버에 요청, 새 HTML 수신 | 서버 요청 없이 컴포넌트 교체 |
| 링크 | `<a href>` | `<Link to>` / `<NavLink to>` (`<a href>`를 쓰면 전체 새로고침되어 state가 초기화됨) |
| 404 | 서버가 404 응답 | `path="*"` 컴포넌트 (HTTP 상태는 200) |
| 공통 레이아웃 | Thymeleaf Layout Dialect, `th:replace` | 부모 Route의 `element` + `Outlet` |

> ⚠️ **배포 시 주의**: 사용자가 `/pokemon`에서 **새로고침**하면 브라우저는 서버에 `GET /pokemon`을 보낸다. 서버에는 그런 파일이 없으므로, 모든 경로에 대해 **`index.html`을 돌려주도록** 설정해야 React Router가 이어받는다. Vite 개발 서버는 이것을 자동으로 해주지만, Nginx(`try_files $uri /index.html`)나 Spring Boot(정적 리소스 + 포워딩 컨트롤러)에서는 직접 설정해야 한다.

> 💡 React Router v7부터는 `react-router-dom`의 기능이 `react-router` 패키지로 통합되었다. 수업처럼 `react-router-dom`에서 import해도 동작하고, 새 프로젝트에서는 `import { BrowserRouter } from 'react-router'`로 써도 된다.

---

## 8. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| 부수 효과 | 렌더링은 순수하게. API·타이머·브라우저 API는 `useEffect`에서 **렌더링 이후**에 |
| 의존성 배열 | 생략 = 매 렌더 후, `[]` = 마운트 시 1번, `[a]` = 마운트 + a 변경 시. `Object.is` 비교 |
| 실행 순서 | 본문(render) → 커밋 → effect. effect는 작성 순서대로 |
| StrictMode | 개발 모드에서 마운트 → cleanup → 마운트로 **두 번** 실행해 정리 누락을 찾는다 (이 앱은 미사용) |
| 정리 함수 | effect가 return한 함수. **다음 effect 직전**과 **언마운트 시** 실행. `clearInterval`, `ignore = true`, `abort()` |
| 지연 초기화 | `useState(() => 무거운계산)`은 첫 렌더에만 계산 |
| fetch 패턴 | `useState` 빈 값 → `useEffect(…, [])` 안에 async 함수 정의·호출 → `setX(json)` |
| async effect | effect 콜백 자체는 `async` 불가 (Promise를 반환하므로) |
| fetch 에러 | 404/500은 reject되지 않는다 → **`res.ok` 검사** + `try/catch` + loading/error state |
| `[id]` 재요청 | id가 바뀔 때마다 새 요청 (포켓몬 도감) |
| 경쟁 상태 | 늦게 온 이전 응답이 덮어쓰는 문제 → `ignore` 플래그 또는 `AbortController` |
| `?.` / `\|\|` / `??` | null 안전 접근 / falsy 기본값 / null·undefined 기본값 |
| `Promise.all` | 병렬 요청, 하나라도 실패하면 reject |
| 라우팅 | 중첩 Route + `index` + `path="*"`(Layout 밖 404), `Outlet`, `NavLink isActive`, `Link`로 새로고침 없는 이동 |
| SPA 배포 | 모든 경로를 `index.html`로 fallback 해야 새로고침 시 404가 안 난다 |

- **핵심 키워드** : 부수 효과, `useEffect`, 의존성 배열, `Object.is`, 정리 함수(cleanup), 마운트/언마운트, StrictMode, 지연 초기화, `fetch`, `async`/`await`, `res.ok`, 로딩·에러 상태, 무한 요청, 경쟁 상태(Race Condition), `ignore` 플래그, `AbortController`, 옵셔널 체이닝 `?.`, `Promise.all`, JSON:API, `BrowserRouter`, 중첩 라우트, `index`, `path="*"`, `Outlet`, `NavLink`, 클라이언트 라우팅, SPA fallback
