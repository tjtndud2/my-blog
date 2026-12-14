---
title: "기록에서 재방문까지 — Keepsy 기획 · 설계 정리"
date: 2026-11-25
time: "18:01"
section: Projects
module: Module 3
categories: [Project]
tags: [Keepsy, 기획, 요구사항, 결정기록, ERD, API설계, 아키텍처, SpringBoot, Nextjs, Flyway, 협업]
summary: "Module 3 팀 프로젝트 Keepsy(뷰티샵 CRM)의 기획서·요구사항·결정 체크리스트부터 아키텍처·DB·API 계약·개발 규칙까지 한 글로 정리"
---

**Keepsy 프로젝트 시리즈**: 01. 프로젝트 소개 · 쇼케이스 → **02. 기획 · 설계** → 03. 도메인 전문가로 맡은 일 → 04. 운영 · 관측 개선 → 05. 트러블슈팅 · 협업 회고 → 06. 기획 과정 기록

> **TL;DR**
> - **Keepsy(킵시)** 는 직원 2명 이상 뷰티샵(네일·속눈썹·왁싱·반영구)의 고객 기록을 한 화면에 모으고, **고객 × 시술 카테고리별로 다음 방문 기간을 예측**해, 사람이 검토한 메시지 발송과 성과 추적까지 잇는 CRM 웹 서비스입니다. 팀 이름은 tuktak-lab(뚝딱랩)입니다.
> - 설계 문서는 **결정체크리스트 → 요구사항 명세서 → 기획서 → ARCHITECTURE · CONTRACTS · DEVELOPMENT** 순으로 권위가 정해져 있습니다. 어긋나면 위 문서가 이깁니다.
> - 요구사항은 활성 기능 **86개(P1 77 · P2 9)** + 비기능 14개, 범위에서 뺀 14개는 부록으로 분리했습니다. 결정 체크리스트에는 A~F 묶음 **165개** 결정이 쌓였습니다.
> - 구조는 **Next.js 정적 빌드 ↔ Spring Boot REST ↔ MySQL 8.4**. 테이블 26개를 Flyway 마이그레이션 19개로 관리합니다.
> - 설계의 중심 문장은 이것입니다. **"권한·겹침·동의는 화면이 아니라 서버가 다시 검사한다. 숫자는 코드가 아니라 매장 설정에 둔다."**

---


<div style="margin:1.5em 0;border:1px solid var(--border);border-radius:12px;padding:.75rem 0 .25rem;background:var(--bg-light)"><div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:0 1rem;font-size:.9rem"><strong>📑 발표 자료 — 기획안 발표 (2026.11.25)</strong><span style="color:var(--text-light);font-size:.8rem;white-space:nowrap">12장 · 옆으로 넘겨 보세요 →</span></div><div style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 4%;-webkit-overflow-scrolling:touch"><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/01.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 1/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">1 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/02.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 2/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">2 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/03.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 3/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">3 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/04.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 4/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">4 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/05.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 5/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">5 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/06.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 6/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">6 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/07.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 7/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">7 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/08.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 8/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">8 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/09.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 9/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">9 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/10.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 10/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">10 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/11.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 11/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">11 / 12</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/planning/12.jpg" alt="기획안 발표 (2026.11.25) 슬라이드 12/12" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">12 / 12</div></div></div></div>

## 1. 어떤 서비스인가

### 1-1. 문제

뷰티샵의 고객 접점은 여러 앱에 흩어져 있습니다. 포트폴리오는 인스타그램, 상담은 카카오톡, 예약은 네이버. 직원이 많을수록 고객 정보는 **각자의 기억과 메신저**에만 남고, 그 결과 매장은 다시 올 시점이 된 고객을 놓칩니다.

| 문제 | 현재 상황 | 해결 방향 |
| --- | --- | --- |
| 흩어진 고객 정보 | 예약·결제·시술 사진·상담 메모가 서로 다른 앱에 있음 | 고객 상세 한 화면에 통합 |
| 직원 간 정보 단절 | 담당 직원의 기억과 개인 메신저에 의존 | 매장 단위 공유 기록 |
| 재방문 시점 놓침 | 고객마다, 시술마다 주기가 다른데 감으로 연락 | 고객 × 시술별 방문 기간 예측 |
| 찾기 어려운 기능 | 기존 통합 솔루션은 메뉴가 많음 | 키워드 기능 검색 |
| 외국인 직원 증가 | 한국어 관리자 화면이 어려움 | 관리자 화면 언어 전환 (한국어·영어) |

솔직하게 적어 두어야 할 전제가 하나 있습니다. 저희는 **원장·직원 인터뷰를 하지 않았습니다.** 유사 CRM(공비서, 핑거프로, 일본의 SALON BOARD 등) 조사와 고객 입장 의견으로 세운 **가정**이고, 그래서 기획서에도 "직접 확인하지 않은 가정"이라고 밝혀 두었습니다.

시장 조사에서 얻은 결론은 "CRM이 없는 시장이 아니라 **이미 쓰는 서비스가 있는 시장**"이라는 것이었습니다. 공개 리뷰를 보면 불만은 기능 부족이 아니라 업무 중의 **작은 마찰**(대기 예약에 확정 알림이 나감, 하루 예약이 한눈에 안 보임, 시술 사진을 바로 못 붙임)이었습니다. 그래서 설계 원칙을 **속도 · 정확성 · 전문성** 세 가지로 잡았습니다.

### 1-2. 핵심 흐름: 기록 → 분석 → 제안 → 검토 → 발송 → 추적

```mermaid
flowchart LR
    A["기록<br/>예약 · 시술 마감 카드<br/>사진 · 취향 · 메모"] --> B["분석<br/>고객 × 카테고리별<br/>다음 방문 기간 예측"]
    B --> C["제안<br/>오늘 관리할 고객<br/>추천 템플릿"]
    C --> D["검토<br/>수신 동의 · 야간 필터<br/>검토 체크 전 발송 불가"]
    D --> E["발송<br/>가상 발송기<br/>(광고) · 수신거부 자동 삽입"]
    E --> F["추적<br/>재예약 · 재방문<br/>대조군 비교"]
    F -. "성과 좋은 템플릿을 다음 캠페인에" .-> C
```

유사 서비스와 비교해 보면, **재방문 예측 자체는 새롭지 않습니다.** SALON BOARD는 이미 고객별 다음 방문일을 계산합니다. 저희가 차이를 두려 한 곳은 **예측 다음 단계**입니다.

| Keepsy가 집중한 것 | 내용 |
| --- | --- |
| 시술 카테고리별 예측 | 네일(평균 24일)과 속눈썹(평균 45일)을 하나의 평균으로 섞지 않는다 |
| 검토 후 발송 + 법규 장치 | 사람이 검토 체크해야 발송, 미동의·야간 광고는 시스템이 막는다 |
| 대조군 비교 | "원래 올 사람이 온 것 아니냐"에 답하려고 일부러 안 보낸 그룹을 둔다 |
| 공용 PC + PIN | 계정 하나를 같이 쓰고, 민감한 기능만 PIN으로 잠근다 |

### 1-3. 누가, 어디서

매장 PC 한 대를 원장과 직원이 함께 씁니다. 그래서 서비스 안에서는 원장·직원을 역할로 나누지 않고 모두 **스탭**으로 다룹니다. 로그인은 매장 계정 하나로 하고, 편의점 POS처럼 근무를 시작할 때 자기 PIN으로 "현재 근무자"를 정합니다. 고객은 서비스에 로그인하지 않는 **관리 대상**입니다.

![Keepsy 대시보드](./showcase/keepsy/assets/dashboard-D3JjUG6o.jpg)

---

## 2. 설계 문서 체계 — 어느 문서가 이기는가

문서는 두 저장소로 나눴습니다. **docs 저장소**에는 기획·결정·설계 문서만 두고, 애플리케이션 코드는 **Keepsy 저장소**(backend · frontend · compose)에서 구현합니다.

