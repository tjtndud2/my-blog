---
title: "[TypeScript] 01. TypeScript 기초 — 타입 주석, 유니온·인터섹션, 타입 별칭과 제네릭"
date: 2026-11-30
time: "09:01"
section: Study Notes
module: Module 3
categories: [TypeScript]
tags: [TypeScript, tsc, tsconfig, 타입추론, 튜플, readonly, any, unknown, never, 타입좁히기, 타입별칭, interface, 유니온, 인터섹션, 리터럴타입, 제네릭, 유틸리티타입, 구조적타이핑]
summary: "Java 개발자의 눈으로 보는 TypeScript 기초: tsc와 tsconfig, 타입 주석과 추론, any와 unknown, 함수 타입, type 별칭, 유니온·인터섹션, 제네릭, 그리고 구조적 타이핑과 타입 소거"
---

> **이번 글에서 다루는 것**
> 1. **TypeScript**란 무엇이고 왜 쓰는가 (동적 타입 vs 정적 타입)
> 2. 개발 환경: `tsc`, `tsconfig.json`, `tsx`
> 3. **기본 타입**: 타입 주석과 타입 추론, 배열, 튜플, 객체 타입(`?`, `readonly`)
> 4. **`any` vs `unknown`** (+ `never`)와 **타입 좁히기**
> 5. **함수 타입**: 매개변수·반환 타입, `void`
> 6. **타입 별칭** `type` (+ `interface`와 비교)
> 7. **유니온** `|` · **인터섹션** `&`, `null` 유니온, 리터럴 타입
> 8. **제네릭** (+ 제약 조건, 유틸리티 타입)
> 9. Java와 다른 두 가지: **구조적 타이핑**과 **타입 소거**
>
> JavaScript 기초에서 "동적 타입이라 실행해 봐야 타입 오류를 안다"는 단점을 확인했다. 이번에는 그 단점을 고친 TypeScript를 Java와 비교하며 익힌다. 다음 단계인 Next.js 예제도 모두 TypeScript로 작성된다.

**TypeScript 시리즈**: **01. TypeScript 기초**

```
01_typescript
├── package.json                    ← typescript, tsx, @types/node
├── tsconfig.json                   ← tsc 컴파일러 설정 (strict 등)
├── 00_intro
│   └── hello.ts                    ← JS 방식 vs TS 방식 : 왜 타입이 필요한가
├── 01_type
│   ├── 01_basic-type.ts            ← 타입 주석·추론, 배열, 튜플, 객체, any / unknown
│   └── 02_function-type.ts         ← 매개변수·반환 타입, void
├── 02_alias
│   └── 01_type-alias.ts            ← type 별칭 (Java의 DTO 역할)
├── 03_union-intersection
│   ├── 01_union.ts                 ← A | B, User | null
│   └── 02_intersection.ts          ← A & B
└── 04_generic
    └── 01_generic.ts               ← 제네릭 함수 <T>
```

---

## 1. TypeScript란? — JavaScript + 정적 타입

> **TypeScript** = JavaScript에 **타입 시스템**을 추가한 언어.
> 브라우저와 Node.js는 TypeScript를 직접 이해하지 못한다. 그래서 **tsc(TypeScript Compiler)** 가 TS를 JS로 **번역(컴파일)** 한 뒤 실행한다.

| | JavaScript | TypeScript | Java |
|---|---|---|---|
| 타입 방식 | **동적 타입** (값에 타입) | **정적 타입** (변수에 타입) | **정적 타입** |
| 타입 오류 발견 | 실행 시 (그 줄에 도달해야) | **컴파일 시** | **컴파일 시** |
| 실행 방법 | 엔진이 바로 실행 | `tsc`로 JS 변환 후 실행 | `javac`로 바이트코드 변환 후 JVM 실행 |
| 문법 | — | **JS 문법 + 타입 표기** (JS 코드는 그대로 유효한 TS) | 별도 언어 |

수업의 첫 예제는 같은 덧셈 함수를 두 방식으로 만든다.

```typescript
// JS 방식 : any = 타입 검사를 포기
function js(a: any, b: any) {
    return a + b;
}
console.log('js 방식의 문제 :', js(10, '20'));   // js 방식의 문제 : 1020  ← 덧셈이 아니라 문자열 연결!

// TS 방식 : 매개변수와 반환값의 타입을 적는다
// Java : public int ts(int a, int b) { return a + b; }
function ts(a: number, b: number): number {
    return a + b;
}

// console.log('ts 의 장점 :', ts(10, '20'));
// ❌ Argument of type 'string' is not assignable to parameter of type 'number'.
console.log('ts 의 장점 :', ts(10, 20));          // ts 의 장점 : 30
```

`js(10, '20')`은 **에러 없이 실행되고 틀린 값(`"1020"`)을 돌려준다.** 이런 버그가 가장 무섭다. `ts(10, '20')`은 **실행하기 전에** 에디터에 빨간 줄이 그어지고 컴파일이 실패한다.

```mermaid
flowchart LR
    subgraph JS["JavaScript"]
        direction LR
        J1["코드 작성"] --> J2["실행"] --> J3["10 + '20' = '1020'<br/>에러 없이 틀린 값"] --> J4["화면·DB에서<br/>뒤늦게 발견 😱"]
    end
    subgraph TS["TypeScript"]
        direction LR
        T1["코드 작성"] --> T2["tsc 타입 검사<br/>(에디터가 실시간으로)"] --> T3["❌ string은 number에<br/>할당할 수 없음"] --> T4["실행 전에 수정 ✅"]
    end
```

> 💡 **TS를 쓰는 이유 두 가지** (수업 정리)
> 1. **실행 전(컴파일 시점)에 오류를 잡는다.** Java 개발자에게 익숙한 안전망이다.
> 2. **협업할 때 코드의 문맥을 이해하기 쉽다.** 함수 시그니처만 보고도 "무엇을 넣고 무엇이 나오는지" 안다. 에디터 자동 완성도 타입 덕분에 정확해진다.

