---
title: "[REST API] 01. REST API 설계와 응답 — ResponseEntity, 상태 코드, 공통 응답, Swagger 명세서"
date: 2026-12-15
time: "09:01"
section: Study Notes
module: Module 4
categories: [REST API, Spring]
tags: [REST API, ResponseEntity, HTTP 상태 코드, 201 Created, Location, 204 No Content, 404, 409 Conflict, 공통 응답, ProblemDetail, RFC 9457, 멱등성, Swagger, springdoc, OpenAPI, Spring Boot 4]
summary: "URI는 자원, 메서드는 행위로 API를 설계하고, ResponseEntity로 상태 코드·헤더·바디를 직접 제어하는 방법. 같은 실패라도 404와 409를 구분해야 하는 이유, 공통 응답 템플릿과 최신 표준 ProblemDetail(RFC 9457), springdoc으로 Swagger 명세서를 만드는 과정까지"
---

> **이번 글에서 다루는 것**
> 1. **REST 설계 규칙**: URI는 명사(자원), HTTP 메서드는 동사(행위)
> 2. **`ResponseEntity`**: 상태 코드 · 헤더 · 바디를 직접 고르는 3가지 방법
> 3. **상태 코드는 프론트에게 보내는 신호다**: 200 · 201 · 204 · 404 · 409
> 4. **공통 응답 템플릿** `ResponseMessage` 와 최신 표준 **`ProblemDetail`(RFC 9457)**
> 5. **`@RequestBody`** 와 Jackson: key 이름이 곧 약속이다
> 6. **Swagger(springdoc-openapi)** 로 API 명세서 만들기
> 7. 추가로 알아두면 좋은 것: **멱등성**, 응답 DTO 분리, HATEOAS
>
> Module 3까지는 서버가 HTML을 만들어 보냈다(Thymeleaf). Module 4부터는 서버가 **데이터(JSON)만** 보내고 화면은 React·Next.js 같은 프론트가 그린다. 이때 서버와 프론트 사이의 "약속"이 REST API다. 이번 실습은 **20시 정각 티켓 오픈** 상황의 좌석 예매 API로 그 약속을 설계한다.

**실습 환경**: Spring Boot 4.2 · Java 21 · springdoc-openapi 3.2 · DB 없이 `List`를 저장소로 사용

```
module01-rest-api
├── config/SwaggerConfig.java          ← OpenAPI Bean, 경로 정렬, Swagger UI 꾸미기
└── response
    ├── ReservationDTO.java            ← 예매 정보 (no, seat, name, pwd, reservedAt)
    ├── ResponseMessage.java           ← 공통 응답 템플릿 (httpStatusCode, message, data)
    └── ResponseController.java        ← /entity/reservations CRUD + 상태 코드
```

---

## 1. REST 설계 규칙 — "무엇을"은 URI, "어떻게"는 메서드

REST API를 처음 만들면 이렇게 짓기 쉽다.

```
❌ GET  /getReservation?no=1
❌ POST /doReserve
❌ POST /cancelReservation
```

URI에 **동사**가 들어가 있다. REST에서는 URI가 **자원(명사)** 만 가리키고, 그 자원에 **무엇을 할지는 HTTP 메서드**가 말한다.

| 하고 싶은 일 | 메서드 | URI | 성공 | 실패 |
|---|---|---|---|---|
| 예매 목록 | `GET` | `/entity/reservations` | **200** OK | |
| 예매 상세 | `GET` | `/entity/reservations/{no}` | **200** OK | **404** Not Found |
| 예매하기 | `POST` | `/entity/reservations` | **201** Created + `Location` | **409** Conflict (이미 팔린 좌석) |
| 좌석 변경 | `PUT` | `/entity/reservations/{no}` | **200** OK | 404, 409 |
| 예매 취소 | `DELETE` | `/entity/reservations/{no}` | **204** No Content | 404 |

같은 URI(`/entity/reservations/{no}`)가 메서드에 따라 조회·변경·취소로 나뉜다. URI 다섯 개가 아니라 **URI 두 개 × 메서드**로 끝난다.

```mermaid
flowchart LR
    subgraph C["/entity/reservations (컬렉션)"]
        direction TB
        C1["GET → 목록"]
        C2["POST → 새 예매 생성"]
    end
    subgraph I["/entity/reservations/{no} (하나의 자원)"]
        direction TB
        I1["GET → 상세"]
        I2["PUT → 전체 수정"]
        I3["DELETE → 취소"]
    end
    C2 -- "Location 헤더로<br/>새 자원 주소 알려줌" --> I1
```

