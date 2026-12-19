---
title: "[React] 01. React 시작 — createElement, JSX, 컴포넌트와 Vite 프로젝트"
date: 2026-11-23
time: "09:01"
section: Study Notes
module: Module 3
categories: [React]
tags: [React, VirtualDOM, createElement, JSX, Babel, Fragment, 컴포넌트, Vite, import, export, CSSModules, ReactRouter, Outlet, NavLink]
summary: "CDN 한 줄로 시작하는 React: createElement와 가상 DOM, JSX와 Babel, Fragment, 함수형 컴포넌트 조합, Vite 프로젝트 구조, import/export, CSS Modules와 라우팅 맛보기"
---

> **이번 글에서 다루는 것**
> 1. React는 무엇이고 **왜** 쓰는가 (vanilla JS DOM 조작, Thymeleaf 서버 렌더링과 비교)
> 2. `React.createElement`와 `createRoot().render()`
> 3. **가상 DOM(Virtual DOM)** 과 재조정(Reconciliation)
> 4. **엘리먼트**와 **컴포넌트**의 차이, 컴포넌트 이름이 대문자인 이유
> 5. **JSX**: Babel이 `createElement` 호출로 바꿔주는 문법, JSX 규칙
> 6. **Fragment** `<></>`: 최상위 엘리먼트는 하나
> 7. 함수형 컴포넌트와 **조합(Composition)**
> 8. **Vite** 프로젝트 구조와 `import` / `export`
> 9. **CSS Modules**와 **React Router** 맛보기 (Layout · Outlet · NavLink)
>
> HTML 파일에 `<script>` 두 줄을 넣는 것에서 시작해, 실제 프로젝트 형태인 Vite 앱까지 한 번에 따라간다.

**React 시리즈**: **01. React 시작과 JSX·컴포넌트** → 02. Props·State·이벤트·반복 렌더링 → 03. useEffect와 데이터 패칭·라우팅

```
12_React
├── 01_intro
│   ├── 01_createElement.html        ← CDN으로 React 불러오기, createElement
│   └── 02_component.html            ← 엘리먼트 vs 컴포넌트, createElement(컴포넌트)
└── 02_component
    ├── 01_JSX
    │   ├── 01_jsx-intro.html        ← Babel, JSX, {} 표현식
    │   └── 02_fragment.html         ← 최상위 엘리먼트 1개 규칙, <></>
    ├── 02_component
    │   ├── 01_function-component.html  ← 함수형 컴포넌트, <Header/>
    │   └── 02_composition.html         ← 컴포넌트 조합, style={{}}
    └── component-app                ← Vite 프로젝트
        ├── index.html
        ├── vite.config.js
        └── src
            ├── main.jsx             ← createRoot(...).render(<App/>)
            ├── App.jsx              ← BrowserRouter · Routes · Route
            ├── layouts/Layout.jsx   ← Navbar + <Outlet/>
            ├── components/Navbar.jsx (+ Navbar.module.css)
            ├── pages/Main.jsx
            └── module
                ├── 01_intro/01_intro.jsx      ← Hello 컴포넌트
                └── 02_module                  ← import / export 연습
                    ├── user.js
                    ├── NameCard.jsx · AgeCard.jsx · EmailCard.jsx
                    └── UserInfo.jsx
```

---

## 1. React란? — "화면을 어떻게 바꿀지" 대신 "화면이 어떤 모습이어야 하는지"

React는 **사용자 인터페이스(UI)를 만들기 위한 JavaScript 라이브러리**다. Spring처럼 애플리케이션 전체 구조를 정해주는 프레임워크가 아니라, **화면을 그리는 일**에 집중한다. 라우팅·데이터 요청 같은 기능은 다른 라이브러리(React Router, fetch/axios 등)와 조합해서 쓴다.

### 지금까지 화면을 만든 방법과 비교

| | Thymeleaf (서버 렌더링) | vanilla JS DOM 조작 | React |
|---|---|---|---|
| HTML을 만드는 곳 | **서버** (Spring이 템플릿 + Model로 완성된 HTML 생성) | 브라우저 | 브라우저 |
| 화면이 바뀔 때 | 요청 → 서버가 **새 HTML 페이지 전체**를 다시 보냄 | 개발자가 `querySelector`로 찾아 `textContent`, `appendChild`를 **직접** 호출 | **상태(데이터)만 바꾸면** React가 필요한 DOM만 갱신 |
| 코드 스타일 | 템플릿 + 서버 코드 | **명령형** ("이 요소를 찾아서, 이렇게 바꿔라") | **선언형** ("데이터가 이러면 화면은 이렇다") |
| 페이지 이동 | 매번 새로고침 | - | 새로고침 없이 컴포넌트 교체 (**SPA**) |

```mermaid
flowchart LR
    subgraph TH["Thymeleaf : 서버가 HTML 완성"]
        direction TB
        T1["브라우저 요청"] --> T2["Controller<br/>Model에 데이터"]
        T2 --> T3["템플릿 엔진이<br/>HTML 완성"]
        T3 --> T4["완성된 HTML 페이지<br/>통째로 응답"]
    end
    subgraph RE["React : 브라우저가 HTML 완성"]
        direction TB
        R1["처음 한 번<br/>빈 index.html + JS 번들"] --> R2["React가 컴포넌트를<br/>실행해 화면 그림"]
        R2 --> R3["데이터가 필요하면<br/>API 호출 (JSON)"]
        R3 --> R4["상태 변경 → 바뀐 부분만<br/>다시 그림"]
        R4 --> R3
    end
```

### 프론트와 백엔드의 역할 분리 — 백엔드는 데이터(JSON)만 준다

위 그림의 오른쪽(React)으로 오면서 가장 크게 바뀌는 것은 **누가 화면을 책임지느냐**다.

