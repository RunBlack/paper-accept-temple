import type { IncenseTier, LadderSide, Shrine } from '../types';

export const REALMS = [
  { id: 'r1', label: '1-8重', range: [1, 8] as const },
  { id: 'r2', label: '9-16重', range: [9, 16] as const },
  { id: 'r3', label: '17-25重', range: [17, 25] as const },
  { id: 'r4', label: '26-30重', range: [26, 30] as const },
  { id: 'r5', label: '31-33重', range: [31, 33] as const },
];

interface RawVenue {
  id: string;
  name: string;
  badge: string;
  deity: string;
  blessing: string;
  baseIncense: number;
  nextDeadline?: string;
  deadlineLabel?: string;
}

function getRealmLabel(tier: number, ladder: LadderSide, totalTiers: number): string {
  if (ladder === 'conference') {
    if (tier === 1) return '顶会 · CCF-C 初试总殿';
    if (tier <= 12) return '顶会 · CCF-B 精锐天';
    if (tier <= 26) return '顶会 · CCF-A 诸神天';
    if (tier <= 32) return '顶会 · AI/CV 巅峰天';
    return '顶会 · 凌霄金榜极境';
  }
  const ratio = tier / totalTiers;
  if (ratio <= 0.25) return '期刊 · 热门口碑天';
  if (ratio <= 0.6) return '期刊 · 中科院一区 Top 天';
  if (ratio <= 0.9) return '期刊 · CCF-A 顶刊天';
  return '期刊 · 凌霄 CNS 珠峰天';
}

function buildLadder(ladder: LadderSide, rawList: RawVenue[]): Shrine[] {
  const total = rawList.length;
  return rawList.map((item, idx) => {
    const tier = idx + 1;
    return {
      id: item.id,
      ladder,
      tier,
      realm: getRealmLabel(tier, ladder, total),
      name: item.name,
      title: `第${tier}重 · ${item.name}`,
      category:
        tier === total
          ? 'apex'
          : ladder === 'journal'
            ? 'journal'
            : tier >= 13
              ? 'ai-conf'
              : 'conf-b',
      badge: item.badge,
      deity: item.deity,
      blessing: item.blessing,
      nextDeadline: item.nextDeadline,
      deadlineLabel: item.deadlineLabel ?? (ladder === 'conference' ? '按届截稿 · 随投随拜' : '常年投稿 · 速审快录'),
      baseIncense: item.baseIncense,
      accentColor: ladder === 'conference' ? '#ffe082' : '#ffd580',
    };
  });
}