### 추가로 알아두면 좋은 URI 규칙

- 컬렉션은 **복수형** (`/reservations`), 하나는 그 아래 **식별자** (`/reservations/5`)
- 소문자 + 단어 구분은 **하이픈** (`/seat-maps`), 밑줄·카멜케이스는 피한다
- 검색·정렬·페이지는 경로가 아니라 **쿼리 스트링** (`/reservations?seat=A&page=2&sort=reservedAt`)
- 관계는 계층으로 (`/concerts/3/reservations` = 3번 공연의 예매들), 다만 2단계 이상 깊어지면 읽기 어렵다
- 확장자(`.json`)와 마지막 `/`는 붙이지 않는다

---

## 2. `ResponseEntity` — 응답을 정밀하게 고르는 도구

Module 2에서 `@ResponseBody`로 객체를 돌려주면 Jackson이 JSON으로 바꿔 주고 상태 코드는 늘 200이었다. **`ResponseEntity`** 는 여기에 **상태 코드와 헤더까지** 직접 정할 수 있게 해 주는 응답 객체다.

```mermaid
flowchart LR
    RE["ResponseEntity#60;T#62;"] --> S["① 상태 코드<br/>200 · 201 · 404 · 409 ..."]
    RE --> H["② 헤더<br/>Content-Type · Location ..."]
    RE --> B["③ 바디 (T)<br/>Jackson이 JSON으로 변환"]
```

수업 코드에서 만드는 방법이 세 가지 나왔다.

```java
// 방법 1. 생성자 : 바디, 헤더, 상태 코드를 한 번에
HttpHeaders headers = new HttpHeaders();
headers.setContentType(new MediaType("application", "json", Charset.forName("UTF-8")));
return new ResponseEntity<>(responseMessage, headers, HttpStatus.OK);

// 방법 2. 메서드 체이닝 (가장 많이 쓴다)
return ResponseEntity.ok()
        .headers(headers)
        .body(new ResponseMessage(200, "조회 성공~~", responseMap));

// 방법 3. status()로 상태 코드를 직접 지정 (실패 응답에 자주 쓴다)
return ResponseEntity.status(HttpStatus.NOT_FOUND)
        .body(new ResponseMessage(404, reservationNo + "번 예매 내역은 존재하지 않습니다.", null));
```

자주 쓰는 정적 메서드는 아래와 같다.

| 메서드 | 상태 코드 | 쓰는 곳 |
|---|---|---|
| `ResponseEntity.ok(body)` | 200 | 조회 · 수정 성공 |
| `ResponseEntity.created(uri).build()` | 201 + `Location` | 생성 성공 |
| `ResponseEntity.accepted().build()` | 202 | 접수만 하고 처리는 나중에 (비동기, 이벤트·비동기 시리즈 03편) |
| `ResponseEntity.noContent().build()` | 204 | 삭제 성공, 돌려줄 내용 없음 |
| `ResponseEntity.status(...).body(...)` | 아무거나 | 404 · 409 등 실패 |

> 💡 **최신화 메모: `Content-Type`을 직접 넣을 필요는 거의 없다.** 객체를 바디로 돌려주면 Spring이 `application/json`을 알아서 붙인다. JSON은 표준(RFC 8259)상 **항상 UTF-8**이라 `charset=UTF-8` 파라미터도 의미가 없고, 그래서 예전에 쓰던 `MediaType.APPLICATION_JSON_UTF8` 상수는 Spring 5.2부터 deprecated 되었다. 헤더를 직접 다루는 건 **이미지·파일 다운로드처럼 JSON이 아닌 응답**이나 `Location`, `Cache-Control` 같은 특별한 헤더를 붙일 때다.

### 반환 타입 `ResponseEntity<?>` 를 쓴 이유

`POST`·`PUT`·`DELETE`는 성공하면 바디가 없을 수도 있고(201, 204), 실패하면 `ResponseMessage`를 담는다. 한 메서드가 **여러 모양의 바디**를 돌려줘야 하니 와일드카드 `<?>`로 받았다.

---

## 3. 상태 코드는 프론트에게 보내는 신호다