---

## 2. 개발 환경 — `tsc`, `tsconfig.json`, `tsx`

### package.json

```json
"devDependencies": {
    "@types/node": "^26.6.11",   // Node.js의 타입 정보 (console, process 등)
    "tsx": "^4.23.15",           // .ts 파일을 바로 실행해 주는 도구
    "typescript": "^7.0.2"       // tsc 컴파일러
}
```

> 💡 수업 프로젝트는 **TypeScript 7.x**를 쓴다. 7 버전부터 컴파일러가 Go 언어로 다시 작성되어 훨씬 빨라졌지만, 우리가 쓰는 **문법과 타입 규칙은 그대로**다.

> 💡 **`@types/...` 패키지**: JavaScript로 만든 라이브러리에 "타입 설명서"를 붙여 주는 패키지다. `@types/node`가 있어야 TS가 `console.log`, `process.env` 같은 Node.js API의 타입을 안다.

### tsconfig.json — 컴파일러 설정 파일

`npx tsc --init`으로 만들면 수많은 옵션이 생성된다. 수업에서는 꼭 필요한 것만 남겼다.

```json
{
  "compilerOptions": {
    "target": "es2022",          // 변환 결과 JS의 문법 버전
    "module": "nodenext",        // import / export 방식 (Node.js 기준)
    "moduleDetection": "force",  // 모든 파일을 독립된 모듈로 취급
    "rootDir": "./",             // .ts 원본 위치
    "outDir": "./dist",          // 변환된 .js가 생기는 위치
    "strict": true,              // 엄격한 타입 검사 (항상 켠다)
    "types": ["node"],           // @types/node 사용
    "skipLibCheck": true         // node_modules 안의 타입 파일 검사 생략 (속도)
  },
  "exclude": ["node_modules", "dist"]
}
```

| 옵션 | 의미 | Java로 치면 |
|---|---|---|
| `target` | 어떤 버전의 JS로 바꿀지 | `--release 17` (바이트코드 버전) |
| `outDir` | 결과 파일 위치 | `build/classes` |
| `strict` | `null` 체크, 암묵적 `any` 금지 등 엄격 모드 일괄 ON | 컴파일러 경고를 에러로 |
| `moduleDetection: force` | 파일마다 스코프 분리 | 클래스마다 별도 네임스페이스 |

> 💡 **`moduleDetection: "force"`가 필요한 이유**: `import`/`export`가 없는 `.ts` 파일은 기본적으로 **전역 스크립트**로 취급되어, 서로 다른 파일의 같은 이름 변수가 충돌한다. 수업 파일들은 `type User`를 `01_type-alias.ts`와 `01_union.ts`에 각각 선언하는데, 이 옵션 덕분에 충돌하지 않는다.

### 실행하는 두 가지 방법

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 300" width="100%" role="img" aria-label="TypeScript 소스는 tsc가 타입 검사 후 타입을 지워 JavaScript로 만들고, tsx는 타입 검사 없이 타입만 지우고 바로 실행한다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ts1-a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="300" rx="12" fill="#fbf8f1"/><g font-size="14" font-weight="700" text-anchor="middle"><text x="145" y="34" fill="#3d6a9e">① .ts 소스 (작성)</text><text x="360" y="34" fill="#b5523b">② tsc 컴파일러</text><text x="575" y="34" fill="#2f7f73">③ .js 결과 (실행)</text></g><rect x="20" y="50" width="250" height="120" rx="8" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.5"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#2b2724"><text x="34" y="76">let age<tspan fill="#3d6a9e" font-weight="700">: number</tspan> = 20;</text><text x="34" y="98">function ts(a<tspan fill="#3d6a9e" font-weight="700">: number</tspan>,</text><text x="34" y="116">     b<tspan fill="#3d6a9e" font-weight="700">: number</tspan>)<tspan fill="#3d6a9e" font-weight="700">: number</tspan> {</text><text x="34" y="134">  return a + b;</text><text x="34" y="152">}</text></g><line x1="270" y1="110" x2="297" y2="110" stroke="#3a3530" stroke-width="1.5" marker-end="url(#ts1-a1)"/><rect x="300" y="60" width="120" height="100" rx="8" fill="#f8e1dc" stroke="#b5523b" stroke-width="1.5"/><text x="360" y="90" text-anchor="middle" font-size="16" font-weight="700" fill="#b5523b" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">tsc</text><text x="360" y="116" text-anchor="middle" font-size="12" fill="#2b2724">❶ 타입 검사</text><text x="360" y="138" text-anchor="middle" font-size="12" fill="#2b2724">❷ 타입 지우기</text><line x1="420" y1="110" x2="447" y2="110" stroke="#3a3530" stroke-width="1.5" marker-end="url(#ts1-a1)"/><rect x="450" y="50" width="250" height="120" rx="8" fill="#e3f1ee" stroke="#2f7f73" stroke-width="1.5"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11.5" fill="#2b2724"><text x="464" y="76">let age = 20;</text><text x="464" y="98">function ts(a,</text><text x="464" y="116">     b) {</text><text x="464" y="134">  return a + b;</text><text x="464" y="152">}</text></g><text x="145" y="194" text-anchor="middle" font-size="11.5" fill="#b5523b">ts(10, '20') 은 여기서 컴파일 에러</text><text x="360" y="194" text-anchor="middle" font-size="11.5" fill="#2b2724">타입은 JS에 남지 않는다</text><text x="575" y="194" text-anchor="middle" font-size="11.5" fill="#6b625a" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">node dist/hello.js</text><line x1="20" y1="214" x2="700" y2="214" stroke="#d8d0c4" stroke-dasharray="4 4"/><rect x="20" y="228" width="680" height="58" rx="8" fill="#fff" stroke="#8a8178"/><text x="360" y="252" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2b2724">npx tsx hello.ts : 타입 검사 없이 타입만 지우고 곧바로 실행 (연습용으로 빠름)</text><text x="360" y="274" text-anchor="middle" font-size="11.5" fill="#6b625a">타입 오류까지 확인하려면 npx tsc (또는 결과 파일 없이 검사만 하는 npx tsc --noEmit)</text></svg></div>

