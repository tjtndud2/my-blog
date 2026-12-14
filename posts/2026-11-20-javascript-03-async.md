---
title: "[JavaScript] 03. 비동기 — 타이머, 이벤트 루프, Promise, async/await, fetch"
date: 2026-11-20
time: "09:01"
section: Study Notes
module: Module 3
categories: [JavaScript]
tags: [JavaScript, 비동기, setTimeout, setInterval, 이벤트루프, 콜스택, 태스크큐, 마이크로태스크, 콜백지옥, Promise, async, await, fetch, JSON, CORS, AbortController]
summary: "싱글 스레드 JavaScript가 멈추지 않고 일하는 방법: 타이머, 콜 스택과 이벤트 루프, 콜백 지옥에서 Promise와 async/await로, fetch로 API 호출하기"
---

> **이번 글에서 다루는 것**
> 1. **동기 vs 비동기**: 왜 프론트엔드는 비동기여야 하는가
> 2. **타이머**: `setTimeout` · `setInterval` · `clearInterval`
> 3. **이벤트 루프**: 콜 스택, Web API, 태스크 큐, 마이크로태스크 큐
> 4. **콜백 지옥**: 순서가 중요한 비동기 작업을 콜백으로 이으면 생기는 문제
> 5. **Promise**: 상태, `then` 체이닝, `catch` · `finally`, `Promise.all` 등
> 6. **async / await**: Promise를 동기 코드처럼 읽히게, `try...catch`
> 7. **fetch**: 서버 API 호출, `response.json()`, `response.ok`, JSON, CORS, `AbortController`
>
> 02편에서 이벤트 핸들러를 "브라우저에 호출을 위임한 함수"라고 했다. 비동기도 같은 원리다. 오래 걸리는 일은 브라우저에 맡겨 두고, JavaScript는 다음 일을 계속한다. 예제는 분식집의 조리 타이머, 포인트 적립, 리뷰 목록 불러오기다.

**JavaScript 시리즈**: 01. JavaScript 기초 → 02. DOM과 이벤트 → **03. 비동기**

```
02_Web
└── 03_Async
    ├── 01_timer.html                ← setTimeout, setInterval, clearInterval
    ├── 02_asynchronous.html         ← 동기(sleep) vs 비동기(setTimeout), 태스크 큐와 이벤트 루프
    ├── 03_promise-async-await.html  ← 포인트 적립 : 콜백 지옥 → Promise → async/await
    └── 04_fetch.html                ← 리뷰 목록 API 호출 (jsonplaceholder)
```

---

## 1. 동기 vs 비동기 — 떡볶이를 끓이는 동안 주문 받기

| | 동기 (Synchronous) | 비동기 (Asynchronous) |
|---|---|---|
| 의미 | 앞 작업이 **끝나야** 다음 작업 시작 | 앞 작업을 **맡겨 두고** 다음 작업 바로 시작 |
| 분식집 비유 | 떡볶이 조리(3초)가 끝날 때까지 다음 손님 주문을 못 받음 | 떡볶이가 끓는 동안 다음 손님 주문을 먼저 받음 |
| 결과를 받는 시점 | 코드 순서 그대로 | **나중에** (완료되면 알려줌) |

### 동기 처리의 한계 : `sleep`

```javascript
function sleep(func, delay) {
    const delayUntill = Date.now() + delay;
    while (Date.now() < delayUntill);   // 3초 동안 빈 반복문으로 CPU를 붙잡고 있음
    // (수업 코드는 전달받은 func를 호출하지 않는다. 실행하려면 여기서 func();)
}

function cook()      { console.log("떡볶이 조리 완료!!(3초)"); }
function taskOrder() { console.log("다음 손님 주문 ㄱㄱ"); }

sleep(cook, 3000);
taskOrder();   // 3초가 지나야 실행된다
```

`while`문이 3초 동안 **유일한 실행 흐름을 점유**하므로 그동안 아무것도 못 한다. 브라우저에서 이렇게 하면 버튼 클릭, 스크롤, 화면 그리기까지 **전부 멈춘다** (페이지가 "응답 없음" 상태가 된다).

### 비동기 처리 : `setTimeout`

```javascript
setTimeout(cook, 3000);   // "3초 뒤에 cook을 불러줘"라고 브라우저에 맡기고 바로 다음 줄로
taskOrder();
taskOrder();
// ... (8번)

// 출력
// 다음 손님 주문 ㄱㄱ   ← 즉시 8번
// ...
// 떡볶이 조리 완료!!(3초)   ← 3초 뒤
```

```mermaid
sequenceDiagram
    participant M as 사장님 (JS 메인 스레드)
    participant K as 주방 타이머 (브라우저)
    participant C as 손님들
    M->>K: setTimeout(cook, 3000) 맡기기
    Note over K: 3초 카운트 중
    M->>C: taskOrder() 다음 손님 주문
    M->>C: taskOrder() 다음 손님 주문
    M->>C: taskOrder() ... 8번
    K-->>M: 3초 경과, cook 차례
    M->>M: cook() 떡볶이 조리 완료!!
```

### 왜 프론트엔드는 비동기여야 할까

수업 설명대로 **프론트엔드는 화면을 구성**하고, **백엔드는 화면에 표시할 데이터를 반환**한다. 프론트가 백엔드에 데이터를 요청했는데 응답이 2초 걸린다면?

- 동기라면 → 2초 동안 화면이 **얼어붙는다**. 사용자는 영문도 모른 채 클릭이 먹히지 않는 경험을 한다.
- 비동기라면 → 요청을 보내 두고 로딩 표시를 띄우고, 사용자는 계속 스크롤할 수 있다. 응답이 오면 그때 화면을 갱신한다.

그래서 JavaScript에서 **API 호출은 모두 비동기**로 처리한다.

> 💡 **Java와 비교**: Java는 **멀티 스레드**라서 오래 걸리는 일을 다른 스레드에 맡길 수 있다 (`new Thread()`, `ExecutorService`). 브라우저의 JavaScript는 **메인 스레드 하나**에서 실행된다. 대신 타이머·네트워크·이벤트 감지는 **브라우저(Web API)** 가 처리하고, 결과만 JavaScript에 콜백으로 돌려준다. 3장의 이벤트 루프가 그 구조다.

