---
title: "[React] 02. Props·State·이벤트·반복 렌더링 — 데이터가 흐르는 방식"
date: 2026-11-25
time: "09:01"
section: Study Notes
module: Module 3
categories: [React]
tags: [React, props, children, state, useState, 리렌더링, 배칭, 함수형업데이트, 이벤트, 제어컴포넌트, map, key, 불변성, 조건부렌더링]
summary: "부모가 내려주는 props와 컴포넌트가 직접 관리하는 state, camelCase 이벤트와 제어 컴포넌트, map과 key로 그리는 목록까지 React의 단방향 데이터 흐름 정리"
---

> **이번 글에서 다루는 것**
> 1. 큰 그림: **단방향 데이터 흐름** (props는 아래로, 이벤트는 위로)
> 2. **props**: 부모 → 자식 전달, 구조 분해 할당, `children`, 읽기 전용
> 3. **state**: `useState`, 리렌더링, **스냅샷**, **배칭**, **함수형 업데이트** `setX(prev => ...)`
> 4. **이벤트 처리**: camelCase, 함수 전달, **제어 컴포넌트**(controlled input), 객체 state 갱신
> 5. **반복 렌더링**: `map`, **`key`** 와 index를 쓰면 안 되는 이유, 배열 state의 추가·삭제
> 6. (추가) **조건부 렌더링** `&&` · 삼항 · early return
>
> 01편에서 만든 컴포넌트는 늘 같은 화면만 그렸다. 이번 글에서는 컴포넌트에 **데이터를 넣고(props)**, **데이터를 바꾸고(state)**, **사용자 입력에 반응하는(event)** 방법을 익힌다.

**React 시리즈**: 01. React 시작과 JSX·컴포넌트 → **02. Props·State·이벤트·반복 렌더링** → 03. useEffect와 데이터 패칭·라우팅

```
data-fetch-app-skeleton/src
├── main.jsx · App.jsx · layouts/ · components/ · errors/   ← 앱 뼈대 (03편)
└── chap
    ├── 01_props.jsx       ← Title, Profile({name, age}), Box({children})
    ├── 02_state.jsx       ← Counter : let vs useState, +1 / +3 / 초기화
    ├── 03_event.jsx       ← SignupForm : 제어 컴포넌트, [e.target.name]
    ├── 04_iteration.jsx   ← NameList : map + key, 추가(스프레드) / 삭제(filter)
    ├── 05_useEffect.jsx   ┐
    ├── 06_fetch.jsx       │ 03편
    ├── 07_pokemon.jsx     │
    └── 08_harrypotter.jsx ┘
```

---

## 1. 큰 그림 — 데이터는 위에서 아래로, 이벤트는 아래에서 위로

React 앱은 **컴포넌트 트리**다. 데이터가 오가는 규칙은 단순하다.

| 데이터 | 누가 가지나 | 누가 바꾸나 | Java 비유 |
|---|---|---|---|
| **props** | 부모가 만들어서 자식에게 전달 | **부모만** (자식은 읽기만) | 메서드 매개변수 / 생성자 주입 값 |
| **state** | 컴포넌트 자기 자신 | **자기 자신만** (setter로) | 객체의 private 필드 + setter |

```mermaid
flowchart TB
    P["부모 컴포넌트<br/>state: count"]
    C1["자식 A<br/>props: count"]
    C2["자식 B<br/>props: onIncrease"]
    P -->|"props로 값 전달 ↓"| C1
    P -->|"props로 함수 전달 ↓"| C2
    C2 -.->|"클릭 시 onIncrease() 호출 ↑"| P
    P -->|"setCount → 리렌더링"| P
```

- 자식이 부모의 데이터를 바꾸고 싶으면, **부모가 내려준 함수를 호출**해서 "바꿔 달라"고 요청한다.
- 데이터의 출처가 항상 위쪽 한 곳이라 **"이 값이 왜 바뀌었지?"를 추적하기 쉽다.** 이것이 **단방향 데이터 흐름(One-way Data Flow)** 이다.

> 💡 양방향 바인딩(입력창이 바뀌면 모델이 자동으로 바뀌는 방식)에 익숙하다면, React는 "자동"이 없다는 점이 처음엔 번거롭다. 대신 데이터가 바뀌는 경로가 모두 코드에 드러난다. 3·4장의 제어 컴포넌트에서 직접 확인한다.

---

## 2. props — 부모가 자식에게 주는 값