- **Module 2까지의 백엔드**: Controller가 Model에 데이터를 담고 `return "post/list";`처럼 **어떤 페이지를 보여줄지까지** 정했다. HTML 완성도 서버(Thymeleaf)가 했다.
- **이제부터의 백엔드**: **페이지를 리턴하는 책임에서 벗어나**, `@RestController`로 **데이터만 JSON으로** 돌려준다.
- **이제부터의 프론트**: 어떤 페이지를 보여줄지, 그 데이터를 어떻게 그릴지를 **프론트(React)가 결정**한다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 270" width="100%" role="img" aria-label="이전에는 Spring이 데이터 조회부터 어떤 페이지를 보여줄지와 HTML 완성까지 모두 맡았다. 역할을 분리한 뒤에는 Spring 백엔드가 데이터만 JSON으로 돌려주고, React 프론트가 페이지 결정과 화면 그리기를 맡는다. 둘 사이의 약속은 JSON의 key 이름이다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re1-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="270" rx="12" fill="#fbf8f1"/><text x="180" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">Before · Spring이 전부 (Thymeleaf)</text><text x="540" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">After · 역할 분리 (React + REST API)</text><line x1="360" y1="14" x2="360" y2="256" stroke="#d8d0c4" stroke-dasharray="4 4"/><rect x="40" y="48" width="280" height="150" rx="10" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.4"/><text x="180" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">Spring 서버</text><g font-size="12" fill="#2b2724"><text x="62" y="100">① DB에서 데이터 조회</text><text x="62" y="126">② 어떤 페이지를 보여줄지 결정</text><text x="62" y="152">③ 템플릿으로 HTML 완성</text><text x="62" y="178" fill="#5a534c" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">return "post/list";</text></g><text x="180" y="226" text-anchor="middle" font-size="12" fill="#b5523b">브라우저는 받은 HTML을 보여주기만</text><rect x="385" y="48" width="140" height="150" rx="10" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.4"/><text x="455" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">Spring 백엔드</text><g font-size="11.5" fill="#2b2724" text-anchor="middle"><text x="455" y="100">DB 조회 · 비즈니스 로직</text><text x="455" y="124">데이터만 응답</text><text x="455" y="150" fill="#5a534c" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">@RestController</text></g><rect x="565" y="48" width="140" height="150" rx="10" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.4"/><text x="635" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">React 프론트</text><g font-size="11.5" fill="#2b2724" text-anchor="middle"><text x="635" y="100">어떤 페이지? (라우팅)</text><text x="635" y="122">컴포넌트 · 상태관리</text><text x="635" y="144">렌더링 방식 · 최적화</text></g><g stroke="#3a3530" stroke-width="1.4"><line x1="525" y1="110" x2="563" y2="110" marker-end="url(#re1-a)"/><line x1="563" y1="150" x2="527" y2="150" marker-end="url(#re1-a)"/></g><text x="545" y="104" text-anchor="middle" font-size="10" fill="#5a534c">JSON</text><text x="545" y="166" text-anchor="middle" font-size="10" fill="#5a534c">요청</text><rect x="400" y="212" width="290" height="34" rx="8" fill="#fff" stroke="#8a8178"/><text x="545" y="234" text-anchor="middle" font-size="12" fill="#2b2724" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">{ "title": "...", "writer": "..." }</text><text x="545" y="262" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2f7f73">둘 사이의 약속 = JSON의 key 이름</text></svg></div>

역할이 나뉘면 각자 집중하는 것이 달라진다.

| | 백엔드 (Spring) | 프론트 (React) |
|---|---|---|
| 책임 | 데이터 · 비즈니스 규칙 · 보안 · DB | 화면 · 사용자 경험 |
| 주로 고민하는 것 | API 설계, 트랜잭션, 성능 | **컴포넌트** 설계, **상태관리**, **렌더링 방식**(CSR/SSR)과 **렌더링 최적화** |
| 응답 / 결과 | **JSON** | 브라우저에 그려진 화면 |

### 가장 중요한 것: JSON의 key-value

백엔드와 프론트가 주고받는 것은 결국 **key-value 형태의 JSON**이다. 그래서 **key 이름이 곧 두 팀 사이의 약속**이다.

```json
// 백엔드가 보낸 응답
{ "postId": 1, "title": "React 시작하기", "writer": "홍길동" }
```

```jsx
// 프론트는 같은 key 로 꺼내 쓴다
<h2>{post.title}</h2>
<span>{post.author}</span>   {/* ⚠️ key 가 'writer' 인데 'author' 로 읽으면 에러 없이 undefined → 빈 화면 */}
```

key가 한 글자만 달라도 **에러 없이 값이 비어 버린다**(반대 방향, 프론트가 보낸 JSON을 Spring `@RequestBody`로 받을 때도 마찬가지로 `null`이 된다). 그래서 실무에서는 API 명세서(Swagger 등)로 key 이름과 타입을 미리 맞춘다. 이 이야기는 Module 4 [REST API 01편](./post.html?f=2026-12-15-rest-api-01-design-response.md)에서 이어진다.

vanilla JS로 "장바구니 개수 표시"를 만든다고 해보자.

```javascript
// 명령형 : 무엇을 어떻게 바꿀지 하나하나 지시
let count = 0;
button.addEventListener('click', () => {
    count++;
    document.querySelector('#count').textContent = count;   // DOM을 직접 찾아서 수정
    if (count > 0) document.querySelector('#badge').classList.add('show');
});
```

화면 요소가 많아질수록 "어떤 데이터가 바뀌면 어떤 DOM을 고쳐야 하는지"를 개발자가 전부 기억해야 한다. React는 이 관계를 뒤집는다. **데이터 → 화면 모습**만 선언해 두면, 데이터가 바뀔 때 DOM을 맞추는 일은 React가 한다.

```jsx
// 선언형 : count가 이 값일 때 화면은 이런 모습
function Cart() {
    const [count, setCount] = useState(0);   // (02편에서 자세히)
    return (
        <>
            <span>{count}</span>
            {count > 0 && <span className="badge">NEW</span>}
            <button onClick={() => setCount(count + 1)}>담기</button>
        </>
    );
}
```

---

## 2. CDN으로 시작하기 — `React.createElement`

React를 쓰는 방법은 크게 두 가지다.

1. **React 앱 생성** (Vite 같은 빌드 도구로 프로젝트를 만든다) → 8장
2. HTML에 **`<script>` 태그로 라이브러리를 불러온다** → 지금 할 방법

```html
<head>
    <script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>
</head>
<body>
    <div id="root"></div>   <!-- React가 화면을 그릴 자리 -->

    <script>
        // createElement(타입, 프로퍼티, 자식)
        const hiElement = React.createElement('h1', {className: 'hi'}, 'helloworld!!');

        ReactDOM.createRoot(document.getElementById('root')).render(hiElement);
    </script>
</body>
```

