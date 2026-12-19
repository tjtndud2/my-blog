---
title: "[Spring 이벤트·비동기] 03. 외부 결제 시스템 연동 — 202 Accepted, @Retryable 재시도 정책, 멱등성, @Scheduled 재확인"
date: 2026-12-18
time: "09:03"
section: Study Notes
module: Module 4
categories: [Spring, Spring Async]
tags: [외부 시스템 연동, PG, 결제, 202 Accepted, polling, CompletableFuture, Retryable, EnableResilientMethods, 지수 백오프, jitter, 멱등성, Idempotency Key, Scheduled, fixedDelay, ShedLock, 타임아웃, 서킷 브레이커, ConcurrencyLimit, Spring Framework 7]
summary: "우리가 통제할 수 없는 외부 결제 시스템이 느리거나 죽었을 때를 가정하고, 결제를 비동기로 빼서 202로 먼저 응답하는 구조. 재시도할 실패와 하지 않을 실패, Spring Framework 7의 @Retryable과 지수 백오프·jitter, 타임아웃은 '실패'가 아니라 '모름'이라 필요한 멱등성, 마지막 안전망 @Scheduled 재확인 스케줄러까지"
---

> **이번 글에서 다루는 것**
> 1. **우리 시스템 ↔ 결제 시스템**: 외부 시스템은 우리가 컨트롤할 수 없다
> 2. **section02 · 비동기 결제 흐름**: 결제 시작됨까지만 저장하고 `202 Accepted`, 결과는 polling
> 3. **재시도할 실패 vs 하지 않을 실패**: 타임아웃은 "실패"가 아니라 "결과를 모름"
> 4. **section03 · `@Retryable`**: Spring Framework 7 기본 재시도, **지수 백오프와 jitter**
> 5. **멱등성**: 재시도했더니 두 번 결제됐다? → 멱등 키
> 6. **`@Scheduled` 재확인 스케줄러**: 재시도를 다 써도, 서버가 꺼져도 마무리하는 마지막 안전망
> 7. 추가로 알아두면 좋은 것: 타임아웃 설정, 서킷 브레이커, `@ConcurrencyLimit`, 웹훅
>
> 02편의 결론은 **"비동기 작업은 성공 여부를 확실하게 알 수 없으니, 예외 처리와 재시도 정책을 함께 설계해야 한다"** 였다. 이번 글은 그 두 가지를 **결제**라는 가장 민감한 도메인에 적용한다. 이벤트 스토밍 보드의 Hot Spot, **"결제 시스템 응답이 늦거나 실패하면 수강은 어떻게 되나요?"** 에 대한 답이다.

**Spring 이벤트·비동기 시리즈**: 01. 스프링 이벤트 → 02. @Async 비동기 처리 → **03. 외부 결제 연동과 재시도**

```
module02-async
├── section02/flow     ← 결제 시스템(3초)을 비동기로 호출, 202 + polling
│   ├── PaymentController   ← start() → gateway.approve().thenAccept(finish)
│   ├── PaymentGateway      ← 가짜 외부 결제 시스템 (@Async, PUT /payment-gateway/fail-mode)
│   └── PaymentService      ← start(REQUESTED) / finish(COMPLETED · FAILED)
└── section03/retry    ← 재시도와 스케줄링
    ├── Section03Application ← @EnableAsync + @EnableScheduling + @EnableResilientMethods
    ├── PaymentGateway      ← @Async + @Retryable, 멱등 처리, timeout/reject 모드
    ├── PaymentController   ← .exceptionally() : 재시도 다 써도 REQUESTED 유지
    └── PaymentService      ← @Scheduled 결제 재확인
```

---

## 1. 우리 시스템과 결제 시스템 — 외부는 통제할 수 없다