```mermaid
flowchart TB
    D1["1. 결정체크리스트<br/>결정의 기준 · A~F 165개"] --> D2["2. 요구사항 명세서<br/>개발 기준 · FR 86 + NFR 14"]
    D2 --> D3["3. 기획서<br/>배경 · 페르소나 · 예측 로직 설명"]
    D3 --> D4a["4. ARCHITECTURE<br/>구현 구조"]
    D3 --> D4b["4. CONTRACTS<br/>API · 오류 · enum"]
    D3 --> D4c["4. DEVELOPMENT<br/>Git · 컨벤션 · 테스트"]
    D4a -.-> R["reviews/<br/>점검 · 감사 기록 (고치지 않음)"]
    style D1 fill:#FDE8EC,stroke:#8A3A52,stroke-width:2px
```

| 순서 | 문서 | 이 문서가 원본인 내용 |
| --- | --- | --- |
| 1 | 결정체크리스트 | 항목별(A·B·C·D·E·F) 결정과 변경 날짜 |
| 2 | 요구사항 명세서 | 요구사항 ID, 우선순위(P1~P3), 권한 표, 수치, 데이터 엔티티 |
| 3 | 기획서 | 배경·문제 정의, 페르소나, 측정 지표, 화면 구성, 예측 로직 설명, 로드맵 |
| 4 | ARCHITECTURE · CONTRACTS · DEVELOPMENT | 구현 구조, API 계약, 개발 협업 규칙 |

규칙은 세 가지입니다.

- **위 문서가 이긴다.** 문서끼리 어긋나면 결정체크리스트의 최신 결정을 따른다. 아래 문서를 위 문서에 맞추고, 그 반대로는 고치지 않는다.
- **같은 내용을 두 문서에 적지 않는다.** 파생 문서는 원본의 장·ID(예: `FR-RSV-04`, `C7`)를 가리키기만 한다.
- **상태를 붙인다.** `docs/` 문서의 항목마다 `[확정]` · `[제안]` · `[검토 필요]`를 붙이고, `[제안]`을 확정처럼 쓰지 않는다.

문서 저장소에는 `node scripts/check-docs.mjs`라는 검사 스크립트가 있어서 필수 파일, 상대 링크, 표 열 수, 요구사항 ID, YAML 형식을 PR마다 GitHub Actions로 확인합니다. 다만 이 검사는 **형식 검사일 뿐**이고, 문장과 결정이 맞는지는 사람이 읽어서 확인합니다.

---

## 3. 기획서 — 범위와 덜어낸 것

### 3-1. 일정

```mermaid
flowchart LR
    a["11/19<br/>기획서 · 명세서 초안"] --> b["11/20<br/>스탭 통일 · 기능별 PIN"]
    b --> c["11/23<br/>기술 스택 확정 · 개발 시작"]
    c --> d["11/25<br/>기획 발표"]
    d --> e["11/27<br/>최종 MVP 범위 확정"]
    e --> f["12/1<br/>중간 발표"]
    f --> g["12/3<br/>구현 완료 · 코드 동결"]
    g --> h["12/10<br/>최종 발표"]
```

기획부터 최종 발표까지 **3주** 계획이었습니다. 그래서 결정체크리스트의 「일정·범위」 항목에 원칙을 하나 박아 두었습니다. **"P1 우선, P2는 일정에 따라 선택, P3는 이번 범위에서 제외. 설계는 일정 안에 구현할 수 있는 가장 단순한 방법을 먼저 고른다."**

### 3-2. MVP 범위

| 구분 | 내용 |
| --- | --- |
| Must (P1) | 매장 로그인·스탭 PIN·기능별 잠금, 고객 상세·동의 관리, 예약·시술 마감 카드·방문 자동 생성, 재방문 예측·인사이트·우선순위, 대시보드, 기능 검색, 매장 설정, 캠페인(가상 발송·검토 체크·대조군), 성과 분석 |
| Should (P2) | 고객 CSV 일괄 등록, 처리 표시, 일간 예약 보기, 최근 캠페인 성과·예약 경로 통계, 비밀번호 재설정, 예약 제한, 관리자 화면 언어 전환 |
| Could (P3) | AI 문구 생성, 정액권·회원권, 클릭 추적, 카카오 메시지 채널, 실제 발송 전환 |
| Won't | 카드 결제(PG)·POS 연동, 네이버 예약 등 외부 연동, 고객용 앱, 다점포·재고·정산, **실제 매장 운영(파일럿)** |

### 3-3. 덜어낸 것

기획 발표(11/25) 때는 더 많았습니다. 만들면서 범위를 다시 보고, **이유가 분명한 것만** 줄였습니다.

| 항목 | 기획 발표 때 | 최종 | 이유 |
| --- | --- | --- | --- |
| 다국어 | 선호 언어 저장 · 메시지 번역 · 화면 언어 전환, 3기능 모두 P1 | **관리자 화면 언어 전환 1기능(P2)**, 한국어·영어 | 스탭 편의가 중점. 메시지 번역은 템플릿·발송 로직까지 바꿔야 함 |
| 기능 검색 | 키워드 검색 + 고객 검색·초성·기간 인식·검색어 로그 | **기능 화면으로 이동하는 검색만** | 고객은 고객 목록이, 기간은 성과 분석의 기간 버튼이 이미 해결 |
| 범위 표기 | P3 요구사항이 본문에 섞여 있음 | 명세서 **7장 부록**으로 분리 | 구현률을 부풀리지 않고 문서와 실제 기능을 맞춤 |
| 정량 목표 | — | **두지 않음** | 모의 데이터로 잰 값은 시드를 만든 방식이 그대로 나올 뿐이라 성과 근거가 못 됨 |

마지막 줄이 특히 중요했습니다. 지표(예측 정확도, 주기 내 재방문율, 재예약 전환율, 대조군 비교)는 **"답을 미리 아는 시드 데이터로 계산이 정확한지 검증하는 데"** 쓰고, 결과는 "모의 데이터로 생성한 결과값"이라고 밝히기로 했습니다.

---

## 4. 요구사항 명세 — 86개를 12개 영역으로

### 4-1. ID 규칙

`FR-<영역>-<번호>`(기능), `NFR-<번호>`(비기능). 영역 코드는 그대로 **백엔드 패키지 경계**이자 **이슈 라벨**(`area:rsv` 등)이 됩니다. 그리고 ID는 **재정렬하지 않고, 지워진 번호도 비워 둡니다.** 다른 문서와 이슈가 이 번호를 가리키고 있기 때문입니다.

### 4-2. 영역별 개수 (활성 요구사항)

| 영역 | 코드 | 개수 | 대표 요구사항 |
| --- | --- | --- | --- |
| 계정·스탭·PIN | ACC | 9 | 매장 가입·로그인, 스탭 등록, 기능별 공용/PIN 토글, 근무자 전환 |
| 고객 | CUS | 14 | 고객 상세, 취향·주의사항, 히스토리북, 사진, 동의 관리, 파기 |
| 예약 | RSV | 5 | 예약 등록, 주간 캘린더, **예약 시간 중복 불가** |
| 결제 | PAY | 3 | 결제 등록, 수정·취소, **시술 마감 카드** |
| 방문 | VIS | 5 | 방문 자동 생성, **예약 없는 방문 불가**, 캠페인 귀속 |
| 예측 | PRD | 9 | 다음 방문 기간 계산, 상태 분류, 인사이트, 예측 스냅샷, 우선순위 |
| 캠페인 | CMP | 15 | 대상 선정·자동 제외, 광고 문구 자동 삽입, 검토 체크, 야간 제한, 대조군 |
| 성과 | ANL | 10 | 전환 퍼널, 연결 매출, 귀속 규칙, 대조군 비교, 직원별 성과 |
| 대시보드 | DSH | 6 | 오늘 예약, 오늘 관리할 고객, 마감 안 된 예약 |
| 기능 검색 | SCH | 2 | 상단 검색창, 키워드·동의어 매칭 |
| 설정 | SET | 7 | 시술 메뉴·주기, 예측 기준, 발송 설정, 보관 기간, 휴무일 |
| 다국어 | I18N | 1 | 관리자 화면 언어 전환 |

