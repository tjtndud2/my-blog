---
title: "[Spring 이벤트·비동기] 01. 스프링 이벤트로 도메인 결합도 낮추기 — @EventListener, @TransactionalEventListener"
date: 2026-12-18
time: "09:01"
section: Study Notes
module: Module 4
categories: [Spring, Spring Event]
tags: [Spring Event, ApplicationEventPublisher, EventListener, TransactionalEventListener, TransactionPhase, AFTER_COMMIT, REQUIRES_NEW, 결합도, 바운디드 컨텍스트, MSA, 모듈러 모놀리스, Transactional Outbox, Spring Modulith]
summary: "결제가 수강·알림을 직접 호출하던 코드를 이벤트 발행/구독으로 바꿔 결합도를 낮추는 과정. 왜 MSA 대신 모놀리스 안에서 이벤트를 쓰는지, 같은 트랜잭션에 묶인 @EventListener의 한계와 커밋 뒤에 실행되는 @TransactionalEventListener, AFTER_COMMIT 리스너의 REQUIRES_NEW 함정까지"
---

> **이번 글에서 다루는 것**
> 1. **왜 MSA가 아니라 이벤트인가**: MSA를 바로 도입하지 않는 이유
> 2. **section01 · 강한 결합**: 결제가 수강·알림을 직접 호출하면 생기는 두 가지 문제
> 3. **section02 · 스프링 이벤트**: `ApplicationEventPublisher` + `@EventListener`, `@Order`, `condition`
> 4. **section03 · 트랜잭션 이벤트**: `@TransactionalEventListener`와 4가지 `phase`
> 5. **함정**: AFTER_COMMIT 리스너에서 DB를 바꾸면 조용히 사라진다 → `REQUIRES_NEW`
> 6. 추가로 알아두면 좋은 것: 이벤트 유실과 **Transactional Outbox**, Spring Modulith
>
> 이벤트 스토밍 수업에서 그린 LMS 보드의 한 흐름, **"결제하기 → 결제 완료됨 → (시스템) 수강 승인하기 → 수강 승인됨"** 을 코드로 옮긴다. 결제 · 수강 · 알림은 서로 다른 **바운디드 컨텍스트**이고, 컨텍스트 맵에서 "결제 → 수강 관리는 **Event**로 연결한다"고 정했다. 이번 글은 그 화살표 하나를 스프링으로 구현하는 이야기다.

**Spring 이벤트·비동기 시리즈**: **01. 스프링 이벤트** → 02. @Async 비동기 처리 → 03. 외부 결제 연동과 재시도

```
module01-spring-event
├── common                               ← 모든 섹션이 함께 쓰는 코드 (@Import(CommonConfig.class))
│   ├── payment/Payment, PaymentCompletedEvent(record)
│   ├── enrollment/Enrollment, EnrollmentService.approve()
│   └── notification/NotificationSender  ← PUT /notification/fail-mode 로 장애 흉내
├── section01/coupling                   ← 이벤트 없이 직접 호출
├── section02/event                      ← @EventListener (같은 트랜잭션)
└── section03/transaction                ← @TransactionalEventListener (커밋 뒤)
```

**실습 환경**: Spring Boot 4.2 · Spring Data JPA · MySQL · `open-in-view: false` (트랜잭션 경계를 서비스 계층에서 그대로 보기 위해)

---

## 1. 왜 MSA가 아니라 이벤트인가

"도메인끼리 결합도를 낮춘다"고 하면 **MSA(마이크로서비스 아키텍처)** 가 먼저 떠오른다. 결제 서버, 수강 서버, 알림 서버를 아예 따로 띄우고 메시지 브로커(Kafka 등)로 주고받는 구조다. 그런데 대부분의 팀은 처음부터 MSA를 하지 않는다.

**MSA를 바로 도입하지 않는 이유**