| 라이브러리 | 역할 | 비유 |
|---|---|---|
| `react` | 엘리먼트·컴포넌트·훅 등 **무엇을 그릴지 정의**하는 핵심 | 설계도를 그리는 도구 |
| `react-dom` | 그 정의를 **브라우저 DOM에 실제로 그림** | 설계도대로 짓는 시공사 |

> 💡 두 개로 나뉜 이유: `react`는 화면 종류와 무관한 핵심이고, 그리는 대상에 따라 짝이 바뀐다. 브라우저는 `react-dom`, 모바일 앱은 `react-native`가 같은 `react` 위에서 동작한다.

### `createElement`의 세 인자

```javascript
React.createElement('h1', {className: 'hi'}, 'helloworld!!');
```

| 인자 | 의미 | 예 |
|---|---|---|
| 1번째 | 만들 요소의 **타입** | `'h1'`, `'div'`, `'pre'` (문자열) 또는 **컴포넌트 함수** |
| 2번째 | 요소의 **프로퍼티**(속성) 객체 | `{className: 'hi'}`, 없으면 `null` |
| 3번째 ~ | **자식** 요소 (여러 개 가능) | 문자열(텍스트 노드) 또는 다른 엘리먼트 |

결과로 만들어진 것은 실제 DOM 요소가 아니라 **"이런 h1을 그려 달라"는 내용을 담은 평범한 JavaScript 객체**다.

```javascript
console.log(hiElement);
// { type: 'h1', props: { className: 'hi', children: 'helloworld!!' }, key: null, ... }
```

> ⚠️ HTML의 `class` 속성을 `className`으로 쓰는 이유: `class`는 JavaScript의 **예약어**(클래스 선언 키워드)다. DOM API에서도 `element.className`이라고 쓴다. 같은 이유로 `<label for>`는 `htmlFor`로 쓴다.

### 추가로 알아두면 좋은 것

- `createRoot(컨테이너)`는 React 18에서 도입된 방식이다. 그 전에는 `ReactDOM.render(엘리먼트, 컨테이너)`를 썼고, **React 19에서 완전히 제거**됐다.
- 수업은 CDN으로 **React 18.3.1**을 쓴다. **React 19부터는 UMD 빌드(`umd/react.development.js`)를 배포하지 않기 때문**에, `<script>` 태그 방식은 18 버전으로 연습하고 실제 프로젝트(Vite 앱)는 19를 쓰는 것이다.
- `development.js`는 친절한 경고 메시지가 포함된 개발용이다. 배포용은 `production.min.js`.

---

## 3. 가상 DOM(Virtual DOM)과 재조정

수업 코드 주석: *"React는 가상 돔(Virtual DOM)이라는 개념을 가지고 있다. 메모리 상에 존재하는 DOM (코드 상으로 구현)"*

`createElement`가 반환한 객체들이 트리를 이루면, 그것이 **가상 DOM**이다. 실제 DOM을 흉내 낸 **가벼운 JS 객체 트리**다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 295" width="100%" role="img" aria-label="상태가 바뀌면 React는 새 가상 DOM 트리를 만들어 이전 트리와 비교하고, 바뀐 노드만 실제 DOM에 반영한다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re1-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="295" rx="12" fill="#fbf8f1"/><g font-size="13.5" font-weight="700" text-anchor="middle"><text x="110" y="38" fill="#6b625a">① 이전 가상 DOM</text><text x="360" y="38" fill="#b5523b">② 새 가상 DOM</text><text x="610" y="38" fill="#3d6a9e">③ 실제 DOM (브라우저)</text></g><rect x="15" y="50" width="190" height="180" rx="10" fill="#fff" stroke="#d8d0c4"/><rect x="265" y="50" width="190" height="180" rx="10" fill="#fff" stroke="#b5523b"/><rect x="515" y="50" width="190" height="180" rx="10" fill="#e2eaf5" stroke="#3d6a9e"/><g stroke="#8a8178" stroke-width="1.2"><line x1="110" y1="98" x2="60" y2="127"/><line x1="110" y1="98" x2="150" y2="127"/><line x1="150" y1="153" x2="120" y2="182"/><line x1="150" y1="153" x2="175" y2="182"/><line x1="360" y1="98" x2="310" y2="127"/><line x1="360" y1="98" x2="400" y2="127"/><line x1="400" y1="153" x2="370" y2="182"/><line x1="400" y1="153" x2="425" y2="182"/><line x1="610" y1="98" x2="560" y2="127"/><line x1="610" y1="98" x2="650" y2="127"/><line x1="650" y1="153" x2="620" y2="182"/><line x1="650" y1="153" x2="675" y2="182"/></g><g fill="#fff" stroke="#8a8178"><rect x="85" y="72" width="50" height="26" rx="6"/><rect x="37" y="127" width="46" height="26" rx="6"/><rect x="127" y="127" width="46" height="26" rx="6"/><rect x="97" y="182" width="46" height="26" rx="6"/><rect x="152" y="182" width="46" height="26" rx="6"/><rect x="335" y="72" width="50" height="26" rx="6"/><rect x="287" y="127" width="46" height="26" rx="6"/><rect x="377" y="127" width="46" height="26" rx="6"/><rect x="347" y="182" width="46" height="26" rx="6"/><rect x="585" y="72" width="50" height="26" rx="6"/><rect x="537" y="127" width="46" height="26" rx="6"/><rect x="627" y="127" width="46" height="26" rx="6"/><rect x="597" y="182" width="46" height="26" rx="6"/></g><rect x="402" y="182" width="46" height="26" rx="6" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><rect x="652" y="182" width="46" height="26" rx="6" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12" fill="#2b2724" text-anchor="middle"><text x="110" y="90">div</text><text x="60" y="145">h1</text><text x="150" y="145">ul</text><text x="120" y="200">li A</text><text x="175" y="200">li B</text><text x="360" y="90">div</text><text x="310" y="145">h1</text><text x="400" y="145">ul</text><text x="370" y="200">li A</text><text x="425" y="200" font-weight="700" fill="#b5523b">li C</text><text x="610" y="90">div</text><text x="560" y="145">h1</text><text x="650" y="145">ul</text><text x="620" y="200">li A</text><text x="675" y="200" font-weight="700" fill="#2f7f73">li C</text></g><line x1="208" y1="140" x2="260" y2="140" stroke="#3a3530" stroke-width="1.5" marker-end="url(#re1-a1)"/><text x="235" y="130" text-anchor="middle" font-size="11" fill="#b5523b">상태 변경</text><line x1="458" y1="140" x2="510" y2="140" stroke="#3a3530" stroke-width="1.5" marker-end="url(#re1-a1)"/><text x="485" y="130" text-anchor="middle" font-size="11" fill="#2f7f73">비교 후</text><text x="485" y="160" text-anchor="middle" font-size="11" fill="#2f7f73">반영</text><g font-size="11" fill="#6b625a" text-anchor="middle"><text x="110" y="223">메모리 속 JS 객체</text><text x="360" y="223">컴포넌트 재실행 결과</text><text x="610" y="223">li 하나만 textContent 변경</text></g><text x="360" y="258" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2b2724">두 가상 DOM 트리를 비교(diff)해서 바뀐 노드만 실제 DOM에 반영(patch)한다</text><text x="360" y="280" text-anchor="middle" font-size="11.5" fill="#6b625a">개발자는 "어떤 모습이어야 하는지"만 선언하고, DOM을 언제 어떻게 고칠지는 React가 결정한다</text></svg></div>