| 명령 | 타입 검사 | .js 파일 생성 | 용도 |
|---|---|---|---|
| `npx tsc` | ✅ | ✅ `dist/` | 빌드 |
| `npx tsc --noEmit` | ✅ | ❌ | 타입 검사만 (Next.js 프로젝트의 `npm run typecheck`가 이것) |
| `npx tsx 파일.ts` | ❌ | ❌ (메모리에서 실행) | 빠른 실행·연습 |

> ⚠️ **`tsx`는 타입 오류가 있어도 그냥 실행한다.** 타입만 벗겨내고 돌리기 때문이다. 에디터의 빨간 줄이나 `tsc`로 확인하는 습관을 들이자.

> 💡 **의외의 사실**: `tsc`도 기본 설정에서는 타입 오류가 있어도 **JS 파일을 만들어 낸다**(오류는 출력함). 오류가 있으면 아예 만들지 않게 하려면 `"noEmitOnError": true`를 켠다. Java의 `javac`가 오류 시 `.class`를 만들지 않는 것과 다른 점이다.

---

## 3. 기본 타입 — 타입 주석과 타입 추론

```typescript
// 1. 타입 주석 (Type Annotation) : 변수명 뒤에 ": 타입"
let name: string = 'soo';

// 2. 타입 추론 (Type Inference) : 초기값을 보고 TS가 알아서 타입을 정한다
let age = 20;          // age: number 로 추론
// age = '스물';       // ❌ Type 'string' is not assignable to type 'number'.
```

| | Java | TypeScript |
|---|---|---|
| 타입 위치 | **앞** `String name = "soo";` | **뒤** `let name: string = 'soo';` |
| 타입 생략 | `var age = 20;` (Java 10+) | `let age = 20;` |
| 기본 타입 | `int`, `long`, `double`, `boolean`, `String` | `number`, `string`, `boolean`, `bigint`, `symbol`, `null`, `undefined` |

> 💡 **TS의 기본 타입은 소문자**다. `String`, `Number`(대문자)는 래퍼 객체 타입이라 쓰지 않는다. 숫자는 JS와 같이 **`number` 하나**(정수·실수 구분 없음).

> 💡 **실무 규칙: 추론되는 곳에는 굳이 타입을 쓰지 않는다.** `let age: number = 20`은 중복이다. 대신 **함수의 매개변수**는 추론이 안 되므로 반드시 적고, 객체 구조나 외부 데이터처럼 **의도를 드러내야 하는 곳**에 적는다.

### `const`와 `let`의 추론 차이 — 리터럴 타입 맛보기

```typescript
let a = 'hello';     // a: string        (나중에 다른 문자열로 바뀔 수 있으니까)
const b = 'hello';   // b: "hello"       (절대 안 바뀌니까, 값 자체가 타입)
```

`"hello"`처럼 **값 하나만 허용하는 타입**을 **리터럴 타입**이라고 한다. 7장에서 유니온과 합쳐 아주 유용하게 쓴다.

### 배열과 튜플

```typescript
// 배열 : 두 가지 표기
let scores: number[] = [10, 20, 30];          // 타입[]       ← 가장 많이 쓰는 형태
let scores2: Array<number> = [10, 20, 30];    // Array<타입>  ← 제네릭 형태 (Java의 List<Integer>)

// 튜플 : 길이와 각 위치의 타입이 고정된 배열
let person: [string, number] = ['soo', 20];
// person = [20, 'soo'];          // ❌ 순서가 다르면 에러
// person = ['soo', 20, true];    // ❌ 길이가 다르면 에러
```

| | 배열 `number[]` | 튜플 `[string, number]` |
|---|---|---|
| 길이 | 자유 | **고정** |
| 요소 타입 | 모두 같은 타입 | **위치마다** 정해진 타입 |
| 쓰임 | 목록 데이터 | 값 몇 개를 묶어 반환할 때 (예: React의 `const [count, setCount] = useState(0)`) |

> 💡 JavaScript 글에서 "배열에 아무 타입이나 섞을 수 있다"고 했는데, TS에서는 `number[]`에 문자열을 넣으면 에러다. 꼭 섞어야 한다면 `(string | number)[]`처럼 유니온(7장)을 쓴다.

### 객체 타입 — 선택 속성 `?`과 `readonly`

```typescript
let menu: {
    readonly id: number,     // 읽기 전용 : 함부로 수정 불가
    name: string,
    email?: string           // 선택 속성 : 있어도 되고 없어도 된다
} = { id: 1, name: 'soo' };  // email 없어도 OK

// menu.id = 2;          // ❌ Cannot assign to 'id' because it is a read-only property.
// menu.price = 2000;    // ❌ Property 'price' does not exist on type ...
```

| 표기 | 의미 | 실제 타입 | Java로 치면 |
|---|---|---|---|
| `name: string` | 필수 속성 | `string` | 필수 필드 |
| `email?: string` | **선택 속성** | `string \| undefined` | `Optional<String>`에 가까움 |
| `readonly id: number` | **읽기 전용** | `number` | `final` 필드 |

> ⚠️ **JS와 가장 크게 다른 점**: JS는 객체에 프로퍼티를 언제든 추가할 수 있었지만, TS는 **타입에 선언되지 않은 속성을 추가할 수 없다.** 객체의 "모양"이 타입으로 고정되기 때문이다. Java 클래스에 필드를 즉석에서 추가할 수 없는 것과 같다.

> ⚠️ **`readonly`는 컴파일 시점에만 존재한다.** tsc가 JS로 바꾸면 `readonly`는 사라지므로 실행 중에 진짜로 막아 주지는 않는다. 정말 런타임에도 막아야 하면 `Object.freeze()`를 쓴다. (9장 타입 소거 참고)