- **귀찮다 = 운영할 것이 폭발적으로 늘어난다.** 서버마다 배포 파이프라인, DB, 모니터링, 로그 수집이 따로 필요하다. 서버 사이 호출은 네트워크를 타므로 장애 지점도 늘어난다.
- **구현 속도가 느리다.** 한 메서드 안의 `@Transactional`로 끝나던 일이 **분산 트랜잭션**(Saga, 보상 트랜잭션) 문제가 된다. 기능 하나에 여러 서버를 함께 고쳐야 한다.
- **비용이 부담된다.** 서버 · DB · 브로커 인스턴스가 서비스 수만큼 늘고, 이를 운영할 인력(플랫폼 팀)도 필요하다.
- 그래서 MSA는 **팀이 수십 개라 배포를 독립적으로 해야만 하는 대기업**에서 주로 쓴다. 작은 팀은 오히려 속도를 잃는다.

그래서 이번 수업의 선택은 **"서버는 하나(모놀리스) 그대로, 코드 안에서만 도메인을 떼어 놓기"** 다. 그 도구가 **스프링 이벤트**다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 270" width="100%" role="img" aria-label="강하게 결합된 모놀리스는 결제가 수강과 알림을 직접 호출하고, 이벤트를 쓰는 모듈러 모놀리스는 서버 하나 안에서 결제가 이벤트만 발행하며, MSA는 서버를 나누고 메시지 브로커로 연결한다. 오른쪽으로 갈수록 결합도는 낮아지지만 운영 비용이 커진다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ev1-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="270" rx="12" fill="#fbf8f1"/><text x="120" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">강한 결합 모놀리스</text><text x="360" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">이벤트 (모듈러 모놀리스)</text><text x="600" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#3d6a9e">MSA</text><rect x="25" y="45" width="190" height="150" rx="10" fill="#fff" stroke="#8a8178" stroke-dasharray="5 4"/><rect x="265" y="45" width="190" height="150" rx="10" fill="#fff" stroke="#8a8178" stroke-dasharray="5 4"/><g font-size="12" text-anchor="middle" fill="#2b2724"><rect x="70" y="60" width="100" height="30" rx="6" fill="#f8e1dc" stroke="#b5523b"/><text x="120" y="80">결제</text><rect x="35" y="145" width="80" height="30" rx="6" fill="#fff" stroke="#8a8178"/><text x="75" y="165">수강</text><rect x="125" y="145" width="80" height="30" rx="6" fill="#fff" stroke="#8a8178"/><text x="165" y="165">알림</text><rect x="310" y="58" width="100" height="28" rx="6" fill="#e3f1ee" stroke="#2f7f73"/><text x="360" y="77">결제</text><rect x="290" y="104" width="140" height="24" rx="12" fill="#2f7f73"/><text x="360" y="120" fill="#fff" font-size="11">이벤트 (메모리)</text><rect x="275" y="150" width="80" height="30" rx="6" fill="#fff" stroke="#8a8178"/><text x="315" y="170">수강</text><rect x="365" y="150" width="80" height="30" rx="6" fill="#fff" stroke="#8a8178"/><text x="405" y="170">알림</text><rect x="505" y="45" width="80" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="545" y="67">결제 서버</text><rect x="615" y="45" width="80" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="655" y="67">수강 서버</text><rect x="560" y="160" width="80" height="34" rx="6" fill="#e2eaf5" stroke="#3d6a9e"/><text x="600" y="182">알림 서버</text><rect x="545" y="104" width="110" height="26" rx="13" fill="#3d6a9e"/><text x="600" y="121" fill="#fff" font-size="11">Kafka 등 브로커</text></g><g stroke="#3a3530" stroke-width="1.3" fill="none"><path d="M100,90 L80,143" marker-end="url(#ev1-a)"/><path d="M140,90 L160,143" marker-end="url(#ev1-a)"/><path d="M360,86 L360,102" marker-end="url(#ev1-a)"/><path d="M340,128 L320,148" marker-end="url(#ev1-a)"/><path d="M380,128 L400,148" marker-end="url(#ev1-a)"/><path d="M545,79 L580,102" marker-end="url(#ev1-a)"/><path d="M630,104 L650,81" marker-end="url(#ev1-a)"/><path d="M600,130 L600,158" marker-end="url(#ev1-a)"/></g><g font-size="11.5" text-anchor="middle"><text x="120" y="215" fill="#b5523b">결제가 수강·알림을 다 안다</text><text x="360" y="215" fill="#2f7f73">서버 1대 · 결제는 구독자를 모른다</text><text x="600" y="215" fill="#3d6a9e">서버 N대 · 배포·DB 독립</text></g><line x1="60" y1="244" x2="660" y2="244" stroke="#8a8178" stroke-width="1.3" marker-end="url(#ev1-a)"/><text x="60" y="262" font-size="11" fill="#5a534c">결합도 높음 · 운영 쉬움</text><text x="660" y="262" text-anchor="end" font-size="11" fill="#5a534c">결합도 낮음 · 운영 비용 큼</text></svg></div>

