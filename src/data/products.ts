import type { Choice, OptionGroup, Product } from "@/lib/types";

/*
 * Fictional catalogue for a portfolio project. Product and brand names are invented;
 * there are no reviews, ratings or certifications, and nothing here can be bought.
 */

const KEYCAP_COLORWAYS: Choice[] = [
  {
    id: "milk-gray",
    label: "밀크 그레이",
    note: "PBT 이중사출 · 화이트 알파, 그레이 모디",
    priceDelta: 0,
    stock: 60,
    swatch: { base: "#f3f1ec", mod: "#b9bcc2", accent: "#c2410c", legend: "#2b2d31" },
  },
  {
    id: "ink-orange",
    label: "잉크 오렌지",
    note: "PBT 이중사출 · 블랙 바탕, 오렌지 포인트",
    priceDelta: 0,
    stock: 35,
    swatch: { base: "#26272b", mod: "#3a3c42", accent: "#f07a2c", legend: "#eceae4" },
  },
  {
    id: "cream-olive",
    label: "크림 올리브",
    note: "PBT 염료승화 · 한정 색상",
    priceDelta: 19000,
    stock: 6,
    swatch: { base: "#efe6cf", mod: "#7d8a5a", accent: "#59663b", legend: "#3b3a32" },
  },
  {
    id: "lp-graphite",
    label: "로우 그래파이트",
    note: "로우 프로파일 스위치 전용",
    priceDelta: 9000,
    stock: 18,
    swatch: { base: "#4a4d54", mod: "#34363b", accent: "#9aa0a8", legend: "#f2f2f0" },
    requires: { group: "switch", anyOf: ["lp-linear"] },
  },
];

const SWITCHES: Choice[] = [
  { id: "cream-linear", label: "크림 리니어", note: "부드럽고 조용한 타건 · 45g", priceDelta: 0, stock: 40 },
  { id: "brown-tactile", label: "브라운 택타일", note: "가벼운 걸림 · 55g", priceDelta: 0, stock: 12 },
  { id: "blue-clicky", label: "블루 클릭", note: "또렷한 클릭음 · 60g", priceDelta: 0, stock: 0 },
  { id: "silent-linear", label: "사일런트 리니어", note: "사무실용 저소음 · 40g", priceDelta: 15000, stock: 5 },
  {
    id: "lp-linear",
    label: "로우 프로파일 리니어",
    note: "얇은 키 높이 · 전용 키캡 필요",
    priceDelta: 12000,
    stock: 22,
    requires: { group: "keycap", anyOf: ["lp-graphite"] },
  },
];

const HOUSINGS: Choice[] = [
  { id: "silver", label: "실버", priceDelta: 0, stock: 30, swatch: { base: "#d5d7db", legend: "#9a9ea6" } },
  { id: "space-black", label: "스페이스 블랙", priceDelta: 0, stock: 24, swatch: { base: "#2a2b2f", legend: "#45474d" } },
  { id: "sand", label: "샌드", priceDelta: 10000, stock: 4, swatch: { base: "#d9cbb0", legend: "#b3a283" } },
];

const keycapGroup: OptionGroup = { id: "keycap", label: "키캡", choices: KEYCAP_COLORWAYS };
const switchGroup: OptionGroup = { id: "switch", label: "스위치", choices: SWITCHES };
const housingGroup: OptionGroup = { id: "housing", label: "하우징 색상", choices: HOUSINGS };