---

## 4. `any` vs `unknown` — 위험한 만능 vs 안전한 만능

둘 다 **모든 값을 담을 수 있다.** 차이는 **꺼내 쓸 때**다.

```typescript
// any : 타입 검사를 포기한다 → JS처럼 동작
let test: any = 'hi';
test = 20;
console.log(test.toUpperCase());
// 컴파일 OK, 실행하면 💥 TypeError: test.toUpperCase is not a function
// (20이라는 숫자에는 toUpperCase()가 없기 때문)

// unknown : 무엇이든 담을 수 있지만, 쓰기 전에 타입을 확인해야 한다 → "안전한 any"
let test2: unknown = 'hi';
test2 = 20;
// test2.toUpperCase();              // ❌ 컴파일 에러 : 'test2' is of type 'unknown'.

if (typeof test2 === 'string') {
    // 이 블록 안에서 test2는 string이 확실하다
    console.log(test2.toUpperCase()); // ✅
}
```

| | `any` | `unknown` |
|---|---|---|
| 아무 값이나 대입 | ✅ | ✅ |
| 바로 메서드 호출·속성 접근 | ✅ (검사 안 함 → **런타임 폭발 위험**) | ❌ (타입 확인 후에만) |
| 다른 타입 변수에 대입 | ✅ 아무 데나 | ❌ (`any`/`unknown`에만) |
| 쓰는 곳 | 가급적 **쓰지 않는다** (JS 코드 이전 중 임시로) | 외부 API 응답, `JSON.parse()` 결과 등 **타입을 미리 알 수 없는 값** |
| Java로 치면 | 컴파일 검사를 끈 상태 | `Object` (쓰려면 `instanceof` + 캐스팅) |

> 💡 **`any`는 전염된다.** `any` 값에서 꺼낸 속성도, 그걸로 계산한 값도 모두 `any`가 되어 타입 검사가 줄줄이 꺼진다. `strict` 모드에서는 타입을 적지 않은 매개변수가 암묵적으로 `any`가 되는 것(`noImplicitAny`)도 에러로 막아 준다.

### 타입 계층 — `unknown`이 꼭대기, `never`가 바닥

```mermaid
flowchart TB
    U["unknown<br/>모든 타입의 상위 타입 (Top)<br/>무엇이든 담을 수 있다"]
    U --> S["string"]
    U --> N["number"]
    U --> B["boolean"]
    U --> O["object<br/>(객체 · 배열 · 함수)"]
    U --> NU["null · undefined"]
    S --> L1["'hi' 같은<br/>리터럴 타입"]
    N --> L2["20 같은<br/>리터럴 타입"]
    L1 --> NV["never<br/>모든 타입의 하위 타입 (Bottom)<br/>어떤 값도 담을 수 없다"]
    L2 --> NV
    B --> NV
    O --> NV
    NU --> NV
    A["any<br/>⚠️ 계층 밖의 예외<br/>검사 자체를 끈다"]
```

### `never` — "절대 일어나지 않음"

```typescript
// 1) 항상 예외를 던져서 정상적으로 끝나지 않는 함수
function fail(message: string): never {
    throw new Error(message);
}

// 2) 모든 경우를 다 처리했는지 컴파일러에게 검사시키기
type Status = 'loading' | 'success' | 'error';

function label(s: Status): string {
    switch (s) {
        case 'loading': return '로딩 중';
        case 'success': return '성공';
        case 'error':   return '실패';
        default:
            const check: never = s;   // 케이스를 하나 빠뜨리면 여기서 컴파일 에러
            return check;
    }
}
```

> 💡 `never`는 Next.js 글에서 다시 만난다. `notFound()` 함수의 반환 타입이 `never`라서, `if (!post) notFound();` 다음 줄부터 TS는 `post`가 `undefined`가 아니라고 확신한다.

### 타입 좁히기 (Type Narrowing)

`unknown`이나 유니온 타입은 **조건문으로 범위를 좁혀야** 쓸 수 있다. TS는 `if`문을 읽고 그 블록 안의 타입을 자동으로 좁혀 준다.

```mermaid
flowchart LR
    V["value: unknown"] --> Q1{"typeof value<br/>=== 'string'"}
    Q1 -->|"예"| R1["string으로 좁혀짐<br/>toUpperCase() 가능"]
    Q1 -->|"아니오"| Q2{"typeof value<br/>=== 'number'"}
    Q2 -->|"예"| R2["number로 좁혀짐<br/>toFixed() 가능"]
    Q2 -->|"아니오"| R3["여전히 unknown<br/>사용 불가"]
```

| 좁히는 방법 | 예 | 좁혀지는 대상 |
|---|---|---|
| `typeof` | `typeof x === 'string'` | 원시 타입 |
| `=== null` / 참·거짓 검사 | `if (user === null) return;` / `if (user)` | `null` · `undefined` 제거 |
| `instanceof` | `if (e instanceof Error)` | 클래스 인스턴스 (Java와 같음) |
| `in` | `if ('school' in p)` | 특정 속성을 가진 객체 타입 |
| 리터럴 비교 | `if (res.status === 'success')` | 구별된 유니온 (7장) |

> 💡 **Java와 비교**: Java 16+의 `if (obj instanceof String s) { s.length(); }`(패턴 매칭)와 같은 개념이다. TS는 별도 변수 없이 **같은 변수의 타입 자체**가 블록 안에서 좁혀진다.

---

## 5. 함수 타입 — 매개변수와 반환 타입

```typescript
// function 함수명(매개변수: 타입): 반환타입 {}
function add(a: number, b: number): string {
    return "a + b 의 결과 : " + (a + b);
}
console.log(add(10, 20));   // a + b 의 결과 : 30

// 화살표 함수도 같은 위치에 적는다. 반환값이 없으면 void
const multiply = (a: number, b: number): void => console.log(a * b);
multiply(10, 20);           // 200
```