// ============================================================
// 左边：顶会三十三重天梯（纯 CCF-B / CCF-A + 第 33 重凌霄金榜）
// ============================================================
const CONFERENCE_RAW: RawVenue[] = [
  // 1 重天：CCF-C 会议总殿（稳扎稳打第一关）
  { id: 'conf-c-hall', name: 'CCF-C 综合护法殿', badge: 'CCF-C · 全部 C 会总殿', deity: '初试锋芒护法星君', blessing: '保佑 ICIP / BMVC / ACCV / ICPR / ICONIP 等全部 CCF-C 会议稳稳录用，迈出顶会飞升第一步！', baseIncense: 14280 },

  // 2 ~ 12 重天：CCF-B 精锐顶会
  { id: 'conf-icme', name: 'ICME', badge: 'CCF-B · 多媒体', deity: '影音妙法星君', blessing: '保佑多媒体实验亮眼，审稿一路绿灯直通 Oral', baseIncense: 7420 },
  { id: 'conf-icdm', name: 'ICDM / SDM', badge: 'CCF-B · 数据挖掘', deity: '掘金百炼真君', blessing: '保佑跨过严苛录用率，Regular Paper 稳稳拿下', baseIncense: 7850 },
  { id: 'conf-ecml', name: 'ECML-PKDD', badge: 'CCF-B · 机器学习', deity: '欧陆悟道星君', blessing: '保佑理论与实验并重，审稿意见温和有礼', baseIncense: 6540 },
  { id: 'conf-icassp', name: 'ICASSP', badge: 'CCF-B · 语音信号', deity: '妙音清耳尊者', blessing: '保佑语音清晰、频谱纯净、实验指标稳稳上岸', baseIncense: 8420 },
  { id: 'conf-coling', name: 'COLING', badge: 'CCF-B · NLP', deity: '文曲词章星君', blessing: '保佑语言分析鞭辟入里，主会稳稳录用', baseIncense: 7910 },
  { id: 'conf-cikm', name: 'CIKM', badge: 'CCF-B · 信息知识', deity: '数海探珠尊者', blessing: '保佑推荐与检索实验扎实，Full Paper 全绿通过', baseIncense: 8640 },
  { id: 'conf-wsdm', name: 'WSDM', badge: 'CCF-B · Web 挖掘', deity: '万维寻道星君', blessing: '保佑大规模评测全面领先，一击即中', baseIncense: 7510 },
  { id: 'conf-miccai', name: 'MICCAI', badge: 'CCF-B · 医学影像', deity: '杏林明瞳尊者', blessing: '保佑医学分割与诊断指标惊艳，Early Accept 直通！', baseIncense: 11240 },
  { id: 'conf-icra', name: 'ICRA', badge: 'CCF-B · 机器人旗舰', deity: '天工开物大圣', blessing: '保佑真机 Demo 不炸机、Sim2Real 丝滑迁移', baseIncense: 10920 },
  { id: 'conf-emnlp', name: 'EMNLP', badge: 'CCF-B · NLP 顶会', deity: '实证妙语尊者', blessing: '保佑 ARR 评分全绿，直通 Main Conference 不落 Findings', baseIncense: 13840 },
  { id: 'conf-eccv', name: 'ECCV', badge: 'CCF-B · CV 三大', deity: '欧陆慧眼明王', blessing: '保佑两年一遇稳中主会，Oral 与 Poster 皆有斩获', baseIncense: 15480 },

  // 13 ~ 32 重天：CCF-A 顶级会议诸神殿
  { id: 'conf-acmmm', name: 'ACM MM', badge: 'CCF-A · 多媒体', deity: '万象霓裳尊者', blessing: '保佑多模态融合天衣无缝，顺利登顶 CCF-A', baseIncense: 12960 },
  { id: 'conf-ijcai', name: 'IJCAI', badge: 'CCF-A · AI', deity: '博智通玄真君', blessing: '保佑跨过初筛 Summary Reject，高分直达录用', baseIncense: 13350 },
  { id: 'conf-aaai', name: 'AAAI', badge: 'CCF-A · AI', deity: '启明智光星君', blessing: '保佑 Phase 1 稳过、Phase 2 高分直出主会 Oral', baseIncense: 16420 },
  { id: 'conf-sigir', name: 'SIGIR', badge: 'CCF-A · 信息检索', deity: '千里寻踪星君', blessing: '保佑 Recall@10 遥遥领先，NDCG 稳居榜首', baseIncense: 9920 },
  { id: 'conf-www', name: 'WWW (WebConf)', badge: 'CCF-A · Web', deity: '天罗地网真君', blessing: '保佑图神经网络与 Web 挖掘指标全面暴涨', baseIncense: 10640 },
  { id: 'conf-kdd', name: 'KDD', badge: 'CCF-A · 数据挖掘', deity: '点石成金财神', blessing: '保佑大规模实验滴水不漏，Research / ADS 皆中', baseIncense: 12780 },
  { id: 'conf-sigmod', name: 'SIGMOD', badge: 'CCF-A · 数据库', deity: '玉册藏经尊者', blessing: '保佑查询引擎极速如风，系统评测全线碾压', baseIncense: 9150 },
  { id: 'conf-vldb', name: 'VLDB', badge: 'CCF-A · 数据库', deity: '海量神库真君', blessing: '保佑 Revision 一次通过，顺利登顶数据库双雄', baseIncense: 9480 },
  { id: 'conf-sigcomm', name: 'SIGCOMM / NSDI', badge: 'CCF-A · 网络巅峰', deity: '千里传音天尊', blessing: '保佑网络吞吐拉满、延迟骤降，评审一致力荐', baseIncense: 10120 },
  { id: 'conf-mobicom', name: 'MobiCom / INFOCOM', badge: 'CCF-A · 移动网络', deity: '御风行云天王', blessing: '保佑无线感知与移动系统实验滴水不漏', baseIncense: 9630 },
  { id: 'conf-usenix', name: 'USENIX Security / NDSS', badge: 'CCF-A · 安全四大', deity: '玄甲伏魔护法', blessing: '保佑攻防验证扎实合规，安全四大顺遂录用', baseIncense: 9840 },
  { id: 'conf-sp-ccs', name: 'IEEE S&P / ACM CCS', badge: 'CCF-A · 安全四大', deity: '金钟铁布衫护法', blessing: '保佑安全分析无懈可击，大修翻盘直录', baseIncense: 10340 },
  { id: 'conf-osdi', name: 'OSDI / SOSP', badge: 'CCF-A · 系统巅峰', deity: '托塔系统天王', blessing: '保佑系统吞吐暴涨 10x，Artifact 徽章全拿', baseIncense: 11520 },
  { id: 'conf-siggraph', name: 'SIGGRAPH', badge: 'CCF-A · 图形学', deity: '光影造化天尊', blessing: '保佑渲染如真、3D 几何完美无瑕，直通 TOG 轨道', baseIncense: 12850 },
  { id: 'conf-iccv', name: 'ICCV', badge: 'CCF-A · CV 三大', deity: '紫微火眼尊者', blessing: '保佑定性对比惊艳四座，Oral 稳稳收入囊中', baseIncense: 16920 },
  { id: 'conf-acl', name: 'ACL', badge: 'CCF-A · NLP 巅峰', deity: '妙语连珠尊者', blessing: '保佑 ARR 高分直出主会，伦理审查一路绿灯', baseIncense: 17890, nextDeadline: '2027-02-15T23:59:00Z' },
  { id: 'conf-iclr', name: 'ICLR', badge: 'AI 三大 · OpenReview', deity: 'OpenReview 观音', blessing: '保佑开分 8/8/8/6，Rebuttal 期间审稿人秒回提分', baseIncense: 20310, nextDeadline: '2027-09-28T23:59:00Z' },
  { id: 'conf-icml', name: 'ICML', badge: 'CCF-A · AI 三大', deity: '泛化界限尊者', blessing: '保佑定理严谨、梯度不炸、审稿人全员大赞 Novelty', baseIncense: 18280, nextDeadline: '2027-01-30T23:59:00Z' },
  { id: 'conf-neurips', name: 'NeurIPS', badge: 'CCF-A · AI 三大', deity: '全局最优真君', blessing: '保佑理论证明滴水不漏，Checklist 全勾，稳中 Spotlight', baseIncense: 23409, nextDeadline: '2027-05-15T23:59:00Z' },
  { id: 'conf-cvpr', name: 'CVPR', badge: 'CCF-A · CV 旗舰', deity: '火眼金睛视觉祖师', blessing: '保佑定性对比碾压全场，FID 一降再降，高分直通 Oral', baseIncense: 25642, nextDeadline: '2027-11-14T23:59:00Z' },

  // 33 重天：凌霄金榜 · 顶会终极荣誉殿
  {
    id: 'conf-apex',
    name: '凌霄金榜 · Best Paper 殿',
    badge: '三十三重天 · 顶会极境',
    deity: '万会至尊金榜大帝',
    blessing: '登顶顶会三十三重天！保佑镇压一切 Reviewer #2，斩获 Oral / Best Paper / Test-of-Time，顺利毕业！',
    deadlineLabel: '所有顶会投稿人的终极飞升圣殿',
    baseIncense: 33333,
  },
];

