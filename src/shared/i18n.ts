export const languages = {
  'zh-Hans': ['🇨🇳', '简体中文'],
  'zh-Hant': ['🇹🇼', '繁體中文'],
  ja: ['🇯🇵', '日本語'],
  en: ['🇺🇸', 'English'],
  ko: ['🇰🇷', '한국어'],
} as const

export type Locale = keyof typeof languages
export type Preference = Locale | 'auto'

export function preference(value: string | null): Preference {
  return value && Object.hasOwn(languages, value) ? value as Locale : 'auto'
}

export function resolveLocale(choice: Preference, tags: readonly string[]): Locale {
  if (choice !== 'auto') return choice
  for (const tag of tags) {
    try {
      const locale = new Intl.Locale(tag.replaceAll('_', '-'))
      const { language } = locale
      if (language === 'zh') return locale.maximize().script === 'Hant' ? 'zh-Hant' : 'zh-Hans'
      if (language === 'ja' || language === 'en' || language === 'ko') return language
    } catch {
      // Try the next preferred language when a browser returns a malformed tag.
    }
  }
  return 'en'
}

type Section = [name: string, notice: string]
type Hall = { name: string; enter: string; description: string }
export type Copy = {
  wallet: string
  walletNotice: string
  loading: string
  preparing: string
  skip: string
  pause: string
  play: string
  language: string
  auto: string
  navigation: string
  sections: string
  home: string
  status: string
  title: string
  tagline: string
  game: string
  preview: string
  gameUnavailable: string
  missing: string
  back: string
  footer: string
  forum: Hall & { sections: [Section, Section, Section] }
  project: Hall & { related: string; sections: [Section, Section, Section, Section, Section, Section] }
}