| | Java | TypeScript |
|---|---|---|
| 시그니처 | `public String add(int a, int b)` | `function add(a: number, b: number): string` |
| 반환값 없음 | `void` | `void` |
| 반환 타입 생략 | 불가 | 가능 (`return` 문을 보고 **추론**) |
| 오버로딩 | 같은 이름, 다른 매개변수로 여러 개 | 보통 선택 매개변수·유니온으로 해결 |

### 추가로 알아두면 좋은 것

```typescript
// 1) 선택 매개변수 ? 와 기본값 매개변수
function greet(name: string, title?: string) {        // title: string | undefined
    return title ? `${title} ${name}` : name;
}
function discount(price: number, rate = 0.1) {        // rate: number 로 추론
    return price * (1 - rate);
}

// 2) 함수 자체의 타입 (함수를 변수·매개변수로 받을 때)
type Calc = (a: number, b: number) => number;
const plus: Calc = (a, b) => a + b;                   // a, b 타입을 다시 안 써도 된다

// 3) 콜백 매개변수의 타입은 자동 추론된다
const prices = [4000, 5000];
prices.map(p => p * 0.9);                             // p: number (prices가 number[]라서)

// 4) 나머지 매개변수
function sum(...nums: number[]): number {
    return nums.reduce((acc, n) => acc + n, 0);
}
```

> 💡 2번의 `(a: number, b: number) => number`는 Java의 **함수형 인터페이스**(`BinaryOperator<Integer>`) 역할이다. 인터페이스를 따로 선언하지 않고 **모양만으로** 함수 타입을 표현한다. React에서 `onClick: () => void` 같은 props 타입으로 매일 쓴다.

---

## 6. 타입 별칭 `type` — 객체 구조에 이름 붙이기

객체 타입을 쓸 때마다 `{ id: number, name: string, ... }`를 반복하면, 같은 구조를 여러 곳에서 쓰거나 구조가 바뀔 때 **모든 곳을 찾아 고쳐야** 한다.

```typescript
type User = {
    id: number,
    name: string,
    age: number
};

const user1: User = { id: 1, name: 'soo', age: 20 };
const user2: User = { id: 2, name: 'joo', age: 21 };
```

수업 주석의 표현대로 **Java의 DTO 같은 역할**이다. 다만 클래스와 달리 **실행 코드가 없는 순수한 "모양 정의"** 다. `new User()`로 만들 수 없고, JS로 변환하면 흔적도 남지 않는다.

| Java DTO | TS `type` |
|---|---|
| `class UserDTO { Long id; String name; int age; }` | `type User = { id: number; name: string; age: number }` |
| `new UserDTO(...)`로 객체 생성 | 객체 리터럴 `{ ... }`를 바로 대입 |
| getter/setter, 생성자 | 없음 (데이터 모양만) |
| 실행 시에도 클래스로 존재 | **컴파일 후 사라짐** |

> 💡 **구분자**: 객체 타입 안에서 속성은 `,`(수업 코드)로도 `;`(Next.js 수업 코드)로도 구분할 수 있다. 둘 다 같은 의미다.

### `type` vs `interface`

TS에는 객체 모양을 정의하는 방법이 하나 더 있다.

```typescript
type UserT = { id: number; name: string };

interface UserI {
    id: number;
    name: string;
}

// 확장
type AdminT = UserT & { role: string };          // 인터섹션 (7장)
interface AdminI extends UserI { role: string }  // extends
```

| | `type` | `interface` |
|---|---|---|
| 객체 모양 정의 | ✅ | ✅ |
| 유니온·튜플·원시 타입 별칭 | ✅ `type Id = string \| number` | ❌ 객체 모양만 |
| 확장 | `&` | `extends` |
| 같은 이름으로 두 번 선언 | ❌ 에러 | ✅ 자동으로 **합쳐짐** (선언 병합) |
| 클래스가 `implements` | ✅ (객체 모양이면) | ✅ |

> 💡 **어느 것을 쓸까?** 둘 다 객체 모양에는 거의 똑같이 동작한다. 팀 규칙을 따르면 되고, 이번 수업과 Next.js 예제는 **`type`으로 통일**했다. 유니온 등 더 많은 곳에 쓸 수 있기 때문이다.

> ⚠️ **Java의 `interface`와 다르다.** Java 인터페이스는 클래스가 `implements` 해야 하는 **계약**이지만, TS의 `interface`는 클래스 없이 **객체 리터럴의 모양을 검사하는 데** 주로 쓴다.

---

## 7. 유니온 `|` · 인터섹션 `&`

### 유니온 — "A **또는** B"

```typescript
let id: string | number | boolean;
id = 1;          // ✅
id = 'user01';   // ✅
id = true;       // ✅
// id = null;    // ❌
```

### 가장 많이 쓰는 형태: `타입 | null`

**값이 없을 수도 있는 경우**를 타입으로 표현한다.

```typescript
type User = {
    id: number,
    name: string,
};

// 로그인 되어 있으면 이름 출력, 아니면 로그인 안내
function printUserName(user: User | null): void {
    // console.log(user.name);   // ❌ 'user' is possibly 'null'.
    if (user === null) {
        console.log('로그인 해주세요~');
        return;
    }
    // 여기부터 user는 User 타입으로 좁혀진다
    console.log(`${user.name} 님 환영합니다~`);
}

let loginUser: User | null = null;
printUserName(loginUser);                   // 로그인 해주세요~
printUserName({ id: 1, name: 'soo' });      // soo 님 환영합니다~
```

> 💡 **Java의 `NullPointerException`을 컴파일 시점에 막는다.** Java는 모든 참조 타입에 `null`이 몰래 들어갈 수 있지만, TS(`strict` 모드)는 `null`이 들어갈 수 있는 변수를 **타입에 명시**해야 하고, `null` 검사 없이 쓰면 컴파일 에러를 낸다. `Optional<User>`를 언어 차원에서 강제하는 셈이다.