> 💡 **이벤트로 경계를 먼저 나눠 두면, 나중에 정말 MSA가 필요해졌을 때 떼어 내기 쉽다.** 이벤트를 받던 리스너를 "Kafka에서 메시지를 받는 리스너"로 바꾸는 것만으로 서버를 나눌 수 있기 때문이다. 이렇게 서버는 하나지만 모듈 경계가 분명한 구조를 **모듈러 모놀리스(Modular Monolith)** 라고 부른다.

---

## 2. section01 · 이벤트가 없을 때 — 결제가 모든 걸 안다

```java
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    // 다른 컨텍스트에 대한 의존성
    private final EnrollmentService enrollmentService;
    private final NotificationSender notificationSender;

    @Transactional
    public Payment pay(Long enrollmentId, int amount) {
        Payment payment = paymentRepository.save(new Payment(enrollmentId, amount));
        enrollmentService.approve(enrollmentId);                    // 수강 컨텍스트 직접 호출
        notificationSender.send(amount + "원 결제가 완료되었습니다.");  // 알림 컨텍스트 직접 호출
        return payment;
    }
}
```

### 문제 1. 결제 완료 후 할 일이 늘 때마다 결제 코드를 고쳐야 한다

포인트 적립, **쿠폰 발급**, 강사 알림 ... 결제 완료 뒤에 할 일은 계속 생긴다. 그때마다 `PaymentService`에 필드를 추가하고 `pay()`를 고친다. 결제 담당자가 쿠폰 도메인까지 알아야 한다.

### 문제 2. 모든 작업이 하나의 트랜잭션이다

```mermaid
sequenceDiagram
    participant C as 클라이언트
    participant P as PaymentService (트랜잭션 시작)
    participant E as EnrollmentService
    participant N as NotificationSender
    C->>P: POST /payments
    P->>P: 결제 INSERT
    P->>E: approve() → 수강 UPDATE
    P->>N: send()
    N--xP: 💥 알림 시스템 장애
    Note over P: 전체 롤백<br/>결제도, 수강 승인도 사라짐
    P-->>C: 500
```

http 파일로 확인한 결과다. 알림 장애 모드를 켜고 결제하면 **500이 나고, 결제와 수강 승인까지 모두 롤백**된다. 알림은 부가 기능인데, 알림 때문에 **돈을 못 받는** 상황이다.

---

## 3. section02 · 스프링 이벤트 — 결제는 "일어난 사실"만 알린다

### 이벤트 객체: 받는 쪽에 필요한 값만

```java
/* 결제 컨텍스트가 다른 컨텍스트(수강, 알림)에게 알려 주는 이벤트 */
public record PaymentCompletedEvent(Long paymentId, Long enrollmentId, int amount) {
}
```

- 이름은 **과거형**(`~Completed`, `~Created`)으로 짓는다. "이미 일어난 사실"이기 때문이다. 보드의 도메인 이벤트 "결제 완료됨"과 같다.
- **엔티티를 통째로 넘기지 않는다.** `Payment`를 넘기면 수강·알림 컨텍스트가 결제의 내부 구조에 묶인다. 필요한 값만 담고, 바뀌지 않도록 `record`(불변)로 만든다.

### 발행: `ApplicationEventPublisher`

```java
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final ApplicationEventPublisher eventPublisher;   // 수강·알림 의존성 대신 "발행기" 하나

    @Transactional
    public Payment pay(Long enrollmentId, int amount) {
        Payment payment = paymentRepository.save(new Payment(enrollmentId, amount));

        eventPublisher.publishEvent(
                new PaymentCompletedEvent(payment.getPaymentId(), enrollmentId, amount));

        log.info("[결제] 결제하기 메서드 끝 (아직 커밋 전)");
        return payment;
    }
}
```

