import type { Fortune, OracleIntentId, Shrine } from '../types';

/** Preferred slip IDs aligned to each of the 4 Oracle Intentions */
const INTENT_PREFERRED_IDS: Record<OracleIntentId, number[]> = {
  accept: [1, 2, 3, 7, 10, 13, 17],
  rebuttal: [5, 6, 9, 11, 15, 17],
  exp: [4, 10, 11, 14, 16],
  reviewer: [6, 8, 12, 15, 3, 7],
};

const INTENT_NOTE_ZH: Record<
  OracleIntentId,
  { paper: string; grad: string; nsfc: string }
> = {
  accept: {
    paper: '所问【一投录用】：主干逻辑与呈现完成度是首轮直录关键，临门校验细节必有厚报。',
    grad: '所问【查重盲审一次过】：论文框架扎实，核清目录图表与引用规范即可稳拿全优。',
    nsfc: '所问【首报直中立项】：科学假说鲜明，立项依据与前期成果呼应紧密，命中气运颇旺。',
  },
  rebuttal: {
    paper: '所问【返修翻盘】：聚焦最核心的定量补表与礼貌条理回复，极易促成审稿人回心提分。',
    grad: '所问【外审修改稳过】：逐条对照专家修改建议标明页码，答辩委员会定会全票认可。',
    nsfc: '所问【打磨重报必中】：吸收上轮函评意见精准补齐短板，今年会评翻盘立项势头正盛。',
  },
  exp: {
    paper: '所问【实验收敛】：算力与随机种子气场相合，精简冗余超参即可一炉炼出关键提升。',
    grad: '所问【毕设实验收官】：核心章节数据已趋完备，固定实验配置整理成表即可安心落笔。',
    nsfc: '所问【预实验出彩】：关键可行性预实验曲线漂亮，放进研究基础能大幅增强函评说服力。',
  },
  reviewer: {
    paper: '所问【审稿贵人】：有明眼 AC / 编辑与建设性审稿人相助之象，把核心贡献写在前面最易获力挺。',
    grad: '所问【盲审答辩遇伯乐】：外审专家与答辩主席皆属宽厚识才之人，自信陈述创新点必获好评。',
    nsfc: '所问【函评会评逢知音】：主审专家深谙本领域痛点，清晰直观的技术路线图最能赢得 A 档强推。',
  },
};

/**
 * Draw a fortune tailored to both the visited Shrine AND the user's selected Oracle Intention.
 * Note: Uses weighted intention matching (70% intention-aligned slips, 30% full shrine pool)
 * and avoids immediately repeating `excludeId` on consecutive re-draws.
 */