```typescript
// null 다루기 단축 문법 (JS 문법이지만 TS와 함께 쓰면 타입도 좁혀진다)
const name = loginUser?.name;            // 옵셔널 체이닝 : null이면 undefined, 아니면 name
const display = loginUser?.name ?? '손님'; // 널 병합 : 왼쪽이 null/undefined면 오른쪽
```

> 💡 Next.js 수업의 Navbar에서 `const pathname = usePathname() ?? '';`가 바로 이 패턴이다. 반환 타입이 `string | null`이라 `null`이면 빈 문자열로 바꾼다.

### 리터럴 유니온 — Java `enum` 대신

```typescript
type Category = '분식' | '한식' | '사이드';

let c: Category = '분식';   // ✅
// c = '중식';              // ❌ Type '"중식"' is not assignable to type 'Category'.
```

허용할 **값의 목록**을 타입으로 만든다. Java의 `enum Category { 분식, 한식, 사이드 }`와 비슷한 역할을 하면서, 실제 값은 그냥 문자열이라 JSON과 주고받기 편하다.

```typescript
// 구별된 유니온 (Discriminated Union) : 공통 속성(status)으로 모양을 구분
type Result =
    | { status: 'success'; data: string[] }
    | { status: 'error'; message: string };

function render(r: Result) {
    if (r.status === 'success') {
        console.log(r.data.length);   // 여기서는 data가 있는 쪽으로 좁혀짐
    } else {
        console.log(r.message);       // 여기서는 message가 있는 쪽
    }
}
```

### 인터섹션 — "A **그리고** B"

여러 타입을 합쳐 **모든 속성을 전부 가진** 새 타입을 만든다.

```typescript
type Person = {
    name: string,
    age: number
};

type Student = {
    school: string,
    salary: number
};

type StudentPerson = Person & Student;

const sp: StudentPerson = {
    name: 'soo',
    age: 20,
    school: '을지대학교',
    salary: 300000
};   // 4개 속성 중 하나라도 빠지면 에러
```

```mermaid
flowchart LR
    subgraph UN["유니온 Person 또는 Student"]
        direction TB
        U1["Person 모양이거나"]
        U2["Student 모양이거나"]
        U3["둘 다 만족해도 OK"]
        U4["안전하게 쓸 수 있는 속성<br/>= 공통 속성뿐<br/>(좁힌 뒤에 각자 속성 사용)"]
    end
    subgraph IN["인터섹션 Person 그리고 Student"]
        direction TB
        I1["name · age<br/>school · salary<br/>전부 있어야 함"]
        I2["쓸 수 있는 속성<br/>= 4개 모두"]
    end
```

| | 유니온 `A \| B` | 인터섹션 `A & B` |
|---|---|---|
| 뜻 | A **또는** B | A **이면서 동시에** B |
| 대입할 수 있는 값 | 넓다 (둘 중 하나만 만족해도) | 좁다 (둘 다 만족해야) |
| 바로 쓸 수 있는 속성 | **공통 속성만** (나머지는 좁힌 뒤) | **모든 속성** |
| 대표 용도 | `User \| null`, 리터럴 목록, 응답 성공/실패 | 타입 조합·확장 (`interface extends` 대용) |
| Java로 치면 | sealed interface의 구현체 중 하나 | 여러 인터페이스를 동시에 구현한 클래스 |

> ⚠️ **헷갈리는 포인트**: "유니온 = 속성을 합친다"가 아니다. 이름은 "합집합"이지만 **값의 범위가 넓어지는 것**이라, 쓸 수 있는 속성은 오히려 **줄어든다**. 속성을 합치는 것은 **인터섹션**이다.

---

## 8. 제네릭 — 타입을 매개변수로

같은 로직을 여러 타입에 쓰고 싶을 때, **타입을 나중에 정하도록** 비워 두는 문법이다. Java 제네릭과 문법도 개념도 거의 같다.

```typescript
// function 함수명<T>(value: T): T {}
function test<T>(value: T): T {
    return value;
}

const num = test<number>(10);   // T를 명시 → T = number
const str = test('soo');        // T를 생략 → 전달 값을 보고 T = string 으로 추론
```

```typescript
type Member = {
    id: number,
    name: string
};

// Java의 List<MemberDTO>와 같은 의미
const memberList: Member[] = [
    { id: 1, name: 'soo' },
    { id: 2, name: 'joo' }
];

function getFirst<T>(list: T[]): T {
    return list[0];
}

console.log(getFirst<Member>(memberList));   // { id: 1, name: 'soo' }
```

```mermaid
flowchart LR
    D["function getFirst&lt;T&gt;<br/>(list: T[]): T"] --> C1["getFirst(memberList)"]
    D --> C2["getFirst([10, 20])"]
    D --> C3["getFirst(['a', 'b'])"]
    C1 --> R1["T = Member<br/>반환: Member"]
    C2 --> R2["T = number<br/>반환: number"]
    C3 --> R3["T = string<br/>반환: string"]
```

| | Java | TypeScript |
|---|---|---|
| 제네릭 메서드 | `public static <T> T getFirst(List<T> list)` | `function getFirst<T>(list: T[]): T` |
| 타입 위치 | 반환 타입 **앞** `<T>` | 함수 이름 **뒤** `<T>` |
| 호출 시 명시 | `Util.<Member>getFirst(list)` | `getFirst<Member>(list)` |
| 추론 | 대부분 추론 | 대부분 추론 |
| 기본형 | `List<Integer>` (박싱 필요) | `number[]` 그대로 |

> ⚠️ `getFirst([])`처럼 **빈 배열**을 넘기면 실제로는 `undefined`가 반환되지만 타입은 `T`라고 주장한다. 배열 인덱스 접근은 기본 설정에서 "항상 있다"고 가정하기 때문이다. 더 엄격하게 하려면 반환 타입을 `T | undefined`로 하거나 `noUncheckedIndexedAccess` 옵션을 켠다.