```mermaid
flowchart LR
    A["상태(state) 변경"] --> B["컴포넌트 함수 재실행<br/>(render 단계)"]
    B --> C["새 가상 DOM 트리"]
    C --> D["이전 트리와 비교<br/>재조정 Reconciliation"]
    D --> E["바뀐 부분만<br/>실제 DOM에 반영<br/>(commit 단계)"]
    E --> F["브라우저가 화면 다시 그림"]
```

### 왜 이렇게 할까?

| 오해 | 실제 |
|---|---|
| "가상 DOM이라서 무조건 빠르다" | 잘 짠 vanilla JS 직접 조작이 더 빠를 수도 있다. 가상 DOM의 가치는 **"매번 화면 전체를 다시 그리는 것처럼 코드를 짜도 실제로는 필요한 만큼만 갱신된다"** 는 데 있다 |
| "React가 DOM을 통째로 갈아끼운다" | 아니다. 같은 위치·같은 타입의 요소는 **재사용**하고 속성·텍스트만 고친다. 입력창의 포커스나 스크롤 위치가 유지되는 이유 |

재조정(비교) 알고리즘의 두 가지 핵심 규칙만 기억해 두자.

1. **타입이 다르면** (`<div>` → `<span>`, `<A/>` → `<B/>`) 그 아래 트리를 **통째로 버리고 새로 만든다**.
2. **목록(형제 요소)** 은 `key`로 같은 항목인지 구분한다 → 02편 반복 렌더링에서 다룬다.

---

## 4. 엘리먼트와 컴포넌트

```html
<script>
    // 함수형 컴포넌트 → 함수 이름 앞글자 대문자!
    function Helloworld() {
        return React.createElement('h1', {className: 'hi'}, 'helloworld!!');   // 엘리먼트 리턴
    }

    ReactDOM.createRoot(document.getElementById('root'))
            .render(React.createElement(Helloworld));   // 컴포넌트를 엘리먼트화
</script>
```

| | 엘리먼트 (Element) | 컴포넌트 (Component) |
|---|---|---|
| 정체 | **화면 한 조각을 묘사한 객체** `{type, props}` | **엘리먼트를 반환하는 함수** |
| 예 | `<h1 class="test">안녕!!</h1>` 한 덩어리 | `function Helloworld() { return ... }` |
| 변경 | 만들어지면 **바꿀 수 없다**(불변). 바뀐 화면은 새 엘리먼트로 | 데이터(props, state)에 따라 매번 다른 엘리먼트를 반환 |
| Java 비유 | 메서드가 반환한 **값 객체** | 값을 만들어내는 **메서드** |

`createElement(Helloworld)`처럼 **1번째 인자에 함수**를 넣으면, React는 그 함수를 호출해서 반환된 엘리먼트를 그린다.

```mermaid
flowchart LR
    C["컴포넌트<br/>function Helloworld()"] -->|"React가 호출"| E["엘리먼트<br/>type: 'h1'<br/>props: className, children"]
    E -->|"react-dom"| D["실제 DOM<br/>h1 class=hi"]
```

### 컴포넌트 이름은 왜 대문자로 시작할까?

수업에서는 "일반 함수와 구분하기 위한 암묵적 규칙"이라고 했는데, JSX에서는 **규칙을 넘어 문법적으로 필수**다.

```jsx
<header/>   // 소문자 → createElement('header')  : HTML 태그 이름(문자열)로 처리
<Header/>   // 대문자 → createElement(Header)    : Header 함수(컴포넌트)를 호출
```

JSX 변환기는 **첫 글자가 소문자면 HTML 태그**, **대문자면 변수(컴포넌트)** 로 해석한다. 소문자로 컴포넌트를 만들면 React는 `<helloworld>`라는 정체불명의 HTML 태그를 그리고 경고를 띄운다.

---

## 5. JSX — HTML처럼 보이는 JavaScript

`createElement`를 중첩해서 화면을 만들면 금방 읽기 어려워진다.

```javascript
React.createElement('div', null,
    React.createElement('h1', null, '이름'),
    React.createElement('ul', null,
        React.createElement('li', null, '전화번호'),
        React.createElement('li', null, '나이')));
```

**JSX (JavaScript XML)** 는 이것을 HTML처럼 쓰게 해주는 문법이다. 단, **브라우저는 JSX를 모른다.** 그래서 **Babel** 같은 트랜스파일러가 JSX를 일반 JavaScript로 바꿔준다.

```html
<head>
    <!-- ① Babel standalone 추가 : 브라우저 안에서 JSX를 변환 -->
    <script crossorigin src="https://unpkg.com/@babel/standalone@8.1.3/babel.min.js"></script>
</head>
<body>
    <div id="root"></div>

    <!-- ② type="text/babel" : 이 스크립트는 Babel이 먼저 변환한 뒤 실행 -->
    <script type="text/babel">
        function formatName(user) {
            return `${user.lastName} ${user.firstName}`;
        }

        const user = { firstName : '길동', lastName : '홍' };

        // JSX 안에서 중괄호로 모든 JS 표현식을 쓸 수 있다
        const element = <h1 className="test">안녕!! {formatName(user)}</h1>;

        ReactDOM.createRoot(document.getElementById('root')).render(element);
    </script>
</body>
```