결제는 우리가 직접 하지 않는다. 카드사와 연결된 **외부 결제 시스템(PG)** 에 요청(req)을 보내고 응답(res)을 받는다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 250" width="100%" role="img" aria-label="수강생이 우리 서비스에 결제를 요청하면 우리 서비스는 외부 결제 시스템에 승인 요청을 보내고 승인 응답을 받는다. 우리 서비스 영역은 우리가 통제할 수 있지만 외부 결제 시스템은 통제할 수 없어서, 시스템이 다운되거나 요청이 몰려 응답이 지연될 수 있다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="pr3-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="250" rx="12" fill="#fbf8f1"/><rect x="20" y="40" width="430" height="150" rx="12" fill="#e3f1ee" stroke="#2f7f73" stroke-dasharray="6 4"/><text x="235" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#2f7f73">우리가 통제할 수 있는 영역</text><rect x="470" y="40" width="230" height="150" rx="12" fill="#f8e1dc" stroke="#b5523b" stroke-dasharray="6 4"/><text x="585" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#b5523b">통제할 수 없는 영역</text><g stroke-width="1.4"><rect x="40" y="90" width="110" height="60" rx="10" fill="#fff" stroke="#8a8178"/><rect x="250" y="90" width="170" height="60" rx="10" fill="#fff" stroke="#2f7f73"/><rect x="500" y="90" width="170" height="60" rx="10" fill="#fff" stroke="#b5523b"/></g><g text-anchor="middle" fill="#2b2724"><text x="95" y="117" font-size="13" font-weight="700">수강생</text><text x="95" y="135" font-size="11" fill="#5a534c">브라우저</text><text x="335" y="117" font-size="13" font-weight="700">우리 서비스</text><text x="335" y="135" font-size="11" fill="#5a534c">결제 · 수강 · DB</text><text x="585" y="117" font-size="13" font-weight="700">결제 시스템 (PG)</text><text x="585" y="135" font-size="11" fill="#5a534c">카드사 연동</text></g><g stroke="#3a3530" stroke-width="1.4" fill="none"><path d="M150,110 L248,110" marker-end="url(#pr3-a)"/><path d="M248,132 L152,132" marker-end="url(#pr3-a)"/><path d="M420,110 L498,110" marker-end="url(#pr3-a)"/><path d="M498,132 L422,132" marker-end="url(#pr3-a)"/></g><g font-size="10.5" fill="#5a534c" text-anchor="middle"><text x="200" y="104">결제 req</text><text x="200" y="148">res</text><text x="459" y="104">승인 req</text><text x="459" y="148">승인 res</text></g><g font-size="12" fill="#b5523b"><text x="480" y="216">💥 가정 1. 결제 시스템이 다운되면?</text><text x="480" y="236">🐢 가정 2. 요청 과다로 응답이 지연되면?</text></g><text x="40" y="226" font-size="11.5" fill="#2f7f73">우리 서비스는 외부가 아파도</text><text x="40" y="242" font-size="11.5" fill="#2f7f73">계속 쓸 수 있어야 한다</text></svg></div>

이 구조에서 우리가 고민해야 할 문제는 하나다. **외부 시스템은 우리가 컨트롤할 수 없다.** 그러니 항상 최악을 가정한다.

| 가정 | 동기로 기다리면 | 우리의 대응 |
|---|---|---|
| **결제 시스템이 다운되면?** | 요청마다 예외 → 결제 버튼이 통째로 고장 | 일시적 장애면 **재시도**, 계속 죽어 있으면 상태를 남기고 **나중에 재확인** |
| **요청이 몰려 응답이 지연되면?** | 요청 스레드가 전부 응답을 기다리며 묶임 → **우리 서비스 전체가 멈춤** | **비동기로 빼서** 우리 서비스는 계속 쓸 수 있게 한다 |

두 번째 가정이 특히 무섭다. 결제 시스템이 3초씩 느려지면, 톰캣 요청 스레드(기본 200개)가 모두 결제 응답을 기다리며 잠긴다. 그러면 **결제와 상관없는 강의 목록 조회까지 응답하지 못한다.** 외부의 장애가 우리 서비스 전체로 번지는 것이다.

---

## 2. section02 · 비동기 결제 흐름 — 202로 먼저 답하고, 결과는 나중에

수강생을 3초 동안 기다리게 하지 않는다. **"결제 시작됨"까지만 저장하고 바로 응답**한 뒤, 결제 시스템은 다른 스레드에서 호출한다.

```java
@PostMapping
@ResponseStatus(HttpStatus.ACCEPTED)   // 202 : 접수는 했고, 처리는 아직
public Payment pay(@RequestParam Long enrollmentId, @RequestParam int amount) {
    Payment payment = paymentService.start(enrollmentId, amount);       // ① 결제 INSERT (REQUESTED), 커밋까지 끝남

    paymentGateway.approve(payment.getPaymentId(), payment.getAmount()) // ② @Async : 바로 CompletableFuture 반환
            .thenAccept(approved ->                                      // ③ 3초 뒤 결과가 오면 (async 스레드에서)
                    paymentService.finish(payment.getPaymentId(), approved)); //   COMPLETED / FAILED 로 UPDATE

    return payment;                                                       // ④ 기다리지 않고 바로 응답
}
```

```java
// 가짜 외부 결제 시스템 : 응답에 3초
@Async
public CompletableFuture<Boolean> approve(Long paymentId, int amount) {
    Thread.sleep(3000);
    return CompletableFuture.completedFuture(!failMode);
}
```

```mermaid
sequenceDiagram
    participant U as 수강생
    participant C as PaymentController (nio-exec)
    participant DB as DB
    participant G as 결제 시스템 (async-1)
    U->>C: POST /payments
    C->>DB: 결제 INSERT (REQUESTED) + COMMIT
    C->>G: approve() 맡기기
    C-->>U: 202 Accepted { status: REQUESTED }
    Note over U: 기다리지 않음
    U->>C: GET /payments/1 (polling)
    C-->>U: REQUESTED
    G-->>G: 3초 후 승인 응답
    G->>DB: finish() → COMPLETED
    U->>C: GET /payments/1
    C-->>U: COMPLETED ✅
```