합계 **86개, P1 77 · P2 9**입니다. 비기능 요구사항은 14개, 부록(향후 확장 8 · 범위 제외 6)은 14개입니다.

### 4-3. 권한은 표 한 장으로

권한은 "역할"이 아니라 **기능 단위의 표**입니다. 표의 한 행이 토글 하나이고, 원장이 기능마다 공용/PIN을 정합니다.

| 접근 | 뜻 | 예 |
| --- | --- | --- |
| 공용 | 현재 근무자가 정해져 있으면 누구나 | 대시보드, 예약·결제 등록, 인사이트, 고객 조회(연락처 마스킹), 동의 받기 |
| PIN | "잠긴 기능 사용 허용" 스탭이 PIN을 다시 입력 | 연락처 전체 보기, 고객 정보·방문 수정, 결제 수정·취소, 캠페인 |
| 원장 PIN | 가입 때 만든 원장 PIN만 (토글 불가) | 매장 설정·토글, 스탭·PIN 관리, 고객 삭제, **매출·성과 분석** |

![권한 관리 화면 — 기능별 공용/PIN 토글](./showcase/keepsy/assets/settings-permissions-zMiVlG9m.jpg)

### 4-4. 비기능 요구사항에서 중요한 것

- **NFR-03 매장 격리**: 모든 조회·변경은 로그인한 매장 데이터로 서버에서 제한. 다른 매장 ID로 요청하면 **404**.
- **NFR-04 권한 검사**: 권한은 화면 숨김이 아니라 **API에서** 검사한다.
- **NFR-06 접근 로그**: 개인정보 조회·수정·삭제·다운로드 이력을 **2년** 보관.
- **NFR-01 성능**: 응답 시간 수치 대신 **구조 점검**(페이징, 인덱스, N+1 없음, 진행 표시). 이유는 다음 장의 C17에서.
- **NFR-12 시간대**: 모든 날짜 계산·야간 제한은 `Asia/Seoul`.
- **NFR-14 운영**: 단일 애플리케이션 서버 + MySQL 1대로 운영 가능해야 한다.

---

## 5. 결정 체크리스트 — 초안을 결정으로 바꾸는 장부

### 5-1. 왜 따로 두었나

명세서를 쓰다 보면 원래 기획에 정해져 있지 않아 **"초안으로 임의로 정한 내용"** 이 계속 생깁니다. 이걸 명세서 본문에 조용히 넣어 버리면, 나중에 왜 그렇게 정했는지 아무도 모릅니다. 그래서 따로 모았습니다.

항목마다 **무엇에 대한 결정인가 / 현재 초안 / 선택지 / 추천 / 결정**을 적고, 결정 열은 `미정` → `초안 유지` / `변경` / `제외` 중 하나로 채웁니다. 변경한 경우 **이전 초안과 "문제였던 점"을 지우지 않고** 남깁니다.

```mermaid
flowchart LR
    Q["명세서 작성 중<br/>정해지지 않은 빈칸"] --> D["초안 + 선택지 + 추천"]
    D --> T{"팀 결정"}
    T -- "초안 유지" --> S["명세서 반영"]
    T -- "변경" --> H["이전 초안 · 문제였던 점 보존<br/>새 결정 + 날짜"]
    T -- "제외" --> X["부록 또는 삭제 표시"]
    H --> S
    S --> P["ARCHITECTURE · CONTRACTS<br/>에 파생"]
```

| 묶음 | 내용 | 개수 |
| --- | --- | --- |
| A | 개발 전에 꼭 정해야 하는 것 (설계·데이터 구조에 영향) | 14 |
| B | 원래 기획에 없던 기능을 초안에서 추가한 것. 넣을지 말지 | 11 |
| C | 숫자·세부 규칙 기본값 | 23 |
| D | 법률 확인이 필요한 것 | 7 |
| E | 인사이트 기반 개선 제안 (결정끼리 맞물리며 생긴 빈틈) | 9 |
| F | 구현 전 세부 결정 (백엔드 이슈를 쓰며 찾은 빈칸) | 101 |

F 묶음이 101개로 가장 많다는 점이 이 프로젝트의 성격을 보여 줍니다. 큰 방향(A)보다 **구현하면서 발견한 빈칸**이 훨씬 많았습니다.

### 5-2. 대표 결정 ① C7 — 시간이 겹치는 예약

| 단계 | 내용 |
| --- | --- |
| 초안 | 경고만 하고 저장은 허용. "젤이 굳는 동안 다른 손님을 받는 등 일부러 겹치게 잡는 경우가 흔하다" |
| 문제였던 점 | 초안의 전제가 틀렸다. 실제로는 한 스탭이 한 번에 한 손님만 받는다. 겹침을 허용하면 **실수로 두 손님을 잡는 사고만** 생긴다 |
| 결정 (11/21) | 변경. 경고가 아니라 네이버 예약처럼 **예약된 시간을 처음부터 고를 수 없게** 한다. 워크인도 받지 않는다 |
| 서버 보장 | 화면 숨김과 별개로, 저장할 때 서버가 다시 검사. 동시에 같은 시간을 잡아도 하나만 저장되도록 **스탭 단위로 잠그고 검사** |

"워크인 없음"은 작아 보이지만 예측의 전제입니다. 모든 방문이 예약에서 시작해야 방문 기록이 빠지지 않고, 기록이 빠지지 않아야 주기 계산이 맞습니다.

### 5-3. 대표 결정 ② C12 — 고객 삭제 후 매출 통계

| 단계 | 내용 |
| --- | --- |
| 초안 | 식별 정보는 지우고 금액 통계만 남긴다 |
| 보류 이유 | 원칙만 있고 **무엇을 지우고 무엇을 남기는지**가 없어 구현이 사람마다 달라질 수 있었다 |
| 선택지 | ① 고객 행을 식별 정보 없는 빈 행으로 남김 ② 결제·방문의 `customer_id`를 NULL로 끊음 |
| 결정 (11/21) | **①**. 외래 키가 그대로라 과거 매출·재방문율·캠페인 연결 매출이 바뀌지 않고, 쿼리마다 NULL 처리가 필요 없다 |

결정 뒤에는 테이블마다 처리를 표로 박았습니다. `customer`는 이름·휴대폰 등을 비우고 상태 `DELETED`, 상담 메모·취향·동의·사진은 행 삭제, 결제·방문은 유지, 남은 확정 예약은 자동 취소, `access_log`는 법정 보관이라 유지. 같은 번호로 다시 등록하면 예전 기록과 연결하지 않고 **새 고객**으로 만듭니다.

### 5-4. 대표 결정 ③ C17 — 화면 응답 속도 목표

| 단계 | 내용 |
| --- | --- |
| 초안 | 고객 1만 명 매장 기준 주요 화면 2초 이내 |
| 문제였던 점 | 무엇을, 어떤 환경에서 재는지 없어 통과 여부를 판단할 수 없다. 모의 데이터라 "2초"는 **근거 없이 정밀해 보이기만** 한다 |
| 선택지 | ① 초안 유지 ② p95·부하 테스트 조건 추가 ③ 시간 수치 대신 구조 점검 |
| 결정 (11/21) | **③**. 느려지는 원인(인덱스 누락, N+1, 페이징 없음)은 모의 데이터에서도 똑같이 드러난다 |
| 보완 (11/23) | 시드 규모를 **매장 1곳 · 스탭 5명 · 고객 3천 명 · 3년 치 방문 약 1.9만 건**으로 조정. 하루 수용 한계를 생각하면 더 큰 규모는 현실에서 나올 수 없다고 봤다 |

나중에 이 결정대로 `EXPLAIN ANALYZE`를 돌려, **효과가 확인된 인덱스 2개만** V12 마이그레이션으로 더했습니다. 효과가 없거나 나빠진 후보는 넣지 않았습니다.

### 5-5. 대표 결정 ④ A6 · E3 — 무료 발송과 다른 앱 예약