수업에서 가장 강조한 부분이다. **상태 코드는 프론트가 "어떤 화면을 보여줄지" 결정하는 신호**다. 같은 "실패"라도 이유에 따라 코드가 달라야 사용자에게 맞는 안내를 띄울 수 있다.

### 버그 제보: "없는 예매 번호로 조회했더니 500이 와요"

```java
// ❌ 예전 코드 : 찾는 예매가 없으면 IndexOutOfBoundsException → Spring이 500 응답
ReservationDTO r = reservations.stream().filter(...).toList().get(0);

// ✅ Optional로 "없음"을 표현하고 404로 응답
Optional<ReservationDTO> found = findReservation(reservationNo);
if (found.isEmpty()) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ResponseMessage(404, reservationNo + "번 예매 내역은 존재하지 않습니다.", null));
}
```

500을 받은 프론트는 "서버 점검 중입니다"를 띄운다. 하지만 서버는 멀쩡하다. 진짜 상황은 "그런 예매는 없다"이므로 **404**가 맞다.

### 20시 정각, A-1 좌석을 수만 명이 동시에 누른다

성공하는 사람은 한 명이다. 나머지에게는 무엇을 보내야 할까?

<div style="margin:1.5em 0;overflow-x:auto"><svg viewBox="0 0 720 300" width="100%" role="img" aria-label="이미 팔린 좌석을 예매하려 할 때 500을 보내면 서버 점검 화면, 404를 보내면 없는 좌석 화면이 떠서 모두 거짓 안내가 되고, 409 Conflict를 보내야 이미 선택된 좌석이라는 올바른 안내와 좌석 배치도 새로고침을 할 수 있다" xmlns="http://www.w3.org/2000/svg" style="max-width:720px;font-family:'Pretendard','Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif"><defs><marker id="ra1-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#3a3530"/></marker></defs><rect width="720" height="300" rx="12" fill="#fbf8f1"/><text x="360" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="#2b2724">POST /entity/reservations { "seat": "A-1" } ← 이미 팔린 좌석</text><g stroke-width="1.4"><rect x="30" y="56" width="200" height="56" rx="8" fill="#f8e1dc" stroke="#b5523b"/><rect x="260" y="56" width="200" height="56" rx="8" fill="#f8e1dc" stroke="#b5523b"/><rect x="490" y="56" width="200" height="56" rx="8" fill="#e3f1ee" stroke="#2f7f73"/><rect x="30" y="150" width="200" height="64" rx="8" fill="#fff" stroke="#8a8178"/><rect x="260" y="150" width="200" height="64" rx="8" fill="#fff" stroke="#8a8178"/><rect x="490" y="150" width="200" height="64" rx="8" fill="#fff" stroke="#2f7f73"/></g><g text-anchor="middle"><text x="130" y="80" font-size="16" font-weight="800" fill="#b5523b">500</text><text x="130" y="100" font-size="12" fill="#2b2724">Internal Server Error</text><text x="360" y="80" font-size="16" font-weight="800" fill="#b5523b">404</text><text x="360" y="100" font-size="12" fill="#2b2724">Not Found</text><text x="590" y="80" font-size="16" font-weight="800" fill="#2f7f73">409</text><text x="590" y="100" font-size="12" fill="#2b2724">Conflict</text><text x="130" y="176" font-size="12.5" fill="#2b2724">"서버 점검 중입니다"</text><text x="130" y="198" font-size="11.5" fill="#8a8178">사용자는 계속 새로고침</text><text x="360" y="176" font-size="12.5" fill="#2b2724">"없는 좌석입니다"</text><text x="360" y="198" font-size="11.5" fill="#8a8178">좌석은 분명히 있다</text><text x="590" y="176" font-size="12.5" fill="#2b2724">"이미 선택된 좌석입니다"</text><text x="590" y="198" font-size="11.5" fill="#2f7f73">+ 좌석 배치도 새로고침</text></g><g stroke="#3a3530" stroke-width="1.5"><line x1="130" y1="112" x2="130" y2="148" marker-end="url(#ra1-a)"/><line x1="360" y1="112" x2="360" y2="148" marker-end="url(#ra1-a)"/><line x1="590" y1="112" x2="590" y2="148" marker-end="url(#ra1-a)"/></g><text x="130" y="246" text-anchor="middle" font-size="13" font-weight="700" fill="#b5523b">✗ 거짓말</text><text x="360" y="246" text-anchor="middle" font-size="13" font-weight="700" fill="#b5523b">✗ 거짓말</text><text x="590" y="246" text-anchor="middle" font-size="13" font-weight="700" fill="#2f7f73">✓ 사실대로</text><text x="360" y="280" text-anchor="middle" font-size="12" fill="#5a534c">409 = "요청은 올바르지만, 지금 서버의 상태와 충돌해서 처리할 수 없다"</text></svg></div>