```jsx
/* 1. props 기본 */
function Title(props) {
    console.log(props);          // { name: '홍길동' }
    return <h1>안녕하세요 {props.name}님 반갑습니다.</h1>;
}

/* 2. 매개변수에서 구조 분해 할당 (가장 많이 쓰는 형태) */
function Profile({name, age}) {
    return <h3>{name}님은 {age}살입니다.</h3>;
}

/* 3. children */
function Box({children}) {
    return <div style={{border: '1px solid orangered', padding: 10, margin: 5}}>{children}</div>;
}

export default function Props() {
    return (
        <>
            <Title name="홍길동"/>
            <Title name="길동"/>                       {/* 같은 컴포넌트, 다른 데이터 */}

            <Profile name="홍길동" age={20}/>          {/* 문자열이 아닌 값은 {} */}

            <Box>텍스트 노드</Box>
            <Box><Profile name="강감찬" age={30}/></Box>  {/* 컴포넌트도 children으로 */}
        </>
    );
}
```

### 속성들이 하나의 객체로 묶여 매개변수로 들어온다

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 250" width="100%" role="img" aria-label="JSX 속성과 태그 사이 내용은 props 객체 하나로 묶여 컴포넌트 함수의 매개변수로 전달되고, 구조 분해 할당으로 꺼내 쓴다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re2-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="250" rx="12" fill="#fbf8f1"/><g font-size="13.5" font-weight="700" text-anchor="middle"><text x="135" y="32" fill="#b5523b">부모가 쓰는 JSX</text><text x="380" y="32" fill="#3d6a9e">props 객체 (읽기 전용)</text><text x="605" y="32" fill="#2f7f73">자식 컴포넌트 함수</text></g><rect x="20" y="50" width="230" height="56" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><rect x="290" y="50" width="180" height="56" rx="8" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.5"/><rect x="510" y="50" width="190" height="56" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><rect x="20" y="136" width="230" height="56" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><rect x="290" y="136" width="180" height="56" rx="8" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.5"/><rect x="510" y="136" width="190" height="56" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12" fill="#2b2724" text-anchor="middle"><text x="135" y="75">&lt;Profile name="홍길동"</text><text x="135" y="93">age={20} /&gt;</text><text x="380" y="75">{ name: '홍길동',</text><text x="380" y="93">age: 20 }</text><text x="605" y="75">function Profile(</text><text x="605" y="93">{ name, age }) {...}</text><text x="135" y="161">&lt;Box&gt;</text><text x="135" y="179">텍스트 노드&lt;/Box&gt;</text><text x="380" y="170">{ children: '텍스트 노드' }</text><text x="605" y="161">function Box(</text><text x="605" y="179">{ children }) {...}</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="252" y1="78" x2="286" y2="78" marker-end="url(#re2-a1)"/><line x1="472" y1="78" x2="506" y2="78" marker-end="url(#re2-a1)"/><line x1="252" y1="164" x2="286" y2="164" marker-end="url(#re2-a1)"/><line x1="472" y1="164" x2="506" y2="164" marker-end="url(#re2-a1)"/></g><g font-size="11.5" fill="#6b625a" text-anchor="middle"><text x="135" y="125">속성 = key, 값 = value</text><text x="380" y="125">React가 하나로 묶음</text><text x="605" y="125">구조 분해로 바로 꺼냄</text><text x="135" y="212">태그 사이의 내용</text><text x="380" y="212">children이라는 이름으로</text><text x="605" y="212">어디에 넣을지는 자식이 결정</text></g><text x="360" y="238" text-anchor="middle" font-size="12" font-weight="700" fill="#b5523b">자식은 props를 바꿀 수 없다. 바꾸고 싶으면 부모가 다른 값으로 다시 렌더링한다</text></svg></div>

| 전달 방법 | 예 | 자식이 받는 값 |
|---|---|---|
| 문자열 | `name="홍길동"` | `'홍길동'` |
| 숫자·불리언 | `age={20}`, `isAdmin={true}` | `20`, `true` (`age="20"`이면 문자열 `'20'`!) |
| 속성 이름만 | `<Btn disabled/>` | `disabled: true` |
| 객체·배열 | `user={user}`, `items={[1,2]}` | 그 객체·배열 (참조) |
| **함수** | `onClick={handleClick}` | 함수 → 자식이 호출하면 부모 코드가 실행 |
| 태그 사이 내용 | `<Box>...</Box>` | `children` |

> 💡 **구조 분해 할당**은 JavaScript 01편 8장에서 본 `const { name, age } = props`를 매개변수 자리에서 바로 한 것이다. `props.`를 반복하지 않아도 되고, **이 컴포넌트가 어떤 값을 받는지 함수 선언만 보고 알 수 있어서** 가장 많이 쓴다.

### props는 읽기 전용이다

