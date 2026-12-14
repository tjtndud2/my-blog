---
title: "[JavaScript] 02. DOM과 이벤트 — 요소 취득, 이벤트 핸들러, 이벤트 객체, 폼 이벤트"
date: 2026-11-18
time: "09:02"
section: Study Notes
module: Module 3
categories: [JavaScript]
tags: [JavaScript, DOM, querySelector, getElementById, HTMLCollection, NodeList, 이벤트핸들러, addEventListener, 이벤트객체, this, 버블링, 캡처링, 이벤트위임, preventDefault, 폼이벤트]
summary: "브라우저가 HTML을 DOM 트리로 바꾸는 원리부터 요소 취득, 이벤트 핸들러 등록 3가지 방식, 이벤트 객체와 this, 이벤트 전파와 위임, 폼 이벤트까지"
---

> **이번 글에서 다루는 것**
> 1. **DOM**: 브라우저가 HTML을 객체 트리로 바꾼 것
> 2. **요소 노드 취득**: `getElementById` · `getElementsByTagName` · `getElementsByClassName` · `querySelector(All)`
> 3. **HTMLCollection vs NodeList**, 그리고 `Array.from`
> 4. **DOM 조작**: `style`, `textContent` vs `innerHTML`, `classList`
> 5. **이벤트 핸들러 등록 3가지 방식**과 제거
> 6. **이벤트 객체**와 핸들러 안의 **`this`**
> 7. **이벤트 전파**(캡처링 · 버블링)와 **이벤트 위임**
> 8. **폼 이벤트**: `focus` · `blur` · `focusin` · `change` · `input` · `submit`
>
> 01편에서 익힌 JavaScript 문법을 이제 **브라우저 위에서** 쓴다. JavaScript가 HTML 문서를 읽고, 바꾸고, 사용자의 클릭과 입력에 반응하게 만드는 방법이다. 예제는 "냠냠분식"의 메뉴판과 주문서다.

**JavaScript 시리즈**: 01. JavaScript 기초 → **02. DOM과 이벤트** → 03. 비동기

```
02_Web
├── 01_DOM
│   └── 01_get-element.html     ← id / 태그 / class / CSS 선택자로 요소 취득
└── 02_EVENT
    ├── 01_event-handler.html   ← 이벤트 핸들러 등록 3가지 방식, 제거
    ├── 02_event-object.html    ← 이벤트 객체, 핸들러 내부의 this
    └── 03_form-event.html      ← 폼 요소 값, focus·blur·change·input·submit
```

---

## 1. DOM이란 — HTML을 JavaScript가 다룰 수 있는 객체 트리로

브라우저는 HTML 파일을 받으면 글자 그대로 들고 있지 않는다. HTML을 **파싱**해서 태그 하나하나를 **객체(노드)** 로 만들고, 부모-자식 관계로 이어 **트리**를 만든다. 이것이 **DOM (Document Object Model)** 이다.

```html
<body>
    <h1>01. 요소 노드 취득</h1>
    <div id="store" class="area">
        냠냠분식 본점
        <p id="notice">오늘의 공지 : 떡볶이 1+1</p>
    </div>
    <ul id="snack">
        <li>떡볶이</li>
        <li>순대</li>
        <li>튀김</li>
    </ul>
</body>
```

위 HTML은 브라우저 메모리 안에서 다음과 같은 트리가 된다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 380" width="100%" role="img" aria-label="document를 루트로 html, head, body와 그 아래 요소 노드와 텍스트 노드가 트리로 연결된 DOM 구조" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><rect width="720" height="380" rx="12" fill="#fbf8f1"/><g stroke="#8a8178" stroke-width="1.3"><line x1="360" y1="54" x2="360" y2="80"/><line x1="360" y1="112" x2="170" y2="146"/><line x1="360" y1="112" x2="520" y2="146"/><line x1="170" y1="178" x2="100" y2="216"/><line x1="170" y1="178" x2="200" y2="216"/><line x1="520" y1="178" x2="325" y2="216"/><line x1="520" y1="178" x2="440" y2="216"/><line x1="520" y1="178" x2="615" y2="216"/><line x1="440" y1="248" x2="380" y2="286"/><line x1="440" y1="248" x2="495" y2="286"/><line x1="615" y1="248" x2="582" y2="286"/><line x1="615" y1="248" x2="634" y2="286"/><line x1="615" y1="248" x2="686" y2="286"/><line x1="582" y1="318" x2="582" y2="330"/><line x1="634" y1="318" x2="634" y2="330"/><line x1="686" y1="318" x2="686" y2="330"/></g><rect x="300" y="20" width="120" height="34" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="360" y="42" text-anchor="middle" font-size="13" font-weight="700" fill="#b5523b" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">document</text><g fill="#e2eaf5" stroke="#3d6a9e"><rect x="310" y="80" width="100" height="32" rx="7"/><rect x="120" y="146" width="100" height="32" rx="7"/><rect x="470" y="146" width="100" height="32" rx="7"/><rect x="55" y="216" width="90" height="32" rx="7"/><rect x="155" y="216" width="90" height="32" rx="7"/><rect x="285" y="216" width="80" height="32" rx="7"/><rect x="385" y="216" width="110" height="32" rx="7"/><rect x="560" y="216" width="110" height="32" rx="7"/><rect x="450" y="286" width="90" height="32" rx="7"/><rect x="560" y="286" width="44" height="32" rx="7"/><rect x="612" y="286" width="44" height="32" rx="7"/><rect x="664" y="286" width="44" height="32" rx="7"/></g><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="12.5" font-weight="700" fill="#2b2724" text-anchor="middle"><text x="360" y="101">html</text><text x="170" y="167">head</text><text x="520" y="167">body</text><text x="100" y="237">title</text><text x="200" y="237">meta</text><text x="325" y="237">h1</text><text x="440" y="237">div#store</text><text x="615" y="237">ul#snack</text><text x="495" y="307">p#notice</text><text x="582" y="307">li</text><text x="634" y="307">li</text><text x="686" y="307">li</text></g><g fill="#fff" stroke="#8a8178" stroke-dasharray="3 3"><rect x="325" y="286" width="110" height="32" rx="7"/><rect x="560" y="330" width="44" height="24" rx="6"/><rect x="612" y="330" width="44" height="24" rx="6"/><rect x="664" y="330" width="44" height="24" rx="6"/></g><g font-size="11" fill="#6b625a" text-anchor="middle"><text x="380" y="307">"냠냠분식 본점"</text><text x="582" y="346">떡볶이</text><text x="634" y="346">순대</text><text x="686" y="346">튀김</text></g><rect x="30" y="292" width="18" height="14" rx="3" fill="#f8e1dc" stroke="#b5523b"/><text x="56" y="304" font-size="12" fill="#2b2724">문서 노드 : 트리의 루트, 진입점</text><rect x="30" y="316" width="18" height="14" rx="3" fill="#e2eaf5" stroke="#3d6a9e"/><text x="56" y="328" font-size="12" fill="#2b2724">요소 노드 : HTML 태그 하나</text><rect x="30" y="340" width="18" height="14" rx="3" fill="#fff" stroke="#8a8178" stroke-dasharray="3 3"/><text x="56" y="352" font-size="12" fill="#2b2724">텍스트 노드 : 태그 안의 글자</text></svg></div>

