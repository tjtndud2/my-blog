---
title: "뷰티샵 고객 기록을 재방문으로 잇는 CRM — Keepsy 프로젝트 소개와 쇼케이스"
date: 2026-12-10
time: "18:05"
section: Projects
module: Module 3
categories: [Project]
tags: [Keepsy, CRM, 뷰티샵, 재방문예측, 캠페인, 대조군, SpringBoot, Nextjs, MySQL, 쇼케이스, 팀프로젝트]
summary: "Module 3 팀 프로젝트 Keepsy(뷰티샵 CRM)의 문제 정의, 핵심 흐름, 기능 화면, 예측 규칙, 아키텍처, 팀 구성과 한계를 쇼케이스와 함께 한 글로 정리"
---

> **TL;DR**
> - 저희 팀 **뚝딱랩(tuktak-lab)** 5명은 2인 이상 뷰티샵(네일·속눈썹·왁싱·반영구)의 원장과 직원을 위한 CRM **Keepsy(킵시)** 를 만들었습니다. 이름은 고객의 취향·사진·메모를 "잘 간직한다(keep)"는 뜻입니다.
> - 목표는 기능 개수가 아니라 **기록 → 예측 → 검토 후 발송 → 성과 확인** 한 바퀴가 실제로 이어지게 하는 것이었습니다.
> - 스택: Next.js 16 정적 빌드 · React 19 · TypeScript / Java 21 · Spring Boot 4.2 · Spring Security(세션) · JPA / MySQL 8.4 · Flyway(V1~V18, 27개 테이블) · GitHub Actions
> - 숫자: 이슈 286개, 머지된 PR 393개, 결정 기록 155건, CI 테스트 **1,000개**(백엔드 745 + 프론트 255) 통과. 일정은 2026-11-19 기획 시작 → 12-03 코드 동결 → 12-10 최종 발표였습니다.
> - 모든 화면의 데이터는 **모의 데이터**이고, 문자는 실제로 보내지 않고 가상 발송기로 처리합니다. 운영 중인 상용 서비스가 아닙니다.

**Keepsy 프로젝트 시리즈**: **01. 프로젝트 소개 · 쇼케이스** → 02. 기획 · 설계 → 03. 도메인 전문가로 맡은 일 → 04. 운영 · 관측 개선 → 05. 트러블슈팅 · 협업 회고 → 06. 기획 과정 기록

---

## 1. 쇼케이스 바로 보기

저희 팀은 발표와 별도로, 프로젝트를 한 페이지에서 볼 수 있는 공개용 쇼케이스 사이트를 만들었습니다. 아래에 그대로 넣어 두었습니다.

<div style="margin:1.5em 0;border:1px solid var(--border);border-radius:12px;overflow:hidden;background:#fff"><iframe src="./showcase/keepsy/index.html" title="Keepsy Project Showcase" loading="lazy" style="display:block;width:100%;height:80vh;min-height:560px;border:0"></iframe></div>

