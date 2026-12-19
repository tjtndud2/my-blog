---
title: "[Spring 이벤트·비동기] 02. @Async 비동기 처리 — 스레드 풀, CompletableFuture, 비동기 예외는 어디로 가는가"
date: 2026-12-18
time: "09:02"
section: Study Notes
module: Module 4
categories: [Spring, Spring Async]
tags: [Async, EnableAsync, 비동기, 스레드 풀, ThreadPoolTaskExecutor, CompletableFuture, join, exceptionally, AsyncUncaughtExceptionHandler, self-invocation, 프록시, TaskRejectedException, 가상 스레드, TaskDecorator]
summary: "@Async로 오래 걸리는 작업을 다른 스레드에 맡겨 응답 시간을 줄이는 방법. CompletableFuture로 병렬 실행 결과 모으기, 스레드 풀 core → queue → max → 거절 흐름, self-invocation 함정, 그리고 비동기의 가장 큰 약점인 '작업이 성공했는지 알 수 없다'는 문제와 예외를 잡는 구조까지"
---

> **이번 글에서 다루는 것**
> 1. **동기 vs 비동기**: 2초 걸리던 응답이 몇 ms가 되는 이유
> 2. **`@EnableAsync` + `@Async`**: 반환 타입은 `void` 또는 `CompletableFuture`
> 3. **`CompletableFuture`**: 이메일과 문자를 동시에 보내고 결과 모으기 (4초 → 2초)
> 4. **비동기 작업에서 가장 유의해야 할 점**: 일꾼에게 맡기면 일꾼을 감시할 수 없다
> 5. **비동기 예외는 어디로 가는가**: `void`는 로그로 사라지고, `CompletableFuture`는 직접 꺼내야 한다
> 6. **self-invocation**: 같은 클래스 안에서 부르면 `@Async`가 동작하지 않는다
> 7. **스레드 풀**: core → queue → max → 거절, 그리고 최신 **가상 스레드**
>
> 01편에서 이벤트로 **코드**와 **트랜잭션**을 떼어 냈다. 하지만 리스너는 여전히 요청 스레드에서 돌았다. 알림이 2초 걸리면 사용자도 2초를 기다린다. 이번에는 **스레드**를 떼어 낸다.

**Spring 이벤트·비동기 시리즈**: 01. 스프링 이벤트 → **02. @Async 비동기 처리** → 03. 외부 결제 연동과 재시도

```
module02-async/section01/basic
├── Section01Application   ← @EnableAsync
├── NotificationService    ← 2초 걸리는 알림 발송 (sync / @Async / CompletableFuture / 예외 / self-invocation)
└── NotificationController ← 각 요청이 "응답까지 걸린 시간"을 돌려준다
```

```yaml
# application.yaml : 로그에 스레드 이름이 보이게 + 스레드 풀을 일부러 작게
logging.pattern.console: "%d{HH:mm:ss.SSS} [%-15.15thread] %-30.30logger{0} : %msg%n"
spring:
  task:
    execution:
      thread-name-prefix: async-
      pool:
        core-size: 2
        queue-capacity: 10
        max-size: 4
```

---

## 1. 동기 vs 비동기 — 누가 그 일을 하는가

```java
public void sendSync(String to) {      // 요청 스레드가 직접 2초 동안 보낸다
    sleep(2000);
    log.info("[알림] {} 에게 발송 완료", to);
}

@Async
public void sendAsync(String to) {     // 다른 스레드(async-N)에 맡기고 바로 돌아간다
    sleep(2000);
    log.info("[알림] {} 에게 발송 완료", to);
}
```