| 노드 종류 | 예 | 설명 |
|---|---|---|
| 문서 노드 | `document` | 트리의 **루트**. JavaScript가 DOM에 접근하는 **진입점** |
| 요소 노드 | `<div>`, `<li>` | HTML 태그 하나. 이번 글에서 주로 다루는 대상 |
| 텍스트 노드 | `"냠냠분식 본점"` | 태그 안의 글자. 항상 트리의 **잎(leaf)** |
| 어트리뷰트 노드 | `id="store"` | 요소의 속성. 요소 노드에 붙어 있다 |

수업 코드 주석처럼 **"JS는 HTML + CSS로 구성된 Document에 접근할 수 있는 프로그래밍 언어"** 다. 정확히는 JavaScript 언어 자체가 아니라 **브라우저가 DOM API를 제공**하고, JavaScript는 그 API를 호출해서 문서를 읽고 바꾼다.

```mermaid
flowchart LR
    H["HTML 파일<br/>(텍스트)"] -->|"파싱"| D["DOM 트리<br/>(객체)"]
    C["CSS 파일"] -->|"파싱"| O["CSSOM"]
    D --> R["렌더 트리"]
    O --> R
    R --> P["화면에 그리기"]
    J["JavaScript"] -->|"DOM API로<br/>읽기·수정"| D
```

> 💡 **Java와 비교**: DOM 트리는 Java로 XML을 파싱할 때 쓰는 `org.w3c.dom.Document`와 같은 개념이다(이름도 같은 W3C DOM 표준에서 왔다). 텍스트를 객체 트리로 만들어 두고 메서드로 탐색·수정한다.

### `<script>`는 어디에 둘까

수업 코드는 `<script>`를 **`</body>` 바로 위**에 두었다. 브라우저는 HTML을 위에서 아래로 파싱하면서 DOM을 만드는데, `<script>`를 `<head>`에 두면 **아직 만들어지지 않은 요소**를 찾으려 해서 `null`이 나온다.

| 방법 | 동작 |
|---|---|
| `</body>` 직전에 `<script>` | 위의 HTML이 모두 DOM으로 만들어진 뒤 실행 (수업 방식) |
| `<head>`에 `<script defer src="...">` | 다운로드는 병렬로, 실행은 HTML 파싱이 끝난 뒤 ✅ 실무에서 흔한 방식 |
| `document.addEventListener('DOMContentLoaded', ...)` | DOM 완성 시점에 콜백 실행 |

---

## 2. 요소 노드 취득 — 원하는 태그 찾아오기

DOM을 조작하려면 먼저 대상 요소를 **찾아와야(취득)** 한다.

### 1) id로 취득 : `getElementById`

```javascript
const $store = document.getElementById('store');
console.log($store);                       // <div id="store" class="area">냠냠분식 본점 ...</div>

$store.style.backgroundColor = 'yellow';   // 본점 div 배경이 노랗게
```

수업 HTML에는 `id="store"`인 div가 **두 개** 있다 (`냠냠분식 2호점 (id 중복!)`). 결과는 **첫 번째 요소 하나만** 반환되고 2호점은 노랗게 바뀌지 않는다.

> ⚠️ **id는 문서 안에서 유일해야 한다.** 중복돼도 브라우저가 에러를 내지 않아서 버그를 찾기 어렵다. 여러 요소를 묶으려면 id가 아니라 **class**를 쓴다. 해당 id가 없으면 `null`을 반환한다.

> 💡 **`$` 접두사**: `$store`처럼 변수 이름 앞에 `$`를 붙이는 것은 문법이 아니라 **"이 변수에는 DOM 요소가 들어 있다"** 는 표시를 위한 관례다. jQuery의 `$`와는 관계없다.

### 2) 태그 이름으로 취득 : `getElementsByTagName`

```javascript
const $li = document.getElementsByTagName('li');
console.log($li);          // HTMLCollection(16) [li, li, li, ...]  ← 문서 전체의 li

const $snack = document.getElementById('snack');
const $snackLiList = $snack.getElementsByTagName('li');   // ul#snack 안의 li만
console.log($snackLiList); // HTMLCollection(3) [li, li, li]
```

`document`에서 호출하면 문서 전체를, **특정 요소에서 호출하면 그 요소의 자손 중에서만** 찾는다. 메서드 이름이 `Element`**s**로 복수형이고, 결과는 **`HTMLCollection`** 이다.

### 3) 배열이 아닌 "유사 배열" → `Array.from`

```javascript
// $snackLiList.forEach(...)   // ❌ TypeError: forEach is not a function

const liList = Array.from($snackLiList);          // 진짜 배열로 변환
liList.forEach( li => li.style.color = 'red' );   // 떡볶이 · 순대 · 튀김이 빨간 글씨로
```

`HTMLCollection`은 `length`와 인덱스(`[0]`)가 있어 배열처럼 보이지만 **배열이 아니다(유사 배열 객체)**. 01편의 `forEach` · `map` · `filter`를 쓰려면 `Array.from()`이나 스프레드 `[...$snackLiList]`로 변환해야 한다.

### 4) class로 취득 : `getElementsByClassName`

```javascript
const $menus = document.getElementsByClassName('menu');
console.log($menus);   // HTMLCollection(6) [li.menu.coffee, li.menu.milk, ...]
```

`class="menu coffee"`처럼 클래스가 여러 개인 요소도 그중 하나가 `menu`면 포함된다. 공백으로 구분해 `getElementsByClassName('menu cake')`처럼 쓰면 **둘 다 가진** 요소만 찾는다.

### 5) CSS 선택자로 취득 : `querySelector` / `querySelectorAll` (권장)