---

## 2. 타이머 — `setTimeout` · `setInterval`

### `setTimeout(함수, 지연시간ms, ...인자)` : 한 번 실행

```javascript
// 피자 조리 시간 5초
setTimeout(() => console.log('5초 경과! 피자 조리 완료~~🍕'), 5000);

console.log("주문 하실 사람~~!");   // 위 코드보다 "먼저" 출력된다

// 3번째 인자부터는 콜백 함수에 전달할 인자
setTimeout((menuName) => console.log(`3초 경과! ${menuName} 조리 완료~~🍗`), 3000, "치킨");
```

### `setInterval(함수, 간격ms)` + `clearInterval(id)` : 반복 실행

```javascript
let count = 1;

const interval = setInterval(() => {
    console.log(`배달 도착까지 ${5 - count} 초`);
    count++;

    // 반복은 스스로 멈추지 않는다 → 종료 조건이 반드시 필요
    if (count == 5) {
        clearInterval(interval);   // setInterval이 돌려준 타이머 id로 반복 중지
        console.log('배달 완료~~~~');
    }
}, 1000);
```

`01_timer.html` 전체를 실행하면 이런 순서로 출력된다.

```mermaid
sequenceDiagram
    participant C as 콘솔
    Note over C: 0초
    C->>C: 주문 하실 사람~~!
    Note over C: 1초
    C->>C: 배달 도착까지 4 초
    Note over C: 2초
    C->>C: 배달 도착까지 3 초
    Note over C: 3초
    C->>C: 3초 경과! 치킨 조리 완료~~🍗
    C->>C: 배달 도착까지 2 초
    Note over C: 4초
    C->>C: 배달 도착까지 1 초
    C->>C: 배달 완료~~~~
    Note over C: 5초
    C->>C: 5초 경과! 피자 조리 완료~~🍕
```

코드에서는 피자 `setTimeout`이 가장 위에 있지만 출력은 **가장 마지막**이다. 수업 주석처럼 "위 → 아래"라는 동기적 사고로는 설명할 수 없다. 비동기 작업은 **별도의 공간에서 기다렸다가** 시간이 되면 실행된다. (3초 지점의 치킨과 인터벌은 거의 같은 시각이라 환경에 따라 순서가 바뀔 수 있다.)

| 함수 | 역할 | 반환값 | 취소 |
|---|---|---|---|
| `setTimeout(fn, ms, ...args)` | `ms` 후 **한 번** 실행 | 타이머 id | `clearTimeout(id)` |
| `setInterval(fn, ms, ...args)` | `ms`마다 **반복** 실행 | 타이머 id | `clearInterval(id)` |

### 추가로 알아두면 좋은 것

> ⚠️ **지연 시간은 "최소" 시간이지 정확한 시간이 아니다.** `setTimeout(fn, 1000)`은 "1초 뒤에 실행"이 아니라 "1초 뒤에 실행 **대기열에 넣는다**"이다. 그 순간 다른 코드가 실행 중이라면 끝날 때까지 기다린다 (3장). 비활성 탭에서는 브라우저가 타이머를 더 느리게 돌리기도 한다.

```javascript
// 1) clearTimeout : 예약 취소
const timerId = setTimeout(() => alert('주문 자동 취소'), 10000);
document.querySelector('#pay').addEventListener('click', () => clearTimeout(timerId));   // 결제하면 취소

// 2) setInterval 대신 "재귀 setTimeout" : 작업이 끝난 뒤에 다음 예약
//    작업이 간격보다 오래 걸려도 겹치지 않는다
function poll() {
    checkDelivery();             // 배달 상태 확인
    setTimeout(poll, 1000);
}
poll();

// 3) ❌ 문자열 전달 금지 (eval처럼 동작) / ❌ 호출 결과 전달 주의
setTimeout(cook(), 3000);        // cook이 "즉시" 실행되고, 그 반환값 undefined가 전달됨
setTimeout(cook, 3000);          // ✅ 함수 참조를 넘긴다
```

---

## 3. 이벤트 루프 — 싱글 스레드가 멈추지 않는 비밀 ⭐