```java
if (isSeatTaken(newReservation.getSeat(), 0)) {
    return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(new ResponseMessage(409, newReservation.getSeat() + " 좌석은 이미 예매되었습니다.", null));
}
```

### 성공도 종류가 있다: 201 + `Location`, 204

```java
// 예매 성공 : 201 Created + "새로 만든 자원의 주소"
return ResponseEntity
        .created(URI.create("/entity/reservations/" + newReservationNo))
        .build();

// 예매 취소 성공 : 204 No Content = "성공했고, 더 돌려줄 내용은 없다"
return ResponseEntity.noContent().build();
```

프론트는 `Location` 헤더 주소로 바로 상세 조회를 하거나 "예매 완료" 화면으로 이동할 수 있다. 수정 성공은 **201이 아니다**. 새 자원이 생긴 게 아니므로 200(바디 있음) 또는 204(바디 없음)를 쓴다.

### 상태 코드 한눈에 보기

| 코드 | 의미 | 이번 실습 / 자주 헷갈리는 점 |
|---|---|---|
| 200 OK | 성공, 바디 있음 | 조회 · 좌석 변경 |
| 201 Created | 새 자원 생성 | 예매하기, `Location` 헤더 함께 |
| 202 Accepted | 접수됨, 처리는 아직 | 외부 결제처럼 오래 걸리는 작업 (시리즈 03편) |
| 204 No Content | 성공, 바디 없음 | 예매 취소 |
| 400 Bad Request | 요청 형식이 틀림 | 필수값 누락, 타입 오류 (`@Valid` 실패) |
| 401 Unauthorized | **누군지 모름** (인증 필요) | 로그인 안 함 |
| 403 Forbidden | **누군지 알지만 권한 없음** | 남의 예매를 취소하려 함 |
| 404 Not Found | 자원이 없음 | 없는 예매 번호 |
| 409 Conflict | 서버 상태와 충돌 | 이미 팔린 좌석 |
| 422 Unprocessable Content | 형식은 맞지만 업무 규칙 위반 | 400과 섞어 쓰는 팀도 많다. 팀 규칙을 정하자 |
| 500 Internal Server Error | 서버 내부 오류 | **개발자가 예상하지 못한 예외**에만 나와야 한다 |

> ⚠️ **"500이 나왔다 = 우리가 처리하지 못한 예외가 있다"** 는 뜻이다. 예상할 수 있는 실패(없음, 충돌, 권한 없음)는 모두 4xx로 바꿔서 응답하는 것이 API 설계의 기본이다.

---

## 4. 공통 응답 템플릿 — 실패도 "약속한 모양"으로

여러 개발자가 각자 API를 만들면 응답 모양이 제각각이 된다. 그래서 수업에서는 **모든 응답을 같은 틀**에 담았다.

```java
@Schema(description = "공통 응답 템플릿")
public class ResponseMessage {
    private int httpStatusCode;          // 200, 404, 409 ...
    private String message;              // "예매 목록 조회 성공!"
    private Map<String, Object> data;    // 실제 데이터 (실패 시 null)
}
```

```json
// 성공
{ "httpStatusCode": 200, "message": "조회 성공~~", "data": { "reservation": { "no": 1, "seat": "A-1", ... } } }

// 실패
{ "httpStatusCode": 409, "message": "A-1 좌석은 이미 예매되었습니다.", "data": null }
```

프론트는 성공이든 실패든 `message`를 꺼내 토스트로 띄우면 된다. 국내 팀에서 아주 흔히 쓰는 방식이다.

### 최신화: 에러 응답의 표준 `ProblemDetail` (RFC 9457)

에러 응답 모양을 팀마다 따로 정하지 않도록 **표준**이 있다. RFC 7807을 2023년에 개정한 **RFC 9457 "Problem Details for HTTP APIs"** 이고, Spring 6부터 **`ProblemDetail`** 클래스로 기본 지원한다(Spring Boot 4도 그대로).

```json
// Content-Type: application/problem+json
{
  "type": "https://api.example.com/errors/seat-taken",
  "title": "Seat Already Taken",
  "status": 409,
  "detail": "A-1 좌석은 이미 예매되었습니다.",
  "instance": "/entity/reservations"
}
```