```javascript
const $box = document.querySelector(".box");      // class="box" 중 첫 번째 하나
$box.style.backgroundColor = 'green';              // "오늘의 추천 메뉴" 박스만 초록색

const $boxes = document.querySelectorAll(".box");  // class="box" 모두 → NodeList
$boxes.forEach(box => console.log(box.textContent.trim()));
// 오늘의 추천 메뉴
// 이번 주 인기 메뉴
```

CSS에서 쓰던 선택자를 **그대로** 쓸 수 있어서 가장 유연하다.

```javascript
document.querySelector('#list');               // id
document.querySelectorAll('#list > li.drink'); // ul#list의 자식 중 class="drink" → 콜라, 라떼
document.querySelectorAll('#soldout .menu');   // 품절 목록 안의 메뉴들
document.querySelector('input[name=query]');   // 속성 선택자 (03 폼 예제에서 사용)
document.querySelector('li:last-child');       // 가상 클래스
```

### 다섯 메서드 한눈에 비교

| 메서드 | 인자 | 반환 | 없으면 | 호출 가능한 곳 |
|---|---|---|---|---|
| `getElementById` | id 값 | 요소 **1개** | `null` | `document`만 |
| `getElementsByTagName` | 태그명 | `HTMLCollection` (**live**) | 빈 컬렉션 | `document`, 요소 |
| `getElementsByClassName` | class명 | `HTMLCollection` (**live**) | 빈 컬렉션 | `document`, 요소 |
| `querySelector` | CSS 선택자 | 첫 번째 요소 **1개** | `null` | `document`, 요소 |
| `querySelectorAll` | CSS 선택자 | `NodeList` (**static**) | 빈 NodeList | `document`, 요소 |

```mermaid
flowchart TD
    Q{"찾을 요소가<br/>몇 개인가?"} -->|"하나"| A{"id가 있나?"}
    Q -->|"여러 개"| M["querySelectorAll('선택자')<br/>→ NodeList (forEach 가능)"]
    A -->|"있음"| B["getElementById('id')<br/>가장 빠름"]
    A -->|"없음 / 복잡한 조건"| C["querySelector('선택자')"]
    M --> N["map/filter가 필요하면<br/>Array.from() 또는 [...list]"]
```

> 💡 **실무 규칙**: 요즘은 대부분 **`querySelector` / `querySelectorAll`** 로 통일한다. 선택자 하나로 id·class·태그·속성·계층을 모두 표현할 수 있기 때문이다. 수업 제목에 "(권장)"이 붙은 이유다.

### 추가로 알아두면 좋은 것 : HTMLCollection(live) vs NodeList(static)

| | `HTMLCollection` | `NodeList` (`querySelectorAll`) |
|---|---|---|
| 반환하는 메서드 | `getElementsByTagName`, `getElementsByClassName`, `children` | `querySelectorAll` (`childNodes`도 NodeList지만 live) |
| DOM이 바뀌면 | **자동으로 반영 (live)** | **취득 시점 그대로 (static)** |
| `forEach` | ❌ 없음 | ✅ 있음 |
| `map` · `filter` | ❌ | ❌ (둘 다 배열 변환 필요) |

live 컬렉션은 반복문 안에서 DOM을 바꿀 때 함정이 된다.

```javascript
// 품절 처리 : class="menu"를 "soldout-menu"로 바꾸고 싶다
const $live = document.getElementsByClassName('menu');   // 6개
for (let i = 0; i < $live.length; i++) {
    $live[i].className = 'soldout-menu';
}
// ⚠️ 절반만 바뀐다! className을 바꾸는 순간 그 요소가 $live에서 즉시 빠져서
//    length가 줄고 인덱스가 하나씩 당겨지기 때문

const $static = document.querySelectorAll('.menu');      // 6개, 고정
$static.forEach(el => el.className = 'soldout-menu');    // ✅ 6개 모두 바뀐다
```

```mermaid
flowchart LR
    subgraph LIVE["HTMLCollection (live)"]
        direction TB
        L1["i=0 : [커피,우유,콜라,...] 커피 변경"] --> L2["i=1 : [우유,콜라,...] 콜라 변경<br/>우유는 건너뜀"]
    end
    subgraph STATIC["NodeList (static)"]
        direction TB
        S1["i=0 : 커피 변경"] --> S2["i=1 : 우유 변경"] --> S3["... 6개 모두"]
    end
```

---

## 3. DOM 조작 — 스타일, 텍스트, 클래스 바꾸기

요소를 취득했으면 프로퍼티를 바꿔 화면을 바꾼다. 수업 코드에서 쓴 것과 함께 자주 쓰는 것을 정리한다.

```javascript
const $notice = document.querySelector('#notice');

// 1) 인라인 스타일 : CSS 속성명을 카멜 케이스로 (background-color → backgroundColor)
$notice.style.backgroundColor = 'yellow';
$notice.style.fontWeight = 'bold';

// 2) 텍스트 읽기/쓰기
console.log($notice.textContent);           // 오늘의 공지 : 떡볶이 1+1
$notice.textContent = '오늘의 공지 : 순대 반값';

// 3) class 조작 (CSS에 미리 만들어 둔 스타일을 붙였다 뗐다)
$notice.classList.add('highlight');
$notice.classList.remove('highlight');
$notice.classList.toggle('lightgray');      // 있으면 제거, 없으면 추가 (03 폼 예제에서 사용)
$notice.classList.contains('lightgray');    // true / false

// 4) 요소 만들어 붙이기 / 지우기
const $li = document.createElement('li');
$li.textContent = '어묵';
document.querySelector('#snack').append($li);   // 목록 끝에 '어묵' 추가
$li.remove();                                    // 다시 제거
```

> 💡 **`style` 직접 수정보다 `classList`**: 스타일을 JavaScript에 하드코딩하면 디자인 변경 때 JS까지 고쳐야 한다. CSS에 `.soldout { color: gray; text-decoration: line-through; }`를 만들어 두고 JS는 **클래스만 붙였다 떼는** 방식이 역할 분리에 좋다.

### 추가로 알아두면 좋은 것 : `textContent` vs `innerHTML` (보안)

| | `textContent` | `innerHTML` |
|---|---|---|
| 읽을 때 | 태그를 뺀 **글자만** | 태그가 포함된 **HTML 문자열** |
| 쓸 때 | 문자열을 **글자 그대로** 표시 | 문자열을 **HTML로 해석**해 요소를 만든다 |
| 사용자 입력을 넣으면 | ✅ 안전 | ⚠️ **XSS 위험** |