### 추가로 알아두면 좋은 것 — 제네릭 제약 `extends`

`T`에 아무 타입이나 오면 `T`의 속성을 쓸 수 없다. **"최소한 이런 모양이어야 한다"** 고 제약을 걸 수 있다.

```typescript
// T는 최소한 id: number 를 가져야 한다
function findById<T extends { id: number }>(list: T[], id: number): T | undefined {
    return list.find(item => item.id === id);   // item.id 사용 가능
}
findById(memberList, 2);         // ✅ Member에는 id가 있다
// findById(['a', 'b'], 1);      // ❌ string에는 id가 없다

// keyof : 객체 타입의 key 이름들을 유니온으로
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
    return obj[key];
}
getProp(memberList[0], 'name');  // string
// getProp(memberList[0], 'email');  // ❌ 'email'은 Member의 key가 아님
```

> 💡 Java의 `<T extends Comparable<T>>`와 같은 개념이다. 차이는 TS는 **"Comparable을 구현했는가"(이름)** 가 아니라 **"id 속성을 가졌는가"(모양)** 로 판단한다는 것 (9장 구조적 타이핑).

### 추가로 알아두면 좋은 것 — 유틸리티 타입

기존 타입을 **변형해서 새 타입을 만드는** 제네릭 타입들이 기본으로 들어 있다.

```typescript
type User = { id: number; name: string; age: number; email?: string };

type UserUpdate  = Partial<User>;               // 모든 속성을 선택(?)으로      → 수정 요청 DTO
type UserFull    = Required<User>;              // 모든 속성을 필수로
type UserView    = Readonly<User>;              // 모든 속성을 readonly로
type UserSummary = Pick<User, 'id' | 'name'>;   // 골라 담기 { id; name }        → 목록 응답 DTO
type UserCreate  = Omit<User, 'id'>;            // 빼고 담기 { name; age; email? } → 생성 요청 DTO
type Scores      = Record<string, number>;      // key가 string, value가 number인 객체 (Java의 Map<String, Integer>)

const scores: Scores = { kor: 90, eng: 85 };
```

| 유틸리티 타입 | 결과 | Spring 프로젝트에서 비슷한 상황 |
|---|---|---|
| `Partial<T>` | 모든 속성 선택 | PATCH 요청 DTO (일부 필드만 수정) |
| `Pick<T, K>` | 지정한 속성만 | 목록 조회용 요약 DTO |
| `Omit<T, K>` | 지정한 속성 제외 | id 없는 생성 요청 DTO |
| `Record<K, V>` | key·value 타입이 정해진 객체 | `Map<K, V>` |
| `Readonly<T>` | 모든 속성 읽기 전용 | 불변 객체 (record) |

> 💡 Java에서는 요청·응답마다 DTO 클래스를 **새로 작성**하지만, TS는 원본 타입 하나에서 `Pick`/`Omit`으로 **파생**시킨다. 원본이 바뀌면 파생 타입도 자동으로 따라 바뀐다. Next.js 수업의 서버 컴포넌트 예제에서도 `dependencies: Record<string, string>`이 등장한다.

---

## 9. Java와 다른 두 가지 — 구조적 타이핑과 타입 소거 ⭐

### 구조적 타이핑 (Structural Typing)

Java는 **이름**으로 타입을 구분하고(명목적 타이핑), TS는 **모양**으로 구분한다(구조적 타이핑).

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 290" width="100%" role="img" aria-label="Java는 이름이 다른 클래스끼리 대입할 수 없지만 TypeScript는 속성 구조가 같으면 대입할 수 있다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ts1-a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="290" rx="12" fill="#fbf8f1"/><text x="185" y="32" text-anchor="middle" font-size="14.5" font-weight="700" fill="#b5523b">Java : 명목적 타이핑 (이름 기준)</text><text x="535" y="32" text-anchor="middle" font-size="14.5" font-weight="700" fill="#2f7f73">TypeScript : 구조적 타이핑 (모양 기준)</text><line x1="360" y1="18" x2="360" y2="275" stroke="#d8d0c4" stroke-dasharray="4 4"/><rect x="30" y="50" width="310" height="104" rx="8" fill="#f8e1dc" stroke="#b5523b"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11" fill="#2b2724"><text x="44" y="74">class User   { Long id; String name; }</text><text x="44" y="94">class Member { Long id; String name; }</text><text x="44" y="120">Member m = new Member();</text><text x="44" y="140">User u = m;  <tspan fill="#b5523b" font-weight="700">// 컴파일 에러</tspan></text></g><line x1="185" y1="154" x2="185" y2="182" stroke="#3a3530" stroke-width="1.5" marker-end="url(#ts1-a2)"/><rect x="45" y="186" width="280" height="58" rx="8" fill="#fff" stroke="#b5523b" stroke-width="1.5"/><text x="185" y="210" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">❌ 이름이 다르면 다른 타입</text><text x="185" y="230" text-anchor="middle" font-size="11.5" fill="#6b625a">extends / implements 로 관계를 선언해야 함</text><rect x="380" y="50" width="310" height="104" rx="8" fill="#e3f1ee" stroke="#2f7f73"/><g font-family="'D2Coding','JetBrains Mono',Consolas,monospace" font-size="11" fill="#2b2724"><text x="394" y="74">type User = { id: number; name: string }</text><text x="394" y="94">type Member = { id: number; name: string }</text><text x="394" y="120">const m: Member = { id: 1, name: 'soo' };</text><text x="394" y="140">const u: User = m;  <tspan fill="#2f7f73" font-weight="700">// OK</tspan></text></g><line x1="535" y1="154" x2="535" y2="182" stroke="#3a3530" stroke-width="1.5" marker-end="url(#ts1-a2)"/><rect x="395" y="186" width="280" height="58" rx="8" fill="#fff" stroke="#2f7f73" stroke-width="1.5"/><text x="535" y="210" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">✅ 속성과 타입이 같으면 호환</text><text x="535" y="230" text-anchor="middle" font-size="11.5" fill="#6b625a">변수 대입 시 속성이 더 많아도 OK</text><text x="360" y="272" text-anchor="middle" font-size="11" fill="#6b625a">단, 객체 리터럴을 바로 대입할 때는 선언에 없는 속성이 있으면 에러 (초과 속성 검사)</text></svg></div>