| 요청 | 응답 | 콘솔 스레드 |
|---|---|---|
| `POST /notifications/sync` | **동기 : 응답까지 2003ms** | `[nio-8080-exec-1]` |
| `POST /notifications/async` | **비동기 : 응답까지 3ms** | `[async-1]` (2초 뒤 로그) |

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 240" width="100%" role="img" aria-label="동기 방식에서는 요청 스레드가 알림 발송 2초를 직접 처리한 뒤 응답하므로 사용자가 2초를 기다린다. 비동기 방식에서는 요청 스레드가 알림을 async-1 스레드에 맡기고 3ms 만에 응답하며, 알림 발송 2초는 async-1 스레드에서 따로 진행된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="as2-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="240" rx="12" fill="#fbf8f1"/><text x="24" y="30" font-size="14" font-weight="700" fill="#b5523b">동기 (sync)</text><text x="24" y="128" font-size="14" font-weight="700" fill="#2f7f73">비동기 (@Async)</text><g font-size="11.5" fill="#5a534c"><text x="24" y="62">nio-exec-1</text><text x="24" y="160">nio-exec-1</text><text x="24" y="200">async-1</text></g><rect x="120" y="46" width="40" height="26" rx="5" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="160" y="46" width="400" height="26" rx="5" fill="#f8e1dc" stroke="#b5523b"/><text x="360" y="64" text-anchor="middle" font-size="12" fill="#2b2724">알림 발송 (2초) — 사용자는 기다리는 중</text><rect x="560" y="46" width="40" height="26" rx="5" fill="#e2eaf5" stroke="#3d6a9e"/><text x="620" y="64" font-size="12" font-weight="700" fill="#b5523b">응답 2003ms</text><rect x="120" y="144" width="40" height="26" rx="5" fill="#e2eaf5" stroke="#3d6a9e"/><rect x="160" y="144" width="14" height="26" rx="3" fill="#e3f1ee" stroke="#2f7f73"/><text x="186" y="162" font-size="12" font-weight="700" fill="#2f7f73">응답 3ms ✓</text><rect x="174" y="184" width="400" height="26" rx="5" fill="#e3f1ee" stroke="#2f7f73"/><text x="374" y="202" text-anchor="middle" font-size="12" fill="#2b2724">알림 발송 (2초) — 사용자는 이미 다른 화면</text><path d="M167,170 L180,182" stroke="#3a3530" stroke-width="1.3" fill="none" marker-end="url(#as2-a)"/><text x="200" y="230" font-size="11" fill="#8a8178">요청 스레드는 "맡기기"만 하고 바로 돌아간다 · 실제 일은 스레드 풀의 다른 스레드가 한다</text><line x1="120" y1="92" x2="600" y2="92" stroke="#d8d0c4"/><text x="120" y="106" font-size="10" fill="#8a8178">0s</text><text x="350" y="106" font-size="10" fill="#8a8178">1s</text><text x="580" y="106" font-size="10" fill="#8a8178">2s</text></svg></div>

### `@Async`가 동작하는 원리 — 또 프록시다

```java
@SpringBootApplication
@EnableAsync   // @Async 가 붙은 메서드를 스레드 풀의 다른 스레드에서 실행하도록 기능을 켠다
public class Section01Application { ... }
```

```mermaid
sequenceDiagram
    participant C as Controller (nio-exec-1)
    participant P as NotificationService 프록시
    participant Pool as 스레드 풀
    participant T as NotificationService 진짜 객체 (async-1)
    C->>P: sendAsync("홍길동")
    P->>Pool: 작업 맡기기 (submit)
    P-->>C: 바로 return (void)
    Note over C: 응답 3ms
    Pool->>T: async-1 스레드에서 sendAsync 실행
    Note over T: 2초 후 발송 완료 로그
```

`@Transactional`과 똑같이, 스프링이 빈을 **프록시**로 감싸고 메서드 호출을 가로챈다. `@Transactional` 프록시가 "트랜잭션 시작 → 호출 → 커밋"을 했다면, `@Async` 프록시는 **"스레드 풀에 맡기고 즉시 반환"** 한다. 그래서 6장의 self-invocation 함정도 똑같이 생긴다.

### 반환 타입은 두 가지

| 반환 타입 | 의미 | 결과 · 예외 |
|---|---|---|
| `void` | "맡기고 잊기 (fire-and-forget)" | 결과를 받을 수 없다. **예외도 호출한 쪽에 오지 않는다** |
| `CompletableFuture<T>` | "결과는 나중에 이 상자에 담아 줄게" | 결과 · 예외를 나중에 꺼낼 수 있다 |