### 구성 요소

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 400" width="100%" role="img" aria-label="콜 스택에서 비동기 함수를 호출하면 Web API가 처리하고, 완료되면 콜백이 마이크로태스크 큐나 태스크 큐에 들어간다. 이벤트 루프는 콜 스택이 비면 마이크로태스크 큐를 먼저 모두 비우고 태스크 큐에서 하나씩 꺼내 콜 스택으로 옮긴다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="js3-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker><marker id="js3-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#2f7f73"/></marker><marker id="js3-a3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="400" rx="12" fill="#fbf8f1"/><text x="115" y="38" text-anchor="middle" font-size="14" font-weight="700" fill="#3d6a9e">콜 스택 (Call Stack)</text><rect x="30" y="50" width="170" height="200" rx="8" fill="#fff" stroke="#3d6a9e" stroke-width="1.5"/><text x="115" y="76" text-anchor="middle" font-size="11.5" fill="#6b625a">LIFO · 한 번에 하나만 실행</text><rect x="50" y="160" width="130" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="50" y="200" width="130" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12" fill="#2b2724" text-anchor="middle"><text x="115" y="182">taskOrder()</text><text x="115" y="222">(전역 코드)</text></g><text x="480" y="38" text-anchor="middle" font-size="14" font-weight="700" fill="#2b2724">Web API (브라우저가 처리)</text><rect x="290" y="50" width="380" height="100" rx="8" fill="#fff" stroke="#8a8178" stroke-width="1.5"/><g fill="#fbecd6" stroke="#c47f22"><rect x="305" y="78" width="110" height="44" rx="6"/><rect x="425" y="78" width="110" height="44" rx="6"/><rect x="545" y="78" width="110" height="44" rx="6"/></g><g font-size="12" fill="#2b2724" text-anchor="middle"><text x="360" y="97" font-weight="700">타이머</text><text x="360" y="114" font-size="10.5" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">setTimeout</text><text x="480" y="97" font-weight="700">네트워크</text><text x="480" y="114" font-size="10.5" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">fetch</text><text x="600" y="97" font-weight="700">DOM 이벤트</text><text x="600" y="114" font-size="10.5" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">click · input</text></g><text x="300" y="192" font-size="12.5" font-weight="700" fill="#2f7f73">마이크로태스크 큐 (우선순위 높음)</text><rect x="290" y="200" width="380" height="50" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><g fill="#fff" stroke="#2f7f73"><rect x="305" y="208" width="150" height="34" rx="6"/><rect x="465" y="208" width="150" height="34" rx="6"/></g><g font-size="11.5" fill="#2b2724" text-anchor="middle"><text x="380" y="229">then · catch 콜백</text><text x="540" y="229">await 다음 코드</text></g><text x="300" y="282" font-size="12.5" font-weight="700" fill="#b5523b">태스크 큐 (매크로태스크 큐)</text><rect x="290" y="290" width="380" height="50" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><g fill="#fff" stroke="#b5523b"><rect x="305" y="298" width="110" height="34" rx="6"/><rect x="425" y="298" width="110" height="34" rx="6"/><rect x="545" y="298" width="110" height="34" rx="6"/></g><g font-size="11.5" fill="#2b2724" text-anchor="middle" font-family="'D2Coding','JetBrains Mono',Consolas,monospace"><text x="360" y="319">cook</text><text x="480" y="319">click 핸들러</text><text x="600" y="319">interval 콜백</text></g><circle cx="115" cy="315" r="38" fill="#fff" stroke="#3a3530" stroke-width="1.8"/><text x="115" y="311" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2b2724">이벤트</text><text x="115" y="328" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2b2724">루프</text><line x1="115" y1="277" x2="115" y2="254" stroke="#3a3530" stroke-width="1.8" marker-end="url(#js3-a1)"/><line x1="200" y1="100" x2="288" y2="100" stroke="#3a3530" stroke-width="1.5" marker-end="url(#js3-a1)"/><text x="244" y="92" text-anchor="middle" font-size="10.5" fill="#6b625a">비동기 호출</text><line x1="480" y1="150" x2="480" y2="176" stroke="#2f7f73" stroke-width="1.5" marker-end="url(#js3-a2)"/><text x="488" y="168" font-size="10.5" fill="#2f7f73">Promise 처리</text><path d="M670,100 L695,100 L695,315 L673,315" fill="none" stroke="#b5523b" stroke-width="1.5" marker-end="url(#js3-a3)"/><text transform="translate(708,208) rotate(90)" text-anchor="middle" font-size="10.5" fill="#b5523b">완료되면 콜백 등록</text><line x1="290" y1="228" x2="150" y2="298" stroke="#2f7f73" stroke-width="1.8" marker-end="url(#js3-a2)"/><text x="226" y="242" text-anchor="middle" font-size="11" font-weight="700" fill="#2f7f73">① 전부</text><line x1="290" y1="315" x2="155" y2="315" stroke="#b5523b" stroke-width="1.8" marker-end="url(#js3-a3)"/><text x="225" y="308" text-anchor="middle" font-size="11" font-weight="700" fill="#b5523b">② 1개</text><text x="360" y="372" text-anchor="middle" font-size="12" fill="#2b2724">콜 스택이 비면 → ① 마이크로태스크 전부 실행 → ② 태스크 1개 실행 → (화면 렌더링) → 반복</text><text x="360" y="392" text-anchor="middle" font-size="11" fill="#6b625a">JavaScript 엔진은 콜 스택 하나로 실행하고, 기다리는 일은 브라우저가 맡는다</text></svg></div>

| 구성 요소 | 역할 |
|---|---|
| **콜 스택** (Call Stack) | 지금 실행 중인 함수들이 쌓이는 곳. **하나뿐**이라 한 번에 하나만 실행한다 (= 싱글 스레드) |
| **Web API** | 브라우저가 제공하는 기능. 타이머 카운트, 네트워크 요청, 이벤트 감지를 **JS 엔진 밖에서** 처리 |
| **태스크 큐** (Task Queue) | 비동기 함수의 **콜백**이나 **이벤트 핸들러**가 실행을 기다리는 곳 (`setTimeout`, `setInterval`, 클릭 등) |
| **마이크로태스크 큐** | Promise의 `then` · `catch` · `finally` 콜백, `await` 다음 코드가 기다리는 곳. **태스크 큐보다 우선** |
| **이벤트 루프** (Event Loop) | 콜 스택이 비었는지, 큐에 대기 중인 함수가 있는지를 **반복 확인**하고, 대기 중인 함수를 **FIFO** 순서로 콜 스택에 옮긴다 |

### `setTimeout(cook, 3000)`이 실행되는 과정

수업 주석에 "setTimeout은 코드를 만나는 순간 태스크 큐에 올라간다"고 되어 있는데, 정확히는 **세 단계**를 거친다.

```mermaid
sequenceDiagram
    participant S as 콜 스택
    participant W as Web API (타이머)
    participant Q as 태스크 큐
    participant L as 이벤트 루프
    S->>W: setTimeout(cook, 3000) 호출 → 타이머 등록
    Note over S: setTimeout 자체는 즉시 끝나고 스택에서 빠짐
    S->>S: taskOrder() x 8 실행
    Note over S: 전역 코드 끝 → 스택이 빔
    W->>Q: 3초 경과 → cook을 큐에 넣음
    L->>Q: 스택이 비었나? 대기 함수 있나?
    Q->>S: cook을 콜 스택으로 이동
    S->>S: cook() 실행 → 떡볶이 조리 완료!!
```

1. `setTimeout` **호출 자체**는 콜 스택에서 즉시 실행되고, 브라우저(Web API)에 타이머를 등록한 뒤 끝난다.
2. 3초가 지나면 브라우저가 `cook`을 **태스크 큐**에 넣는다.
3. 이벤트 루프가 **콜 스택이 비어 있을 때** `cook`을 꺼내 콜 스택으로 옮긴다.

> 💡 그래서 1장의 `sleep`처럼 콜 스택을 붙잡고 있는 코드가 있으면 3초가 지나도 `cook`은 실행되지 못하고 큐에서 기다린다. **"콜 스택을 오래 점유하지 말라"** 가 프론트엔드 성능의 기본 원칙인 이유다.

### 추가로 알아두면 좋은 것 : 실행 순서 퀴즈