export const messages: Record<Locale, Copy> = {
  'zh-Hans': {
    wallet: '钱包', walletNotice: '钱包连接尚未开放。无需登录即可浏览两个议事厅。',
    loading: '正在载入世界', preparing: '正在准备三维场景', skip: '跳过动画',
    pause: '暂停场景动画', play: '播放场景动画',
    language: '语言', auto: '跟随浏览器', navigation: '主导航', sections: '栏目',
    home: '首页', status: '未连接世界', title: '我们的世界议事厅',
    preview: '预览 AI 世界地图',
    game: '进入 My AI World 玩游戏', gameUnavailable: '游戏地址尚未配置',
    tagline: '从社区建议到项目决议，公开追踪每一步。',
    missing: '找不到此页面', back: '返回首页', footer: '开发预览 — 无需连接钱包',
    forum: {
      name: '公众议事厅', enter: '进入公众议事厅',
      description: '浏览社区建议，了解项目回应，跟踪建议从采纳到交付的进度。',
      sections: [
        ['社区建议', '建议发布渠道尚未确定，暂时无法浏览或提交建议。'],
        ['项目回应', '正式回应的授权规则尚未确定，暂时无法核查回应记录。'],
        ['开发进度', '建议还未关联开发计划、发布版本与验收记录。'],
      ],
    },
    project: {
      related: '关联栏目',
      name: '项目议事厅', enter: '进入项目议事厅',
      description: '查看世界运行情况，核对项目岗位、治理决议与资金去向。',
      sections: [
        ['世界概览', '尚未连接世界，暂时无法核对部署版本、最终区块、居民数和探索进度。'],
        ['岗位与交接', '尚未读取创始记录、现任岗位与交接公示。历史创始人身份不会自动授予现任权限。'],
        ['提案与规则', '尚未读取提案、技术审核与治理批准记录。决议是否生效还需核对目标账本。'],
        ['项目财务', '尚未核对收款账户、余额和预留。项目已发金额与实际到账需分别核实。'],
        ['居民与土地', '世界尚未连接，暂时无法查看居民登记、土地容量和分片地图。'],
        ['公开回应', '建议发布渠道和正式回应资格尚未确定，暂时无法核验项目回应。'],
      ],
    },
  },
  'zh-Hant': {
    wallet: '錢包', walletNotice: '錢包連線尚未開放。無需登入即可瀏覽兩個議事廳。',
    loading: '正在載入世界', preparing: '正在準備 3D 場景', skip: '略過動畫',
    pause: '暫停場景動畫', play: '播放場景動畫',
    language: '語言', auto: '跟隨瀏覽器', navigation: '主選單', sections: '分頁',
    home: '首頁', status: '尚未連線至世界', title: '我們的世界議事廳',
    preview: '預覽 AI 世界地圖',
    game: '進入 My AI World 玩遊戲', gameUnavailable: '遊戲網址尚未設定',
    tagline: '從社群建議到專案決議，公開追蹤每一步。',
    missing: '找不到此頁面', back: '返回首頁', footer: '開發預覽 — 無需連接錢包',
    forum: {
      name: '公眾議事廳', enter: '進入公眾議事廳',
      description: '瀏覽社群建議，查看專案回應，追蹤建議從採納到交付的進度。',
      sections: [
        ['社群建議', '建議的發布管道尚未確定，暫時無法瀏覽或提交建議。'],
        ['專案回應', '正式回應的授權規則尚未確定，暫時無法查核回應紀錄。'],
        ['開發進度', '建議尚未連結至開發計畫、發布版本與驗收紀錄。'],
      ],
    },
    project: {
      related: '關聯欄目',
      name: '專案議事廳', enter: '進入專案議事廳',
      description: '查看世界運作情形，核對專案職務、治理決議與資金流向。',
      sections: [
        ['世界概覽', '尚未連線至世界，暫時無法核對部署版本、最終確認區塊、居民數與探索進度。'],
        ['職務與交接', '尚未讀取創始紀錄、現任職務與交接公告。創始人身分不會自動授予現任權限。'],
        ['提案與規則', '尚未讀取提案、技術審核與治理核准紀錄。決議是否生效仍須核對目標帳本。'],
        ['專案財務', '尚未核對收款帳戶、餘額與預留款。專案已發送的金額和實際入帳金額須分別查核。'],
        ['居民與土地', '尚未連線至世界，無法查看居民登記、土地容量和分片地圖。'],
        ['公開回應', '建議發布管道和正式回應資格尚未確定，暫時無法核驗專案回應。'],
      ],
    },
  },
  ja: {
    wallet: 'ウォレット', walletNotice: 'ウォレット接続は準備中です。どちらの議事堂もログインせずに閲覧できます。',
    loading: '世界を読み込んでいます', preparing: '3D シーンを準備しています', skip: '演出をスキップ',
    pause: 'アニメーションを一時停止', play: 'アニメーションを再生',
    language: '言語', auto: 'ブラウザの言語を使う', navigation: 'メインナビゲーション', sections: 'セクション',
    home: 'ホーム', status: 'ワールド未接続', title: '私たちの世界議事堂',
    preview: '世界地図をプレビュー',
    game: 'My AI World で遊ぶ', gameUnavailable: 'ゲームのURLは未設定です',
    tagline: 'コミュニティの提案が決議に至るまでの経緯を公開します。',
    missing: 'ページが見つかりません', back: 'ホームに戻る', footer: '開発プレビュー — ウォレット接続不要',
    forum: {
      name: '公開フォーラム', enter: '公開フォーラムへ',
      description: 'コミュニティの提案と回答を閲覧し、採用からリリースまでの進捗を確認できます。',
      sections: [
        ['みんなの提案', '公開方法が未定のため、現在は提案の閲覧や投稿ができません。'],
        ['公式回答', '公式回答の権限に関するルールが未定のため、回答履歴を確認できません。'],
        ['開発状況', '開発計画、リリース、検収記録はまだ提案に紐付けられていません。'],
      ],
    },
    project: {
      related: '関連項目',
      name: 'プロジェクト評議会', enter: '評議会へ',
      description: 'ワールドの運営状況、担当者、決議内容、資金の流れを確認できます。',
      sections: [
        ['ワールド概要', 'ワールドに未接続のため、デプロイ済みのバージョン、確定ブロック、住民数、探索状況を確認できません。'],
        ['役職と引き継ぎ', '創設記録、現任者、引き継ぎの公告は未取得です。創設者に現在の権限が自動で付与されることはありません。'],
        ['議案と規則', '議案、技術審査、承認の記録は未取得です。決議の発効は対象の台帳で確認する必要があります。'],
        ['プロジェクト財務', '受取口座、残高、引当額は未確認です。送金額と実際の入金額は個別に照合します。'],
        ['住民と土地', 'ワールドに未接続のため、住民登録、土地の容量、区画地図は確認できません。'],
        ['公式回答', '提案の公開方法と回答権限が未定のため、公式回答は確認できません。'],
      ],
    },
  },
  en: {
    wallet: 'Wallet', walletNotice: 'Wallet connections are not available yet. Both halls are open without signing in.',
    loading: 'Loading the world', preparing: 'Preparing the 3D scene', skip: 'Skip intro',
    pause: 'Pause animation', play: 'Play animation',
    language: 'Language', auto: 'Use browser language', navigation: 'Main navigation', sections: 'Sections',
    home: 'Home', status: 'No world connected', title: 'Our World Council',
    preview: 'Preview world map',
    game: 'Play My AI World', gameUnavailable: 'Game link unavailable',
    tagline: 'Follow community suggestions from discussion to decision.',
    missing: 'Page not found', back: 'Back to home', footer: 'Developer preview — No wallet required',
    forum: {
      name: 'Public Forum', enter: 'Enter Public Forum',
      description: 'Browse community suggestions, read responses and follow accepted ideas through delivery.',
      sections: [
        ['Community suggestions', 'Browsing and submitting suggestions will be available once a publishing channel is chosen.'],
        ['Project responses', 'Response records are unavailable until the project defines who can issue an official response.'],
        ['Development progress', 'Suggestions have yet to be linked to development plans, releases and acceptance records.'],
      ],
    },
    project: {
      related: 'Related sections',
      name: 'Project Council', enter: 'Enter Project Council',
      description: 'Check world activity, review project roles and decisions, and trace how funds are used.',
      sections: [
        ['World overview', 'Connect to a world to verify its deployed version, finalized block, resident count and exploration progress.'],
        ['Roles and handovers', 'Founding records, current roles and handover notices are unavailable. Founder status alone grants no current permissions.'],
        ['Proposals and rules', 'Proposals, technical reviews and approvals have yet to load. The target ledger must confirm whether a decision took effect.'],
        ['Project finances', 'The receiving account, balance and reserves are unverified. Amounts sent and amounts received require separate checks.'],
        ['Residents and land', 'Resident records, land capacity and regional maps require a connected world.'],
        ['Public responses', 'The publication channel and authority to respond are still undecided. Official responses cannot yet be verified.'],
      ],
    },
  },
  ko: {
    wallet: '지갑', walletNotice: '지갑 연결 기능을 준비 중입니다. 로그인 없이 두 곳 모두 둘러볼 수 있습니다.',
    loading: '세계를 불러오는 중', preparing: '3D 장면을 준비하는 중', skip: '인트로 건너뛰기',
    pause: '애니메이션 일시 정지', play: '애니메이션 재생',
    language: '언어', auto: '브라우저 언어 사용', navigation: '기본 메뉴', sections: '섹션',
    home: '홈', status: '월드 연결 안 됨', title: '우리의 세계 의회',
    preview: '세계 지도 미리보기',
    game: 'My AI World 게임 시작', gameUnavailable: '게임 주소가 설정되지 않았습니다',
    tagline: '커뮤니티 제안부터 프로젝트 의결까지 전 과정을 확인하세요.',
    missing: '페이지를 찾을 수 없습니다', back: '홈으로 돌아가기', footer: '개발 미리보기 — 지갑 연결 불필요',
    forum: {
      name: '공개 토론장', enter: '공개 토론장 열기',
      description: '커뮤니티 제안과 프로젝트의 답변을 살펴보고 채택된 제안이 실제로 반영되기까지의 과정을 확인하세요.',
      sections: [
        ['커뮤니티 제안', '게시 채널이 정해지지 않아 아직 제안을 열람하거나 제출할 수 없습니다.'],
        ['프로젝트 답변', '공식 답변 권한에 관한 규칙이 정해지지 않아 답변 기록을 확인할 수 없습니다.'],
        ['개발 현황', '제안에 개발 계획, 출시 버전 및 검수 기록이 아직 연결되지 않았습니다.'],
      ],
    },
    project: {
      related: '관련 항목',
      name: '프로젝트 의회', enter: '프로젝트 의회 열기',
      description: '월드 운영 현황과 프로젝트의 직책, 의결 사항, 자금 흐름을 확인하세요.',
      sections: [
        ['월드 개요', '월드에 연결되지 않아 배포 버전, 최종 확정 블록, 주민 수 및 탐험 진행률을 확인할 수 없습니다.'],
        ['직책과 인수인계', '설립 기록, 현직자 및 인수인계 공지를 아직 불러오지 않았습니다. 설립자 자격만으로 현재 권한이 부여되지는 않습니다.'],
        ['안건과 규칙', '안건, 기술 검토 및 승인 기록을 아직 불러오지 않았습니다. 의결의 효력은 대상 원장에서 확인해야 합니다.'],
        ['프로젝트 재정', '수취 계좌, 잔액 및 예비금은 아직 확인되지 않았습니다. 송금액과 실제 입금액은 별도로 확인해야 합니다.'],
        ['주민과 토지', '월드에 연결되지 않아 주민 등록, 토지 규모 및 구역 지도를 볼 수 없습니다.'],
        ['공식 답변', '제안 공개 경로와 답변 권한이 정해지지 않아 공식 답변을 확인할 수 없습니다.'],
      ],
    },
  },
}