> 💡 `Future<T>`, `ListenableFuture`도 예전에 쓰였지만 `ListenableFuture`는 Spring 6에서 deprecated 되었다. 지금은 **`CompletableFuture`** 하나만 기억하면 된다.

---

## 2. `CompletableFuture` — 동시에 보내고 결과 모으기

이메일과 문자를 둘 다 보내고, **둘 다 끝나면** 결과를 모아 응답해야 한다면?

```java
@Async
public CompletableFuture<String> send(String channel, String to) {
    sleep(2000);
    return CompletableFuture.completedFuture(channel + " 발송 완료");
}
```

```java
@PostMapping("/parallel")
public String parallel(@RequestParam String to) {
    long start = System.currentTimeMillis();
    CompletableFuture<String> email = notificationService.send("이메일", to);  // 바로 반환 (async-1 에서 실행 중)
    CompletableFuture<String> sms   = notificationService.send("문자", to);    // 바로 반환 (async-2 에서 실행 중)

    String result = email.join() + ", " + sms.join();   // join() : 결과가 나올 때까지 기다린다
    return result + " : 응답까지 " + (System.currentTimeMillis() - start) + "ms";
}
// → "이메일 발송 완료, 문자 발송 완료 : 응답까지 2010ms"   (2초 + 2초 = 4초가 아니라 2초)
```

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 210" width="100%" role="img" aria-label="순서대로 보내면 이메일 2초 뒤에 문자 2초가 이어져 총 4초가 걸리고, @Async로 동시에 보내면 이메일은 async-1, 문자는 async-2에서 함께 실행되어 join까지 2초면 끝난다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><rect width="720" height="210" rx="12" fill="#fbf8f1"/><text x="24" y="34" font-size="13.5" font-weight="700" fill="#b5523b">순서대로 (동기)</text><text x="24" y="126" font-size="13.5" font-weight="700" fill="#2f7f73">동시에</text><text x="24" y="146" font-size="11" fill="#2f7f73">@Async + join</text><g stroke-width="1.3"><rect x="160" y="46" width="250" height="28" rx="6" fill="#f8e1dc" stroke="#b5523b"/><rect x="410" y="46" width="250" height="28" rx="6" fill="#f8e1dc" stroke="#b5523b"/><rect x="160" y="104" width="250" height="28" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><rect x="160" y="140" width="250" height="28" rx="6" fill="#e3f1ee" stroke="#2f7f73"/></g><g font-size="12" text-anchor="middle" fill="#2b2724"><text x="285" y="65">이메일 2초</text><text x="535" y="65">문자 2초</text><text x="285" y="123">이메일 2초 · async-1</text><text x="285" y="159">문자 2초 · async-2</text></g><g font-size="11" fill="#5a534c"><text x="130" y="65" text-anchor="end">nio-exec</text></g><text x="670" y="65" font-size="12.5" font-weight="700" fill="#b5523b">4초</text><line x1="410" y1="98" x2="410" y2="174" stroke="#2f7f73" stroke-dasharray="4 3"/><text x="420" y="142" font-size="12.5" font-weight="700" fill="#2f7f73">join() → 2초 ✓</text><line x1="160" y1="186" x2="660" y2="186" stroke="#d8d0c4"/><g font-size="10.5" fill="#8a8178" text-anchor="middle"><text x="160" y="200">0s</text><text x="285" y="200">1s</text><text x="410" y="200">2s</text><text x="535" y="200">3s</text><text x="660" y="200">4s</text></g></svg></div>

`CompletableFuture`는 "미래에 값이 채워질 상자"다. `join()`은 상자가 채워질 때까지 **현재 스레드를 멈추고 기다린다.** 두 작업을 먼저 모두 출발시키고 나서 `join()`을 해야 병렬 효과가 난다. `email.join()`을 `sms` 출발 전에 하면 다시 4초가 된다.