// ============================================================
// 右边：热门期刊三十三重天梯（精选 33 座高热度主流期刊，无水刊）
// ============================================================
const JOURNAL_RAW: RawVenue[] = [
  { id: 'jour-urge', name: '长明催审专殿', badge: '全期刊催审护法', deity: '速审快录仙君', blessing: '专治 With Editor / Under Review 半年不动，保佑速速出结果！', baseIncense: 24180 },
  { id: 'jour-neurocomp', name: 'Neurocomputing', badge: 'SCI 二区 · 热门神经计算', deity: '灵枢计算星君', blessing: '保佑审稿流程顺畅，指标清晰直接录用', baseIncense: 8120 },
  { id: 'jour-prl', name: 'Pattern Recognition Letters', badge: 'SCI 二区 · 模式识别', deity: '简明慧眼星君', blessing: '保佑短小精悍的创新点一举打动审稿人！', baseIncense: 7340 },
  { id: 'jour-cviu', name: 'CVIU', badge: 'CCF-B · 计算机视觉', deity: '明目洞微尊者', blessing: '保佑视觉理解方法深入透彻，顺利录用！', baseIncense: 7860 },
  { id: 'jour-spl', name: 'IEEE SPL', badge: 'SCI 二区 · 信号快报', deity: '疾风传书仙官', blessing: '保佑四页快报神速审回，小修直接录用！', baseIncense: 8510 },
  { id: 'jour-kbs', name: 'KBS', badge: 'SCI 一区 Top · 知识系统', deity: '博闻强识尊者', blessing: '保佑方法论扎实，一审顺利返修录用', baseIncense: 9850 },
  { id: 'jour-eswa', name: 'ESWA', badge: 'SCI 一区 Top · 专家系统', deity: '百川汇智尊者', blessing: '保佑跨学科应用亮眼，编辑火速送审', baseIncense: 10420 },
  { id: 'jour-ins', name: 'Information Sciences', badge: 'SCI 一区 Top · 信息科学', deity: '文瀚天官', blessing: '保佑理论实验俱佳，顺利跻身中科院一区', baseIncense: 9690 },
  { id: 'jour-nn', name: 'Neural Networks', badge: 'SCI 一区 Top · 神经网络', deity: '灵网织梦仙师', blessing: '保佑网络架构优雅，审稿周期大大缩短', baseIncense: 10910 },
  { id: 'jour-pr', name: 'Pattern Recognition', badge: 'SCI 一区 Top · 模式识别', deity: '格物辨微真君', blessing: '保佑模式识别创新显著，一审三个月内报喜', baseIncense: 12230 },
  { id: 'jour-tcsvt', name: 'IEEE TCSVT', badge: 'SCI 一区 Top · 视频电路', deity: '流光视界尊者', blessing: '保佑视觉与视频算法大放异彩，顺利登顶一区 Top', baseIncense: 11450 },
  { id: 'jour-tmm', name: 'IEEE TMM', badge: 'SCI 一区 Top · 多媒体', deity: '霓裳影音仙君', blessing: '保佑跨模态生成与理解一骑绝尘，AE 慧眼识珠', baseIncense: 12680 },
  { id: 'jour-tgrs', name: 'IEEE TGRS', badge: 'SCI 一区 Top · 遥感', deity: '巡天望地真君', blessing: '保佑遥感解译精准无比，高分直录 Top 期刊', baseIncense: 9540 },
  { id: 'jour-tmi', name: 'IEEE TMI', badge: 'SCI 一区 Top · 医学影像', deity: '杏林明瞳尊者', blessing: '保佑医学影像分割重建精准救世，小修直录', baseIncense: 11890 },
  { id: 'jour-media', name: 'MedIA', badge: 'SCI 一区 Top · 医学顶刊', deity: '妙手回春仙师', blessing: '保佑临床验证无懈可击，登顶医学图像巅峰', baseIncense: 10760 },
  { id: 'jour-tnnls', name: 'IEEE TNNLS', badge: 'SCI 一区 Top · 神经学习', deity: '玄机演化真君', blessing: '保佑理论分析与实验双优，顶刊稳拿', baseIncense: 13450 },
  { id: 'jour-tcyb', name: 'IEEE TCYB', badge: 'SCI 一区 Top · 控制论', deity: '运筹帷幄星君', blessing: '保佑控制与智能算法稳如泰山，快速录用', baseIncense: 10540 },
  { id: 'jour-tifs', name: 'IEEE TIFS', badge: 'CCF-A · 信息安全顶刊', deity: '玄甲护法天尊', blessing: '保佑安全取证与隐私保护滴水不漏，直录 CCF-A 刊', baseIncense: 10180 },
  { id: 'jour-tdsc', name: 'IEEE TDSC', badge: 'CCF-A · 可信计算顶刊', deity: '金刚不坏尊者', blessing: '保佑系统可信度满分，顺利拿下安全顶级期刊', baseIncense: 9760 },
  { id: 'jour-tmc', name: 'IEEE TMC', badge: 'CCF-A · 移动计算顶刊', deity: '御风行云星君', blessing: '保佑移动感知与边缘计算实验亮眼，一举录用', baseIncense: 9620 },
  { id: 'jour-jsac', name: 'IEEE JSAC', badge: 'CCF-A · 通信旗舰顶刊', deity: '九霄传讯天尊', blessing: '保佑通信理论与仿真全线最优，喜提 JSAC', baseIncense: 10940 },
  { id: 'jour-tkde', name: 'IEEE TKDE', badge: 'CCF-A · 数据工程', deity: '海量藏经星君', blessing: '保佑知识图谱与数据工程扎实厚重，稳中 CCF-A 刊', baseIncense: 11680 },
  { id: 'jour-tosem', name: 'ACM TOSEM / IEEE TSE', badge: 'CCF-A · 软件工程双雄', deity: '铸剑工部天官', blessing: '保佑代码分析与实证研究完美无瑕，直录软工双雄', baseIncense: 10320 },
  { id: 'jour-tvcg', name: 'IEEE TVCG', badge: 'CCF-A · 可视化/VR', deity: '幻境造物尊者', blessing: '保佑三维可视化与图形渲染惊艳审稿人', baseIncense: 11210 },
  { id: 'jour-tog', name: 'ACM TOG', badge: 'CCF-A · 图形学巅峰', deity: '光影神笔天尊', blessing: '保佑图形学突破震动业界，荣登 TOG 殿堂', baseIncense: 12890 },
  { id: 'jour-tro', name: 'IEEE T-RO', badge: '机器人第一神刊', deity: '千机百变大圣', blessing: '保佑真机系统长期稳定，荣登机器人顶刊皇冠', baseIncense: 11430 },
  { id: 'jour-csur', name: 'ACM CSUR', badge: 'SCI 一区 · 综述神刊', deity: '万法归宗文曲星', blessing: '保佑重磅综述脉络清晰、高引破千，直录 CSUR！', baseIncense: 13260 },
  { id: 'jour-jmlr', name: 'JMLR', badge: 'CCF-A · 机器学习顶刊', deity: '大道至简真君', blessing: '保佑机器学习开源与理论流芳百世，直录 JMLR', baseIncense: 13950 },
  { id: 'jour-tip', name: 'IEEE TIP', badge: 'CCF-A · 图像处理顶刊', deity: '玉简丹青真君', blessing: '保佑图像生成与恢复效果拔群，一审顺遂录用', baseIncense: 16320 },
  { id: 'jour-ijcv', name: 'IJCV', badge: 'CCF-A · 视觉双璧顶刊', deity: '紫微慧眼仙君', blessing: '保佑计算机视觉深度长文口碑爆棚，速审快录', baseIncense: 15870 },
  { id: 'jour-tpami', name: 'IEEE TPAMI', badge: 'CCF-A · AI 顶刊皇冠', deity: '长明无极天尊', blessing: '专治漫长审稿！保佑 AE 慧眼识珠，一举斩获 TPAMI！', baseIncense: 23755 },
  { id: 'jour-nmi', name: 'Nature / Science 顶级子刊', badge: 'NMI / NC / Sci. Adv. / Sci. Rob.', deity: '格物致知天尊', blessing: '保佑秒过编辑初筛送审，荣登顶级旗舰子刊！', baseIncense: 19640 },
  {
    id: 'jour-cns',
    name: '太清珠峰 · CNS 正刊殿',
    badge: '三十三重天 · Nature / Science / Cell',
    deity: '太清道祖学术至尊',
    blessing: '登顶期刊三十三重天！保佑原创里程碑成果荣登 Nature / Science / Cell 封面，学术长青！',
    deadlineLabel: '全学科期刊最高珠峰圣殿',
    baseIncense: 33333,
  },
];