export function drawShrineFortune(
  shrine: Shrine,
  intent: OracleIntentId = 'accept',
  excludeId?: number,
): Fortune {
  const isGrad = shrine.id === 'special-grad';
  const isNsfc = shrine.id === 'special-nsfc';
  const isJournal = shrine.ladder === 'journal';

  const fullPool = FORTUNES.filter((f) => {
    if ((isGrad || isNsfc) && (f.id === 1 || f.id === 3 || f.id === 16)) return false;
    if (isJournal && f.id === 1) return false; // Oral slip -> conference
    if (!isJournal && !isGrad && !isNsfc && f.id === 3) return false; // 小修直录 -> journal
    return true;
  });

  const nonRepeatPool =
    excludeId !== undefined && fullPool.length > 1
      ? fullPool.filter((f) => f.id !== excludeId)
      : fullPool;

  const preferredSet = new Set(INTENT_PREFERRED_IDS[intent] ?? INTENT_PREFERRED_IDS.accept);
  const intentPool = nonRepeatPool.filter((f) => preferredSet.has(f.id));
  const candidatePool =
    intentPool.length > 0 && Math.random() < 0.72 ? intentPool : nonRepeatPool;

  const base = candidatePool[Math.floor(Math.random() * candidatePool.length)] ?? FORTUNES[0];
  const n = shrine.name;
  const intentHint = INTENT_NOTE_ZH[intent] ?? INTENT_NOTE_ZH.accept;

  if (isGrad) {
    const gradTitle = `${n} · ${base.title
      .replace('Rebuttal 翻盘', '盲审高分过关')
      .replace('AC 慧眼', '答辩主席力赞')
      .replace('双盲护体', '双盲外审全优')
      .replace('大修之后', '精修定稿之后')}`;
    return {
      ...base,
      code: `${n} · ${base.code}`,
      title: gradTitle,
      interpretation: `【毕业神殿专属签意】${base.interpretation} ${intentHint.grad}`,
      yi: '核对大论文目录页码与图表编号、精炼答辩 PPT 核心创新点、提前演练 15 分钟陈述',
      ji: '送审前夜通宵大幅改动章节结构导致编号错乱',
      sealText: base.needsCleansing ? base.sealText : '顺利毕业',
      cleansedHint: base.cleansedHint
        ? '【毕业神殿化煞圆满】外审疑虑尽消！转签为【上吉 · 盲审稳过】，答辩委员会必全票通过准予毕业！'
        : undefined,
    };
  }

  if (isNsfc) {
    const nsfcTitle = `${n} · ${base.title
      .replace('Spotlight 照耀', '函评全A上会')
      .replace('Rebuttal 翻盘', '会评力挺立项')
      .replace('AC 慧眼', '主审专家强推')
      .replace('双盲护体', '立项依据精纯')}`;
    return {
      ...base,
      code: `${n} · ${base.code}`,
      title: nsfcTitle,
      interpretation: `【国自然神殿专属签意】${base.interpretation} ${intentHint.nsfc}`,
      yi: '凝练关键科学问题、打磨立项依据与技术路线图、严查预算表与代表作格式',
      ji: '研究内容铺得过散缺乏聚焦、临交本子前仓促更换核心科学假说',
      sealText: base.needsCleansing ? base.sealText : '基金高中',
      cleansedHint: base.cleansedHint
        ? '【国自然神殿化煞圆满】评审挑剔之气已散！转签为【上吉 · 函评优推上会】，八月金榜必有佳音！'
        : undefined,
    };
  }

  const role = isJournal ? 'AE 与主编' : 'Area Chair 与审稿人';
  const stage = isJournal ? '审稿与返修' : '初审与 Rebuttal';

  const tailoredTitle = base.title.includes(n) ? base.title : `${n} · ${base.title}`;
  const tailoredInterp = `【${shrine.title}专属签意】${base.interpretation} ${intentHint.paper}（应验于「${n}」，${role}在${stage}阶段与你颇具缘分。）`;
  const tailoredYi = isJournal
    ? `${base.yi}；针对 ${n} 细查参考文献格式与 Response Letter 条理性`
    : `${base.yi}；针对 ${n} 严守双盲匿名与截稿前校验 PDF`;
  const tailoredCleansed = base.cleansedHint ? `【${n}化煞圆满】${base.cleansedHint}` : undefined;

  return {
    ...base,
    code: `${n} · ${base.code}`,
    title: tailoredTitle,
    interpretation: tailoredInterp,
    yi: tailoredYi,
    cleansedHint: tailoredCleansed,
  };
}