### 자주 쓰는 메서드

| 메서드 | 하는 일 | 비유 |
|---|---|---|
| `join()` / `get()` | 결과가 올 때까지 **기다림** (블로킹) | 택배 올 때까지 현관 앞에서 대기 |
| `thenApply(fn)` | 결과를 **변환** | 택배 오면 포장 뜯기 |
| `thenAccept(fn)` | 결과를 **소비** (반환 없음) | 택배 오면 정리 |
| `exceptionally(fn)` | **예외가 났을 때만** 실행, 대체값 반환 | 배송 사고 처리 |
| `handle((r, e) -> ...)` | 성공이든 실패든 실행 | 결과 확인 후 처리 |
| `allOf(f1, f2...)` | 모두 끝날 때까지 기다리는 Future | 주문 전체 도착 |
| `orTimeout(3, SECONDS)` | 시간 안에 안 오면 `TimeoutException` | 3일 지나면 배송 사고 처리 |

> 💡 03편에서 결제 결과를 반영할 때 `thenAccept`와 `exceptionally`를 실제로 쓴다. 이 콜백들은 **작업을 끝낸 스레드(async-N)** 에서 실행된다는 점도 기억하자. 요청 스레드는 이미 응답을 보내고 떠났다.

---

## 3. 비동기 작업에서 가장 유의해야 할 점

비동기는 일을 **여러 일꾼에게 나눠 맡기는** 기술이다. 요청 스레드(사장)는 일꾼(async 스레드)에게 일을 넘기고 바로 다음 손님을 받는다. 굉장히 좋은 기술처럼 보인다.

**그런데 일을 맡겼다는 것은, 그 일꾼이 일을 제대로 하는지 · 농땡이를 피우는지 · 도중에 쓰러졌는지 사장이 감시할 수 없다는 뜻이다.** 이것이 비동기에서 가장 유의해야 할 점이다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 260" width="100%" role="img" aria-label="요청 스레드인 사장이 세 일꾼 async-1, async-2, async-3에게 일을 맡기고 이미 응답을 보낸 뒤 떠났다. async-1은 성공했고, async-2는 예외로 쓰러졌고, async-3은 응답이 없어 끝났는지조차 모른다. 사장은 이 결과를 볼 수 없으므로 예외 처리와 재시도 정책이 필요하다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="as2-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="260" rx="12" fill="#fbf8f1"/><rect x="30" y="90" width="150" height="70" rx="10" fill="#e2eaf5" stroke="#3d6a9e" stroke-width="1.4"/><text x="105" y="118" text-anchor="middle" font-size="13" font-weight="700" fill="#2b2724">사장</text><text x="105" y="136" text-anchor="middle" font-size="11" fill="#5a534c">요청 스레드 nio-exec-1</text><text x="105" y="152" text-anchor="middle" font-size="11" fill="#3d6a9e">"맡겼다, 응답 보냄!"</text><g stroke-width="1.4"><rect x="300" y="30" width="170" height="50" rx="8" fill="#e3f1ee" stroke="#2f7f73"/><rect x="300" y="105" width="170" height="50" rx="8" fill="#f8e1dc" stroke="#b5523b"/><rect x="300" y="180" width="170" height="50" rx="8" fill="#fff" stroke="#8a8178" stroke-dasharray="5 4"/></g><g font-size="12" text-anchor="middle" fill="#2b2724"><text x="385" y="52" font-weight="700">일꾼 async-1</text><text x="385" y="70" font-size="11" fill="#2f7f73">✓ 성공</text><text x="385" y="127" font-weight="700">일꾼 async-2</text><text x="385" y="145" font-size="11" fill="#b5523b">💥 예외로 쓰러짐</text><text x="385" y="202" font-weight="700">일꾼 async-3</text><text x="385" y="220" font-size="11" fill="#8a8178">… 응답 없음 (진행 중? 죽음?)</text></g><g stroke="#3a3530" stroke-width="1.3" fill="none"><path d="M180,110 L298,58" marker-end="url(#as2-b)"/><path d="M180,125 L298,130" marker-end="url(#as2-b)"/><path d="M180,140 L298,203" marker-end="url(#as2-b)"/></g><rect x="510" y="70" width="185" height="120" rx="10" fill="#fff" stroke="#b5523b" stroke-width="1.4"/><text x="602" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="#b5523b">사장은 결과를 못 본다</text><text x="602" y="124" text-anchor="middle" font-size="12" fill="#2b2724">① 예외 처리</text><text x="602" y="144" text-anchor="middle" font-size="11" fill="#5a534c">실패를 어디에 기록할까</text><text x="602" y="168" text-anchor="middle" font-size="12" fill="#2b2724">② 재시도 정책</text><text x="602" y="184" text-anchor="middle" font-size="11" fill="#5a534c">언제 · 몇 번 다시 할까</text><g stroke="#8a8178" stroke-width="1.2" stroke-dasharray="3 3" fill="none"><path d="M470,130 L508,130"/></g></svg></div>