| 항목 | 고민 | 결정 |
| --- | --- | --- |
| A6 메시지 발송 비용 | 문자 대행사는 건당 비용. 대안 5개(매장 휴대폰 문자 앱, 카카오톡 복사, 이메일, 무료 체험 건수, 가상 발송기) 비교 | **서비스 내부 가상 발송기**. 비용 0원, 발송 결과·도달·예약 발송·수신 거부를 거의 그대로 구현·시연. 발송은 `MessageSender` 한 곳을 거쳐 나중에 실제 발송으로 바꾸기 쉽게 |
| E3 다른 앱 예약 | 네이버로 이미 예약한 고객이 "주기 도래"로 떠서 불필요한 연락이 감 | 처음엔 이름·휴대폰만으로 "동의 대기" 고객을 만들려 했으나 **폐기**. 우리 서비스에서 동의받지 않은 사람의 정보는 넣지 않는다. 대신 **고객 없는 예약**(스탭·시간·예정 시술·예약 경로만)으로 시간을 막고, 손님이 온 뒤 연결 |

E3의 변경은 이 프로젝트에서 가장 많이 배운 결정 중 하나였습니다. "편하게 미리 등록해 두자"는 생각이 **동의 목적 범위**라는 원칙과 부딪혔고, 결국 **"동의는 그 사람을 관리해도 되는지의 문제이지, 매출이 생긴 사실까지 지울 이유는 아니다"** 라는 문장으로 정리됐습니다. 동의를 거부한 손님은 "고객 없음"으로 마감해 매출·방문 수에는 넣고, 예측·재방문율에서는 뺍니다.

---

## 6. 아키텍처

### 6-1. 기술 스택

| 영역 | 기술 |
| --- | --- |
| 프론트 | Next.js 16 (App Router) · React 19 · TypeScript 5.9, **정적 빌드**(`output: 'export'`), 자체 화면 문구 사전(한국어·영어) |
| 백엔드 | Java 21 · Gradle · Spring Boot 4.2 (Spring MVC, Spring Security 세션, Spring Data JPA, Bean Validation) · Flyway |
| DB | MySQL 8.4 (Docker Compose, utf8mb4, Asia/Seoul) |
| 예약 발송 | Spring `@Scheduled` (별도 메시지 큐 없음) |
| 사진 | 서버 로컬 비공개 디렉터리 + HMAC 서명 URL(만료 5분) |
| 포매터 | Spotless + google-java-format AOSP 스타일 |

이전 모듈에서 배운 백엔드 구조(Spring Boot + Security 세션 + JPA)는 그대로 가져가고, 프론트만 React + Next.js로 바꿨습니다. 프론트 런타임 의존성은 결국 `next` · `react` · `react-dom` · `driver.js`(사용 가이드) 네 개뿐이었습니다. 차트 라이브러리, TanStack Query, Tailwind는 후보에 올렸다가 **필요가 생기지 않아** 쓰지 않았습니다.

### 6-2. 시스템 구성 — 배포 없이 로컬에서

```mermaid
flowchart LR
    B["브라우저"] -- "127.0.0.1:3000" --> N["Next.js 개발 서버<br/>화면 (정적 빌드 제약 그대로)"]
    N -- "/api/** 만 rewrites" --> S["Spring Boot :8080<br/>Security · Controller<br/>Service + JPA · Scheduler<br/>가상 발송기"]
    S -- JPA --> DB[("MySQL 8.4 :3306<br/>개발 DB")]
    S --> PH["사진 저장소<br/>로컬 비공개 디렉터리"]
    S -. "확장 (계획 없음)" .-> SMS["실제 문자 API"]
    style S fill:#FDE8EC,stroke:#8A3A52,stroke-width:2px
```

브라우저는 3000번만 엽니다. `/api/**`는 Next.js가 8080으로 넘기므로 브라우저 입장에서는 **같은 출처**이고, 그래서 세션 쿠키·CSRF가 그대로 동작하고 CORS 설정이 필요 없습니다. 서버·DB는 모두 `127.0.0.1`에만 열었습니다.

**정적 빌드**를 고른 이유는 실제 운영이라면 Spring Boot 하나가 화면과 API를 함께 제공할 수 있게 하기 위해서입니다(NFR-14). 대신 제약이 따릅니다.

- Next.js 서버 기능(SSR, API Routes, Server Actions, 미들웨어)을 쓰지 않는다. 데이터는 모두 브라우저에서 `/api`로 가져온다.
- 동적 경로(`/customers/[id]`) 대신 쿼리로 연다: `/customers/detail?id=12`. 빌드할 때 고객 ID를 알 수 없기 때문이다.
- 이 제약은 개발 서버에서도 똑같이 지킨다. 개발 서버에서는 동작해도 `next build`에서 실패하기 때문이다.

### 6-3. 서버가 규칙을 지킨다

중간 발표에서 이 설계를 한 줄로 요약했습니다. **"예약 겹침 · PIN 권한 · 동의 여부를 화면이 아니라 서버가 다시 검사한다."** 화면에서 버튼을 숨기는 것은 편의일 뿐입니다.

요청 하나가 들어오면 서버는 이 순서로 검사합니다.

```mermaid
flowchart TD
    R["API 요청"] --> A{"매장 세션?"}
    A -- "없음" --> E1["401 unauthorized"]
    A -- "있음" --> W{"현재 근무자?"}
    W -- "없음" --> E2["403 worker_required"]
    W -- "있음" --> F{"이 기능의 설정"}
    F -- "공용" --> OK["통과"]
    F -- "PIN" --> P{"PIN 인증 유효?"}
    P -- "예" --> OK
    P -- "아니오" --> E3["403 pin_required"]
    F -- "원장 PIN" --> O{"PIN 인증 스탭이 원장?"}
    O -- "예" --> OK
    O -- "아니오" --> E4["403 owner_pin_required"]
    OK --> M{"대상이 이 매장 것?"}
    M -- "아니오" --> E5["404 not_found"]
    M -- "예" --> MK["연락처 권한 없으면<br/>응답에서 마스킹"]
```

세션에는 세 가지 값을 둡니다.

| 값 | 생기는 때 | 없어지는 때 |
| --- | --- | --- |
| 매장 (`shopId`) | 매장 계정 로그인 | 로그아웃, 세션 만료 |
| 현재 근무자 (`currentStaffId`) | 근무자 PIN 입력 | 근무자 전환, 로그아웃 |
| PIN 인증 스탭 · 만료 시각 | 잠긴 기능 PIN 입력 | 인증·[연장]한 때부터 10분, [잠금], 다른 스탭으로 근무자 전환 |

나머지 보안 장치는 요구사항에서 바로 나왔습니다. 비밀번호·PIN은 BCrypt 해시, 세션 쿠키 `HttpOnly`·`SameSite`, CSRF 보호. 로그인 5회 실패 시 15분 잠금, PIN은 **매장 단위로** 실패가 5회 쌓이면 5분 차단(성공해도 횟수를 되돌리지 않아 무작위 대입을 막음). 로컬 http라 쿠키 `Secure`·HTTPS·매일 백업은 갖추지 않았고, 이것은 **"실제 운영으로 바꿀 때 반드시 갖출 조건"** 으로 문서에 남겼습니다.

### 6-4. 한 화면, 여러 API — 시술 마감 카드

명세서 2장에는 "한 화면에 여러 기능의 정보가 함께 나오면 각 영역은 그 기능의 설정을 따른다"는 규칙이 있습니다. 그래서 고객 상세나 시술 마감 카드처럼 영역이 섞인 화면은 **영역마다 API를 나눠** 각 API가 자기 기능 키로 검사하게 했습니다.

```mermaid
sequenceDiagram
    participant UI as 시술 마감 카드
    participant API as Spring Boot
    participant DB as MySQL
    participant FS as 사진 저장소
    opt 고객 없는 예약이면
        UI->>API: 고객 연결 또는 신규 등록 (RESERVATION, CUSTOMER_WRITE)
    end
    UI->>API: POST consents 동의 받기 (CONSENT)
    API->>DB: 동의 이력 저장 (각자 트랜잭션)
    UI->>API: POST reservations/ID/closing (RESERVATION, Idempotency-Key)
    Note over API,DB: 한 트랜잭션<br/>결제 · 방문 · 실제 시술 · 방문 메모 · 예약 완료 · 귀속
    API-->>UI: visitId
    UI->>API: POST visits/ID/photos (CUSTOMER_WRITE)
    API->>FS: 파일 먼저 저장 (무작위 키)
    API->>DB: photo 행 생성
    Note over UI,API: 사진이 실패해도 마감은 유지된다
```