export const CONFERENCE_SHRINES: Shrine[] = buildLadder('conference', CONFERENCE_RAW);
export const JOURNAL_SHRINES: Shrine[] = buildLadder('journal', JOURNAL_RAW);

// ============================================================
// 镇寺双圣殿：毕业神殿 & 国自然神殿（凌驾双天梯之上的科研人生两大终极关口）
// ============================================================
export const SPECIAL_SHRINES: Shrine[] = [
  {
    id: 'special-grad',
    ladder: 'special',
    tier: 33,
    realm: '镇寺圣殿 · 学位圆满极境',
    name: '毕业神殿',
    title: '镇寺圣殿 · 毕业神殿',
    category: 'special',
    badge: '镇寺圣殿 · 查重/盲审/答辩全过',
    deity: '文曲学位护法天尊',
    blessing:
      '保佑学位大论文查重一次达标、双盲外审全优（AAA）、答辩委员会全票通过、导师爽快签字，零延毕顺顺利利拿双证！',
    deadlineLabel: '开题 · 查重 · 双盲外审 · 答辩授位 全程护佑',
    baseIncense: 38888,
    accentColor: '#ffe680',
  },
  {
    id: 'special-nsfc',
    ladder: 'special',
    tier: 33,
    realm: '镇寺圣殿 · 国自然金榜极境',
    name: '国自然神殿',
    title: '镇寺圣殿 · 国自然神殿',
    category: 'special',
    badge: '镇寺圣殿 · 青基/面上/优青/杰青/博后',
    deity: '紫微立项资助天官',
    blessing:
      '保佑国家自然科学基金（青基 C 类 / 面上 / 优青 B 类 / 杰青 A 类 / 重点 / 博后基金）函评全 A 强推上会，会评全票过关，科研经费稳稳落袋！',
    deadlineLabel: '3月交本子 · 5月函评 · 7月上会 · 8月放榜必中',
    baseIncense: 39999,
    accentColor: '#ffd966',
  },
];