`publishEvent(객체)`를 부르면 스프링 컨테이너가 **그 타입을 파라미터로 받는 리스너**를 모두 찾아 호출한다. 어떤 객체든 이벤트가 될 수 있다(별도 의존성 없이 `spring-context`에 들어 있다).

### 구독: `@EventListener`

```java
@Component
@RequiredArgsConstructor
public class EnrollmentEventListener {
    private final EnrollmentService enrollmentService;

    @EventListener
    @Order(1)   // 숫자가 작을수록 먼저
    public void approve(PaymentCompletedEvent event) {
        enrollmentService.approve(event.enrollmentId());
    }
}

@Component
@RequiredArgsConstructor
public class NotificationEventListener {
    private final NotificationSender notificationSender;

    @EventListener
    @Order(2)
    public void notifyStudent(PaymentCompletedEvent event) {
        notificationSender.send(event.amount() + "원 결제가 정상 완료 되었습니다!");
    }

    // SpEL 조건이 참일 때만 실행 : 15만원 이상이면 관리자에게도
    @EventListener(condition = "#event.amount >= 150000")
    @Order(3)
    public void notifyAdmin(PaymentCompletedEvent event) {
        notificationSender.send("[관리자] 고액 결제 - 결제 ID : " + event.paymentId());
    }
}
```

이제 **쿠폰 발급**이 필요해지면? `CouponEventListener`를 하나 **추가**하면 끝이다. `PaymentService`는 한 줄도 바뀌지 않는다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 250" width="100%" role="img" aria-label="이벤트 전에는 PaymentService가 수강, 알림, 쿠폰 서비스를 모두 필드로 의존해서 기능이 늘 때마다 결제 코드를 고쳐야 한다. 이벤트 후에는 PaymentService가 PaymentCompletedEvent만 발행하고, 수강, 알림, 쿠폰 리스너가 각자 구독하므로 쿠폰 리스너를 추가해도 결제 코드는 바뀌지 않는다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ev1-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="250" rx="12" fill="#fbf8f1"/><text x="175" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#b5523b">Before · 결제가 직접 의존</text><text x="545" y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#2f7f73">After · 이벤트 발행 / 구독</text><line x1="360" y1="14" x2="360" y2="236" stroke="#d8d0c4" stroke-dasharray="4 4"/><g font-size="12" text-anchor="middle" fill="#2b2724"><rect x="105" y="48" width="140" height="34" rx="7" fill="#f8e1dc" stroke="#b5523b"/><text x="175" y="70" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">PaymentService</text><rect x="25" y="150" width="90" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="70" y="171">수강 서비스</text><rect x="130" y="150" width="90" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="175" y="171">알림 서비스</text><rect x="235" y="150" width="90" height="32" rx="6" fill="#fff" stroke="#b5523b" stroke-dasharray="4 3"/><text x="280" y="171">+ 쿠폰 서비스</text><rect x="475" y="44" width="140" height="34" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><text x="545" y="66" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">PaymentService</text><rect x="450" y="96" width="190" height="26" rx="13" fill="#2f7f73"/><text x="545" y="113" fill="#fff" font-size="11" font-family="'D2Coding','JetBrains Mono',Consolas,monospace">PaymentCompletedEvent</text><rect x="385" y="150" width="100" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="435" y="171">수강 리스너</text><rect x="495" y="150" width="100" height="32" rx="6" fill="#fff" stroke="#8a8178"/><text x="545" y="171">알림 리스너</text><rect x="605" y="150" width="100" height="32" rx="6" fill="#e3f1ee" stroke="#2f7f73" stroke-dasharray="4 3"/><text x="655" y="171">+ 쿠폰 리스너</text></g><g stroke="#3a3530" stroke-width="1.3" fill="none"><path d="M150,82 L80,148" marker-end="url(#ev1-b)"/><path d="M175,82 L175,148" marker-end="url(#ev1-b)"/><path d="M200,82 L272,148" marker-end="url(#ev1-b)" stroke="#b5523b" stroke-dasharray="4 3"/><path d="M545,78 L545,94" marker-end="url(#ev1-b)"/><path d="M500,122 L445,148" marker-end="url(#ev1-b)"/><path d="M545,122 L545,148" marker-end="url(#ev1-b)"/><path d="M590,122 L648,148" marker-end="url(#ev1-b)" stroke="#2f7f73" stroke-dasharray="4 3"/></g><g font-size="11.5" text-anchor="middle"><text x="175" y="210" fill="#b5523b">기능 추가 = 결제 코드 수정</text><text x="175" y="228" fill="#8a8178">화살표 방향 : 결제 → 다른 도메인</text><text x="545" y="210" fill="#2f7f73">기능 추가 = 리스너 추가 (결제 코드 그대로)</text><text x="545" y="228" fill="#8a8178">결제는 누가 듣는지 모른다</text></g></svg></div>