결제는 이제 **상태를 가진 자원**이 된다.

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: 결제하기 (start)
    REQUESTED --> COMPLETED: 결제 시스템 승인
    REQUESTED --> FAILED: 결제 시스템 거절
    COMPLETED --> REFUNDED: 환불
    note right of REQUESTED
        결과를 아직 모르는 상태
        우리 서비스는 계속 사용 가능
    end note
```

### 왜 `start()`를 커밋한 다음에 결제 시스템을 부르나

`start()`는 컨트롤러가 아니라 서비스의 `@Transactional` 메서드라서, 반환되는 순간 **이미 커밋되어 있다.** 만약 커밋 전에 결제 시스템을 비동기로 불렀다면, async 스레드의 `finish()`가 `findById()`를 했을 때 **아직 저장되지 않은 결제라 찾을 수 없다.** 다른 스레드는 커밋되지 않은 데이터를 볼 수 없기 때문이다. (01편의 AFTER_COMMIT과 같은 고민이다.)

### 이 코드에 남아 있는 구멍

```java
paymentGateway.approve(...)
        .thenAccept(approved -> paymentService.finish(...));   // exceptionally 가 없다
```

결제 시스템 호출이 **예외**로 끝나면 `thenAccept`는 실행되지 않고, 예외는 Future 안에 담긴 채 **아무도 꺼내지 않는다.** 결제는 영원히 `REQUESTED`다. 또 결제 시스템 응답을 기다리는 동안 **서버가 꺼지면** 메모리에서 기다리던 작업도 사라진다. 02편에서 말한 "일꾼이 쓰러져도 사장은 모른다"가 그대로 일어난다. section03이 이 구멍을 막는다.

---

## 3. 재시도할 실패 vs 재시도하지 않을 실패

모든 실패를 다시 시도하면 안 된다. 실패에는 두 종류가 있다.

| | 일시적 장애 | 업무상 거절 |
|---|---|---|
| 예 | 응답 시간 초과, 연결 끊김, 503 | 카드 한도 초과, 잔액 부족, 정지된 카드 |
| 다시 하면? | **잠시 뒤 성공할 수 있다** | **몇 번을 해도 결과가 같다** |
| 대응 | **재시도 O** | 재시도 X → 바로 `FAILED` |

그리고 가장 중요한 사실이 하나 있다.

> ⚠️ **응답 시간 초과(타임아웃)는 "실패"가 아니라 "결과를 모름"이다.** 우리가 응답을 못 받았을 뿐, 결제 시스템은 **이미 승인하고 돈을 빼 갔을 수도** 있다. 그래서 타임아웃을 함부로 `FAILED`로 단정하면 "돈은 나갔는데 수강은 안 된" 사고가 나고, 함부로 재시도하면 **두 번 결제**될 수 있다.

```mermaid
flowchart TB
    R["결제 시스템 호출 결과"] --> A{"응답이 왔나?"}
    A -->|"승인"| OK["COMPLETED"]
    A -->|"거절 (한도 초과)"| NO["FAILED<br/>재시도 안 함"]
    A -->|"응답 없음 (타임아웃)"| UK["결과를 모른다"]
    UK --> RT["재시도 (멱등 키 필수)"]
    RT -->|"재시도 다 써도 모름"| RQ["FAILED로 단정하지 않고<br/>REQUESTED 유지"]
    RQ --> SC["스케줄러가 결제 시스템에<br/>결과를 '조회'해서 마무리"]
    style UK fill:#fdf3d8,stroke:#b8862b
```

---

## 4. section03 · `@Retryable` — 일시적 장애는 잠시 뒤에 다시

### 최신화: Spring Framework 7의 기본 재시도

예전에는 재시도를 하려면 별도 라이브러리 **Spring Retry**(`org.springframework.retry`)를 추가해야 했다. **Spring Framework 7(Spring Boot 4)부터는 재시도가 프레임워크에 들어왔다.** 패키지가 `org.springframework.resilience`이고, `spring-context`에 있으니 의존성 추가가 필요 없다.

```java
@EnableAsync
@EnableScheduling           // @Scheduled
@EnableResilientMethods     // @Retryable, @ConcurrencyLimit  ← Spring Framework 7
@SpringBootApplication
public class Section03Application { ... }
```

```java
import org.springframework.resilience.annotation.Retryable;   // ← org.springframework.retry 가 아니다!