```typescript
type Point = { x: number; y: number };
function printPoint(p: Point) { console.log(p.x, p.y); }

const p3d = { x: 1, y: 2, z: 3 };
printPoint(p3d);                     // ✅ x, y가 있으니 Point로 인정 (z는 무시)
// printPoint({ x: 1, y: 2, z: 3 }); // ❌ 리터럴을 바로 넘기면 "z는 Point에 없다" 오타 방지 검사
```

> 💡 **"오리처럼 걷고 오리처럼 울면 오리다"** (덕 타이핑의 정적 버전). 그래서 TS에서는 Java처럼 "이 클래스가 저 인터페이스를 구현했다"고 선언할 필요 없이, 필요한 속성만 맞으면 어디든 넘길 수 있다.

### 타입 소거 (Type Erasure)

TS의 **모든 타입 정보는 컴파일 후 사라진다.** 실행되는 것은 타입 없는 순수 JS다(2장 그림).

| | Java | TypeScript |
|---|---|---|
| 지워지는 것 | **제네릭** 타입 인자만 (`List<String>` → `List`) | **모든 타입** (`type`, `interface`, 타입 주석, 제네릭 전부) |
| 실행 중 타입 확인 | `obj instanceof User` 가능 (클래스는 남음) | `type`/`interface`로는 **불가**. `typeof`, `in`, 속성 검사로 직접 확인 |
| 결과 | 런타임에도 타입 안전장치 일부 존재 | **런타임 안전장치 없음** (컴파일 때가 전부) |

```typescript
type User = { id: number; name: string };

// if (data instanceof User) {}   // ❌ User는 값이 아니라 타입이라 실행 시점에 존재하지 않는다

const data: unknown = await res.json();   // 서버 응답은 실행 중에야 알 수 있다
const user = data as User;                // ⚠️ "믿어 줘" 선언일 뿐, 실제로 검사하지 않는다
```

> ⚠️ **`as` (타입 단언)는 Java의 캐스팅과 다르다.** Java 캐스팅은 실행 중 검사해서 틀리면 `ClassCastException`을 던지지만, TS의 `as`는 **컴파일러에게만 하는 말**이라 아무것도 검사하지 않는다. 외부에서 들어오는 데이터는 `unknown`으로 받고 직접 검사하거나, 실무에서는 Zod 같은 검증 라이브러리를 쓴다.

```mermaid
flowchart LR
    subgraph COMPILE["컴파일 시점 (tsc · 에디터)"]
        direction TB
        C1["type · interface"]
        C2["타입 주석 · 제네릭"]
        C3["readonly · ? · as"]
        C4["✅ 여기서 모든 검사가 끝난다"]
    end
    subgraph RUNTIME["실행 시점 (Node.js · 브라우저)"]
        direction TB
        R1["순수 JavaScript"]
        R2["typeof · instanceof(클래스) · in<br/>JS 문법으로만 확인 가능"]
    end
    COMPILE -->|"타입 전부 삭제"| RUNTIME
```

---

## 10. 한눈에 정리

| 주제 | 핵심 |
|---|---|
| TypeScript | JS + 정적 타입. `tsc`가 **타입 검사 후 타입을 지워** JS로 변환 |
| 개발 환경 | `tsconfig.json`(`strict: true` 필수), 빌드는 `tsc`, 빠른 실행은 `tsx`(타입 검사 X) |
| 타입 주석·추론 | `변수: 타입`, 초기값이 있으면 추론. 매개변수에는 꼭 적는다 |
| 배열·튜플 | `number[]` / `Array<number>`, 튜플 `[string, number]`는 길이·위치별 타입 고정 |
| 객체 타입 | 선언된 속성만 허용. `?` 선택 속성, `readonly` 읽기 전용(컴파일 시점에만) |
| `any` vs `unknown` | `any`는 검사 포기, `unknown`은 **좁힌 뒤에만** 사용. `never`는 도달 불가 |
| 타입 좁히기 | `typeof`, `=== null`, `instanceof`, `in`, 리터럴 비교로 블록 안 타입이 좁혀짐 |
| 함수 | `(a: number, b: number): string`, 반환 없음은 `void`, 함수 타입 `(a: number) => number` |
| 타입 별칭 | `type User = {...}` = DTO 같은 모양 정의. `interface`와 거의 같지만 유니온 등에도 사용 |
| 유니온·인터섹션 | `A \| B` 또는(값 범위 넓음, 공통 속성만), `A & B` 그리고(모든 속성). `User \| null`로 NPE 방지 |
| 리터럴 타입 | `'분식' \| '한식'`처럼 값 목록을 타입으로 (enum 대용) |
| 제네릭 | `function f<T>(v: T): T`, 제약 `T extends {...}`, 유틸리티 타입 `Partial` · `Pick` · `Omit` · `Record` |
| Java와 차이 | **구조적 타이핑**(모양이 같으면 호환), **타입 소거**(실행 시 타입 없음, `as`는 검사 안 함) |

- **핵심 키워드** : 정적 타입, `tsc`, `tsconfig.json`, `strict`, `tsx`, 타입 주석, 타입 추론, 튜플, 선택 속성 `?`, `readonly`, `any`, `unknown`, `never`, 타입 좁히기, `void`, 타입 별칭, `interface`, 유니온, 인터섹션, 리터럴 타입, 제네릭, `extends` 제약, `keyof`, 유틸리티 타입, 구조적 타이핑, 타입 소거