```javascript
console.log('1. 주문 접수');

setTimeout(() => console.log('2. 타이머 (0ms)'), 0);

Promise.resolve().then(() => console.log('3. 프로미스'));

console.log('4. 다음 손님');
```

정답은 **1 → 4 → 3 → 2** 이다.

```mermaid
flowchart LR
    A["① 동기 코드 전부<br/>1. 주문 접수<br/>4. 다음 손님"] --> B["② 마이크로태스크 큐 전부<br/>3. 프로미스"]
    B --> C["③ 태스크 큐 1개<br/>2. 타이머 (0ms)"]
```

- `setTimeout(fn, 0)`도 **즉시 실행이 아니다**. 0ms 뒤 태스크 큐에 들어갈 뿐이고, 동기 코드가 모두 끝나야 실행된다.
- Promise 콜백은 **마이크로태스크 큐**에 들어가므로 타이머보다 **먼저** 실행된다.

> 💡 **Java와 비교**: 이벤트 루프는 Java로 치면 **스레드 하나짜리 `ExecutorService`** 에 작업을 계속 `submit`하는 구조와 비슷하다. 작업은 큐에 쌓이고, 스레드 하나가 하나씩 꺼내 실행한다. Node.js 서버나 Spring WebFlux(Netty)가 적은 스레드로 많은 요청을 처리하는 것도 같은 아이디어다.

---

## 4. 콜백 지옥 — 순서를 지키려다 생긴 피라미드

요구사항: **주문할 때마다 1초 뒤에 10P씩 적립된다. (한도 50P)** 0P → 10P → 20P → … → 50P를 **순서대로** 출력해야 한다.

```javascript
// 현재 포인트와 "다 되면 부를 함수"를 받아, 1초 뒤 10P를 더해 콜백에 넘긴다
function pointCallback(point, func) {
    setTimeout(() => {
        const result = point + 10;
        if (func) {
            func(result);
        }
    }, 1000);
}
```

비동기 함수는 언제 끝날지 모르므로, "앞 적립이 끝난 뒤에 다음 적립"을 보장하려면 **콜백 안에서 다음 호출**을 해야 한다.

```javascript
function runCallback() {
    pointCallback(0, point => {
        console.log(`${point}P`);                         // 10P
        pointCallback(point, point => {
            console.log(`${point}P`);                     // 20P
            pointCallback(point, point => {
                console.log(`${point}P`);                 // 30P
                pointCallback(point, point => {
                    console.log(`${point}P`);             // 40P
                    pointCallback(point, point => {
                        console.log(`${point}P`);         // 50P
                    });
                });
            });
        });
    });
}

document.getElementById('btn-callback').addEventListener('click', runCallback);
```

```mermaid
flowchart LR
    A["pointCallback(0)"] --> B["콜백 안에서<br/>pointCallback(10)"]
    B --> C["콜백 안에서<br/>pointCallback(20)"]
    C --> D["콜백 안에서<br/>pointCallback(30)"]
    D --> E["콜백 안에서<br/>pointCallback(40)"]
    E --> F["50P 출력"]
```

동작은 하지만 **절대 이렇게 쓰지 말아야 할 코드**의 대표 예다.

| 문제 | 설명 |
|---|---|
| 가독성 | 들여쓰기가 오른쪽으로 계속 깊어지는 **피라미드**(Pyramid of Doom) |
| 에러 처리 | 단계마다 따로 에러를 확인해야 한다. `try...catch`로 감싸도 **나중에 실행되는 콜백의 에러는 잡히지 않는다** |
| 수정 | 중간에 단계 하나를 넣거나 빼려면 괄호를 다시 맞춰야 한다 |

```javascript
// ❌ 이 catch는 1초 뒤 콜백 안에서 난 에러를 잡지 못한다
try {
    setTimeout(() => { throw new Error('적립 실패'); }, 1000);
} catch (e) {
    console.log('잡았다');   // 실행되지 않음 → Uncaught Error
}
// try 블록은 setTimeout "등록"만 하고 이미 끝났기 때문 (3장의 콜 스택 그림을 떠올리자)
```

이 문제를 해결하려고 등장한 것이 **Promise**다.

---

## 5. Promise — "나중에 결과를 주겠다"는 약속 객체 ⭐

**Promise**는 비동기 작업의 **최종 결과(성공 값 또는 실패 이유)를 담을 객체**다. 결과가 아직 없어도 Promise 객체 자체는 **즉시** 반환되므로, 그 객체에 "결과가 나오면 할 일"을 `then`으로 이어 붙일 수 있다.

```javascript
function earnPoint(point) {
    const promise = new Promise((resolve, reject) => {
        setTimeout(() => {
            const result = point + 10;

            if (result > 50) {
                return reject(new Error("적립 한도 초과"));   // 실패
            }
            return resolve(result);                          // 성공
        }, 1000);
    });

    return promise;   // 결과를 기다리지 않고 Promise 객체를 바로 반환
}
```

- `new Promise(executor)` : executor 함수는 **즉시 실행**되고, 인자로 `resolve`와 `reject` 함수를 받는다.
- `resolve(값)` : 작업 **성공**. 값이 `then`의 콜백으로 전달된다.
- `reject(에러)` : 작업 **실패**. 에러가 `catch`의 콜백으로 전달된다.