[새 창에서 크게 보기](./showcase/keepsy/index.html) · [원본 쇼케이스 사이트](https://tuktak-lab.github.io/Keepsy-Showcase/) · [Keepsy 저장소](https://github.com/tuktak-lab/Keepsy) · [문서 저장소](https://github.com/tuktak-lab/docs) · [쇼케이스 저장소](https://github.com/tuktak-lab/Keepsy-Showcase)

쇼케이스 안의 **Guided Demo(모의 체험)** 는 가상 고객 한 명으로 예약 → 시술 마감 → 고객 기록 → 재방문 예측 → 캠페인 → 성과 분석을 직접 눌러 보는 체험입니다. 다만 이것은 **실제 Keepsy 백엔드에 연결되지 않은 모의 화면**입니다.

- 데이터는 쇼케이스용으로 새로 만든 가상 데이터이고, 상태는 브라우저 `localStorage`에만 저장됩니다. [처음부터 다시]로 언제든 초기화됩니다.
- 예측 계산만은 Keepsy 백엔드의 예측 규칙(최근 5개 간격 평균 ± 표준편차 등)을 그대로 옮겨 경계값을 테스트했습니다.
- 트랜잭션 · 잠금 · 권한 · 발송은 흉내만 내고, 단계마다 「실제 Keepsy에서는 / 이 체험에서는」을 나눠 보여 줍니다. 성과 수치는 「모의 성과」로 표시합니다.
- 실제 Keepsy는 배포하지 않고 로컬에서만 실행하는 프로젝트라, 쇼케이스가 "실제 서비스를 대신 보여 주는 창" 역할을 합니다.

---


<div style="margin:1.5em 0;border:1px solid var(--border);border-radius:12px;padding:.75rem 0 .25rem;background:var(--bg-light)"><div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:0 1rem;font-size:.9rem"><strong>📑 발표 자료 — 최종 발표 · 팀 (2026.12.10)</strong><span style="color:var(--text-light);font-size:.8rem;white-space:nowrap">21장 · 옆으로 넘겨 보세요 →</span></div><div style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 4%;-webkit-overflow-scrolling:touch"><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/01.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 1/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">1 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/02.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 2/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">2 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/03.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 3/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">3 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/04.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 4/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">4 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/05.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 5/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">5 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/06.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 6/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">6 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/07.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 7/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">7 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/08.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 8/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">8 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/09.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 9/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">9 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/10.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 10/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">10 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/11.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 11/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">11 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/12.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 12/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">12 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/13.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 13/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">13 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/14.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 14/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">14 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/15.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 15/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">15 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/16.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 16/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">16 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/17.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 17/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">17 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/18.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 18/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">18 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/19.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 19/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">19 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/20.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 20/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">20 / 21</div></div><div style="flex:0 0 92%;scroll-snap-align:center;position:relative"><img src="./images/keepsy/slides/final-team/21.jpg" alt="최종 발표 · 팀 (2026.12.10) 슬라이드 21/21" loading="lazy"><div style="position:absolute;right:10px;bottom:22px;background:rgba(0,0,0,.55);color:#fff;font-size:.75rem;padding:.1rem .5rem;border-radius:10px">21 / 21</div></div></div></div>

## 2. 왜 만들었나 — 문제 정의

### 2-1. 세 곳에 흩어진 손님 기록

소규모 뷰티샵의 고객 데이터는 보통 세 곳에 나뉘어 있습니다. **예약은 네이버, 상담은 카카오톡, 시술 사진은 인스타그램**, 그리고 주의사항은 담당자의 기억에 있습니다.

```mermaid
flowchart LR
    N["네이버 - 예약"] --> K
    T["카카오톡 - 상담"] --> K
    I["인스타그램 - 시술 사진"] --> K
    M["담당자 기억 - 주의사항"] --> K
    K["Keepsy 고객 상세 - 한 사람의 기록을 한 화면에"]
```

저희가 정의한 문제는 네 가지였습니다.

| 문제 | 지금 상황 | Keepsy의 답 |
|---|---|---|
| 흩어진 고객 정보 | 예약·결제·사진·상담 메모가 서로 다른 앱에 있음 | 고객 상세 한 화면에 방문 리듬, 취향, 사진, 메모, 주의사항을 모음 |
| 직원 간 정보 단절 | 담당 직원의 기억과 개인 메신저에 의존해, 담당이 쉬는 날이면 정보가 빠짐 | 매장 단위로 공유되는 기록 + 매장 PC 한 대를 함께 쓰는 PIN 근무자 전환 |
| 재방문 시점 놓침 | 네일 3~4주, 속눈썹 한두 달처럼 주기가 다른데 감으로 연락 | 고객 × 시술 카테고리별로 「다음 방문 기간」을 예측하고 우선순위로 보여 줌 |
| 캠페인 성과 확인의 어려움 | 대상과 문구를 매번 손으로 고르고, 보낸 뒤 다시 왔는지 확인하기 어려움 | 대상 선정 → 템플릿 → 검토 체크 → 가상 발송 → 재예약·재방문·연결 매출과 대조군 비교 |

솔직하게 밝혀 둘 점이 있습니다. 이 문제 정의는 **유사 CRM 서비스 조사와 고객 입장 의견으로 세운 가정**입니다. 원장·직원 인터뷰는 하지 않았고, 그래서 매장 쪽 문제는 끝까지 "가정"으로 남아 있습니다(6장 한계에서 다시 다룹니다).

### 2-2. 이미 돈을 내고 쓰는 시장

사전 조사에서 이미 유료 CRM이 자리 잡고 있다는 점을 확인했습니다(출처: 각 서비스 공식 홈페이지 · Google Play · App Store).

| 항목 | 값 |
|---|---|
| 공비서 사용 매장 | 7만 곳 이상 |
| 공비서 원장용 앱 설치 | 10만 이상 |
| 공비서 App Store 평점 | 4.4 ~ 4.5 |
| 월 구독료 (부가세 별도) | 공비서 Pro 30,000원 · 공비서 Standard 19,800원 · 핑거프로 스튜디오 17,900원 |

즉 뷰티샵도 고객 관리에 **이미 비용을 내고 있습니다.** 그래서 저희는 "새로 만들 것은 기능의 개수가 아니라, 이미 쌓인 기록을 다음 행동으로 잇는 것"이라고 방향을 정했습니다.

기존 서비스의 앱스토어 리뷰를 보면 원장님들의 불만은 기능이 없어서가 아니라, 확정 알림이 잘못 가는 것 같은 **매일 반복되는 작은 마찰**이었습니다. 그래서 Keepsy는 자동 발송이 아니라 **"검토 후 발송"** 을 택했습니다. 재방문일 계산과 발송 추적은 공비서, 핑거프로, 일본의 살롱 보드에도 있습니다. Keepsy는 그다음 단계인 **시술별 예측, 오늘 연락할 고객 추천, 보내지 않은 대조군 비교**에 집중했습니다.

### 2-3. 늘어나는 외국인 손님과 외국인 스탭

시장 조사에서 주목한 또 하나의 변화는 외국인입니다.

| 지표 | 값 | 출처 |
|---|---|---|
| 서울 방문 외국인 관광객 중 미용 서비스 이용 비중 | 2019년 3.6% → 2025년 18.5% | 서울관광재단 조사(한국경제, 2026.3.3 보도) |
| 국내 외국인 취업자 수 | 2023년 92.3만 → 2024년 101.1만 → 2025년 110.9만 | 국가데이터처 · 법무부 이민자 체류실태 및 고용조사(매년 5월 기준) |
| 미용업이 속한 서비스 분야 외국인 취업자 | 14.8만 명(13.4%) | 사업·개인·공공서비스업 기준(2025) |

외국인 손님도, 외국인 스탭도 늘어나는 매장이라면 다국어 지원이 필요하다고 봤습니다. 다만 이번 범위에서는 **관리자 화면의 한국어 ⇄ 영어 전환**까지만 하고, 고객 메시지 번역은 다음 단계로 남겼습니다(5-5절).

### 2-4. 육하원칙으로 한 장 요약

| 항목 | 내용 |
|---|---|
| 누가 | 2인 이상 뷰티샵의 원장 · 스탭 |
| 언제 | 손님 맞기 전, 시술 직후, 영업 마감 후 |
| 어디서 | 매장 공용 PC 한 대 + 근무자 PIN |
| 무엇을 | 기록 → 예측 → 발송 → 성과 |
| 어떻게 | 시술별 예측 · 사람 검토 · 대조군 비교 |
| 왜 | 기억에 기대면 재방문을 놓친다 |

---

## 3. 목표와 범위 — 핵심 흐름 한 바퀴

### 3-1. 한 바퀴는 하나도 줄이지 않는다

저희 목표는 **기록, 예측, 검토 후 발송, 성과 확인**이 실제로 이어지게 만드는 것이었습니다. 하나라도 빠지면 "메시지를 보낸 효과"를 증명할 수 없기 때문입니다.

```mermaid
flowchart LR
    A["기록 - 예약, 시술 마감, 사진, 메모"] --> B["분석 - 고객 x 시술별 다음 방문 기간 예측"]
    B --> C["제안 - 오늘 관리할 고객, 추천 템플릿"]
    C --> D["검토 - 수신 동의, 야간 제한, 검토 체크"]
    D --> E["발송 - 가상 발송기, 가상 휴대폰"]
    E --> F["성과 추적 - 14일 안 재예약, 재방문, 대조군"]
    F -. "결과를 다음 제안에 반영" .-> C
```

| 구분 | 내용 |
|---|---|
| 한 바퀴 (줄이지 않음) | 기록 · 예측 · 검토와 발송 · 성과 |
| 줄인 것 | 다국어 → 관리자 화면 한·영만, 상단 검색 → 기능 이동만, 확장 요구 → 명세서 부록 |
| 뺀 것 | 카드 결제·POS 연동, 네이버·카카오 연동, 실제 문자 발송, AI 문구 |

모의 데이터로 개발하는 만큼 **임의의 재방문율 목표를 세우지 않았습니다.** 모의 데이터로 잰 값은 시드를 만든 방식이 그대로 나올 뿐이기 때문입니다. 대신 실제 매장에 들어가면 바로 효과를 잴 수 있는 구조(특히 대조군)를 만드는 데 집중했습니다. 최종 대조에서 MVP 요구사항 중 **미충족 0건**으로 마무리했습니다.

### 3-2. 예약에서 성과까지 데이터가 흐르는 길

```mermaid
flowchart LR
    R["예약 - 빈 시간만 30분 단위"] --> C["시술 마감 - 저장 한 번에 결제, 방문"]
    C --> P["재방문 예측 - 고객 x 시술별 갱신"]
    P --> T["오늘 관리할 고객 - 주기 도래, 이탈 신호"]
    T --> M["캠페인 - 검토 후 가상 발송"]
    M --> A["성과 분석 - 14일 안 재예약 귀속"]
    A -. "성과를 다음 제안에" .-> T
    X["취소, 노쇼"] -. "다시 관리 대상으로" .-> T
```

시연 데이터는 스탭 5명, 고객 3,000명, 3년 치 방문 19,061건(예약 20,445건)으로 만든 **모의 데이터**입니다.

---

## 4. 핵심 기능 둘러보기

아래 화면은 모두 실제 Keepsy를 로컬에서 실행해 데모 시드(모의 데이터)로 찍은 캡처입니다. 연락처는 서버 응답 단계에서 `010-****-` 형태로 마스킹되어 있습니다.

![Keepsy 로고](./showcase/keepsy/assets/keepsy-logo-thin-DaJBU0qr.png)

### 4-1. 대시보드 — 오늘 매장에서 챙길 일을 한눈에

![대시보드: 전체 고객, 주기 도래 고객, 이번 주 예약, 고객 재방문 상태 도넛 차트](./showcase/keepsy/assets/dashboard-D3JjUG6o.jpg)

- 오늘 예약, 마감 안 된 예약, **주기 도래 고객 수**(다시 올 시기가 됐지만 아직 예약이 없는 고객)
- 이번 주 요일별 예약과 고객 재방문 상태, 최근 캠페인 재예약 전환율
- 메뉴 위치를 몰라도 상단 **기능 검색**에 "재방문"을 입력하면 바로 재방문 관리 화면으로 갑니다. 화면마다 탭별 사용 가이드도 붙어 있습니다.

### 4-2. 예약 — 스탭별 빈 시간만 고르는 캘린더

![예약 · 일정 관리: 스탭별 주간 캘린더](./showcase/keepsy/assets/reservations-CD7oTVoz.jpg)

- 고객, 시술, 담당 스탭, 날짜를 고르면 **예약 가능한 시간만** 보입니다. 같은 스탭의 예약된 시간은 처음부터 고를 수 없습니다.
- 처음 초안은 "겹치면 경고만 하고 저장 허용"이었는데, "한 스탭은 한 번에 한 손님만 받는다"로 전제를 고쳐 네이버 예약처럼 막는 쪽으로 바꿨습니다.
- 화면에서 막는 것만으로는 동시 요청을 막을 수 없어서, 서버가 저장 직전에 **담당 스탭 행을 `SELECT … FOR UPDATE`로 잠그고** 같은 트랜잭션에서 빈 시간을 다시 검사합니다. 최종 감사에서 같은 스탭 · 같은 시간 동시 예약 10건 → 1건 성공 · 9건 충돌을 확인했습니다.
- 영업시간 · 정기 휴무 · 임시 휴무가 반영되고, 확정 예약이 남은 날은 임시 휴무 등록이 막히면서 그날 예약 목록이 먼저 보입니다(예약을 임의로 취소하지 않습니다).

### 4-3. 시술 마감 카드 — 한 번 저장으로 결제 · 방문 · 예약 완료

![시술 마감 카드: 실제 시술, 결제 금액 · 수단, 방문 메모, 동의 받기](./showcase/keepsy/assets/closing-Nj2IzoZE.jpg)

시술이 끝나면 마감 카드 하나를 저장합니다. 결제 금액은 시술 가격으로 미리 채워져 있고, 실제로 받은 시술, 결제 수단, 다음 방문 메모, 예약과 다르게 추가된 시술까지 한 카드에서 남깁니다.

```mermaid
sequenceDiagram
    participant S as 스탭 (마감 카드)
    participant API as Spring API
    participant DB as MySQL
    S->>API: POST /api/reservations/{id}/closing
    API->>DB: 잠금 순서 - 고객, 예약, 방문
    API->>DB: 결제, 방문, 시술, 메모 저장
    API->>DB: 예약 완료, 캠페인 귀속
    API->>DB: 해당 고객 예측 재계산
    DB-->>API: 한 트랜잭션으로 커밋
    API-->>S: 마감 완료
    S->>API: 사진, 동의는 따로 저장
    Note over S,API: 사진 업로드가 실패해도 마감 기록은 유지
```

- 금액 · 기록처럼 **함께 맞아야 하는 것만 한 `@Transactional`로 묶었습니다.** 파일 업로드까지 묶으면 사진 실패가 결제까지 되돌리고, 모두 따로 저장하면 부분 실패를 화면에서 복구해야 하기 때문입니다.
- 최종 감사에서 같은 예약 동시 마감 5건 → 1건 성공 · 결제 1건을 확인했습니다.

### 4-4. 고객 상세 · 시술 히스토리북 — 고객 한 명의 맥락을 한 화면에

![고객 상세: 방문 요약과 시술 카테고리별 다음 방문 예측](./showcase/keepsy/assets/customer-summary-CxQZ6y6G.jpg)

![시술 히스토리북: 방문별 시술 · 담당 스탭 기록](./showcase/keepsy/assets/customer-historybook-CyYxmSGM.jpg)

- **방문 리듬** 타임라인 끝에 시술 카테고리별 다음 방문 예상 기간이 보입니다. 방금 마감한 방문이 있으면 예상 기간이 바로 새로 계산됩니다.
- 히스토리북에는 방문별 시술 내용, 담당자, 메모, 사진이 쌓입니다. 직원의 기억에만 있던 정보가 **고객 한 명 기준으로** 모입니다.
- 고객을 "단골" 같은 라벨로 나누지 않습니다. 횟수만 세는 라벨은 몰아서 왔다가 끊긴 고객도 단골로 잡기 때문에, 방문 요약과 시술별 예측 상태로 봅니다.

### 4-5. 재방문 관리(인사이트) — 다시 올 때가 된 고객부터

![재방문 관리(인사이트): 주기 도래 · 이탈 신호 · 장기 미방문 탭과 우선순위 목록](./showcase/keepsy/assets/insights-DkGqrhX-.jpg)

주기 도래 · 이탈 신호 · 장기 미방문 탭으로 나누고, 우선순위대로 보여 줍니다. Keepsy는 다음 방문을 **날짜 하나가 아니라 기간**으로 보여 줍니다. 예측 규칙은 5장에서 자세히 설명합니다. [연락함] · [보류] 표시로 중복 연락도 막습니다.

### 4-6. 캠페인 — 검토를 거쳐야 보낼 수 있다

![새 캠페인 만들기: 카테고리 · 상태로 대상 선택, 수신 미동의 · 재발송 제한 자동 제외, 템플릿, 대조군](./showcase/keepsy/assets/campaign-new-Bjp3q4bV.jpg)

![가상 휴대폰: (광고) 표기와 무료수신거부 번호가 붙은 가상 발송 메시지](./showcase/keepsy/assets/virtual-phone-BBqDDBxf.jpg)

- 캠페인은 원장이 잠가 둔 기능이라, 원장이나 허용받은 스탭의 **PIN**이 있어야 열립니다.
- 미리보기에는 고객 이름이 자동으로 들어가고, 앞의 「(광고)」와 끝의 무료 수신거부 번호가 자동으로 붙습니다.
- [발송] 버튼은 처음에 꺼져 있고, **대상과 내용을 검토했다는 체크**를 해야 켜집니다.
- 실제 문자 대신 **가상 발송기**가 결과를 만들고, **가상 휴대폰**에서 고객 번호를 열면 방금 보낸 문자가 맨 위에 와 있습니다. 가상 휴대폰에서 [수신거부]를 누르면 마케팅 수신이 실제로 철회됩니다.

### 4-7. 성과 분석 · 직원별 성과 — 보낸 뒤 실제로 다시 왔는지

![캠페인 결과: 전환 퍼널, 대조군 비교, 연결 매출](./showcase/keepsy/assets/campaign-detail-DhBYupF3.jpg)

![성과 분석: 매출, 방문 수, 예측 적중률, 주기 내 재방문율](./showcase/keepsy/assets/analytics-BJWFQMF3.jpg)

![직원별 성과: 단독 매출, 함께 한 시술, 60일 재방문율](./showcase/keepsy/assets/analytics-staff-B04Xvq2K.jpg)

- 발송 → 도달 → 재예약 → 재방문 퍼널과 연결 매출, **대조군과 나란히 비교**합니다. 차이 값은 일부러 계산하지 않았습니다.
- 성과 분석은 **원장 PIN 고정** 기능입니다. 토글로 직원에게 열 수 없습니다.
- 직원별 성과의 막대는 직원 한 명이 혼자 담당한 시술만 보여 주고, 함께 한 시술은 따로 집계해 **같은 매출이 두 번 잡히지 않게** 했습니다. 최종 감사에서 2026-11 매출 기준 직원별 단독 5명 합 34,830,000원 = 매장 결제 합 34,830,000원(519건), 미귀속 0을 독립 집계로 확인했습니다(모의 데이터).
- 화면의 퍼널 · 전환율 · 매출은 모두 **모의 데이터로 계산한 값**이라 실제 매장 성과가 아닙니다.

### 4-8. 권한 관리 — 매장 PC 한 대를 함께 쓰는 POS식 권한

![권한 관리: 기능별 공용 / PIN 토글과 원장 PIN 고정 항목](./showcase/keepsy/assets/settings-permissions-zMiVlG9m.jpg)

직원별 계정 대신 **매장 로그인 한 번 + 근무자 PIN**으로 바꿨습니다. 실제 매장은 PC 한 대를 같이 써서 직원마다 로그인 · 로그아웃이 지켜지지 않기 때문입니다.

```mermaid
flowchart TD
    REQ["API 요청"] --> S1{"매장 세션 있음?"}
    S1 -- "없음" --> E1["401 unauthorized"]
    S1 -- "있음" --> S2{"현재 근무자 있음?"}
    S2 -- "없음" --> E2["403 worker_required"]
    S2 -- "있음" --> S3{"기능 설정"}
    S3 -- "공용" --> S4
    S3 -- "PIN" --> P1{"PIN 인증 10분 안?"}
    P1 -- "아니오" --> E3["pin_required"]
    P1 -- "예" --> S4
    S3 -- "원장 PIN" --> P2{"원장 스탭?"}
    P2 -- "아니오" --> E4["owner_pin_required"]
    P2 -- "예" --> S4
    S4{"데이터가 내 매장?"} -- "아니오" --> E5["404 not_found"]
    S4 -- "예" --> OK["처리, 연락처는 응답에서 마스킹"]
```

- 기능마다 「공용」 또는 「PIN」을 고를 수 있고, 매출 · 성과 · 설정은 원장 PIN으로 고정입니다.
- PIN 인증은 인증 시각부터 10분 유지되고 [연장]할 수 있습니다. PIN을 5회 틀리면 5분간 막힙니다.
- 화면에서 버튼을 숨기는 것은 권한 검사가 아니므로, **모든 API가 `FeatureGuard`로 같은 순서의 검사**를 거칩니다. 다른 매장 데이터는 403이 아니라 404로 응답해 존재 여부도 알려 주지 않습니다. 최종 감사에서 다른 매장 ID로 보낸 22개 요청이 모두 `not_found`였습니다.

---

## 5. 설계의 핵심 규칙

### 5-1. 재방문 예측 규칙 — 시술별로, 설명할 수 있게

네일은 24일, 속눈썹 펌은 45일 주기인 고객을 합쳐서 평균 내면 34일이 나옵니다. 이 34일은 **어느 시술에도 맞지 않습니다.** 그래서 예측은 **고객 × 시술 카테고리별로** 따로 계산합니다.

| 같은 시술 방문 수 | 기준 간격 | 예측 범위 |
|---|---|---|
| 3회 이상 | 최근 5개 간격의 평균 | 평균 ± 모집단 표준편차 (최소 ±3일) |
| 2회 | 실제 간격 1개와 기본 주기 중간값의 평균 | 시술 기본 주기의 범위 폭 |
| 1회 | 마지막 시술의 기본 주기 | 기본 주기 범위 그대로 |

- "최근 5개"를 쓰는 이유는 이사 · 계절처럼 **습관이 바뀌는 것을 반영**하기 위해서입니다.
- 범위가 소수면 시작일은 내림, 종료일은 올림해 **바깥쪽으로 넓혀** 놓치지 않게 합니다.
- 기본 주기 초기값은 네일 21~28일, 속눈썹 30~60일, 왁싱 28~42일, 반영구 365~730일, 기타 28~56일입니다. 외부 통계가 아니라 서비스 초기값이고 매장이 설정에서 바꿀 수 있습니다.
- 시술 메뉴마다 **예측 속성**을 둡니다. 무료 리터치 · 아트 추가처럼 "다시 올 주기"를 뜻하지 않는 시술은 **주기 계산 제외**, "젤 제거만"처럼 그만두는 손님이 받는 시술은 **종료 신호**로 보고 연락 대상에서 뺍니다.

예측 결과는 오늘 날짜와 비교해 네 단계로 나눕니다. 상태는 **조회할 때 계산**하므로 야간 배치가 없습니다(배치가 실패하면 하루 늦은 정보가 보이기 때문입니다).

```mermaid
stateDiagram-v2
    [*] --> 예정: 오늘이 예측 시작일 전
    예정 --> 주기도래: 예측 시작일 도달
    주기도래 --> 이탈신호: 예측 종료일 지남
    이탈신호 --> 장기미방문: 종료일 + 평균 간격(상한 120일) 지남
    주기도래 --> [*]: 같은 시술 예약이 잡힘
    이탈신호 --> [*]: 같은 시술 예약이 잡힘
    장기미방문 --> [*]: 다음 방문 시 해제
```

「오늘 관리할 고객」 우선순위도 머신러닝 없이 원장에게 "왜 이 고객이 먼저인지" 설명할 수 있는 규칙으로 정했습니다.

1. **경과 비율** 높은 순: (오늘 − 예측 종료일) ÷ 이탈 신호 기간. 이탈 신호가 끝나기 직전인 고객이 맨 위로 옵니다.
2. 수신 동의 고객 먼저 (바로 연락할 수 있으니까)
3. 최근 6개월 결제 합계 높은 순

머신러닝을 쓰지 않은 이유는 고객 한 명당 방문이 적고(시드 기준 평균 약 6회), 원장에게 "왜 이 날짜인지" 설명할 수 있어야 했기 때문입니다. 대신 **예측 적중률**을 기록해 운영 데이터가 생기면 조정할 수 있게 했습니다.

### 5-2. 캠페인 · 대조군 · 정보통신망법 규칙

캠페인 흐름은 다음과 같습니다.

```mermaid
flowchart LR
    A["대상 선정 - 시술 카테고리 하나"] --> B["대조군 - 일부러 안 보낼 고객"]
    B --> C["미리보기 - 고객별 문구, 비용"]
    C --> D["검토 체크 - PIN 재입력"]
    D --> E["가상 발송 - 가상 휴대폰"]
    E --> F["14일 성과 - 발송군 vs 대조군"]
```

발송 규칙은 화면 안내가 아니라 **서버가 지키는 제약**으로 넣었습니다. 사용자가 실수해도 위반 발송이 나가지 않게 하는 것이 기준이었습니다.

| 규칙 | 서버 동작 | 설계 근거 |
|---|---|---|
| 수신 동의 고객에게만 | 미동의 · 수신거부 · 7일 안 재발송 고객은 대상에서 자동 제외 | 정보통신망법 제50조 |
| 야간 광고 제한 | 21~08시 광고는 즉시 발송 차단, 예약 발송으로 유도 (야간 광고 동의 고객만 대상이면 허용) | 제50조 ③ |
| 광고 표기 | 앞에 「(광고)」 · 매장명 · 연락처, 끝에 무료 수신거부 방법 자동 삽입, 삭제 · 변형 불가 | 제50조 ④ ⑥ |
| 수신 동의 재확인 | 동의일부터 2년마다 재확인 대상 목록 제공 | 제50조 ⑧ |
| 검토 | 검토 기록이 없으면 서버가 발송을 거부 | 팀 결정 |

법 조항은 **설계 근거로 참고**한 것이고, 상업 운영이 아니어서 법무 검토는 받지 않았습니다. 실제 매장에 도입할 때 조문 원문과 함께 다시 확인할 계획입니다.

**성과 귀속과 대조군**은 "원래 올 고객이 온 것 아니냐"는 질문에 답하기 위한 장치입니다.

- 발송 후 **14일 안**, 같은 시술 카테고리의 첫 예약을 가장 최근 발송에 연결합니다. 시술 주기가 3~6주인데 7일은 늦은 예약을 놓치고, 30일은 원래 올 고객까지 성과로 부풀리기 때문입니다.
- 대조군은 캠페인 대상 중 일부를 **무작위로** 빼서 만듭니다. "보낸 고객 vs 안 보낸 고객"을 그냥 비교하면 원장이 고른 집단이라 공정하지 않기 때문입니다.
- 지금 화면의 숫자는 모의 데이터라 "효과"라고 말하지 않습니다. 대조군 구조는 실제 매장에 들어갔을 때를 위한 **측정 도구**입니다.

캠페인 중복 발송은 `UPDATE … SET status = SENDING WHERE status IN (DRAFT, SCHEDULED)` 같은 **조건부 UPDATE 한 문장**으로 막고, `(campaign_id, customer_id)` 고유 제약을 두 번째 방어선으로 뒀습니다. 예약 발송은 메시지 큐 없이 `@Scheduled`(30초 주기)로, 가상 발송 결과 갱신은 3초 주기로 처리합니다.

### 5-3. 다국어 — 관리자 화면 한국어 ⇄ English

![관리자 화면 영어 전환: Revisit management 화면](./showcase/keepsy/assets/english-insights-7TF_VXDt.jpg)

- 외국인 스탭을 위해 **라이브러리 없이 자체 사전 + `t()`** 로 한국어와 영어를 전환합니다. 정적 빌드 구조에서 i18n 라이브러리의 라우팅 방식과 맞추기 번거롭고, 언어가 두 개뿐이었기 때문입니다.
- 메뉴 · 버튼 · 표 제목뿐 아니라 **서버 오류 사유와 발송 실패 사유도** 화면 언어로 바뀝니다. 로그인 전부터 언어를 고를 수 있고, 기능 검색도 영어로 됩니다.
- 고객 이름 · 시술 메뉴 이름 · 메모처럼 **매장이 입력한 데이터는 그대로** 보여 줍니다. 데이터까지 자동 번역하면 고객 이름이 잘못 바뀔 수 있어서입니다. 고객에게 가는 문자도 한국어입니다.
- 고객 메시지 번역은 관광객의 일회성 이용과 템플릿 변경 범위를 고려해 다음 단계로 남겼습니다.

### 5-4. 노쇼 — 기록은 시스템, 판단은 원장

```mermaid
flowchart TD
    A["예약 시작 시각"] --> B{"시작 전?"}
    B -- "예" --> C["취소만 가능"]
    B -- "아니오" --> D["노쇼 처리 가능 (잠금으로 중복 처리 방지)"]
    D --> E["시간이 바로 풀려 새 예약 가능"]
    D --> F["노쇼 횟수 누적 표시"]
    D --> G["고객이 재방문 관리 대상으로 복귀"]
    D --> H["캠페인 예약이었다면 기간 안 다음 예약이 성과 승계"]
    F --> I{"원장 판단"}
    I -- "사유와 함께 예약 제한" --> J["그 고객의 새 예약은 원장 PIN 필요"]
    I -- "제한 안 함" --> K["그대로 예약 가능"]
```

"노쇼 N회 이상이면 자동 차단" 같은 기준은 **일부러 두지 않았습니다.** 오래 다닌 단골의 사정까지 기계적으로 막으면 손님을 잃을 수 있기 때문입니다. 대신 노쇼 횟수를 고객 상세 맨 위와 예약 등록 화면에 보여 주고, 판단은 원장에게 맡깁니다. 네이버 · 카카오로 받은 예약은 개인정보 동의 전이라 고객 없이 시간만 잡아 두는데, 이 예약도 노쇼 처리할 수 있고 어느 고객의 노쇼 횟수에도 잡히지 않습니다.

---

## 6. 시스템 아키텍처

### 6-1. 가벼운 화면, 서버가 지키는 규칙

```mermaid
flowchart LR
    subgraph PC["매장 공용 PC"]
        BR["브라우저 - 127.0.0.1:3000만 봄"]
    end
    subgraph FE["Next.js 16 (정적 빌드)"]
        NX["화면 제공, /api/** 는 8080으로 rewrites"]
    end
    subgraph BE["Spring Boot 4.2 (127.0.0.1:8080)"]
        SEC["Spring Security 세션, CSRF, FeatureGuard"]
        SVC["도메인 서비스 - 예약, 방문, 예측, 캠페인, 성과"]
        SCH["@Scheduled - 예약 발송 30초, 결과 갱신 3초"]
        VS["VirtualMessageSender (가상 발송기)"]
    end
    DB[("MySQL 8.4 - Flyway V1~V18, 27개 테이블")]
    PH["사진 저장소 - 로컬 비공개 폴더, HMAC 서명 URL"]
    BR -- "세션 쿠키 (HttpOnly, SameSite)" --> NX
    NX -- "REST API" --> SEC
    SEC --> SVC
    SVC --> DB
    SVC --> PH
    SCH --> VS
    VS --> DB
```

- 핵심은 **규칙을 서버가 지킨다**는 점입니다. 예약 중복, PIN 권한, 수신 동의는 화면 버튼을 숨기는 것만으로는 우회될 수 있어서, 서버가 저장하는 시점에 트랜잭션과 행 잠금으로 다시 검증합니다.
- Next.js는 SSR 없이 **정적 빌드**(`output: 'export'`)로 씁니다. 관리자 화면이라 SEO가 필요 없고, 결과물이 파일이라 Spring이 함께 제공하면 서버 1대 구조를 지킬 수 있으며, 화면과 API가 같은 출처라 세션 쿠키와 CSRF 방어가 그대로 동작합니다. 대신 동적 경로를 못 써서 고객 상세는 `/customers/detail?id=12`처럼 쿼리로 엽니다.
- 로그인은 JWT가 아니라 **세션**입니다. 공용 PC에서 근무자 전환 · PIN 잠금 · 로그아웃을 서버에서 즉시 무효화해야 하기 때문입니다.
- 개발 · 테스트 · 데모 DB는 Docker Compose로 분리했습니다(3306 개발, 3307 테스트(메모리), 3308 데모). 모든 포트는 `127.0.0.1`에만 엽니다.

### 6-2. 백엔드 패키지는 도메인별로

요구사항 명세서의 영역 코드(ACC · CUS · RSV · VIS · PRD · CMP · ANL …)를 그대로 패키지 경계로 썼습니다. 이슈 라벨도 같은 코드라 "이 기능 어디 있지?"가 바로 찾아집니다.

- 다른 도메인의 엔티티는 **ID로만 참조**하고, 그 도메인의 엔티티 · Repository를 import하지 않습니다. 필요한 값은 쓰는 쪽의 `port` 인터페이스로 받습니다.
- 결제(PAY)를 `visit` 패키지에 둔 이유는, 마감 카드 저장 한 번에 결제 · 방문 · 예약 완료가 함께 처리되어 **한 트랜잭션이 두 패키지에 걸치지 않게** 하려는 것이었습니다.
- 쓰기는 JPA 엔티티 메서드로, 성과 분석 같은 횡단 집계는 조회 전용 Repository의 DTO Projection · SQL로 나눴습니다.

---

## 7. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| Frontend | Next.js 16 정적 빌드 · React 19 · TypeScript(strict) · CSS Modules | 라우팅 · 공통 레이아웃 · 오류 화면 · 정적 빌드를 기본 제공. 런타임 의존성은 next · react · react-dom(+ 사용 가이드용 driver.js) |
| API 호출 | 직접 만든 `api.ts` + `useLoad` 훅, `fetch` | 어려운 부분은 캐시가 아니라 PIN · 근무자 인증 흐름. 잠금 뒤 민감 정보가 캐시에 남으면 안 됨 |
| Backend | Java 21 · Spring Boot 4.2 (Web, Security 세션, Data JPA, Validation) · Gradle · Lombok | 팀이 이전 프로젝트에서 같은 구성을 써 학습 비용 없이 기능에 집중 |
| 집계 · 잠금 조회 | JdbcTemplate · SQL | 집계를 엔티티로 다 불러오면 쿼리 수 · 메모리 낭비 |
| Database | MySQL 8.4 · Flyway V1~V18 · `ddl-auto: validate` | 관계형 · 한 트랜잭션 저장이 많은 도메인. 스키마 변경 이력을 SQL 파일로 |
| 발송 | `@Scheduled` + DB `PENDING` 상태 + 가상 발송기 | 서버 1대 · 하루 수백 건 규모라 메시지 큐는 과함. 재시작해도 이어서 처리 |
| 사진 | 로컬 비공개 폴더 + HMAC-SHA256 서명 URL(5분 만료) | 배포 없는 로컬 시연, 저장소 컴포넌트 뒤에 숨겨 나중에 S3로 교체 가능 |
| Test · CI | JUnit(실제 MySQL 테스트 DB) · `node --test` · GitHub Actions | backend · frontend 둘 다 통과해야 main 머지 |
| 코드 스타일 | Spotless(google-java-format AOSP) · ESLint | 리뷰가 스타일이 아니라 로직에 집중 |
| 쇼케이스 | Vite 8 · React 19 · TypeScript · Vitest · GitHub Pages | Keepsy와 독립된 소개 사이트 |

기술마다 "대안은 무엇이었고 왜 안 썼는지"는 [05편](./post.html?f=2026-12-10-keepsy-05-retrospective.md)에 표로 정리했습니다.

---

## 8. 팀 구성과 역할

### 8-1. 다섯 명의 역할

| 역할 | 맡은 일 |
|---|---|
| PM | 일정 · 범위 · 우선순위 조율 |
| **도메인 전문가 (저)** | 뷰티샵 업무 규칙을 요구사항과 결정으로 정리, 프론트 화면 구현 |
| 형상관리자 | 브랜치 · PR · main 머지 관리 |
| DB 담당 (2명) | 스키마 · 마이그레이션 · 데모 DB와 시연 데이터 |

역할과 별개로 **다섯 명 모두 핵심 기능을 끝까지 구현**했고, PR마다 리뷰어가 자동 지정되게 해 리뷰 누락을 막았습니다. 쇼케이스에 공개된 담당 영역(초기 이슈 배정 2026-11-23, 최종 검증 분담 2026-12-03 기준)은 다음과 같습니다.

| GitHub | 파트 | 구현 영역 | 최종 검증 |
|---|---|---|---|
| tjddnjs0316 | Backend | 공통 기반 · 계정 · 매장 설정 · 발송 파이프라인 | 권한 · PIN · 설정 · 휴무 |
| wol20670 | Backend | 고객 · 사진 · 재방문 예측 · 캠페인 작성 | 최종 검증 총괄 · DB · 시연 자동화 |
| SeungBinYang | Backend | 예약 · 방문 · 결제 · 대시보드 · 검색 · 템플릿 · 성과 분석 | 매출 · 성과 SQL 검증 |
| yoosoo2217 | Frontend | 화면 디자인 · Next.js 정적 빌드 전환 | 결제 이력 수정 · 정상 시나리오 |
| tjtndud2 (저) | Frontend | API 연동 · 화면 구현 | 예외 · 다국어 · 마스킹 |

담당 영역은 출발점일 뿐이고, 구현 중에는 서로의 영역을 함께 맡았습니다. 제가 도메인 전문가로서 어떤 규칙을 정했고 어떤 화면을 만들었는지는 03편에서 따로 정리합니다.

### 8-2. 일정

```mermaid
flowchart LR
    A["11/19 기획서 초안"] --> B["11/23 스택 확정, 개발 시작"]
    B --> C["11/25 기획 발표"]
    C --> D["11/27 MVP 범위 확정"]
    D --> E["12/3 코드 동결 (b1a3d90)"]
    E --> F["12/10 최종 발표"]
```

약 3주 동안 기획에서 코드 동결까지 갔습니다. 기획 단계에서는 "문서 PR 먼저 → 코드", 구현 막바지에는 "코드 먼저, 문서는 기준 커밋에 맞춰 한 번에"로 규칙을 바꿨는데, 이 이야기는 05편에서 자세히 다룹니다.

---

## 9. 숫자로 보는 프로젝트

| 항목 | 값 |
|---|---|
| 이슈 | 286개 |
| 머지된 PR | 393개 |
| main 커밋 | 394개 |
| 결정 기록 | 155건 |
| 최종 대조에서 미충족 MVP 요구사항 | 0건 |
| DB | MySQL 27개 테이블, Flyway V1~V18 |
| 백엔드 테스트 | 745개 통과 (실패 · 건너뜀 0) |
| 프론트 테스트 | 255개 통과 (lint 오류 0) |
| 시연 데이터 (모의) | 스탭 5명 · 고객 3,000명 · 방문 19,061건 · 예약 20,445건 (3년 치) |
| 동시성 검증 | 같은 스탭 · 같은 시간 동시 예약 10건 → 1건 성공, 동시 마감 5건 → 결제 1건 |
| 매장 격리 검증 | 다른 매장 ID로 보낸 22개 요청 → 모두 `not_found` |
| 인덱스 | 후보 5개 실측 → 2개 채택 (DB 조회 시간 기준 64배 · 3.8배) |

성능 수치는 모의 데이터 · 단일 PC · 동시 사용자 부하 없이 잰 **DB 조회 시간**입니다. 화면 전체가 그만큼 빨라졌다는 뜻이 아닙니다.

---

## 10. 한계와 다음 단계

### 10-1. 솔직한 한계

| 한계 | 내용 | 전환 조건 |
|---|---|---|
| 인터뷰 · 파일럿 없음 | 원장 · 직원 인터뷰 없이 가정으로 문제를 정의했고, 모든 검증 · 성과 수치는 모의 데이터 기준 | 미발송 대조군 구조를 갖춰 실제 매장 도입 즉시 측정 가능 |
| 로컬 실행 · 배포 없음 | 프론트(3000)와 백엔드(8080)를 한 PC에서 따로 실행. Secure 쿠키 · HTTPS · 백업은 꺼져 있음 | HTTPS · 보안 쿠키 · 일일 백업을 운영 전환 체크리스트로 문서화 |
| 가상 메시지 발송 | 비용 · 발신 번호 없이 실제 문자 대신 가상 발송 | 발송이 `MessageSender` 한 곳을 거쳐 실제 문자 API로 교체 가능 |
| 수용한 한계 (코드 동결 기준) | 추가 결제 멱등성 없음, 결제 수정 · 취소 잠금 없음, 프론트 E2E 테스트 없음, Safari · 모바일 브라우저 미확인 | 아키텍처 문서 「알려진 한계」에 기록 |
| 예측 정확도 | 적중률은 모의 데이터 기준이라 알고리즘의 정확성을 증명하지 않음 | 운영 데이터로 보정 |

### 10-2. 다음 단계

- 외국인 고객을 위한 **다국어 문자 메시지 번역**(일본어 · 중국어 포함)
- **AI 문구 초안** 추천 (지금은 템플릿 + 변수 개인화)
- 메시지 **클릭 추적**
- **정액권 · 회원권** 관리
- 프론트 · 백엔드 한 서버 실행, 사진 저장소를 S3 호환 저장소로 교체

---

## 11. Keepsy 프로젝트 시리즈

1. **프로젝트 소개 · 쇼케이스** (이 글) — 문제, 기능, 아키텍처, 팀, 한계
2. [기획 · 설계](./post.html?f=2026-11-25-keepsy-02-planning-design.md) — 기획서, 요구사항, 결정 체크리스트, 설계 문서
3. [도메인 전문가로 맡은 일](./post.html?f=2026-12-10-keepsy-03-my-role.md) — 현장 규칙을 결정으로 바꾸고 화면까지 구현한 과정
4. [운영 · 관측 개선](./post.html?f=2026-12-08-keepsy-04-observability.md)
5. [트러블슈팅 · 협업 회고](./post.html?f=2026-12-10-keepsy-05-retrospective.md) — 동시성, 인덱스 실측, 지연 응답, AI 협업 규칙
6. [기획 과정 기록](./post.html?f=2026-11-24-keepsy-06-planning-process.md) — 브레인스토밍, 이벤트 스토밍, 업무 분석, 화면 · 컴포넌트 설계, WBS, 테스트

---

## 12. 마치며

Keepsy는 고객 정보를 기록하는 데서 멈추지 않고, 쌓인 기록으로 재방문 시기를 예측하고, 적절한 때에 다시 다가가고, 그 연락이 실제로 재방문으로 이어졌는지까지 확인하려는 서비스입니다.

만들면서 가장 많이 한 말은 "화면에서 막는 것은 편의일 뿐, 규칙은 서버가 지킨다"였습니다. 예약 겹침, PIN 권한, 수신 동의, 중복 발송처럼 사람이 실수할 수 있는 곳마다 서버의 트랜잭션과 잠금, 제약을 두었습니다. 그리고 숫자를 말할 때는 항상 "모의 데이터 기준"이라는 꼬리표를 붙이려고 노력했습니다. 실제 매장이 없는 프로젝트에서 저희가 보여 줄 수 있는 것은 효과가 아니라 **효과를 잴 수 있는 구조**였기 때문입니다.

긴 글 읽어 주셔서 감사합니다.