```jsx
function Profile(props) {
    props.age = 30;   // ❌ TypeError (개발 모드에서 props 객체는 얼려져(freeze) 있다)
    ...
}
```

React의 컴포넌트는 **같은 props를 받으면 같은 화면을 반환하는 순수 함수**처럼 동작해야 한다. 자식이 props를 고치면 부모가 가진 원본(객체라면 같은 참조)까지 몰래 바뀌어, "어디서 바뀌었는지 모르는" 버그가 생긴다. JavaScript 01편 7장의 참조 복사 문제와 같다.

> 💡 **Spring과 비교**: 컨트롤러가 `model.addAttribute("user", user)`로 뷰에 넘긴 값을 Thymeleaf 템플릿이 **표시만** 하는 것과 비슷하다. 템플릿이 모델을 고치지 않듯, 자식도 props를 고치지 않는다.

### `children` — 감싸는 컴포넌트 만들기

`Box`는 **내용을 모른 채 테두리만** 제공한다. 안에 텍스트가 오든, `<Profile/>`이 오든 상관없다. 카드, 모달, 레이아웃 같은 "틀" 컴포넌트를 만들 때 쓰는 패턴이다.

```mermaid
flowchart TB
    PR["Props (부모)"] --> T1["Title<br/>name=홍길동"]
    PR --> T2["Title<br/>name=길동"]
    PR --> PF["Profile<br/>name, age=20"]
    PR --> B1["Box<br/>children: '텍스트 노드'"]
    PR --> B2["Box"]
    B2 -->|"children"| PF2["Profile<br/>name=강감찬, age=30"]
```

### 추가로 알아두면 좋은 것

```jsx
// 1) 기본값 : 전달되지 않으면 사용 (구조 분해 기본값 문법)
function Profile({ name = '손님', age = 0 }) { ... }

// 2) 객체를 한 번에 펼쳐서 전달 (스프레드)
const user = { name: '홍길동', age: 20 };
<Profile {...user} />          // <Profile name="홍길동" age={20} />와 같다

// 3) 나머지 props를 모아 DOM 요소에 넘기기
function MyButton({ label, ...rest }) {
    return <button {...rest}>{label}</button>;   // onClick, disabled 등이 그대로 전달
}
```

> ⚠️ `key`는 props로 전달되지 않는다. `<Item key={1}/>`의 `key`는 React가 목록 관리용으로 가져가고, 자식에서 `props.key`는 `undefined`다. 자식에서 id가 필요하면 `id={item.id}`처럼 따로 넘긴다.

---

## 3. state — 컴포넌트가 기억하는 값 ⭐

### 일반 변수로는 화면이 바뀌지 않는다

```jsx
function Counter() {
    console.log('렌더링!');
    let count = 0;

    const onClickPlusOne = () => {
        count = count + 1;
        console.log(`count: ${count}`);   // 1, 2, 3 ... 콘솔에서는 증가
    };

    return (
        <>
            <h1>count : {count}</h1>          {/* 화면은 계속 0 */}
            <button onClick={onClickPlusOne}>+ 1</button>
        </>
    );
}
```

화면이 안 바뀌는 이유는 두 가지다.

1. React는 **`count`가 바뀐 것을 모른다.** 일반 변수 대입은 React에게 아무 신호도 주지 않으므로 리렌더링이 일어나지 않는다.
2. 설령 다시 렌더링되더라도, 컴포넌트는 **함수**라서 다시 호출되면 `let count = 0`부터 다시 실행된다. 지역 변수는 **기억되지 않는다**.

### `useState` — 기억 + 리렌더링 요청

```jsx
import { useState } from 'react';

function Counter() {
    console.log('렌더링!');                       // state가 바뀔 때마다 출력
    const [count, setCount] = useState(0);        // [현재 값, 변경 함수] = useState(초기값)

    const onClickPlusOne = () => {
        setCount(count + 1);                      // 값 변경 + 리렌더링 요청
        console.log(`count: ${count}`);           // ⚠️ 아직 이전 값이 찍힌다 (아래 "스냅샷")
    };

    return (
        <>
            <h1>count : {count}</h1>
            <button onClick={onClickPlusOne}>+ 1</button>
            <button onClick={() => setCount(0)}>초기화</button>
        </>
    );
}
```

`useState`가 반환한 배열을 **배열 구조 분해 할당**으로 받는다. 이름은 자유지만 `[값, set값]`으로 짓는 것이 관례다.

