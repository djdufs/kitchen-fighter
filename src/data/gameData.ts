/**
 * 《키친 파이터 : 최고의 요리사》 공식 데이터
 * - 재료 카드 32종 / 80장
 * - 요리 카드 20종 (궁합 점수 + 나쁜 재료 -5)
 * - 아이템 카드 10종 / 30장
 * 모든 수치는 첨부된 공식 룰북·카드 인쇄본과 동일하다.
 */

export type IngredientName = string

export interface IngredientDef {
  name: IngredientName
  isSeasoning: boolean
  count: number
}

export interface DishDef {
  id: string
  name: string
  /** 궁합 좋은 재료: 재료명 -> 점수 */
  harmony: Record<IngredientName, number>
  /** 궁합 나쁜 재료 (-5) */
  bad: IngredientName
  flavor: string
}

export type ItemKind =
  | 'ultimate-recipe'
  | 'msg-bomb'
  | 'msg-plus'
  | 'tasting-spoon'
  | 'market-research'
  | 'hygiene-inspection'
  | 'coffee-break'
  | 'expired-dispose'
  | 'food-critic'
  | 'order-error'

export type ItemCategory = 'apply' | 'score' | 'instant'

export interface ItemDef {
  id: ItemKind
  name: string
  count: number
  category: ItemCategory
  /** 카드 상단 문구 */
  tagline: string
  /** 효과 설명 */
  effect: string
  short: string
}

/* ------------------------------------------------------------------ */
/* 재료 카드 32종 = 80장                                               */
/* ------------------------------------------------------------------ */

export const SEASONINGS: IngredientDef[] = [
  { name: '간장', isSeasoning: true, count: 7 },
  { name: '소금', isSeasoning: true, count: 5 },
  { name: '설탕', isSeasoning: true, count: 5 },
  { name: '고춧가루', isSeasoning: true, count: 5 },
  { name: '참기름', isSeasoning: true, count: 5 },
  { name: '깨', isSeasoning: true, count: 3 },
  { name: '고추장', isSeasoning: true, count: 3 },
  { name: '후추', isSeasoning: true, count: 3 },
  { name: '식초', isSeasoning: true, count: 1 },
  { name: '케첩', isSeasoning: true, count: 1 },
  { name: '쌈장', isSeasoning: true, count: 1 },
  { name: '새우젓', isSeasoning: true, count: 1 },
]

export const INGREDIENTS_RAW: IngredientDef[] = [
  { name: '대파', isSeasoning: false, count: 5 },
  { name: '쌀', isSeasoning: false, count: 4 },
  { name: '돼지고기', isSeasoning: false, count: 4 },
  { name: '달걀', isSeasoning: false, count: 3 },
  { name: '김치', isSeasoning: false, count: 3 },
  { name: '마늘', isSeasoning: false, count: 3 },
  { name: '해산물', isSeasoning: false, count: 2 },
  { name: '밀가루', isSeasoning: false, count: 2 },
  { name: '당근', isSeasoning: false, count: 2 },
  { name: '소고기', isSeasoning: false, count: 2 },
  { name: '햄', isSeasoning: false, count: 1 },
  { name: '가래떡', isSeasoning: false, count: 1 },
  { name: '두부', isSeasoning: false, count: 1 },
  { name: '당면', isSeasoning: false, count: 1 },
  { name: '닭고기', isSeasoning: false, count: 1 },
  { name: '나물무침', isSeasoning: false, count: 1 },
  { name: '김', isSeasoning: false, count: 1 },
  { name: '버섯', isSeasoning: false, count: 1 },
  { name: '양파', isSeasoning: false, count: 1 },
  { name: '어묵', isSeasoning: false, count: 1 },
]

export const ALL_INGREDIENTS: IngredientDef[] = [...SEASONINGS, ...INGREDIENTS_RAW]

export const INGREDIENT_BY_NAME: Record<IngredientName, IngredientDef> = Object.fromEntries(
  ALL_INGREDIENTS.map((i) => [i.name, i]),
)

export const TOTAL_INGREDIENT_CARDS = ALL_INGREDIENTS.reduce((s, i) => s + i.count, 0) // 80

/* ------------------------------------------------------------------ */
/* 요리 카드 20종                                                      */
/* ------------------------------------------------------------------ */

