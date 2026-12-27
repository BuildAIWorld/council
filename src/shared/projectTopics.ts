import type { Locale } from './i18n'

type Topic = [title: string, rule: string]
type Group = [Topic, Topic, Topic]

export const topics: Record<Locale, [Group, Group, Group, Group, Group, Group]> = {
  'zh-Hans': [
    [
      ['网络与部署', '先核对网络、世界地址、程序绑定和协议版本，区分开发环境与正式环境。'],
      ['最终确认区块', '同一份概览使用同一最终块的快照。程序区块与原生区块分别计时。'],
      ['近期公示', '按对应链上的截止块判断剩余时间。公示结束后仍需核实执行结果。'],
    ],
    [
      ['创始记录', '创始地址保留在历史记录中。查询现任人员时以当前授权为准。'],
      ['现任与兼任', 'G1、技术审核和财务控制分别核验。同一钱包可以承担多项职责。'],
      ['岗位交接', '逐岗核对继任人、岗位代次、公示期限和执行结果。交接不转移钱包密钥。'],
    ],
    [
      ['提案原文与差异', '按决议编号核对目标程序、变更前后的规则和代码摘要。'],
      ['技术审核与治理批准', '两项批准分别记录。即使签名地址相同，也要分别核对授权。'],
      ['公示与生效', '核对截止块和执行回执，再到目标账本确认实际生效的版本。'],
    ],
    [
      ['收款账户与预留', '分别核对收款账户 P 的余额、预留和可用金额。账户余额不能直接当作利润。'],
      ['业务到账与结算', '按来源比对合约已发、实际到账和待结算款项。来源不明的转入单列。'],
      ['退款与锁存', '退款、锁存和项目可用资金分开记录。锁存不代表已经销毁。'],
    ],
    [
      ['居民登记', '按永久居民记录计数。转移居民不会增加登记人数，也不能据此推算在线人数。'],
      ['土地容量', '初始区域、当前开放容量和最终上限分别统计。探索比例需要注明分母。'],
      ['分片与探索轮次', '按分片定位地块，再核对坐标、探索轮次和揭晓结果。游戏内办理探索与购买。'],
    ],
    [
      ['建议原文', '每份回应都指向具体建议版本。后续修改保留原文与历史引用。'],
      ['回应与理由', '核实回应人当时的资格，再查看采纳、延后或不采纳的理由。延后需说明复议条件。'],
      ['排期与交付', '采纳后另查工作项、发布版本和验收证据。涉及规则变更时还需核对正式决议。'],
    ],
  ],
  'zh-Hant': [
    [
      ['網路與部署', '先核對網路、世界地址、程式綁定和協定版本，區分開發與正式環境。'],
      ['最終確認區塊', '概覽採用同一最終區塊的快照。程式區塊與原生區塊分別計時。'],
      ['近期公告', '依對應鏈上的截止區塊判斷剩餘時間。公告結束後仍須核實執行結果。'],
    ],
    [
      ['創始紀錄', '創始地址保留在歷史紀錄中。現任人員以目前授權為準。'],
      ['現任與兼任', 'G1、技術審核與財務控制分別核驗。同一錢包可以兼任多項職務。'],
      ['職務交接', '逐項核對繼任人、職務代次、公告期限和執行結果。交接不轉移錢包金鑰。'],
    ],
    [
      ['提案原文與差異', '依決議編號核對目標程式、變更前後的規則和程式碼摘要。'],
      ['技術審核與治理核准', '兩項核准分別記錄。即使簽署地址相同，也須分別核對授權。'],
      ['公告與生效', '核對截止區塊和執行回執，再到目標帳本確認實際生效版本。'],
    ],
    [
      ['收款帳戶與預留', '分別核對收款帳戶 P 的餘額、預留和可用金額。帳戶餘額不能直接當作利潤。'],
      ['業務入帳與結算', '依來源比對合約已發、實際入帳和待結算款項。來源不明的轉入單列。'],
      ['退款與鎖存', '退款、鎖存和專案可用資金分開記錄。鎖存不代表已經銷毀。'],
    ],
    [
      ['居民登記', '依永久居民紀錄計數。轉移居民不增加登記人數，也無法推算線上人數。'],
      ['土地容量', '初始區域、目前開放容量和最終上限分別統計。探索比例須註明分母。'],
      ['分片與探索輪次', '依分片定位地塊，再核對座標、探索輪次和揭曉結果。探索和購買請回遊戲辦理。'],
    ],
    [
      ['建議原文', '每份回應都指向特定建議版本。後續修改保留原文與歷史引用。'],
      ['回應與理由', '先核實回應人當時的資格，再查看採納、延後或不採納的理由及複議條件。'],
      ['排期與交付', '採納後另查工作項目、發布版本和驗收證據。規則變更還須核對正式決議。'],
    ],
  ],
  en: [
    [
      ['Deployment', 'Check the network, world address, program bindings and protocol version to distinguish development from production.'],
      ['Finalized block', 'All readings share one finalized snapshot. Gear and native block heights measure separate deadlines.'],
      ['Recent notices', 'Check the deadline on the relevant chain. When the notice period ends, verify execution separately.'],
    ],
    [
      ['Founding record', 'The founding address stays in the historical record. Current authority comes from active appointments.'],
      ['Current appointments', 'Check G1, technical review and financial control separately. One wallet can hold several roles.'],
      ['Handovers', 'Check the successor, term, notice period and execution for each role. Wallet keys stay with their owners.'],
    ],
    [
      ['Proposed changes', 'Use the decision ID to compare the old and proposed rules, target program and code digest.'],
      ['Approval records', 'Verify both approvals independently, even when the same address signed both.'],
      ['Effective version', 'Check the deadline and execution receipt, then confirm the active version on the target ledger.'],
    ],
    [
      ['Account and reserves', 'Check the balance, reserves and available funds of account P separately. Profit also depends on costs.'],
      ['Receipts and settlement', 'Compare amounts sent, received and pending by source. Keep unidentified transfers separate.'],
      ['Refunds and locked funds', 'Separate refunds and locked funds from spendable funds. A lock alone does not prove a burn.'],
    ],
    [
      ['Resident registrations', 'Each permanent record counts once, even after transfer. This count cannot establish how many people are online.'],
      ['Land capacity', 'Compare the starting area, current capacity and final limit. Check which figure the exploration percentage uses.'],
      ['Exploration rounds', 'Locate a plot by region and check its coordinates, round and reveal result. Explore or buy in the game.'],
    ],
    [
      ['Original suggestion', 'Each response references a specific version. Edits preserve the original text and earlier references.'],
      ['Reasons for decisions', 'Check the authority of the responder at signing and the reasons for acceptance, deferral or rejection. Check when deferred items can return.'],
      ['Schedule and delivery', 'Follow accepted suggestions to a work item, release and acceptance record. Rule changes also require a formal decision.'],
    ],
  ],
  ja: [
    [
      ['ネットワークとデプロイ', 'ネットワーク、ワールドのアドレス、プログラムの紐付け、プロトコルの版を照合して開発環境と本番を区別します。'],
      ['確定ブロック', '概要は同じ確定ブロックを参照します。Gear とネイティブのブロック高は別々に扱います。'],
      ['最近の公告', '該当するチェーンの期限ブロックを確認します。公告終了後に実行結果も確認してください。'],
    ],
    [
      ['創設記録', '創設者のアドレスは履歴に残ります。現在の権限は有効な任命に基づきます。'],
      ['現職と兼任', 'G1、技術審査、財務管理を個別に確認します。ひとつのウォレットで兼任できます。'],
      ['引き継ぎ', '役職ごとに後任、世代、公告期間、実行結果を確認します。秘密鍵は引き渡しません。'],
    ],
    [
      ['議案の原文と変更点', '決議番号から対象プログラム、変更前後の規則、コードのハッシュを照合します。'],
      ['技術審査とガバナンス承認', '署名者が同じでも、それぞれの承認を個別に確認します。'],
      ['公告と発効', '期限と実行記録を確認し、対象台帳で有効な版を照合します。'],
    ],
    [
      ['受取口座と引当額', '口座 P の残高、引当額、利用可能額を区別します。利益には費用の確認も必要です。'],
      ['入金と精算', '送金額、入金額、未精算額を出所別に照合します。出所不明の入金は別に扱います。'],
      ['返金とロック', '返金額とロック額を利用可能額から分けます。ロックだけでは焼却を証明できません。'],
    ],
    [
      ['住民登録', '恒久的な登録を数えます。譲渡で件数は増えず、オンライン人数も推定できません。'],
      ['土地の容量', '初期範囲、現在の公開範囲、最終上限を分けて、探索率の分母を確認します。'],
      ['地域と探索ラウンド', '地域から区画を探し、座標、探索ラウンド、公開結果を照合します。探索と購入はゲーム内で行います。'],
    ],
    [
      ['提案の原文', '回答は特定の版を参照します。編集後も原文と過去の参照が残ります。'],
      ['回答と理由', '署名時の回答権限、採用・延期・不採用の理由、再審議の条件を確認します。'],
      ['予定と提供状況', '採用後に作業項目、リリース、検収記録を追跡します。規則変更には正式な決議も必要です。'],
    ],
  ],
  ko: [
    [
      ['네트워크와 배포', '네트워크, 월드 주소, 프로그램 연결과 프로토콜 버전을 확인해 개발 환경과 운영 환경을 구분합니다.'],
      ['최종 확정 블록', '개요는 같은 확정 블록을 참조합니다. Gear와 네이티브 블록 높이는 따로 계산합니다.'],
      ['최근 공고', '해당 체인의 마감 블록을 확인합니다. 공고 기간이 끝난 뒤 실행 결과도 확인하세요.'],
    ],
    [
      ['설립 기록', '설립 주소는 기록에 남습니다. 현재 권한은 유효한 임명에 따릅니다.'],
      ['현직과 겸직', 'G1, 기술 검토, 재정 관리를 따로 확인합니다. 하나의 지갑으로 여러 직책을 맡을 수 있습니다.'],
      ['인수인계', '직책별로 후임자, 세대, 공고 기간과 실행 결과를 확인합니다. 지갑 키는 넘기지 않습니다.'],
    ],
    [
      ['안건 원문과 변경점', '의결 번호로 대상 프로그램, 변경 전후 규칙과 코드 해시를 확인합니다.'],
      ['기술 검토와 거버넌스 승인', '서명 주소가 같아도 두 승인을 각각 확인합니다.'],
      ['공고와 발효', '마감 블록과 실행 기록을 확인한 뒤 대상 원장에서 적용된 버전을 확인합니다.'],
    ],
    [
      ['수취 계좌와 예비금', '계좌 P의 잔액, 예비금과 사용 가능 금액을 구분합니다. 수익을 계산하려면 비용도 확인해야 합니다.'],
      ['입금과 정산', '출처별로 송금액, 입금액과 미정산액을 대조합니다. 출처가 불명확한 입금은 따로 둡니다.'],
      ['환불과 잠금', '환불액과 잠긴 금액을 가용 자금과 구분합니다. 잠금만으로 소각을 입증할 수 없습니다.'],
    ],
    [
      ['주민 등록', '영구 등록 기록을 집계합니다. 양도 시 중복 집계하지 않으며 접속자 수를 추정할 수 없습니다.'],
      ['토지 규모', '초기 구역, 현재 개방 규모와 최종 한도를 구분하고 탐험 비율의 분모를 확인합니다.'],
      ['지역과 탐험 회차', '지역별로 토지를 찾아 좌표, 탐험 회차와 공개 결과를 확인합니다. 탐험과 구매는 게임에서 진행합니다.'],
    ],
    [
      ['제안 원문', '답변은 제안의 특정 버전을 참조합니다. 수정 후에도 원문과 이전 참조가 남습니다.'],
      ['답변과 이유', '서명 당시의 답변 권한과 채택, 연기 또는 거절 사유를 확인합니다. 연기 시 재검토 조건도 확인합니다.'],
      ['일정과 제공 현황', '채택 후 작업 항목, 출시 버전과 검수 기록을 추적합니다. 규칙 변경에는 공식 의결도 필요합니다.'],
    ],
  ],
}