- 마감 저장이 실패하면 아무것도 남지 않습니다. 먼저 받은 동의는 **실제 동의**라 유지합니다.
- 사진이 실패해도 마감은 유지되고, 완료된 예약에서 사진만 다시 올립니다.
- 결제·방문 생성·예약 완료를 한 트랜잭션으로 묶어야 해서, `PAY`(결제) 패키지를 따로 두지 않고 `visit` 패키지에 넣었습니다.

![시술 마감 카드](./showcase/keepsy/assets/closing-Nj2IzoZE.jpg)

### 6-5. 패키지 구조

명세서의 영역 코드를 그대로 패키지 경계로 썼습니다.

| 패키지 | 영역 | 담는 것 |
| --- | --- | --- |
| `account` | ACC · SET 일부 | 매장 가입·로그인, 스탭, PIN 인증, 근무자 전환, 기능별 공용/PIN, 매장 정보 |
| `customer` | CUS | 고객, 동의 이력, 취향, 상담 메모, 사진, CSV, 파기 |
| `reservation` | RSV | 예약, 예정 시술, 예약 가능 시간 계산 |
| `visit` | VIS · PAY | 방문, 실제 시술, 결제, 시술 마감 카드 |
| `prediction` | PRD | 다음 방문 기간 계산, 상태 분류, 우선순위, 스냅샷 |
| `campaign` | CMP | 템플릿, 캠페인, 대조군, 가상 발송기·가상 휴대폰, 수신 거부 |
| `analytics` | ANL | 퍼널, 귀속, 연결 매출, 예측 정확도, 직원별 성과 |
| `dashboard` · `search` · `settings` | DSH · SCH · SET | 대시보드 조합, 검색, 시술 메뉴·카테고리·휴무일 |
| `common` | NFR | 보안, 권한 검사, 오류 응답, 접근 로그, 시간대, 페이지 응답 |

도메인 사이 규칙은 팀 결정으로 정했습니다(11/23).

- 다른 도메인의 엔티티는 **객체가 아니라 ID로** 참조한다 (`Long customerId`). 그 도메인의 엔티티·Repository를 import하지 않는다.
- 다른 도메인 값이 필요하면 **쓰는 쪽** 도메인의 `port` 패키지에 인터페이스를 두고, 반환 타입은 내 도메인의 record로 한다.
- 대시보드·성과 분석 같은 화면용 횡단 조회는 `query` 패키지의 조회 전용 Repository에서 **DTO Projection**으로 필요한 컬럼만 가져온다.
- 값만으로 결과가 정해지는 규칙(예측 계산, 상태 분류, 우선순위, 귀속, 예약 가능 시간, 광고 문구·바이트 계산, 야간 제한)은 **별도 클래스로 떼어 단위 테스트**한다.

이 원칙에서 벗어난 곳(행 잠금을 위해 다른 도메인 테이블을 JDBC로 직접 읽는 어댑터 5개)은 숨기지 않고 **"제한적 구현 예외"** 로 이름까지 문서에 적어 두었습니다.

---

## 7. DB 설계 — 26개 테이블, Flyway 19개

### 7-1. 핵심 테이블 관계

모든 업무 테이블에 `shop_id`가 있지만, 그림에서는 생략하고 기록 → 예측 → 발송 흐름의 핵심만 그렸습니다.

```mermaid
erDiagram
    shop ||--o{ staff : "스탭"
    shop ||--o{ customer : "고객"
    shop ||--o{ service_menu : "시술 메뉴"
    customer |o--o{ reservation : "고객 없는 예약은 비움"
    staff ||--o{ reservation : "담당"
    reservation ||--o{ reservation_service : "예정 시술"
    service_menu ||--o{ reservation_service : ""
    reservation ||--o{ payment : "결제는 예약에서만"
    visit |o--o{ reservation : "완료 시 연결"
    customer |o--o{ visit : "방문"
    visit ||--o{ visit_service : "실제 시술"
    visit ||--o{ photo : "사진"
    customer ||--o{ consent : "동의 이력"
    customer ||--o{ customer_prediction : "카테고리별 예측"
    customer ||--o{ prediction_snapshot : "예측 기록"
    campaign ||--o{ campaign_target : "대상"
    campaign |o--o{ campaign_message : "고객별 발송"
    campaign_message |o--o{ visit_service : "귀속"

    customer {
        BIGINT id PK
        BIGINT shop_id FK
        VARCHAR name
        VARCHAR phone
        VARCHAR service_caution
        VARCHAR health_caution
        VARCHAR status
    }
    reservation {
        BIGINT id PK
        BIGINT customer_id FK
        BIGINT staff_id FK
        DATETIME start_at
        DATETIME end_at
        VARCHAR status
        VARCHAR channel
        BIGINT visit_id FK
    }
    visit {
        BIGINT id PK
        BIGINT customer_id FK
        DATE visit_date
        VARCHAR source
    }
    visit_service {
        BIGINT id PK
        BIGINT visit_id FK
        BIGINT service_menu_id FK
        VARCHAR category
        BIGINT staff_id FK
        BOOLEAN cycle_excluded
        BIGINT attributed_message_id FK
    }
    customer_prediction {
        BIGINT id PK
        BIGINT customer_id FK
        VARCHAR category
        INT basis_visit_count
        INT avg_interval_days
        DATE start_date
        DATE end_date
        BOOLEAN end_signal
        VARCHAR handling_mark
    }
    campaign_message {
        BIGINT id PK
        BIGINT campaign_id FK
        BIGINT customer_id FK
        BOOLEAN control_group
        VARCHAR message_type
        VARCHAR send_status
    }
```

| 묶음 | 테이블 |
| --- | --- |
| 매장·계정 | shop, staff, day_off, password_reset_token, virtual_mail |
| 설정 | service_menu, service_category |
| 고객 | customer, consent, preference_tag, consult_note |
| 예약·방문·결제 | reservation, reservation_service, visit, visit_service, visit_note, payment, photo |
| 예측 | customer_prediction, prediction_snapshot |
| 캠페인 | message_template, campaign, campaign_target, campaign_message |
| 기록 | access_log, search_miss_log |

### 7-2. 설계에서 지킨 것

| 항목 | 규칙 |
| --- | --- |
| 매장 격리 | 모든 업무 테이블에 `shop_id`, 모든 조회 조건에 세션의 `shop_id`. API는 경로·본문에 매장 ID를 **아예 받지 않는다** |
| 예정 / 실제 2단계 (A13) | 예약에는 예정 시술(`reservation_service`, 1개 이상 필수), 방문에는 실제 시술(`visit_service`). 손님이 시술을 못 정했으면 [상담 후 진행] 체크 |
| 시점 값 저장 | `visit_service`에 마감 때의 메뉴 가격, `prediction_snapshot`에 예측을 만든 시점의 기간 — 나중에 설정이 바뀌어도 과거 결과가 흔들리지 않게 |
| 이력 행 | 동의는 덮어쓰지 않고 이력 행으로 누적, 최신 행이 현재 상태. 정정도 새 행 |
| 고유 제약 | (shop_id, phone), (customer_id, visit_date), (customer_id, category), (campaign_id, customer_id) |
| 매장 설정값 | 이탈 신호 상한·귀속 기간·일 발송 한도·보관 기간 등은 **`shop` 칼럼**에. 코드 상수로 두지 않는다 |
| enum | DB에는 문자열로 저장(`EnumType.STRING`) |

### 7-3. Flyway — 고치지 않고 더한다