> ⚠️ 수업 코드는 `<h1 class="test">`로 썼다. 화면에는 그려지지만 개발 모드 콘솔에 *Invalid DOM property `class`. Did you mean `className`?* 경고가 뜬다. JSX에서는 **`className`** 이 정답이다.

### JSX는 결국 함수 호출이다

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 340" width="100%" role="img" aria-label="JSX 코드는 Babel이나 Vite가 createElement 호출로 바꾸고, 호출 결과인 엘리먼트 객체를 react-dom이 실제 DOM으로 그린다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re1-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="340" rx="12" fill="#fbf8f1"/><g font-size="13" font-weight="700"><text x="24" y="60" fill="#b5523b">① JSX</text><text x="24" y="140" fill="#c47f22">② JS 코드</text><text x="24" y="220" fill="#3d6a9e">③ 엘리먼트</text><text x="24" y="300" fill="#2f7f73">④ 실제 DOM</text></g><g font-size="11" fill="#6b625a"><text x="24" y="76">개발자가 작성</text><text x="24" y="156">빌드 결과</text><text x="24" y="236">메모리 속 객체</text><text x="24" y="316">브라우저 화면</text></g><rect x="160" y="30" width="540" height="50" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><rect x="160" y="110" width="540" height="50" rx="8" fill="#fbecd6" stroke="#c47f22"/><rect x="160" y="190" width="540" height="50" rx="8" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="160" y="270" width="540" height="50" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="13" fill="#2b2724" text-anchor="middle"><text x="430" y="60">&lt;h1 className="hi"&gt;안녕!! {name}&lt;/h1&gt;</text><text x="430" y="140">React.createElement('h1', { className: 'hi' }, '안녕!! ', name)</text><text x="430" y="220">{ type: 'h1', props: { className: 'hi', children: [...] } }</text><text x="430" y="300">&lt;h1 class="hi"&gt;안녕!! 길동&lt;/h1&gt;</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="300" y1="80" x2="300" y2="107" marker-end="url(#re1-a2)"/><line x1="300" y1="160" x2="300" y2="187" marker-end="url(#re1-a2)"/><line x1="300" y1="240" x2="300" y2="267" marker-end="url(#re1-a2)"/></g><g font-size="11.5" fill="#2b2724"><text x="312" y="98">Babel / Vite가 변환 (실행 전)</text><text x="312" y="178">함수를 호출하면 객체가 반환됨</text><text x="312" y="258">react-dom이 DOM 노드로 만들어 붙임</text></g></svg></div>

JSX가 함수 호출로 바뀐다는 사실 하나로 JSX 규칙 대부분이 설명된다.

| 규칙 | 이유 (JSX → 함수 호출) |
|---|---|
| `{}` 안에는 **표현식**만 (`if`, `for` 문은 불가) | 함수 **인자 자리**에 들어가기 때문. 인자 자리에 `if`문을 쓸 수 없는 것과 같다 → 삼항 연산자 `? :`, `&&`, `map` 사용 |
| 최상위 엘리먼트는 **하나** | 함수는 값을 **하나만** 반환할 수 있다 → 6장 |
| `className`, `htmlFor`, `onClick` 등 **camelCase** | 속성이 JS 객체의 key가 되기 때문 |
| 모든 태그는 **닫아야 한다** (`<br/>`, `<input/>`) | XML 문법 기반. 어디까지가 자식(인자)인지 알아야 한다 |
| `style`은 문자열이 아니라 **객체** | 속성 값이 JS 값이다 → 7장 `style={{...}}` |
| 주석은 `{/* ... */}` | 태그 사이에서는 JS 영역(`{}`)을 열어야 JS 주석을 쓸 수 있다 |

> 💡 **최신 JSX 변환**: React 17부터는 `React.createElement` 대신 `react/jsx-runtime`의 `jsx()` 함수로 변환된다. 그래서 Vite 프로젝트에서는 JSX 파일마다 `import React from 'react'`를 쓰지 않아도 된다. 원리는 똑같다.

### `{}` 표현식으로 할 수 있는 것

```jsx
const user = { name: '홍길동', age: 20 };

<h1>{user.name}</h1>                       // 변수·프로퍼티
<p>{user.age + 1}살</p>                     // 연산
<p>{formatName(user)}</p>                  // 함수 호출
<p>{user.age >= 20 ? '성인' : '미성년'}</p>  // 삼항 연산자
<img src={user.imageUrl} />                // 속성 값으로도 사용 (따옴표 없이!)
```

| 들어가면 화면에 | 결과 |
|---|---|
| 문자열, 숫자 | 그대로 출력 |
| 배열 | 요소를 이어서 출력 (엘리먼트 배열 → 목록 렌더링) |
| `true`, `false`, `null`, `undefined` | **아무것도 출력하지 않음** (조건부 렌더링에 활용) |
| 일반 객체 `{...}` | ❌ 에러 *Objects are not valid as a React child* |

> 💡 **Thymeleaf와 비교**: `th:text="${user.name}"`가 `{user.name}`, `th:if`가 `{조건 && <태그/>}`, `th:each`가 `{list.map(...)}`에 해당한다. 차이는 Thymeleaf는 **서버에서** 표현식을 평가하고, JSX는 **브라우저에서** 평범한 JavaScript로 평가한다는 것. 그리고 JSX는 텍스트를 자동으로 이스케이프해서 `th:text`처럼 XSS를 막아준다.

---

## 6. Fragment — 최상위 엘리먼트는 하나

```jsx
const user = { name : '홍길동', phone : '010-0000-0000' };

// 1. ❌ 최상위 엘리먼트가 두 개 → 문법 에러
// const element = (
//     <h1>{user.name}</h1>
//     <h3>{user.phone}</h3>
// );

// 2. ⭕ div로 감싸기 → 하지만 불필요한 div가 DOM에 생긴다
const element2 = (
    <div>
        <h1>{user.name}</h1>
        <h3>{user.phone}</h3>
    </div>
);

// 3. ⭕ Fragment <></> → 묶어주기만 하고 DOM에는 아무것도 남지 않는다
const element3 = (
    <>
        <h1>{user.name}</h1>
        <h3>{user.phone}</h3>
    </>
);
```