### Promise의 3가지 상태

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 230" width="100%" role="img" aria-label="Promise는 pending 상태에서 시작해 resolve가 호출되면 fulfilled, reject가 호출되면 rejected가 되고, 한 번 정해진 상태는 바뀌지 않는다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="js3-a4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#2f7f73"/></marker><marker id="js3-a5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="230" rx="12" fill="#fbf8f1"/><rect x="40" y="80" width="180" height="70" rx="10" fill="#fbecd6" stroke="#c47f22" stroke-width="1.5"/><text x="130" y="108" text-anchor="middle" font-size="15" font-weight="700" fill="#c47f22" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">pending</text><text x="130" y="130" text-anchor="middle" font-size="12" fill="#2b2724">대기 : 결과가 아직 없음</text><text x="130" y="178" text-anchor="middle" font-size="11.5" fill="#6b625a">new Promise(...) 직후</text><text x="130" y="198" text-anchor="middle" font-size="11.5" fill="#6b625a">finally()는 어느 쪽이든 실행</text><rect x="400" y="25" width="220" height="70" rx="10" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><text x="510" y="53" text-anchor="middle" font-size="15" font-weight="700" fill="#2f7f73" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">fulfilled</text><text x="510" y="75" text-anchor="middle" font-size="12" fill="#2b2724">이행 : 성공 값 보유 → then()</text><rect x="400" y="135" width="220" height="70" rx="10" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="510" y="163" text-anchor="middle" font-size="15" font-weight="700" fill="#b5523b" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">rejected</text><text x="510" y="185" text-anchor="middle" font-size="12" fill="#2b2724">거부 : 에러 보유 → catch()</text><line x1="220" y1="105" x2="397" y2="62" stroke="#2f7f73" stroke-width="2" marker-end="url(#js3-a4)"/><line x1="220" y1="125" x2="397" y2="168" stroke="#b5523b" stroke-width="2" marker-end="url(#js3-a5)"/><text x="300" y="70" text-anchor="middle" font-size="12" fill="#2f7f73" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">resolve(10)</text><text x="300" y="172" text-anchor="middle" font-size="12" fill="#b5523b" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">reject(new Error())</text><path d="M640,30 L652,30 L652,200 L640,200" fill="none" stroke="#3a3530" stroke-width="1.5"/><text transform="translate(678,115) rotate(90)" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2724">settled : 한 번 정해지면 바뀌지 않음</text></svg></div>

| 상태 | 의미 | 전환 |
|---|---|---|
| `pending` | 대기 (작업 진행 중) | 시작 상태 |
| `fulfilled` | 이행 (성공) | `resolve(값)` 호출 시 |
| `rejected` | 거부 (실패) | `reject(에러)` 호출 시 (또는 executor에서 예외 발생) |

> 💡 `fulfilled`와 `rejected`를 묶어 **settled**(처리 완료)라고 한다. 한 번 settled되면 이후에 `resolve`나 `reject`를 다시 불러도 **무시된다**. 결과는 딱 한 번만 정해진다.

### `then` 체이닝으로 콜백 지옥 펴기

```javascript
function runPromise() {
    earnPoint(0)                          // Promise 반환
        .then(point => {
            console.log(`${point}P`);     // 10P
            return earnPoint(point);      // 새 Promise를 반환 → 다음 then이 이것을 기다림
        })
        .then(point => {
            console.log(`${point}P`);     // 20P
            return earnPoint(point);
        })
        .then(point => { console.log(`${point}P`); return earnPoint(point); })   // 30P
        .then(point => { console.log(`${point}P`); return earnPoint(point); })   // 40P
        .then(point => {
            console.log(`${point}P`);     // 50P
            return earnPoint(point);      // 60 > 50 → reject!
        })
        .catch(e => console.log(e, '발생~!!!!!'))     // Error: 적립 한도 초과 발생~!!!!!
        .finally(() => console.log("포인트 적립 종료"));
}
```

들여쓰기가 깊어지지 않고 **위에서 아래로** 읽힌다. 핵심 규칙은 두 가지다.

1. **`then`은 항상 새 Promise를 반환**한다. 그래서 `.then().then()`으로 이어 붙일 수 있다.
2. `then` 콜백에서 **Promise를 반환하면**, 다음 `then`은 그 Promise가 settled될 때까지 **기다린다**. 일반 값을 반환하면 바로 다음 `then`에 전달된다.

```mermaid
flowchart LR
    A["earnPoint(0)"] -->|"10"| B["then<br/>10P"]
    B -->|"earnPoint(10)"| C["then<br/>20P"]
    C -->|"earnPoint(20)"| D["then<br/>30P"]
    D -->|"earnPoint(30)"| E["then<br/>40P"]
    E -->|"earnPoint(40)"| F["then<br/>50P"]
    F -->|"earnPoint(50)<br/>reject"| G["catch<br/>적립 한도 초과"]
    G --> H["finally<br/>포인트 적립 종료"]
```

> ⚠️ **수업 코드 오타**: 원본의 `.catch(e => consol.log(e,'발생~!!!!!'))`는 `console`이 `consol`로 적혀 있다. 그래서 한도 초과 에러를 잡은 catch 콜백이 **다시** `ReferenceError: consol is not defined`를 던지고, `finally`의 "포인트 적립 종료"가 출력된 뒤 콘솔에 `Uncaught (in promise) ReferenceError`가 찍힌다. catch 안에서 난 에러는 그 뒤에 또 `catch`가 있어야 잡힌다.

| 메서드 | 호출되는 경우 | Java `CompletableFuture`라면 |
|---|---|---|
| `.then(onFulfilled)` | 성공 | `thenApply` / `thenCompose` |
| `.catch(onRejected)` | 실패 (앞 체인 **어디서든** 난 에러) | `exceptionally` |
| `.finally(onFinally)` | 성공·실패 상관없이 항상 | `whenComplete` |

> 💡 **catch 하나로 전체 체인의 에러를 처리**할 수 있다는 것이 콜백 방식과의 가장 큰 차이다. 3번째 적립에서 실패해도 나머지 `then`을 건너뛰고 바로 `catch`로 간다. Java의 `try { ... } catch`처럼 "에러가 나면 아래로 점프"하는 흐름이 비동기에서도 가능해졌다.

### 추가로 알아두면 좋은 것 : 여러 Promise를 동시에 다루기

포인트 적립처럼 **순서가 중요한** 작업은 체이닝으로 하나씩 하지만, 서로 관계없는 작업은 **동시에** 시작하는 것이 빠르다.

```javascript
const menu    = fetch('/api/menus').then(res => res.json());     // 3개 요청을
const reviews = fetch('/api/reviews').then(res => res.json());   // 동시에 보내고
const notice  = fetch('/api/notice').then(res => res.json());    // 모두 기다린다

Promise.all([menu, reviews, notice])
    .then(([menuList, reviewList, noticeData]) => render(menuList, reviewList, noticeData))
    .catch(e => console.log('하나라도 실패하면 여기로', e));
```

