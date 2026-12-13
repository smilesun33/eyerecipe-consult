import { asset } from '../lib/asset'
import { Icon } from '../ui'
import { PriceText } from '../lib/priceEdit'

/** 기능성렌즈 화면의 카탈로그 패널 — 오피스(니콘 E-Life · 바리락스 이머시아)와 피로완화(니콘 릴랙씨 · 바리락스 아이젠 · 아사히라이트 이라이프). */

type MiniLine = [string, string]

/** '48만' · '15만원'처럼 한 금액만 적힌 줄이면 숫자로 바꿔 눌러서 고칠 수 있게 합니다. */
function amountOf(v: string): number | null {
  const m = v.trim().match(/^([0-9,]+(?:\.[0-9]+)?)\s*만\s*원?$/)
  if (!m) return null
  const n = Number(m[1].replace(/,/g, ''))
  return n > 0 ? n * 10_000 : null
}

/** 작은 제품 카드 — 이름·가격 줄·설명 줄만 담는 공통 틀 */
export function MiniCard({
  name,
  tag,
  age,
  prices,
  lines,
  foot,
}: {
  name: string
  tag: string
  age?: string
  prices: MiniLine[]
  lines?: MiniLine[]
  foot?: string
}) {
  return (
    <div className="card flex flex-col p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="tag tag-blue">{tag}</span>
        <span className="text-[13.5px] font-extrabold">{name}</span>
        {age && <span className="tag tag-gray">{age}</span>}
      </div>
      <div className="mt-2 grid gap-1">
        {prices.map(([k, v]) => {
          const amt = amountOf(v)
          return (
            <div key={k} className="flex gap-2 text-[11px] leading-snug">
              <span className="w-[62px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
              <span className="mono min-w-0 flex-1 font-semibold text-[var(--ink-2)]">
                {amt != null ? (
                  <PriceText id={`m:${name}:${k}`} base={amt} label={`${name} · ${k}`} className="mono font-semibold" />
                ) : (
                  v
                )}
              </span>
            </div>
          )
        })}
      </div>
      {lines && lines.length > 0 && (
        <div className="mt-2 grid gap-1 border-t border-[var(--line)] pt-2">
          {lines.map(([k, v]) => (
            <div key={k} className="flex gap-2 text-[11px] leading-snug">
              <span className="w-[62px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
              <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
            </div>
          ))}
        </div>
      )}
      {foot && <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">{foot}</p>}
    </div>
  )
}

/** 니콘 E-Life 오피스 — 자세 차이 · 시야/명시거리 · 3제품과 안경사 팁 */
export function NikonOfficePanel() {
  const products = [
    {
      name: '홈&오피스 프로',
      tag: '니콘',
      prices: [['1.74', '60만'], ['1.67', '45만'], ['1.60', '35만'], ['1.50', '30만']] as MiniLine[],
      lines: [
        ['타입', '3m / 2m / 1m (주요 명시거리 선택)'],
        ['추가도수', '+0.33 / +0.50 / +1.00'],
        ['누진대', '20 / 22mm'],
        ['옵션', 'SEE+UV +3만 · PURE BLUE UV +8만(1.67·1.60)'],
      ] as MiniLine[],
      foot: '안경사 메모 · 3m/2m/1m 선택 시 명시거리별 +0.33/+0.50/+1.00. 회의실·카페·매장처럼 한정된 실내 공간에서 주로 일하는 고객.',
    },
    {
      name: '솔테스 와이드 프로',
      tag: '니콘',
      prices: [['1.74', '50만'], ['1.67', '35만'], ['1.60', '30만'], ['1.50', '25만']] as MiniLine[],
      lines: [
        ['타입', '2m 이내 타입1(0.50)~타입4(1.25)'],
        ['시야', '솔테스 와이드 네오 대비 36% 확장'],
        ['누진대', '—(데스크 전용)'],
        ['옵션', 'SEE+UV +3만 · PURE BLUE UV +8만(1.67·1.60)'],
      ] as MiniLine[],
      foot: '안경사 메모 · 가입도가 높을수록 추천, 시야 확대형. 디지털 기기 여러 개를 동시에 쓰는 고객.',
    },
    {
      name: '솔테스 와이드 네오',
      tag: '니콘',
      prices: [['여벌 1.50', '12만'], ['RX 1.67', '32만'], ['RX 1.60', '22만'], ['RX 1.50', '17만']] as MiniLine[],
      lines: [
        ['타입', 'ADD +2.00 기준 ①-0.50 ②-0.75 ③-1.00 ④-1.25'],
        ['근용도수', '+1.50 / +1.25 / +1.00 / +0.75'],
        ['납기', '여벌 3~4일 · RX 주문 가공'],
        ['옵션', 'SEE+UV +3만 · PURE BLUE UV +8만(1.67·1.60)'],
      ] as MiniLine[],
      foot: '안경사 메모 · ADD +2.00 기준 타입별 처방. 돋보기·누진이 답답한 데스크 업무 고객, 바느질·수술·공예·네일아트.',
    },
  ]

  return (
    <div className="mt-3 grid gap-3">
      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-[1fr_1.05fr]">
          <div className="p-4 md:p-5">
            <div className="eyebrow">NIKON · E-LIFE</div>
            <h3 className="mt-1 text-[16.5px] font-extrabold leading-snug">데스크 업무엔 실내 전용 렌즈를 따로 씁니다</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--sub)]">
              누진 한 벌로 모든 거리를 보면 중·근거리에서 자세가 불편해집니다. 니콘 E-Life는 개인의 주된 실내 시생활
              거리와 움직임에 맞춰 설계한 실내·오피스 전용 렌즈로, 데스크 업무 중 편안한 중·근거리 시야를 확보합니다.
            </p>
            <div className="mt-3 grid gap-1.5">
              {[
                ['누진', '모든 거리를 볼 수 있지만 장시간 중·근거리 사용 시 자세 불편'],
                ['홈&오피스', '실내 전용을 따로 써서 편안한 중·근거리 시야 확보'],
                ['솔테스', '데스크 업무에 최적화된 편안한 자세 · 근거리 시야'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2 rounded-[10px] bg-[var(--card-2)] px-2.5 py-1.5 text-[11px] leading-snug">
                  <span className="w-[64px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                  <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <figure className="flex flex-col border-t border-[var(--line)] bg-[#f7f3ea] p-3 md:border-l md:border-t-0">
            <img
              src={asset('images/nikon-office-posture.jpg')}
              alt="누진다초점 렌즈와 실내·오피스 전용 렌즈의 자세 차이"
              loading="lazy"
              className="block h-full w-full flex-1 rounded-[10px] object-cover object-center"
            />
            <figcaption className="mt-2 text-[10.5px] leading-snug text-[var(--sub-2)]">
              렌즈 타입에 따른 자세의 차이 — 누진다초점 vs 실내·오피스 전용 (니콘 카탈로그)
            </figcaption>
          </figure>
        </div>
      </div>

      <figure className="card overflow-hidden">
        <img
          src={asset('images/nikon-office-range.jpg')}
          alt="렌즈 종류에 따른 시야와 명시 거리 비교 — 니콘 누진 · 홈&오피스 · 솔테스 와이드 · 근용"
          loading="lazy"
          className="block w-full bg-[#faf8f2] object-contain"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          렌즈 종류에 따른 시야·명시거리 <b className="text-[var(--ink)]">니콘 누진 / 홈&오피스 / 솔테스 와이드 / 근용</b> — 오피스 렌즈는
          원거리를 포기하는 대신 넓은 근거리 시야와 편한 자세를 얻습니다.
        </figcaption>
      </figure>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {products.map((p) => (
          <MiniCard key={p.name} name={p.name} tag={p.tag} prices={p.prices} lines={p.lines} foot={p.foot} />
        ))}
      </div>

      <div className="card p-4">
        <div className="text-[12.5px] font-extrabold">추천 고객</div>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <div>
            <div className="text-[11.5px] font-extrabold text-[var(--brand-ink)]">홈&오피스</div>
            <ul className="mt-1 grid gap-1">
              {[
                '집 안에서 주로 생활하는 주부',
                '카페·식당·부동산·병원·미용실 등 한정된 실내 공간에서 주로 일하는 고객',
                '회의실 안에서 동료들과 회의를 자주 하는 고객',
              ].map((r) => (
                <li key={r} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--sub)]">
                  <span className="mt-[2px] shrink-0 text-[var(--brand)]"><Icon name="check" size={12} /></span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-[11.5px] font-extrabold text-[var(--brand-ink)]">솔테스 와이드</div>
            <ul className="mt-1 grid gap-1">
              {[
                '장시간 데스크 업무가 많은 고객',
                '돋보기·누진렌즈로 데스크 업무가 답답한 고객',
                '바느질·수술·공예·네일아트 등 가까운 거리에서 장시간 작업하는 고객',
                '여러 디지털 기기를 함께 쓰는 고객(솔테스 프로)',
              ].map((r) => (
                <li key={r} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--sub)]">
                  <span className="mt-[2px] shrink-0 text-[var(--brand)]"><Icon name="check" size={12} /></span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 바리락스 오피스 — 이머시아 / 이머시아 Fit */
export function VariluxOfficePanel() {
  return (
    <div className="mt-3 grid gap-3">
      <figure className="card overflow-hidden">
        <img
          src={asset('images/varilux-office-range.jpg')}
          alt="일반 누진렌즈 · 이머시아 Room(3m) · 이머시아 Mid(1.5m) · 일반 돋보기의 시야 비교"
          loading="lazy"
          className="block w-full bg-[#faf8f2] object-contain"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          일반 누진 대비 <b className="text-[var(--ink)]">최대 76% 더 넓고 선명한 근거리 시야</b>. 업무 스타일에 맞춰 Room(~3m) · Mid(~1.5m)
          타입을 고릅니다.
        </figcaption>
      </figure>

      <div className="grid gap-3 md:grid-cols-2">
        <MiniCard
          name="이머시아"
          tag="바리락스"
          prices={[['1.74', '58만'], ['1.67', '38만'], ['1.60', '33만'], ['1.50', '28만']]}
          lines={[
            ['누진대', '9mm'],
            ['타입', 'Mid(~1.5m) / Room(~3m)'],
            ['옵션', 'Sapphire HR +5만 · BlueUV +5만 · 프리즘 +10만 · 착색 +3만'],
            ['납기', '수입 주문 8~9일'],
          ]}
        />
        <MiniCard
          name="이머시아 Fit"
          tag="바리락스 · 개인맞춤"
          prices={[['1.74', '73만'], ['1.67', '53만'], ['1.60', '48만'], ['1.50', '43만']]}
          lines={[
            ['누진대', '7~11mm 자동 지정'],
            ['타입', 'Mid(~1.5m) / Room(~3m)'],
            ['옵션', 'Sapphire HR +5만 · BlueUV +5만 · 아이코드 Fit +10만 · 프리즘 +10만 · 착색 +3만'],
            ['납기', '수입 주문 8~9일'],
          ]}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-[1.15fr_1fr]">
          <figure className="bg-[#f6f7fa] p-3">
            <img
              src={asset('images/varilux-office-3d.jpg')}
              alt="기존 실내용렌즈와 바리락스 이머시아의 3D 환경 설계 비교"
              loading="lazy"
              className="block w-full rounded-[10px]"
            />
            <figcaption className="mt-2 text-[10.5px] leading-snug text-[var(--sub-2)]">
              3D 환경 중·근거리 특화 설계 — 대화 거리 · 작업 거리 · 스마트폰 거리 (바리락스 카탈로그)
            </figcaption>
          </figure>
          <div className="p-4 md:p-5">
            <div className="eyebrow">VARILUX · IMMERSIA</div>
            <h3 className="mt-1 text-[15.5px] font-extrabold leading-snug">가까운 일상에 편안하게 스며들다</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--sub)]">
              근거리·디지털 기기 사용에 최적화된 실내 전용 기능성 누진렌즈입니다. AI 디지털 트윈으로 실생활 시뮬레이션을
              거쳐 렌즈 성능을 검증하고, W.A.V.E 2.0이 동공 크기를 반영해 화면 밝기가 바뀌어도 안정적인 시각 품질을
              지킵니다. 중·근거리에서 가장 많이 쓰는 세 가지 명시거리(대화·작업·스마트폰)를 기준으로 설계했습니다.
            </p>
            <div className="mt-3 grid gap-1.5">
              {[
                ['Mid(~1.5m)', '듀얼모니터·노트북·태블릿·문서 등 정적인 근거리 활동, 잦은 움직임 없는 장시간 업무'],
                ['Room(~3m)', '회의·사무실 내 이동이 잦은 고객, 누진을 하루 종일 쓰기 부담스러운 정시안의 보조 안경'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2 rounded-[10px] bg-[var(--card-2)] px-2.5 py-1.5 text-[11px] leading-snug">
                  <span className="w-[70px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                  <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 바리락스 피로완화 — 아이젠 K · 스타트 · 부스트 */
export function VariluxEyezenPanel() {
  return (
    <div className="mt-3 grid gap-3">
      <figure className="card relative overflow-hidden">
        <img
          src={asset('images/eyezen-cover.jpg')}
          alt="Eyezen — Beyond Clear, 아이젠. 렌즈 표면의 격자 설계 비주얼"
          loading="lazy"
          className="block aspect-[16/7] w-full object-cover object-center"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          <b className="text-[var(--ink)]">Eyezen — Beyond Clear, 아이젠.</b> 현대인의 디지털 라이프스타일(스마트폰 33cm · 태블릿 39cm ·
          모니터 63cm)을 반영해 시각적 피로는 완화하고 눈을 보호하는 프리미엄 단초점 렌즈입니다.
        </figcaption>
      </figure>

      <figure className="card overflow-hidden">
        <img
          src={asset('images/eyezen-compare.jpg')}
          alt="기존 단초점 렌즈의 한계와 아이젠 시리즈 비교"
          loading="lazy"
          className="block w-full bg-[#faf8f2] object-contain"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          기존 단초점은 렌즈 주변부·하단부를 볼 때 발생하는 도수 왜곡과 울렁임으로 피로도가 누적됩니다. 아이젠 시리즈는 근용
          시생활을 반영한 설계로 도수 왜곡·울렁임을 최소화해 모든 거리에서 선명한 시야와 피로도 감소를 함께 봅니다.
        </figcaption>
      </figure>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="card p-4">
          <div className="text-[12.5px] font-extrabold">BlueUV Capture™</div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
            블루-바이올렛 라이트(400~455nm)를 필터링해 눈의 피로를 효과적으로 감소. 노란 색감 없이 맑고 투명한 소재로
            필요한 가시광선은 그대로 통과시킵니다.
          </p>
        </div>
        <div className="card p-4">
          <div className="text-[12.5px] font-extrabold">Crizal® Shield</div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
            스크래치·먼지·오염에 강한 내구성, 자외선 양면 차단, 크리잘 사파이어 코팅. 여러 방향에서 들어오는 빛과 반사를
            차단해 더욱 선명한 시야와 깨끗한 인상을 유지합니다.
          </p>
        </div>
      </div>

      <figure className="card overflow-hidden">
        <img
          src={asset('images/eyezen-dualoptim.jpg')}
          alt="DualOptim 기술 — 일반 단초점 렌즈와 아이젠 스타트 렌즈의 시선 비교"
          loading="lazy"
          className="block w-full bg-[#faf8f2] object-contain"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          <b className="text-[var(--ink)]">DualOptim™</b> — 멀리 볼 때와 스마트폰 볼 때의 시선 각도·거리를 모두 계산해 렌즈 주변부의 울렁임과
          왜곡을 최소화한 설계로, 선명함과 편안함을 동시에 제공합니다.
        </figcaption>
      </figure>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <MiniCard
          name="아이젠 K"
          tag="바리락스"
          age="6~12세"
          prices={[['1.60', '30만'], ['1.59 PC', '28만'], ['1.50', '25만']]}
          lines={[
            ['설계', '어린이 얼굴·시선·주시거리 개인맞춤'],
            ['옵션', 'Sapphire HR +5만 · BlueUV Capture +5만 · 변색 GEN S +17만'],
            ['추가금', '착색 RX+3만 · 프리즘 +10만 (아이코드 불가)'],
            ['납기', '수입 주문 6~7일'],
          ]}
          foot="공부·여가에 핸드폰·태블릿을 많이 쓰는 어린이. 근거리 내사위가 있거나 조절 래그가 크면 아이젠 부스트를 권장합니다."
        />
        <MiniCard
          name="아이젠 스타트"
          tag="바리락스"
          age="전 연령"
          prices={[['여벌 1.60', '19만'], ['여벌 1.56', '14만'], ['RX 1.74', '60만'], ['RX 1.67', '40만'], ['RX 1.60', '30만'], ['RX 1.50', '25만']]}
          lines={[
            ['설계', 'DualOptim™ — 원·근거리 모두 선명'],
            ['옵션', 'Sapphire +5만 · BlueUV +5만 · 변색 GEN S +17만 · XTRACTIVE +20만'],
            ['추가금', '아이코드 +10만 · 착색 RX+3만 · 프리즘 +10만'],
            ['납기', '수입 주문 6~7일'],
          ]}
          foot="일상에서 핸드폰·태블릿·노트북 등 다양한 디지털 기기를 쓰는 전 연령 고객."
        />
        <MiniCard
          name="아이젠 부스트"
          tag="바리락스"
          age="18~45세"
          prices={[['1.74', '65만'], ['1.67', '45만'], ['1.60', '35만'], ['1.50', '30만']]}
          lines={[
            ['도수변화량', '0.40 / 0.60 / 0.85 / 1.10D'],
            ['추천 타입', '청년층 0.40 · 중년 전 단계 0.60 · 초기 중년안 0.85~1.10'],
            ['옵션', 'Sapphire +5만 · BlueUV +5만 · 변색 GEN S +17만 · XTRACTIVE +20만'],
            ['추가금', '아이코드 +10만 · 착색 RX+3만 · 프리즘 +10만'],
          ]}
          foot="Eyezen Focus — 렌즈 하단부에 미세한 도수를 더해 눈의 조절 부담을 낮추는 기술. 높은 시각적 피로를 느끼는 18~45세."
        />
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_0.8fr]">
        <figure className="card overflow-hidden">
          <img
            src={asset('images/eyezen-k.jpg')}
            alt="아이젠 K 기술 — 얼굴 형태 · 시선 방향 · 주시 거리와 각도"
            loading="lazy"
            className="block w-full bg-[#faf8f2] object-contain"
          />
          <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
            아이젠 K는 성인과 다른 <b className="text-[var(--ink)]">얼굴 형태</b>, 작은 키에서 오는 잦은 눈 움직임(시선 방향), 짧은
            주시거리와 큰 하방시 각도를 설계에 반영합니다.
          </figcaption>
        </figure>
        <figure className="card overflow-hidden">
          <img
            src={asset('images/eyezen-focus.jpg')}
            alt="Eyezen Focus — 렌즈 하단부에 미세 도수를 더한 설계"
            loading="lazy"
            className="block w-full bg-[#f6f3ea] object-contain"
          />
          <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
            <b className="text-[var(--ink)]">Eyezen Focus</b> — 근거리 시야를 위해 렌즈 하단부에 미세한 도수를 추가해 눈의 조절
            부담을 낮춥니다.
          </figcaption>
        </figure>
      </div>
    </div>
  )
}

/** 아사히라이트 피로완화 — 다스 이라이프 프로 · 이라이프 프로 */
export function AsahiReliefPanel() {
  return (
    <div className="mt-3 grid gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <MiniCard
          name="다스 이라이프 프로"
          tag="아사히라이트"
          age="최고급형 · 양면 개인맞춤"
          prices={[['1.56', '48만'], ['1.60', '60만'], ['1.67', '76만'], ['1.74', '100만']]}
          lines={[
            ['MPD청광', '53만 / 65만 / 81만 / 105만'],
            ['변색', '1.56 82만'],
            ['스핀변색', '102만 / 124만 / 148만 / 175만'],
            ['추가금', '청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만'],
            ['처방', '누진대 9·11·13·15mm · ADD +0.50~+1.50'],
          ]}
          foot="눈과 목의 피로를 호소하는 초기 중년안 고객의 불편함을 덜어 주는 최고급형. 적용기술: 프리폼 · 완벽균형 · 데이터 최적화 · 웨이브 프론트 · 망막초점 · 개인맞춤 · PD 최적화 · 발란스애드 · 고위수차."
        />
        <MiniCard
          name="이라이프 프로"
          tag="아사히라이트"
          age="개인맞춤 · 피로 감소"
          prices={[['1.56', '32만'], ['1.60', '38만'], ['1.67', '52만'], ['1.74', '67만']]}
          lines={[
            ['MPD청광', '36만 / 42만 / 56만 / 71만'],
            ['변색', '1.56 48만'],
            ['스핀변색', '58만 / 81만 / 104만 / 145만'],
            ['편광', '1.56 58만 · 1.60 81만'],
            ['추가금', '청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만'],
            ['처방', '누진대 9·11·13·15mm · ADD +0.50~+1.50'],
          ]}
          foot="눈의 피로 감소와 초기 중년안 고객의 불편함을 덜어 주는 개인맞춤. 적용기술: 프리폼 · 완벽균형 · 데이터 최적화 · 웨이브 프론트 · 망막초점 · 개인맞춤 · PD 최적화."
        />
      </div>
      <div className="rounded-[14px] bg-[#eef1f5] p-3.5 text-[11px] leading-relaxed text-[var(--sub)]">
        평가에서 다스 이라이프 프로는 원거리·근거리 모두 최고 수준, 이라이프 프로는 근거리 중심으로 설계된 모델입니다. 두 모델 모두
        초기 중년안의 눈·목 피로를 줄이는 데 초점을 둡니다.
      </div>
    </div>
  )
}

/** 아사히라이트 오피스 — 다스 오피스 프로 · 오피스 프로 */
export function AsahiOfficePanel() {
  return (
    <div className="mt-3 grid gap-3">
      <figure className="card overflow-hidden">
        <img
          src={asset('images/asahi-office-range.jpg')}
          alt="명시거리 1~4m — 독서·스마트폰, PC·사무, 회의·실내활동"
          loading="lazy"
          className="block w-full bg-[#faf8f2] object-contain"
        />
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          명시거리 <b className="text-[var(--ink)]">1~4m</b> — 0~1m 독서·스마트폰 / 1~2m PC·사무 / 2~4m 회의·실내활동. 오피스 렌즈는
          앉은 자세를 편하게 유지하며 실내 활동 범위를 넓힙니다.
        </figcaption>
      </figure>

      <div className="grid gap-3 md:grid-cols-2">
        <MiniCard
          name="다스 오피스 프로"
          tag="아사히라이트"
          age="양면복합형 최고급"
          prices={[['1.56', '48만'], ['1.60', '60만'], ['1.67', '76만'], ['1.74', '100만']]}
          lines={[
            ['MPD청광', '53만 / 65만 / 81만 / 105만'],
            ['누진대', '12mm'],
            ['ADD', '1m 1.50~3.50 · 2m 1.00~3.50 · 4m 0.75~3.50'],
            ['인셋', '기본 2.5mm · 지정 0~4 (0.5mm)'],
            ['추가금', '청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만'],
          ]}
          foot="보단 넓은 중·근용 범위로 실내 활동이 잦은 고객을 위한 양면복합형. 적용기술: 프리폼 · 완벽균형 · 데이터 최적화 · 웨이브 프론트 · 망막초점 · 개인맞춤 · PD 최적화 · 발란스애드."
        />
        <MiniCard
          name="오피스 프로"
          tag="아사히라이트"
          age="내면 프리폼"
          prices={[['1.56', '32만'], ['1.60', '38만'], ['1.67', '52만'], ['1.74', '67만']]}
          lines={[
            ['MPD청광', '36만 / 42만 / 56만 / 71만'],
            ['누진대', '12mm'],
            ['ADD', '1m 1.50~3.50 · 2m 1.00~3.50 · 4m 0.75~3.50'],
            ['인셋', '기본 2.5mm · 지정 0~4 (0.5mm)'],
            ['추가금', '청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만'],
          ]}
          foot="세 가지 타입으로 고객의 일상에 맞게 맞춤화된 프리미엄 내면 프리폼 오피스 렌즈. 적용기술: 프리폼 · 완벽균형 · 데이터 최적화 · 웨이브 프론트 · 망막초점 · 개인맞춤 · PD 최적화."
        />
      </div>
    </div>
  )
}

/** 평가 막대 — 카탈로그 종합평가(%) */
function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[52px] shrink-0 text-[10.5px] font-bold text-[var(--sub-2)]">{label}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef1f5]">
        <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${value}%` }} />
      </span>
      <span className="mono w-[34px] text-right text-[10.5px] font-extrabold">{value}%</span>
    </div>
  )
}

/** 토니폼 슈퍼토니 — 릴렉스핏(피로완화) · 오피스핏 */
export function ToniformPanel({ mode }: { mode: 'relax' | 'office' }) {
  const relax = mode === 'relax'
  return (
    <div className="mt-3 grid gap-3 md:grid-cols-[1.25fr_1fr]">
      <MiniCard
        name={relax ? '슈퍼토니 릴렉스핏' : '슈퍼토니 오피스핏'}
        tag="토니폼"
        age={relax ? '초보 누진 · 근거리 피로' : '실내 근무 · 1.3m/2m/4m'}
        prices={[['1.56', '19만'], ['1.60', '24만'], ['1.67', '31만'], ['1.74', '41만']]}
        lines={[
          ['청광차단', '22 / 27 / 34 / 44만'],
          ...(relax
            ? ([
                ['변색', '일반변색 1.56 30만'],
                ['스핀변색', '38 / 48 / 58만'],
                ['편광', '1.56 30만 · 1.60 45만'],
              ] as MiniLine[])
            : []),
          ['추가금', '블루코팅 +2만 · 일반착색 +3만 · 미러 +5만'],
          ['치수', '75파이 · 커브지정 · 4Δ 이상 각 +3만'],
          ['마킹', relax ? 'SR · 누진대 14mm · 가입도 A+0.75 / A+1.00' : 'SO · 누진대 12mm · 가입도별 명시거리 선택'],
        ]}
        foot={
          relax
            ? '초보 누진 착용자와 근거리 작업 시 눈의 피로를 덜어 주는 설계입니다.'
            : '직장인 실내 근무 환경에 적합합니다. 가입도에 따라 1.3m / 2m / 4m 명시거리를 고릅니다.'
        }
      />
      <div className="card p-4">
        <div className="text-[12.5px] font-extrabold">종합평가</div>
        <div className="mt-2 grid gap-1.5">
          {relax ? (
            <>
              <ScoreBar label="원거리" value={100} />
              <ScoreBar label="중거리" value={85} />
              <ScoreBar label="근거리" value={90} />
              <ScoreBar label="수차제어" value={90} />
              <ScoreBar label="적응력" value={95} />
              <ScoreBar label="편안함" value={95} />
            </>
          ) : (
            <>
              <ScoreBar label="중거리" value={80} />
              <ScoreBar label="근거리" value={100} />
              <ScoreBar label="수차제어" value={95} />
              <ScoreBar label="적응력" value={100} />
              <ScoreBar label="편안함" value={100} />
            </>
          )}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">카탈로그 종합평가 기준(상대 평가).</p>
      </div>
    </div>
  )
}