| | 일반 변수 `let` | state `useState` |
|---|---|---|
| 값 보관 위치 | 함수 실행 중에만 (매 호출마다 초기화) | **React가 컴포넌트별로 보관** (다음 렌더에도 기억) |
| 변경 방법 | 직접 대입 | **setter 함수**만 |
| 변경 시 리렌더링 | ❌ | ✅ |
| Java 비유 | 메서드 지역 변수 | 인스턴스 필드 (단, setter로만 변경) |

### 렌더링 사이클

```mermaid
flowchart LR
    A["① 트리거<br/>최초 렌더 또는<br/>setState 호출"] --> B["② 렌더<br/>컴포넌트 함수 호출<br/>새 JSX 계산"]
    B --> C["③ 커밋<br/>이전과 비교해<br/>바뀐 DOM만 반영"]
    C --> D["브라우저 페인트<br/>화면 갱신"]
    D -.->|"버튼 클릭 등"| A
```

- **"렌더링" = 컴포넌트 함수를 다시 호출하는 것**이다. 화면 전체를 다시 그린다는 뜻이 아니다. 실제 DOM 반영은 ③에서 바뀐 부분만 일어난다 (01편 가상 DOM).
- 리렌더링이 일어나는 경우: ① **자신의 state가 바뀔 때**, ② **부모가 리렌더링될 때** (props가 같아도 기본적으로 자식도 다시 호출된다), ③ 구독 중인 context가 바뀔 때.
- setter에 **현재와 같은 값**(`Object.is`로 비교)을 넣으면 React는 리렌더링을 건너뛸 수 있다.

### 스냅샷: state는 "그 렌더의 값"으로 고정된다

`setCount(count + 1)` 바로 다음 줄의 `console.log(count)`가 이전 값을 찍는 이유는, state 변수가 **그 렌더가 실행될 때의 값으로 고정된 상수**이기 때문이다. setter는 "**다음 렌더에서** 이 값을 써 달라"고 예약할 뿐, 지금 실행 중인 함수의 `count`를 바꾸지 않는다. (`const [count, ...]`이니 바뀔 수도 없다.)

### +3 버튼: 세 번 호출했는데 왜 1만 오를까?

```jsx
const onClickPlusThree = () => {
    setCount(count + 1);    // count는 이번 렌더의 스냅샷 0 → "1로 바꿔줘"
    setCount(count + 1);    // count는 여전히 0      → "1로 바꿔줘"
    setCount(count + 1);    // count는 여전히 0      → "1로 바꿔줘"
};                          // 결과 : 1

const onClickPlusThree = () => {
    setCount(prev => prev + 1);   // 대기열 : 0 → 1
    setCount(prev => prev + 1);   // 대기열 : 1 → 2
    setCount(prev => prev + 1);   // 대기열 : 2 → 3
};                                // 결과 : 3
```

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 290" width="100%" role="img" aria-label="값을 넘기는 setCount(count + 1)은 세 번 모두 스냅샷 0을 기준으로 계산해 결과가 1이고, 함수를 넘기는 setCount(prev => prev + 1)은 앞 결과를 이어받아 결과가 3이다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="re2-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#2f7f73"/></marker></defs><rect width="720" height="290" rx="12" fill="#fbf8f1"/><text x="185" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">값 전달 : 결과 1</text><text x="535" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">함수 전달 : 결과 3</text><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#6b625a" text-anchor="middle"><text x="185" y="52">setCount(count + 1) × 3</text><text x="535" y="52">setCount(prev =&gt; prev + 1) × 3</text></g><line x1="360" y1="18" x2="360" y2="275" stroke="#d8d0c4" stroke-dasharray="4 4"/><g fill="#fff" stroke="#b5523b"><rect x="40" y="70" width="290" height="34" rx="7"/><rect x="40" y="112" width="290" height="34" rx="7"/><rect x="40" y="154" width="290" height="34" rx="7"/></g><g fill="#e3f1ee" stroke="#2f7f73"><rect x="390" y="70" width="290" height="34" rx="7"/><rect x="390" y="112" width="290" height="34" rx="7"/><rect x="390" y="154" width="290" height="34" rx="7"/></g><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12.5" fill="#2b2724"><text x="55" y="92">① setCount(0 + 1) → 1로</text><text x="55" y="134">② setCount(0 + 1) → 1로</text><text x="55" y="176">③ setCount(0 + 1) → 1로</text><text x="405" y="92">① prev = 0 → 0 + 1 = 1</text><text x="405" y="134">② prev = 1 → 1 + 1 = 2</text><text x="405" y="176">③ prev = 2 → 2 + 1 = 3</text></g><g stroke="#2f7f73" stroke-width="1.5"><path d="M670,98 C700,104 700,112 672,120" fill="none" marker-end="url(#re2-a2)"/><path d="M670,140 C700,146 700,154 672,162" fill="none" marker-end="url(#re2-a2)"/></g><text x="185" y="210" text-anchor="middle" font-size="11.5" fill="#b5523b">count는 이번 렌더의 스냅샷 0으로 고정</text><text x="535" y="210" text-anchor="middle" font-size="11.5" fill="#2f7f73">React가 대기열 순서대로 앞 결과를 prev로 넘김</text><rect x="110" y="224" width="150" height="40" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="185" y="250" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">count : 1</text><rect x="460" y="224" width="150" height="40" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><text x="535" y="250" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">count : 3</text></svg></div>