```javascript
const userInput = '<img src="x" onerror="alert(\'해킹!\')">';   // 사용자가 리뷰 칸에 입력한 값

$notice.textContent = userInput;   // ✅ 화면에 <img src="x" ...> 글자가 그대로 보일 뿐
$notice.innerHTML = userInput;     // ❌ img 태그가 만들어지고 onerror의 스크립트가 실행된다
```

> ⚠️ **XSS (Cross-Site Scripting)**: 공격자가 입력한 스크립트가 다른 사용자의 브라우저에서 실행되는 공격이다. 쿠키나 토큰을 훔칠 수 있다. **사용자 입력은 반드시 `textContent`로 넣는다.** HTML 구조가 필요하면 `createElement` + `textContent`로 조립한다. 백엔드에서 Thymeleaf가 `th:text`로 기본 이스케이프하는 것과 같은 원리다.

---

## 4. 이벤트 핸들러 — 3가지 등록 방식

**이벤트**는 브라우저에서 일어나는 일(클릭, 마우스 올림, 키 입력, 폼 제출…)이다. **이벤트 핸들러**는 이벤트가 발생했을 때 실행할 함수다.

수업 코드의 정의가 핵심을 잘 짚는다. 이벤트 핸들러는 **"이벤트가 발생했을 때 브라우저에 호출을 위임한 함수"** 다. 우리가 직접 호출하는 것이 아니라, 함수를 **브라우저에 맡겨 두면** 이벤트가 발생할 때 **브라우저가 대신 호출**한다.

```mermaid
sequenceDiagram
    participant JS as JavaScript 코드
    participant B as 브라우저
    participant U as 사용자
    JS->>B: addEventListener('click', handler)<br/>(핸들러 등록 = 호출을 위임)
    Note over JS: 코드는 여기서 끝나고 다음 줄로
    U->>B: 버튼 클릭
    B->>B: 이벤트 객체 생성
    B->>JS: handler(event) 호출
    JS-->>U: alert('결제 완료!')
```

> 💡 **Java와 비교**: Swing의 `button.addActionListener(e -> ...)`나 Spring의 `@EventListener`와 같은 **옵저버 패턴**이다. "일이 생기면 이 함수를 불러줘"라고 등록만 해 둔다.

### (1) 이벤트 핸들러 어트리뷰트 방식

HTML 태그에 `on` + 이벤트 타입 속성을 쓰고, 값으로 **함수 호출문**을 적는다.

```html
<button onclick="alert('주문 완료!'); console.log('주문 완료!');">주문하기</button>
<button onmouseover="recommend('김자바');">오늘의 추천 메뉴 (마우스를 올려보세요!)</button>

<script>
    function recommend(name) {
        alert(`${name}님, 오늘은 제육을 먹어봐요!`);
    }
</script>
```

> ⚠️ 값이 함수 **참조**(`recommend`)가 아니라 함수 **호출문**(`recommend('김자바')`)이다. 브라우저가 이 문자열을 본문으로 하는 함수를 만들어 두었다가 이벤트 때 실행하기 때문이다.

HTML과 JavaScript가 섞여 유지보수가 어렵기 때문에 **지금은 거의 쓰지 않는다**. 다만 React의 `onClick={handler}`처럼 겉모양이 비슷한 문법이 있으니 형태는 알아두자.

### (2) 이벤트 핸들러 프로퍼티 방식

요소 객체의 `on이벤트` **프로퍼티**에 함수를 할당한다.

```javascript
const $btnProp = document.getElementById('btn-prop');

$btnProp.onclick = function() {
    alert("프로퍼티 방식으로 이벤트 핸들러 등록!!");
};

// 같은 프로퍼티에 다시 할당 → 덮어쓰기!
$btnProp.onclick = () => alert("두번째 이벤트 핸들러 등록!!");
// 클릭하면 "두번째 이벤트 핸들러 등록!!"만 뜬다
```

프로퍼티는 값을 **하나만** 담을 수 있으니, 이벤트 하나에 핸들러도 **하나만** 등록된다. 다른 코드(다른 개발자, 라이브러리)가 같은 프로퍼티에 할당하면 내 핸들러가 조용히 사라진다.

### (3) `addEventListener` 메서드 방식 (권장)

```javascript
const $btnListener = document.getElementById('btn-listener');

// 1번째 인자 : 이벤트 타입 ('on' 없이 'click')
// 2번째 인자 : 이벤트 발생 시 호출될 함수 (참조)
$btnListener.addEventListener('click', function() {
    alert('결제 완료!');
});
$btnListener.addEventListener('click', function() {
    alert('2번째 addevent 동작!');
});
// 클릭하면 '결제 완료!' → '2번째 addevent 동작!' 순서로 둘 다 뜬다
```

같은 이벤트에 **여러 핸들러**를 등록할 수 있고, **등록한 순서대로** 호출된다.

### 세 방식 비교

| | 어트리뷰트 | 프로퍼티 | `addEventListener` |
|---|---|---|---|
| 작성 위치 | HTML (`onclick="..."`) | JS (`el.onclick = fn`) | JS (`el.addEventListener('click', fn)`) |
| 이벤트 타입 표기 | `on` + 타입 | `on` + 타입 | 타입만 (`'click'`) |
| 값 | 함수 **호출문** | 함수 **참조** | 함수 **참조** |
| 핸들러 여러 개 | ❌ | ❌ (덮어씀) | ✅ |
| 캡처링 단계 처리 | ❌ | ❌ | ✅ (옵션) |
| 제거 | 속성 제거 | `el.onclick = null` | `removeEventListener` |
| 권장 | ❌ | △ | ✅ |

### (4) 이벤트 핸들러 제거

```javascript
const $btnRemove = document.getElementById('btn-remove');

const handleMouseOver = () => alert('결제 버튼에 마우스 호버!');

$btnRemove.addEventListener('mouseover', handleMouseOver);     // 등록
$btnRemove.removeEventListener('mouseover', handleMouseOver);  // 제거
// 결과 : 마우스를 올려도 아무 일도 일어나지 않는다
```

> ⚠️ **제거하려면 등록할 때와 "같은 함수 참조"를 넘겨야 한다.** 그래서 핸들러를 `handleMouseOver`처럼 변수에 담아 두었다. 아래처럼 익명 함수로 등록하면 **제거할 방법이 없다**. 모양이 같아도 매번 새로 만들어진 다른 함수 객체이기 때문이다 (01편 7장의 "객체는 참조로 비교").
> ```javascript
> el.addEventListener('click', () => alert('hi'));
> el.removeEventListener('click', () => alert('hi'));   // ❌ 다른 함수라서 제거 안 됨
> ```