컨트롤러마다 `if (...) return status(404)...` 를 반복하는 대신, **예외를 던지고 한 곳에서 응답으로 바꾸는** 구조로 많이 정리한다. Module 2에서 배운 `@ControllerAdvice` + `@ExceptionHandler`의 REST 버전이다.

```java
// 1. 컨트롤러는 "무슨 일이 일어났는지"만 예외로 던진다
ReservationDTO found = findReservation(no)
        .orElseThrow(() -> new ReservationNotFoundException(no));

// 2. 한 곳에서 상태 코드 + ProblemDetail 로 바꾼다
@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ReservationNotFoundException.class)
    public ProblemDetail notFound(ReservationNotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(SeatTakenException.class)
    public ProblemDetail conflict(SeatTakenException e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
        pd.setTitle("Seat Already Taken");
        pd.setProperty("seat", e.getSeat());   // 확장 필드도 넣을 수 있다
        return pd;
    }
}
```

```yaml
# Spring 기본 예외(400 타입 오류, 405 메서드 없음 등)도 ProblemDetail 형식으로 응답
spring:
  mvc:
    problemdetails:
      enabled: true
```

| | 공통 응답 템플릿 (`ResponseMessage`) | `ProblemDetail` (RFC 9457) |
|---|---|---|
| 정하는 곳 | 우리 팀 | 국제 표준 |
| 성공 응답 | 같은 틀에 감싼다 | 감싸지 않는다 (자원을 그대로) |
| 상태 코드 | 헤더 + 바디에 중복 | 헤더 + `status` 필드 |
| 장점 | 프론트가 항상 같은 키로 읽음 | 외부 공개 API·다른 팀과 맞추기 쉬움, Spring 기본 지원 |

> 💡 둘 중 무엇이 정답이라기보다 **팀 안에서 하나로 통일하는 것**이 중요하다. 면접에서 공통 응답을 물으면 "우리 팀은 이렇게 감쌌고, 에러는 RFC 9457 표준도 알고 있다" 정도로 답하면 좋다.

---

## 5. `@RequestBody` — key 이름이 곧 약속이다

```java
@PostMapping("/reservations")
public ResponseEntity<?> reserve(@RequestBody ReservationDTO newReservation) { ... }
```

`@RequestBody`는 요청 바디의 **JSON을 객체로** 바꿔 준다(Jackson). 이때 **JSON의 key와 DTO의 필드 이름이 같아야** 값이 들어간다.

```json
{ "seat": "C-3", "name": "홍길동", "pwd": "5555" }     ✅ 모두 들어감
{ "seatNo": "C-3", "name": "홍길동", "pwd": "5555" }   ⚠️ 에러 없이 seat = null
```

key가 틀려도 **에러가 나지 않고 조용히 `null`** 이 들어간다. 그래서 프론트와 key 이름을 명세서로 약속해야 하고, 그 명세서가 다음 장의 Swagger다.

### 추가로 알아두면 좋은 것

- **Spring Boot 4는 Jackson 3**을 쓴다. 패키지가 `com.fasterxml.jackson` → `tools.jackson`으로 바뀌었으니, 커스텀 직렬화 코드를 옮길 때 import를 확인하자. (어노테이션 `@JsonProperty` 등은 그대로 `com.fasterxml.jackson.annotation`)
- **요청 DTO와 응답 DTO를 나누자.** 수업 DTO는 하나로 요청·응답을 모두 처리해서 **목록 조회 응답에 비회원 비밀번호(`pwd`)까지 그대로 나간다.** 실무라면 `ReservationRequest`(seat, name, pwd)와 `ReservationResponse`(no, seat, name, reservedAt)로 분리한다. Java `record`로 만들면 짧다.
- 서버가 정하는 값(`no`, `reservedAt`)은 클라이언트가 보내도 무시하고 서버가 덮어쓴다. 수업 코드도 `setNo`, `setReservedAt`으로 덮어썼다.
- 컨트롤러 필드의 `ArrayList`는 **여러 요청 스레드가 동시에** 건드리므로 안전하지 않다. 수업 주석처럼 진짜 티켓팅은 DB 잠금(Lock)이나 유니크 제약으로 "한 명만 성공"을 보장한다.

---

## 6. Swagger(springdoc-openapi) — 기획자·QA·프론트가 함께 보는 명세서