정리하면 이렇다.

> **비동기 작업은 작업의 성공 여부를 확실하게 알 수 없다는 것을 가장 유의해야 한다.**
> 따라서 비동기 작업을 설계할 때는 반드시 두 가지를 함께 고려한다.
> 1. **예외 처리**: 실패를 누가, 어디서 받아서, 어떻게 남길 것인가 (이번 글 4장)
> 2. **재시도 정책**: 일시적 실패라면 언제, 몇 번, 어떤 간격으로 다시 할 것인가 (03편)

---

## 4. 비동기 예외는 어디로 가는가

### `void` 비동기 메서드 — 요청은 성공, 예외는 로그 속으로

```java
@Async
public void sendWithError(String to) {
    sleep(500);
    throw new IllegalStateException(to + " 에게 알림 발송 실패");
}
```

```
POST /notifications/error → 200 "요청 성공 (예외는 콘솔 로그에만 남는다.)"

[async-1] SimpleAsyncUncaughtExceptionHandler : Unexpected exception occurred invoking async method:
          public void ...NotificationService.sendWithError(java.lang.String)
java.lang.IllegalStateException: 홍길동 에게 알림 발송 실패
```

호출한 쪽은 이미 반환했으니 예외를 받을 사람이 없다. 스프링의 기본 처리기(`SimpleAsyncUncaughtExceptionHandler`)가 **ERROR 로그 한 줄**만 남긴다. 아무도 로그를 보지 않으면 **"알림이 안 갔다"는 사실이 그대로 묻힌다.**

**해결: `AsyncUncaughtExceptionHandler`를 등록해서 실패를 기록한다.**

```java
@Configuration
@EnableAsync
public class AsyncConfig implements AsyncConfigurer {

    @Override
    public AsyncUncaughtExceptionHandler getAsyncUncaughtExceptionHandler() {
        return (ex, method, params) -> {
            log.error("[비동기 실패] {}({}) - {}", method.getName(), Arrays.toString(params), ex.getMessage());
            // 실패 테이블에 저장 → 재처리 대상, 또는 Slack 알림 등
        };
    }
}
```

### `CompletableFuture` 비동기 메서드 — 예외가 상자 안에 담긴다

`CompletableFuture`를 반환하는 메서드의 예외는 핸들러로 가지 않고 **Future 안에 담긴다.** 꺼내지 않으면 역시 조용히 사라진다.

```java
notificationService.send("이메일", to)
        .thenAccept(result -> log.info("성공 : {}", result))
        .exceptionally(e -> {                       // 예외가 났을 때만 실행
            log.error("발송 실패 : {}", e.getCause().getMessage());   // e 는 CompletionException 으로 감싸져 온다
            failureRepository.save(...);             // 상태를 남긴다
            return null;
        });
```