| 메서드 | 결과 | 실패 처리 | 용도 |
|---|---|---|---|
| `Promise.all([...])` | **모두 성공**하면 결과 배열 | **하나라도** 실패하면 즉시 reject | 화면에 필요한 데이터를 한꺼번에 |
| `Promise.allSettled([...])` | 모두 끝나면 `{status, value/reason}` 배열 | 실패해도 reject 안 함 | 일부 실패해도 나머지는 보여줄 때 |
| `Promise.race([...])` | **가장 먼저 settled된** 것의 결과 | 먼저 실패하면 reject | 타임아웃 구현 |
| `Promise.any([...])` | **가장 먼저 성공한** 것의 결과 | 모두 실패해야 reject | 여러 서버 중 빠른 곳 |

```javascript
// Promise.race로 3초 타임아웃 만들기
const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('3초 초과')), 3000));

Promise.race([fetch('/api/menus'), timeout])
    .then(res => console.log('제시간에 응답'))
    .catch(e => console.log(e.message));   // 3초 초과
```

> 💡 `Promise.resolve(값)` / `Promise.reject(에러)`는 이미 settled된 Promise를 바로 만든다. 테스트나 3장 퀴즈처럼 간단히 Promise가 필요할 때 쓴다.

---

## 6. async / await — Promise를 동기 코드처럼 읽기 ⭐

`then` 체이닝도 길어지면 읽기 어렵다. **`async` / `await`** 는 Promise를 **동기 코드와 같은 모양**으로 쓰게 해 주는 문법이다 (ES2017).

```javascript
document.getElementById('btn-async').addEventListener('click', runAsync);

async function runAsync() {           // await를 쓰려면 함수 앞에 async
    try {
        let point = await earnPoint(0);    // Promise가 이행될 때까지 "이 함수만" 멈추고 값을 꺼냄
        console.log(`${point}P`);          // 10P
        point = await earnPoint(point);
        console.log(`${point}P`);          // 20P
        point = await earnPoint(point);
        console.log(`${point}P`);          // 30P
        point = await earnPoint(point);
        console.log(`${point}P`);          // 40P
        point = await earnPoint(point);
        console.log(`${point}P`);          // 50P
        point = await earnPoint(point);    // 60 → reject → 아래 줄로 가지 않고 catch로 점프
        console.log(`${point}P`);          // (실행되지 않음)
        point = await earnPoint(point);
    } catch (e) {
        console.log(e, ' 발생!!');         // Error: 적립 한도 초과  발생!!
    }
}
```

| 키워드 | 역할 |
|---|---|
| `async` | 함수 앞에 붙인다. ① 안에서 `await`를 쓸 수 있게 하고 ② 함수가 **항상 Promise를 반환**하게 만든다 |
| `await` | Promise 앞에 붙인다. Promise가 **이행되면 그 값을 꺼내 주고**, 거부되면 그 에러를 **`throw`** 한다 |

### 같은 코드, 세 가지 모양

| | 콜백 | Promise `then` | `async` / `await` |
|---|---|---|---|
| 순서 보장 방법 | 콜백 안에 다음 호출 (중첩) | `then` 체이닝 | `await`를 위에서 아래로 |
| 결과 값 받기 | 콜백 매개변수 | `then` 콜백 매개변수 | **변수에 대입** (`let point = await ...`) |
| 에러 처리 | 단계마다 직접 | `.catch()` 하나 | **`try...catch`** |
| 가독성 | ❌ 피라미드 | △ | ✅ 동기 코드와 같은 모양 |

수업 주석대로 `then` 방식은 메서드 체이닝이라 `.catch()`로 예외를 처리하고, `async`/`await` 방식은 체이닝이 아니므로 **`try...catch`로 감싼다**. 4장에서 콜백 에러를 잡지 못했던 `try...catch`가 `await`와 함께라면 **비동기 에러를 정상적으로 잡는다**.

### ⚠️ "비동기를 동기로 만든다"의 정확한 의미

수업 주석에는 async/await가 "비동기 처리를 동기 방식으로 동작하게 만드는 문법"이라고 되어 있다. **코드가 읽히는 모양**은 동기지만, **실제로 메인 스레드를 막는 것은 아니다**.

```javascript
async function runAsync() {
    console.log('A. 적립 시작');
    const point = await earnPoint(0);    // 여기서 runAsync만 일시 정지, 나머지는 await 뒤로 미뤄짐
    console.log(`C. ${point}P`);
}

runAsync();
console.log('B. 다른 손님 주문');          // runAsync가 끝나길 기다리지 않는다

// A. 적립 시작
// B. 다른 손님 주문
// C. 10P   ← 1초 뒤
```

```mermaid
sequenceDiagram
    participant G as 전역 코드
    participant R as runAsync()
    participant W as Web API (타이머)
    G->>R: runAsync() 호출
    R->>R: A. 적립 시작
    R->>W: await earnPoint(0) → 타이머 등록
    R-->>G: 일시 정지, 제어권 반환 (Promise 반환)
    G->>G: B. 다른 손님 주문
    W-->>R: 1초 뒤 resolve(10) → 마이크로태스크로 재개
    R->>R: C. 10P
```

`await`를 만나면 **그 async 함수만** 멈추고 호출한 쪽으로 제어권을 돌려준다. 1장의 `sleep`처럼 브라우저 전체가 멈추는 것과는 완전히 다르다.

### 추가로 알아두면 좋은 것

```javascript
// 1) async 함수는 항상 Promise를 반환한다
async function getPoint() { return 10; }
console.log(getPoint());                 // Promise {<fulfilled>: 10}  ← 10이 아니다!
getPoint().then(p => console.log(p));    // 10
// const p = await getPoint();           // 또는 다른 async 함수 안에서 await

// 2) 독립적인 작업을 await로 하나씩 기다리면 느리다
async function loadSlow() {
    const menus   = await getMenus();      // 1초
    const reviews = await getReviews();    // 1초 → 총 2초
}
async function loadFast() {
    const [menus, reviews] = await Promise.all([getMenus(), getReviews()]);   // 동시에 → 총 1초
}

// 3) forEach 안의 await는 기다려 주지 않는다
//    forEach는 콜백이 반환한 Promise를 무시하기 때문
orders.forEach(async order => await save(order));   // ❌ 순서·완료 보장 X
for (const order of orders) { await save(order); }   // ✅ 순서대로 하나씩
await Promise.all(orders.map(order => save(order))); // ✅ 동시에, 모두 끝날 때까지

// 4) await는 async 함수 안에서만 (예외 : <script type="module">의 최상위)
```