API를 만들면 "어떤 URI에, 무엇을 보내면, 무엇이 오는지"를 문서로 알려야 한다. **springdoc-openapi**는 컨트롤러 코드를 읽어서 **OpenAPI 명세(JSON)** 와 **Swagger UI(웹 테스트 화면)** 를 자동으로 만들어 준다.

```gradle
// Spring Boot 4 → springdoc 3.x (Boot 3 는 2.x)
implementation 'org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.1'
```

```mermaid
flowchart LR
    A["컨트롤러 코드<br/>@Operation · @ApiResponses · @Schema"] --> B["springdoc"]
    B --> C["/v3/api-docs<br/>OpenAPI 명세 JSON"]
    B --> D["/swagger-ui/index.html<br/>웹 화면 + Try it out"]
    C --> E["프론트 타입 자동 생성<br/>(openapi-generator 등)"]
```

### 명세서 정보와 API 설명 달기

```java
@Bean
public OpenAPI openAPI() {
    return new OpenAPI()
            .components(new Components())
            .info(new Info()
                    .title("예매 API 명세서")
                    .description("기획자, QA, 프론트, 백엔드 개발자들이 확인하는 명세서")
                    .version("v.1.0.0"));
}
```

```java
@Tag(name = "예매 도메인 API", description = "예매 관련 CRUD API 모음")
public class ResponseController {

    @Operation(summary = "예매 번호로 예매 1건 조회", description = "예매 확인 페이지에 활용된다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "예매 내역 조회 성공",
                content = @Content(schema = @Schema(implementation = ResponseMessage.class))),
        @ApiResponse(responseCode = "404", description = "존재하지 않는 예매 번호",
                content = @Content(schema = @Schema(implementation = ResponseMessage.class)))
    })
    @GetMapping("/reservations/{reservationNo}")
    public ResponseEntity<ResponseMessage> findReservationByNo(
            @Parameter(description = "조회할 예매 번호", example = "1") @PathVariable int reservationNo) { ... }
}
```

| 어노테이션 | 붙이는 곳 | 역할 |
|---|---|---|
| `@Tag` | 컨트롤러 | API 묶음(도메인) 이름 |
| `@Operation` | 메서드 | API 한 줄 요약 · 설명 |
| `@ApiResponses` / `@ApiResponse` | 메서드 | **가능한 응답 케이스** (200, 404, 409, 500 ...) |
| `@Parameter` | 파라미터 | 경로 변수·쿼리 설명, 예시값 |
| `@Schema` | DTO 클래스·필드 | 필드 설명, 예시, `accessMode = READ_ONLY`(서버가 정하는 값) |

`@ApiResponses`에 **실패 케이스까지** 적어 두는 것이 핵심이다. 프론트는 명세서만 보고 "409가 오면 좌석 배치도를 새로고침한다"는 처리를 미리 만들 수 있다.

### `application.yaml` 로 Swagger UI 다듬기

```yaml
springdoc:
  swagger-ui:
    tags-sorter: alpha              # 태그 이름순 정렬
    filter: true                    # 상단 검색창
    display-request-duration: true  # Try it out 응답 시간 표시
    default-models-expand-depth: 1  # 하단 Schemas는 1단계만 펼침
```

수업에서는 `OpenApiCustomizer`로 **경로 이름순 정렬**을 하고, `SwaggerIndexTransformer`로 Swagger UI의 `index.css` 뒤에 우리 CSS를 이어 붙여 화면을 꾸몄다. 라이브러리(jar) 안의 파일은 직접 고칠 수 없으니 "내려보낼 때 끼워 넣는" 방식이다.

> ⚠️ **운영 서버에서는 Swagger를 끄거나 막자.** 명세서는 공격자에게도 훌륭한 지도다. `springdoc.api-docs.enabled=false`, `springdoc.swagger-ui.enabled=false`를 운영 프로필에 넣거나, Spring Security로 관리자만 접근하게 한다.

---

## 7. 추가로 알아두면 좋은 것

### 멱등성(Idempotency) — 같은 요청을 여러 번 보내도 결과가 같은가

네트워크가 끊겨 응답을 못 받으면 프론트나 서버는 **같은 요청을 다시 보낸다**(재시도). 이때 "두 번 보내도 괜찮은가"가 멱등성이다. 이벤트·비동기 시리즈 03편의 **결제 재시도**에서 다시 핵심으로 나온다.