```mermaid
flowchart TB
    A["@Async 메서드에서 예외"] --> B{"반환 타입?"}
    B -->|"void"| C["AsyncUncaughtExceptionHandler<br/>(기본 : 로그 한 줄)"]
    B -->|"CompletableFuture"| D["Future 안에 담김"]
    D --> E{"exceptionally / handle /<br/>join() 으로 꺼냈나?"}
    E -->|"예"| F["✅ 처리 · 기록 가능"]
    E -->|"아니오"| G["❌ 아무도 모르게 사라짐"]
    C --> H["커스텀 핸들러로<br/>DB · 알림에 기록"]
```

### 면접 대비: "비동기 작업에서 예외를 어떤 응답 구조로 잡았나요?"

비동기에서 **가장 많이 받는 질문**이다. 핵심은 "사용자에게 이미 응답이 나간 뒤에 실패할 수 있다"는 점을 이해하고 있는지다. 이렇게 단계별로 답하면 좋다.

1. **응답 구조**: 오래 걸리는 작업은 즉시 결과를 주지 않고 **`202 Accepted` + 작업 ID**를 응답한다. 작업 상태는 DB에 `REQUESTED → COMPLETED / FAILED`처럼 **상태 값으로 남긴다.**
2. **결과 확인**: 클라이언트는 `GET /payments/{id}`로 상태를 조회(polling)하거나, 서버가 완료 시 알림(웹소켓 · 푸시 · 웹훅)을 보낸다.
3. **예외 수집**: `CompletableFuture`는 `exceptionally`/`handle`에서, `void`는 `AsyncUncaughtExceptionHandler`에서 실패를 잡아 **상태를 FAILED로 바꾸거나 실패 테이블에 기록**한다. 로그만 남기고 끝내지 않는다.
4. **복구**: 일시적 실패는 **재시도**(지수 백오프), 그래도 결과를 모르면 **스케줄러가 주기적으로 재확인**한다. (→ 03편에서 코드로)

---

## 5. self-invocation — 같은 클래스 안에서 부르면 `@Async`가 꺼진다

```java
public void sendTwice(String to) {
    sendAsync(to);    // = this.sendAsync(to) → 프록시를 거치지 않는다
    sendAsync(to);
}
// POST /notifications/self-invocation → "응답까지 4005ms", 콘솔은 [nio-8080-exec-1]
```

```mermaid
flowchart LR
    C["Controller"] -->|"sendTwice()"| P["프록시"]
    P -->|"그대로 위임"| T["진짜 객체"]
    T -->|"this.sendAsync() ×2<br/>프록시를 안 거침"| T
    style T fill:#f8e1dc,stroke:#b5523b
```

컨트롤러는 프록시의 `sendTwice()`를 불렀고, `sendTwice()`는 `@Async`가 없으니 프록시가 그냥 진짜 객체에 넘긴다. 진짜 객체 안에서 부른 `this.sendAsync()`는 **프록시를 거치지 않으므로** 요청 스레드에서 2초씩 두 번, 4초가 걸린다. Module 2 JPA에서 배운 **`@Transactional` self-invocation과 같은 이유**다.

**해결**: 비동기 메서드를 **다른 빈**으로 분리하고 그 빈을 주입받아 호출한다. (03편의 `PaymentGateway`가 별도 빈인 이유이기도 하다.)

### 그 밖의 `@Async` 규칙

- `private` 메서드에는 적용되지 않는다 (프록시가 가로챌 수 없다).
- 같은 메서드에 `@Transactional`을 붙이면 트랜잭션은 **async 스레드에서 새로 시작**된다. 호출한 쪽의 트랜잭션과는 무관하다.
- 호출한 스레드의 **ThreadLocal 값은 넘어가지 않는다.** `SecurityContext`(로그인 정보), MDC(로그 추적 ID), 트랜잭션, `RequestContextHolder` 모두 async 스레드에서는 비어 있다. 필요하면 `TaskDecorator`로 복사해 넘긴다.