| 방식 | 언제 | 예 |
|---|---|---|
| 값 전달 `setX(새값)` | 새 값이 이전 값과 **무관**할 때 | `setCount(0)`, `setText(e.target.value)` |
| 함수 전달 `setX(prev => ...)` | 새 값이 **이전 값을 기반**으로 계산될 때 | `setCount(prev => prev + 1)`, `setId(prev => prev - 1)` |

> 💡 **배칭(Batching)**: 한 이벤트 핸들러 안에서 setter를 여러 번 호출해도 React는 **모아 두었다가 핸들러가 끝난 뒤 한 번만** 리렌더링한다. 그래서 +3 버튼을 눌러도 콘솔의 '렌더링!'은 한 번만 찍힌다. React 18부터는 이벤트 핸들러뿐 아니라 `setTimeout`, Promise 콜백 안의 업데이트도 자동으로 배칭된다.

### Hook 규칙

`useState`처럼 `use`로 시작하는 함수를 **Hook**이라고 한다. React는 컴포넌트마다 Hook을 **호출 순서**로 구분해서 state를 보관하므로 규칙이 있다.

| 규칙 | ❌ 잘못된 예 |
|---|---|
| 컴포넌트(또는 커스텀 Hook) **최상위**에서만 호출 | `if (show) { useState(0) }`, 반복문·중첩 함수 안 호출 |
| React 함수 컴포넌트 안에서만 호출 | 일반 JS 함수, 클래스 안 호출 |

---

## 4. 이벤트 처리와 제어 컴포넌트

### React 이벤트의 세 가지 규칙

| | HTML / vanilla JS | React |
|---|---|---|
| 속성명 | `onclick`, `onchange` (소문자) | **`onClick`, `onChange`** (camelCase) |
| 값 | **문자열** `onclick="handle()"` | **함수** `onClick={handle}` |
| 연결 대상 | 아무 요소나 | **DOM 요소**(`button`, `input`...)에만. 컴포넌트에 준 `onClick`은 그냥 props |

```jsx
<button onClick={handleClick}>OK</button>        // ✅ 함수를 전달 → 클릭 시 호출
<button onClick={() => remove(id)}>삭제</button>  // ✅ 인자가 필요하면 화살표 함수로 감싸기
<button onClick={handleClick()}>OK</button>      // ❌ 렌더링 중에 바로 호출, 반환값(undefined)이 전달됨
```

> ⚠️ `onClick={setCount(0)}`처럼 쓰면 **렌더링할 때마다 setCount가 호출 → 리렌더링 → 또 호출**이 반복되어 *Too many re-renders* 에러가 난다. 수업 코드처럼 `onClick={() => setCount(0)}`로 감싸야 한다.

```jsx
// 컴포넌트에 onClick을 줘도 자동으로 동작하지 않는다 → 안쪽 DOM 요소에 다시 연결
function MyButton({ onClick, children }) {
    return <button onClick={onClick}>{children}</button>;
}
```

> 💡 React의 이벤트 객체 `e`는 브라우저 이벤트를 감싼 **SyntheticEvent**다. `e.target`, `e.preventDefault()`, `e.stopPropagation()`을 브라우저 이벤트와 똑같이 쓸 수 있다. `<form onSubmit>`에서 새로고침을 막을 때 `e.preventDefault()`를 꼭 호출한다.

### 제어 컴포넌트 (Controlled Component)

```jsx
function SignupForm() {
    const [form, setForm] = useState({ username: '', email: '' });

    const onChangeHandler = e => {
        setForm({
            ...form,                             // ① 기존 값 복사
            [e.target.name] : e.target.value     // ② 이벤트가 난 input의 name 키만 덮어쓰기
        });
    };

    const onResetHandler = () => {
        setForm({ username : '', email : '' });
    };

    return (
        <>
            <h1>회원가입</h1>
            <input name="username" placeholder="이름"   value={form.username} onChange={onChangeHandler}/>
            <br/>
            <input name="email"    placeholder="이메일" value={form.email}    onChange={onChangeHandler}/>
            <br/>
            <button onClick={onResetHandler}>초기화</button>
            <p>입력한 이름: {form.username} / 이메일: {form.email}</p>
        </>
    );
}
```