### 그런데 장애 테스트를 다시 하면... 여전히 500이다

http 파일의 3번 요청 결과는 section01과 **똑같이 500 + 전체 롤백**이었다. 콘솔 로그를 보면 이유가 보인다.

```
[nio-8080-exec-1] PaymentService     : [결제] 결제 완료됨 - paymentId=1
[nio-8080-exec-1] EnrollmentService  : [수강] 수강 승인됨 - enrollmentId=1, 트랜잭션=...PaymentService.pay
[nio-8080-exec-1] NotificationSender : [알림] 150000원 결제가 정상 완료 되었습니다!
[nio-8080-exec-1] PaymentService     : [결제] 결제하기 메서드 끝 (아직 커밋 전)
```

**스레드 이름도 같고(`nio-8080-exec-1`), 트랜잭션 이름도 `PaymentService.pay`로 같다.** `@EventListener`는 `publishEvent()` 안에서 **그 자리에서 바로(동기)** 리스너를 호출한다. 결국 메서드 호출을 한 번 감싼 것일 뿐이다.

| | 이벤트가 해결한 것 | 아직 남은 것 |
|---|---|---|
| section02 | **코드 결합도** (결제가 구독자를 모름) | **실행 결합도** (같은 스레드 · 같은 트랜잭션 → 알림 실패 = 결제 롤백) |

---

## 4. section03 · `@TransactionalEventListener` — 결제가 확정된 뒤에

```java
@Component
@RequiredArgsConstructor
public class NotificationEventListener {
    private final NotificationSender notificationSender;

    @TransactionalEventListener   // 기본값 phase = AFTER_COMMIT
    public void notifyStudent(PaymentCompletedEvent event) {
        notificationSender.send(event.amount() + "원 결제 완료!");
    }
}
```

**발행 코드(`PaymentService`)는 section02와 완전히 같다.** 바뀐 건 리스너의 어노테이션 하나뿐이다. `@TransactionalEventListener`는 이벤트를 받자마자 실행하지 않고, **발행한 트랜잭션의 결과에 맞춰** 실행한다.

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 230" width="100%" role="img" aria-label="결제 트랜잭션 타임라인에서 결제 INSERT와 이벤트 발행 후 커밋 직전에 BEFORE_COMMIT 리스너가 같은 트랜잭션 안에서 실행되고, 커밋에 성공하면 AFTER_COMMIT, 롤백되면 AFTER_ROLLBACK, 어느 쪽이든 끝나면 AFTER_COMPLETION 리스너가 실행된다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ev1-c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="230" rx="12" fill="#fbf8f1"/><text x="24" y="30" font-size="14" font-weight="700" fill="#2b2724">결제 트랜잭션의 시간 흐름</text><rect x="30" y="50" width="390" height="44" rx="8" fill="#e2eaf5" stroke="#3d6a9e"/><text x="225" y="70" text-anchor="middle" font-size="12" fill="#2b2724">@Transactional pay()</text><text x="225" y="86" text-anchor="middle" font-size="11" fill="#5a534c">결제 INSERT → publishEvent() → 메서드 끝</text><rect x="430" y="50" width="70" height="44" rx="8" fill="#fff" stroke="#3a3530"/><text x="465" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#2b2724">커밋?</text><line x1="20" y1="110" x2="700" y2="110" stroke="#8a8178" stroke-width="1.2" marker-end="url(#ev1-c)"/><g stroke-width="1.3"><rect x="330" y="128" width="150" height="40" rx="7" fill="#fff" stroke="#8a8178"/><rect x="510" y="122" width="190" height="28" rx="7" fill="#e3f1ee" stroke="#2f7f73"/><rect x="510" y="156" width="190" height="28" rx="7" fill="#f8e1dc" stroke="#b5523b"/><rect x="510" y="190" width="190" height="28" rx="7" fill="#fff" stroke="#3d6a9e"/></g><g font-size="11.5" text-anchor="middle" fill="#2b2724"><text x="405" y="145" font-weight="700">BEFORE_COMMIT</text><text x="405" y="160" font-size="10.5" fill="#5a534c">커밋 직전 · 같은 트랜잭션</text><text x="605" y="141"><tspan font-weight="700" fill="#2f7f73">AFTER_COMMIT</tspan> (기본값) 성공 시</text><text x="605" y="175"><tspan font-weight="700" fill="#b5523b">AFTER_ROLLBACK</tspan> 롤백 시</text><text x="605" y="209"><tspan font-weight="700" fill="#3d6a9e">AFTER_COMPLETION</tspan> 둘 다</text></g><g stroke="#3a3530" stroke-width="1.2" fill="none"><path d="M405,94 L405,126" marker-end="url(#ev1-c)"/><path d="M500,72 L506,136" marker-end="url(#ev1-c)"/><path d="M500,80 L506,170" marker-end="url(#ev1-c)"/><path d="M500,88 L506,204" marker-end="url(#ev1-c)"/></g></svg></div>