스키마는 `ddl-auto`로 만들지 않고 Flyway 마이그레이션(`V{n}__{설명}.sql`)으로만 관리합니다(`ddl-auto`는 `validate`). 규칙은 하나, **이미 적용된 파일은 고치지 않고 새 버전을 더한다**입니다.

여러 사람이 동시에 첫 스키마를 만들면 버전 번호가 겹치기 때문에, V1~V6은 **이슈별로 번호를 미리 정해 두고** 나눠 맡았습니다(V1 매장·스탭, V2 고객·동의, V3 예약·방문·결제, V4 예측, V5 캠페인, V6 접근 로그). 이후 결정이 생길 때마다 V7(`campaign_target`)부터 V19까지 더해 갔습니다. 중간에 `change_log`를 만들었다가(V15) 다음 버전에서 지운(V16) 기록도 그대로 남아 있습니다. 그래서 만든 테이블은 27개, 현재 테이블은 26개입니다.

적용된 파일의 주석이 실제와 조금 달라진 경우도 파일을 고치지 않고, ARCHITECTURE 문서에 **"migration과 문서의 작은 차이"** 로 따로 적어 두었습니다.

### 7-4. DB는 세 개

```mermaid
flowchart LR
    DEV["개발 DB<br/>mysql :3306<br/>볼륨 유지"]
    TEST["테스트 DB<br/>mysql-test :3307<br/>tmpfs, 내리면 사라짐"]
    DEMO["데모 DB<br/>mysql-demo :3308<br/>seedDemo 시드 적재"]
    APP["Spring Boot"] --> DEV
    T["./gradlew build<br/>테스트"] --> TEST
    S["시연 · 성능 점검"] --> DEMO
```

일부 테스트는 모든 매장의 발송 대기·접근 로그를 바꿉니다. 같은 DB를 쓰면 **테스트가 개발 데이터를 망가뜨릴 수** 있습니다. 그래서 Docker Compose 프로필로 테스트 DB와 데모 DB를 나눴고, 테스트 쪽은 DB 이름이 `_test`로 끝나는지 먼저 확인하는 가드를 두었습니다. 내장 DB는 쓰지 않고 실제 MySQL로 테스트합니다.

---

## 8. API 계약 — CONTRACTS.md

### 8-1. 공통 규칙

| 항목 | 규칙 |
| --- | --- |
| 경로 | 모두 `/api/`로 시작, 자원은 복수형 kebab-case (`/api/service-menus`) |
| 상태 변경 | 하위 경로 `POST` (`/api/reservations/{id}/no-show`, `/api/campaigns/{id}/send`) |
| JSON | `camelCase`, ID는 숫자, 금액은 원 단위 정수 |
| 날짜 · 시각 | `YYYY-MM-DD`, ISO 8601 오프셋 포함(`+09:00`), 영업시간은 `HH:mm` |
| 페이지 | 요청 `?page=0&size=20`, 응답 `{ items, page, size, totalElements }` |
| 기간 조회 | 주간 캘린더처럼 기간을 **최대 7일**로 제한한 조회는 페이징하지 않음 |
| 매장 | 경로·쿼리·본문에 매장 ID를 받지 않는다. 항상 세션의 매장 |

### 8-2. 오류 응답 — code로 분기한다

모양은 하나로 통일했습니다.

```json
{ "error": { "code": "pin_required", "message": "PIN을 입력해 주세요" } }
```

`code`는 소문자 snake이고 **화면은 `code`로 분기**합니다. `message`는 사용자에게 그대로 보여 줄 한국어 문장입니다. 오류 code는 모두 20개이고, 같은 상황은 모든 API에서 같은 code를 씁니다. 새 code는 **이 표에 먼저 추가**합니다.

| 상황 | code | HTTP |
| --- | --- | --- |
| 로그인 안 됨 · 세션 만료 | `unauthorized` | 401 |
| 현재 근무자 없음 | `worker_required` | 403 |
| 잠긴 기능인데 PIN 인증 없음 | `pin_required` | 403 |
| 원장 PIN이 필요한 기능 | `owner_pin_required` | 403 |
| 대상이 없거나 다른 매장 것 | `not_found` | 404 |
| 입력 오류 | `invalid` | 400 |
| 예약 시간 겹침 · 영업시간 밖 · 휴무 | `reservation_conflict` | 409 |
| 동의가 필요한 입력 (사진·건강 정보) | `consent_required` | 409 |
| 캠페인 검토 체크 없음 | `review_required` | 409 |
| 야간 발송 차단 | `night_send_blocked` | 409 |
| 일 발송 한도 초과 | `daily_limit_exceeded` | 409 |
| 로그인 · PIN 잠금 중 | `login_locked` · `pin_locked` | 429 |

Spring Security의 인증·인가 실패도 같은 모양으로 응답하도록 `AuthenticationEntryPoint`와 `AccessDeniedHandler`를 맞췄습니다.

### 8-3. 기능 키

명세서 2장 권한 표의 한 행이 **기능 키** 하나이고, 화면과 API가 같은 키를 씁니다. `RESERVATION`, `INSIGHT`, `CUSTOMER_VIEW`, `CONTACT_FULL`, `CAMPAIGN_SEND`, `SALES_ANALYTICS`, `OWNER_PIN` 등 13개입니다. 키 이름에 `OWNER`/`STAFF` 같은 **폐기된 역할 이름을 단독으로 쓰지 않는다**는 규칙도 있습니다. 역할 구조를 없앤 결정(A3)이 이름에서 다시 살아나지 않게 하기 위해서입니다.

### 8-4. 대표 엔드포인트

엔드포인트 표는 영역별로 7묶음, 90행입니다. 흐름을 따라 몇 개만 뽑으면 이렇습니다.

| 메서드 · 경로 | 하는 일 | 권한 |
| --- | --- | --- |
| `POST /api/session` · `PUT /api/session/worker` | 매장 로그인 · 근무자 PIN 입력 | 비로그인 · 매장 세션 |
| `POST /api/session/pin` | 잠긴 기능 PIN 인증 | 근무자 |
| `GET /api/reservations/available-times` | 담당 스탭의 예약 가능한 시작 시각(30분 단위) | `RESERVATION` |
| `POST /api/reservations/{id}/closing` | 시술 마감 저장 (한 트랜잭션, `Idempotency-Key`) | `RESERVATION` |
| `GET /api/customers/{id}/contact` | 연락처 전체 | `CONTACT_FULL` |
| `GET /api/insights?status=&category=` | 상태별 고객 × 카테고리 행, 추천 액션 | `INSIGHT` |
| `POST /api/campaigns/{id}/review` | 검토 체크 (검토자·시각 기록) | `CAMPAIGN_SEND` |
| `POST /api/campaigns/{id}/send` | 즉시 발송 | `CAMPAIGN_SEND` |
| `GET /api/campaigns/{id}/control-comparison` | 발송군 vs 대조군 | `CAMPAIGN_VIEW` |
| `GET /api/analytics/summary?period=` | 매출, 방문 수, 신규 고객, 주기 내 재방문율 | `SALES_ANALYTICS` |

### 8-5. 계약 변경 절차 — 두 번 바뀐 순서

처음 규칙은 **"요구사항이 바뀌면 결정체크리스트 → 명세서 → CONTRACTS 순으로, 이 문서에서 먼저 바꾸지 않는다"** 였습니다. 구현이 본격화된 뒤 12/3 팀 결정으로 **"구현 단계에서는 코드가 먼저, docs는 나중"** 으로 바꿨습니다. 대신 코드 PR 본문 「영향 범위」에 바뀐 계약·스키마·결정을 반드시 적고, 문서 정리 단계에서 머지된 PR을 근거로 문서를 맞춥니다. 그리고 CONTRACTS는 그 뒤 실제 구현의 컨트롤러 매핑과 **전수 대조**해 `[제안]`을 `[확정]`으로 바꿨습니다.

---

## 9. 도메인 정책 — 재방문 예측과 캠페인 규칙

### 9-1. 다음 방문 기간 계산 (A7)

머신러닝 없이 **방문 간격 통계와 시술별 기본 주기**만으로 계산합니다. 설명하기 쉽고, 데이터가 적어도 동작하고, 추가 서버 비용이 없기 때문입니다. 예측은 **고객 × 시술 카테고리**별로 따로 계산합니다.