```mermaid
flowchart LR
    subgraph SLOW["await 연속 : 2초"]
        direction LR
        S1["getMenus 1초"] --> S2["getReviews 1초"]
    end
    subgraph FAST["Promise.all : 1초"]
        direction TB
        F1["getMenus 1초"]
        F2["getReviews 1초"]
    end
```

---

## 7. fetch — 서버 API 호출하기

수업 설명대로 **가장 대표적인 비동기 처리는 외부 서버의 API 호출**이다. 브라우저 내장 함수 `fetch`는 HTTP 요청을 보내고 **Promise**를 반환한다. (같은 일을 하는 도구로 옛 방식 `XMLHttpRequest`(Ajax), 라이브러리 `axios`가 있다.)

```javascript
document.getElementById("btn-get").addEventListener('click', getReviews);

async function getReviews() {
    // 외부 API 호출 : 테스트용 가짜 REST API (jsonplaceholder)
    const data = fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
    console.log(data);                    // Promise {<pending>}  ← 아직 응답 전, 값을 바로 꺼낼 수 없다

    const res = await data;               // Response 객체 (상태 코드, 헤더, 아직 읽지 않은 본문)
    const reviews = await res.json();     // 본문(JSON 문자열)을 읽어 JS 객체로 변환

    console.log(reviews);                 // (5) [{userId: 1, id: 1, title: '...', body: '...'}, ...]
    console.log(reviews[0].title);        // 첫 번째 리뷰 제목
}
```

수업 코드에 주석으로 남아 있는 `then` 방식은 이렇다.

```javascript
fetch('https://jsonplaceholder.typicode.com/posts?_limit=5')
    .then(res => res.json())              // Response → JS 객체 (이것도 Promise)
    .then(json => console.log(json));
```

> ⚠️ **`await`가 두 번 필요한 이유**: `fetch`의 Promise는 **응답 헤더가 도착하면** 이행된다. 본문은 아직 다운로드 중일 수 있어서, 본문을 끝까지 읽고 파싱하는 `res.json()`도 **Promise를 반환**한다. 응답이 "도착"하는 것과 "본문을 다 읽는" 것이 별개의 비동기 단계다.

```mermaid
sequenceDiagram
    participant B as 브라우저 (getReviews)
    participant S as jsonplaceholder 서버
    B->>S: GET /posts?_limit=5
    Note over B: fetch() → Promise pending<br/>버튼·스크롤은 계속 동작
    S-->>B: 200 OK + 헤더
    Note over B: await data → Response 객체
    S-->>B: 본문 (JSON 문자열)
    Note over B: await res.json() → JS 배열
    B->>B: reviews[0].title 출력
```

### JSON이란

**JSON (JavaScript Object Notation)** 은 JavaScript 객체 표기법을 본뜬 **데이터 교환용 문자열 형식**이다. 서버와 주고받는 것은 객체가 아니라 **문자열**이므로 변환이 필요하다.

```javascript
const review = { id: 1, menu: '떡볶이', score: 5 };

const json = JSON.stringify(review);   // 객체 → JSON 문자열 : '{"id":1,"menu":"떡볶이","score":5}'
const obj  = JSON.parse(json);         // JSON 문자열 → 객체
// res.json()은 "본문 읽기 + JSON.parse"를 한 번에 해 준다
```

| JS 객체 리터럴 | JSON |
|---|---|
| key 따옴표 생략 가능 | key는 반드시 **큰따옴표** `"id"` |
| 작은따옴표 문자열 가능 | 문자열은 **큰따옴표만** |
| 함수, `undefined` 가능 | ❌ (데이터만) |

> 💡 **Spring과 연결**: Module 2에서 `@RestController`가 반환한 DTO를 Jackson이 JSON 문자열로 바꿔 응답했고, `@RequestBody`가 JSON 문자열을 DTO로 바꿨다. 프론트에서는 `JSON.stringify` / `res.json()`이 그 반대편 역할을 한다.

### 추가로 알아두면 좋은 것 ① : `response.ok` 함정

```javascript
// ⚠️ fetch는 404, 500 응답에도 reject하지 않는다!
// reject는 네트워크 끊김, DNS 실패, CORS 차단처럼 "응답을 아예 못 받은" 경우뿐
async function getReviews() {
    try {
        const res = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');

        if (!res.ok) {                                   // status가 200~299가 아니면 false
            throw new Error(`HTTP 오류 : ${res.status}`);  // 직접 에러로 만들어야 catch로 간다
        }

        const reviews = await res.json();
        renderReviews(reviews);
    } catch (e) {
        console.error('리뷰를 불러오지 못했습니다', e);
        showErrorMessage();
    } finally {
        hideLoading();                                   // 성공·실패 상관없이 로딩 표시 끄기
    }
}

// 02편과 연결 : 받아온 리뷰를 화면에 그리기 (사용자 입력이 섞인 데이터이므로 textContent)
function renderReviews(reviews) {
    const $ul = document.querySelector('#reviews');
    $ul.replaceChildren();                               // 기존 목록 비우기
    reviews.forEach(({ title }) => {                     // 01편의 구조 분해 할당
        const $li = document.createElement('li');
        $li.textContent = title;
        $ul.append($li);
    });
}
```

```mermaid
flowchart TD
    A["await fetch(url)"] --> B{"응답을 받았나?"}
    B -->|"아니오<br/>네트워크 오류 · CORS 차단"| X["reject → catch"]
    B -->|"예"| C{"res.ok?<br/>(status 200~299)"}
    C -->|"false<br/>404 · 500"| D["직접 throw 해야 catch로 감<br/>안 하면 에러 페이지 본문을 파싱"]
    C -->|"true"| E["await res.json()"]
    E --> F["화면 렌더링"]
```

### 추가로 알아두면 좋은 것 ② : POST로 데이터 보내기

```javascript
async function postReview(review) {
    const res = await fetch('https://jsonplaceholder.typicode.com/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },   // 본문이 JSON임을 알림
        body: JSON.stringify(review),                       // 객체 → JSON 문자열
    });
    if (!res.ok) throw new Error(`HTTP 오류 : ${res.status}`);
    return res.json();                                      // { ...review, id: 101 }
}

postReview({ title: '떡볶이 맛집', body: '국물이 진해요', userId: 1 });
```