@Async
@Retryable(includes = GatewayTimeoutException.class,  // 이 예외일 때만 재시도
           maxRetries = 3,                            // 최대 3번 재시도 (첫 호출 제외 → 최대 4번 호출)
           delay = 500,                               // 첫 재시도 간격 0.5초
           multiplier = 2)                            // 그다음은 2배씩 : 0.5초 → 1초 → 2초
public CompletableFuture<Boolean> approve(Long paymentId, int amount) {
    sleep(1000);
    ...
    if (timeout) throw new GatewayTimeoutException(paymentId);
    return CompletableFuture.completedFuture(approved);
}
```

| 속성 | 의미 | 기본값 |
|---|---|---|
| `includes` / `excludes` | 재시도할 / 하지 않을 예외 | 모든 예외 재시도 |
| `maxRetries` | 최대 **재시도** 횟수 (첫 호출은 세지 않음) | 3 |
| `delay` | 첫 재시도까지 대기 (ms) | 1000 |
| `multiplier` | 간격을 몇 배씩 늘릴지 | 1 (고정 간격) |
| `maxDelay` | 간격의 상한 | 무제한 |
| `jitter` | 간격을 무작위로 흩뜨릴 범위 (ms) | 0 |

> 💡 `includes`로 **타임아웃만** 지정한 것이 핵심이다. 결제 거절(업무상 실패)은 재시도 대상이 아니므로 http 실습 [3]에서 "승인 요청"이 **한 번만** 찍히고 바로 `FAILED`가 된다.

### 왜 간격을 점점 늘리나 — 지수 백오프

외부 서버가 장애가 났을 때 같은 간격으로 계속 두드리면, 장애 초반에는 **실패한 요청과 재시도가 한꺼번에 몰릴 수밖에 없다.** 이미 힘든 시스템에 요청을 쏟아부어 회복을 더 늦춘다. 그래서 재시도 간격을 0.5초 → 1초 → 2초처럼 **점점 늘린다(지수 백오프, Exponential Backoff).**

여기서 한 단계 더. 장애가 난 순간 실패한 요청이 1,000개라면, 이들은 **모두 정확히 0.5초 뒤에, 1초 뒤에 동시에** 다시 몰려온다. 간격을 늘려도 "몰리는 순간"은 그대로다. 그래서 간격에 **무작위 흔들림(jitter)** 을 섞어 재시도 시점을 흩뜨린다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 300" width="100%" role="img" aria-label="고정 간격 재시도는 실패한 요청들이 같은 간격으로 계속 몰리고, 지수 백오프는 간격이 0.5초, 1초, 2초로 늘어나 부하가 줄지만 여전히 같은 순간에 몰린다. 지수 백오프에 jitter를 더하면 재시도 시점이 흩어져 외부 시스템이 회복할 여유가 생긴다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><rect width="720" height="300" rx="12" fill="#fbf8f1"/><g font-size="12.5" font-weight="700"><text x="20" y="40" fill="#b5523b">고정 간격</text><text x="20" y="130" fill="#b8862b">지수 백오프</text><text x="20" y="220" fill="#2f7f73">백오프 + jitter</text></g><g font-size="10.5" fill="#5a534c"><text x="20" y="56">0.5초마다 계속</text><text x="20" y="146">0.5 → 1 → 2초</text><text x="20" y="236">시점을 흩뜨림</text></g><g stroke="#d8d0c4"><line x1="140" y1="70" x2="700" y2="70"/><line x1="140" y1="160" x2="700" y2="160"/><line x1="140" y1="250" x2="700" y2="250"/></g><g fill="#b5523b"><rect x="146" y="30" width="8" height="40"/><rect x="216" y="30" width="8" height="40"/><rect x="286" y="30" width="8" height="40"/><rect x="356" y="30" width="8" height="40"/><rect x="426" y="30" width="8" height="40"/><rect x="496" y="30" width="8" height="40"/><rect x="566" y="30" width="8" height="40"/><rect x="636" y="30" width="8" height="40"/></g><g fill="#b8862b"><rect x="146" y="120" width="8" height="40"/><rect x="216" y="120" width="8" height="40"/><rect x="356" y="120" width="8" height="40"/><rect x="636" y="120" width="8" height="40"/></g><g fill="#2f7f73"><rect x="146" y="234" width="6" height="16"/><rect x="150" y="238" width="6" height="12"/><rect x="200" y="240" width="5" height="10"/><rect x="212" y="236" width="5" height="14"/><rect x="226" y="238" width="5" height="12"/><rect x="240" y="241" width="5" height="9"/><rect x="330" y="240" width="5" height="10"/><rect x="348" y="237" width="5" height="13"/><rect x="366" y="240" width="5" height="10"/><rect x="384" y="238" width="5" height="12"/><rect x="402" y="241" width="5" height="9"/><rect x="590" y="240" width="5" height="10"/><rect x="616" y="238" width="5" height="12"/><rect x="640" y="240" width="5" height="10"/><rect x="664" y="239" width="5" height="11"/><rect x="684" y="241" width="5" height="9"/></g><g font-size="10" fill="#8a8178"><text x="146" y="84">실패</text><text x="146" y="174">실패</text><text x="208" y="174">+0.5s</text><text x="345" y="174">+1s</text><text x="625" y="174">+2s</text><text x="146" y="264">실패</text></g><g font-size="11" font-weight="700"><text x="700" y="26" text-anchor="end" fill="#b5523b">외부 시스템이 쉴 틈이 없다</text><text x="700" y="116" text-anchor="end" fill="#b8862b">횟수는 줄었지만 여전히 한순간에 몰림</text><text x="700" y="206" text-anchor="end" fill="#2f7f73">같은 양을 고르게 나눠 받음</text></g><text x="360" y="290" text-anchor="middle" font-size="11" fill="#5a534c">막대 높이 = 그 순간 몰리는 재시도 요청 수</text></svg></div>

```java
// 실무 권장 형태 : 지수 백오프 + 상한 + jitter
@Retryable(includes = GatewayTimeoutException.class,
           maxRetries = 3, delay = 500, multiplier = 2, maxDelay = 5000, jitter = 200)