| phase | 실행 시점 | 쓰는 곳 |
|---|---|---|
| `AFTER_COMMIT` (기본) | 커밋 **성공** 뒤 | 알림, 쿠폰 발급, 외부 연동 — "확정된 사실"에 반응 |
| `AFTER_ROLLBACK` | 롤백 뒤 | 실패 로그, 보상 처리 |
| `AFTER_COMPLETION` | 커밋이든 롤백이든 끝난 뒤 | 자원 정리 |
| `BEFORE_COMMIT` | 커밋 직전, **같은 트랜잭션 안** | 커밋 전에 꼭 함께 저장해야 하는 것 |

다시 장애 테스트를 하면 이번에는 **200**이다. 알림은 실패했지만(콘솔에 예외 로그) 결제와 수강 승인은 이미 커밋되었다.

```mermaid
sequenceDiagram
    participant C as 클라이언트
    participant P as PaymentService (트랜잭션)
    participant DB as DB
    participant EL as 수강 리스너 (새 트랜잭션)
    participant NL as 알림 리스너
    C->>P: POST /payments
    P->>DB: 결제 INSERT
    P->>P: publishEvent() → 아직 실행 안 하고 보관
    Note over P: 결제하기 메서드 끝 (아직 커밋 전)
    P->>DB: COMMIT ✅
    P->>EL: AFTER_COMMIT → 수강 승인 (REQUIRES_NEW)
    EL->>DB: 수강 UPDATE + COMMIT
    P->>NL: AFTER_COMMIT → 알림 전송
    NL--xP: 💥 알림 실패 → 로그만 남음
    P-->>C: 200 (결제는 이미 확정)
```

> ⚠️ **AFTER_COMMIT 리스너의 예외는 호출한 쪽에 전달되지 않는다.** 이미 커밋된 뒤라 되돌릴 방법도 없다. 콘솔에 로그로만 남는다. "결제는 성공했는데 알림은 안 갔다"를 **누가, 어떻게 알아챌지**는 따로 설계해야 한다. 이 "결과를 알기 어렵다"는 문제가 바로 다음 글(비동기)의 핵심 주제다.

> 💡 **트랜잭션이 없는 곳에서 발행한 이벤트는 기본적으로 무시된다.** `@Transactional` 없는 메서드에서 `publishEvent()`를 하면 리스너가 아예 실행되지 않는다. 그래도 실행하고 싶으면 `@TransactionalEventListener(fallbackExecution = true)`.

---

## 5. 함정 — AFTER_COMMIT 리스너에서 DB를 바꾸면 조용히 사라진다