| 옵션 | 의미 | Spring 쪽에서 받는 방법 |
|---|---|---|
| `method` | HTTP 메서드 (기본 `GET`) | `@PostMapping` 등 |
| `headers` | 요청 헤더 | `@RequestHeader` |
| `body` | 요청 본문 (`JSON.stringify` 결과, `FormData` 등) | `@RequestBody` |

### 추가로 알아두면 좋은 것 ③ : CORS

수업 예제는 `jsonplaceholder.typicode.com`이라는 **다른 출처(origin)** 의 서버를 호출하는데도 잘 동작한다. 그런데 내가 만든 Spring 서버(`localhost:8080`)를 프론트(`localhost:5500`)에서 호출하면 이런 에러를 만나게 된다.

```
Access to fetch at 'http://localhost:8080/api/reviews' from origin 'http://localhost:5500'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present ...
```

브라우저는 보안을 위해 **다른 출처로 보낸 요청의 응답을 JavaScript가 읽지 못하게 막는다** (Same-Origin Policy). 출처 = **프로토콜 + 도메인 + 포트**이므로 포트만 달라도 다른 출처다. 서버가 응답 헤더로 "이 출처는 허용한다"고 알려줘야 읽을 수 있고, 이 규칙이 **CORS (Cross-Origin Resource Sharing)** 다.

```mermaid
sequenceDiagram
    participant F as 프론트 (localhost:5500)
    participant B as 브라우저
    participant S as Spring 서버 (localhost:8080)
    F->>B: fetch POST /api/reviews (JSON)
    B->>S: OPTIONS /api/reviews (Preflight, 보내도 되나요?)
    S-->>B: 허용 헤더 Access-Control-Allow-Origin 응답
    B->>S: 실제 POST 요청
    S-->>B: 201 Created + 허용 헤더
    B-->>F: 응답 전달 (허용 헤더가 없으면 차단 → fetch reject)
```

> 💡 **핵심은 "CORS는 서버가 허용해 주는 것"** 이다. 프론트 코드로는 해결할 수 없다. jsonplaceholder는 응답에 `Access-Control-Allow-Origin: *`를 넣어 주기 때문에 동작한 것이다. Spring에서는 `@CrossOrigin(origins = "http://localhost:5500")`이나 `WebMvcConfigurer`의 `addCorsMappings`, Spring Security를 쓴다면 `CorsConfigurationSource`로 설정한다. `Content-Type: application/json` 같은 요청은 본 요청 전에 `OPTIONS` **Preflight** 요청이 먼저 간다.

### 추가로 알아두면 좋은 것 ④ : `AbortController`로 요청 취소 · 타임아웃

```javascript
let controller;

async function searchMenu(keyword) {
    controller?.abort();                      // 이전 검색 요청이 아직 진행 중이면 취소
    controller = new AbortController();

    try {
        const res = await fetch(`/api/menus?q=${encodeURIComponent(keyword)}`, {
            signal: controller.signal,        // 이 요청을 controller에 연결
        });
        return await res.json();
    } catch (e) {
        if (e.name === 'AbortError') return;  // 취소는 정상 흐름이므로 무시
        throw e;
    }
}

// 02편의 input 이벤트와 조합 : 글자를 칠 때마다 이전 요청은 버리고 마지막 것만
$searchInput.addEventListener('input', (e) => searchMenu(e.target.value));

// 타임아웃 : 5초 안에 응답이 없으면 자동 취소 (최신 브라우저)
await fetch('/api/reviews', { signal: AbortSignal.timeout(5000) });
```

> 💡 02편 4장에서 `addEventListener`의 `signal` 옵션으로 핸들러를 제거했던 그 `AbortController`다. "진행 중인 무언가를 중단시키는 신호"라는 하나의 개념이 fetch와 이벤트에 모두 쓰인다.

---

## 8. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| 동기 vs 비동기 | 동기는 끝날 때까지 대기(`sleep` → 화면 멈춤), 비동기는 맡겨 두고 다음 일 진행 |
| 타이머 | `setTimeout`(1번) · `setInterval`(반복, **`clearInterval`로 종료 조건 필수**). 지연 시간은 최소 시간 |
| 이벤트 루프 | 콜 스택(하나) + Web API + 큐. 스택이 비면 **마이크로태스크 전부 → 태스크 1개** 순서 |
| 실행 순서 | 동기 코드 → Promise 콜백 → `setTimeout(fn, 0)` |
| 콜백 지옥 | 순서를 지키려 콜백을 중첩 → 피라미드, 에러 처리 어려움 |
| Promise | `pending` → `fulfilled`(resolve) / `rejected`(reject). `then` 체이닝, `catch` 하나로 에러 처리, `finally` |
| 병렬 처리 | `Promise.all`(모두 성공) · `allSettled`(모두 끝) · `race`(먼저 끝) · `any`(먼저 성공) |
| async/await | `await`로 Promise 값을 변수에 받기, 에러는 **`try...catch`**. async 함수는 **항상 Promise 반환**, 메인 스레드를 막지 않음 |
| fetch | Promise 반환. `await fetch()` → Response, `await res.json()` → 객체. **404·500은 reject 아님 → `res.ok` 확인** |
| JSON | 데이터 교환용 문자열. `JSON.stringify` ↔ `JSON.parse` |
| CORS | 다른 출처 응답 읽기는 **서버가 허용 헤더로 허락**해야 가능 (Spring `@CrossOrigin` 등) |
| AbortController | `signal`로 fetch 취소·타임아웃, 이벤트 핸들러 일괄 제거 |

- **핵심 키워드** : 동기, 비동기, 싱글 스레드, `setTimeout`, `setInterval`, `clearInterval`, 콜 스택, Web API, 태스크 큐, 마이크로태스크 큐, 이벤트 루프, 콜백 지옥, Promise, `resolve`/`reject`, `pending`/`fulfilled`/`rejected`, `then`/`catch`/`finally`, `Promise.all`, `async`/`await`, `try...catch`, `fetch`, `Response`, `res.json()`, `res.ok`, JSON, CORS, Preflight, `AbortController`