```

### 실습 [1] 결과: 두 번 타임아웃, 세 번째 성공

```
PUT  /payment-gateway/timeout?count=2      ← 다음 2번은 응답 시간 초과
POST /payments?enrollmentId=1&amount=100000 → 202 (재시도를 기다리지 않는다)

(콘솔 로그, 시각은 예시)

12:00:00.010 [async-1] PaymentGateway : [결제 시스템] 승인 요청 - paymentId=1
12:00:01.012 [async-1] PaymentGateway : [결제 시스템] 결제 처리 (paymentId 당 한 번만 실행된다.) - 승인=true
12:00:01.013 [async-1] PaymentGateway : [결제 시스템] 응답 시간 초과 - paymentId=1
12:00:01.515 [async-1] PaymentGateway : [결제 시스템] 승인 요청 - paymentId=1      ← 0.5초 뒤
12:00:02.517 [async-1] PaymentGateway : [결제 시스템] 응답 시간 초과 - paymentId=1
12:00:03.519 [async-1] PaymentGateway : [결제 시스템] 승인 요청 - paymentId=1      ← 1초 뒤
12:00:04.521 [async-1] PaymentService : [결제] 결제 완료됨 - paymentId=1
```

- 재시도가 **모두 `async-1` 스레드 하나에서** 일어난다. 사용자는 이미 202를 받고 떠났다. 대신 재시도하는 동안 async 스레드 하나를 **계속 붙잡고 있다** (스레드 풀이 작으면 다른 작업이 밀린다).
- "결제 처리" 로그는 **한 번만** 찍혔다. 다음 장의 멱등성 덕분이다.

---

## 5. 멱등성 — 재시도했더니 두 번 결제됐다?

위 로그를 다시 보자. 첫 번째 호출에서 결제 시스템은 **이미 승인(결제 처리)** 했지만, 응답이 시간 초과로 돌아오지 못했다. 우리는 결과를 모르니 재시도한다. 결제 시스템이 이 재시도를 **새 결제로 처리하면 돈이 두 번 빠진다.**

> **멱등성(Idempotency)**: 같은 요청을 여러 번 보내도 결과가 한 번 보낸 것과 같은 성질. (REST API 01편의 PUT · DELETE 표 참고)

POST(결제 요청)는 원래 멱등하지 않다. 그래서 **멱등 키**를 함께 보낸다. 여기서는 우리 DB의 `paymentId`가 멱등 키다.

```java
/* 결제 시스템에 남은 처리 결과 (paymentId → 승인 여부) */
private final Map<Long, Boolean> results = new ConcurrentHashMap<>();

// 같은 paymentId 는 한 번만 처리한다. 두 번째 요청부터는 처음 결과를 그대로 돌려준다.
boolean approved = results.computeIfAbsent(paymentId, id -> {
    log.info("[결제 시스템] 결제 처리 (paymentId 당 한 번만 실행된다.)");
    return !rejectMode;
});
```

```mermaid
sequenceDiagram
    participant S as 우리 서비스
    participant G as 결제 시스템
    S->>G: 승인 요청 (멱등 키 paymentId=1)
    G->>G: 처리 기록 없음 → 결제 실행 💳
    G--xS: 응답 유실 (타임아웃)
    S->>G: 재시도 (같은 멱등 키 paymentId=1)
    G->>G: 이미 처리한 키 → 결제 안 함
    G-->>S: 처음 결과(승인) 그대로 반환
    Note over S,G: 돈은 한 번만 빠짐 ✅