export const DISHES: DishDef[] = [
  {
    id: 'budae',
    name: '부대찌개',
    harmony: { 햄: 6, 두부: 3, 김치: 1, 고추장: 4, 고춧가루: 3, 간장: 3 },
    bad: '김',
    flavor: '전쟁의 아픔과 함께 피어난 기름진 햄과 고소한 국물, 서로 다른 재료가 어우러진 따뜻한 한 그릇',
  },
  {
    id: 'gukbap',
    name: '돼지국밥',
    harmony: { 돼지고기: 6, 대파: 2, 쌀: 2, 후추: 2, 소금: 2, 새우젓: 6 },
    bad: '가래떡',
    flavor: '진한 돼지국물에 부드러운 고기까지, 든든하게 속을 채워주는 따뜻한 한 그릇',
  },
  {
    id: 'gyeranmari',
    name: '계란말이',
    harmony: { 달걀: 6, 당근: 3, 대파: 1, 케첩: 6, 소금: 2, 참기름: 2 },
    bad: '고추장',
    flavor: '부드럽게 말아낸 계란에 달큼한 케첩 한 점, 아이도 어른도 좋아하는 반찬',
  },
  {
    id: 'jogi',
    name: '조기구이',
    harmony: { 해산물: 10, 소금: 10 },
    bad: '설탕',
    flavor: '소금간을 해 바싹 구워낸 조기, 노릇노릇 고소한 밥도둑의 정석',
  },
  {
    id: 'samgyetang',
    name: '삼계탕',
    harmony: { 닭고기: 6, 마늘: 1, 쌀: 3, 간장: 2, 소금: 3, 후추: 5 },
    bad: '케첩',
    flavor: '인삼과 대추 향이 우러난 뜨끈한 국물, 담백한 닭 한 마리로 완성하는 보양식',
  },
  {
    id: 'kimchimali',
    name: '김치말이국수',
    harmony: { 밀가루: 3, 김치: 5, 달걀: 2, 고춧가루: 2, 식초: 6, 설탕: 2 },
    bad: '어묵',
    flavor: '시원한 김치 육수에 새콤한 식초 한 방울, 입안을 깨워주는 한 그릇',
  },
  {
    id: 'bulgogi',
    name: '불고기',
    harmony: { 버섯: 4, 소고기: 2, 마늘: 4, 간장: 4, 소금: 3, 설탕: 3 },
    bad: '나물무침',
    flavor: '달콤 짭조름한 양념에 재운 소고기, 불향으로 완성한 한국의 대표 요리',
  },
  {
    id: 'gimbap',
    name: '김밥',
    harmony: { 김: 4, 쌀: 2, 나물무침: 4, 깨: 4, 소금: 3, 참기름: 3 },
    bad: '케첩',
    flavor: '갖가지 연한 재료가 어우러진 정갈한 한 줄, 간편하지만 깊은 한끼',
  },
  {
    id: 'tteokbokki',
    name: '떡볶이',
    harmony: { 가래떡: 4, 어묵: 4, 대파: 2, 고추장: 3, 고춧가루: 3, 설탕: 4 },
    bad: '새우젓',
    flavor: '매콤달달한 소스에 쫄깃한 떡과 어묵, 전국민의 영원한 간식',
  },
  {
    id: 'janchi',
    name: '잔치국수',
    harmony: { 밀가루: 5, 김: 3, 달걀: 2, 간장: 2, 깨: 4, 참기름: 4 },
    bad: '식초',
    flavor: '따뜻한 국수에 고소한 참기름 한 줄, 고명이 올라간 잔치날의 기쁨',
  },
  {
    id: 'jjimdak',
    name: '찜닭',
    harmony: { 닭고기: 4, 당면: 4, 당근: 2, 고춧가루: 3, 간장: 4, 설탕: 3 },
    bad: '쌈장',
    flavor: '모두가 좋아하는 마늘 간장에 촉촉한 당면이 들어간 매콤 달달한 요리',
  },
  {
    id: 'japchae',
    name: '잡채',
    harmony: { 당면: 5, 소고기: 3, 당근: 2, 깨: 3, 간장: 4, 참기름: 3 },
    bad: '쌈장',
    flavor: '가지각색 재료의 색감이 살아있는 잡채, 쫄깃한 당면에 감칠맛이 배어든 음식',
  },
  {
    id: 'jeyuk',
    name: '제육볶음',
    harmony: { 돼지고기: 4, 양파: 4, 대파: 2, 간장: 2, 고추장: 5, 설탕: 3 },
    bad: '식초',
    flavor: '매콤한 양념에 볶아낸 돼지고기, 뜨끈한 밥 위에 올려 먹으면 최고의 한 끼',
  },
  {
    id: 'kimchibokkeum',
    name: '김치볶음밥',
    harmony: { 김치: 4, 쌀: 3, 돼지고기: 3, 고춧가루: 3, 참기름: 5, 설탕: 3 },
    bad: '밀가루',
    flavor: '매콤한 김치와 고소한 참기름 향, 노른자 터뜨리면 완성되는 최고의 볶음밥',
  },
  {
    id: 'ganjanggejang',
    name: '간장게장',
    harmony: { 해산물: 6, 대파: 2, 마늘: 2, 간장: 5, 참기름: 5, 설탕: 2 },
    bad: '가래떡',
    flavor: '밥 위에 살코기 올려 슥슥 비벼 최고의 반찬, 짭짤한 간장과 게살이 어우러진 다채로움',
  },
  {
    id: 'kimchijjigae',
    name: '김치찌개',
    harmony: { 김치: 4, 두부: 4, 돼지고기: 2, 간장: 2, 소금: 3, 고춧가루: 5 },
    bad: '달걀',
    flavor: '잘 익은 김치와 돼지고기, 얼큰한 국물에 흰 쌀밥 한 공기 뚝딱',
  },
  {
    id: 'haemulpajeon',
    name: '해물파전',
    harmony: { 해산물: 3, 밀가루: 4, 달걀: 3, 간장: 4, 고춧가루: 3, 설탕: 3 },
    bad: '케첩',
    flavor: '바삭한 반죽과 쫄깃한 해물, 노릇하게 부쳐낸 비 오는 날의 하이라이트',
  },
  {
    id: 'samgyeopsal',
    name: '삼겹살',
    harmony: { 돼지고기: 5, 버섯: 3, 마늘: 2, 쌈장: 6, 후추: 2, 소금: 2 },
    bad: '당면',
    flavor: '기름이 사르르 끓는 상추에 싸 먹는 즐거움, 구운 고기의 그 모든 맛',
  },
  {
    id: 'bibimbap',
    name: '비빔밥',
    harmony: { 나물무침: 5, 쌀: 3, 달걀: 2, 참기름: 2, 깨: 4, 고추장: 4 },
    bad: '마늘',
    flavor: '다채로운 색감의 나물을 고추장으로 버무린 밥, 한 그릇엔 온갖 맛이 들어 있다',
  },
  {
    id: 'yukgaejang',
    name: '육개장',
    harmony: { 소고기: 5, 대파: 2, 마늘: 3, 고춧가루: 4, 소금: 4, 간장: 2 },
    bad: '햄',
    flavor: '매콤하고 깊은 국물에 부드러운 고기, 오래 끓일수록 진해지는 진국',
  },
]