1번이 에러인 이유는 5장 규칙 그대로다. 변환하면 `return createElement('h1') createElement('h3')`처럼 **값 두 개를 나란히 반환**하는 모양이 되는데, 그런 JavaScript 문법은 없다.

```mermaid
flowchart TB
    subgraph D["div로 감싼 경우 : 실제 DOM"]
        direction TB
        R1["div#root"] --> W["div (불필요)"]
        W --> H1["h1"]
        W --> H3["h3"]
    end
    subgraph F["Fragment로 감싼 경우 : 실제 DOM"]
        direction TB
        R2["div#root"] --> H1b["h1"]
        R2 --> H3b["h3"]
    end
```

> 💡 불필요한 `div`는 단순히 지저분한 것을 넘어 **CSS 레이아웃을 깨뜨릴 수 있다.** 예를 들어 `display: flex` 부모의 직계 자식이어야 할 요소들이 `div` 하나에 갇히거나, `<table>` 안 `<tr>` 자리에 `div`가 끼어 잘못된 HTML이 된다.

| 표기 | 설명 |
|---|---|
| `<></>` | 짧은 문법. 속성을 줄 수 없다 |
| `<React.Fragment key={id}></React.Fragment>` | 긴 문법. 목록에서 Fragment에 `key`를 줘야 할 때 사용 (`import { Fragment } from 'react'`) |

> 💡 JSX를 여러 줄로 쓸 때 `( )`로 감싸는 이유: `return` 바로 뒤에서 줄을 바꾸면 JavaScript가 자동으로 세미콜론을 넣어 `return;`(undefined 반환)이 되는 함정을 막기 위해서다.

---

## 7. 함수형 컴포넌트와 조합(Composition)

### 함수형 컴포넌트

```jsx
// 함수형 컴포넌트 특징
// 1. 앞글자 대문자!
// 2. return 엘리먼트!
function Header() {
    return (
        <>
            <h1>헤더입니다!!</h1>
            <h3>사이트 이름~~</h3>
        </>
    );
}

ReactDOM.createRoot(document.getElementById('root'))
        // .render(React.createElement(Header));
        .render(<Header/>);   // 같은 의미, 컴포넌트를 엘리먼트로 바꾸는 쉬운 문법
```

`<Header/>`는 `React.createElement(Header)`의 JSX 표기다. 4장의 `createElement(Helloworld)`를 이제 태그처럼 쓸 수 있다.

### 조합: 작은 컴포넌트를 모아 큰 화면 만들기

```jsx
function Header() { return <><h1>헤더입니다!!</h1><h3>사이트 이름~~</h3></>; }
function NavBar() { return <h3>네비게이션 바 입니다!!</h3>; }
function Footer() { return <h3>푸터 입니다!!!</h3>; }

const user = { name: "홍길동", phone: "010-0000-0000", age: 33, gender: '남' };

function Main() {
    return (
        <>
            <h3>이름 : {user.name}</h3>
            <h3>전화번호 : {user.phone}</h3>
            <h3>나이 : {user.age}</h3>
            <h3>성별 : {user.gender}</h3>
        </>
    );
}

function MainLayout() {
    return (
        <div style={{border : '1px solid black', backgroundColor : 'red'}}>
            <Header/>
            <NavBar/>
            <Main/>
            <Footer/>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById('root')).render(<MainLayout/>);
```

```mermaid
flowchart TB
    ML["MainLayout<br/>div style=border"] --> H["Header"]
    ML --> N["NavBar"]
    ML --> M["Main"]
    ML --> F["Footer"]
    H --> H1["h1 헤더입니다"]
    H --> H3["h3 사이트 이름"]
    M --> M1["h3 이름"]
    M --> M2["h3 전화번호"]
    M --> M3["h3 나이 · 성별"]
    N --> N1["h3 네비게이션 바"]
    F --> F1["h3 푸터"]
```

> 💡 **Thymeleaf와 비교**: `th:replace="fragments/header :: header"`로 헤더·푸터 조각을 끼워 넣던 것과 같은 발상이다. 다만 React 컴포넌트는 HTML 조각이 아니라 **함수**라서, 인자(props)를 받고 자기 상태(state)를 가질 수 있다.

### `style={{ }}` — 중괄호가 두 개인 이유

```jsx
<div style={{border : '1px solid black', backgroundColor : 'red'}}>
//          ↑ 바깥 {} : "여기부터 JS 표현식"
//           ↑ 안쪽 {} : JS 객체 리터럴
```

| HTML / CSS | JSX `style` 객체 |
|---|---|
| `style="background-color: red"` (문자열) | `style={{ backgroundColor: 'red' }}` (객체) |
| `kebab-case` 속성명 | **camelCase** 속성명 (`font-size` → `fontSize`) |
| `width: 300px` | `width: 300` (숫자만 쓰면 **px**로 처리) 또는 `'300px'` |

> 💡 인라인 스타일은 연습용으로 편하지만 실무에서는 9장의 **CSS Modules** 같은 방식으로 스타일을 파일에 분리하는 것이 일반적이다.

### 왜 컴포넌트로 쪼개나?

| 장점 | 설명 | Java/Spring 비유 |
|---|---|---|
| 재사용 | 같은 `Header`를 여러 페이지에서 사용 | 공통 메서드·공통 레이아웃 |
| 관심사 분리 | 한 컴포넌트는 한 가지 역할만 | 단일 책임 원칙 (SRP) |
| 유지보수 | 푸터를 고치려면 `Footer`만 보면 된다 | 클래스 단위 수정 |

---

## 8. Vite 프로젝트 — 실제 개발 환경

HTML 파일 하나에 Babel standalone을 넣는 방식은 **브라우저가 매번 JSX를 변환**해서 느리고, 파일을 나눠 관리하기도 어렵다. 실제 개발에서는 **빌드 도구**로 프로젝트를 만든다. 수업은 **Vite**를 쓴다.

```bash
npm create vite@latest component-app   # 템플릿에서 React + JavaScript 선택
cd component-app
npm install                            # package.json의 의존성 설치 (node_modules 생성)
npm install react-router-dom           # 라우팅 라이브러리 추가
npm run dev                            # 개발 서버 실행 (기본 http://localhost:5173)
```

### 프로젝트 구조와 Spring Boot 비교