```

> 💡 **실제 PG사 API도 같은 방식이다.** 결제 승인 요청 헤더에 `Idempotency-Key`(주문 ID 등 고유 값)를 담아 보내면, PG는 일정 기간 같은 키의 요청에 대해 처음 결과를 돌려준다. 재시도 정책을 만든다면 **멱등 키부터** 확인하자. 멱등성 없는 재시도는 장애를 사고로 키운다.

---

## 6. 재시도를 다 써도 안 되면 — `exceptionally`와 `@Scheduled` 재확인

### 재시도 실패를 "실패"로 단정하지 않는다

```java
paymentGateway.approve(paymentId, payment.getAmount())          // 재시도는 이 안에서 일어난다
        .thenAccept(approved -> paymentService.finish(paymentId, approved))
        .exceptionally(e -> {
            // 재시도를 다 써도 응답이 없다 = 결과를 모른다. FAILED 로 단정하지 않고 REQUESTED 로 남긴다.
            log.warn("[결제] 재시도 모두 실패 ({}) -> REQUESTED 로 두고 스케줄러가 다시 확인한다.",
                     e.getCause().getMessage());
            return null;
        });
```

section02에 없던 **`exceptionally`** 가 생겼다. 이제 예외가 Future 안에서 사라지지 않고 로그로 확인되며, 결제는 의도적으로 `REQUESTED`에 남는다. "모르는 것은 모른다고 남겨 두고, 나중에 확인한다"는 선택이다.

### 나중에 재시도: 결제 재확인 스케줄러

```java
@Scheduled(fixedDelay = 5000)   // 이전 실행이 "끝나고" 5초 뒤에 다시
@Transactional
public void recheckRequestedPayments() {
    // 15초 넘게 REQUESTED 로 남은 결제 = 재시도에 걸리는 최대 시간보다 넉넉하게 (재시도 중인 건 건드리지 않기 위해)
    List<Payment> payments = paymentRepository.findByStatusAndRequestedAtBefore(
            Payment.Status.REQUESTED, LocalDateTime.now().minusSeconds(15));

    for (Payment payment : payments) {
        Boolean approved = paymentGateway.findResult(payment.getPaymentId());  // 결제 시스템에 "조회"
        // 기록이 없다 = 요청이 도착하지 않았다 = 돈이 빠져나가지 않았다 → 실패
        payment.finish(Boolean.TRUE.equals(approved));
    }
}
```

포인트는 스케줄러가 결제를 **다시 요청하지 않고, 결과를 "조회"** 한다는 것이다. 결제 시스템에 기록이 있으면 그 결과대로, 없으면 요청이 아예 도착하지 않은 것이니 안전하게 `FAILED`로 정리한다. 실습 [2]에서 10번 연속 타임아웃으로 재시도를 다 써도, 20초쯤 뒤 `scheduling-1` 스레드가 `COMPLETED`로 마무리했다. **서버를 껐다 켜도** 마찬가지로 `REQUESTED`로 남지 않고 정리된다.

> 💡 `Payment.finish()`에는 `status != REQUESTED`면 무시하는 방어 코드가 있다. async 스레드의 `finish()`와 스케줄러의 `finish()`가 **겹쳐도** 이미 확정된 결제를 덮어쓰지 않게 하는 장치다. 여러 경로에서 같은 상태를 바꿀 수 있다면 이런 가드가 꼭 필요하다.

### `@Scheduled` 실행 주기

| 설정 | 의미 | 특징 |
|---|---|---|
| `fixedDelay = 5000` | 이전 실행이 **끝나고** 5초 뒤 | 작업이 길어져도 겹치지 않는다 (수업 선택) |
| `fixedRate = 5000` | 이전 실행이 **시작하고** 5초마다 | 작업이 5초보다 길면 밀려서 연달아 실행 |
| `cron = "0 0 3 * * *"` | 정해진 시각 (초 분 시 일 월 요일) | 매일 새벽 3시 정산 같은 배치 |
| `initialDelay = 10000` | 첫 실행까지 대기 | 서버 시작 직후 부하 피하기 |

> ⚠️ **스케줄러 주의점 두 가지**
> - 스케줄러 스레드는 **기본 1개**(`scheduling-1`)다. 작업 하나가 오래 걸리면 다른 `@Scheduled` 작업도 줄줄이 밀린다. → `spring.task.scheduling.pool.size`로 늘린다.
> - 서버를 **여러 대** 띄우면 모든 서버에서 **동시에** 실행된다. 같은 결제를 두 서버가 동시에 정리할 수 있다. → 실무에서는 **ShedLock** 같은 도구로 한 서버만 실행하게 하거나, `SELECT ... FOR UPDATE SKIP LOCKED`로 건별로 나눠 가진다.

### 세 겹의 안전망

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 220" width="100%" role="img" aria-label="외부 결제 연동의 세 겹 안전망. 첫째 바로 재시도 @Retryable은 수 초 안에 일시적 장애를 지수 백오프로 다시 시도한다. 둘째 exceptionally는 재시도를 다 써도 결과를 모르면 FAILED로 단정하지 않고 REQUESTED로 남긴다. 셋째 나중에 재확인 @Scheduled는 15초 넘게 REQUESTED인 결제를 결제 시스템에 조회해 확정한다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="pr3-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="220" rx="12" fill="#fbf8f1"/><g stroke-width="1.5"><rect x="20" y="40" width="210" height="120" rx="10" fill="#e3f1ee" stroke="#2f7f73"/><rect x="255" y="40" width="210" height="120" rx="10" fill="#fdf3d8" stroke="#b8862b"/><rect x="490" y="40" width="210" height="120" rx="10" fill="#e2eaf5" stroke="#3d6a9e"/></g><g text-anchor="middle"><text x="125" y="66" font-size="13" font-weight="700" fill="#2f7f73">① 바로 재시도</text><text x="125" y="86" font-size="11.5" fill="#2b2724" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">@Retryable</text><text x="125" y="110" font-size="11" fill="#5a534c">수 초 안에 · async 스레드</text><text x="125" y="128" font-size="11" fill="#5a534c">타임아웃만 · 0.5→1→2초</text><text x="125" y="146" font-size="11" fill="#5a534c">멱등 키로 중복 결제 방지</text><text x="360" y="66" font-size="13" font-weight="700" fill="#b8862b">② 모르면 모른다고</text><text x="360" y="86" font-size="11.5" fill="#2b2724" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">exceptionally</text><text x="360" y="110" font-size="11" fill="#5a534c">재시도 다 써도 응답 없음</text><text x="360" y="128" font-size="11" fill="#5a534c">FAILED 로 단정하지 않고</text><text x="360" y="146" font-size="11" fill="#5a534c">REQUESTED 유지 + 로그</text><text x="595" y="66" font-size="13" font-weight="700" fill="#3d6a9e">③ 나중에 재확인</text><text x="595" y="86" font-size="11.5" fill="#2b2724" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">@Scheduled</text><text x="595" y="110" font-size="11" fill="#5a534c">5초마다 · scheduling-1</text><text x="595" y="128" font-size="11" fill="#5a534c">15초 넘은 REQUESTED 를</text><text x="595" y="146" font-size="11" fill="#5a534c">결제 시스템에 "조회"해 확정</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="230" y1="100" x2="253" y2="100" marker-end="url(#pr3-b)"/><line x1="465" y1="100" x2="488" y2="100" marker-end="url(#pr3-b)"/></g><text x="360" y="196" text-anchor="middle" font-size="12" fill="#2b2724">서버가 꺼져도, 재시도를 다 써도 → 결제는 결국 <tspan font-weight="700" fill="#2f7f73">COMPLETED</tspan> 또는 <tspan font-weight="700" fill="#b5523b">FAILED</tspan> 로 확정된다</text></svg></div>

---

## 7. 추가로 알아두면 좋은 것

### 타임아웃을 반드시 설정하자

수업의 가짜 결제 시스템은 `sleep`으로 지연을 흉내 냈지만, 실제로는 `RestClient`로 HTTP 호출을 한다. **타임아웃을 정하지 않으면 응답이 올 때까지 무한정 기다릴 수 있다.** 그러면 `@Retryable`이 재시도할 기회조차 오지 않는다.

```java
@Bean
public RestClient pgClient(RestClient.Builder builder) {
    SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(2));   // 연결까지 최대 2초
    factory.setReadTimeout(Duration.ofSeconds(5));      // 응답까지 최대 5초
    return builder.baseUrl("https://api.pg.example.com")
            .requestFactory(factory)
            .build();
}
// 타임아웃이 나면 예외가 발생한다 → 이 예외를 @Retryable 의 includes 에 지정한다.
```

### 외부가 아예 죽었을 때: 서킷 브레이커

재시도는 "잠깐 아픈" 상황용이다. 결제 시스템이 10분째 죽어 있는데 모든 요청이 4번씩 재시도하면, 우리 스레드만 낭비하고 외부의 회복도 방해한다. **서킷 브레이커**는 실패율이 일정 이상이면 회로를 **열어서(open)** 일정 시간 동안 호출 자체를 하지 않고 바로 실패시킨 뒤, 조금씩 다시 시도해 본다(half-open). Spring 진영에서는 **Resilience4j**가 대표적이다.

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> OPEN: 실패율이 기준 초과
    OPEN --> HALF_OPEN: 대기 시간 경과
    HALF_OPEN --> CLOSED: 시험 호출 성공
    HALF_OPEN --> OPEN: 시험 호출 실패
    note right of OPEN
        호출하지 않고 바로 실패
        외부 시스템에 회복할 시간을 준다
    end note
```