수강 리스너에는 `@Transactional(propagation = Propagation.REQUIRES_NEW)`가 붙어 있다.

```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
@Transactional(propagation = Propagation.REQUIRES_NEW)   // 완전히 새로운 트랜잭션
public void approve(PaymentCompletedEvent event) {
    enrollmentService.approve(event.enrollmentId());
}
```

**수업 실습**: `REQUIRES_NEW`를 주석 처리하고 다시 결제하면, 콘솔에 "수강 승인됨" 로그는 찍히는데 **DB의 수강은 `APPLIED` 그대로**다. 예외도 나지 않는다.

```mermaid
flowchart TB
    A["결제 트랜잭션 COMMIT 완료"] --> B["하지만 커넥션 · 영속성 컨텍스트는<br/>아직 정리 전 (스레드에 묶여 있음)"]
    B --> C{"리스너가 부른<br/>@Transactional(REQUIRED)"}
    C -->|"REQUIRED (기본)"| D["끝난 트랜잭션에 참여<br/>→ 커밋할 기회가 없음<br/>→ 변경이 조용히 사라짐 ❌"]
    C -->|"REQUIRES_NEW"| E["새 트랜잭션 시작<br/>→ 수강 UPDATE + 자기 커밋 ✅"]
```

커밋은 끝났지만 원래 트랜잭션의 자원은 아직 스레드에 묶여 있다. 이때 기본 전파(`REQUIRED`)인 `@Transactional` 메서드를 부르면 **이미 커밋이 끝난 트랜잭션에 참여한 것처럼** 동작해서, 변경 사항을 커밋할 기회가 다시 오지 않는다.

> 💡 **최신화 메모**: Spring 6.1부터 `@TransactionalEventListener` 메서드에 `@Transactional`을 직접 붙일 때는 **`REQUIRES_NEW` 또는 `NOT_SUPPORTED`만 허용**한다. `REQUIRED`를 붙이면 애플리케이션 시작 시 오류가 난다. 실수를 프레임워크가 막아 주게 된 것이다. (단, 리스너가 부르는 **다른 빈의** `@Transactional(REQUIRED)` 메서드는 막지 못하니, 리스너 쪽에 `REQUIRES_NEW`를 붙이는 습관을 들이자.)

---

## 6. 추가로 알아두면 좋은 것

### 이벤트는 메모리에만 있다 → 서버가 꺼지면 사라진다

스프링 이벤트는 **JVM 메모리 안의 메서드 호출**이다. 결제가 커밋된 직후, AFTER_COMMIT 리스너가 실행되기 전에 서버가 죽으면 **수강 승인 이벤트는 영원히 사라진다.** 결제는 됐는데 수강은 `APPLIED`로 남는다.

| 방법 | 아이디어 |
|---|---|
| **Transactional Outbox 패턴** | 이벤트를 결제와 **같은 트랜잭션으로 DB의 outbox 테이블에 저장**한다. 별도 스케줄러가 outbox를 읽어 처리하고 "완료"로 표시한다. 결제가 커밋됐다면 이벤트도 반드시 남아 있다. |
| **Spring Modulith** | 위 outbox를 프레임워크가 해 준다(Event Publication Registry). 처리되지 않은 이벤트를 재시작 시 다시 발행할 수 있다. |
| **재확인 스케줄러** | "결제 COMPLETED인데 수강 APPLIED인 것"을 주기적으로 찾아 보정한다. (03편의 결제 재확인 스케줄러와 같은 발상) |

> 💡 Spring Modulith의 **`@ApplicationModuleListener`** 는 `@Async` + `@TransactionalEventListener` + `@Transactional(REQUIRES_NEW)`를 한 번에 붙인 어노테이션이다. 이번 수업에서 하나씩 붙여 본 조합이 실무 표준이라는 뜻이다. `@Async`는 다음 글에서 다룬다.

### 무엇을 이벤트로 빼고, 무엇을 남길까