export const SHRINES: Shrine[] = [
  ...SPECIAL_SHRINES,
  ...CONFERENCE_SHRINES,
  ...JOURNAL_SHRINES,
];

export const INCENSE_TIERS: IncenseTier[] = [
  {
    id: 'qing',
    name: '清香一柱',
    subtitle: '保佑编译无报错、实验不崩盘',
    merit: 10,
    durationSec: 20,
    color: '#d4ab68',
    glow: 'rgba(212, 171, 104, 0.5)',
  },
  {
    id: 'gao',
    name: '高香三柱',
    subtitle: '保佑 Borderline 翻盘、Rebuttal 逆天改命',
    merit: 33,
    durationSec: 35,
    color: '#f2c84b',
    glow: 'rgba(242, 200, 75, 0.7)',
  },
  {
    id: 'jin',
    name: '赛博金香',
    subtitle: '祈求 Oral / Spotlight / Direct Accept',
    merit: 88,
    durationSec: 50,
    color: '#ffe885',
    glow: 'rgba(255, 232, 133, 0.9)',
  },
];

export function getShrineWishes(shrine: Shrine): string[] {
  const n = shrine.name;
  const b = shrine.badge;

  if (shrine.id === 'special-grad') {
    return [
      '诚心参拜毕业神殿！求大论文双盲外审遇到神仙专家，全优（AAA）一次过，绝不延毕！',
      '保佑大论文查重率稳稳低于 3%，格式排版零瑕疵，导师一眼满意直接签字送审！',
      '求学位答辩当天思路清晰、对答如流，答辩委员会全票通过、一致推荐授予学位！',
      '愿小论文与大论文双双圆满达标，今年夏天准时拨穗穿学位服，顺利拿齐毕业证学位证！',
      '求盲审意见温和友善，无大改、无复审，外审分数高高飘红，安心入职心仪岗位！',
      '保佑实验数据与大论文第五章无缝衔接，致谢写完那一刻所有苦熬都化作坦途！',
    ];
  }

  if (shrine.id === 'special-nsfc') {
    return [
      '诚心敬奉国自然神殿！求今年基金本子遇到懂行伯乐，五位函评专家全给 A（优先资助）强推上会！',
      '保佑青年科学基金（C 类）一击必中，立项依据与关键科学问题直击评委心坎，8月放榜稳稳立项！',
      '求面上项目函评高分上会、会评专家鼎力相助全票过关，未来四年科研经费充沛无忧！',
      '愿本子的创新点、技术路线图与前期研究基础浑然天成，评审专家越看越欣赏，零负面意见！',
      '求博后基金 / 优青 / 杰青申报一路绿灯，形式审查零疏漏，金秋八月喜收国家自然科学基金立项通知书！',
      '保佑团队今年申报的国自然本子全员高中，粮草充足、安心攻关出大成果！',
    ];
  }

  if (shrine.id === 'jour-urge') {
    return [
      '求 AE 早日想起我的稿件，With Editor 速速变 Under Review！',
      'Under Review 已经四个月了，求催审顺遂，本周直接发来 Minor Revision！',
      '愿审稿人不要拖延症发作，速速提交正面审稿意见，早日录用！',
      '求主编大人慧眼识珠，跳过漫长等待，直接给出 Accept 喜报！',
      '保佑审稿状态今天一刷就变 Required Reviews Completed，好消息马上到！',
      '愿所有审稿人按时交稿、意见温和，让我今年稳稳拿录用函！',
    ];
  }

  if (shrine.id === 'conf-apex') {
    return [
      '登顶凌霄金榜！求今年主投顶会直通 Oral，冲击 Best Paper Award！',
      '愿镇压一切 Reviewer #2，三审全给 Strong Accept，顺利毕业发大财！',
      '求核心工作经得起时间检验，未来斩获 Test-of-Time Award！',
      '愿消融实验全线飘红、审稿人一致赞叹 Novelty，高光登顶！',
      '求 Rebuttal 一锤定音，AC 亲自下场力保，荣登顶会金榜！',
    ];
  }

  if (shrine.id === 'jour-cns' || shrine.id === 'jour-nmi') {
    return [
      `求 ${n} 编辑慧眼识珠，秒过初筛送审，绝不被 Desk Reject！`,
      `愿原创突破打动 ${n} 三位顶级审稿人，一审小修直通封面文章！`,
      `保佑 ${n} 补充实验一次成功，数据图表无懈可击，今年圆梦顶刊！`,
      `愿这篇倾注数年心血的工作在 ${n} 绽放光彩，顺利录用！`,
      `求 ${n} 审稿意见温和建设性，返修后主编直接挥笔 Accept！`,
    ];
  }

  if (shrine.ladder === 'conference') {
    const fieldLine = b.includes('CV') || b.includes('图形')
      ? `保佑 ${n} 定性可视化碾压全场，FID / PSNR 指标全线 SOTA！`
      : b.includes('NLP')
        ? `保佑 ${n} ARR 评分全绿，直通 Main Conference 不落 Findings！`
        : b.includes('系统') || b.includes('网络') || b.includes('数据库')
          ? `保佑 ${n} 系统吞吐暴涨 10x、尾延迟骤降，Artifact 徽章全拿！`
          : b.includes('安全')
            ? `保佑 ${n} 攻防实验严谨合规，评审全票认可直接录用！`
            : b.includes('机器人')
              ? `保佑 ${n} 真机 Demo 丝滑零炸机，视频展示惊艳审稿人！`
              : `保佑 ${n} 理论推导严谨、实验消融充分，审稿人全员大赞 Novelty！`;

    return [
      `诚心敬奉 ${n}，求三位审稿人手下留情，保佑直接 Accept 甚至 Oral！`,
      fieldLine,
      `求 ${n} 不遇奇葩 Reviewer #2，莫要让我补跑三个月的实验！`,
      `愿 ${n} 开分全绿，若遇 Borderline 求 Rebuttal 逆风翻盘、AC 慧眼捞上岸！`,
      `保佑赶 ${n} DDL 前显卡不 OOM、Loss 丝滑收敛、PDF 提交零失误！`,
      `求 ${n} 双盲护体、排版零瑕疵，放榜日喜提 Accept 通知！`,
      `愿这次投稿 ${n} 一投即中，少走弯路，顺顺利利拿奖学金/毕业！`,
      `求 ${n} 审稿人看懂我们的核心贡献，主动提分、力荐录用！`,
    ];
  }

  // Journal ladder tailored wishes
  return [
    `诚心敬奉 ${n}，求编辑火速送审，绝不卡在 With Editor！`,
    `愿 ${n} 一审三个月内返回好消息，Minor Revision 直接录用！`,
    `求 ${n} 审稿人慈悲为怀，意见温和好改，莫要无理拒稿！`,
    `保佑 ${n} 大修返修一击即中，二审审稿人全员满意，AE 挥笔 Accept！`,
    `愿这篇长文在 ${n} 顺利上岸，早日 Early Access 检索见刊！`,
    `求 ${n} 主编与 AE 慧眼识珠，认可本文扎实工作，稳稳录用！`,
    `保佑 ${n} 补充对比实验一次通过，Response Letter 写得无懈可击！`,
    `愿投稿 ${n} 全程顺遂，早日拿到录用通知，安心毕业/评职称！`,
  ];
}