### 동시 호출 수 제한: `@ConcurrencyLimit` (Spring Framework 7)

`@EnableResilientMethods`로 함께 켜지는 또 하나의 어노테이션이다. 메서드를 **동시에 실행할 수 있는 수**를 제한한다. 특히 02편의 **가상 스레드**처럼 스레드 수가 사실상 무제한일 때, 외부 결제 시스템에 동시에 수천 개 요청이 몰리지 않도록 막는 **벌크헤드(격벽)** 역할을 한다.

```java
@ConcurrencyLimit(10)   // 동시에 10개까지만 실행, 나머지는 대기
public PaymentResult approve(...) { ... }
```

### polling 대신 웹훅

수업은 클라이언트가 `GET /payments/{id}`로 계속 물어보는 **polling**이었다. 실제 PG사는 결제가 끝나면 **우리 서버의 URL로 결과를 알려 주는 웹훅(Webhook)** 을 함께 제공하는 경우가 많다. 웹훅도 유실될 수 있으므로, 웹훅 + 재확인 스케줄러(조회 API)를 함께 쓰는 것이 일반적이다. 그리고 웹훅 역시 여러 번 올 수 있으니 받는 쪽도 **멱등**하게 처리해야 한다(이미 `COMPLETED`면 무시 — 앞의 `finish()` 가드).