| Vite + React | 역할 | Spring Boot 대응 |
|---|---|---|
| `package.json` | 의존성 목록, 실행 스크립트(`dev`, `build`) | `build.gradle` |
| `node_modules/` | 설치된 라이브러리 | Gradle 캐시의 jar들 |
| `npm install` | 의존성 내려받기 | Gradle sync |
| `vite.config.js` | 빌드 도구 설정 (React 플러그인 등록) | Gradle 플러그인 설정 |
| `index.html` | 앱의 유일한 HTML. `<div id="root">`와 `main.jsx` 로드 | - |
| `src/main.jsx` | **진입점**: React를 `#root`에 붙임 | `main()`이 있는 `Application` 클래스 |
| `src/App.jsx` | 최상위 컴포넌트 (라우팅 정의) | - |
| `npm run dev` | 개발 서버 + **HMR**(저장하면 즉시 반영) | `bootRun` + DevTools |
| `npm run build` | 배포용 정적 파일을 `dist/`에 생성 | `bootJar` |

```mermaid
flowchart LR
    I["index.html<br/>div id=root<br/>script src=/src/main.jsx"] --> M["main.jsx<br/>createRoot(root)<br/>.render(App)"]
    M --> A["App.jsx<br/>BrowserRouter · Routes"]
    A --> L["Layout.jsx<br/>Navbar + Outlet"]
    L --> P["pages · module 컴포넌트들"]
```

```jsx
// src/main.jsx
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
    <App />
)
```

```jsx
// src/module/01_intro/01_intro.jsx
// .jsx = 단순 js가 아니라 JSX 문법으로 컴포넌트를 작성하는 파일임을 나타낸다
function Hello() {
    return <h3>Helloworld~~~</h3>
}

export default Hello;
```

> 💡 Vite는 개발 중에는 파일을 **브라우저의 ES 모듈**로 바로 제공하고 바뀐 파일만 다시 변환해서 매우 빠르다. 배포할 때(`build`)는 모든 파일을 묶고(번들링) 압축한 정적 파일(`dist/`)을 만든다. 이 정적 파일은 Nginx나 Spring Boot의 `static/` 폴더 어디서든 서빙할 수 있다.

> 💡 **StrictMode**: `npm create vite`로 만든 기본 `main.jsx`는 `<StrictMode><App/></StrictMode>`로 감싸져 있다. 수업 코드는 이것을 뺐다. StrictMode는 개발 모드에서 일부러 컴포넌트와 effect를 **두 번 실행**해 실수를 찾아주는 도구인데, 그 영향은 03편 useEffect에서 다룬다.

---

## 9. 모듈 — `import` / `export`

컴포넌트를 파일로 나누면 **내보내기(export)** 와 **가져오기(import)** 가 필요하다.

```javascript
// user.js : named export
export const user = {
    name : '홍길동',
    age : 20,
    email : 'hong@example.com'
};
```

```jsx
// NameCard.jsx : default export (선언과 동시에)
import { user } from "./user";      // named export는 {} 안에, 정확한 이름으로

export default function NameCard() {
    return <h1 style={{color : 'red'}}>{user.name}</h1>
}
```

```jsx
// AgeCard.jsx, EmailCard.jsx도 같은 구조 (색과 출력 값만 다름)
export default function AgeCard() {
    return <h2 style={{color : 'orange'}}>{user.age}</h2>
}
```

```jsx
// UserInfo.jsx : 세 카드를 하나로 묶는 상위 컴포넌트
import NameCard from "./NameCard";   // default export는 {} 없이, 이름은 자유
import AgeCard from "./AgeCard";
import EmailCard from "./EmailCard";

function UserInfo() {
    return (
        <div style={ {width : 300, border : '1px solid black'} }>
            <NameCard/>
            <AgeCard/>
            <EmailCard/>
        </div>
    );
}

export default UserInfo;
```

```mermaid
flowchart LR
    U["user.js<br/>export const user"] -->|"import { user }"| N["NameCard.jsx"]
    U -->|"import { user }"| G["AgeCard.jsx"]
    U -->|"import { user }"| E["EmailCard.jsx"]
    N -->|"import NameCard"| UI["UserInfo.jsx"]
    G -->|"import AgeCard"| UI
    E -->|"import EmailCard"| UI
    UI -->|"import UserInfo"| A["App.jsx"]
```

### `export default` vs `export`

| | `export default` | `export` (named) |
|---|---|---|
| 파일당 개수 | **1개** | 여러 개 |
| import 문법 | `import 아무이름 from './파일'` | `import { 정확한이름 } from './파일'` |
| 이름 바꾸기 | 받는 쪽 마음대로 | `import { user as member }` |
| 주로 쓰는 곳 | 파일의 대표 컴포넌트 | 유틸 함수, 상수, 여러 개를 내보내는 모듈 |

```javascript
// 한 파일에서 둘 다 가능
import UserInfo, { user, formatName } from './somewhere';
```

> 💡 **Java와 비교**: Java는 `public class`를 선언하면 같은 프로젝트 어디서나 `import`할 수 있다. JavaScript 모듈은 **명시적으로 `export`한 것만** 밖에서 볼 수 있고, 나머지는 파일 안에서만 쓰는 private처럼 동작한다. import 경로도 패키지명이 아니라 **상대 경로**(`./`, `../`)다. 확장자 `.js`, `.jsx`는 Vite가 찾아주므로 생략할 수 있다.

> ⚠️ 수업 주석에 "import를 했는데 실제로 사용하지 않으면 오류가 발생할 수 있다"고 되어 있다. 정확히는 사용하지 않는 import는 **실행 오류가 아니라 린터(oxlint/ESLint) 경고**다. 실제로 화면이 하얗게 되는 흔한 원인은 **경로 오타**, **default/named 혼동**(`import { NameCard }`로 default를 가져오려 함), **export 누락**이다. 에러가 나면 import 구문부터 보라는 조언 자체는 정확하다.

---

## 10. CSS Modules와 React Router 맛보기

수업 프로젝트에는 페이지가 여러 개다. "주소에 따라 다른 컴포넌트를 보여주는" **라우팅**과, 컴포넌트별로 스타일이 섞이지 않게 하는 **CSS Modules**가 들어 있다. 라우팅은 03편에서 앱 전체 구조와 함께 자세히 보고, 여기서는 뼈대만 본다.

### CSS Modules

```css
/* Navbar.module.css  ← 파일명이 반드시 .module.css */
.nav {
    width: 180px;
    padding: 10px;
    background-color: #f2f2f2;
    display: flex;
    flex-direction: column;
}
.nav h4 { margin: 16px 0 4px; }
.nav a  { padding: 2px 6px; }
```