| 메서드 | 안전 (서버 상태 안 바꿈) | 멱등 | 두 번 보내면 |
|---|---|---|---|
| GET | ✅ | ✅ | 같은 조회 두 번 |
| PUT | ❌ | ✅ | "A-3으로 바꿔라" 두 번 → 결과는 A-3 그대로 |
| DELETE | ❌ | ✅ | 두 번째는 404지만 **서버 상태**는 같다 (이미 없음) |
| POST | ❌ | ❌ | **예매가 두 건** 생길 수 있다 → 멱등 키 필요 |
| PATCH | ❌ | 경우에 따라 | "포인트 +100" 같은 패치는 멱등이 아니다 |

> 💡 PUT은 자원 **전체**를 보낸 값으로 바꾸고(빠진 필드는 비워짐), 일부 필드만 바꿀 때는 **PATCH**를 쓴다. 수업의 좌석 변경은 seat · name · pwd를 모두 덮어쓰므로 PUT이 맞다.

### HATEOAS와 REST 성숙도

실습 프로젝트에는 `spring-boot-starter-hateoas`가 들어 있다. HATEOAS는 응답에 **"다음에 할 수 있는 행동의 링크"** 를 담는 것이다.

```json
{ "no": 5, "seat": "C-3",
  "_links": { "self": { "href": "/entity/reservations/5" },
              "cancel": { "href": "/entity/reservations/5", "method": "DELETE" } } }
```

```mermaid
flowchart LR
    L0["Level 0<br/>URI 하나에 POST만"] --> L1["Level 1<br/>자원별 URI"]
    L1 --> L2["Level 2<br/>HTTP 메서드 + 상태 코드"]
    L2 --> L3["Level 3<br/>HATEOAS 링크"]
    style L2 fill:#e3f1ee,stroke:#2f7f73
```

리처드슨 성숙도 모델에서 대부분의 실무 API는 **Level 2(메서드 + 상태 코드)** 에 머문다. 이번 실습도 Level 2를 제대로 지키는 것이 목표였다. Level 3은 "이런 것이 있다" 정도로 알아 두면 충분하다.

---

## 정리

```mermaid
flowchart TB
    Q["요청 도착"] --> U{"URI = 자원(명사)<br/>메서드 = 행위"}
    U --> P["처리"]
    P -->|"조회·수정 성공"| S200["200 + 바디"]
    P -->|"생성 성공"| S201["201 + Location"]
    P -->|"삭제 성공"| S204["204"]
    P -->|"없음"| S404["404"]
    P -->|"상태 충돌"| S409["409"]
    P -->|"예상 못 한 예외"| S500["500 (없어야 정상)"]
```

- REST는 **URI = 자원, 메서드 = 행위**. URI에 동사를 넣지 않는다.
- `ResponseEntity`로 **상태 코드 · 헤더 · 바디**를 고른다. 실무에선 메서드 체이닝을 가장 많이 쓴다.
- 상태 코드는 **프론트가 화면을 고르는 신호**다. 예상 가능한 실패는 4xx로 사실대로 알린다.
- 응답 모양은 팀 안에서 통일한다. 에러는 표준 **`ProblemDetail`(RFC 9457)** 도 선택지다.
- Swagger 명세서에 **실패 케이스까지** 적어야 프론트가 미리 대응할 수 있다.

### 면접에서 나올 만한 질문

**Q. 이미 팔린 좌석 예매 요청에 어떤 상태 코드를 주나요? 왜 500이나 404가 아닌가요?**
409 Conflict다. 요청 형식은 올바르지만 "이미 예매됨"이라는 서버의 현재 상태와 충돌하기 때문이다. 500은 서버 고장, 404는 자원이 없다는 뜻이라 프론트가 잘못된 안내를 띄우게 된다.

**Q. POST로 생성에 성공하면 어떻게 응답하나요?**
201 Created와 함께 `Location` 헤더에 새로 만든 자원의 URI를 담는다. 바디는 비우거나 생성된 자원을 담는다.

**Q. PUT과 PATCH, 멱등성 차이는?**
PUT은 자원 전체를 교체하므로 여러 번 보내도 결과가 같다(멱등). PATCH는 일부 변경이고, "+100"처럼 상대적인 변경이면 멱등이 아니다. POST도 멱등이 아니어서 재시도 시 중복 생성을 막으려면 멱등 키가 필요하다.