---

## 정리

| 문제 | 해결 | 수업 코드 |
|---|---|---|
| 외부가 느리면 우리 서비스도 멈춤 | 비동기로 빼고 **202 Accepted** + 상태 조회 | `@Async approve()`, `@ResponseStatus(ACCEPTED)` |
| 일시적 장애 | **재시도** (해당 예외만, 지수 백오프 + jitter) | `@Retryable(includes, maxRetries, delay, multiplier)` |
| 재시도하다 두 번 결제 | **멱등 키** | `computeIfAbsent(paymentId, ...)` |
| 비동기 예외가 사라짐 | **`exceptionally`** 로 받아 상태 유지 · 기록 | `.exceptionally(e -> ... REQUESTED 유지)` |
| 재시도 소진 · 서버 재시작 | **재확인 스케줄러**가 조회해서 확정 | `@Scheduled(fixedDelay = 5000)` |
| 상태를 여러 곳에서 변경 | **상태 가드** | `finish()`의 `status != REQUESTED` 체크 |

- **외부 시스템은 통제할 수 없다.** 다운과 지연을 항상 가정한다.
- 비동기 작업은 성공 여부를 확실히 알 수 없으니 **예외 처리 + 재시도 정책**을 함께 설계한다.
- 재시도는 **일시적 장애에만**, 간격은 **점점 늘리고 흩뜨려서** 외부를 더 아프게 하지 않는다.
- **타임아웃은 실패가 아니라 "모름"** 이다. 멱등 키 없이 재시도하지 않고, 모를 땐 단정하지 말고 나중에 **조회**해서 확정한다.

### 면접에서 나올 만한 질문

**Q. 외부 결제 API 응답이 느려지면 어떻게 대응했나요?**
결제 요청을 받으면 결제를 `REQUESTED` 상태로 저장하고 커밋한 뒤 `202 Accepted`로 바로 응답했다. 결제 시스템 호출은 `@Async`로 별도 스레드에서 하고, 결과가 오면 `COMPLETED`/`FAILED`로 갱신했다. 클라이언트는 결제 상태를 조회한다. 이렇게 하면 외부 지연이 우리 요청 스레드를 묶지 않아 다른 기능은 정상 동작한다.

**Q. 재시도 정책은 어떻게 정했나요? 간격은 왜 늘렸나요?**
타임아웃 같은 일시적 장애만 재시도하고 카드 한도 초과 같은 업무상 거절은 재시도하지 않았다. 최대 3번, 0.5초에서 2배씩 늘리는 지수 백오프를 썼다. 장애 초반에는 실패한 요청이 몰리기 때문에 같은 간격으로 계속 두드리면 외부 시스템의 회복을 방해하고, jitter를 주면 재시도 시점이 분산된다.

**Q. 재시도하면 중복 결제가 되지 않나요?**
타임아웃은 결제 시스템이 이미 승인했을 수도 있는 "모름" 상태라 중복 위험이 있다. 그래서 결제 ID를 멱등 키로 보내 결제 시스템이 같은 키는 한 번만 처리하고 처음 결과를 돌려주게 했다.

**Q. 재시도를 다 써도 응답이 없거나, 처리 중에 서버가 꺼지면?**
결과를 모르는 것이므로 `FAILED`로 단정하지 않고 `REQUESTED`로 남겼다. `@Scheduled` 스케줄러가 일정 시간 이상 `REQUESTED`인 결제를 찾아 결제 시스템에 결과를 조회하고, 기록이 있으면 그 결과로, 없으면 요청이 도착하지 않은 것이므로 `FAILED`로 확정한다.