export const PRODUCTS: Product[] = [
  {
    slug: "tg-one",
    name: "TG-One 커스텀 키보드",
    category: "keyboard",
    tagline: "배열부터 스위치까지, 직접 조합하는 알루미늄 키보드",
    description:
      "가스켓 마운트 알루미늄 하우징에 핫스왑 기판을 넣었습니다. 배열·스위치·키캡·하우징 색상을 고르면 가격과 재고가 바로 계산됩니다.",
    basePrice: 189000,
    stock: 0,
    preview: "keyboard",
    optionGroups: [
      {
        id: "layout",
        label: "배열",
        choices: [
          { id: "65", label: "65%", note: "방향키 포함 · 68키", priceDelta: 0, layout: "65" },
          { id: "75", label: "75%", note: "펑션 열 추가 · 82키", priceDelta: 20000, layout: "75" },
          { id: "tkl", label: "텐키리스", note: "편집키 분리 · 87키", priceDelta: 40000, layout: "tkl" },
        ],
      },
      switchGroup,
      keycapGroup,
      housingGroup,
    ],
    specs: [
      { label: "마운트", value: "가스켓 마운트" },
      { label: "기판", value: "핫스왑(5핀), USB-C 유선" },
      { label: "하우징", value: "CNC 알루미늄" },
      { label: "무게", value: "약 1.6kg (65% 기준)" },
    ],
    badges: ["옵션 조합"],
  },
  {
    slug: "tg-lite",
    name: "TG-Lite 입문 키보드",
    category: "keyboard",
    tagline: "처음 만나는 기계식 키보드, 75% 배열 하나로 단순하게",
    description: "플라스틱 하우징의 가벼운 75% 키보드입니다. 스위치와 키캡만 고르면 됩니다.",
    basePrice: 89000,
    stock: 0,
    preview: "keyboard",
    optionGroups: [
      {
        id: "layout",
        label: "배열",
        choices: [{ id: "75", label: "75%", note: "82키", priceDelta: 0, layout: "75" }],
      },
      switchGroup,
      keycapGroup,
      {
        id: "housing",
        label: "하우징 색상",
        choices: [
          { id: "white", label: "화이트", priceDelta: 0, stock: 50, swatch: { base: "#f1f1ef", legend: "#c9c9c4" } },
          { id: "charcoal", label: "차콜", priceDelta: 0, stock: 50, swatch: { base: "#3b3c40", legend: "#55575d" } },
        ],
      },
    ],
    specs: [
      { label: "마운트", value: "트레이 마운트" },
      { label: "기판", value: "핫스왑(3핀), USB-C 유선" },
      { label: "하우징", value: "ABS 플라스틱" },
    ],
    badges: ["입문 추천"],
  },
  {
    slug: "pbt-keycap-set",
    name: "PBT 키캡 세트",
    category: "keycaps",
    tagline: "지금 쓰는 키보드의 인상을 바꾸는 가장 빠른 방법",
    description: "65%·75%·텐키리스 배열을 모두 덮는 키 구성입니다.",
    basePrice: 59000,
    stock: 0,
    preview: "keycaps",
    optionGroups: [{ id: "keycap", label: "색상", choices: KEYCAP_COLORWAYS.filter((c) => !c.requires) }],
    specs: [
      { label: "재질", value: "PBT" },
      { label: "프로파일", value: "체리 프로파일" },
      { label: "키 수", value: "142키" },
    ],
  },
  {
    slug: "felt-deskmat",
    name: "울 펠트 데스크 매트",
    category: "deskmat",
    tagline: "키보드 소리를 한 톤 낮춰 주는 두꺼운 펠트",
    description: "4mm 울 펠트 매트입니다. 크기와 색상을 고를 수 있습니다.",
    basePrice: 39000,
    stock: 0,
    preview: "deskmat",
    optionGroups: [
      {
        id: "size",
        label: "크기",
        choices: [
          { id: "m", label: "M · 600×300mm", priceDelta: 0 },
          { id: "l", label: "L · 900×400mm", priceDelta: 12000 },
        ],
      },
      {
        id: "color",
        label: "색상",
        choices: [
          { id: "charcoal", label: "차콜", priceDelta: 0, stock: 25, swatch: { base: "#45464a", legend: "#5d5e63" } },
          { id: "oat", label: "오트", priceDelta: 0, stock: 14, swatch: { base: "#d8cdb8", legend: "#c2b59c" } },
          { id: "moss", label: "모스", priceDelta: 0, stock: 0, swatch: { base: "#6c7552", legend: "#5b6345" } },
        ],
      },
    ],
    specs: [
      { label: "재질", value: "울 70%, 폴리에스터 30%" },
      { label: "두께", value: "4mm" },
    ],
  },
  {
    slug: "walnut-wrist-rest",
    name: "월넛 손목 받침대",
    category: "accessory",
    tagline: "키보드 높이에 맞춘 원목 받침대",
    description: "오일 마감한 월넛 원목입니다. 키보드 배열에 맞는 길이를 고르세요.",
    basePrice: 45000,
    stock: 9,
    preview: "wristrest",
    optionGroups: [
      {
        id: "length",
        label: "길이",
        choices: [
          { id: "65", label: "65%용 · 320mm", priceDelta: 0, layout: "65" },
          { id: "75", label: "75%용 · 340mm", priceDelta: 0, layout: "75" },
          { id: "tkl", label: "텐키리스용 · 365mm", priceDelta: 5000, layout: "tkl" },
        ],
      },
    ],
    specs: [
      { label: "재질", value: "북미산 월넛" },
      { label: "마감", value: "오일 마감" },
    ],
  },
];

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}