```jsx
import styles from './Navbar.module.css';   // CSS 파일을 "객체"로 import

<nav className={styles.nav}> ... </nav>     // styles.nav → 빌드 도구가 만든 고유 클래스명
```

| | 일반 CSS | CSS Modules |
|---|---|---|
| 파일명 | `style.css` | `이름.module.css` |
| import | `import './style.css'` | `import styles from './이름.module.css'` |
| 적용 범위 | **페이지 전체** (전역) | **그 컴포넌트에서만** |
| 실제 클래스명 | `.nav` 그대로 | `_nav_x7f2a_1`처럼 **고유한 이름으로 변환** (형식은 도구 설정마다 다름) |
| 충돌 | 다른 파일의 `.nav`와 충돌 가능 | 충돌하지 않음 |

```mermaid
flowchart LR
    A["Navbar.module.css<br/>.nav"] -->|"Vite 빌드"| B["styles 객체<br/>nav: '_nav_x7f2a_1'"]
    B --> C["className={styles.nav}"]
    C --> D["실제 DOM<br/>nav class=_nav_x7f2a_1"]
    E["Layout.module.css<br/>.content"] -->|"Vite 빌드"| F["다른 고유 이름<br/>서로 충돌 없음"]
```

### 라우팅 뼈대: `BrowserRouter` · `Routes` · `Route`

```jsx
// App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from "./layouts/Layout";
import Main from "./pages/Main";
import Hello from "./module/01_intro/01_intro";
import UserInfo from "./module/02_module/UserInfo";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Layout/>}>
                    <Route index element={<Main/>}/>
                    <Route path="vite/intro" element={<Hello/>}/>
                    <Route path="vite/module" element={<UserInfo/>}/>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
```

| 요소 | 역할 |
|---|---|
| `BrowserRouter` | 라우팅을 쓸 영역 전체를 감싼다. 브라우저 주소창(History API)과 연결 |
| `Routes` | `Route`들을 묶고, 현재 주소와 **가장 잘 맞는 하나**를 고른다 |
| `Route` | `path`(주소)와 `element`(보여줄 컴포넌트)를 연결 |
| `index` | 부모 경로 그 자체(`/`)일 때 보여줄 기본 자식 |

```jsx
// layouts/Layout.jsx
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import styles from './Layout.module.css';

function Layout() {
    return (
        <div className={styles.layout}>
            <Navbar/>                       {/* 항상 그대로 */}
            <main className={styles.content}>
                <Outlet/>                   {/* 주소에 맞는 자식 Route가 여기에 */}
            </main>
        </div>
    );
}
```

```jsx
// components/Navbar.jsx
import { NavLink } from 'react-router-dom';

// NavLink는 현재 주소와 일치하면 isActive = true
const activeStyle = ({isActive}) => isActive ? {backgroundColor: 'orangered', color: 'white'} : undefined;

function Navbar() {
    return (
        <nav className={styles.nav}>
            <h2><NavLink to="/">React 챕터</NavLink></h2>
            <h4>01. Vite</h4>
            <NavLink to="/vite/intro" style={activeStyle}>프로젝트 생성</NavLink>
            <NavLink to="/vite/module" style={activeStyle}>모듈</NavLink>
        </nav>
    );
}
```

```mermaid
flowchart TB
    URL["주소창 /vite/module"] --> R["Routes가 매칭"]
    R --> L["Route path=/ → Layout"]
    L --> NB["Navbar<br/>(항상 표시, '모듈' 링크 활성)"]
    L --> O["Outlet 자리"]
    O --> UI["Route vite/module → UserInfo"]
```

> 💡 `Link`/`NavLink`는 `<a href>`처럼 보이지만 **페이지를 새로 불러오지 않는다.** 주소만 바꾸고 `Outlet` 자리의 컴포넌트만 교체한다. 그래서 Navbar는 다시 그려지지 않고 그대로 있다. 이 구조가 **SPA(Single Page Application)** 다. 자세한 비교는 03편에서.

---

## 11. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| React | UI 라이브러리. **선언형**: 데이터 → 화면 모습만 정의하면 DOM 갱신은 React가 |
| `react` / `react-dom` | 무엇을 그릴지 정의 / 브라우저 DOM에 실제로 그림 |
| `createElement(타입, props, 자식)` | 화면 조각을 묘사한 **엘리먼트 객체**를 만든다 |
| `createRoot(el).render()` | `#root`에 React 화면을 붙이는 시작점 (React 18+) |
| 가상 DOM | 엘리먼트 객체 트리. 새 트리와 이전 트리를 **비교(재조정)** 해 바뀐 부분만 실제 DOM에 반영 |
| 엘리먼트 vs 컴포넌트 | 불변 객체 vs **엘리먼트를 반환하는 함수**. 컴포넌트 이름은 **대문자** (소문자면 HTML 태그로 해석) |
| JSX | Babel/Vite가 `createElement`(최신: `jsx()`) 호출로 변환. `{}`엔 표현식만, `className`, 태그는 닫기 |
| Fragment | 최상위는 하나. 불필요한 `div` 대신 `<></>` |
| 조합 | 작은 컴포넌트를 태그처럼 조립 (Thymeleaf `th:replace` 발상 + 함수의 힘) |
| `style` | `style={{ camelCase: 값 }}`, 숫자는 px |
| Vite | `npm create vite` → `index.html` → `main.jsx` → `App.jsx`. HMR, `build`로 `dist/` |
| import / export | `export default`는 1개·`{}` 없이, named는 여러 개·`{}`와 정확한 이름 |
| CSS Modules | `*.module.css` → `styles.클래스`, 고유 클래스명으로 변환돼 충돌 없음 |
| 라우팅 | `BrowserRouter` › `Routes` › `Route(path, element)`, 레이아웃의 `Outlet`, `NavLink`의 `isActive` |

- **핵심 키워드** : 선언형 UI, `React.createElement`, `createRoot`, 가상 DOM, 재조정(Reconciliation), 엘리먼트, 함수형 컴포넌트, JSX, Babel, `className`, Fragment, 컴포지션, Vite, HMR, `export default`, named export, CSS Modules, `BrowserRouter`, `Outlet`, `NavLink`, SPA