수업 주석처럼 실무에서는 "쿠폰을 한 번 받으면 더 이상 반응하지 않게" 같은 **조건부 제거**에 쓴다.

### 추가로 알아두면 좋은 것 : `addEventListener`의 3번째 인자 (옵션)

```javascript
// once : 한 번 실행되면 자동으로 제거 → 쿠폰 버튼에 딱 맞다
$btnRemove.addEventListener('click', () => alert('쿠폰 발급!'), { once: true });

// capture : 캡처링 단계에서 실행 (6장)
document.body.addEventListener('click', handler, { capture: true });

// passive : preventDefault()를 호출하지 않겠다고 약속 → 스크롤 성능 향상
window.addEventListener('scroll', onScroll, { passive: true });

// signal : AbortController로 여러 핸들러를 한 번에 제거 (03편에서 다시 등장)
const controller = new AbortController();
$btnListener.addEventListener('click', handler, { signal: controller.signal });
controller.abort();   // 이 signal로 등록한 핸들러가 모두 제거됨
```

---

## 5. 이벤트 객체 — 무슨 일이 일어났는지 담긴 객체

이벤트가 발생하면 브라우저는 **이벤트에 관한 정보를 담은 객체**(이벤트 객체)를 만들어 핸들러의 **첫 번째 인자**로 넘겨준다. 받는 매개변수 이름은 자유지만 관례적으로 `e`, `event`, `evt`를 쓴다.

```javascript
const $msg = document.querySelector('.message');

function showCoords(e) {
    console.log(e);   // PointerEvent {isTrusted: true, clientX: 312, clientY: 145, ...}
    $msg.textContent = `배달 위치 : ${e.clientX}, ${e.clientY}`;
}

document.onclick = showCoords;   // 문서 아무 곳이나 클릭하면 좌표 표시
```

어트리뷰트 방식에서는 `event`라는 **정해진 이름**으로 이벤트 객체를 넘겨야 한다.

```html
<div class="map" onmouseover="showMapCoords(event)">지도 영역 내부를 클릭해 보세요!</div>

<script>
    const $map = document.querySelector('.map');
    function showMapCoords(e) {
        $map.textContent = `지도 위치 : ${e.clientX}, ${e.clientY}`;
    }
</script>
```

> ⚠️ 수업 HTML의 지도 안내 문구는 "클릭해 보세요"지만 실제로는 `onmouseover`라서 **마우스를 올리는 순간** 좌표가 표시된다 (`mouseover`는 요소에 처음 들어갈 때 발생하므로 안에서 움직여도 갱신되지 않는다. 계속 따라가게 하려면 `mousemove`). 클릭에 반응하게 하려면 `onclick`으로 바꾼다.

### 자주 쓰는 이벤트 객체 프로퍼티

| 프로퍼티 / 메서드 | 의미 |
|---|---|
| `e.type` | 이벤트 타입 (`'click'`, `'input'` …) |
| `e.target` | 이벤트가 **실제로 발생한** 요소 (클릭한 바로 그 요소) |
| `e.currentTarget` | 핸들러가 **등록된** 요소 |
| `e.clientX` / `e.clientY` | 브라우저 **화면(뷰포트)** 기준 마우스 좌표 |
| `e.pageX` / `e.pageY` | **문서 전체** 기준 좌표 (스크롤 포함) |
| `e.key` | 키보드 이벤트에서 누른 키 (`'Enter'`, `'a'`) |
| `e.preventDefault()` | 브라우저 **기본 동작** 취소 (폼 전송, 링크 이동) |
| `e.stopPropagation()` | 이벤트 **전파** 중단 (6장) |

> 💡 **`target` vs `currentTarget`**: 수업 코드는 `document`에 핸들러를 달았다. 버튼을 클릭하면 `e.target`은 **버튼**, `e.currentTarget`은 **document**다. 이 차이가 6장 "이벤트 위임"의 핵심이다.

---

## 6. 이벤트 핸들러 내부의 `this`

01편 4장에서 `this`는 **함수를 어떻게 호출했느냐**에 따라 달라진다고 했다. 이벤트 핸들러에서도 등록 방식에 따라 다르다.

### 어트리뷰트 방식 : 일반 함수 호출

```html
<button onclick="handleClick1()">떡볶이</button>
<button onclick="handleClick2(this)">순대</button>

<script>
    function handleClick1() {
        console.log('click1', this);   // click1 Window {...}  ← 전역 객체
    }
</script>
```

`handleClick1()`은 브라우저가 만든 함수 **안에서 일반 함수로 호출**된다. 일반 함수의 `this`는 **전역 객체 `window`** 다 (strict 모드라면 `undefined`).

버튼 요소를 쓰고 싶다면 어트리뷰트 값에서 `this`를 **인자로 넘긴다**. 어트리뷰트 값 자체는 버튼에 등록된 핸들러 본문이라서, 그 위치의 `this`는 **버튼**이다.

```javascript
// ⚠️ 수업 코드 : 매개변수 없이 btn을 출력 → ReferenceError: btn is not defined
// function handleClick2() { console.log('click2', btn); }

// ✅ 넘겨준 this를 매개변수로 받아야 한다
function handleClick2(btn) {
    console.log('click2', btn);   // click2 <button onclick="handleClick2(this)">순대</button>
}
```

### 프로퍼티 · `addEventListener` 방식 : `this` = `currentTarget`

수업 HTML에는 김밥·라면(`#btn1`, `#btn2`), 튀김·어묵(`#btn3`, `#btn4`) 버튼만 있고 스크립트가 비어 있어 아래 코드로 보충한다.

```javascript
const $btn1 = document.getElementById('btn1');
const $btn2 = document.getElementById('btn2');

$btn1.onclick = function(e) {
    console.log(this);                     // <button id="btn1">김밥</button>
    console.log(this === e.currentTarget); // true
};

$btn2.addEventListener('click', function(e) {
    console.log(this);                     // <button id="btn2">라면</button>
    this.disabled = true;                  // 한 번 누르면 비활성화
});
```

브라우저가 핸들러를 **요소의 메서드처럼** 호출하므로 `this`는 **핸들러가 등록된 요소**(= `e.currentTarget`)다.

### 화살표 함수 : 자기 `this`가 없다

```javascript
const $btn3 = document.getElementById('btn3');
const $btn4 = document.getElementById('btn4');

$btn3.onclick = () => console.log(this);                  // Window {...}
$btn4.addEventListener('click', (e) => {
    console.log(this);                                    // Window {...}
    console.log(e.currentTarget);                         // <button id="btn4">어묵</button> ✅
});
```