export const FORTUNES: Fortune[] = [
  {
    id: 1,
    code: '第一签 · 乾元',
    grade: '上上签',
    title: '直通 Oral · 万里无云',
    poem: [
      '三审皆言 Novelty，',
      '消融严谨无可挑；',
      '无须多墨费唇舌，',
      '直挂云帆上 Oral。',
    ],
    interpretation:
      '此签大吉！你的核心动机清晰、实验证据充分，审稿人几乎找不到硬伤。稳住心态，按时提交终稿即可静候佳音。',
    yi: '精修主图配色、检查 BibTeX 格式、提前准备海报',
    ji: '截稿前十分钟手痒改主干网络超参',
    sealText: '直通录用',
  },
  {
    id: 2,
    code: '第二签 · 龙跃',
    grade: '上上签',
    title: 'Spotlight 照耀 · 众望所归',
    poem: [
      '一剑寒光破旧局，',
      '指标全线超基线；',
      '领域主席频点头，',
      '金榜题名耀高坛。',
    ],
    interpretation:
      '创新性与实用性兼备，极易获得至少一位审稿人的强推（Strong Accept）。代码开源后有望收获高星。',
    yi: '整理干净的开源仓库与 Demo、补充可视化对比',
    ji: '过度谦虚把核心贡献写得太隐晦',
    sealText: '金榜题名',
  },
  {
    id: 3,
    code: '第三签 · 春风',
    grade: '上上签',
    title: '顶刊小修 · 一步登天',
    poem: [
      '漫漫长夜终见明，',
      '审稿意见皆温和；',
      '略改措辞添二表，',
      '主编挥笔即录用。',
    ],
    interpretation:
      '漫长等待终于迎来圆满回报。审稿意见多为细节完善与文字润色，逐条礼貌回复即可迅速锁定录用。',
    yi: '用醒目颜色标出修改处、撰写条理清晰的 Response Letter',
    ji: '拖延返修时间超过两周',
    sealText: '小修直录',
  },
  {
    id: 4,
    code: '第四签 · 丹成',
    grade: '上上签',
    title: '太上炼丹 · 一炉出圣',
    poem: [
      '九转丹炉火候纯，',
      '梯平损降无波澜；',
      '单卡竟胜千钧力，',
      '一夜醒来榜首悬。',
    ],
    interpretation:
      '实验运势极佳！新跑的消融与主实验大概率一次收敛出好结果，甚至比预期更高。',
    yi: '固定随机种子、及时保存最佳 Checkpoint 与日志',
    ji: '忘关调试打印把硬盘撑爆',
    sealText: '丹成出圣',
  },
  {
    id: 5,
    code: '第五签 · 破局',
    grade: '上吉签',
    title: 'Rebuttal 翻盘 · 绝地反击',
    poem: [
      '初审微疑莫慌神，',
      '补表三行破迷津；',
      '诚意拳拳释疑窦，',
      '评委回心提二分。',
    ],
    interpretation:
      '初审虽有小波折，但问题集中在可验证的实验细节上。只要在 Rebuttal 中用扎实数据和简洁逻辑回应，翻盘概率极高。',
    yi: '先总结核心共识、用定量表格正面回应质疑',
    ji: '在回复中情绪化反驳审稿人',
    sealText: '逆风翻盘',
  },
  {
    id: 6,
    code: '第六签 · 贵人',
    grade: '上吉签',
    title: 'AC 慧眼 · 伯乐相马',
    poem: [
      '众口虽分莫叹息，',
      '真金何惧烈火煎；',
      '自有知音明大义，',
      '一锤定音送青云。',
    ],
    interpretation:
      '即便个别审稿人给分保守，但你的工作切中领域痛点，大概率会遇到真正懂行的 Area Chair 或元审稿人鼎力相助。',
    yi: '在 Abstract 与 Introduction 前两段把贡献写透',
    ji: '把最重要的洞见藏在附录第 14 页',
    sealText: '贵人相助',
  },
  {
    id: 7,
    code: '第七签 · 顺遂',
    grade: '上吉签',
    title: '双盲护体 · 稳步上岸',
    poem: [
      '排版清雅如流水，',
      '行文流畅少瑕疵；',
      '三方审罢皆称善，',
      '稳坐钓台听捷报。',
    ],
    interpretation:
      '文章呈现质量极高，审稿人读起来赏心悦目，第一印象极佳。整体得分稳健，录用十拿九稳。',
    yi: '检查匿名链接、致谢与 PDF 元数据防双盲翻车',
    ji: '遗留机构邮箱或 GitHub 真实用户名',
    sealText: '稳步上岸',
  },
  {
    id: 8,
    code: '第八签 · 清风',
    grade: '上吉签',
    title: '慈悲审稿 · 如沐春风',
    poem: [
      '莫道二审尽严苛，',
      '今朝喜遇有缘人；',
      '指点迷津如师友，',
      '助君文章更绝伦。',
    ],
    interpretation:
      '此番投稿有望遇到极具建设性的神仙审稿人，不仅给分大方，提出的建议还能让论文更上一层楼。',
    yi: '虚心采纳合理建议，顺势增强论文严谨度',
    ji: '草率敷衍审稿人提到的相关工作引用',
    sealText: '慈悲渡劫',
  },
  {
    id: 9,
    code: '第九签 · 守拙',
    grade: '中吉签',
    title: '大修之后 · 柳暗花明',
    poem: [
      '莫嫌大修工程重，',
      '玉不琢磨不成器；',
      '潜心补齐诸般漏，',
      '二审归来皆欢喜。',
    ],
    interpretation:
      '审稿人认可核心思路，但要求补充关键基线或泛化实验。别被 Major Revision 吓到，这是通往录用的必经阶梯。',
    yi: '列清修改清单、优先攻克最核心的 2 个实验',
    ji: '看到大修就想直接撤稿改投',
    sealText: '柳暗花明',
  },
  {
    id: 10,
    code: '第十签 · 妙笔',
    grade: '中吉签',
    title: '叙事制胜 · 画龙点睛',
    poem: [
      '方法本已十分巧，',
      '唯欠灵犀一点通；',
      '重绘架构醒目图，',
      '满座惊叹意无穷。',
    ],
    interpretation:
      '你的方法本身很扎实，目前成败的关键在于“讲故事”与 Teaser 图的直观性。花半天打磨 Figure 1，胜率大增。',
    yi: '重画清晰直观的架构图、统一全文符号记法',
    ji: '大段纯文字堆砌不配图',
    sealText: '画龙点睛',
  },
  {
    id: 11,
    code: '第十一签 · 借力',
    grade: '中吉签',
    title: '同门合力 · 众志成城',
    poem: [
      '孤军奋战易迷眼，',
      '旁观一语醒梦人；',
      '多请师友挑毛病，',
      '临门一脚定乾坤。',
    ],
    interpretation:
      '自己改稿十遍不如让同门通读一遍。投稿前找两位同学做一次“模拟 Reviewer 2”毒舌预审，能避开致命暗坑。',
    yi: '请同门交叉检查公式推导与表格数字一致性',
    ji: '闭门造车直到截稿最后一小时才给导师看',
    sealText: '众志成城',
  },
  {
    id: 12,
    code: '第十二签 · 静心',
    grade: '中吉签',
    title: '静待花开 · 莫频刷新',
    poem: [
      '一日百刷 OpenReview，',
      '徒增白发扰心神；',
      '不如暂且忙新课，',
      '捷报自会敲柴门。',
    ],
    interpretation:
      '稿件已进入正常审稿流程，命运齿轮正在平稳转动。频繁刷新系统无济于事，不如趁此空档推进下一个 Idea。',
    yi: '早睡早起、锻炼身体、构思下一篇力作',
    ji: '凌晨三点刷新审稿状态自我内耗',
    sealText: '静待花开',
  },
  {
    id: 13,
    code: '第十三签 · 戒骄',
    grade: '平签',
    title: '细节定生死 · 慎防疏漏',
    poem: [
      '千里之堤防蚁穴，',
      '百密犹恐有一疏；',
      '页数超限引文错，',
      '临行细查莫仓促。',
    ],
    interpretation:
      '实力已在录用线附近，此时最怕非技术性翻车（如 Desk Reject、超页、匿名泄露、表格标粗错误）。细心即功德。',
    yi: '逐页核对模板页边距、页数上限与引用格式',
    ji: '卡着最后一分钟上传 PDF',
    sealText: '细查无虞',
  },
  {
    id: 14,
    code: '第十四签 · 蓄势',
    grade: '平签',
    title: '算力微紧 · 巧计破局',
    poem: [
      '显卡排队似长龙，',
      '硬拼蛮力恐难通；',
      '精简实验抓要害，',
      '以巧破千亦可功。',
    ],
    interpretation:
      '近期算力或时间偏紧，切忌贪大求全。聚焦最能证明核心假设的 2~3 个关键消融实验，把刀刃磨到最锋利。',
    yi: '善用混合精度、缓存中间特征、精简冗余对比',
    ji: '同时开十个没想清楚的实验把卡占满',
    sealText: '以巧破千',
  },
  {
    id: 15,
    code: '第十五签 · 逢凶化吉',
    grade: '化煞签',
    title: '二审微嗔 · 急敲木鱼化煞',
    poem: [
      '忽闻二审意难平，',
      '吹毛求疵问百端；',
      '莫急莫躁敲木鱼，',
      '诚心化煞转平安。',
    ],
    interpretation:
      '近期有遭遇“挑剔型 Reviewer #2”之象，对方可能对某组基线对比或假设提出尖锐质疑。莫慌！本殿特设化煞法门。',
    yi: '立即敲击电子木鱼 9 下化煞，并提前准备好常见质疑 FAQ',
    ji: '对论文局限性避而不谈',
    sealText: '功德化煞',
    needsCleansing: true,
    cleansedHint: '煞气已散！二审怨念已被功德融化，转签为【上吉 · 虚惊一场】，Rebuttal 必能以理服人！',
  },
  {
    id: 16,
    code: '第十六签 · 涅槃',
    grade: '化煞签',
    title: '显存告急 · 化煞保炼丹',
    poem: [
      '深夜炼丹烟雾浓，',
      '忽报显存见底空；',
      '速积功德安炉鼎，',
      '改批缩步自畅通。',
    ],
    interpretation:
      '实验阶段易遇 OOM、梯度爆炸或脚本小 Bug 干扰进度。敲木鱼稳住道心，往往能一眼揪出藏了三天的维度 Bug。',
    yi: '敲木鱼 9 下安炉，检查张量形状与梯度累积配置',
    ji: '不看报错堆栈盲目重启训练',
    sealText: '安炉化煞',
    needsCleansing: true,
    cleansedHint: '炉火已稳！Bug 退散，OOM 远离，转签为【上吉 · 炉火纯青】，下一次运行必出好数！',
  },
  {
    id: 17,
    code: '第十七签 · 塞翁',
    grade: '化煞签',
    title: '暂避锋芒 · 另攀高峰',
    poem: [
      '此山云雾暂遮眸，',
      '莫为孤枝久滞留；',
      '功德洗尘重整甲，',
      '下家一举中魁首。',
    ],
    interpretation:
      '若此轮投稿偶遇不公或缘分未到，绝非工作无价值。听取有效反馈打磨升级，改投更契合的顶会/顶刊往往直接高分录用！',
    yi: '敲木鱼 9 下转运，把审稿意见转化为最强迭代清单',
    ji: '因一次拒稿怀疑自己的科研天赋',
    sealText: '否极泰来',
    needsCleansing: true,
    cleansedHint: '晦气已除！塞翁失马焉知非福，转签为【上吉 · 否极泰来】，好文章终登大雅之堂！',
  },
];