| 방문 수 | 기준 간격 | 예측 범위 |
| --- | --- | --- |
| 3회 이상 | 최근 5개 간격의 평균 | 평균 ± 표준편차 (최소 ±3일) |
| 2회 | 실제 간격 1개와 기본 주기 중간값의 평균 | 기본 주기의 범위 폭 |
| 1회 | 마지막 시술의 기본 주기 | 기본 주기 범위 그대로 |

"최근 5개"만 쓰는 이유는 이사, 계절, 생활 변화로 습관이 바뀌면 오래된 기록이 예측을 흐리기 때문입니다. 구현 직전(11/23)에는 공식에 없던 세부까지 정했습니다. 표준편차는 모집단(÷n), 소수 범위는 **시작일 내림·종료일 올림**(범위를 바깥으로 넓혀 "주기 도래"를 놓치지 않게).

기본 주기 초기값은 네일 21~28일, 속눈썹 30~60일, 왁싱 28~42일, 반영구 365~730일, 기타 28~56일이고 매장 설정에서 바꿉니다.

### 9-2. 메뉴 예측 속성 (E5)

원장이 이미 아는 시술 지식을 **설정 한 칸**으로 예측에 넣는 방법입니다.

| 속성 | 예 | 처리 |
| --- | --- | --- |
| 일반 (`NORMAL`) | 젤네일, 속눈썹 연장 | 주기 계산에 사용 |
| 주기 계산 제외 (`EXCLUDE`) | 반영구 리터치, 무료 보수, 아트 추가 | 이 시술만 받은 방문은 간격 계산에서 뺀다. 리터치(4~6주)가 1~2년 주기를 끌어내리는 것을 막는다 |
| 종료 신호 (`END_SIGNAL`) | 젤 제거만 | 예측을 새로 시작하지 않고 **바로 이탈 신호**로 본다 |

### 9-3. 상태 분류와 우선순위

```mermaid
stateDiagram-v2
    direction LR
    state "예정" as SCHEDULED
    state "주기 도래" as DUE
    state "이탈 신호" as CHURN
    state "장기 미방문" as LONG
    [*] --> SCHEDULED : 방문 기록
    SCHEDULED --> DUE : 예측 시작일 도달
    DUE --> CHURN : 예측 종료일 지남
    CHURN --> LONG : 이탈 신호 기간 지남
    DUE --> [*] : 다음 예약에 같은 시술
    CHURN --> [*] : 재방문
    LONG --> [*] : 재방문 또는 관리 종료
```

| 상태 | 조건 (오늘 기준) | 기본 액션 |
| --- | --- | --- |
| 예정 | 오늘이 예측 시작일 전 | 없음 |
| 주기 도래 | 예측 시작일 ~ 예측 종료일 | 재방문 안내 템플릿 |
| 이탈 신호 | 예측 종료일 이후 ~ 종료일 + 이탈 신호 기간 | 안부·혜택 템플릿 |
| 장기 미방문 | 그 이후 | 재방문 혜택 템플릿 또는 관리 종료 |

이탈 신호 기간은 그 고객의 해당 시술 평균 간격이고(상한 기본 120일), 상태는 **조회할 때 오늘 날짜로 계산**해서 야간 배치가 필요 없습니다(A12). 다음 예약에 같은 시술이 있으면 그 시술은 관리 대상에서 빠집니다.

"오늘 관리할 고객"(대시보드 상위 10행)은 머신러닝 없이 **원장에게 "왜 이 고객이 먼저인지" 설명할 수 있는 규칙**으로 정렬합니다(E6).

1. **경과 비율** 높은 순: (오늘 − 예측 종료일) ÷ 이탈 신호 기간. 이탈 신호가 끝나기 직전 고객이 맨 위로 온다.
2. 수신 동의 고객 먼저 (바로 연락할 수 있으니까)
3. 최근 6개월 결제 합계 높은 순

경과 비율로 나누기 때문에 주기가 2년인 반영구와 3주인 네일도 **같은 기준에서** 비교됩니다.

![인사이트 — 재방문 관리](./showcase/keepsy/assets/insights-DkGqrhX-.jpg)

### 9-4. 캠페인 규칙 — 실수해도 위반 발송이 나가지 않게

기획서의 기준 문장은 **"법규 준수는 운영 안내가 아니라 시스템 제약으로 구현한다. 사용자가 실수해도 위반 발송이 나가지 않게 한다"** 였습니다. 법 조항은 설계 근거로만 인용했고, 상업 운영이 아니라 조문 원문 확인·법무 검토는 이번 범위에서 하지 않았습니다.

| 규칙 | 내용 |
| --- | --- |
| 캠페인 단위 (E7) | 캠페인마다 **시술 카테고리 하나**. 성과도 같은 카테고리만 귀속 |
| 자동 제외 | 수신 거부 → 미동의·철회 → 재발송 제한(기본 7일) 순으로, 고객당 사유 하나 |
| 광고 표기 | "(광고)"·매장명·연락처, 끝에 무료 수신 거부 방법을 **서버가 붙이고**, 사용자가 지우거나 바꿀 수 없음 |
| 야간 제한 | 서울 시간 21:00~08:00 즉시 발송 차단. 야간 광고 동의 고객만 대상이면 허용 |
| 검토 체크 | "대상과 문구를 검토했습니다"를 체크해야 발송 버튼 활성. **서버도** 검토자·검토 시각이 없으면 거부 |
| 일 발송 한도 | 매장별 기본 500건 |
| 대조군 (E2) | 대상 중 0~50%(기본 0%)를 무작위로 빼서 보내지 않고, 재방문율을 나란히 비교 |
| 귀속 (A8) | 발송 후 **14일** 안에 생긴 같은 카테고리의 첫 예약·방문을 가장 최근 발송에 연결 |

캠페인 상태는 조건부 UPDATE로 바꿉니다. "같은 캠페인 중복 발송 방지"를 비관적·낙관적 락 대신 `WHERE status IN ('DRAFT','SCHEDULED')`로 해결했고, 바뀐 행이 1이 아니면 409로 돌려보냅니다. 두 번째 방어선은 `campaign_message`의 (campaign_id, customer_id) 고유 제약입니다.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> DRAFT : 캠페인 만들기
    DRAFT --> SCHEDULED : 예약 발송 지정
    SCHEDULED --> SCHEDULED : 다시 지정
    DRAFT --> SENDING : 즉시 발송
    SCHEDULED --> SENDING : 예약 시각 도달 후 재검사
    SENDING --> SENT : 남은 PENDING 없음
    DRAFT --> CANCELED : 사용자 취소
    SCHEDULED --> CANCELED : 취소 또는 한도 초과
```

---

## 10. 개발 규칙 — 여러 사람, 여러 AI 세션

### 10-1. 브랜치 · PR · CI

```mermaid
flowchart LR
    I["이슈<br/>요구사항 ID · 우선순위"] --> B["브랜치<br/>feat/12-shift-login"]
    B --> P["PR<br/>feat(rsv): 설명"]
    P --> C{"CI<br/>backend · frontend"}
    C -- "실패" --> B
    C -- "통과 + 승인 1명" --> M["squash merge<br/>to main"]