01편에서 본 대로 화살표 함수는 **바깥 스코프의 `this`** 를 쓴다. 여기서 바깥은 전역이므로 `window`다.

| 등록 방식 | 핸들러 안의 `this` | 요소에 접근하려면 |
|---|---|---|
| 어트리뷰트 `onclick="f()"` | `window` (일반 함수 호출) | `onclick="f(this)"`로 넘기기 |
| 프로퍼티 `el.onclick = function(){}` | **요소** (`currentTarget`) | `this` 또는 `e.currentTarget` |
| `addEventListener(…, function(){})` | **요소** (`currentTarget`) | `this` 또는 `e.currentTarget` |
| 화살표 함수 `() => {}` | 바깥 `this` (여기선 `window`) | **`e.currentTarget`** |

> 💡 **실무 팁**: 화살표 함수를 핸들러로 많이 쓰기 때문에 `this`에 기대지 말고 **`e.currentTarget` / `e.target`을 쓰는 습관**을 들이면 헷갈릴 일이 없다. 수업의 03 폼 예제도 `e.target`을 쓴다.

---

## 7. 이벤트 전파 — 캡처링, 타깃, 버블링

수업 02 예제에서 버튼을 클릭해도 `document.onclick`의 좌표 표시가 동작한다. 클릭은 **버튼에서 일어났는데 document의 핸들러도 실행된 것**이다. 이벤트가 DOM 트리를 따라 **전파(propagation)** 되기 때문이다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 340" width="100%" role="img" aria-label="이벤트는 window에서 타깃 요소까지 내려가는 캡처링, 타깃 단계, 다시 window까지 올라가는 버블링 순서로 전파된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="js2-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3d6a9e"/></marker><marker id="js2-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b5523b"/></marker></defs><rect width="720" height="340" rx="12" fill="#fbf8f1"/><g fill="#fff" stroke="#8a8178"><rect x="200" y="30" width="320" height="30" rx="6"/><rect x="200" y="70" width="320" height="30" rx="6"/><rect x="200" y="110" width="320" height="30" rx="6"/><rect x="200" y="150" width="320" height="30" rx="6"/><rect x="200" y="190" width="320" height="30" rx="6"/></g><rect x="200" y="230" width="320" height="34" rx="6" fill="#e3f1ee" stroke="#2f7f73" stroke-width="2"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="13" font-weight="700" fill="#2b2724" text-anchor="middle"><text x="360" y="50">window</text><text x="360" y="90">document</text><text x="360" y="130">html</text><text x="360" y="170">body</text><text x="360" y="210">ul#list</text><text x="360" y="252" fill="#2f7f73">li.drink (클릭!)</text></g><line x1="170" y1="40" x2="170" y2="244" stroke="#3d6a9e" stroke-width="2.5" marker-end="url(#js2-a1)"/><line x1="550" y1="244" x2="550" y2="40" stroke="#b5523b" stroke-width="2.5" marker-end="url(#js2-a2)"/><text x="95" y="130" text-anchor="middle" font-size="15" font-weight="700" fill="#3d6a9e">① 캡처링</text><text x="95" y="152" text-anchor="middle" font-size="12" fill="#2b2724">위 → 아래</text><text x="95" y="170" text-anchor="middle" font-size="11" fill="#6b625a">{ capture: true }</text><text x="625" y="130" text-anchor="middle" font-size="15" font-weight="700" fill="#b5523b">③ 버블링</text><text x="625" y="152" text-anchor="middle" font-size="12" fill="#2b2724">아래 → 위</text><text x="625" y="170" text-anchor="middle" font-size="11" fill="#6b625a">기본값</text><text x="360" y="292" text-anchor="middle" font-size="13" font-weight="700" fill="#2f7f73">② 타깃 단계 : 실제로 클릭된 요소 = event.target</text><text x="360" y="320" text-anchor="middle" font-size="11.5" fill="#6b625a">addEventListener는 기본적으로 ③ 버블링 단계에서 실행 · focus, blur 등은 버블링 안 됨</text></svg></div>

| 단계 | 방향 | 이 단계에서 실행되는 핸들러 |
|---|---|---|
| ① 캡처링 (capturing) | `window` → 타깃의 부모까지 **내려감** | `addEventListener(…, { capture: true })` |
| ② 타깃 (target) | 이벤트가 발생한 요소 | 그 요소에 등록된 핸들러 |
| ③ 버블링 (bubbling) | 타깃의 부모 → `window`까지 **올라감** | 프로퍼티 방식, 어트리뷰트 방식, `addEventListener` 기본값 |

```javascript
const $list = document.querySelector('#list');
const $cola = document.querySelector('#list > li');

document.addEventListener('click', () => console.log('3. document (버블링)'));
$list.addEventListener('click', () => console.log('2. ul#list (버블링)'));
$cola.addEventListener('click', () => console.log('1. li 콜라 (타깃)'));
document.addEventListener('click', () => console.log('0. document (캡처링)'), { capture: true });

// '콜라'를 클릭하면
// 0. document (캡처링)
// 1. li 콜라 (타깃)
// 2. ul#list (버블링)
// 3. document (버블링)
```

### `stopPropagation()` vs `preventDefault()`

이름이 비슷해서 자주 헷갈리지만 **완전히 다른 일**을 한다.

| | `e.stopPropagation()` | `e.preventDefault()` |
|---|---|---|
| 막는 것 | 이벤트가 **다른 요소로 전파**되는 것 | 브라우저의 **기본 동작** |
| 예 | 모달 안 클릭이 바깥 "닫기" 핸들러까지 가지 않게 | `<form>` 전송, `<a>` 페이지 이동, 체크박스 체크 |
| 다른 쪽에 영향 | 기본 동작은 그대로 일어남 | 전파는 그대로 일어남 |

```javascript
$list.addEventListener('click', (e) => {
    e.stopPropagation();   // 여기서 멈춤 → document의 버블링 핸들러는 실행되지 않음
});
```

> ⚠️ `stopPropagation()`은 꼭 필요할 때만 쓴다. 상위에서 이벤트를 받아야 하는 다른 기능(분석 도구, 바깥 클릭으로 드롭다운 닫기 등)을 조용히 망가뜨린다.

### 추가로 알아두면 좋은 것 : 이벤트 위임 (Event Delegation)

메뉴가 100개라면 `li`마다 핸들러를 100개 달아야 할까? 버블링 덕분에 **부모 하나에만** 달면 된다.