```java
// 추가로 알아두면 좋은 것 : MDC(요청 추적 ID)를 async 스레드로 복사
@Bean
public TaskDecorator mdcTaskDecorator() {
    return runnable -> {
        Map<String, String> context = MDC.getCopyOfContextMap();   // 요청 스레드에서 복사
        return () -> {
            try {
                if (context != null) MDC.setContextMap(context);    // async 스레드에 붙이기
                runnable.run();
            } finally {
                MDC.clear();
            }
        };
    };
}
// Spring Boot 는 TaskDecorator 빈이 하나 있으면 자동 구성 executor 에 적용해 준다.
```

---

## 6. 스레드 풀 — 일꾼은 몇 명이고, 넘치면 어떻게 되나

`@Async`는 스레드를 매번 새로 만들지 않고 **스레드 풀**(Spring Boot가 만들어 주는 `ThreadPoolTaskExecutor`)에서 빌려 쓴다. 풀은 이 순서로 동작한다.

```mermaid
flowchart LR
    J["새 작업"] --> A{"실행 중 스레드가<br/>core(2)보다 적음?"}
    A -->|"예"| R1["새 스레드로 바로 실행"]
    A -->|"아니오"| B{"큐에 자리 있음?<br/>(capacity 10)"}
    B -->|"예"| Q["큐에서 대기"]
    B -->|"아니오"| C{"스레드가<br/>max(4)보다 적음?"}
    C -->|"예"| R2["스레드 추가해서 실행"]
    C -->|"아니오"| X["거절<br/>TaskRejectedException"]
    style X fill:#f8e1dc,stroke:#b5523b
```

> ⚠️ **헷갈리는 포인트: 큐가 꽉 찬 뒤에야 max까지 스레드를 늘린다.** "바쁘면 바로 스레드를 늘리겠지"가 아니다. 순서는 **core → 큐 → max → 거절**이다.

http 파일의 `bulk` 요청으로 확인한 결과다.

| 요청 | 계산 | 결과 |
|---|---|---|
| `bulk?count=10` | 2건 실행(core) + 8건 큐 대기 | 10건 접수 · 콘솔엔 `async-1`, `async-2`만 |
| `bulk?count=20` | 2건 실행 + 10건 큐(가득) + 2건 스레드 추가 실행(max 4) = 14건 | **14건 접수, 6건 거절** |

```java
for (int i = 1; i <= count; i++) {
    try {
        notificationService.sendAsync("수강생" + i);
    } catch (TaskRejectedException e) {   // 거절은 "맡기는 순간" 호출한 스레드에서 터진다
        rejected++;
    }
}
```

> ⚠️ **아무 설정도 안 하면 core 8개, 큐 무제한(`Integer.MAX_VALUE`)이다.** 큐가 끝없이 받아 주니 max는 의미가 없어지고, 스레드는 8개에서 늘지 않는다. 작업이 몰리면 큐에 수십만 건이 쌓여 **메모리 부족(OOM)** 이 나거나, 몇 분 전 요청이 그제서야 처리된다. 운영에서는 큐 크기를 꼭 정하자.

### 거절되면 어떻게 할까 (`RejectedExecutionHandler`)

| 정책 | 동작 |
|---|---|
| `AbortPolicy` (기본) | `TaskRejectedException` 발생 → 수업처럼 잡아서 처리 |
| `CallerRunsPolicy` | 맡긴 스레드(요청 스레드)가 직접 실행 → 자연스럽게 속도가 느려지며 과부하를 막음 |
| `DiscardPolicy` | 조용히 버림 (알림처럼 유실돼도 되는 작업만) |

### 추가로 알아두면 좋은 설정

```yaml
spring:
  task:
    execution:
      shutdown:
        await-termination: true          # 서버 종료 시 실행 중인 작업이 끝날 때까지 기다림
        await-termination-period: 30s    # 최대 30초
```

배포할 때마다 서버가 재시작된다. 기다리지 않으면 **큐에 쌓여 있던 작업은 그대로 사라진다.** 이것 역시 "비동기는 성공 여부를 확신할 수 없다"의 한 사례다.

### 최신화: 가상 스레드(Virtual Thread)

Java 21 + Spring Boot 3.2 이상(Boot 4 포함)에서 다음 한 줄을 켜면