**input의 `value`를 state로 정하고, `onChange`에서 state를 바꾼다.** 화면에 보이는 값의 주인이 브라우저 DOM이 아니라 **React state**가 된다. 이것이 제어 컴포넌트다.

```mermaid
sequenceDiagram
    actor U as 사용자
    participant I as input (DOM)
    participant H as onChangeHandler
    participant S as form state
    participant R as React
    U->>I: 'a' 입력
    I->>H: onChange(e) 발생
    Note over H: e.target.name = 'username'<br/>e.target.value = 'a'
    H->>S: setForm({...form, username: 'a'})
    S->>R: 리렌더링 요청
    R->>I: value = form.username ('a')로 다시 그림
    R-->>U: p 태그 "입력한 이름: a"도 함께 갱신
```

| | 제어 컴포넌트 | 비제어 컴포넌트 |
|---|---|---|
| 값의 주인 | **React state** | 브라우저 DOM |
| 값 읽기 | state 변수 그대로 | 필요할 때 `ref`로 DOM에서 꺼냄 |
| 초기화 버튼 | `setForm(빈값)` 하면 input도 비워짐 ✅ | DOM을 직접 비워야 함 |
| 입력 즉시 검증·가공 | 쉬움 (onChange에서) | 어려움 |

> ⚠️ `value`만 주고 `onChange`가 없으면 입력창이 **읽기 전용**이 되고 콘솔에 경고가 뜬다. 반대로 `onChange`만 있고 `value`가 없으면 입력은 되지만 초기화 버튼이 input을 비우지 못한다 (수업 TODO 3이 이것을 확인하는 단계).

### `[e.target.name]` — 계산된 프로퍼티 이름

```javascript
const key = 'username';
const a = { key : 'hong' };     // { key: 'hong' }       ← 문자 그대로 "key"
const b = { [key] : 'hong' };   // { username: 'hong' }  ← 변수 key의 "값"이 키가 됨
```

input의 `name` 속성을 state 객체의 key와 **같게** 맞춰 두면, 핸들러 **하나**로 모든 입력창을 처리할 수 있다.

> 💡 **Spring과 비교**: `<input name="username">`의 `name`이 DTO의 필드명과 같으면 `@ModelAttribute`가 알아서 바인딩해 주던 것과 같은 아이디어다. React에서는 그 바인딩을 `[e.target.name]` 한 줄로 직접 한다.

### 왜 `...form`을 꼭 써야 할까?

```jsx
// ❌ 스프레드 없이
setForm({ [e.target.name] : e.target.value });
// username 입력 → { username: 'a' }          email 사라짐!
// email 입력    → { email: 'b' }             username 사라짐!
```

`setForm`은 객체를 **병합하지 않고 통째로 교체**한다. 그래서 기존 값을 `...form`으로 먼저 복사하고 바뀐 키만 덮어써야 한다. JavaScript 01편 7장의 `{ ...menu, price : 5500 }` 패턴이 바로 여기서 쓰인다.

### state 불변성 — 직접 고치지 말고 새로 만든다

```jsx
// ❌ 기존 객체를 직접 수정 → 참조가 같으므로 React가 변경을 감지하지 못함
form.username = 'a';
setForm(form);              // Object.is(이전, 새것) === true → 리렌더링 생략될 수 있음

// ✅ 새 객체를 만들어 전달
setForm({ ...form, username: 'a' });
```

React는 state가 바뀌었는지를 **참조 비교**로 판단한다. 같은 객체를 고쳐서 넣으면 "안 바뀌었다"고 보고 화면을 갱신하지 않을 수 있다. 그래서 객체·배열 state는 항상 **새 객체/새 배열**로 바꾼다.

---

## 5. 반복 렌더링 — `map`과 `key` ⭐

### 데이터 배열 → 엘리먼트 배열

```jsx
function NameList() {
    const [names, setNames] = useState([
        {id: 1, name: '홍길동'},
        {id: 2, name: '유관순'},
        {id: 3, name: '이순신'}
    ]);
    const [inputText, setInputText] = useState('');
    const [nextId, setNextId] = useState(4);

    // 추가 : 기존 배열 복사 + 새 객체
    const onClickHandler = () => {
        setNames([ ...names, {id : nextId, name : inputText} ]);
        setNextId(nextId + 1);      // 다음 id 준비
        setInputText('');           // 입력창 비우기
    };

    // 삭제 : 전달받은 id가 아닌 것만 남긴 새 배열
    const onRemove = id => {
        setNames(names.filter(name => name.id !== id));
    };

    return (
        <>
            <input value={inputText} onChange={e => setInputText(e.target.value)}/>
            <button onClick={onClickHandler}>추가</button>
            <ul>
                {names.map(name =>
                    <li key={name.id} onDoubleClick={() => onRemove(name.id)}>
                        {name.id} 번 {name.name}
                    </li>
                )}
            </ul>
            <p>더블 클릭하면 삭제된다.</p>
        </>
    );
}
```