```javascript
// ❌ li마다 핸들러 등록 : 개수만큼 함수 등록, 나중에 추가된 li에는 동작 안 함
document.querySelectorAll('#list > li').forEach(li => {
    li.addEventListener('click', () => console.log(li.textContent));
});

// ✅ 이벤트 위임 : 부모 ul에 하나만 등록하고 e.target으로 누가 클릭됐는지 확인
document.querySelector('#list').addEventListener('click', (e) => {
    const $li = e.target.closest('li');   // 클릭한 요소에서 가장 가까운 li 조상(자기 자신 포함)
    if (!$li) return;                     // ul의 빈 공간 클릭은 무시

    if ($li.classList.contains('drink')) {
        console.log(`음료 선택 : ${$li.textContent}`);
    } else {
        console.log(`음식 선택 : ${$li.textContent}`);
    }
});

// 나중에 추가한 메뉴도 별도 등록 없이 자동으로 동작한다
const $new = document.createElement('li');
$new.className = 'food';
$new.textContent = '떡볶이';
document.querySelector('#list').append($new);
```

```mermaid
flowchart BT
    L1["li.drink 콜라"] -->|"버블링"| U["ul#list<br/>핸들러 1개<br/>e.target으로 구분"]
    L2["li.drink 라떼"] -->|"버블링"| U
    L3["li.food 김밥"] -->|"버블링"| U
    L4["li.food 라면"] -->|"버블링"| U
    L5["li.food 떡볶이<br/>(나중에 추가)"] -.->|"버블링"| U
```

| | 요소마다 등록 | 이벤트 위임 |
|---|---|---|
| 핸들러 수 | 요소 개수만큼 | **1개** |
| 동적으로 추가된 요소 | 따로 등록해야 함 | **자동 적용** |
| 클릭된 요소 구분 | 클로저로 기억 | `e.target` / `closest()` |

---

## 8. 폼 이벤트 — 주문서 다루기

### 1) 폼과 폼 요소 취득

폼은 `document.forms`와 `name` 속성으로 편하게 접근할 수 있다.

```javascript
console.log(document.forms);            // HTMLCollection(2) [form, form, orderForm: form, search: form]
console.log(document.forms.orderForm);  // name 속성 값으로
console.log(document.forms[0]);         // 인덱스로

const $form = document.forms.orderForm;
console.log($form.elements);            // HTMLFormControlsCollection : 폼 안의 입력 요소들
console.log($form.elements.username);   // <input type="text" name="username" ...>
```

### 2) 폼 요소 값 읽기 · 쓰기

| 요소 | 값 프로퍼티 |
|---|---|
| `input`(text), `textarea` | `.value` |
| `checkbox`, `radio` | `.checked` (true/false) |
| `select` | `.value` (선택된 option의 value), `.selectedIndex`, `.options` |

```javascript
// text input
const $username = $form.username;                          // $form.elements.username의 축약
console.log(`$form.username.value : ${$username.value}`);  // 김자바
$username.value = '김코틀린';

// radio : 같은 name을 가진 요소 묶음(RadioNodeList)
const $payment = $form.payment;
console.log(`$form.payment[1].checked : ${$payment[1].checked}`);   // false (현금)
$payment[1].checked = true;                                         // 현금 선택
console.log($payment.value);                                        // cash ← 선택된 값 바로 꺼내기

// select : 세 가지 방법 모두 "선택 변경"
const $menu = $form.menu;
console.log($menu.options);          // HTMLOptionsCollection(6) [option, option, ...]
$menu.options[2].selected = true;    // 튀김
$menu.selectedIndex = 3;             // 김밥
$menu.value = 'ramen';               // 라면 ← 마지막에 실행되므로 최종 선택은 라면

// textarea
const $request = $form.request;
console.log($request.value);         // 맵지 않게 해주세요!
$request.value = '단무지 많이 주세요!';
```

> ⚠️ `select.value`에는 화면에 보이는 글자("라면")가 아니라 **`<option value="ramen">`의 value**를 넣는다. 서버로 전송되는 값도 이 value다.

### 3) `focus` / `blur`

```javascript
// 주문자 칸에 들어가면 회색 배경, 나가면 원래대로
$username.onfocus = (e) => e.target.classList.toggle('lightgray');
$username.onblur  = (e) => e.target.classList.toggle('lightgray');
```

| 이벤트 | 발생 시점 | 버블링 |
|---|---|---|
| `focus` | 클릭이나 Tab으로 요소에 **들어올 때** | ❌ |
| `blur` | 다른 곳 클릭이나 Tab으로 **나갈 때** | ❌ |
| `focusin` | `focus`와 같음 | ✅ |
| `focusout` | `blur`와 같음 | ✅ |

### 4) `focusin` / `focusout` : 버블링되는 focus

```javascript
// 폼 하나에만 등록 → 폼 안의 어떤 입력 요소에 들어가도 노란 점선 테두리
$form.addEventListener('focusin',  (e) => e.target.classList.add('focused'));
$form.addEventListener('focusout', (e) => e.target.classList.remove('focused'));
```

`focus`는 버블링되지 않아서 `$form`에 걸어도 자식 input의 포커스를 받지 못한다. **`focusin`은 버블링되므로** 7장의 이벤트 위임을 폼에 그대로 적용할 수 있다. `e.target`이 실제로 포커스를 받은 입력 요소다.

### 5) `change` vs `input`

```javascript
$menu.addEventListener('change', () => alert('메뉴 변경!'));        // 다른 메뉴를 고르는 즉시
$request.addEventListener('change', () => alert('요청사항 변경!')); // 다 쓰고 밖을 클릭할 때

// 요청사항 글자 수 실시간 표시
$request.addEventListener('input', (e) => {
    let len = e.target.value.trim().length;
    $form.querySelector('span').textContent = len;   // "12/200자"
});
```

```mermaid
sequenceDiagram
    participant U as 사용자
    participant T as textarea (요청사항)
    U->>T: 맵 입력
    T-->>T: input 발생 (글자 수 1)
    U->>T: 게 입력
    T-->>T: input 발생 (글자 수 2)
    U->>T: 붙여넣기 (Ctrl+V)
    T-->>T: input 발생
    U->>T: 바깥 클릭 (포커스 잃음)
    T-->>T: blur 발생
    T-->>T: change 발생 (값이 바뀌었으므로)
```

