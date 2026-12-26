import type { Locale } from './i18n'

const column = { 'zh-Hans': 0, 'zh-Hant': 1, en: 2, ja: 3, ko: 4 } as const
const labels = {
  title: ['合约浏览器', '合約瀏覽器', 'Contract explorer', 'コントラクト検索', '계약 탐색기'],
  scope: ['当前栏目', '目前欄目', 'This section', 'このセクション', '이 섹션'],
  all: ['全部栏目', '所有欄目', 'All sections', 'すべてのセクション', '모든 섹션'],
  programs: ['全部程序', '所有程式', 'All programs', '全プログラム', '모든 프로그램'],
  kinds: ['全部类型', '所有類型', 'All types', '全種類', '모든 유형'],
  search: ['程序、服务、方法或地址', '程式、服務、方法或位址', 'Program, service, method or address', 'プログラム、サービス、メソッド、アドレス', '프로그램, 서비스, 메서드 또는 주소'],
  read: ['公开读取', '公開讀取', 'Public query', '公開照会', '공개 조회'],
  write: ['管理写入', '管理寫入', 'Management action', '管理操作', '관리 작업'],
  game: ['游戏操作', '遊戲操作', 'Game action', 'ゲーム操作', '게임 작업'],
  callback: ['程序间调用', '程式間呼叫', 'Program only', 'プログラム専用', '프로그램 전용'],
  constructor: ['部署构造器', '部署建構函式', 'Deployment only', 'デプロイ専用', '배포 전용'],
  offline: ['此世界未部署', '此世界未部署', 'Not deployed in this world', 'このワールドでは未配置', '이 월드에 배포되지 않음'],
  readonly: ['此处仅供查询，不发起交易。', '此處僅供查詢，不發起交易。', 'Read-only. No transactions are sent here.', '照会専用です。取引は送信されません。', '읽기 전용입니다. 거래를 보내지 않습니다.'],
  blocked: ['仅限以下程序调用，钱包不可直签', '僅限以下程式呼叫，錢包不可直簽', 'Only callable by the following program, not a wallet', 'ウォレットではなく次のプログラム専用', '지갑이 아닌 다음 프로그램만 호출 가능'],
  gameLink: ['前往游戏', '前往遊戲', 'Open game', 'ゲームへ', '게임 열기'],
  actions: ['登录后按岗位与账本状态显示可用表单。', '登入後依職位與帳本狀態顯示可用表單。', 'Forms depend on the signed-in role and ledger state.', 'ログイン後、役職と台帳の状態に応じてフォームを表示します。', '로그인 후 직책과 원장 상태에 따라 양식이 표시됩니다.'],
  deployment: ['部署工具', '部署工具', 'Deployment tooling', '配置ツール', '배포 도구'],
  deploymentNote: ['仅部署工具使用，无钱包表单。', '僅部署工具使用，無錢包表單。', 'Deployment tooling only. No wallet form.', '配置ツール専用。ウォレット操作はありません。', '배포 도구 전용입니다. 지갑 양식이 없습니다.'],
  unavailable: ['无可用表单', '沒有可用表單', 'No form available', '利用できるフォームなし', '사용 가능한 양식 없음'],
  historical: ['固定区块只读', '固定區塊唯讀', 'Pinned blocks are read-only', '固定ブロックは照会専用', '고정 블록은 읽기 전용'],
  relay: ['按送达状态自动选择目标程序。', '依送達狀態自動選擇目標程式。', 'Delivery state determines the target program.', '送達状態により対象プログラムが決まります。', '전달 상태에 따라 대상 프로그램이 결정됩니다.'],
  run: ['查询此区块', '查詢此區塊', 'Query this block', 'このブロックを照会', '이 블록 조회'],
  busy: ['查询中…', '查詢中…', 'Querying…', '照会中…', '조회 중…'],
  result: ['查询结果', '查詢結果', 'Query result', '照会結果', '조회 결과'],
  invalid: ['请检查输入', '請檢查輸入', 'Check input', '入力を確認', '입력 확인'],
  failed: ['未能核验此区块，请检查连接或历史可用性。', '未能核驗此區塊，請檢查連線或歷史可用性。', 'Could not verify this block. Check connectivity or archive availability.', 'ブロックを確認できません。接続と履歴を確認してください。', '블록을 확인할 수 없습니다. 연결 및 기록을 확인하세요.'],
  optional: ['留空使用快照高度', '留空使用快照高度', 'Blank for snapshot height', '空欄で現在のスナップショット', '비우면 스냅샷 높이 사용'],
  units: ['金额以最小单位表示', '金額以最小單位表示', 'Amounts in base units', '金額は最小単位', '금액은 최소 단위'],
  methods: ['方法', '方法', 'Methods', 'メソッド', '메서드'],
  yes: ['是', '是', 'Yes', 'はい', '예'], no: ['否', '否', 'No', 'いいえ', '아니요'],
  plot: ['地块 ID', '地塊 ID', 'Plot ID', '区画 ID', '토지 ID'],
  ids: ['地块 ID（逗号分隔，最多 256）', '地塊 ID（逗號分隔，最多 256）', 'Plot IDs (comma-separated, max 256)', '区画 ID（カンマ区切り、最大 256）', '토지 ID (쉼표 구분, 최대 256개)'],
  route: ['路径（西东南北 WESN，最多 256 步）', '路徑（西東南北 WESN，最多 256 步）', 'Route (W/E/S/N, up to 256 steps)', '経路（西東南北 WESN、最大 256 歩）', '경로 (서동남북 WESN, 최대 256걸음)'],
  height: ['区块高度', '區塊高度', 'Block height', 'ブロック高', '블록 높이'],
  corner: ['角点高度', '角點高度', 'Corner height', '頂点の高さ', '꼭짓점 높이'],
  altitude: ['地表高度', '地表高度', 'Surface height', '地表高', '지표 높이'],
  relief: ['起伏', '起伏', 'Relief', '起伏', '기복'], water: ['水体', '水體', 'Water', '水域', '수역'],
  shore: ['岸边', '岸邊', 'Shore', '岸辺', '해안'], wood: ['木材', '木材', 'Wood', '木材', '목재'],
  category: ['类别', '類別', 'Category', 'カテゴリー', '분류'], number: ['类型编号', '類型編號', 'Type number', '種類番号', '유형 번호'],
  revision: ['修订号', '修訂號', 'Revision', '改訂番号', '개정 번호'], serial: ['序号', '序號', 'Serial', '通し番号', '일련번호'],
  wallet: ['钱包地址', '錢包位址', 'Wallet address', 'ウォレットアドレス', '지갑 주소'],
  token: ['居民 ID', '居民 ID', 'Resident ID', '住民 ID', '주민 ID'], index: ['索引', '索引', 'Index', 'インデックス', '색인'],
  version: ['版本', '版本', 'Version', 'バージョン', '버전'], nonce: ['订单 nonce', '訂單 nonce', 'Order nonce', '注文 nonce', '주문 nonce'],
  x: ['分片 X', '分片 X', 'Chunk X', 'チャンク X', '청크 X'], z: ['分片 Z', '分片 Z', 'Chunk Z', 'チャンク Z', '청크 Z'],
  round: ['轮次', '輪次', 'Round', 'ラウンド', '라운드'], start: ['起始编号', '起始編號', 'Start ID', '開始番号', '시작 번호'],
  after: ['此居民 ID 之后', '此居民 ID 之後', 'After resident ID', 'この住民 ID の後', '주민 ID 이후'],
  seq: ['记录序号', '紀錄序號', 'Sequence', '連番', '순번'], id: ['编号', '編號', 'Record ID', '番号', '번호'],
  before: ['此序号之前（0 为最新）', '此序號之前（0 為最新）', 'Before sequence (0 for latest)', 'この連番より前（0 で最新）', '이 순번 이전 (최신은 0)'],
  stage: ['治理阶段', '治理階段', 'Governance stage', '統治段階', '거버넌스 단계'], digest: ['摘要', '摘要', 'Digest', 'ダイジェスト', '다이제스트'],
  role: ['岗位', '職位', 'Office', '役職', '직책'], proposal: ['提案摘要', '提案摘要', 'Proposal digest', '提案ダイジェスト', '제안 해시'],
  tech: ['技术审核', '技術審核', 'Technical review', '技術審査', '기술 검토'],
  projection: ['按输入模拟，不代表链上实况。', '按輸入模擬，不代表鏈上實況。', 'Projection from supplied observations, not measured state.', '入力値による推定であり実測値ではありません。', '입력값에 따른 예측이며 실제 상태가 아닙니다.'],
  conversation: ['地块留言并非正式建议或回应。', '地塊留言並非正式建議或回應。', 'Plot messages are not formal proposals or responses.', '区画のメッセージは正式な提案や回答ではありません。', '토지 메시지는 공식 제안이나 답변이 아닙니다.'],
  reset: ['清除筛选', '清除篩選', 'Clear filters', '絞り込み解除', '필터 초기화'],
} as const
export type ExplorerLabel = keyof typeof labels
export const copy = (locale: Locale) => (key: ExplorerLabel) => labels[key][column[locale]]
export function fieldName(locale: Locale, name: string) {
  const t = copy(locale)
  if (/^c[0-3]$/.test(name)) return `${t('corner')} ${Number(name[1]) + 1}`
  if (name === 'subject') return t('token')
  if (name === 'who') return t('wallet')
  return Object.hasOwn(labels, name) ? t(name as ExplorerLabel) : name
}