export function getShrineKnockTexts(shrine: Shrine): {
  pool: string[];
  presets: string[];
} {
  const n = shrine.name;
  const b = shrine.badge;

  if (shrine.id === 'special-grad') {
    return {
      pool: [
        '盲审全优 AAA +1',
        '答辩全票通过',
        '绝不延毕 +1',
        '查重一次达标',
        '导师爽快签字',
        '双证稳稳到手',
        '顺利拨穗毕业',
        '功德 +1',
      ],
      presets: ['盲审全优 AAA', '答辩全票通过', '绝不延毕', '双证到手'],
    };
  }

  if (shrine.id === 'special-nsfc') {
    return {
      pool: [
        '国自然高中 +1',
        '函评全 A 上会',
        '青基一击必中',
        '面上顺利获批',
        '会评全票过关',
        '八月放榜立项',
        '科研经费落袋',
        '功德 +1',
      ],
      presets: ['国自然必中', '函评全 A 上会', '青基一击必中', '面上顺利获批'],
    };
  }

  if (shrine.id === 'jour-urge') {
    return {
      pool: ['With Editor 秒送审', '催审大吉 +1', 'RRC 马上出', '审稿人速交稿', 'Under Review 变 Accept', '功德 +1'],
      presets: ['With Editor 秒送审', '本周收小修', '审稿人别摸鱼', '直接 Accept'],
    };
  }

  if (shrine.id === 'jour-cns' || shrine.id === 'jour-nmi') {
    return {
      pool: [`${n} 秒过初筛`, '绝不 Desk Reject', '荣登封面 +1', '编辑慧眼识珠', '三审全赞 +1', '功德 +1'],
      presets: [`${n} 秒过初筛`, '拒绝 Desk Reject', '小修直录', '荣登封面'],
    };
  }

  if (shrine.ladder === 'journal') {
    return {
      pool: [
        `${n} 小修直录`,
        'AE 速速送审',
        'Under Review 变 Accept',
        'Minor Revision +1',
        '审稿周期 -30天',
        '审稿人慈悲 +1',
        '早日 Early Access',
        '功德 +1',
      ],
      presets: [`${n} 小修直录`, 'AE 速送审', '不遇大修拒稿', '早日见刊'],
    };
  }

  // Conference-specific witty academic buffs by research area
  if (b.includes('CV') || b.includes('图形') || b.includes('视觉') || b.includes('多媒体')) {
    return {
      pool: [
        `${n} Oral +1`,
        'FID 再降 1.0',
        '定性对比碾压',
        '消融全绿 +1',
        'Highlight 稳了',
        'Reviewer #2 怒气 -1',
        'OOM 退散',
        'SOTA +1',
      ],
      presets: [`${n} 直通 Oral`, 'FID 创新低', 'R2 退散', '不 OOM 不 NaN'],
    };
  }

  if (b.includes('NLP')) {
    return {
      pool: [
        `${n} 直通主会`,
        'ARR 评分全绿',
        '不落 Findings',
        'Reviewer #2 怒气 -1',
        'AC 偏爱 +1',
        'SOTA +1',
        'Rebuttal 灵感 +1',
        '功德 +1',
      ],
      presets: [`${n} 直通主会`, 'ARR 全绿', '不落 Findings', 'R2 退散'],
    };
  }

  if (b.includes('系统') || b.includes('网络') || b.includes('数据库') || b.includes('安全')) {
    return {
      pool: [
        `${n} 必中 +1`,
        '系统吞吐 ×10',
        '尾延迟骤降',
        'Artifact 徽章全拿',
        '评测全线碾压',
        'Reviewer #2 怒气 -1',
        'AC 力保 +1',
        '功德 +1',
      ],
      presets: [`${n} 必中`, '吞吐 ×10', 'Artifact 全拿', 'R2 退散'],
    };
  }

  if (b.includes('机器人')) {
    return {
      pool: [
        `${n} 必中 +1`,
        '真机零炸机',
        'Sim2Real 丝滑',
        'Demo 惊艳评审',
        '抓取成功率 100%',
        'Reviewer #2 怒气 -1',
        '功德 +1',
      ],
      presets: [`${n} 必中`, '真机零炸机', 'Sim2Real 丝滑', 'Demo 封神'],
    };
  }

  return {
    pool: [
      `${n} Accept +1`,
      'OpenReview +1分',
      'Rebuttal 逆风翻盘',
      '定理严谨无瑕',
      'Loss -0.001',
      'Reviewer #2 怒气 -1',
      'AC 偏爱 +1',
      'OOM 退散',
    ],
    presets: [`${n} 必中 +1`, 'Rebuttal 翻盘', 'R2 退散', 'Loss 丝滑收敛'],
  };
}

export const QUICK_WISHES: string[] = [
  '求 Reviewer #2 高抬贵手，莫要让我补三个月实验！',
  '保佑今晚消融实验一次过，SOTA 稳超 Baseline 2 个点！',
  '求 AC 慧眼识珠，Borderline 稳稳捞上岸！',
  '愿 Under Review 早日变 Accept，小修直接录用！',
  '保佑八卡炼丹不 OOM、不 NaN，Loss 丝滑收敛！',
  '登顶三十三重天，顶会顶刊双双上岸，顺利毕业！',
];