| 이벤트 | 텍스트 입력 요소 | `select` · `checkbox` · `radio` |
|---|---|---|
| `input` | 값이 바뀔 **때마다** (키보드, 붙여넣기, 음성 입력 모두) | 선택이 바뀔 때마다 |
| `change` | 값이 바뀐 뒤 **포커스를 잃을 때** 한 번 | 선택이 바뀐 **직후** |

> 💡 **어떤 걸 쓸까**: 글자 수 세기, 실시간 검색어 자동완성처럼 **입력 중** 반응해야 하면 `input`, 메뉴 선택 확정처럼 **결과**에만 반응하면 `change`. 키보드 이벤트(`keydown`)는 붙여넣기·음성 입력을 놓치므로 값 변화 감지에는 `input`이 정답이다.

> ⚠️ **두 가지 함정**
> - 수업 예제에서 글자 수 `<span>`은 처음에 `0`으로 표시된다. textarea에 이미 글이 있어도 `input` 이벤트는 **사용자가 입력해야** 발생하기 때문이다. 시작할 때 한 번 직접 계산해 넣어야 한다.
> - 위의 `$request.value = '단무지 많이 주세요!'`처럼 **JavaScript로 값을 바꾸면 `input` · `change` 이벤트가 발생하지 않는다.** 이벤트는 사용자 동작에 대한 것이다.

### 6) `submit` : 전송 전에 검증하기

```html
<form method="GET" action="https://search.naver.com/search.naver" name="search">
    <input type="text" name="query" placeholder="검색할 메뉴를 입력하세요 (예: 강남 떡볶이)">
    <button type="submit">네이버에서 맛집 검색하기</button>
</form>
```

```javascript
const $searchForm = document.forms.search;

$searchForm.onsubmit = function() {
    let keyword = this.querySelector('input[name=query]').value;   // this = form

    if (!keyword) {
        alert('검색할 메뉴를 입력하지 않았습니다!');
        return false;   // 폼 전송 취소
    }
    // 아무것도 반환하지 않으면 → https://search.naver.com/search.naver?query=강남+떡볶이 로 이동
};
```

폼은 **submit 버튼 클릭** 또는 **입력 칸에서 Enter**로 전송된다. 두 경우 모두 `submit` 이벤트가 **폼 요소**에서 발생한다 (버튼의 click이 아니라). 그래서 검증 코드는 버튼이 아니라 폼에 단다.

```mermaid
flowchart TD
    A["submit 버튼 클릭<br/>또는 input에서 Enter"] --> B["form에서 submit 이벤트 발생"]
    B --> C{"keyword가<br/>비었나?"}
    C -->|"예"| D["alert 후<br/>return false / e.preventDefault()"]
    D --> E["전송 취소<br/>페이지 그대로"]
    C -->|"아니오"| F["기본 동작 진행"]
    F --> G["GET search.naver?query=...<br/>페이지 이동"]
```

> ⚠️ **`return false`는 프로퍼티(`onsubmit`)·어트리뷰트 방식에서만** 기본 동작을 취소한다. `addEventListener` 방식에서는 반환값이 무시되므로 **`e.preventDefault()`** 를 써야 한다 (수업 코드 주석 그대로).
> ```javascript
> $searchForm.addEventListener('submit', (e) => {
>     const keyword = e.currentTarget.query.value.trim();
>     if (!keyword) {
>         e.preventDefault();
>         alert('검색할 메뉴를 입력하지 않았습니다!');
>     }
> });
> ```

### 추가로 알아두면 좋은 것

```javascript
// 1) HTML 자체 검증 : JS 없이도 빈 값 전송을 막는다
// <input type="text" name="query" required minlength="2">

// 2) FormData : 폼 전체 값을 한 번에 꺼내기 (03편 fetch로 전송할 때 사용)
$form.addEventListener('submit', (e) => {
    e.preventDefault();                          // 페이지 이동 없이 JS로 직접 전송하려면
    const data = new FormData(e.currentTarget);
    console.log(Object.fromEntries(data));
    // { username: '김코틀린', payment: 'cash', menu: 'ramen', request: '단무지 많이 주세요!' }
});
```

> 💡 **프론트 검증은 사용자 편의, 백엔드 검증은 필수**: 개발자 도구로 JavaScript 검증은 얼마든지 우회할 수 있다. Module 2에서 배운 Spring의 `@Valid` 같은 서버 측 검증은 프론트 검증이 있어도 반드시 해야 한다.

---

## 9. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| DOM | 브라우저가 HTML을 파싱해 만든 **객체 트리**. 진입점은 `document` |
| `<script>` 위치 | DOM이 만들어진 뒤 실행되도록 `</body>` 직전 또는 `defer` |
| 요소 취득 | `getElementById`(1개) · `getElementsBy...`(live) · **`querySelector(All)`** (권장, static) |
| 컬렉션 | `HTMLCollection`은 live, `forEach` 없음. 배열 메서드는 `Array.from()` 변환 후 |
| DOM 조작 | `style`, `classList`(권장), 사용자 입력은 **`textContent`** (`innerHTML`은 XSS 위험) |
| 핸들러 등록 | 어트리뷰트(호출문) < 프로퍼티(1개만, 덮어씀) < **`addEventListener`** (여러 개, 옵션) |
| 핸들러 제거 | `removeEventListener`에 **같은 함수 참조** 전달. `{ once: true }`도 가능 |
| 이벤트 객체 | 핸들러 첫 번째 인자. `target`(발생 요소) vs `currentTarget`(등록 요소), `clientX/Y` |
| `this` | 프로퍼티·`addEventListener`의 일반 함수 → 요소, 어트리뷰트 호출·화살표 함수 → `window`. **`e.currentTarget` 권장** |
| 이벤트 전파 | 캡처링(↓) → 타깃 → **버블링(↑)**. 부모 하나에 등록하는 **이벤트 위임** |
| 막기 | `stopPropagation()` = 전파 중단, `preventDefault()` = 기본 동작 취소 |
| 폼 이벤트 | `focus`/`blur`(버블링 X) vs `focusin`/`focusout`, `input`(매번) vs `change`(확정 시), `submit` 검증 |

- **핵심 키워드** : DOM 트리, `document`, `querySelector`, `querySelectorAll`, `getElementById`, `HTMLCollection`, `NodeList`, live/static, `Array.from`, `textContent`, `innerHTML`, XSS, `classList`, 이벤트 핸들러, `addEventListener`, `removeEventListener`, 이벤트 객체, `target`/`currentTarget`, `this`, 캡처링, 버블링, 이벤트 위임, `stopPropagation`, `preventDefault`, `focusin`, `change`, `input`, `submit`