- **핵심 흐름이라 반드시 함께 성공/실패해야 하는 것** → 같은 트랜잭션에 직접 호출로 남긴다. (예: 결제 금액 검증, 재고 차감)
- **확정된 사실에 반응하는 부가 작업** → 이벤트 + AFTER_COMMIT. (예: 알림, 쿠폰·포인트 지급, 통계, 검색 색인)
- 같은 컨텍스트 안의 일까지 이벤트로 쪼개면 흐름을 따라가기 어려워진다. 수업 주석처럼 **"그 사실을 다른 컨텍스트가 알아야 할 때만"** 이벤트로 만든다.

### `@EventListener` vs `@TransactionalEventListener` 한눈에

| | `@EventListener` | `@TransactionalEventListener` |
|---|---|---|
| 실행 시점 | `publishEvent()` 즉시 | 트랜잭션 결과(phase)에 맞춰 |
| 스레드 | 발행한 스레드 | 발행한 스레드 (비동기 아님!) |
| 트랜잭션 | 발행한 트랜잭션에 참여 | AFTER_*는 이미 끝난 뒤 → DB 변경 시 `REQUIRES_NEW` |
| 리스너 예외 | 발행한 쪽까지 롤백 | 발행한 쪽에 전달 안 됨 (로그만) |
| 트랜잭션 없이 발행 | 실행됨 | 무시됨 (`fallbackExecution`) |

> ⚠️ `@TransactionalEventListener`도 **같은 스레드**에서 실행된다. 알림이 3초 걸리면 사용자는 커밋 뒤에도 3초를 더 기다린다. 응답 시간까지 떼어 내려면 다른 스레드에 맡겨야 하고, 그게 다음 글의 `@Async`다.

---

## 정리

```mermaid
flowchart LR
    S1["section01<br/>직접 호출"] -->|"코드 결합 제거"| S2["section02<br/>@EventListener"]
    S2 -->|"트랜잭션 분리"| S3["section03<br/>@TransactionalEventListener<br/>+ REQUIRES_NEW"]
    S3 -->|"스레드 분리"| S4["다음 글<br/>@Async"]
```

- MSA는 운영 · 개발 속도 · 비용 부담이 커서 대부분의 팀은 **모놀리스 안에서 이벤트로 경계를 먼저 나눈다.**
- `ApplicationEventPublisher.publishEvent()` + `@EventListener`로 **결제는 구독자를 모르게** 된다. 쿠폰·알림이 늘어도 결제 코드는 그대로다.
- 하지만 `@EventListener`는 **같은 스레드 · 같은 트랜잭션**이라 리스너 실패가 결제를 롤백시킨다.
- `@TransactionalEventListener(AFTER_COMMIT)`은 결제가 **확정된 뒤** 실행된다. DB를 바꾸는 리스너에는 `REQUIRES_NEW`.
- 이벤트는 메모리에만 있어 유실될 수 있다. 중요한 이벤트는 **Outbox / Spring Modulith / 재확인 스케줄러**로 보완한다.

### 면접에서 나올 만한 질문

**Q. 왜 MSA를 쓰지 않고 이벤트로 결합도를 낮췄나요?**
MSA는 서비스마다 배포 · DB · 모니터링을 따로 운영해야 하고, 분산 트랜잭션 처리 때문에 구현 속도가 느려지며 인프라 비용도 크다. 팀 규모에 비해 과하다고 판단해 모놀리스 안에서 스프링 이벤트로 도메인 경계를 나눴다. 이렇게 나눠 두면 나중에 필요할 때 리스너를 메시지 브로커 소비자로 바꿔 분리하기 쉽다.

**Q. `@EventListener`만 쓰면 알림 실패가 결제를 롤백시키는 이유는?**
`@EventListener`는 발행한 스레드에서 동기로, 같은 트랜잭션 안에서 실행되기 때문이다. 커밋 뒤에 실행되도록 `@TransactionalEventListener`(기본 AFTER_COMMIT)를 쓴다.

**Q. AFTER_COMMIT 리스너에서 저장한 데이터가 DB에 반영되지 않았다면?**
커밋이 끝난 트랜잭션의 자원에 `REQUIRED`로 참여해서 커밋 기회가 없었기 때문이다. 리스너에 `@Transactional(propagation = REQUIRES_NEW)`를 붙여 새 트랜잭션에서 처리한다. Spring 6.1부터는 리스너에 `REQUIRED`를 붙이면 시작 시 오류가 난다.