JSX의 `{}`에 **엘리먼트 배열**을 넣으면 차례로 그려진다(01편 5장). 그래서 `map`으로 데이터를 엘리먼트로 "변환"하는 것이 React의 반복문이다. JSX 안에서는 `for`문(문장)을 쓸 수 없다는 점도 기억하자.

```mermaid
flowchart LR
    A["names (state)<br/>id 1 홍길동<br/>id 2 유관순<br/>id 3 이순신"] -->|"map(name =&gt; li)"| B["엘리먼트 배열<br/>li key=1<br/>li key=2<br/>li key=3"]
    B --> C["ul 안에 렌더링"]
```

> 💡 **Thymeleaf와 비교**: `<li th:each="name : ${names}" th:text="${name.name}">`이 `{names.map(name => <li key={name.id}>{name.name}</li>)}`가 된다. 차이는 `key`가 필요하다는 것.

### `key` — 목록 항목의 주민등록번호

`key`는 React가 **이전 목록과 새 목록에서 "같은 항목"을 짝지을 때** 쓰는 식별자다. 없으면 콘솔에 *Each child in a list should have a unique "key" prop* 경고가 뜬다.

| key 규칙 | 설명 |
|---|---|
| 형제 사이에서 **고유** | 전역 고유일 필요는 없다. 같은 부모 아래에서만 겹치지 않으면 된다 |
| **변하지 않는** 값 | 렌더링마다 바뀌면 (`Math.random()`) 매번 전부 새로 만든다 |
| DB 데이터면 **PK** | `key={user.id}` |
| **index는 피한다** | 항목이 추가·삭제·정렬되면 index가 다른 항목으로 옮겨간다 |

### index를 key로 쓰면 무엇이 문제인가?

맨 앞의 '홍길동'을 삭제한다고 해보자.

```mermaid
flowchart TB
    subgraph IDX["key = index : 잘못 짝지어짐"]
        direction LR
        subgraph SB1["삭제 전"]
            direction TB
            a0["key 0 : 홍길동"]
            a1["key 1 : 유관순"]
            a2["key 2 : 이순신"]
        end
        subgraph SA1["삭제 후"]
            direction TB
            b0["key 0 : 유관순"]
            b1["key 1 : 이순신"]
        end
        SB1 --> SA1
    end
    subgraph ID["key = id : 정확히 짝지어짐"]
        direction LR
        subgraph SB2["삭제 전"]
            direction TB
            c1["key 1 : 홍길동"]
            c2["key 2 : 유관순"]
            c3["key 3 : 이순신"]
        end
        subgraph SA2["삭제 후"]
            direction TB
            d2["key 2 : 유관순"]
            d3["key 3 : 이순신"]
        end
        SB2 --> SA2
    end
```

- **index**: React는 "key 0은 그대로 있고 내용만 홍길동 → 유관순으로 바뀜, key 1도 내용 변경, **key 2가 삭제됨**"으로 이해한다. 실제로는 첫 항목이 지워졌는데 **마지막 DOM을 지우고 나머지 내용을 전부 고친다.**
- **id**: "key 1이 사라졌고 2, 3은 그대로"로 정확히 이해해 `li` 하나만 제거한다.

단순 텍스트면 결과 화면은 같아 보이지만, 각 항목이 **입력창·체크박스 같은 자체 상태**를 가지고 있으면 문제가 드러난다. 첫 줄의 입력 내용이 **엉뚱한 항목에 남아 있게** 된다. 항목이 절대 추가·삭제·정렬되지 않는 고정 목록에서만 index를 써도 괜찮다.

### 배열 state 변경 치트시트

원본 배열을 바꾸는 메서드(`push`, `splice`, `sort`, 인덱스 대입)는 쓰지 않고, **새 배열을 반환하는 방법**을 쓴다.

