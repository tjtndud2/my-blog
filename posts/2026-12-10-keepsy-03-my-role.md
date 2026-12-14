---
title: "현장 규칙을 결정하고 화면까지 지키기 — Keepsy에서 도메인 전문가로 맡은 일"
date: 2026-12-10
time: "18:03"
section: Projects
module: Module 3
categories: [Project]
tags: [Keepsy, 도메인전문가, 결정체크리스트, 데이터설계, API계약, 409, api.ts, useLoad, 응답경쟁, 폴링, 디버깅, CI, 코드리뷰, 회고]
summary: "뷰티샵 CRM Keepsy에서 도메인 전문가로서 초안 규칙 3건(C7·C12·C17)을 바꾸고, 그 규칙을 데이터 구조·API 계약(고객 삭제 익명화, 임시 휴무일 409)으로 옮기고, api.ts·useLoad로 실패에 강한 화면을 만들고, 캠페인 목록 오류를 7단계로 고치고, 프론트 CI와 61건 리뷰로 팀에 기여한 과정"
---

> **TL;DR**
> - 저는 Module 3 팀 프로젝트 **Keepsy**(뷰티샵 CRM, 팀 tuktak-lab)에서 **도메인 전문가**를 맡았고, 프론트엔드 구현도 함께 했습니다.
> - **서비스 설계**: 결정 체크리스트에서 초안 3건을 바꿨습니다. 예약 겹침은 경고 대신 *처음부터 고를 수 없게*(C7), 고객 삭제는 ID를 끊는 대신 *식별 정보만 비우기*(C12), 응답 속도는 "2초 이내" 대신 *구조 점검 4항목*(C17).
> - **FE 구현**: 모든 화면이 거치는 API 래퍼 `api.ts`와, 늦게 도착한 응답을 버리는 작은 훅 `useLoad`를 만들었습니다.
> - **디버깅**: 발송 중 캠페인 목록이 폴링 한 번 실패로 오류 화면에 갇히는 버그(#491)를 재현 → 원인 → 수정 → 재검증 → 재발 방지 7단계로 고쳤습니다(PR #503 · #504 · #505).
> - **조직 기여**: `api.ts`는 **48개 파일**에서 쓰이고 그중 **29개는 동료가 만든 파일**입니다. 프론트 CI(#205 · #359 · #366)를 구현했고, 팀원 4명 전원의 PR을 **61건 리뷰**했습니다.

**Keepsy 프로젝트 시리즈**: 01. 프로젝트 소개 · 쇼케이스 → 02. 기획 · 설계 → **03. 도메인 전문가로 맡은 일** → 04. 운영 · 관측 개선 → 05. 트러블슈팅 · 협업 회고 → 06. 기획 과정 기록

---


<div style="margin:1.5em 0;border:1px solid var(--border);border-radius:12px;padding:.75rem 0 .25rem;background:var(--bg-light)"><div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:0 1rem;font-size:.9rem"><strong>📑 발표 자료 — 최종 발표 · 개인 (2026.12.10)</strong><span style="color:var(--text-light);font-size:.8rem;white-space:nowrap">7장 · 옆으로 넘겨 보세요 →</span></div><div style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 4%;-webkit-overflow-scrolling:touch"><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/01.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 1/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">1 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/02.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 2/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">2 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/03.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 3/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">3 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/04.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 4/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">4 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/05.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 5/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">5 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/06.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 6/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">6 / 7</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-personal/07.jpg" alt="최종 발표 · 개인 (2026.12.10) 슬라이드 7/7" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">7 / 7</div></div></div></div>

## 1. 역할 소개

Keepsy는 네일 · 속눈썹 · 왁싱 · 반영구 같은 뷰티샵이 **고객 방문 기록으로 다음 방문을 예측하고, 재방문 캠페인을 보내고, 매출을 분석**하는 CRM입니다. 백엔드는 Spring Boot, 프론트는 Next.js(정적 빌드) + TypeScript입니다.

저는 팀에서 **도메인 전문가**였습니다. 한 문장으로 줄이면 이렇습니다.

> 뷰티샵 현장의 규칙을 정하고, 그 규칙이 화면에서도 흔들리지 않게 구현했습니다.

규칙을 문서로만 정하면 구현하는 사람마다 해석이 달라집니다. 그래서 저는 "결정 → 데이터 구조 · API 계약 → 화면 → 검사"까지 한 줄로 이어지게 하는 것을 제 일로 봤습니다. 이 글도 최종 개인 발표의 평가 항목 순서대로 정리합니다.

```mermaid
flowchart LR
  A["현장 규칙 결정\n결정 체크리스트 C7 · C12 · C17"] --> B["데이터 구조 · API 계약\n삭제 익명화 · 409 conflict"]
  B --> C["FE 구현\napi.ts · useLoad"]
  C --> D["디버깅\n캠페인 목록 오류 고정"]
  D --> E["조직 기여\n공통 코드 · CI · 리뷰"]
```

| 평가 항목 | 제가 한 일 | 근거 |
|---|---|---|
| 서비스 설계 | 초안 규칙 3건 변경, 데이터 처리 표 · 오류 계약 정리 | 결정체크리스트 C7 · C12 · C17, PR #663 |
| FE 구현 | API 호출 래퍼, 응답 경쟁을 막는 훅 | PR #168 · #361 · #364 |
| 디버깅 | 캠페인 목록 오류 고정 버그 | 이슈 #491, PR #503 · #504 · #505 |
| 조직 기여 | 공통 코드, 프론트 CI, 리뷰 | PR #205 · #359 · #366, 리뷰 61건 |

---

## 2. 서비스 설계 — 초안을 바꾼 결정 3건

Keepsy는 기획 단계에서 정해야 할 값들을 **결정 체크리스트**에 모아 두고, 항목마다 "현재 초안 → 왜 이 값인가 → 문제였던 점 → 선택지 → 결정"을 적었습니다. 저는 그중 초안의 전제가 틀렸거나 검증할 수 없던 세 가지를 바꿨습니다(모두 2026-11-21 결정).

| ID | 주제 | 초안 | 결정 | 실패 지점 · 효과 |
|---|---|---|---|---|
| C7 | 예약 겹침 | 경고만 하고 저장은 허용 | 예약된 시간은 **처음부터 고를 수 없게** | 화면이 뚫려도 서버가 저장 때 재검사 · 스탭 단위 잠금 |
| C12 | 고객 삭제 | (선택지 2) `customer_id`를 NULL로 끊기 → 재방문율 · 신규 고객 수가 변함 | 식별 정보만 비운 **「삭제됨」 행 유지** | 매출 · 방문 통계 그대로, 쿼리에 NULL 처리 불필요 |
| C17 | 응답 속도 | "주요 화면 2초 이내" → 무엇을 재는지 없음 | **구조 점검 4항목** (페이징 · 인덱스 · N+1 · 진행 표시) | 팀 인덱스 측정의 기준이 됨 |

### 2-1. C7 — 예약 겹침: 경고가 아니라 "고를 수 없게"

초안은 "젤이 굳는 동안 다른 손님을 받는 등 일부러 겹치게 잡는 경우가 흔하다"는 전제로 **경고만 하고 저장은 허용**했습니다. 하지만 이 전제가 틀렸습니다. 실제 매장은 한 스탭이 한 번에 한 손님만 받고, 겹침은 **실수로 같은 시간에 두 손님을 잡는 사고**뿐입니다. 그리고 Keepsy는 워크인을 받지 않고 모든 방문을 사전 예약으로 받기 때문에, 예약이 서비스 안에서 정확해야 방문 기록과 예측이 이어집니다.

그래서 네이버 예약처럼 **이미 예약된 시간은 선택지에 나오지 않게** 했습니다. 그런데 화면에서 숨기는 것만으로는 부족합니다. 두 화면에서 동시에 같은 시간을 고르면 둘 다 "빈 시간"으로 보이기 때문입니다.

```mermaid
sequenceDiagram
  participant A as 화면 A (원장)
  participant B as 화면 B (스탭)
  participant S as 서버
  participant DB as DB
  A->>S: 14시 예약 저장
  S->>DB: 스탭 행 잠금 (FOR UPDATE)
  B->>S: 같은 스탭 14시 예약 저장
  S->>DB: 스탭 행 잠금 시도 - 대기
  S->>DB: A 요청 - 겹침 검사 통과, 저장 후 커밋
  DB-->>S: 잠금 해제
  S-->>A: 저장 완료
  S->>DB: B 요청 - 겹침 검사, 이미 14시 예약 있음
  S-->>B: 거부 (겹치는 예약)
```

이렇게 **화면은 고를 수 없게, 서버는 저장할 때 다시 검사하고 스탭 단위로 잠그게** 두 겹으로 막았습니다.

### 2-2. C12 — 고객 삭제: ID를 끊지 않고 식별 정보만 비우기

초안 원칙은 "식별 정보는 지우고 금액 통계만 남긴다"였지만, **무엇을 지우고 무엇을 남기는지**가 없어서 구현하는 사람마다 달라질 수 있었습니다. 두 선택지를 비교했습니다.

| 선택지 | 장점 | 단점 |
|---|---|---|
| 1. 고객 행을 식별 정보 없는 빈 행으로 남김 | 외래키가 그대로라 과거 매출 · 방문 수 · 신규 고객 수 · 재방문율이 모두 그대로. NULL 처리 불필요 | 한 사람의 방문이 묶여 남음 (누구인지는 알 수 없음) |
| 2. 결제 · 방문의 `customer_id`를 NULL로 | 익명성이 더 강함 | 과거 재방문율 · 신규 고객 수가 바뀌고, 쿼리마다 NULL 처리 필요 |

고객 한 명을 지웠다고 "지난달 매출"이나 "지난달 재방문율"이 바뀌면 안 된다고 보고 **1번**을 골랐습니다. 구체적인 처리 표는 3장에서 다룹니다.

### 2-3. C17 — 응답 속도: 숫자 대신 구조 점검

초안은 "고객 1만 명 매장 기준 주요 화면 2초 이내"였습니다. 그럴듯해 보이지만 **서버 응답인지 화면 표시인지, 어떤 화면인지, 어떤 환경인지**가 없어 통과 여부를 판단할 수 없습니다. 게다가 MVP는 모의 데이터로 진행해서, 시간을 재도 실제 매장 성능을 말해 주지 못합니다.

반면 데이터가 많아지면 느려지는 **원인**(페이징 없음, 인덱스 누락, N+1)은 모의 데이터에서도 똑같이 드러납니다. 그래서 시간 수치를 빼고 점검 항목으로 바꿨습니다.

| 점검 항목 | 확인 방법 |
|---|---|
| 목록 API는 모두 페이징한다 | 코드 리뷰 |
| 주요 조회 쿼리는 인덱스를 사용한다 | MySQL `EXPLAIN` |
| 목록 화면에 N+1 쿼리가 없다 | 쿼리 로그로 화면당 쿼리 수 확인 |
| CSV 일괄 등록 · 캠페인 발송 · 다운로드는 진행 상태를 표시한다 | 화면 확인 |

이 기준으로 팀의 인덱스 튜닝이 진행됐고, 결과는 **조회 최대 64배**였습니다. 이 숫자는 제가 잰 것이 아니라 팀의 측정 결과이고, 화면 속도가 아니라 **DB 조회 시간** 기준입니다. 저는 그 측정의 기준을 정했습니다.

### 추가로 알아두면 좋은 것 — "경고" vs "차단", 그리고 "숫자 목표"

- **경고는 결국 무시된다**: 바쁜 매장에서 경고창은 습관적으로 [확인]을 누르게 됩니다. 실수로만 생기는 상태라면 경고보다 **그 상태를 만들 수 없게** 하는 편이 낫습니다.
- **화면 검증은 편의, 서버 검증은 보장**: 화면은 개발자 도구로 우회하거나, 다른 화면과 동시에 저장하는 상황을 알 수 없습니다. 규칙은 반드시 서버에도 있어야 합니다.
- **비관적 락(`SELECT … FOR UPDATE`)**: 행을 읽으면서 잠가, 트랜잭션이 끝날 때까지 다른 트랜잭션이 같은 행을 잠그지 못하게 합니다. "검사하고 저장하기" 사이에 다른 요청이 끼어드는 것을 막는 가장 직관적인 방법입니다.
- **검증할 수 없는 목표는 목표가 아니다**: "2초"처럼 정밀해 보이는 숫자도 측정 조건이 없으면 통과 여부를 말할 수 없습니다. 측정할 수 없다면 원인을 점검 항목으로 바꾸는 것이 실무적인 대안입니다.

---

## 3. 데이터 구조 · 흐름 · API 계약

결정을 문장으로만 남기면 구현에서 흔들립니다. 그래서 두 결정을 **테이블별 처리**와 **오류 응답 모양**으로 옮겼습니다.

### 3-1. C12 고객 삭제 — 테이블별 처리 (FR-CUS-10 · 12)

```mermaid
flowchart TB
  DEL["고객 삭제 요청\n(원장 PIN)"] --> LOCK["고객 행 잠금"]
  LOCK --> KEEP
  LOCK --> BLANK
  LOCK --> DROP
  LOCK --> CANCEL
  subgraph KEEP["그대로 유지 (통계용)"]
    P["payment"]
    V["visit · visit_service"]
    PS["prediction_snapshot"]
    AL["access_log (법정 보관)"]
  end
  subgraph BLANK["행은 남기고 식별 정보만 비움"]
    C["customer\n이름 · 연락처 · 주의사항 등 NULL, 상태 '삭제됨'"]
    CM["campaign_message\n수신 번호 · 치환된 본문 비움"]
  end
  subgraph DROP["행 삭제"]
    CO["consent"]
    PH["photo (파일도 저장소에서 삭제)"]
    CN["consult_note · preference_tag"]
    CP["customer_prediction"]
  end
  subgraph CANCEL["자동 취소"]
    R["남은 확정 reservation\n그 시간을 다시 풀어 줌 (C7)"]
  end
```

결과적으로 남는 결제 · 방문은 "누구인지 알 수 없는" 기록이라 매출 통계에만 쓰입니다. 같은 번호로 다시 등록하면 예전 기록과 연결하지 않고 **새 고객**으로 만들고, 백업으로 DB를 복구하면 복구 시점 이후 삭제된 고객을 다시 같은 방식으로 지웁니다(2026-11-23 보완).

이 표는 백엔드 `CustomerService.delete`에 그대로 옮겨졌습니다(아래는 줄인 코드).

```java
/**
 * 고객 삭제(파기) (FR-CUS-10 · 12, C12). 한 트랜잭션에서 다른 도메인 데이터를 정리하고,
 * 상담 메모 · 취향 태그 · 동의 이력 · 사진을 지운 뒤 식별 정보를 비운다. 결제 · 방문 · 시술 · 예측 스냅샷은 남긴다.
 */
@Transactional
public void delete(long shopId, long customerId) {
    // 동의 · 주의사항 저장과 같은 고객 행 잠금. 예약 생성 · 고객 연결도 이 잠금이 풀릴 때까지 기다린다
    Customer customer = customerRepository
            .findForUpdateByIdAndShopIdAndStatus(customerId, shopId, Customer.Status.ACTIVE)
            .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    deletionRefs.eraseElsewhere(shopId, customerId);   // 예약 취소 · 예측 삭제 · 발송 기록 비움 · 방문 메모 삭제
    jdbc.update("DELETE FROM consult_note WHERE shop_id = :shopId AND customer_id = :customerId", p);
    preferenceTagRepository.deleteCustomerTags(shopId, customerId);
    jdbc.update("DELETE FROM consent WHERE ... ORDER BY id DESC", p); // 정정 행부터 지운다
    photoFiles.deleteCustomerPhotos(shopId, customerId);
    customer.erase();                                  // 식별 정보 NULL, status = DELETED
    accessLogger.record(FeatureKey.OWNER_PIN, AccessLogger.CUSTOMER, customerId, Action.DELETE);
}
```

```java
// Customer.java — 행은 남기고 사람을 알아볼 수 있는 값만 비운다
void erase() {
    name = null;
    phone = null;
    gender = null;
    birthYear = null;
    birthDate = null;
    preferredLanguage = null;
    serviceCaution = null;
    healthCaution = null;
    preferenceMemo = null;
    status = Status.DELETED;
}
```

> 제 몫은 이 코드가 따르는 "무엇을 지우고 무엇을 남기는가" 표를 정한 것입니다. 표가 있었기 때문에 나중에 방문 메모(`visit_note`)가 새로 생겼을 때도 "자유 서술 메모는 개인정보이므로 삭제 대상"이라고 바로 보완(F61)할 수 있었습니다.

### 3-2. 임시 휴무일 — 그날 예약이 남아 있으면 막기 (FR-SET-07, PR #663)

C7에는 "이미 예약이 있는 날을 휴무로 지정하면 **예약 목록을 보여 주고 자동 취소는 하지 않는다**"는 규칙이 있습니다. 손님과 약속한 예약을 시스템이 임의로 지우면 안 되기 때문입니다. 원장님이 직접 옮기거나 취소해야 합니다.

이 규칙을 저는 **화면과 서버 두 단계**로 구현했습니다(이슈 #644, PR #663).

```mermaid
sequenceDiagram
  participant U as 원장
  participant F as 휴무일 화면
  participant S as 서버
  U->>F: 날짜와 대상(매장 또는 스탭) 선택
  F->>S: GET /api/reservations (그날 하루)
  S-->>F: 그날 예약 목록
  F->>F: 지금 이후의 확정 예약만 골라 표시
  alt 확정 예약이 남아 있음
    F-->>U: 예약 목록 표시, 등록 버튼 비활성
    U->>F: 다른 탭에서 예약을 옮기거나 취소한 뒤 돌아옴
    F->>S: focus · visibilitychange 때 다시 조회
  else 예약 없음
    U->>F: 등록 클릭
    F->>S: POST /api/day-offs
    alt 그 사이 새 예약이 잡힘
      S-->>F: 409 conflict + details(충돌 예약 목록)
      F-->>U: 목록을 서버가 준 목록으로 교체
    else 충돌 없음
      S-->>F: 성공, 휴무일 id
    end
  end
```

왜 등록 버튼을 누른 뒤가 아니라 **날짜를 고르자마자** 목록을 보여 줄까요? 등록 API는 충돌이 없으면 바로 저장해 버리므로 "확인용"으로 부를 수 없기 때문입니다. 그래서 화면이 먼저 그날 예약을 조회합니다.

그래도 화면이 목록을 본 **뒤에** 다른 스탭이 그날 예약을 새로 잡을 수 있습니다. 이 틈은 서버가 막습니다. 응답 계약은 다음과 같습니다(값은 모양을 보여 주기 위한 예시).

```text
POST /api/day-offs  →  409 conflict
{
  "error": {
    "code": "conflict",
    "message": "그날 확정 예약을 다른 날짜 · 스탭으로 옮기거나 취소한 뒤 휴무를 등록해 주세요",
    "details": [ { "id": 101, "startAt": "2026-12-20T14:00:00+09:00", "customerName": "..." } ]
  }
}
```

서버 쪽(`DayOffService.create`)은 C7의 예약 저장과 **같은 스탭 행을 먼저 잠그고** 확인하므로, 확인과 저장 사이에 예약이 끼어들 수 없습니다.

```java
// 예약 등록 · 수정과 같은 스탭 행을 먼저 잠가, 확인과 저장 사이에 그 스탭의 예약이 새로 잡히지 못하게 한다
if (staffId == null) references.lockAllStaff(shopId);
else references.lockStaff(shopId, staffId);
// ... duplicate 검사 ...
List<Booked> booked = references.confirmedOn(shopId, staffId, date, now);
if (!booked.isEmpty()) {
    throw new ApiException(ErrorCode.CONFLICT, "그날 확정 예약을 ... 옮기거나 취소한 뒤 휴무를 등록해 주세요",
            booked.stream().map(b -> new BlockingReservation(b.id(), TimeConfig.offset(b.startAt()), b.customerName())).toList());
}
```

화면은 이 409를 받으면 오류창을 띄우는 대신 **목록을 서버가 준 목록으로 바꿉니다**.

```tsx
} catch (err) {
  if (err instanceof ApiError && err.code === 'conflict' && Array.isArray(err.details) && checkKey) {
    // 목록을 본 뒤에 새로 잡힌 예약까지 서버가 막았다: 그 목록으로 바꿔 보인다
    setConflict({ key: checkKey, list: err.details as DayOffConflict[] });
  } else {
    setError(err instanceof ApiError && err.code === 'duplicate' ? t('settings.dayoff.duplicate') : errorText(err));
  }
}
```

데모 DB로 확인했을 때, 확정 예약 4건이 있는 날을 고르면 그 목록이 보이고 등록 버튼이 꺼졌습니다.

### 추가로 알아두면 좋은 것 — 409와 `details`

- **409 Conflict**는 "요청 자체는 올바르지만 지금 서버 상태와 충돌해서 처리할 수 없다"는 뜻입니다. 400(요청 형식이 틀림), 404(대상 없음)와 구분됩니다. 휴무일 등록은 형식은 맞지만 "그날 예약이 남아 있다"는 **상태** 때문에 실패하므로 409가 맞습니다.
- **오류에 `details`를 실어 보내기**: "충돌했다"만 알려 주면 화면은 다시 조회해야 합니다. 충돌한 예약 목록을 함께 주면 화면이 그 목록을 바로 그릴 수 있고, 화면과 서버가 **같은 목록**을 보게 됩니다.
- **TOCTOU(Time Of Check to Time Of Use)**: "확인한 시점"과 "사용하는 시점" 사이에 상태가 바뀌는 문제입니다. 화면의 사전 조회는 사용성을 위한 것이고, 정확성은 서버가 잠금 + 재확인으로 보장합니다.

---

## 4. FE 구현 — 실패에 강한 화면 구조

```mermaid
flowchart LR
  UI["화면\n계정 · 고객 · 캠페인"] --> H["useLoad 훅\n최신 응답만 반영"]
  H --> API["api.ts\n오류 구분 · PIN · CSRF 재시도"]
  UI --> API
  API --> BE["Spring API\n저장 때 규칙 재검사"]
```

제 화면은 모두 `api.ts`를 거치고, 다시 불러오는 화면에는 직접 만든 `useLoad` 훅을 썼습니다. 각각 "실패했을 때"와 "늦게 왔을 때"를 맡습니다.

### 4-1. `api.ts` — 모든 화면의 API 호출 래퍼 (PR #168 · #361)

화면 코드는 `fetch('/api/…')`를 직접 부르지 않고 `api()`만 씁니다. 그러면 오류 코드별 동작이 한 곳에 모입니다.

```ts
export function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const result = request<T>(path, options, false);
  return (options.method ?? 'GET') === 'GET' ? trackLoading(result) : result;
}

async function request<T>(path: string, options: ApiOptions, csrfRetried: boolean): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, headers: { ...options.headers, ...buildHeaders(method, options.body) },
                              body: encodeBody(options.body), credentials: 'same-origin' });
  } catch {
    // 서버에 닿지 못함 (와이파이 끊김, 서버 재시작 중 등)
    return fail(new ApiError(0, 'network_error', NETWORK_MESSAGE), options);
  }

  if (res.ok) {
    const text = await res.text();
    if (!text) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      // 2xx인데 JSON이 아님: 다시 보내지 않는다 (서버가 이미 처리했을 수 있다)
      return fail(new ApiError(res.status, 'invalid_response', FALLBACK_MESSAGE), options);
    }
  }

  const error = await readError(res);
  switch (error.code) {
    case 'unauthorized':      handlers.navigate('/login'); throw error;
    case 'worker_required':   handlers.navigate('/shift'); throw error;
    case 'pin_required':
    case 'owner_pin_required':
      if (await askPin({ owner: error.code === 'owner_pin_required', message: error.message })) {
        return request<T>(path, options, csrfRetried);   // PIN 인증 후 원래 요청을 다시
      }
      throw error;
    case 'csrf_invalid':
      if (!csrfRetried) return request<T>(path, options, true); // 처리 전에 거부된 요청이라 한 번은 안전
      return fail(error, options);
    default:
      return fail(error, options);
  }
}
```

처음 버전(#168)에서는 **서버에 닿지 못한 실패**와 **2xx인데 JSON이 아닌 응답**이 공통 오류로 바뀌지 않아 안내 없이 묻혔습니다. 코드 감사에서 이 지적(#346)을 받고 PR #361에서 두 경우를 나눴습니다.

| 경우 | code | 사용자 안내 | 자동 재시도 |
|---|---|---|---|
| 서버에 닿지 못함 | `network_error` (status 0) | 「서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요」 | 안 함 |
| 응답은 왔는데 읽을 수 없음 | `invalid_response` | 「잠시 후 다시 시도해 주세요」 | 안 함 |
| CSRF 거부 | `csrf_invalid` | — | **한 번만** (서버가 처리 전에 거부) |

원인이 다르면 사용자가 할 일도 다르기 때문에 나눴습니다. 그리고 **결제처럼 두 번 나가면 안 되는 요청**이 있으므로, 서버가 처리했을 가능성이 있는 경우는 절대 자동으로 다시 보내지 않습니다.

### 4-2. `useLoad` — 늦게 온 응답은 버리는 작은 훅 (PR #364)

고객 상세에서 고객 A를 보다가 빠르게 B로 바꾸면, A의 응답이 B보다 **늦게** 도착해 B 화면에 A 정보가 보일 수 있었습니다. 같은 요청을 "처음 불러오기"와 "다시 불러오기"에 두 번씩 적고, 오류 처리가 빠진 곳도 있었습니다(이슈 #344).

```mermaid
sequenceDiagram
  participant UI as 고객 상세 화면
  participant S as 서버
  UI->>S: GET 고객 A (seq 1)
  Note over UI: 사용자가 고객 B 클릭 - key 변경, cancel()로 seq 2
  UI->>S: GET 고객 B (seq 3)
  S-->>UI: 고객 B 응답 (seq 3)
  Note over UI: seq 3 = 최신이므로 반영
  S-->>UI: 고객 A 응답 (seq 1, 늦게 도착)
  Note over UI: seq 1은 최신이 아니므로 버림
```

핵심은 25줄짜리 순수 함수 `latestOnly`입니다. 요청마다 번호를 매기고, 가장 나중에 시작한 요청의 결과만 넘깁니다.

```ts
// lib/latest.ts — React와 상관없는 순수 함수라 따로 테스트할 수 있다
export function latestOnly() {
  let seq = 0;
  return {
    run<T>(promise: Promise<T>, onValue: (value: T) => void, onError: (error: unknown) => void): Promise<void> {
      const mine = ++seq;
      return promise.then(
        (value) => { if (mine === seq) onValue(value); },
        (error) => { if (mine === seq) onError(error); },
      );
    },
    cancel() { seq++; },   // key가 바뀌거나 화면을 떠나면 그때까지 시작한 요청을 모두 버린다
  };
}
```

훅은 이것을 key 규칙으로 감쌉니다(56줄에서 줄임).

```ts
// 이어 붙이는 「더 보기」나 폼 채우기에는 쓰지 않는다.
export function useLoad<T>(key: string | null, fetcher: () => Promise<T>) {
  const fetcherRef = useRef(fetcher);
  useEffect(() => { fetcherRef.current = fetcher; });
  const [latest] = useState(latestOnly);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [reloading, setReloading] = useState(false);

  const start = useCallback((k: string) =>
    latest.run(
      fetcherRef.current(),
      (data) => setSettled({ key: k, data, error: null }),            // 성공하면 오류를 지운다
      (error) => setSettled((s) => ({ key: k, data: s?.key === k ? s.data : null, error })), // 실패해도 같은 key 데이터는 남긴다
    ), [latest]);

  useEffect(() => {
    if (key === null) return;          // 아직 불러올 대상이 없음
    start(key);
    return () => latest.cancel();      // key가 바뀌거나 화면을 떠나면 이전 응답은 버림
  }, [key, start, latest]);

  // ... reload: 받는 동안 지금 값은 그대로 보인다

  const current = settled?.key === key ? settled : null;  // key가 바뀌면 이전 key의 응답은 버림
  return { data: current?.data ?? null, error: current?.error ?? null,
           loading: key !== null && (current === null || reloading), reload };
}
```

```tsx
// 사용하는 쪽: key(고객 id)만 넘기면 된다
const list = useLoad(String(id), () => api<Page<Visit>>(`/api/customers/${id}/visits?...`));
```

PR #364에서는 실제 중복이 있던 **고객 상세 · 히스토리북 · 상담 메모 · 수신 이력 4곳**에 넣었고, 이후 고객 목록 등에도 쓰여 지금은 7개 화면이 사용합니다.

### 4-3. 왜 라이브러리 대신 작은 훅인가

TanStack Query 같은 라이브러리도 응답 경쟁을 해결합니다. 그래도 쓰지 않은 이유는 세 가지입니다.

1. **필요한 곳이 4곳뿐**이었습니다. 새 의존성을 들이기보다 key 규칙 하나로 충분했습니다.
2. 라이브러리는 **캐시가 기본**입니다. Keepsy는 PIN으로 잠그는 민감한 화면(매출 등)이 있어서, 잠근 뒤에도 캐시에 남은 데이터가 다시 보일 위험이 있었습니다.
3. Keepsy에서 정말 어려운 부분인 "PIN 요구 → 입력 → 원래 요청 재시도"는 라이브러리가 해 주지 않아, 어차피 `api.ts`에 직접 짜야 했습니다.

### 추가로 알아두면 좋은 것 — 응답 경쟁(race condition)

- **왜 생기나**: 네트워크 응답은 보낸 순서대로 오지 않습니다. A 요청이 느린 쿼리를 타고, B 요청이 빠르면 B → A 순으로 도착합니다. "마지막에 도착한 응답"이 아니라 "마지막에 **보낸** 요청의 응답"을 써야 합니다.
- **`useEffect` 정리 함수 + `alive` 플래그**: 가장 흔한 해법입니다. `let alive = true`를 두고 정리 함수에서 `false`로 바꾼 뒤, 응답이 왔을 때 `alive`일 때만 상태를 바꿉니다. `latestOnly`는 이것을 순번으로 일반화해 `reload`가 겹칠 때도 마지막 응답만 쓰게 한 것입니다.
- **AbortController로 취소하지 않은 이유**: 조회 요청은 서버에서 처리돼도 부작용이 없어서 응답만 무시하면 화면은 안전합니다. 실제로 끊으려면 `api.ts`와 모든 호출부에 취소 신호를 넘겨야 해서 범위가 커집니다.
- **`fetch`는 4xx · 5xx에서 예외를 던지지 않는다**: `fetch`가 reject되는 경우는 네트워크 자체가 실패했을 때뿐입니다. 403 · 500은 정상 응답이므로 `res.ok`를 직접 확인하고 서버 오류 `code`로 분기해야 합니다. axios를 써도 PIN 재시도 · code별 이동은 직접 짜야 해서 `fetch` 위에 한 파일로 모았습니다.

---

## 5. 디버깅 — 캠페인 목록 오류 고정 (#491)

![캠페인 상세 화면 (데모 데이터)](./showcase/keepsy/assets/campaign-detail-DhBYupF3.jpg)

캠페인 관리 화면은 **발송 중(`SENDING`)인 캠페인이나 결과 대기(`PENDING`) 메시지가 있으면 3초마다 목록을 다시 받습니다**. 3초는 백엔드 가상 발송기가 대기 메시지를 처리하는 주기와 같습니다. 그런데 이 폴링이 **단 한 번만 실패해도 목록이 오류 문구에 갇히는** 버그가 있었습니다. 캠페인 목록 API 연결(#321)을 제가 했고, 그때 성공 시 오류를 지우는 처리를 빠뜨린 것이었습니다. 그래서 #491로 이슈를 잡고 직접 고쳤습니다.

### 5-1. 7단계로 정리한 과정

```mermaid
flowchart LR
  S1["1. 증상\n발송 중 목록이\n오류 문구에 고정"] --> S2["2. 가설\n3초 폴링이\n한 번 실패하면?"]
  S2 --> S3["3. 증거\n/api/campaigns\n요청만 차단해 재현"]
  S3 --> S4["4. 근본 원인\n성공해도\nlistError 유지"]
  S4 --> S5["5. 수정\n성공 시 오류 해제\n받은 목록 유지"]
  S5 --> S6["6. 재검증\n차단 해제 후\n3초 안 복구"]
  S6 --> S7["7. 재발 방지\n다른 화면에도\n다시 시도"]
```

- **가설**: "발송 중일 때만" 생긴다는 점에서, 발송 중에만 도는 3초 폴링을 의심했습니다.
- **증거**: 브라우저 개발자 도구에서 `/api/campaigns` 요청만 차단하자 그대로 재현됐습니다. 중요한 건 **차단을 풀어도 오류가 남았다**는 점입니다. 서버 문제였다면 차단을 풀었을 때 성공 응답이 오지 않았을 것입니다. 그래서 원인을 "요청 실패"가 아니라 "**실패 상태가 지워지지 않음**"으로 좁혔습니다.
- **실제로는 언제?** 와이파이가 잠깐 끊기거나, 백엔드를 재시작하는 순간, 노트북이 잠자기에서 깨어날 때입니다. 발송 중에는 3초마다 요청하니 이런 순간에 걸릴 확률이 높았습니다.

### 5-2. 버그를 한 줄로 설명하면

목록 요청이 실패하면 `setListError(…)`로 오류를 넣는데, **성공했을 때 지우는 코드가 없었습니다**. 그리고 화면은 `listError`가 있으면 목록 자리를 통째로 오류 문구로 바꿨습니다.

```mermaid
stateDiagram-v2
  [*] --> 목록표시: 첫 요청 성공
  목록표시 --> 오류표시: 폴링 1회 실패, listError에 메시지
  오류표시 --> 오류표시: 수정 전 - 다음 폴링이 성공해도 listError 그대로
  오류표시 --> 목록표시: 수정 후 - 성공하면 listError를 빈 문자열로
```

PR #503의 핵심 변경은 이렇습니다.

```diff
   api<Page<Campaign>>(`/api/campaigns?page=0&size=${LIST_SIZE}`, { silent: true })
     .then((p) => {
       if (!alive) return;
       setItems(p.items);
       setTotal(p.totalElements);
+      setListError('');
       setSel((cur) => cur ?? p.items[0]?.id ?? null);
     })
     .catch((err) => alive && setListError(errorText(err)));
```

```diff
-      {listError ? (
-        <div className="cp-warn" role="alert">{listError}</div>
-      ) : (
+      {listError && (
+        <div className="cp-warn" role="alert">
+          {listError}{' '}
+          <button type="button" className="cp-lk" onClick={retry}>{t('common.retry')}</button>
+        </div>
+      )}
+      {/* 한 번이라도 받은 목록은 오류 중에도 남겨 두고, 자동 새로고침이 성공하면 오류를 지운다 */}
+      {listError && items === null ? null : (
         <div className="cp-grid">
```

한 줄만 고친 것은 아니고, 같이 세 가지를 정리했습니다.

| 변경 | 이유 |
|---|---|
| **받은 목록 유지** + 위에 오류 안내 · 「다시 시도」 | 오류 중에도 보던 목록이 사라지지 않게. 목록이 남아 있으니 폴링도 계속 돈다 |
| 목록을 아직 못 받았으면 KPI를 `0건` 대신 **`-`** | `0건`은 "캠페인이 없다"로 오해된다 |
| 상세 오류에 **캠페인 id**를 함께 저장 | 캠페인 A 상세가 실패한 뒤 B를 고르면 A의 오류가 B 자리에 보이던 문제 |

### 5-3. 재검증 — 두 가지 경우를 따로

```mermaid
sequenceDiagram
  participant F as 캠페인 화면
  participant S as 서버
  Note over F,S: 경우 1 - 목록을 보던 중 폴링 실패
  F->>S: GET /api/campaigns (폴링)
  S--xF: 실패 (요청 차단)
  Note over F: 목록 유지 + 오류 안내
  F->>S: 차단 해제, 3초 뒤 다시 GET
  S-->>F: 200 - 오류 자동 해제
  Note over F,S: 경우 2 - 처음부터 실패 (목록 없음, 폴링 안 돔)
  F->>S: GET /api/campaigns?page=0
  S--xF: 실패 2회
  F->>S: 다시 시도 클릭 후 GET
  S-->>F: 200 - 목록 복구
```

목록을 보고 있다가 폴링이 실패한 경우는 차단을 풀면 **3초 안에 자동 복구**됐습니다. 처음 불러올 때부터 실패하면 목록이 없어 발송 중인지 알 수 없으니 폴링이 돌지 않고, 이때는 **「다시 시도」로 복구**됩니다. 데모 DB에서 다시 확인했을 때 `GET /api/campaigns?page=0`이 2번 실패하고, 「다시 시도」 뒤 200으로 목록이 돌아왔습니다.

### 5-4. 재발 방지

| PR | 내용 |
|---|---|
| #503 | 캠페인 목록 오류 고정 수정 (#491) |
| #504 | 다른 캠페인 화면들에서도 불러오기에 실패하면 「다시 시도」 |
| #505 | 인사이트 · 성과 분석 · 대시보드에도 「다시 시도」 |
| #361 | `api.ts`의 `network_error` · `invalid_response` · CSRF 재시도 실패 테스트 |

프론트 테스트 255개가 모두 통과합니다. 다만 솔직히 말하면 **화면 컴포넌트 테스트는 없습니다**. Keepsy 프론트 테스트는 `node --test`로 순수 함수만 검사하므로, 이 수정은 데모 DB에서 요청을 막고 푸는 방식으로 직접 재검증했습니다. 이것은 남은 한계입니다.

### 추가로 알아두면 좋은 것 — 폴링과 오류 상태

- **오류 상태는 "성공했을 때 누가 지우는가"까지 설계해야 한다**: `setError`를 넣는 곳은 쉽게 떠오르지만, 지우는 곳은 빠지기 쉽습니다. "로딩 · 데이터 · 오류"를 한 객체로 다루면(예: `useLoad`의 `settled`) 성공하면 오류가 자연스럽게 사라집니다.
- **`setInterval` 대신 `setTimeout` 연쇄**: 이 화면은 `version`이 바뀔 때마다 타이머를 하나씩 새로 겁니다. 발송이 끝나 `inFlight`가 `false`가 되면 다음 타이머를 걸지 않으니 자연스럽게 멈추고, 화면을 떠나면 정리 함수가 타이머를 지웁니다.

```ts
const inFlight = Boolean(items?.some((c) => c.status === 'SENDING'))
              || Boolean(detail?.messages.items.some((m) => m.sendStatus === 'PENDING'));
useEffect(() => {
  if (!inFlight) return;
  const timer = setTimeout(() => setVersion((v) => v + 1), POLL_MS); // POLL_MS = 3000
  return () => clearTimeout(timer);
}, [inFlight, version]);
```

- **실패해도 데이터를 남기는 이유**: 폴링이 켜지는 조건이 "목록에 발송 중인 캠페인이 있는가"였습니다. 실패할 때 목록을 지우면 폴링 조건도 사라져, 연결이 돌아와도 스스로 복구할 수 없습니다.

---

## 6. 조직 기여 — 팀 전체가 쓰는 공통 코드

### 6-1. `api.ts` 팀 자산화

```mermaid
pie showData
  title api.ts를 쓰는 파일 48개 (처음 만든 사람 기준)
  "동료가 만든 파일" : 29
  "내가 만든 파일" : 19
```

`api.ts`(PR #168)를 import하는 파일은 48개이고, 그중 29개는 동료 3명이 처음 만든 파일입니다. 각 파일을 처음 만든 커밋의 작성자로 나눈 숫자라, "동료가 만든 화면에서 쓰인다"는 뜻입니다(발표 준비 시점 기준).

동료는 화면에서 `api()`를 한 줄 호출하면 오류 표시 · PIN 요구 · CSRF 재시도가 자동으로 처리됩니다. 코드 감사 지적(#346)을 받고 PR #361에서 화면마다 복사돼 있던 CSRF 재시도를 `api.ts` 한 곳으로 모았습니다. 한계도 있습니다. "화면은 `api()`만 쓴다"는 규칙은 파일 첫 줄 주석과 ARCHITECTURE 문서, PR 리뷰로 지켰고 **린트 규칙으로 강제하지는 않았습니다**.

### 6-2. 프론트 CI 구현

```mermaid
flowchart LR
  subgraph Before["전"]
    B1["PR"] --> B2["backend CI만"]
    B2 --> B3["프론트는 사람이 확인"]
  end
  subgraph After["후"]
    A1["PR"] --> A2["npm run lint\n(205)"]
    A2 --> A3["npm test\n255개 (359)"]
    A3 --> A4["npm run build\nTS strict (366)"]
    A4 --> A5["frontend 필수 검사 통과 후 머지"]
  end
```

| PR | 내용 | 이슈 |
|---|---|---|
| #205 | CI에 프론트 lint · build job 추가 | #121 |
| #359 | CI frontend job에 단위 테스트 추가 | #348 |
| #366 | 프론트 TypeScript strict 켜기 | #353 |

이슈는 형상관리 담당 팀원이 만들어 저에게 배정했고, 저는 구현을 맡았습니다(Claude Code와 함께 작성). 이 `frontend` 검사가 main 브랜치의 필수 검사로 등록돼 있어서, 결과적으로 **모든 PR이 통과해야 머지**됩니다(필수 검사 등록 자체는 저장소 설정이라 제 PR에는 없습니다).

PR #366은 `tsconfig.json`의 `"strict"` 한 줄만 바꿨고 그대로 빌드가 통과했습니다. 그때까지의 코드가 이미 strict 기준을 지키고 있었다는 뜻이고, 켜 둔 의미는 **앞으로 들어올 코드가 null 처리를 빠뜨리면 빌드에서 바로 걸리게** 하는 것입니다.

### 6-3. 코드 리뷰 61건 · 그 밖의 기여

팀원 4명 모두의 PR을 리뷰해 총 **61건**입니다. PR은 리뷰 승인과 자동 검사를 모두 통과해야 main에 머지됩니다. 그 밖에 결정 체크리스트 3건과, 상단바 [사용 가이드]로 지금 화면의 주요 버튼을 차례로 강조해 설명하는 **탭별 사용 가이드**(PR #471, driver.js)를 만들었습니다. CRM을 처음 쓰는 원장 · 근무자가 따로 교육받지 않아도 탭별 기능을 익히게 하려는 것입니다.

### 추가로 알아두면 좋은 것 — 공통 코드를 "팀 자산"으로 만드는 조건

- **호출 한 줄로 끝나야 쓴다**: 동료가 매번 오류 처리 · 재시도를 신경 써야 한다면 결국 각자 `fetch`를 씁니다.
- **동작이 문서와 테스트로 남아야 한다**: 작성자가 없어도 주석과 `api.test.ts`로 동작을 확인할 수 있어야 합니다.
- **규칙은 사람보다 기계가 지킨다**: CI 필수 검사, strict 모드는 리뷰어가 놓쳐도 빌드에서 걸러 줍니다. 반대로 린트로 강제하지 않은 "화면은 `api()`만" 규칙은 여전히 사람에게 기대고 있습니다.

---

## 7. 예상 질문 Q&A

발표를 준비하며 정리한 질문 중 몇 가지입니다.

**Q. 도메인 전문가라고 했는데, 실제 현장 검증은 했나요?**
실제 매장 인터뷰는 하지 못했습니다. 그래서 현장마다 다를 수 있는 값(시술 주기, 이탈 신호 상한 120일 등)은 코드에 고정하지 않고 **매장이 바꿀 수 있는 설정**으로 두었습니다.

**Q. 고객을 삭제하면 개인정보가 완전히 사라지나요?**
이름 · 연락처 같은 식별 정보는 비우고, 사진 · 동의 기록은 행과 파일까지 지웁니다. 남는 결제 · 방문은 누구인지 알 수 없는 기록이라 매출 통계에만 쓰입니다. 법 해석은 설계 근거로만 참고했고, "완전히 준수한다"고 말하지는 않습니다.

**Q. `useLoad`를 만들었는데 캠페인 목록엔 왜 안 썼나요?**
`useLoad`는 "key가 바뀌면 다시 받기"용 훅입니다. 캠페인 목록은 목록 · 상세 두 요청이 한 `version` 값으로 같이 다시 받고, 그 `version`을 폴링 타이머와 「다시 시도」가 함께 올립니다. 구조가 달라서 버그 수정 PR에서는 기존 구조를 유지하고 필요한 부분만 고쳤습니다. 참고로 `useLoad`는 성공하면 오류를 지우고 실패해도 이전 데이터를 남기게 만들어서, 이 버그와 같은 문제가 원래 생기지 않습니다.

**Q. 「더 보기」 화면에는 왜 `useLoad`를 안 쓰나요?**
「더 보기」는 받은 목록 뒤에 이어 붙이는 화면이라 "key가 바뀌면 이전 응답을 버린다"는 규칙과 맞지 않습니다. 억지로 넣으면 이어 붙인 목록이 사라질 수 있어, 훅 주석에 쓰지 말라고 적어 두었습니다.

**Q. 휴무일에 걸린 예약을 자동으로 취소하지 않는 이유는?**
손님과 약속한 예약을 시스템이 임의로 지우면 안 되기 때문입니다. 목록만 보여 주고 원장님이 직접 옮기거나 취소하게 했습니다. (반대로 고객 *삭제* 때는 그 고객의 남은 예약을 자동 취소합니다. 그 손님이 올 수 없는 예약이 시간을 계속 차지하면 안 되기 때문입니다.)

**Q. "조회 최대 64배"는 직접 측정한 건가요?**
아닙니다. 팀의 인덱스 튜닝 결과이고, 저는 그 측정의 기준인 C17 점검 항목을 정했습니다.

---

## 8. 회고

**잘한 점**

- 규칙을 정하는 데서 끝내지 않고 **표(무엇을 지우고 무엇을 남기는가) → 오류 계약(409 + details) → 화면 → 테스트 · CI**까지 이어지게 만들었습니다. 덕분에 나중에 새 테이블이 생겨도 표에 한 줄 추가하는 것으로 보완할 수 있었습니다.
- "화면에서 막기"와 "서버에서 막기"를 항상 짝으로 생각했습니다. C7 예약 겹침과 임시 휴무일 모두 같은 스탭 잠금 위에서 재검사합니다.
- 제가 만든 버그(#491)를 제가 이슈로 올리고, 재현 → 원인 → 수정 → 재검증 → 재발 방지까지 기록으로 남겼습니다.

**아쉬운 점**

- 실제 매장 인터뷰 없이 규칙을 정했습니다. 그래서 바뀔 수 있는 값을 설정으로 빼는 것으로 보완했지만, 현장 검증은 다음 프로젝트에서 꼭 하고 싶습니다.
- 화면 컴포넌트 테스트가 없어서 #491 같은 UI 상태 버그는 사람이 재검증해야 했습니다.
- "화면은 `api()`만 쓴다"는 규칙을 린트로 강제하지 않았습니다.

**배운 것**

> 도메인 전문가의 결정은 문장이 아니라 **데이터 구조 · API 계약 · 검사**로 옮겨졌을 때 비로소 지켜진다.

다음 글(04)에서는 이 위에 더한 **운영 · 관측 개선**, 즉 사용자 화면에서 난 오류를 개발팀이 먼저 알게 만든 과정을 정리합니다.