export const DISH_BY_ID: Record<string, DishDef> = Object.fromEntries(DISHES.map((d) => [d.id, d]))

/** 특정 재료가 그 요리에 주는 점수 (궁합 외 0) */
export function ingredientValue(dish: DishDef, ing: IngredientName): number {
  const good = dish.harmony[ing]
  if (good !== undefined) return good
  if (dish.bad === ing) return -5
  return 0
}

/** 조미료(양념) 재료인지 — MSG 폭발은 조미료 카드에만 올릴 수 있다 */
export function isSeasoningIngredient(ing: IngredientName): boolean {
  return INGREDIENT_BY_NAME[ing]?.isSeasoning === true
}

/* ------------------------------------------------------------------ */
/* 아이템 카드 10종 / 30장                                             */
/* ------------------------------------------------------------------ */

export const ITEMS: ItemDef[] = [
  {
    id: 'ultimate-recipe',
    name: '궁극의 레시피',
    count: 4,
    category: 'apply',
    tagline: '대한민국 최고의 요리대회의 레시피를 전수 받았습니다!',
    effect: '내가 가진 재료카드 중 1개의 재료카드에 대해 점수를 2배 부여합니다.',
    short: '재료 1장의 점수를 2배로',
  },
  {
    id: 'msg-bomb',
    name: 'MSG 폭발',
    count: 2,
    category: 'apply',
    tagline: 'MSG를 1kg 넣어버렸다. 1kg는 넘어버렸네!',
    effect:
      '원하는 상대의 조미료 재료 카드 1장 위에 올려두며, 최종 심사 시 해당 조미료 카드 점수를 무조건 마이너스 2배 처리합니다.',
    short: '상대 조미료 1장을 마이너스 2배로',
  },
  {
    id: 'msg-plus',
    name: 'MSG 추가',
    count: 2,
    category: 'score',
    tagline: 'MSG는 슬픈 맛도 사용할 수 있어요. 아미노!',
    effect: '점수 계산 시 보너스 점수를 3점 추가합니다.',
    short: '심사 때 +3점',
  },
  {
    id: 'tasting-spoon',
    name: '맛보기 스푼',
    count: 5,
    category: 'instant',
    tagline: '숟가락 하나면 충분하다던데, 맛은 장난이 아니라고 하네요',
    effect: '덱 위 보고싶은 카드 1장을 먼저 보고 다시 돌립니다.',
    short: '중앙 재료 1장 미리 보기',
  },
  {
    id: 'market-research',
    name: '동종업계 시장조사',
    count: 4,
    category: 'instant',
    tagline: '옆 동네 조리사 평판이 좋다던데, 직접 확인해 봐야겠죠?',
    effect: '원하는 상대를 지목하여 재료카드를 1장 가져옵니다.',
    short: '상대 재료 1장 빼앗기',
  },
  {
    id: 'hygiene-inspection',
    name: '긴급위생검사 적발',
    count: 4,
    category: 'instant',
    tagline: '위생불량이 딱 걸렸다! 느긋하게 조리할 시간은 없습니다!',
    effect: '원하는 상대를 지목하여 1턴을 쉬게 합니다.',
    short: '상대 1턴 휴식',
  },
  {
    id: 'coffee-break',
    name: '커피의 여유',
    count: 3,
    category: 'instant',
    tagline: '바쁜 하루의 카페 한 잔, 마실 사람만 마시면 되죠',
    effect: '원하는 상대를 지목해 서로 줄 재료를 1장씩 고릅니다. 내가 고른 재료와 상대가 고른 재료가 맞바뀝니다.',
    short: '상대와 재료 1:1 교환',
  },
  {
    id: 'expired-dispose',
    name: '유통기한이 지난 재료 폐기',
    count: 2,
    category: 'instant',
    tagline: '유통기한이 지난 재료를 쓰고 있진 않나요? 제발 아니길 바랍니다',
    effect: '원하는 상대를 지목하여 무작위 재료카드를 1장 버립니다.',
    short: '상대 재료 1장 무작위 폐기',
  },
  {
    id: 'food-critic',
    name: '음식 평론가의 방문',
    count: 2,
    category: 'instant',
    tagline: '좋은 평론가가 우리 가게에 방문했습니다! 설마 지적당하진 않겠죠?',
    effect: '원하는 상대를 지목하여 요리를 확인할 수 있습니다.',
    short: '상대 요리 엿보기',
  },
  {
    id: 'order-error',
    name: '발주 오류',
    count: 2,
    category: 'instant',
    tagline: '이게 뭐죠? 발주를 잘못 넣었나 봐요?',
    effect: '궁합까지 없는 재료카드에서 랜덤으로 1장을 가져옵니다.',
    short: '재료 더미에서 1장 랜덤 획득',
  },
]

export const ITEM_BY_ID: Record<ItemKind, ItemDef> = Object.fromEntries(
  ITEMS.map((i) => [i.id, i]),
) as Record<ItemKind, ItemDef>

export const TOTAL_ITEM_CARDS = ITEMS.reduce((s, i) => s + i.count, 0) // 30

export const PLAYER_COUNT = 4
export const ROUNDS_PER_DISH = 3
export const SETS_PER_GAME = 3