```

| 항목 | 규칙 |
| --- | --- |
| 흐름 | `main` 하나 + 작업 브랜치. `main`에 직접 push 금지, force push 금지 |
| 브랜치 이름 | `<type>/<이슈번호>-<짧은-설명>`, 이슈 없는 소규모 작업은 `<type>/<짧은-설명>` |
| PR 제목 | `<type>(<scope>)?: <설명>`. scope는 영역 라벨과 같은 값(`acc`, `rsv`, `cmp` …). squash하면 PR 제목이 `main`의 커밋이 됨 |
| 리뷰 | 승인 1명 이상이면 작성자가 바로 머지. 변경이 400줄을 넘으면 나눔 |
| CI | PR과 `main` push마다 `backend`(MySQL 8.4 서비스 컨테이너 + `./gradlew build`, 테스트·Spotless 포함)와 `frontend`(`npm ci` → lint → test → build). 둘 다 통과해야 머지 |
| 이슈·라벨 | 템플릿 Feature · Bug · Task, 라벨은 종류 + `area:<영역>`. 우선순위 라벨과 마일스톤은 쓰지 않음 |

PR 템플릿에는 **"설계 판단과 대안"** 과 **"검증 — 실제로 돌린 명령만 적고, 못 한 것은 못 했다고 적는다"** 칸이 있습니다. 문서 동기화 체크박스(결정체크리스트 → 명세서 → 파생 문서 순서 반영, 비밀 값·실제 개인정보 없음)도 함께 있습니다.

### 10-2. 충돌 줄이기 (11/24 결정)

여러 사람이 **각자 Claude Code 세션에서 동시에** 작업하다 보니 쌓인 PR과 공용 파일에서 충돌이 반복됐습니다. 그래서 규칙을 따로 만들었습니다.

1. **PR을 쌓지 않는다.** 앞 PR이 머지된 뒤 `main`에서 새 브랜치를 딴다.
2. PR을 올리기 직전과 머지 직전에 `git fetch && git rebase origin/main` 후 빌드한다. 충돌은 작성자가 푼다.
3. 승인되면 바로 머지한다. 승인된 PR을 쌓아 두지 않는다.
4. 공용 파일(`common/`, `application.yaml`, `SecurityConfig`)은 기능 PR과 나눠 작게 올린다.
5. 공용 문서·목록은 끝에 덧붙이지 않고 **정해진 자리에** 넣는다.

### 10-3. 코드 스타일

| 백엔드 | 프론트 |
| --- | --- |
| Controller → Service → Repository. 트랜잭션은 Service에, 조회는 `readOnly = true` | TypeScript `strict`, `any` 금지 |
| Entity는 `@Getter` + `@NoArgsConstructor(PROTECTED)`만. `@Setter`·`@Data` 금지, 값은 엔티티 메서드로만 | API는 `src/lib/api.ts` 한 곳으로만. 화면에서 `fetch('/api/…')` 직접 호출 금지 |
| 상태 전이 규칙(예약 완료·취소·노쇼, 캠페인 상태)은 엔티티 메서드에 | 오류 code 처리도 그 한 곳에서 |
| `@ManyToOne`은 `LAZY` 명시, `@ManyToMany` 대신 연결 엔티티 | 버튼 숨김은 편의일 뿐, 실제 검사는 서버 |
| 반복문 안에서 Repository 호출 금지 → ID 모아 한 번에 | 스타일은 CSS Modules로 시작 |
| 비밀번호·PIN·연락처는 로그에 남기지 않음. 개인정보 접근은 `access_log`에만 | 서버 기능·동적 경로 금지 (정적 빌드) |

### 10-4. AI 규칙 파일

두 저장소 모두 `CLAUDE.md`와 `.claude/rules/` 네 파일을 두었습니다.

| 파일 | 담은 것 |
| --- | --- |
| `git-workflow.md` | 사용자가 요청할 때만 commit·push, `main` force push 금지, 결정을 반영한 커밋엔 결정 번호(예: `E3`, `C17`) |
| `scope-control.md` | "같이 고치면 좋아 보이는 것"을 발견해도 범위를 넓히지 않는다. 근거 없이 하지 않는 변경 목록(결정 열 수정, ID 재정렬, `[제안]`→`[확정]`, API 계약·스키마·권한 정책 변경 등) |
| `security.md` | `.env` 내용을 읽거나 출력하지 않는다, **실제 고객 개인정보를 쓰지 않는다**, 예시 번호는 가짜임이 분명한 값만 |
| `verification.md` | **실제로 실행한 검사만 "통과"라고 쓴다.** 검사를 통과시키려고 기준을 약하게 고치지 않는다. flaky test를 재실행으로 숨기지 않는다 |

docs 저장소의 `CLAUDE.md`에는 **"흔들리면 안 되는 확정 사항"** 목록이 있습니다. 모두 스탭(역할 없음), 가상 발송기만, 모의 데이터만, 워크인 없음, 고객 × 카테고리 예측, 캠페인은 카테고리 하나… 구현 설계나 예시를 쓸 때 특히 자주 어긋나는 것들을 모아 둔 목록입니다. 결정을 대신 내리지 않고, 근거로 답이 정해지지 않는 충돌은 **양쪽 원문과 위치를 적어 보고**하게 했습니다. 문서 정합성 검사는 `doc-editor` 에이전트, 긴 리뷰 글 정리는 `review-brief` 스킬로 나눴습니다.

---

## 11. 확정한 것과 다음 단계

### 11-1. 기획 발표 이후 더한 것

만들면서 찾은 빈틈을 결정으로 메운 것들입니다(중간 발표 기준).

| 결정 | 내용 | 이유 |
| --- | --- | --- |
| F72 매장 업종 선택 | 가입 때 5개 업종 중 1개 이상, 안 하는 업종의 메뉴·카테고리는 화면에서 숨김 | 네일만 하는 매장이 왁싱 선택지를 매번 보지 않게 |
| F71 미래 예약 마감 불가 | 예약일이 오늘보다 늦으면 시술 마감·완료를 막음 | 미래 방문이 생기면 "시술 후 −14일" 같은 잘못된 문구가 나감 |
| F77 결제·방문 정정 | 마감한 예약에서 결제를 보고 수정·취소, 방문 수정은 히스토리북에서 | 잘못 입력한 결제를 고칠 길이 필요 |
| F73 가입 정보 최소화 | 매장 연락처는 필수, 사업자번호·주소는 받지 않음 | 쓰는 기능이 없는 정보는 받지 않는다 |

### 11-2. 수용한 한계

로컬 시연이라 갖추지 않은 것(세션 쿠키 `Secure`, HTTPS, 매일 백업)과, 드문 경로라 고치지 않은 것들은 ARCHITECTURE 9장 「알려진 한계와 미구현」에 **"수용한 한계"** 로 분류해 근거와 바꾸는 조건을 함께 적었습니다. 화면 흐름의 E2E 자동화가 없다는 것도 그 목록에 있습니다.

### 11-3. 다음 단계

중간 발표(12/1)에서는 01 기록을 시연하고 02 분석을 로직으로 소개했습니다. 12/10 최종 발표에서는 **03 제안 → 04 검토 → 05 발송 → 06 성과 추적**까지 여섯 단계 전체를 이어서 보여 주는 것이 목표입니다.

---

## 12. 마치며 — 결정을 남긴다는 것

Module 2 프로젝트에서는 "판정은 서버 한 곳에서"를 배웠습니다. Keepsy에서도 그 원칙은 그대로였습니다. 이번에 새로 배운 것은 **결정을 어떻게 남기느냐**였습니다.

| 이전에는 | 이번에는 |
| --- | --- |
| 문서마다 같은 숫자를 따로 적음 | 원본은 한 곳, 나머지는 ID(`C7`, `FR-RSV-04`)로 가리킴 |
| 정해지지 않은 값을 초안으로 조용히 채움 | 결정체크리스트에 초안·선택지·추천을 적고 팀이 결정 |
| 바뀐 결정은 덮어씀 | 이전 초안과 "문제였던 점"을 지우지 않고 남김 |
| 성능 목표 "2초" | 모의 데이터에서 증명할 수 없는 숫자는 쓰지 않음 |
| 문서를 먼저 고치고 코드를 맞춤 | 구현 단계에서는 코드가 먼저, 대신 PR에 영향 범위를 남김 |

특히 C7과 E3처럼 **초안의 전제가 틀렸다는 것을 인정하고 바꾼 결정**들이 기억에 남습니다. 저는 이 프로젝트에서 도메인 전문가 역할을 맡았습니다. 그 자리에서 무엇을 했는지는 다음 글에서 따로 정리하겠습니다.

> 기록이 쌓이면, 다시 올 고객이 보입니다. 그리고 결정이 쌓이면, 왜 그렇게 만들었는지가 보입니다.