| 작업 | ❌ 원본 변경 | ✅ 새 배열 |
|---|---|---|
| 추가 (끝) | `names.push(item)` | `[...names, item]` |
| 추가 (앞) | `names.unshift(item)` | `[item, ...names]` |
| 삭제 | `names.splice(i, 1)` | `names.filter(n => n.id !== id)` |
| 수정 | `names[i].name = '새이름'` | `names.map(n => n.id === id ? { ...n, name: '새이름' } : n)` |
| 정렬 | `names.sort(...)` | `[...names].sort(...)` 또는 `names.toSorted(...)` |

### 추가로 알아두면 좋은 것

```jsx
// 1) 연속 추가가 빠르게 일어날 수 있다면 함수형 업데이트가 안전하다
setNames(prev => [...prev, { id: nextId, name: inputText }]);

// 2) nextId는 화면에 표시되지 않는 값이므로 state 대신 useRef로 둬도 된다
//    (state가 아니라서 바뀌어도 리렌더링되지 않는다)
const nextId = useRef(4);
setNames(prev => [...prev, { id: nextId.current++, name: inputText }]);

// 3) 빈 문자열 추가 막기
if (!inputText.trim()) return;
```

---

## 6. (추가) 조건부 렌더링

03편의 로딩 화면, 타이머 토글에서 계속 쓰이는 패턴이다. JSX `{}`에는 `if`문을 쓸 수 없으므로 **표현식**으로 조건을 건다.

```jsx
// 1) && : 조건이 참일 때만 그리기
{isShow && <Timer/>}

// 2) 삼항 : 둘 중 하나
{pokemon ? <PokemonCard pokemon={pokemon}/> : <h3>불러오는 중...</h3>}

// 3) early return : 컴포넌트 전체를 다른 화면으로
if (users.length === 0) return <h3>불러오는 중...</h3>;
return <div>...</div>;

// 4) 아무것도 그리지 않기
if (!user) return null;
```

> ⚠️ **`&&` 함정**: 왼쪽이 숫자 `0`이면 `0 && <X/>`의 결과가 `0`이 되고, JSX는 숫자 0을 **화면에 그린다**. 
> `{items.length && <List/>}` → 목록이 비면 화면에 "0"이 찍힌다. `{items.length > 0 && <List/>}`처럼 **불리언**으로 만들자.

```mermaid
flowchart TB
    Q{"무엇을 그릴까?"}
    Q -->|"있거나 없거나"| A["조건 && 엘리먼트"]
    Q -->|"A 아니면 B"| B["조건 ? A : B"]
    Q -->|"컴포넌트 전체가 달라짐"| C["if 문 + early return"]
    Q -->|"경우가 3개 이상"| D["변수에 미리 담기<br/>또는 중첩 삼항(가독성 주의)"]
```

---

## 7. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| 데이터 흐름 | **단방향**: props는 부모 → 자식, 변경 요청은 자식이 부모의 함수를 호출 |
| props | 속성들이 **객체 하나**로 묶여 매개변수로. `({name, age})` 구조 분해. **읽기 전용** |
| children | 태그 사이 내용. 틀(Box, Layout) 컴포넌트를 만들 때 |
| state | `const [x, setX] = useState(초기값)`. setter로만 바꾸고, 바꾸면 **리렌더링** |
| 렌더링 | = 컴포넌트 **함수 재호출**. 트리거 → 렌더 → 커밋. 자기 state 변경·부모 리렌더링 시 발생 |
| 스냅샷 | state 변수는 그 렌더의 값으로 고정. setter 직후 `console.log`는 이전 값 |
| 함수형 업데이트 | 이전 값 기반이면 `setX(prev => prev + 1)`. 배칭돼도 누적된다 |
| 이벤트 | `onClick` camelCase, **함수를 전달** (`handle()` 호출 X), DOM 요소에만 연결 |
| 제어 컴포넌트 | `value={state}` + `onChange`. 여러 입력은 `{...form, [e.target.name]: e.target.value}` |
| 불변성 | 객체·배열 state는 직접 고치지 말고 **새로 만들어** 전달 (참조 비교) |
| 반복 렌더링 | `array.map(item => <li key={item.id}>)`. 추가 `[...arr, x]`, 삭제 `filter`, 수정 `map` |
| key | 형제 간 고유·불변. **PK 사용, index는 추가·삭제·정렬 시 버그** |
| 조건부 렌더링 | `&&`, 삼항, early return. `0 &&` 함정 주의 |

- **핵심 키워드** : 단방향 데이터 흐름, props, 구조 분해 할당, children, 읽기 전용, state, `useState`, 리렌더링, 스냅샷, 배칭, 함수형 업데이트, Hook 규칙, SyntheticEvent, 제어 컴포넌트, 계산된 프로퍼티 `[e.target.name]`, 불변성, 스프레드, `map`, `key`, `filter`, 조건부 렌더링
