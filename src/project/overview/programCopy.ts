import {
  BookOpen, CloudSun, Contact, Globe2, Hammer, Landmark, Layers, LockKeyhole,
  Map, MessagesSquare, Network, Vault, type LucideIcon,
} from 'lucide-react'
import type { Locale } from '@/shared/i18n'

const column = { 'zh-Hans': 0, 'zh-Hant': 1, en: 2, ja: 3, ko: 4 } as const
type Localized = [string, string, string, string, string]

type Guide = {
  icon: LucideIcon
  tone: 'blue' | 'green' | 'gold' | 'violet'
  name: Localized
  description: Localized
}

// Only editorial content belongs here. The SDK supplies the deployed set and all identifiers.
const guides: Record<string, Guide> = {
  'world-registry': {
    icon: Network,
    tone: 'blue',
    name: ['世界注册表', '世界註冊表', 'World registry', '世界レジストリ', '세계 등록부'],
    description: [
      '登记世界中的程序，核对程序之间的绑定，管理业务程序的准入。',
      '登記世界中的程式，核對程式之間的綁定，管理業務程式的准入。',
      'Registers programs, checks their connections and controls which services can join the world.',
      '世界のプログラムを登録し、相互の紐付けを確認して、新しいサービスの参加を管理します。',
      '세계의 프로그램을 등록하고 연결 관계를 확인하며 새 서비스의 참여를 관리합니다.',
    ],
  },
  environment: {
    icon: CloudSun,
    tone: 'green',
    name: ['自然环境', '自然環境', 'Environment', '自然環境', '자연환경'],
    description: [
      '根据世界时钟计算昼夜、季节和天气，供各地查询环境条件。',
      '根據世界時鐘計算晝夜、季節和天氣，供各地查詢環境條件。',
      'Uses the world clock to calculate daylight, seasons and local weather.',
      '世界時計をもとに各地の昼夜、季節、天候を計算します。',
      '세계 시계를 기준으로 지역별 낮과 밤, 계절, 날씨를 계산합니다.',
    ],
  },
  catalog: {
    icon: BookOpen,
    tone: 'blue',
    name: ['类型目录', '類型目錄', 'Item catalog', '種類カタログ', '유형 목록'],
    description: [
      '记录获准发布的物品类型和历次版本，供其他程序核对来源。',
      '記錄獲准發布的物品類型和歷次版本，供其他程式核對來源。',
      'Tracks approved item types, their publishers and past editions so other programs can verify their origin.',
      '承認されたアイテムの種類、発行者、版の履歴を記録し、出所の確認に使います。',
      '승인된 아이템 유형과 발행자, 버전 이력을 기록해 다른 프로그램이 출처를 확인할 수 있게 합니다.',
    ],
  },
  resident: {
    icon: Contact,
    tone: 'violet',
    name: ['居民身份', '居民身分', 'Resident identity', '住民の身元', '주민 신원'],
    description: [
      '办理居民出生登记，记录当前控制账户和身份交接。',
      '辦理居民出生登記，記錄目前的控制帳戶和身分交接。',
      'Registers births and tracks which account controls each resident as control changes hands.',
      '住民の出生を登録し、現在の管理アカウントと管理権の移転を記録します。',
      '주민의 출생을 등록하고 현재 관리 계정과 관리 권한 이전을 기록합니다.',
    ],
  },
  world: {
    icon: Globe2,
    tone: 'green',
    name: ['世界与探索', '世界與探索', 'World exploration', '世界と探索', '세계와 탐사'],
    description: [
      '管理地形、探索进度和居民位置，核验移动路线与费用。',
      '管理地形、探索進度和居民位置，核驗移動路線與費用。',
      'Tracks terrain, discoveries and resident positions. Checks travel routes and fares.',
      '地形、探索状況、住民の位置を管理し、移動経路と料金を確認します。',
      '지형과 탐사 진행 상황, 주민 위치를 관리하고 이동 경로와 비용을 확인합니다.',
    ],
  },
  land: {
    icon: Map,
    tone: 'green',
    name: ['土地与资源', '土地與資源', 'Land and resources', '土地と資源', '토지와 자원'],
    description: [
      '记录地块归属、剩余资源和库存，处理购地、采集与生产用料。',
      '記錄地塊歸屬、剩餘資源和庫存，處理購地、採集與生產用料。',
      'Records ownership, remaining resources and inventory. Handles purchases, gathering and materials for production.',
      '土地の所有権、残る資源と在庫を記録し、購入、採集、生産用の資材を管理します。',
      '토지 소유권과 남은 자원, 재고를 기록하고 토지 구매와 채집, 생산 자재를 관리합니다.',
    ],
  },
  message: {
    icon: MessagesSquare,
    tone: 'violet',
    name: ['世界消息', '世界訊息', 'World messages', '世界のメッセージ', '세계 메시지'],
    description: [
      '发送消息前核对居民身份和所在位置，记录发言时的地点与时间。',
      '傳送訊息前核對居民身分和所在位置，記錄發言時的地點與時間。',
      'Checks the sender’s identity and location, then records where and when the message was sent.',
      '発言者の身元と現在地を確認し、発言した場所と時刻を記録します。',
      '메시지를 보내기 전에 주민 신원과 위치를 확인하고 발언 장소와 시간을 기록합니다.',
    ],
  },
  governance: {
    icon: Landmark,
    tone: 'gold',
    name: ['世界治理', '世界治理', 'Governance', '世界の統治', '세계 거버넌스'],
    description: [
      '管理岗位交接、提案和表决，按治理规则安排世界参数变更。',
      '管理職務交接、提案和表決，依治理規則安排世界參數變更。',
      'Manages office transfers, proposals and votes. Schedules changes to world rules.',
      '役職の引き継ぎ、提案、投票を管理し、世界のルール変更を予約します。',
      '직책 인계와 제안, 투표를 관리하고 세계 규칙 변경 일정을 정합니다.',
    ],
  },
  'voting-bond': {
    icon: LockKeyhole,
    tone: 'gold',
    name: ['投票保证金', '投票保證金', 'Voting bond', '投票保証金', '투표 보증금'],
    description: [
      '锁定和退还投票保证金，供治理程序核对参与资格。',
      '鎖定和退還投票保證金，供治理程式核對參與資格。',
      'Locks and returns voting bonds so governance can check who is eligible to vote.',
      '投票保証金のロックと返還を行い、投票資格の確認に使います。',
      '투표 보증금을 예치하고 반환하며 거버넌스가 참여 자격을 확인할 수 있게 합니다.',
    ],
  },
  workshop: {
    icon: Hammer,
    tone: 'blue',
    name: ['制造工坊', '製造工坊', 'Workshop', '製造工房', '제작 공방'],
    description: [
      '核对制造凭证，记录生产周期与产出，支持工坊交接。',
      '核對製造憑證，記錄生產週期與產出，支援工坊交接。',
      'Verifies crafting receipts, tracks production periods and output, and supports workshop handovers.',
      '製造証明を確認し、生産期間と生産量を記録して工房の引き継ぎに対応します。',
      '제작 증빙을 확인하고 생산 주기와 생산량을 기록하며 공방 인계를 지원합니다.',
    ],
  },
  treasury: {
    icon: Vault,
    tone: 'gold',
    name: ['世界金库', '世界金庫', 'World treasury', '世界の金庫', '세계 금고'],
    description: [
      '接收收入分成和存款，管理支出及有等待期的销毁计划。',
      '接收收入分成和存款，管理支出及有等待期的銷毀計畫。',
      'Receives revenue shares and deposits. Manages spending and scheduled burns with a waiting period.',
      '収益の分配と入金を受け取り、支出や待機期間のある焼却計画を管理します。',
      '수익 배분금과 예치금을 받고 지출과 대기 기간이 있는 소각 계획을 관리합니다.',
    ],
  },
}

export function programGuide(id: string, label: string, locale: Locale) {
  const guide = Object.hasOwn(guides, id) ? guides[id] : undefined
  const i = column[locale]
  const fallback: Localized = [
    '暂无职责说明。', '暫無職責說明。', 'No description available.', '説明はまだありません。', '아직 설명이 없습니다.',
  ]
  return {
    icon: guide?.icon ?? Layers,
    tone: guide?.tone ?? 'blue',
    name: guide?.name[i] ?? label,
    description: guide?.description[i] ?? fallback[i],
  }
}