```yaml
spring:
  threads:
    virtual:
      enabled: true
```

`@Async`가 쓰는 기본 executor가 **작업마다 가상 스레드를 하나씩 만드는 `SimpleAsyncTaskExecutor`** 로 바뀐다. 가상 스레드는 OS 스레드가 아니라 JVM이 관리하는 아주 가벼운 스레드라 수만 개를 만들어도 부담이 적다. `sleep`이나 외부 API 대기처럼 **기다리는 시간이 긴 작업(I/O 바운드)** 에 특히 유리하다.

| | 플랫폼 스레드 풀 (수업 설정) | 가상 스레드 |
|---|---|---|
| 스레드 수 | core · max로 제한 | 작업마다 새로 (사실상 무제한) |
| `pool.*` 설정 | 적용됨 | **무시됨** |
| 과부하 제어 | 큐 크기 · max · 거절 정책 | `spring.task.execution.simple.concurrency-limit`로 동시 실행 수 제한 |
| 잘 맞는 작업 | CPU 계산 | 외부 API 호출 · DB 대기 같은 I/O |

> 💡 가상 스레드를 켰다면 "스레드 풀이 과부하를 막아 주겠지"라는 가정이 사라진다. 외부 시스템이 느려지면 가상 스레드가 끝없이 생겨 **외부 시스템에 요청을 쏟아붓게** 될 수 있으니 동시 실행 수 제한을 함께 고민해야 한다. (03편의 재시도 간격 이야기와 이어진다.)

---

## 정리

```mermaid
flowchart TB
    A["오래 걸리는 작업"] --> B["@EnableAsync + @Async<br/>다른 빈의 public 메서드"]
    B --> C{"결과가 필요?"}
    C -->|"아니오"| D["void<br/>예외 → AsyncUncaughtExceptionHandler"]
    C -->|"예"| E["CompletableFuture<br/>thenAccept · exceptionally · join"]
    D --> F["실패를 상태 값 · 실패 테이블에 기록"]
    E --> F
    F --> G["재시도 · 재확인 → 03편"]
```

- `@Async`는 프록시가 작업을 **스레드 풀에 맡기고 즉시 반환**한다. 응답 시간이 2초 → 몇 ms.
- 여러 작업을 동시에 출발시키고 `CompletableFuture.join()`으로 모으면 **가장 긴 작업 시간**만 걸린다.
- **비동기 작업은 성공 여부를 확실하게 알 수 없다.** 그래서 **예외 처리**와 **재시도 정책**을 반드시 함께 설계한다.
- `void`의 예외는 로그 한 줄로 사라진다 → 커스텀 핸들러. `CompletableFuture`의 예외는 꺼내야 보인다 → `exceptionally`.
- self-invocation, `private`, ThreadLocal 미전파를 조심한다.
- 스레드 풀은 **core → 큐 → max → 거절**. 기본 큐는 무제한이니 운영에선 꼭 정한다. 가상 스레드를 쓰면 pool 설정은 무시된다.

### 면접에서 나올 만한 질문

**Q. 비동기 작업에서 가장 유의해야 할 점은?**
작업을 다른 스레드에 맡기는 순간 호출한 쪽은 그 작업이 성공했는지 알 수 없다는 점이다. 그래서 실패를 잡아 상태로 남기는 예외 처리와, 일시적 실패를 다시 시도하는 재시도 정책을 함께 설계해야 한다.

**Q. `@Async` 메서드가 비동기로 동작하지 않는 경우는?**
`@EnableAsync`가 없을 때, 같은 클래스 안에서 호출할 때(self-invocation), `private` 메서드일 때다. 모두 프록시를 거치지 않거나 프록시가 가로챌 수 없기 때문이다.

**Q. 스레드 풀 core 2, 큐 10, max 4일 때 작업 20개가 동시에 들어오면?**
2개는 core 스레드가 실행, 10개는 큐에서 대기, 큐가 가득 차면 스레드를 4개까지 늘려 2개 더 실행, 나머지 6개는 거절된다.
