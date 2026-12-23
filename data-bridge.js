/**
 * data-bridge.js — 数据桥接层
 * 后台运营平台配置 → localStorage → 前端政策计算器
 * 前端测算方案 → localStorage → 后台测算方案管理
 */
(function (global) {
    'use strict';

    // ========== localStorage Key 命名规范 ==========
    const KEYS = {
        POLICY_MODEL:    'ceyuan_policy_revenue_model',    // 政策收益模型（对应前端 POLICY_DB）
        POLICY_LIBRARY:  'ceyuan_policy_library',           // 政策库（政策基本信息，供其他模块读取）
        COST_CONFIG:     'ceyuan_cost_config',              // 申报成本参数
        CASHFLOW_CONFIG: 'ceyuan_cashflow_config',          // 资金到账周期配置
        QUAL_RULES:     'ceyuan_qualification_rules',      // 资质判定规则
        CALC_SCHEMES:   'ceyuan_calc_schemes',              // 测算方案存档
        DECLARATION_PROJECTS: 'ceyuan_declaration_projects', // 申报管家项目配置
        DECL_SAMPLE_LIB: 'ceyuan_declaration_samples',       // 材料样例库（样例/空白模板，材料项按 sampleId 引用）
        DECLARATION_TEMPLATES: 'ceyuan_declaration_templates', // 申报书模板库（省份×项目类型）
        DIAGNOSIS_RULES: 'ceyuan_diagnosis_rules',           // 科创测评规则引擎（硬指标/评分项/DSL）
        DIAGNOSIS_FIELDS: 'ceyuan_diagnosis_fields',         // 科创测评指标字段字典（运营配置 → diagnosis-rules 模板引擎下拉读取）
        CUSTOMERS:      'ceyuan_customers',                  // 客户管理数据
        SALES_REPORTS:  'ceyuan_sales_reports',              // 智能报告存档
        SERVICE_PRODUCTS: 'ceyuan_service_products',         // 服务商城商品（后台维护→前台展示）
        SERVICE_ORDERS:  'ceyuan_service_orders',            // 服务商城订单（企业下单支付→订单页/运营接单）
        SERVICE_CART:   'ceyuan_service_cart',              // 服务商城购物车（加入购物车→结算生成订单）
        SERVICE_QUOTES: 'ceyuan_service_quotes',             // 服务专属报价（客服咨询中改价 → 客户按专属价下单）
        SERVICE_BUNDLES: 'ceyuan_service_bundles',           // 定向服务包（客服打包报价 → 专属链接推给客户下单）
        CLUES:          'ceyuan_clues',                         // 销售线索（企业端问答/雷达/雷达行为自动回流）
        POLICY_CONTRIB: 'ceyuan_policy_contrib',               // 用户贡献政策（待审核队列）
        REDEEM_CODES:   'ceyuan_redeem_codes',                // 策能值兑换码（销售端建模板生成固定码 → 每次分发按序号派生 CY888-01 → 会员中心兑换，每张限用一次）
        POLICY_SHARES:  'ceyuan_policy_shares',                // 政策分享追踪（销售端分享政策给客户 → 落地页上报浏览行为，结构同报告 shares）
        CONSULT_MSGS:   'ceyuan_consult_msgs',                 // 在线咨询消息（客户落地页/详情页发起咨询 → 销售端 H5 消息中心接收并回复）
        ENTRUSTS:       'ceyuan_entrusts',                     // 委托申报单（客户在政策详情页提交委托 → 销售端 H5 消息中心处理）
        CRAWLER_SOURCES: 'ceyuan_crawler_sources',             // 自动采集源配置（站点/方式/栏目范围/频率/启停）
        PROFILE_DICT:   'ceyuan_profile_dict',                   // 企业画像字典（所属产业/企业资质，运营配置→雷达筛选展示）
        ENTERPRISE_PROFILE: 'ceyuan_enterprise_profile',         // 企业档案（能力诊断填写的企业信息与指标，供其他模块调取）
        SERVICE_CONTACT: 'ceyuan_service_contact',               // 客服与咨询配置（客服电话/在线咨询方式/服务时间/预约响应时效）
        MEMBERS:        'ceyuan_members',                        // 演示会员库（注册用户登记：企业/个人、会员等级、注册时间，供驾驶舱统计）
        AI_GUARD:       'ceyuan_ai_guard_config',                // AI 问答规范（敏感词/意图关键词/话术，后台系统设置维护 → 前台问答实时读取）
        CONDITION_TYPES:'ceyuan_condition_types',                 // 政策适用条件类型字典（运营配置 → 政策库条件引擎读取）
        POLICY_FAVORITES: 'ceyuan_policy_favorites',              // 用户收藏的政策（policyId + 快照 + 收藏时间）
        POLICY_DEPTS:    'ceyuan_policy_depts'                   // 政策发文机构字典（运营配置 → 政策中心筛选维度读取）
    };

    // ========== 默认客服与咨询配置 ==========
    const DEFAULT_SERVICE_CONTACT = {
        phone: '400-1787170',              // 客服电话
        consultType: 'chat',               // 在线咨询方式：chat=站内即时会话 / link=跳转外链 / qrcode=企业微信二维码
        consultUrl: '',                    // 在线咨询外链
        consultQr: '',                     // 在线咨询二维码图片地址
        workTime: '工作日 9:00-18:00',      // 服务时间
        responseHours: 24,                 // 预约后响应时效（小时）
        bankHolder: '策源易答（深圳）科技有限公司',  // 对公转账收款户名
        bankBranch: '招商银行深圳科技园支行',      // 对公开户银行
        bankAccount: '7559 0188 2210 901'        // 对公银行账号
    };

    // ========== 默认政策收益模型（与前端硬编码 POLICY_DB 一致，作为 fallback） ==========
    const DEFAULT_POLICY_DB = [
        { id:'R&D_JJ',    name:'研发费用加计扣除', type:'税收减免', cat:'tax',     amount:84.5, months:[9,12], mutex:null,       badgeColor:'emerald', desc:'研发投入×100%×25%税率', compatible:['GAOXIN','LIXIANG_ZJ','JSSC'], cost:{hrDays:15, hrRate:800, serviceFee:20000, otherFee:3000} },
        { id:'GAOXIN',    name:'高新技术企业（税率差额）', type:'税收减免', cat:'tax',     amount:42.3, months:[6,10], mutex:null,       badgeColor:'emerald', desc:'利润×(25%-15%)高企优惠税率', compatible:['R&D_JJ','ZHUANJIN'], cost:{hrDays:60, hrRate:800, serviceFee:80000, otherFee:15000} },
        { id:'LIXIANG_ZJ',name:'研发项目立项补贴',       type:'项目补贴', cat:'subsidy', amount:50.0, months:[3,5],  mutex:null,       badgeColor:'blue',    desc:'项目总投资×20%定额补贴',  compatible:['R&D_JJ','ZHUANJIN','CGZH'], cost:{hrDays:20, hrRate:800, serviceFee:30000, otherFee:5000} },
        { id:'CGZH',      name:'科技成果转化补贴',       type:'项目补贴', cat:'subsidy', amount:25.0, months:[4,7],  mutex:null,       badgeColor:'blue',    desc:'技术合同成交额×5%补贴',  compatible:['LIXIANG_ZJ','ZHUANJIN'], cost:{hrDays:10, hrRate:800, serviceFee:10000, otherFee:2000} },
        { id:'ZHUANJIN',  name:'专精特新企业奖励',       type:'资质奖励', cat:'reward',  amount:10.0, months:[2,3],  mutex:'REWARD_A', badgeColor:'indigo',  desc:'省级专精特新一次性奖励', compatible:['GAOXIN','LIXIANG_ZJ','DENGLING'], cost:{hrDays:12, hrRate:800, serviceFee:15000, otherFee:2500} },
        { id:'DENGLING',  name:'瞪羚企业认定奖励',       type:'资质奖励', cat:'reward',  amount:8.0,  months:[2,4],  mutex:'REWARD_A', badgeColor:'indigo',  desc:'瞪羚认定一次性奖励（与专精特新互斥）', compatible:['LIXIANG_ZJ','ZHUANJIN'], cost:{hrDays:10, hrRate:800, serviceFee:12000, otherFee:2000} },
    ];

    // ========== 默认成本参数 ==========
    const DEFAULT_COST_CONFIG = {
        hrDays: 28,        // 申报人力（人·日）
        hrRate: 800,       // 人力单价（元/日）
        serviceFee: 50000, // 第三方服务费（元）
        otherFee: 8000     // 其他/杂项（元）
    };

    // ========== 默认到账周期配置 ==========
    const DEFAULT_CASHFLOW_CONFIG = {
        // 加急系数：标准0月、加急-1月、VIP-2月
        speedCoefficients: { normal: 0, fast: 1, vip: 2 }
    };

    // ========== 默认资质判定规则 ==========
    const DEFAULT_QUAL_RULES = [
        { id:'GAOXIN',  name:'高新技术企业',  score:92, pass:75, warn:'', linkedPolicy:'GAOXIN' },
        { id:'ZHUANJIN',name:'专精特新企业',  score:85, pass:70, warn:'', linkedPolicy:'ZHUANJIN' },
        { id:'KJX',     name:'科技型中小企业',score:88, pass:60, warn:'', linkedPolicy:'' },
        { id:'DENGLING',name:'瞪羚企业',      score:80, pass:70, warn:'', linkedPolicy:'DENGLING' },
        { id:'DJS',     name:'独角兽企业',    score:50, pass:100, warn:'估值 5亿 / 需10亿+', linkedPolicy:'' },
    ];

    // ========== 内部工具：安全读写 localStorage ==========
    function _read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            return JSON.parse(raw);
        } catch (e) {
            console.warn('[data-bridge] 读取失败:', key, e.message);
            return fallback;
        }
    }
    function _write(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('[data-bridge] 写入失败:', key, e.message);
            return false;
        }
    }

    // ========== 读取函数（前端计算器使用） ==========

    /** 读取政策收益模型（对应前端 POLICY_DB） */
    function loadPolicyDB() {
        const data = _read(KEYS.POLICY_MODEL, null);
        if (!data || !Array.isArray(data) || data.length === 0) return DEFAULT_POLICY_DB;
        // 确保每项都有必要字段
        return data.filter(p => p && p.id && p.name).map(p => {
            const d = DEFAULT_POLICY_DB.find(d => d.id === p.id);
            return {
                id: p.id,
                name: p.name,
                type: p.type || '项目补贴',
                cat: p.cat || 'subsidy',
                amount: Number(p.amount) || 0,
                months: Array.isArray(p.months) && p.months.length === 2 ? p.months : [6, 9],
                mutex: p.mutex || null,
                badgeColor: p.badgeColor || 'blue',
                desc: p.desc || '',
                compatible: Array.isArray(p.compatible) ? p.compatible : [],
                cost: p.cost || (d ? d.cost : null)
            };
        });
    }

    // ========== 政策库（政策基本信息，供收益模型等模块读取） ==========
    // 重要业务概念：
    //   effective/expire = 政策本身的有效期（文件效力期间，expire 为空表示长期有效/现行有效）
    //   batches          = 该政策对应项目的「申报批次」窗口，一年可能多批（如高企一年3批、专精特新一年1批），
    //                      每批 { name批次名称, start申报开始, end申报截止 }；雷达申报日历读取 batches
    const DEFAULT_POLICY_LIBRARY = [
        { id:'GAOXIN',    projType:'gaoqi',   name:'高新技术企业认定管理办法', dept:'科技部', level:'国家级', industry:'信息技术', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2016-01-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:5},{type:'ipOwned',op:'==',val:true},{type:'hiTechRatio',op:'>=',val:60}],
          content:'科技部、财政部、国家税务总局联合发布《高新技术企业认定管理办法》，旨在扶持和鼓励高新技术企业发展，调整产业结构，促进经济增长方式转变。\n\n一、认定条件\n1. 企业申请认定时须注册成立一年以上。\n2. 企业通过自主研发、受让、受赠、并购等方式，获得对其主要产品（服务）在技术上发挥核心支持作用的知识产权的所有权。\n3. 对企业主要产品（服务）发挥核心支持作用的技术属于《国家重点支持的高新技术领域》规定的范围。\n4. 企业从事研发和相关技术创新活动的科技人员占企业当年职工总数的比例不低于10%。\n5. 企业近三个会计年度的研究开发费用总额占同期销售收入总额的比例符合如下要求：\n   — 最近一年销售收入小于5000万元（含）的企业，比例不低于5%；\n   — 最近一年销售收入在5000万元至2亿元（含）的企业，比例不低于4%；\n   — 最近一年销售收入在2亿元以上的企业，比例不低于3%。\n6. 近一年高新技术产品（服务）收入占企业同期总收入的比例不低于60%。\n7. 企业创新能力评价应达到相应要求。\n8. 企业申请认定前一年内未发生重大安全、重大质量事故或严重环境违法行为。\n\n二、扶持措施\n经认定的高新技术企业，可依照《企业所得税法》及其《实施条例》等有关规定，申报享受税收优惠政策。企业所得税减按15%征收。\n\n三、认定程序\n1. 企业对照本办法进行自我评价。认为符合认定条件的，在"高新技术企业认定管理工作网"注册登记，向认定机构提出认定申请。\n2. 认定机构收到企业申请材料后，按照技术领域和专家库管理规定，随机抽取不少于5名专家组成专家组进行评审。\n3. 认定机构结合专家组评审意见，对申请企业进行综合审查，提出认定意见并报领导小组办公室。\n4. 领导小组办公室对认定结果公示15个工作日。公示期满无异议的，由领导小组办公室在"高新技术企业认定管理工作网"上公告认定结果，并由认定机构向企业颁发统一印制的"高新技术企业证书"。\n\n四、注意事项\n已认定的高新技术企业有下列行为之一的，由认定机构取消其高新技术企业资格：在申请认定过程中提供虚假信息的；有偷、骗税等行为的；发生重大安全、重大质量事故或有严重环境违法行为的；有其他违反本办法行为的。',
          batches:[
            { name:'2026年第一批', start:'2026-03-01', end:'2026-04-20' },
            { name:'2026年第二批', start:'2026-06-01', end:'2026-07-20' },
            { name:'2026年第三批', start:'2026-08-15', end:'2026-09-30' }
          ] },
        { id:'R&D_JJ',    projType:'rdjj',    name:'研发费用加计扣除', dept:'财政部 税务总局', level:'国家级', industry:'信息技术', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2023-01-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:100}],
          content:'为进一步激励企业加大研发投入，支持科技创新，财政部、国家税务总局就企业研发费用税前加计扣除政策有关问题公告如下：\n\n一、加计扣除范围\n企业开展研发活动中实际发生的研发费用，未形成无形资产计入当期损益的，在按规定据实扣除的基础上，自2023年1月1日起，再按照实际发生额的100%在税前加计扣除；形成无形资产的，自2023年1月1日起，按照无形资产成本的200%在税前摊销。\n\n二、研发费用归集范围\n1. 人员人工费用：直接从事研发活动人员的工资薪金、基本养老保险费、基本医疗保险费、失业保险费、工伤保险费、生育保险费和住房公积金，以及外聘研发人员的劳务费用。\n2. 直接投入费用：研发活动直接消耗的材料、燃料和动力费用；用于中间试验和产品试制的模具、工艺装备开发及制造费，不构成固定资产的样品、样机及一般测试手段购置费，试制产品的检验费；用于研发活动的仪器、设备的运行维护、调整、检验、维修等费用，以及通过经营租赁方式租入的用于研发活动的仪器、设备租赁费。\n3. 折旧费用：用于研发活动的仪器、设备的折旧费。\n4. 无形资产摊销：用于研发活动的软件、专利权、非专利技术（包括许可证、专有技术、设计和计算方法等）的摊销费用。\n5. 新产品设计费、新工艺规程制定费、新药研制的临床试验费、勘探开发技术的现场试验费。\n6. 其他相关费用：与研发活动直接相关的其他费用，如技术图书资料费、资料翻译费、专家咨询费、高新科技研发保险费，研发成果的检索、分析、评议、论证、鉴定、评审、评估、验收费用，知识产权的申请费、注册费、代理费，差旅费、会议费，职工福利费、补充养老保险费、补充医疗保险费。此类费用总额不得超过可加计扣除研发费用总额的10%。\n\n三、不适用行业\n以下行业的企业不适用本政策：烟草制造业、住宿和餐饮业、批发和零售业、房地产业、租赁和商务服务业、娱乐业、财政部和国家税务总局规定的其他行业。\n\n四、办理方式\n企业享受优惠事项采取"自行判别、申报享受、相关资料留存备查"的办理方式。企业应当根据经营情况以及相关税收规定自行判断是否符合优惠事项规定的条件，符合条件的可以按照规定时间自行计算减免税额，并通过填报企业所得税纳税申报表享受税收优惠。',
          batches:[
            { name:'2025年度汇算清缴', start:'2026-01-01', end:'2026-05-31' },
            { name:'2026年10月预缴申报', start:'2026-10-01', end:'2026-10-20' }
          ] },
        { id:'LIXIANG_ZJ',projType:'rdbt',    name:'研发项目立项补贴', dept:'四川省科技厅', level:'省级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'高新区' },
          effective:'2020-01-01', expire:'2025-12-31',
          conditions:[{type:'projectInvest',op:'>=',val:200}],
          content:'四川省科技厅发布《研发项目立项补贴实施细则》，对省内企业开展的研发项目给予立项资金支持。\n\n一、支持对象\n在四川省内注册、具有独立法人资格的企业，且项目研发投入不低于200万元。\n\n二、支持方式\n1. 事后补助：按研发投入的20%给予补助，单个项目补助最高不超过100万元。\n2. 事前立项资助：对重大研发项目给予不超过项目总投入30%的资助。\n\n三、申报材料\n1. 研发项目立项书；\n2. 企业上年度审计报告；\n3. 研发费用归集表及相关凭证；\n4. 知识产权证明材料（如有）。',
          batches:[] },
        { id:'CGZH',      projType:'cgzh',    name:'科技成果转化补贴', dept:'四川省科技厅', level:'省级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'锦江区' },
          effective:'2021-01-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:50}],
          content:'为促进科技成果转移转化，四川省科技厅设立科技成果转化专项资金。\n\n一、支持范围\n支持企业承接高校、科研院所的科技成果并实施转化。包括：科技成果作价入股、科技成果转让、科技成果许可使用等方式。\n\n二、支持标准\n1. 对企业购买科技成果的，按实际支付金额的10%给予补贴，单个项目最高不超过50万元。\n2. 对企业与高校、科研院所共建研发机构的，按企业实际投入的15%给予补贴。\n\n三、申报条件\n1. 企业上年度研发投入不低于50万元；\n2. 已与成果持有方签订正式的转化协议；\n3. 转化项目在四川省内实施。',
          batches:[
            { name:'2026年度', start:'2026-10-08', end:'2026-11-20' }
          ] },
        { id:'ZHUANJIN',  projType:'zjtx',    name:'专精特新企业奖励', dept:'工信部', level:'国家级', industry:'高端装备', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2022-01-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:3},{type:'ipOwned',op:'==',val:true}],
          content:'工信部、财政部、证监会联合印发《关于进一步促进中小企业发展的若干意见》，明确对专精特新企业给予重点扶持。\n\n一、基本条件\n1. 在中华人民共和国境内工商注册登记、连续经营3年以上并具有独立法人资格的中小企业；\n2. 符合《中小企业划型标准规定》（工信部联企业〔2011〕300号）中小企业划分标准；\n3. 企业近3年营业收入年均增长率不低于10%；\n4. 企业上年度研发投入强度不低于3%；\n5. 企业拥有有效的知识产权。\n\n二、专精特新"小巨人"企业认定\n在专精特新中小企业中，进一步遴选主营业务突出、竞争能力强、成长性好、专注于细分市场的专精特新"小巨人"企业，给予重点支持。\n\n三、扶持措施\n1. 财政奖励：对首次通过认定的专精特新"小巨人"企业给予一次性50-100万元奖励；\n2. 金融支持：引导金融机构加大对专精特新企业的信贷支持；\n3. 市场开拓：支持专精特新企业参与政府采购和重大项目建设。',
          batches:[
            { name:'2026年度', start:'2026-04-10', end:'2026-05-31' }
          ] },
        { id:'DENGLING',  projType:'dlq',     name:'瞪羚企业认定奖励', dept:'四川省科技厅', level:'省级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'绵阳市', district:'涪城区' },
          effective:'2021-06-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:1000},{type:'rdRatio',op:'>=',val:3}],
          content:'瞪羚企业是指创业后跨过死亡谷、以科技创新或商业模式创新为支撑进入高成长期的中小企业。\n\n一、认定条件\n1. 在四川省内注册、具有独立法人资格；\n2. 近3年营业收入年均增长率不低于20%；\n3. 上年度营业收入不低于1000万元；\n4. 上年度研发投入强度不低于3%；\n5. 拥有核心自主知识产权。\n\n二、奖励标准\n对首次通过认定的瞪羚企业给予50万元一次性奖励。\n\n三、跟踪服务\n瞪羚企业实行动态管理，每两年进行一次复核。对复核通过的企业，继续享受相关扶持政策；对复核未通过的企业，取消其瞪羚企业资格。',
          batches:[
            { name:'2026年度', start:'2026-05-06', end:'2026-06-30' }
          ] },
        { id:'GXQ_RD',    projType:'rdbt',    name:'高新区企业研发投入后补助', dept:'成都高新区科技创新局', level:'区县级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'高新区' },
          effective:'2024-01-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:50}],
          content:'成都高新区科技创新局对区内企业研发投入给予后补助支持。\n\n一、支持对象\n在成都高新区注册纳税的企业，且上年度研发投入不低于50万元。\n\n二、补助标准\n按企业上年度经认定的研发投入的10%给予补助，单个企业每年补助最高不超过200万元。\n\n三、申报流程\n企业在"成都高新区企业服务平台"在线申报，提交研发费用归集表、审计报告等材料，经审核后公示拨款。',
          batches:[
            { name:'2026年度', start:'2026-09-01', end:'2026-10-31' }
          ] },
        { id:'WH_IP',     projType:'zscq',    name:'武侯区知识产权贯标资助', dept:'武侯区市场监督管理局', level:'区县级', industry:'通用', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'武侯区' },
          effective:'2024-03-01', expire:'',
          conditions:[{type:'ipOwned',op:'==',val:true}],
          content:'成都市武侯区市场监督管理局对区内企业开展知识产权管理体系认证给予资助。\n\n一、资助对象\n在武侯区注册、具有独立法人资格、拥有有效知识产权的企业。\n\n二、资助标准\n1. 首次通过GB/T 29490知识产权管理体系认证的，给予5万元一次性资助；\n2. 通过认证后每年完成监督审核的，给予1万元年度资助。\n\n三、申报材料\n1. 知识产权管理体系认证证书；\n2. 监督审核报告（年度资助需提供）；\n3. 企业营业执照。',
          batches:[
            { name:'2026年第一批', start:'2026-05-01', end:'2026-06-15' }
          ] },
        { id:'MY_JG',     projType:'jgsb',    name:'绵阳市技术改造设备补贴', dept:'绵阳市经济和信息化局', level:'市级', industry:'高端装备', policyType:'declaration',
          region:{ province:'四川省', city:'绵阳市', district:'涪城区' },
          effective:'2023-06-01', expire:'',
          conditions:[{type:'projectInvest',op:'>=',val:100}],
          content:'绵阳市经济和信息化局对企业技术改造项目给予设备购置补贴。\n\n一、支持对象\n在绵阳市内注册、独立核算的工业企业，且技改项目总投资不低于100万元。\n\n二、补贴标准\n按项目设备实际投资额的10%给予补贴，单个项目补贴最高不超过200万元。\n\n三、申报条件\n1. 技改项目已备案或核准；\n2. 设备已购置并投入使用；\n3. 项目建设期在2年以内。',
          batches:[
            { name:'2026年度', start:'2026-07-01', end:'2026-08-31' }
          ] },
        { id:'GD_ZXT',    projType:'zjtx',    name:'广东省专精特新中小企业贷款贴息', dept:'广东省工业和信息化厅', level:'省级', industry:'通用', policyType:'declaration',
          region:{ province:'广东省', city:'广州市', district:'天河区' },
          effective:'2023-01-01', expire:'',
          conditions:[{type:'qualification',op:'contains',val:'专精特新'}],
          content:'广东省工业和信息化厅对专精特新中小企业申请银行贷款给予贴息支持。\n\n一、支持对象\n经工信部或广东省认定的专精特新中小企业。\n\n二、贴息标准\n对企业实际支付的贷款利息，按LPR的50%给予贴息，单个企业每年贴息最高不超过50万元。\n\n三、办理方式\n企业向属地经信部门提交贷款合同、利息支付凭证等材料，经审核后拨付贴息资金。',
          batches:[
            { name:'2026年度', start:'2026-04-01', end:'2026-06-30' }
          ] },
        // === 以下为申报型政策（批次窗口错开，用于申报日历数量曲线演示） ===
        { id:'SCKJZX',   projType:'kjzx',    name:'四川省科技型中小企业评价', dept:'四川省科技厅', level:'省级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'', district:'' },
          effective:'2024-01-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:30}],
          content:'四川省科技厅组织开展年度科技型中小企业评价工作，入库企业可享受研发费用加计扣除、科技创新券等配套支持。\n\n一、评价条件\n在四川省内注册的居民企业，职工总数不超过500人、年销售收入不超过2亿元、资产总额不超过2亿元，且上年度研发投入不低于30万元。\n\n二、入库程序\n企业在全国科技型中小企业信息服务平台自主填报，省级管理部门审核公示后入库。',
          batches:[
            { name:'2026年度评价', start:'2026-09-20', end:'2026-10-15' }
          ] },
        { id:'CD_SZJJ',  projType:'szjj',    name:'成都市数字经济应用场景补贴', dept:'成都市新经济发展委员会', level:'市级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'' },
          effective:'2024-06-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:80}],
          content:'成都市新经济委对本地企业开放城市数字化转型应用场景，对入选场景建设项目给予补贴。\n\n一、支持方向\n智慧治理、智能制造、智慧医疗等领域的数字经济应用示范项目，企业上年度研发投入不低于80万元。\n\n二、支持标准\n按项目实际投资额的20%给予最高300万元补贴。',
          batches:[
            { name:'2026年第二批', start:'2026-10-01', end:'2026-10-18' }
          ] },
        { id:'TFQ_JCL',  projType:'ipcj',    name:'天府新区集成电路设计企业奖励', dept:'四川天府新区创新发展局', level:'区县级', industry:'信息技术', policyType:'declaration',
          region:{ province:'四川省', city:'成都市', district:'天府新区' },
          effective:'2025-01-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:4}],
          content:'四川天府新区对区内集成电路设计企业给予经营贡献奖励与流片补贴。\n\n一、支持对象\n注册纳税在天府新区、从事集成电路设计的企业，研发人员占比不低于4%。\n\n二、支持标准\n对首次完成全掩膜工程产品流片的企业，按流片费用的30%给予最高500万元奖励。',
          batches:[
            { name:'2026年度', start:'2026-10-05', end:'2026-10-25' }
          ] },
        { id:'CQ_ZZX',   projType:'jgsb',    name:'重庆市中小微企业转型升级补贴', dept:'重庆市经济和信息化委员会', level:'市级', industry:'通用', policyType:'declaration',
          region:{ province:'重庆市', city:'', district:'' },
          effective:'2023-09-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:500}],
          content:'重庆市经信委支持中小微企业实施智能化改造与转型升级，对符合条件的技改项目给予补贴。\n\n一、支持对象\n在重庆市注册、年营业收入不低于500万元的中小微工业企业。\n\n二、支持标准\n按项目设备投资额的15%给予最高100万元补贴。',
          batches:[
            { name:'2026年度', start:'2026-09-15', end:'2026-10-12' }
          ] },
        { id:'XA_RD',    projType:'rdbt',    name:'西安市企业研发机构建设补贴', dept:'西安市科学技术局', level:'市级', industry:'信息技术', policyType:'declaration',
          region:{ province:'陕西省', city:'西安市', district:'' },
          effective:'2024-03-01', expire:'',
          conditions:[{type:'projectInvest',op:'>=',val:150}],
          content:'西安市科技局鼓励企业建设市级工程技术研究中心和企业研发中心，对新认定机构给予补贴。\n\n一、认定条件\n企业上年度研发项目投入不低于150万元，研发人员占职工总数比例不低于10%。\n\n二、支持标准\n对新认定的市级企业研发机构给予50万元一次性建设补贴。',
          batches:[
            { name:'2026年度认定', start:'2026-10-10', end:'2026-11-10' }
          ] },
        { id:'HZ_ZXT',   projType:'zjtx',    name:'杭州市专精特新中小企业培育奖励', dept:'杭州市经济和信息化局', level:'市级', industry:'信息技术', policyType:'declaration',
          region:{ province:'浙江省', city:'杭州市', district:'' },
          effective:'2024-05-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:3}],
          content:'杭州市经信局对纳入专精特新培育库的企业给予分档奖励，推动中小企业走专业化发展道路。\n\n一、培育条件\n企业在杭注册经营三年以上，上年度研发投入强度不低于3%，主导产品在细分市场占有率位居前列。\n\n二、奖励标准\n对首次认定为省级专精特新中小企业的给予30万元奖励，专精特新“小巨人”企业给予100万元奖励。',
          batches:[
            { name:'2026年度', start:'2026-10-01', end:'2026-10-31' }
          ] },
        { id:'WH_AI',    projType:'szjj',    name:'武汉市人工智能产业应用奖励', dept:'武汉市经济和信息化局', level:'市级', industry:'信息技术', policyType:'declaration',
          region:{ province:'湖北省', city:'武汉市', district:'' },
          effective:'2025-03-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:100}],
          content:'武汉市经信局推动人工智能技术与实体经济融合，对示范应用项目给予奖励。\n\n一、支持对象\n在武汉市注册、上年度研发投入不低于100万元，开展人工智能融合应用的企业。\n\n二、支持标准\n按项目投入的30%给予最高200万元奖励，单个企业每年限报一个项目。',
          batches:[
            { name:'2026年度', start:'2026-10-15', end:'2026-11-15' }
          ] },
        { id:'JS_SKD',   projType:'kjzx',    name:'江苏省苏科贷风险补偿备选库入库', dept:'江苏省科学技术厅', level:'省级', industry:'通用', policyType:'declaration',
          region:{ province:'江苏省', city:'', district:'' },
          effective:'2023-01-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:1000}],
          content:'江苏省科技厅设立苏科贷风险补偿资金池，引导合作银行为科技型中小企业提供低息贷款。\n\n一、入库条件\n在江苏省内注册、年销售收入不低于1000万元，具有研发活动的科技型企业。\n\n二、支持方式\n入库企业可获得单户最高1000万元、利率不超过LPR+50BP的信用贷款支持。',
          batches:[
            { name:'2026年第三批', start:'2026-09-01', end:'2026-10-09' }
          ] },
        { id:'HN_JCS',   name:'长沙市工程技术研究中心认定', dept:'长沙市科学技术局', level:'市级', industry:'高端装备', policyType:'declaration',
          region:{ province:'湖南省', city:'长沙市', district:'' },
          effective:'2024-01-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:3},{type:'ipOwned',op:'==',val:true}],
          content:'长沙市科技局开展市级工程技术研究中心认定，强化企业创新平台建设。\n\n一、认定条件\n企业上年度研发投入强度不低于3%，拥有自主知识产权，研发场地与设备满足研发需要。\n\n二、支持政策\n对新认定的市级工程中心给予20万元组建经费支持，并优先推荐省级平台申报。',
          batches:[
            { name:'2026年度认定', start:'2026-10-06', end:'2026-10-22' }
          ] },
        { id:'NATION_GREEN', name:'国家级绿色工厂名单评价', dept:'工业和信息化部', level:'国家级', industry:'高端装备', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2024-02-01', expire:'',
          conditions:[{type:'rdRatio',op:'>=',val:3}],
          content:'工信部依据《绿色工厂评价通则》组织开展国家级绿色工厂遴选，入选企业纳入绿色制造名单并享受配套政策支持。\n\n一、评价条件\n企业依法设立、近三年无重大安全环保违法记录，单位产品能耗达到行业先进值，研发投入强度不低于3%。\n\n二、支持措施\n入选国家级绿色工厂后，可在工业转型升级资金、绿色信贷等方面获得优先支持。',
          batches:[
            { name:'2026年度推荐', start:'2026-09-01', end:'2026-10-18' }
          ] },
        { id:'GD_GCGX',  name:'广东省工程技术研究开发中心认定', dept:'广东省科学技术厅', level:'省级', industry:'信息技术', policyType:'declaration',
          region:{ province:'广东省', city:'', district:'' },
          effective:'2024-04-01', expire:'',
          conditions:[{type:'rdInvest',op:'>=',val:200}],
          content:'广东省科技厅组织省级工程技术研究开发中心认定，支持企业建立高水平研发平台。\n\n一、认定条件\n企业在广东省内注册、上年度研发投入不低于200万元，拥有相对固定的研发团队和场地设备。\n\n二、支持政策\n对新认定的省级工程中心，各地市给予20-100万元配套经费支持，并优先承担省级科技计划项目。',
          batches:[
            { name:'2026年度认定', start:'2026-10-12', end:'2026-11-20' }
          ] },
        // === 以下为税收减免/政策性质类（ssjh，弥补默认库唯一缺的业务类型） ===
        { id:'SSJH_XWXH', projType:'ssjh', name:'小型微利企业所得税减免申报', dept:'国家税务总局', level:'国家级', industry:'通用', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2024-01-01', expire:'2027-12-31',
          conditions:[{type:'revenue',op:'<=',val:3000},{type:'employees',op:'<=',val:300}],
          content:'财政部、税务总局关于进一步支持小微企业和个体工商户发展的有关政策公告：\n\n一、优惠内容\n对年应纳税所得额不超过300万元的小型微利企业，减按25%计入应纳税所得额，按20%的税率缴纳企业所得税（实际税负5%）。\n\n二、适用条件\n小型微利企业，是指从事国家非限制和禁止行业，且同时符合年度应纳税所得额不超过300万元、从业人数不超过300人、资产总额不超过5000万元等三个条件的企业。\n\n三、申报方式\n企业在年度汇算清缴时通过填报《企业所得税年度纳税申报表》相关栏目自行申报享受，留存备查资料。',
          batches:[
            { name:'2026年度汇算清缴', start:'2027-01-01', end:'2027-05-31' }
          ] },
        // === 以下为全新业务类型，用于演示"新增项目→选类型→AI 生成"完整流程 ===
        { id:'RJQR_NAT',  projType:'rjqr',   name:'软件企业认定管理办法', dept:'工信部', level:'国家级', industry:'信息技术', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2024-01-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:1000},{type:'rdRatio',op:'>=',val:0.05}],
          content:'为规范软件企业认定工作，推动软件产业高质量发展，工信部修订了《软件企业认定管理办法》：\n\n一、认定条件\n在我国境内依法设立的法人企业，以软件产品开发、相关信息技术服务为主要业务，上年度软件产品开发销售收入占总收入比例不低于 50%。\n\n二、优惠政策\n经认定的软件企业享受所得税"两免三减半"优惠政策（第一年至第二年免征企业所得税，第三年至第五年按照 25% 的法定税率减半征收）。\n\n三、申报方式\n每年 3-6 月通过"全国软件和信息技术服务业统计调查"平台在线申报，需提交软件产品著作权登记证书、审计报告、社保缴纳证明等材料。',
          batches:[
            { name:'2026年度认定', start:'2026-03-01', end:'2026-06-30' }
          ] },
        { id:'CXZX_QY',  projType:'cxzxqx', name:'创新型中小企业评价与培育办法', dept:'工信部', level:'国家级', industry:'通用', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2023-03-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:1000},{type:'inventionPatent',op:'>=',val:1}],
          content:'工业和信息化部印发《创新型中小企业评价与培育办法》，加快培育创新型中小企业梯队：\n\n一、评价标准\n创新型中小企业评价满分为 100 分，需同时满足以下基本条件：在我国境内依法注册、连续经营 3 年以上、未发生重大违法违规行为。评价指标包括专业化（25分）、精细化（15分）、特色化（20分）、新颖化（40分）四个方面，得分 60 分以上通过评价。\n\n二、支持政策\n通过评价的企业纳入创新型中小企业库，在融资对接、市场开拓、技术创新、人才培养等方面给予优先支持；并可进一步申请专精特新中小企业认定。\n\n三、申报方式\n企业自愿登录优质中小企业梯度培育平台（https://zqxxfb.miit.gov.cn）进行自评，填报真实有效的评价数据。',
          batches:[
            { name:'2026年度评价', start:'2026-06-01', end:'2026-11-30' }
          ] },
        { id:'GREEN_FACT', projType:'gzlc',  name:'国家级绿色工厂评价实施方案', dept:'工信部', level:'国家级', industry:'通用', policyType:'declaration',
          region:{ province:'全国', city:'', district:'' },
          effective:'2024-01-01', expire:'',
          conditions:[{type:'revenue',op:'>=',val:5000}],
          content:'工业和信息化部开展国家级绿色工厂评价，推进制造业绿色低碳转型：\n\n一、评价范围\n钢铁、有色金属、化工、建材、机械、纺织、食品、造纸等重点行业的制造业工厂。\n\n二、评价指标\n绿色工厂评价指标体系包括基础设施、管理体系、能源与资源投入、产品、环境排放、绩效 6 个一级指标，要求企业满足近三年无重大环境违法违规记录，单位产品能耗、水耗、固废排放量等指标处于行业先进水平。\n\n三、支持政策\n获评国家级绿色工厂的企业，纳入绿色制造名单，在绿色信贷、绿色债券、项目申报、政府采购等方面给予倾斜支持。\n\n四、申报方式\n每年 3-5 月由地方工信部门组织推荐，企业按属地化原则通过省级工信部门报送申报材料。',
          batches:[
            { name:'2026年度评价', start:'2026-03-15', end:'2026-05-31' }
          ] },
        // === 以下为通知/公告类政策（无申报批次，用于区分展示） ===
        { id:'NOTICE_202602', name:'关于印发《优质中小企业梯度培育管理办法》的通知', dept:'工业和信息化部', level:'国家级', industry:'通用', policyType:'notice',
          region:{ province:'全国', city:'', district:'' },
          effective:'2026-02-10', expire:'', conditions:[],
          content:'为贯彻落实党中央、国务院关于促进中小企业发展的决策部署，加强优质中小企业梯度培育，推动中小企业高质量发展，工业和信息化部制定了《优质中小企业梯度培育管理办法》，现印发给你们，请认真贯彻执行。\n\n本办法所称优质中小企业，是指创新能力强、专注细分市场、成长性好的中小企业，包括创新型中小企业、专精特新中小企业和专精特新"小巨人"企业三个层次。\n\n一、创新型中小企业\n创新型中小企业是指具有较高专业化水平、较强创新能力和发展潜力的中小企业。评价标准由省级中小企业主管部门制定并组织实施。\n\n二、专精特新中小企业\n专精特新中小企业是指专业化、精细化、特色化、新颖化特征明显，创新能力强、发展质量好的中小企业。认定标准由工业和信息化部另行制定。\n\n三、专精特新"小巨人"企业\n专精特新"小巨人"企业是指专精特新中小企业中，主营业务突出、竞争能力强、成长性好、专注于细分市场的"单打冠军"企业。认定标准由工业和信息化部另行制定。\n\n本办法自印发之日起施行。' },
        { id:'NOTICE_202603', name:'财政部 税务总局关于进一步完善研发费用税前加计扣除政策的公告', dept:'财政部 税务总局', level:'国家级', industry:'通用', policyType:'notice',
          region:{ province:'全国', city:'', district:'' },
          effective:'2026-03-05', expire:'', conditions:[],
          content:'为进一步激励企业加大研发投入，支持科技创新，财政部、国家税务总局现就企业研发费用税前加计扣除政策有关问题公告如下：\n\n一、企业开展研发活动中实际发生的研发费用，未形成无形资产计入当期损益的，在按规定据实扣除的基础上，自2026年1月1日起，再按照实际发生额的120%在税前加计扣除；形成无形资产的，按照无形资产成本的240%在税前摊销。\n\n二、本公告所称研发费用，是指企业开展研发活动中实际发生的与研发活动直接相关的各项费用，具体范围按照现有规定执行。\n\n三、本公告自2026年1月1日起执行。此前发布的相关规定与本公告不一致的，以本公告为准。' },
        { id:'NOTICE_SC_202601', name:'四川省经济和信息化厅关于开展专精特新"小巨人"企业培育工作的通知', dept:'四川省经济和信息化厅', level:'省级', industry:'通用', policyType:'notice',
          region:{ province:'四川省', city:'', district:'' },
          effective:'2026-01-28', expire:'', conditions:[],
          content:'四川省经济和信息化厅就开展专精特新"小巨人"企业培育工作通知如下：\n\n一、培育目标\n"十四五"期间，力争全省专精特新"小巨人"企业数量达到200家以上。\n\n二、培育重点\n聚焦全省特色优势产业，重点培育新一代信息技术、高端装备、新材料、新能源、航空航天等领域的专精特新"小巨人"企业。\n\n三、工作安排\n各市（州）经信局负责组织本地区企业申报，省经济和信息化厅将组织专家评审并公示。具体申报时间和要求另行通知。\n\n请各市（州）经信局高度重视，认真组织好本地区的培育申报工作。' }
    ];

    /** 规整单条政策（含申报批次、所属地区、显式类型） */
    function _normalizePolicy(p) {
        var rg = (p.region && typeof p.region === 'object') ? p.region : {};
        var province = rg.province || (p.level === '国家级' ? '全国' : '四川省');
        // policyType：优先用显式字段；旧数据无此字段时，按 batches/conditions 推断
        var policyType = p.policyType;
        if (!policyType) {
            var hasBatches = Array.isArray(p.batches) && p.batches.length > 0;
            var hasConds = Array.isArray(p.conditions) && p.conditions.length > 0;
            policyType = (hasBatches || hasConds) ? 'declaration' : 'notice';
        }
        // 保留调用方已有字段（如 docNo / infoType / source / _ai），避免保存后字段丢失
        return Object.assign({}, p, {
            id: p.id,
            name: p.name,
            dept: p.dept || '',
            level: p.level || '国家级',
            industry: p.industry || '',
            policyType: policyType,
            // 上架状态：draft 草稿 | published 已发布 | offline 已下架（旧数据默认已发布）
            status: (p.status === 'pending' ? 'published' : (p.status || 'published')),
            // 来源：contrib 企业贡献 | manual 手动新增 | crawler 自动采集（旧数据按标记回退）
            sourceType: p.sourceType || (p._contrib ? 'contrib' : 'manual'),
            region: {
                province: province,
                city: rg.city || '',
                district: rg.district || ''
            },
            effective: p.effective || '',
            expire: p.expire || '',
            content: p.content || '',
            conditions: Array.isArray(p.conditions) ? p.conditions : [],
            batches: Array.isArray(p.batches)
                ? p.batches.filter(function(b){ return b && b.end; })
                    .map(function(b){ return { name: b.name || '申报批次', start: b.start || '', end: b.end || '' }; })
                : []
        });
    }

    /** 读取政策库（旧数据无 batches 时，按政策 id 合并默认批次做一次迁移；缺 region 时按默认种子补齐；新增默认种子自动追加） */
    function loadPolicyLibrary() {
        const data = _read(KEYS.POLICY_LIBRARY, null);
        const isEmpty = (!data || !Array.isArray(data) || data.length === 0);
        const src = isEmpty ? DEFAULT_POLICY_LIBRARY : data.filter(p => p && p.id && p.name);
        // 旧版本数据：全部政策都没有 batches 字段时，用默认种子的批次按 id 补齐（不影响用户自建政策）
        const needBatchMerge = !isEmpty && src.every(function(p){ return !Array.isArray(p.batches); });
        const defaultBatchMap = {};
        if (needBatchMerge) {
            DEFAULT_POLICY_LIBRARY.forEach(function(p){ defaultBatchMap[p.id] = p.batches; });
        }
        // 旧版本数据：政策缺 region 字段时，用默认种子的地区按 id 补齐（惰性内存迁移，后台保存时才持久化）
        const defaultRegionMap = {};
        DEFAULT_POLICY_LIBRARY.forEach(function(p){ defaultRegionMap[p.id] = p.region; });
        const result = src.map(function(p) {
            var np = _normalizePolicy(p);
            if (needBatchMerge && defaultBatchMap[p.id] && np.batches.length === 0) {
                np.batches = defaultBatchMap[p.id].map(function(b){ return { name:b.name, start:b.start, end:b.end }; });
            }
            if (!p.region && defaultRegionMap[p.id]) {
                np.region = { province: defaultRegionMap[p.id].province, city: defaultRegionMap[p.id].city, district: defaultRegionMap[p.id].district };
            }
            return np;
        });
        // 追加默认种子中新增的政策（用户已有旧数据时也能看到新种子，不覆盖用户自建政策）
        const existingIds = new Set(result.map(function(p){ return p.id; }));
        DEFAULT_POLICY_LIBRARY.forEach(function(p){
            if (!existingIds.has(p.id)) result.push(_normalizePolicy(p));
        });
        return result;
    }

    /** 保存政策库 */
    function savePolicyLibrary(list) {
        if (!Array.isArray(list)) return false;
        const cleaned = list.filter(p => p && p.id && p.name).map(_normalizePolicy);
        return _write(KEYS.POLICY_LIBRARY, cleaned);
    }

    // ========== 自动采集源配置 ==========
    const CRAWLER_SCOPES = ['政策发布', '申报通知', '公示公告', '政策解读'];
    const DEFAULT_CRAWLER_SOURCES = [
        { id: 'S01', name: '科技部官网', type: 'RSS 订阅', url: 'www.most.gov.cn', scope: CRAWLER_SCOPES.slice(), freq: '每小时', keywords: '', enabled: true, status: 'ok', lastAt: '10-12 08:00', today: 2 },
        { id: 'S02', name: '工信部官网', type: '爬虫', url: 'www.miit.gov.cn', scope: CRAWLER_SCOPES.slice(), freq: '每小时', keywords: '', enabled: true, status: 'ok', lastAt: '10-12 08:00', today: 1 },
        { id: 'S03', name: '省科技厅', type: '爬虫', url: 'kjt.zj.gov.cn', scope: ['政策发布', '申报通知', '公示公告'], freq: '每天', keywords: '', enabled: true, status: 'ok', lastAt: '10-12 07:30', today: 3 },
        { id: 'S04', name: '市科技局 / 发改委', type: 'RSS 订阅', url: 'kjj.hz.gov.cn', scope: ['申报通知', '公示公告'], freq: '每 6 小时', keywords: '', enabled: true, status: 'warn', lastAt: '10-11 22:00', today: 0 }
    ];
    /** 读取采集源配置（未配置时返回默认源） */
    function loadCrawlerSources() {
        const data = _read(KEYS.CRAWLER_SOURCES, null);
        const src = Array.isArray(data) ? data : DEFAULT_CRAWLER_SOURCES;
        return src.filter(s => s && s.id).map(s => ({
            id: s.id,
            name: s.name || '',
            type: s.type === 'RSS 订阅' ? 'RSS 订阅' : '爬虫',
            url: s.url || '',
            scope: (Array.isArray(s.scope) && s.scope.length) ? s.scope.filter(x => CRAWLER_SCOPES.indexOf(x) > -1) : CRAWLER_SCOPES.slice(),
            freq: s.freq || '每小时',
            keywords: s.keywords || '',
            enabled: s.enabled !== false,
            status: s.status === 'warn' ? 'warn' : 'ok',
            lastAt: s.lastAt || '',
            today: Number(s.today) || 0
        }));
    }
    /** 保存采集源配置 */
    function saveCrawlerSources(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.CRAWLER_SOURCES, list);
    }

    // ========== 企业画像字典（所属产业 / 企业资质） ==========
    // 产业字典改为二级结构：一级产业（isParent）+ 二级细分类（parent 指向一级名称）
    const DEFAULT_IND_TREE = [
        ['新一代信息技术产业', ['下一代信息网络产业', '电子核心产业', '人工智能', '数字创意技术设备制造']],
        ['高端装备制造产业', ['智能制造装备产业', '轨道交通装备产业']],
        ['新材料产业', ['先进钢铁材料', '先进有色金属材料', '先进石化化工新材料', '先进无机非金属材料', '高性能纤维及制品和复合材料', '前沿新材料', '先进煤基化工新材料制造']],
        ['生物产业', ['生物医药产业', '生物医学工程产业', '生物农业及相关产业', '生物质能产业', '其他生物业']],
        ['新能源汽车产业', ['新能源汽车整车制造', '新能源汽车装置、配件制造', '新能源汽车相关设施制造', '新能源汽车相关服务']],
        ['新能源产业', ['核电产业', '风能产业', '太阳能产业', '生物质能及其他新能源产业', '智能电网产业', '煤基新型燃料制造', '氢能产业']],
        ['绿色环保产业', ['高效节能产业', '先进环保产业', '资源循环利用产业']],
        ['航空航天产业', ['航空装备产业', '卫星及应用产业']],
        ['海洋装备产业', ['海洋装备制造', '深海石油钻探设备制造', '其他海洋相关设备与产品制造', '海洋环境监测与探测装备制造', '海水淡化活动']]
    ];
    const DEFAULT_IND_DICT = [];
    DEFAULT_IND_TREE.forEach(function(g) {
        DEFAULT_IND_DICT.push({ name: g[0], isParent: true, enabled: true });
        g[1].forEach(function(n) { DEFAULT_IND_DICT.push({ name: n, parent: g[0], enabled: true }); });
    });
    const DEFAULT_QUAL_DICT = ['高新技术企业','专精特新中小企业','专精特新"小巨人"企业','科技型中小企业','创新型中小企业','单项冠军','技术中心','工业设计中心','工程技术中心','工程实验室','重点实验室','院士专家工作站','博士后工作站','制造业创新中心','技术创新示范企业','获得科研立项/大赛奖励','参展企业','总部企业','参与标准化工作','技术先进型服务企业','工业设计奖','重点软件企业','工业互联网企业','中小企业公共服务示范平台','市科学技术奖','中国500强','世界500强','著名商标','驰名商标','知名品牌','老字号'];
    function _normDict(list, fallback) {
        const arr = Array.isArray(list) && list.length ? list : fallback;
        return arr.filter(function(it) { return it && String(it.name || '').trim(); }).map(function(it) {
            return {
                name: String(it.name).trim(),
                enabled: it.enabled !== false,
                parent: String(it.parent || '').trim(),
                isParent: !!it.isParent
            };
        });
    }
    /** 读取企业画像字典（未配置时返回默认字典） */
    function loadProfileDict() {
        const data = _read(KEYS.PROFILE_DICT, null) || {};
        let industries = _normDict(data.industries, DEFAULT_IND_DICT);
        // 旧版为一级平铺列表：升级为二级结构（一次性替换为默认层级，保留企业资质自定义）
        const legacyFlat = Array.isArray(data.industries) && data.industries.length &&
            !industries.some(function(x) { return x.isParent || x.parent; });
        if (legacyFlat && !_read('ceyuan_mig_ind_tree', null)) {
            industries = _normDict(DEFAULT_IND_DICT, []);
            _write(KEYS.PROFILE_DICT, {
                industries: industries,
                qualifications: _normDict(data.qualifications, DEFAULT_QUAL_DICT.map(function(n) { return { name: n, enabled: true }; }))
            });
            _write('ceyuan_mig_ind_tree', 1);
        }
        // 产业层级 v2：按最新分类标准修订名称并补充细分类（企业资质保持自定义）
        if (!_read('ceyuan_mig_ind_tree_v2', null)) {
            industries = _normDict(DEFAULT_IND_DICT, []);
            _write(KEYS.PROFILE_DICT, {
                industries: industries,
                qualifications: _normDict(data.qualifications, DEFAULT_QUAL_DICT.map(function(n) { return { name: n, enabled: true }; }))
            });
            _write('ceyuan_mig_ind_tree_v2', 2);
        }
        return {
            industries: industries,
            qualifications: _normDict(data.qualifications, DEFAULT_QUAL_DICT.map(function(n) { return { name: n, enabled: true }; }))
        };
    }
    /** 保存企业画像字典 */
    function saveProfileDict(dict) {
        if (!dict) return false;
        const d = loadProfileDict();
        return _write(KEYS.PROFILE_DICT, {
            industries: _normDict(dict.industries, d.industries),
            qualifications: _normDict(dict.qualifications, d.qualifications)
        });
    }

    /** 内部：把旧结构（按页签存的 labels）拍平为统一字段分组 */
    function _legacyFields(rec) {
        const groups = [];
        const labels = rec.labels || {};
        Object.keys(labels).forEach(function(k) {
            (labels[k] || []).forEach(function(g) { groups.push(g); });
        });
        return groups;
    }

    /** 内部：读取企业档案记录列表（兼容早期按页签存储的结构） */
    function _loadEnterpriseRecords() {
        const d = _read(KEYS.ENTERPRISE_PROFILE, null);
        if (!d) return [];
        let list = [];
        if (Array.isArray(d.records)) {
            list = d.records;
        } else if (d.tabs && typeof d.tabs === 'object') {
            // 旧结构：{ tabs: { 页签: { name, labels/fields, inputs } } }
            Object.keys(d.tabs).forEach(function(k) {
                const v = d.tabs[k];
                if (v && typeof v === 'object') list.push(Object.assign({ id: 'ent_' + k }, v));
            });
            if (!list.length) list = [d];
        } else {
            list = [d];
        }
        const out = list.map(function(r) {
            const fields = _mergeFields(Array.isArray(r.fields) ? r.fields : _legacyFields(r), []);
            // 信用代码兜底：旧档案可能只在字段项里存了「统一社会信用代码」，读取时回填到记录级
            let code = String(r.code || r.creditCode || '').trim();
            if (!code) {
                fields.forEach(function(g) {
                    (g.items || []).forEach(function(it) {
                        if (!code && String(it.label || '').indexOf('信用代码') >= 0 && String(it.value || '').trim()) {
                            code = String(it.value).trim();
                        }
                    });
                });
            }
            return {
                id: r.id || 'ent_legacy',
                name: String(r.name || '').trim(),
                code: code,
                source: String(r.source || '').trim(),
                fields: fields,
                inputs: r.inputs || {},
                createdAt: r.createdAt || r.updatedAt || '',
                createdBy: r.createdBy || '',
                updatedAt: r.updatedAt || ''
            };
        });
        // 旧数据同一企业可能按页签存了多条，读取时合并：
        // 双方都有统一社会信用代码时按代码判定同一企业，否则按名称（兼容无代码的雷达档案）
        const merged = [];
        out.forEach(function(rec) {
            const same = merged.find(function(x) {
                if (rec.code && x.code) return String(x.code).toUpperCase() === String(rec.code).toUpperCase();
                return !!rec.name && x.name === rec.name && (!rec.code || !x.code);
            });
            if (!same) { merged.push(rec); return; }
            same.fields = _mergeFields(same.fields, rec.fields);
            same.inputs = _mergeInputs(same.inputs, rec.inputs);
            if (!same.code && rec.code) same.code = rec.code;
            if (String(rec.updatedAt) > String(same.updatedAt)) same.updatedAt = rec.updatedAt;
        });
        return merged;
    }

    /** 内部：当前操作人（取登录态，用于字段确认与变更留痕） */
    function _currentOperator() {
        try {
            const raw = global.localStorage.getItem('ceyuan_member_profile');
            if (raw) {
                const d = JSON.parse(raw);
                if (d && (d.contact || d.phone)) return String(d.contact || d.phone);
            }
        } catch (e) {}
        return '未知用户';
    }

    /** 内部：字段级合并（同名同义字段覆盖，新字段追加，空值不覆盖） */
    function _mergeFields(existing, incoming, operator) {
        // 跨模块同义字段/分组归并，避免雷达与测评各存一份
        const ALIAS = { '企业名称': '企业全称', '核心技术所属产业': '所属行业' };
        const GROUP_ALIAS = { '基本信息': '基本情况' };
        const canonLabel = function (l) { return ALIAS[l] || l; };
        const canonGroup = function (g) { return GROUP_ALIAS[g] || g; };
        let groups = (Array.isArray(existing) ? existing : []).map(function(g) {
            return { group: g.group, items: (g.items || []).map(function(it) { return { label: it.label, value: it.value, status: it.status, source: it.source, confirmedBy: it.confirmedBy, confirmedAt: it.confirmedAt, history: it.history || [] }; }) };
        });
        // 归并历史数据中重复的分组/字段（同名分组合并，同名字段保留已有值并合并变更记录）
        const dedup = [];
        groups.forEach(function(g) {
            let target = dedup.find(function(x) { return canonGroup(x.group || '其他') === canonGroup(g.group || '其他'); });
            if (!target) { target = { group: canonGroup(g.group || '其他'), items: [] }; dedup.push(target); }
            (g.items || []).forEach(function(it) {
                const lab = canonLabel(it.label);
                const ex = target.items.find(function(y) { return canonLabel(y.label) === lab; });
                if (!ex) { target.items.push(Object.assign({}, it, { label: lab })); return; }
                const nv = String(it.value === undefined || it.value === null ? '' : it.value).trim();
                if (nv && nv !== '未选择' && String(ex.value) !== nv) ex.value = it.value;
                if (it.status === 'confirmed' && ex.status !== 'confirmed') {
                    ex.status = 'confirmed'; ex.confirmedBy = it.confirmedBy; ex.confirmedAt = it.confirmedAt;
                }
                ex.history = (ex.history || []).concat(it.history || []).slice(-20);
            });
        });
        groups = dedup;
        (Array.isArray(incoming) ? incoming : []).forEach(function(g) {
            if (!g) return;
            (g.items || []).forEach(function(it) {
                if (!it) return;
                const val = String(it.value === undefined || it.value === null ? '' : it.value).trim();
                if (!val || val === '未选择') return;
                const label = canonLabel(it.label);
                // 先按字段名全表匹配：同名同义字段直接覆盖，不因分组名不同而重复
                let old = null;
                groups.some(function(x) {
                    const hit = x.items.find(function(y) { return canonLabel(y.label) === label; });
                    if (hit) { old = hit; return true; }
                    return false;
                });
                if (old) {
                    if (String(old.value) !== val) {
                        // 值发生变化 → 记录变更留痕，并恢复为待确认
                        old.history = (old.history || []).concat([{ at: new Date().toISOString(), by: operator || '', from: String(old.value), to: val }]).slice(-20);
                        old.value = val;
                        old.status = 'pending';
                        delete old.confirmedAt;
                        delete old.confirmedBy;
                    }
                    return;
                }
                // 无同名字段则追加到对应分组（分组名做同义归并）
                let target = groups.find(function(x) { return canonGroup(x.group) === canonGroup(g.group); });
                if (!target) {
                    target = { group: g.group || '其他', items: [] };
                    groups.push(target);
                }
                target.items.push({ label: label, value: val, status: it.status || 'pending', source: it.source || '', history: [] });
            });
        });
        return groups.filter(function(g) { return g.items && g.items.length; });
    }

    /** 内部：原始字段合并（新值非空才覆盖） */
    function _mergeInputs(existing, incoming) {
        const out = Object.assign({}, existing || {});
        Object.keys(incoming || {}).forEach(function(k) {
            const v = incoming[k];
            const empty = v === undefined || v === null || v === '' ||
                (Array.isArray(v) && !v.length);
            if (!empty) out[k] = v;
        });
        return out;
    }

    /** 读取企业档案列表（按最近更新倒序，供运营后台「企业档案」列表使用） */
    function loadEnterpriseList() {
        return _loadEnterpriseRecords().slice().sort(function(a, b) {
            return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
    }

    /** 读取单个企业档案：传 id / 企业名称 / 统一社会信用代码，不传则返回最近更新的一条
     *  关联优先级：id → 统一社会信用代码 → 企业名称（同名时优先未登记代码或代码一致的记录，避免串档） */
    function loadEnterpriseProfile(key, code) {
        const list = loadEnterpriseList();
        const k = String(key === undefined || key === null ? '' : key).trim();
        const c = String(code === undefined || code === null ? '' : code).trim().toUpperCase();
        let rec = null;
        if (k) rec = list.find(function(r) { return r.id === k; });
        if (!rec && c) rec = list.find(function(r) { return String(r.code || '').toUpperCase() === c; });
        if (!rec && k) {
            rec = list.find(function(r) { return r.name === k && (!c || !r.code || String(r.code || '').toUpperCase() === c); }) ||
                list.find(function(r) { return r.name === k; });
        }
        return rec
            ? { id: rec.id, name: rec.name || '', code: rec.code || '', source: rec.source || '', fields: rec.fields || [], inputs: rec.inputs || {}, createdAt: rec.createdAt || '', createdBy: rec.createdBy || '', updatedAt: rec.updatedAt || '' }
            : { id: '', name: '', code: '', source: '', fields: [], inputs: {}, createdAt: '', createdBy: '', updatedAt: '' };
    }

    /** 内部：从档案载荷中提取统一社会信用代码（显式字段 → 注册/测评输入 → 字段标签兜底） */
    function _extractEnterpriseCode(payload) {
        const direct = payload.code || payload.creditCode ||
            (payload.inputs && (payload.inputs.formCreditCode || payload.inputs.creditCode));
        if (direct && String(direct).trim()) return String(direct).trim();
        let found = '';
        (payload.fields || []).forEach(function(g) {
            (g.items || []).forEach(function(it) {
                if (!found && String(it.label || '').indexOf('信用代码') >= 0 && String(it.value || '').trim()) {
                    found = String(it.value).trim();
                }
            });
        });
        return found;
    }

    /** 保存企业档案：唯一键优先级 —— ①信用代码 ②企业名称+注册地址 ③仅企业名称 */
    function saveEnterpriseProfile(payload) {
        if (!payload) return false;
        const list = _loadEnterpriseRecords();
        const name = String(payload.name || '').trim();
        const code = _extractEnterpriseCode(payload);
        const regAddr = String(payload.regAddress || (payload.inputs && payload.inputs.formRegPlace) || '').trim();
        let rec = payload.id ? list.find(function(r) { return r.id === payload.id; }) : null;
        // ① 优先：信用代码完全匹配
        if (!rec && code) rec = list.find(function(r) { return String(r.code || '').toUpperCase() === code.toUpperCase(); });
        // ② 次选：名称 + 注册地址都相同（没有信用代码时最稳的唯一键）
        if (!rec && name && regAddr) rec = list.find(function(r) {
            return r.name === name && String(r.regAddress || '').trim() === regAddr && (!code || !r.code || String(r.code || '').toUpperCase() === code.toUpperCase());
        });
        // ③ 兜底：仅名称相同（兼容旧数据 & 无注册地址的场景）
        if (!rec && name) rec = list.find(function(r) {
            return r.name === name && (!code || !r.code || String(r.code || '').toUpperCase() === code.toUpperCase())
                && (!regAddr || !r.regAddress || String(r.regAddress || '').trim() === regAddr);
        });
        if (!rec && !name) return false; // 名称为空不建档
        const operator = String(payload.operator || '') || _currentOperator();
        if (!rec) {
            rec = { id: 'ent_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, code: code, regAddress: regAddr, source: String(payload.source || ''), fields: [], inputs: {}, createdAt: new Date().toISOString(), updatedAt: '', createdBy: operator };
            list.push(rec);
        }
        if (name) rec.name = name;
        if (code) rec.code = code;
        if (regAddr) rec.regAddress = regAddr;
        if (payload.source) rec.source = String(payload.source);
        rec.fields = _mergeFields(rec.fields, payload.fields, operator);
        rec.inputs = _mergeInputs(rec.inputs, payload.inputs);
        rec.updatedAt = new Date().toISOString();
        const records = list.map(function(r) {
            return { id: r.id, name: r.name, code: r.code || '', regAddress: r.regAddress || '', source: r.source || '', fields: r.fields, inputs: r.inputs, createdAt: r.createdAt, createdBy: r.createdBy || '', updatedAt: r.updatedAt };
        });
        return _write(KEYS.ENTERPRISE_PROFILE, { records: records });
    }

    /** 确认企业档案字段（labels 省略则确认全部）：确认后报告与匹配才可采用该值 */
    function confirmEnterpriseFields(id, labels, operator) {
        const list = _loadEnterpriseRecords();
        const rec = list.find(function(r) { return r.id === id; });
        if (!rec) return false;
        const set = Array.isArray(labels) ? new Set(labels.map(String)) : null;
        const now = new Date().toISOString();
        const who = String(operator || '') || _currentOperator();
        (rec.fields || []).forEach(function(g) {
            (g.items || []).forEach(function(it) {
                if (!set || set.has(String(it.label))) { it.status = 'confirmed'; it.confirmedAt = now; it.confirmedBy = who; }
            });
        });
        rec.updatedAt = now;
        const records = list.map(function(r) {
            return { id: r.id, name: r.name, code: r.code || '', fields: r.fields, inputs: r.inputs, createdAt: r.createdAt, createdBy: r.createdBy || '', updatedAt: r.updatedAt };
        });
        return _write(KEYS.ENTERPRISE_PROFILE, { records: records });
    }

    /** 删除企业档案 */
    function deleteEnterpriseProfile(id) {
        const list = _loadEnterpriseRecords().filter(function(r) { return r.id !== id; });
        return _write(KEYS.ENTERPRISE_PROFILE, { records: list });
    }

    /** 申报批次状态：'open'申报中 | 'upcoming'未开始 | 'closed'已截止（today 由参数传入，默认今天） */
    function batchStatus(batch, today) {
        if (!batch || !batch.end) return 'closed';
        var t = today ? new Date(today) : new Date();
        t.setHours(0, 0, 0, 0);
        function d(s) { var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
        var end = d(batch.end);
        if (t.getTime() > end.getTime()) return 'closed';
        if (batch.start) {
            var start = d(batch.start);
            if (t.getTime() < start.getTime()) return 'upcoming';
        }
        return 'open';
    }

    // ========== 政策雷达：企业条件实时匹配引擎 ==========
    // 企业画像 enterprise = { industry:'信息技术', rdRatio:6, hiTechCert:'是', revenue:2000, region:'浙江杭州', ... }
    // 每条政策的 conditions 为阈值条件（如 rdRatio >= 5），引擎判断企业实际值是否满足
    function _normMatchOp(op) {
        return ({ '>=':'≥', '<=':'≤', '==':'=', '=':'=' })[op] || op;
    }
    function _normMatchVal(v) {
        if (v === true || v === 'true') return '是';
        if (v === false || v === 'false') return '否';
        return v;
    }

    /** 判断单个条件：返回 'hit' 满足 | 'fail' 不满足 | 'unknown' 企业未提供该指标 */
    function evaluatePolicyCondition(cond, entVal) {
        if (entVal === undefined || entVal === null || String(entVal).trim() === '') return 'unknown';
        var op = _normMatchOp(cond.op);
        var pv = _normMatchVal(cond.val);
        var ev = _normMatchVal(entVal);

        // 布尔/资质型：操作符本身即"是/否"
        if (op === '是') return String(ev) === '是' ? 'hit' : 'fail';
        if (op === '否') return String(ev) === '否' ? 'hit' : 'fail';

        // 数值型比较
        var numEnt = parseFloat(ev), numP = parseFloat(pv);
        if (!isNaN(numEnt) && !isNaN(numP)) {
            if (op === '≥') return numEnt >= numP ? 'hit' : 'fail';
            if (op === '≤') return numEnt <= numP ? 'hit' : 'fail';
            if (op === '=') return numEnt === numP ? 'hit' : 'fail';
        }

        // 文本型
        var sEnt = String(ev), sP = String(pv);
        if (op === '包含') return (sEnt.indexOf(sP) >= 0 || sP.indexOf(sEnt) >= 0) ? 'hit' : 'fail';
        // 等值（行业、规模、布尔资质等枚举）
        return sEnt === sP ? 'hit' : 'fail';
    }

    /**
     * 用企业画像匹配政策库
     * @returns [{ policy, total, hit, fail, unknown, score, details:[{label,op,val,unit,status}] }]
     * score = 命中条件数 / 政策条件总数 * 100；仅返回至少命中 1 条的政策，按分数降序
     */
    function matchPoliciesForEnterprise(enterprise) {
        enterprise = enterprise || {};
        var results = [];
        loadPolicyLibrary().forEach(function(p) {
            var conds = p.conditions || [];
            if (conds.length === 0) return;

            var hit = 0, fail = 0, unknown = 0;
            var details = conds.map(function(c) {
                var status = evaluatePolicyCondition(c, enterprise[c.type]);
                if (status === 'hit') hit++;
                else if (status === 'fail') fail++;
                else unknown++;
                return { type: c.type, op: _normMatchOp(c.op), val: _normMatchVal(c.val), status: status };
            });

            if (hit === 0) return; // 一条都不满足，不推荐
            results.push({
                policy: p,
                total: conds.length,
                hit: hit, fail: fail, unknown: unknown,
                score: Math.round(hit / conds.length * 100),
                details: details
            });
        });
        results.sort(function(a, b) { return b.score - a.score; });
        return results;
    }

    /**
     * 由企业档案（科创测评 / 政策雷达沉淀）构建雷达引擎口径的企业画像
     * 与销售 H5 条件采集保持同一套字段解析规则；未取到的字段留空，引擎会判为「待确认」
     * @returns { hit, name, profile, meta }
     */
    function buildRadarProfileFromEnterprise(name, code) {
        var out = {
            hit: false, name: String(name || '').trim(), profile: {},
            meta: { code: String(code || '').trim(), matchedBy: '', items: [], quals: [], foundedYears: null, coreProduct: '', socialStaff: null, scores: {} }
        };
        if (!out.name) return out;
        var rec = loadEnterpriseProfile(out.name, code);
        if (!rec || !rec.id) return out;
        out.hit = true;
        out.meta.recCode = rec.code || '';
        out.meta.updatedAt = rec.updatedAt || '';
        var codeKey = String(code || '').trim().toUpperCase();
        out.meta.matchedBy = (codeKey && String(rec.code || '').toUpperCase() === codeKey) ? 'creditCode' : 'name';

        var items = [];
        (rec.fields || []).forEach(function(g) { (g.items || []).forEach(function(it) { items.push(it); }); });
        out.meta.items = items;
        out.meta.recId = rec.id;
        // 未经确认的字段（系统带入/推断值），报告生成前必须核实
        out.meta.pendingLabels = items.filter(function(x) { return x.status !== 'confirmed'; }).map(function(x) { return x.label; });

        var fvAll = function(label) { return items.filter(function(x) { return String(x.label || '').indexOf(label) >= 0; }); };
        var fv = function(label) { var it = fvAll(label)[0]; return it ? String(it.value || '').trim() : ''; };
        var fvNum = function(label) {
            var t = fv(label).replace(/[^\d.\-]/g, '');
            if (!t) return null;
            var n = parseFloat(t);
            return isNaN(n) ? null : n;
        };
        // 财务指标合并串里取某科目的最后一年数值，如「营业收入：2023年5200、2024年6800」
        var finText = fv('财务指标') || fv('财务数据（单位');
        var pickYearly = function(kw) {
            if (!finText) return null;
            var seg = finText.split(/[；;]/).filter(function(s) { return s.indexOf(kw) >= 0; })[0];
            if (!seg) return null;
            var re = /\d{4}\s*年\s*([\d.]+)/g, m, last = null;
            while ((m = re.exec(seg)) !== null) last = m[1];
            if (last == null) return null;
            var n = parseFloat(last);
            return isNaN(n) ? null : n;
        };
        // 成立年限
        var foundedRaw = fv('成立时间') || fv('成立日期') || fv('注册时间') || fv('成立');
        var foundedYears = null;
        if (foundedRaw) {
            var d = new Date(foundedRaw.replace(/年|月/g, '-').replace(/日/g, ''));
            if (!isNaN(d.getTime())) foundedYears = Math.max(0, Math.floor((Date.now() - d.getTime()) / (365.25 * 86400000)));
        }
        var staff = fvNum('职工总数') != null ? fvNum('职工总数') : fvNum('企业员工总数');
        var rdStaff = fvNum('研发人员数量') != null ? fvNum('研发人员数量') : fvNum('研发人员');
        var revenue = fvNum('近一年营业收入') != null ? fvNum('近一年营业收入') : pickYearly('营业收入');
        var hiTechRevenue = pickYearly('高新技术产品');
        var rdFee = pickYearly('研发费用');
        var rdPct = fvNum('研发费用占比') != null ? fvNum('研发费用占比')
            : ((rdFee != null && revenue) ? Math.round(rdFee / revenue * 100) : null);
        var ipDirect = fvNum('有效知识产权');
        var ipI = fvNum('Ⅰ类知识产权');
        var ipII = fvNum('Ⅱ类知识产权');
        var ipCount = ipDirect != null ? ipDirect : ((ipI != null || ipII != null) ? (ipI || 0) + (ipII || 0) : null);
        var quals = fv('已获资质') ? fv('已获资质').split(/[、,，\/\s]+/).filter(Boolean) : [];
        var scoreOf = function(kw) {
            var hit = items.filter(function(x) { return String(x.label || '').indexOf(kw) >= 0 && String(x.label || '').indexOf('得分') >= 0; })[0];
            if (!hit) hit = items.filter(function(x) { return String(x.label || '').indexOf(kw) >= 0 && /\d+/.test(String(x.value || '')); })[0];
            if (!hit) return null;
            var n = parseFloat(String(hit.value).replace(/[^\d.]/g, ''));
            return isNaN(n) ? null : n;
        };

        out.profile = {
            duration: foundedYears,
            industry: fv('所属行业'),
            region: fv('注册地'),
            employees: staff,
            revenue: revenue,
            rdRatio: rdPct,
            hiTechRatio: (hiTechRevenue != null && revenue) ? Math.round(hiTechRevenue / revenue * 100) : null,
            rdInvest: rdFee,
            netAssets: pickYearly('净资产') != null ? pickYearly('净资产') : fvNum('净资产'),
            profit: pickYearly('净利润') != null ? pickYearly('净利润') : fvNum('净利润'),
            capital: fvNum('注册资本'),
            ipCount: ipCount,
            ipOwned: ipCount == null ? null : (ipCount > 0),
            qualification: quals.join(',')
        };
        out.meta.quals = quals;
        out.meta.foundedYears = foundedYears;
        out.meta.coreProduct = fv('核心产品') || fv('主导产品') || fv('主营产品') || fv('主营业务') || '';
        out.meta.socialStaff = fvNum('社保') || fvNum('参保') || staff;
        out.meta.scores = { gaoxin: scoreOf('高企'), zhuanjing: scoreOf('专精特新'), juren: scoreOf('小巨人') };
        return out;
    }

    // ========== 服务商城商品（后台「服务商品管理」维护，前台商城展示） ==========
    // status: 'on' 已上架 | 'off' 已下架 | 'draft' 草稿；featured: 是否首页推荐位
    // pricingMode: 'fixed' 一口价 | 'quote' 面议报价（可填参考价区间，留空显示「面议」）

    const DEFAULT_SERVICE_PRODUCTS = [
        { id:'SVC001', name:'高新技术企业认定全程辅导', category:'政策咨询', provider:'北京中科创服咨询有限公司', price:12800, oldPrice:18000, rating:4.9, sales:1280, icon:'fa-trophy', status:'on', featured:true,
          desc:'资深专家团队全程辅导，覆盖诊断、规划、材料撰写到答辩全流程，助力企业顺利通过高新技术企业认定。',
          tags:['限时特惠','金牌服务'],
          includes:['企业资质诊断与评估','知识产权规划布局','研发费用辅助账搭建','申报材料撰写与审核','专家预审与答辩辅导','后续维护与跟踪服务'],
          process:[{t:'合同签订',d:'付款后签署服务合同'},{t:'需求评估',d:'评估企业情况与申报条件'},{t:'方案制定',d:'定制申报方案'},{t:'材料准备',d:'撰写审核材料'},{t:'提交申报',d:'专家预审答辩'},{t:'跟踪维护',d:'后续政策服务'}],
          cases:[{company:'某智能制造有限公司',year:'2023年成功认定 · 国家级',result:'通过本服务完成高新技术企业认定，获得税收减免优惠累计320万元，并成功获得政府补贴资金80万元。'},{company:'某生物医药科技公司',year:'2023年成功认定 · 国家级',result:'知识产权布局由3项提升至15项，研发费用归集规范化，顺利通过评审。'}] },
        { id:'SVC002', name:'专精特新企业申报一站式服务', category:'申报代理', provider:'华策企业咨询服务有限公司', price:0, oldPrice:0, rating:4.8, sales:860, icon:'fa-star-o', status:'on', featured:true, pricingMode:'quote',
          priceRange:{ min:22000, max:60000 },
          desc:'梯度培育规划+全案撰写+答辩辅导，三年跟踪维护，助力企业迈入专精特新行列。',
          tags:['金牌服务','品质保证'],
          includes:['专精特新资质评估','梯度培育规划','申报材料全案撰写','专家内审与答辩','政策解读与培训','三年跟踪维护'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'资质评估',d:'对标评价体系出具评估表'},{t:'梯度规划',d:'制定梯度培育路径'},{t:'材料撰写',d:'全案申报材料编制'},{t:'内审答辩',d:'专家模拟评审'},{t:'跟踪维护',d:'三年持续跟踪服务'}],
          cases:[{company:'某精密制造企业',year:'2024年成功认定 · 省级专精特新',result:'补齐研发管理短板，主导产品细分市场占有率进入全省前列，一次性通过认定。'}] },
        { id:'SVC003', name:'发明专利快速预审服务', category:'知识产权', provider:'知产天下知识产权代理', price:8500, oldPrice:12000, rating:4.9, sales:2156, icon:'fa-shield', status:'on', featured:true,
          desc:'对接快速预审通道，3-6个月快速授权，专业代理人全程跟进审查意见答复。',
          tags:['限时特惠'],
          includes:['专利技术挖掘与检索','专利申请文件撰写','快速预审通道申请','审查意见答复','3-6个月快速授权','授权后年费管理'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'技术挖掘',d:'检索分析创新点'},{t:'文件撰写',d:'代理人撰写申请文件'},{t:'快速预审',d:'提交保护中心预审'},{t:'审查答复',d:'跟进审查意见答复'},{t:'授权管理',d:'授权通知与年费监控'}],
          cases:[{company:'某电子信息科技公司',year:'2024年 · 6件发明专利',result:'通过快速预审通道，6件核心专利平均4个月获得授权，有效支撑高企申报。'}] },
        { id:'SVC004', name:'科技型中小企业评价申报', category:'申报代理', provider:'北京科创服务咨询', price:6800, oldPrice:9800, rating:4.8, sales:856, icon:'fa-pencil-square-o', status:'on', featured:false,
          includes:['入库条件自评','材料整理与填报','系统提交与跟踪','评价结果跟进'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'条件自评',d:'对标科技型中小企业评价指标'},{t:'信息填报',d:'系统填报与佐证材料整理'},{t:'提交审查',d:'提交评价工作机构形式审查'},{t:'公示入库',d:'跟踪公示并取得入库编号'}] },
        { id:'SVC005', name:'软件著作权登记代理', category:'知识产权', provider:'知产天下知识产权代理', price:1200, oldPrice:1800, rating:4.9, sales:2156, icon:'fa-copyright', status:'on', featured:false,
          includes:['源代码与文档整理','软著申请材料撰写','加急/普通通道办理','证书邮寄与归档'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'材料整理',d:'源代码与操作说明书整理'},{t:'在线申报',d:'向版权保护中心提交申请'},{t:'审查补正',d:'跟进受理审查与补正'},{t:'发证交付',d:'电子/纸质登记证书交付'}] },
        { id:'SVC006', name:'年度财务审计报告', category:'财务审计', provider:'华信会计师事务所', price:3800, oldPrice:5200, rating:4.7, sales:643, icon:'fa-calculator', status:'on', featured:false,
          includes:['账务梳理与调整','现场审计与取证','出具年度审计报告','税务师复核'],
          process:[{t:'合同签订',d:'签署审计业务约定书'},{t:'资料准备',d:'发送审计资料清单并收取资料'},{t:'现场审计',d:'进场审计、抽凭与函证'},{t:'报告出具',d:'出具年度财务审计报告'},{t:'报告交付',d:'盖章报告交付与归档'}] },
        { id:'SVC007', name:'技术合同认定登记', category:'技术转移', provider:'科转桥技术转移服务', price:3200, oldPrice:4500, rating:4.6, sales:423, icon:'fa-exchange', status:'on', featured:false,
          includes:['技术合同合规审核','认定登记材料准备','科技部门提交代办','税收减免备案指导'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'合同梳理',d:'梳理技术合同条款与标的'},{t:'材料申报',d:'线上提交认定登记材料'},{t:'审核跟进',d:'跟进部门审核与补正'},{t:'登记证明',d:'取得技术合同认定登记证明'}] },
        { id:'SVC008', name:'产品质检报告服务', category:'检验检测', provider:'中检集团检测中心', price:2800, oldPrice:3800, rating:4.8, sales:982, icon:'fa-flask', status:'on', featured:false,
          includes:['检测标准确认','样品送检与测试','CMA/CNAS报告出具','报告加急服务'],
          process:[{t:'合同签订',d:'签署委托检测协议'},{t:'样品确认',d:'确认检测项目、标准与送样'},{t:'实验室检测',d:'进场检测与试验分析'},{t:'报告编制',d:'编制并三级审核质检报告'},{t:'报告交付',d:'CMA/CNAS盖章报告交付'}] },
        { id:'SVC009', name:'研发费用加计扣除咨询', category:'政策咨询', provider:'税智通财税咨询', price:4500, oldPrice:6500, rating:4.9, sales:736, icon:'fa-file-text-o', status:'on', featured:false,
          includes:['研发项目立项辅导','研发费用归集建账','辅助账体系搭建','汇算清缴申报支持'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'账务诊断',d:'诊断研发费用归集现状'},{t:'辅助账搭建',d:'建立研发费用辅助账体系'},{t:'资料申报',d:'准备汇算清缴与备查资料'},{t:'申报跟踪',d:'跟踪备案申报与后续核查'}] },
        { id:'SVC010', name:'专精特新企业申报（标准档）', category:'申报代理', provider:'北京科创服务咨询', price:12800, oldPrice:18000, rating:4.8, sales:524, icon:'fa-pencil-square-o', status:'on', featured:false,
          includes:['基础条件评估','申报材料撰写','系统提交跟踪','一次补正服务'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'资质评估',d:'对标专精特新基础条件'},{t:'材料撰写',d:'标准档申报材料编制'},{t:'内审提交',d:'内部审核后系统提交'},{t:'结果跟踪',d:'跟踪认定公示结果'}] },
        { id:'SVC011', name:'商标注册全程代理', category:'知识产权', provider:'知产天下知识产权代理', price:880, oldPrice:1200, rating:4.7, sales:3256, icon:'fa-copyright', status:'on', featured:false,
          includes:['商标近似查询','申请类别规划','商标申报与受理','驳回/异议应对'],
          process:[{t:'合同签订',d:'签署委托代理协议'},{t:'商标查询',d:'近似检索与注册风险评估'},{t:'类别规划',d:'确定申报类别与方案'},{t:'提交申请',d:'向商标局在线提交'},{t:'审查跟进',d:'跟进受理、审查与答复'},{t:'注册交付',d:'商标注册证交付'}] },
        { id:'SVC012', name:'高新技术企业审计', category:'财务审计', provider:'华信会计师事务所', price:6800, oldPrice:9000, rating:4.9, sales:456, icon:'fa-calculator', status:'on', featured:false,
          includes:['研发费用专项审计','高新技术产品收入审计','专项审计报告出具','申报配套财务指导'],
          process:[{t:'合同签订',d:'签署审计业务约定书'},{t:'资料准备',d:'发送研发费审计资料清单'},{t:'专项审计',d:'研发费用与高新收入专项审计'},{t:'报告出具',d:'出具专项审计报告'},{t:'报告交付',d:'盖章报告交付与申报配套指导'}] },
        { id:'SVC013', name:'知识产权贯标（IPMS）辅导', category:'政策咨询', provider:'华策企业咨询服务有限公司', price:0, oldPrice:0, rating:0, sales:0, icon:'fa-certificate', status:'draft', featured:false, pricingMode:'quote',
          includes:['贯标差距分析','体系文件搭建','内审员培训','认证审核对接'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'现状诊断',d:'诊断知识产权管理现状'},{t:'体系搭建',d:'建立知识产权管理体系文件'},{t:'运行辅导',d:'辅导体系运行与内部审核'},{t:'认证审核',d:'对接第三方认证现场审核'},{t:'取证交付',d:'取得IPMS贯标认证证书'}] },
        { id:'SVC014', name:'创新型中小企业评价（旧版）', category:'申报代理', provider:'科转桥技术转移服务', price:3000, oldPrice:4000, rating:4.5, sales:312, icon:'fa-pencil-square-o', status:'off', featured:false,
          includes:['旧版评价申报','已并入专精特新梯度培育'],
          process:[{t:'合同签订',d:'签署服务合同'},{t:'条件自评',d:'对标创新型中小企业评价条件'},{t:'材料填报',d:'系统填报与材料整理'},{t:'提交审核',d:'提交主管部门审核'},{t:'结果跟踪',d:'跟踪公告结果'}] }
    ];

    /** 读取客服与咨询配置（后台配置 → 前台预约弹窗/首页读取） */
    function loadServiceContact() {
        const data = _read(KEYS.SERVICE_CONTACT, null);
        if (!data || typeof data !== 'object' || Array.isArray(data)) return Object.assign({}, DEFAULT_SERVICE_CONTACT);
        return {
            phone: data.phone || DEFAULT_SERVICE_CONTACT.phone,
            consultType: (data.consultType === 'link' || data.consultType === 'qrcode') ? data.consultType : 'chat',
            consultUrl: data.consultUrl || '',
            consultQr: data.consultQr || '',
            workTime: data.workTime || DEFAULT_SERVICE_CONTACT.workTime,
            responseHours: Number(data.responseHours) || DEFAULT_SERVICE_CONTACT.responseHours,
            bankHolder: data.bankHolder || DEFAULT_SERVICE_CONTACT.bankHolder,
            bankBranch: data.bankBranch || DEFAULT_SERVICE_CONTACT.bankBranch,
            bankAccount: data.bankAccount || DEFAULT_SERVICE_CONTACT.bankAccount
        };
    }

    /** 保存客服与咨询配置 */
    function saveServiceContact(cfg) {
        if (!cfg || typeof cfg !== 'object') return false;
        return _write(KEYS.SERVICE_CONTACT, {
            phone: String(cfg.phone || '').trim(),
            consultType: (cfg.consultType === 'link' || cfg.consultType === 'qrcode') ? cfg.consultType : 'chat',
            consultUrl: String(cfg.consultUrl || '').trim(),
            consultQr: String(cfg.consultQr || '').trim(),
            workTime: String(cfg.workTime || '').trim(),
            responseHours: Number(cfg.responseHours) || 24,
            bankHolder: String(cfg.bankHolder || '').trim(),
            bankBranch: String(cfg.bankBranch || '').trim(),
            bankAccount: String(cfg.bankAccount || '').trim()
        });
    }

    // 阶梯计价已下线：旧版本地存储中 pricingMode='tiered' 的商品在读取时统一回退为一口价（取原最低档价）

    // 服务商城合规文案：对外展示不出现「申报」字样，统一替换为认定 / 办理等表述
    const DECLARE_TEXT_RULES = [
        ['申报代理', '资质辅导'],
        ['专精特新企业申报', '专精特新企业认定'],
        ['科技型中小企业评价申报', '科技型中小企业评价服务'],
        ['高企申报', '高企认定'],
        ['申报材料', '认定材料'],
        ['申报条件', '认定条件'],
        ['申报方案', '认定方案'],
        ['申报配套', '认定配套'],
        ['评价申报', '评价服务'],
        ['汇算清缴申报', '汇算清缴'],
        ['提交申报', '提交材料'],
        ['材料申报', '材料提交'],
        ['申报跟踪', '流程跟踪'],
        ['申报', '办理']
    ];
    function _noDeclareText(s) {
        if (typeof s !== 'string' || s.indexOf('申报') === -1) return s;
        let out = s;
        DECLARE_TEXT_RULES.forEach(function(r) { out = out.split(r[0]).join(r[1]); });
        return out;
    }
    function _sanitizeServiceProduct(p) {
        return Object.assign({}, p, {
            name: _noDeclareText(p.name),
            category: _noDeclareText(p.category || ''),
            desc: _noDeclareText(p.desc || ''),
            includes: (p.includes || []).map(_noDeclareText),
            process: (p.process || []).map(function(s) { return { t: _noDeclareText(s.t), d: _noDeclareText(s.d) }; }),
            cases: (p.cases || []).map(function(c) { return { company: c.company, year: _noDeclareText(c.year), result: _noDeclareText(c.result) }; })
        });
    }

    /** 读取服务商品（后台维护页与前台商城共用） */
    function loadServiceProducts() {
        const data = _read(KEYS.SERVICE_PRODUCTS, null);
        const raw = (!data || !Array.isArray(data) || data.length === 0)
            ? DEFAULT_SERVICE_PRODUCTS
            : data.filter(p => p && p.id && p.name);
        // 旧版本地数据补齐新增字段（tags/desc/process/cases）：从默认数据同 id 合并
        const defMap = {};
        DEFAULT_SERVICE_PRODUCTS.forEach(p => { defMap[p.id] = p; });
        const list = raw.map(p => {
            const d = defMap[p.id] || {};
            // 流程节点迁移：旧版首个节点为"需求沟通"或缺少"合同签订"节点时，升级为内置最新流程
            let proc = Array.isArray(p.process) ? p.process : (Array.isArray(d.process) ? d.process : []);
            if (d.process && proc.length && (proc[0].t === '需求沟通' || !proc.some(s => s.t === '合同签订'))) {
                proc = d.process;
            }
            // 定价方式归一：仅保留 quote / fixed；历史 tiered 数据回退为一口价（取原最低档价）
            const rawMode = p.pricingMode || d.pricingMode;
            let pricingMode = rawMode === 'quote' ? 'quote' : 'fixed';
            let price = Number(p.price) || 0;
            if (rawMode === 'tiered' && Array.isArray(p.tiers) && p.tiers.length) {
                const prices = p.tiers.map(t => Number(t && t.price) || 0).filter(n => n > 0);
                if (prices.length) price = Math.min.apply(null, prices);
            }
            if (pricingMode === 'quote') price = 0;
            return {
                id: p.id,
                name: p.name,
                category: p.category || '',
                provider: p.provider || '',
                pricingMode,
                price,
                priceRange: {
                    min: Number(p.priceRange && p.priceRange.min) || Number(d.priceRange && d.priceRange.min) || 0,
                    max: Number(p.priceRange && p.priceRange.max) || Number(d.priceRange && d.priceRange.max) || 0
                },
                oldPrice: Number(p.oldPrice) || 0,
                rating: Number(p.rating) || 0,
                sales: Number(p.sales) || 0,
                icon: p.icon || 'fa-file-text-o',
                status: p.status || 'on',
                featured: !!p.featured,
                desc: p.desc != null ? p.desc : (d.desc || ''),
                tags: Array.isArray(p.tags) ? p.tags : (Array.isArray(d.tags) ? d.tags : []),
                includes: Array.isArray(p.includes) ? p.includes : [],
                process: proc,
                cases: Array.isArray(p.cases) ? p.cases : (Array.isArray(d.cases) ? d.cases : [])
            };
        });
        // 一次性迁移：将专精特新申报服务（SVC002）改为面议报价并展示参考价格区间
        if (!_read('ceyuan_mig_svc002_quote', null)) {
            const hit = list.find(x => x.id === 'SVC002');
            if (hit && hit.pricingMode !== 'quote') {
                hit.pricingMode = 'quote';
                hit.price = 0;
                hit.oldPrice = 0;
                hit.tiers = [];
                hit.priceRange = { min: 22000, max: 60000 };
                saveServiceProducts(list);
            }
            _write('ceyuan_mig_svc002_quote', 1);
        }
        return list.map(_sanitizeServiceProduct);
    }

    /** 保存服务商品 */
    function saveServiceProducts(list) {
        if (!Array.isArray(list)) return false;
        const cleaned = list.filter(p => p && p.id && p.name).map(p => {
            const pricingMode = p.pricingMode === 'quote' ? 'quote' : 'fixed';
            let price = Number(p.price) || 0;
            if (pricingMode === 'quote') price = 0;
            return {
                id: p.id,
                name: p.name,
                category: p.category || '',
                provider: p.provider || '',
                pricingMode,
                price,
                priceRange: {
                    min: Number(p.priceRange && p.priceRange.min) || 0,
                    max: Number(p.priceRange && p.priceRange.max) || 0
                },
                oldPrice: Number(p.oldPrice) || 0,
                rating: Number(p.rating) || 0,
                sales: Number(p.sales) || 0,
                icon: p.icon || 'fa-file-text-o',
                status: p.status || 'draft',
                featured: !!p.featured,
                desc: p.desc || '',
                tags: Array.isArray(p.tags) ? p.tags : [],
                includes: Array.isArray(p.includes) ? p.includes : [],
                process: Array.isArray(p.process) ? p.process : [],
                cases: Array.isArray(p.cases) ? p.cases : []
            };
        });
        return _write(KEYS.SERVICE_PRODUCTS, cleaned);
    }

    // ========== 服务专属报价（客服在咨询中改价 → 客户在服务商城按专属价下单） ==========
    // status: 'active' 生效中 | 'expired' 已失效；expireAt 为空表示长期有效
    const DEFAULT_SERVICE_QUOTES = [
        { id:'Q20261120001', customerName:'绿能新能源科技有限公司', svcId:'SVC001', svcName:'高新技术企业认定全程辅导',
          tierId:'t2', tierName:'小型企业', originalPrice:18800, quotePrice:15800,
          note:'老客户年度合作专属价，含诊断、材料撰写与答辩辅导', expireAt:'2026-12-31', at:'2026-11-20 10:30', status:'active' }
    ];

    /** 读取服务专属报价 */
    function loadServiceQuotes() {
        const data = _read(KEYS.SERVICE_QUOTES, null);
        const raw = Array.isArray(data) ? data : DEFAULT_SERVICE_QUOTES;
        return raw.filter(q => q && q.id && q.svcId).map(q => ({
            id: q.id,
            customerName: q.customerName || '',
            svcId: q.svcId || '',
            svcName: q.svcName || '',
            tierId: q.tierId || '',
            tierName: q.tierName || '',
            originalPrice: Number(q.originalPrice) || 0,
            quotePrice: Number(q.quotePrice) || 0,
            note: q.note || '',
            expireAt: q.expireAt || '',
            at: q.at || '',
            status: q.status === 'expired' ? 'expired' : 'active'
        }));
    }

    /** 保存服务专属报价 */
    function saveServiceQuotes(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.SERVICE_QUOTES, list.map(q => ({
            id: q.id, customerName: q.customerName || '', svcId: q.svcId || '', svcName: q.svcName || '',
            tierId: q.tierId || '', tierName: q.tierName || '',
            originalPrice: Number(q.originalPrice) || 0, quotePrice: Number(q.quotePrice) || 0,
            note: q.note || '', expireAt: q.expireAt || '', at: q.at || '',
            status: q.status === 'expired' ? 'expired' : 'active'
        })));
    }

    /** 新增一条专属报价（客服在咨询中改价时调用），返回新报价 */
    function addServiceQuote(quote) {
        const list = loadServiceQuotes();
        const now = new Date();
        const pd = n => String(n).padStart(2, '0');
        const rec = {
            id: 'Q' + now.getFullYear() + pd(now.getMonth() + 1) + pd(now.getDate()) + String(Date.now()).slice(-6),
            customerName: quote.customerName || '访客',
            svcId: quote.svcId || '',
            svcName: quote.svcName || '',
            tierId: quote.tierId || '',
            tierName: quote.tierName || '',
            originalPrice: Number(quote.originalPrice) || 0,
            quotePrice: Number(quote.quotePrice) || 0,
            note: quote.note || '',
            expireAt: quote.expireAt || '',
            at: now.getFullYear() + '-' + pd(now.getMonth() + 1) + '-' + pd(now.getDate()) + ' ' + pd(now.getHours()) + ':' + pd(now.getMinutes()),
            status: 'active'
        };
        list.unshift(rec);
        saveServiceQuotes(list);
        return rec;
    }

    /** 查询某客户某服务当前生效的专属价（取最新一条） */
    function getActiveServiceQuote(customerName, svcId) {
        const now = new Date();
        const pd = n => String(n).padStart(2, '0');
        const today = now.getFullYear() + '-' + pd(now.getMonth() + 1) + '-' + pd(now.getDate());
        return loadServiceQuotes()
            .filter(q => q.status === 'active' && q.customerName === customerName && q.svcId === svcId && (!q.expireAt || q.expireAt >= today))
            .sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null;
    }

    // ========== 定向服务包（客服在咨询中打包报价 → 专属链接推给客户下单，不进公共商城） ==========
    // status: 'pushed' 已推送待确认 | 'ordered' 客户已下单待付款 | 'paid' 已付款 | 'closed' 已作废
    // items: [{ svcId, svcName, tierName, originalPrice, custom }]
    const DEFAULT_SERVICE_BUNDLES = [
        { id:'B20261120001', token:'bnd20261120001', customerName:'绿能新能源科技有限公司',
          title:'高新技术企业复审综合服务包',
          items:[
              { svcId:'SVC001', svcName:'高新技术企业认定全程辅导', tierName:'小型企业', originalPrice:18800, custom:false },
              { svcId:'SVC005', svcName:'软件著作权登记代理', tierName:'', originalPrice:1200, custom:false },
              { svcId:'', svcName:'申报材料上门辅导（2次）', tierName:'', originalPrice:3000, custom:true }
          ],
          milestones:[
              { name:'需求确认与诊断', desc:'确认服务范围、材料清单与项目排期', days:3 },
              { name:'材料撰写与内部质控', desc:'提交申报材料初稿并完成两轮审核', days:10 },
              { name:'申报提交与答辩辅导', desc:'完成系统提交，安排答辩模拟与辅导', days:7 },
              { name:'结果跟进与验收', desc:'跟进评审结果并交付验收报告', days:5 }
          ],
          originalTotal:23000, totalPrice:19800, discount:3200,
          note:'老客户年度合作打包价，含诊断、材料撰写、答辩辅导与两次上门辅导',
          expireAt:'2026-12-31', at:'2026-11-20 15:20', pushedAt:'2026-11-20 15:20',
          status:'pushed', orderId:'' }
    ];

    /** 读取定向服务包 */
    function loadServiceBundles() {
        const data = _read(KEYS.SERVICE_BUNDLES, null);
        const raw = Array.isArray(data) ? data : DEFAULT_SERVICE_BUNDLES;
        // 历史缓存里没有里程碑的种子订单，用默认里程碑补齐，保证下单页展示交付计划
        const defMs = {};
        DEFAULT_SERVICE_BUNDLES.forEach(d => defMs[d.id] = d.milestones || []);
        return raw.filter(b => b && b.id && b.title).map(b => ({
            id: b.id,
            token: b.token || '',
            customerName: b.customerName || '',
            title: b.title,
            items: (Array.isArray(b.items) ? b.items : []).map(it => ({
                svcId: it.svcId || '',
                svcName: it.svcName || '',
                tierName: it.tierName || '',
                originalPrice: Number(it.originalPrice) || 0,
                custom: !!it.custom
            })),
            milestones: ((Array.isArray(b.milestones) && b.milestones.length) ? b.milestones : (defMs[b.id] || [])).map(m => ({
                name: m.name || '', desc: m.desc || '', days: Number(m.days) || 0
            })),
            includes: (Array.isArray(b.includes) ? b.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            originalTotal: Number(b.originalTotal) || 0,
            totalPrice: Number(b.totalPrice) || 0,
            discount: Number(b.discount) || 0,
            note: b.note || '',
            expireAt: b.expireAt || '',
            at: b.at || '',
            pushedAt: b.pushedAt || '',
            orderId: b.orderId || '',
            status: ['pushed', 'ordered', 'paid', 'closed'].indexOf(b.status) > -1 ? b.status : 'pushed'
        }));
    }

    /** 保存定向服务包 */
    function saveServiceBundles(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.SERVICE_BUNDLES, list.map(b => ({
            id: b.id, token: b.token || '', customerName: b.customerName || '', title: b.title,
            items: (Array.isArray(b.items) ? b.items : []).map(it => ({
                svcId: it.svcId || '', svcName: it.svcName || '', tierName: it.tierName || '',
                originalPrice: Number(it.originalPrice) || 0, custom: !!it.custom
            })),
            milestones: (Array.isArray(b.milestones) ? b.milestones : []).map(m => ({
                name: m.name || '', desc: m.desc || '', days: Number(m.days) || 0
            })),
            includes: (Array.isArray(b.includes) ? b.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            originalTotal: Number(b.originalTotal) || 0, totalPrice: Number(b.totalPrice) || 0,
            discount: Number(b.discount) || 0, note: b.note || '', expireAt: b.expireAt || '',
            at: b.at || '', pushedAt: b.pushedAt || '', orderId: b.orderId || '',
            status: b.status || 'pushed'
        })));
    }

    /** 新增一个定向服务包（客服打包报价时调用），返回新服务包 */
    function addServiceBundle(bundle) {
        const list = loadServiceBundles();
        const now = new Date();
        const pd = n => String(n).padStart(2, '0');
        const stamp = now.getFullYear() + pd(now.getMonth() + 1) + pd(now.getDate());
        const rand = Math.random().toString(36).slice(2, 8);
        const items = (Array.isArray(bundle.items) ? bundle.items : []).map(it => ({
            svcId: it.svcId || '', svcName: it.svcName || '', tierName: it.tierName || '',
            originalPrice: Number(it.originalPrice) || 0, custom: !!it.custom
        }));
        const originalTotal = items.reduce((s, it) => s + it.originalPrice, 0);
        const totalPrice = Number(bundle.totalPrice) || originalTotal;
        const milestones = (Array.isArray(bundle.milestones) ? bundle.milestones : [])
            .filter(m => m && (m.name || '').trim())
            .map(m => ({ name: m.name.trim(), desc: (m.desc || '').trim(), days: Number(m.days) || 0 }));
        const rec = {
            id: 'B' + stamp + String(Date.now()).slice(-5),
            token: 'bnd' + stamp + rand,
            customerName: bundle.customerName || '访客',
            title: bundle.title || '定制服务包',
            items,
            milestones,
            includes: (Array.isArray(bundle.includes) ? bundle.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            originalTotal,
            totalPrice,
            discount: Math.max(0, originalTotal - totalPrice),
            note: bundle.note || '',
            expireAt: bundle.expireAt || '',
            at: now.getFullYear() + '-' + pd(now.getMonth() + 1) + '-' + pd(now.getDate()) + ' ' + pd(now.getHours()) + ':' + pd(now.getMinutes()),
            pushedAt: now.getFullYear() + '-' + pd(now.getMonth() + 1) + '-' + pd(now.getDate()) + ' ' + pd(now.getHours()) + ':' + pd(now.getMinutes()),
            orderId: '',
            status: 'pushed'
        };
        list.unshift(rec);
        saveServiceBundles(list);
        return rec;
    }

    /** 按 id 查询服务包 */
    function getServiceBundle(id) {
        return loadServiceBundles().find(b => b.id === id) || null;
    }

    /** 按专属链接 token 查询服务包 */
    function getServiceBundleByToken(token) {
        if (!token) return null;
        return loadServiceBundles().find(b => b.token === token) || null;
    }

    /** 更新服务包状态（下单/付款/作废） */
    function updateServiceBundle(id, patch) {
        const list = loadServiceBundles();
        const idx = list.findIndex(b => b.id === id);
        if (idx < 0) return null;
        list[idx] = Object.assign({}, list[idx], patch || {});
        saveServiceBundles(list);
        return list[idx];
    }

    // ========== 服务订单（企业在商城下单支付生成；订单页展示，运营侧接单交付） ==========
    // status: 'unpaid' 待付款 | 'serving' 服务中(已付款) | 'done' 已完成待评价 | 'reviewed' 已评价
    const DEFAULT_SERVICE_ORDERS = [
        { id:'FW20260901001', svcId:'SVC001', svcName:'高新技术企业认定全程辅导', provider:'北京中科创服咨询有限公司', icon:'fa-trophy', category:'政策咨询',
          amount:18800, tierId:'t2', tierName:'小型企业', tierMatch:'auto', status:'serving', payMethod:'微信支付', createTime:'2026-09-01 14:22', company:'绿能新能源科技有限公司', contact:'陈志远', phone:'139****8899', sales:'张销售', progress:50, rating:0 },
        { id:'FW20260828002', svcId:'SVC002', svcName:'专精特新企业申报一站式服务', provider:'华策企业咨询服务有限公司', icon:'fa-star-o', category:'申报代理',
          amount:32000, originalAmount:35000, priceAdjustReason:'老客户年度合作优惠', priceAdjustAt:'2026-08-28 10:30',
          tierId:'t2', tierName:'小型企业', tierMatch:'auto', status:'serving', payMethod:'对公转账', createTime:'2026-08-28 10:05', company:'恒泰机械制造有限公司', contact:'王建国', phone:'138****6677', sales:'王销售', progress:20, rating:0 },
        { id:'FW20260820003', svcId:'SVC005', svcName:'软件著作权登记代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:1200, status:'done', payMethod:'支付宝', createTime:'2026-08-20 16:40', company:'绿能新能源科技有限公司', contact:'陈志远', phone:'139****8899', sales:'张销售', progress:100, rating:0 },
        { id:'FW20260810004', svcId:'SVC009', svcName:'研发费用加计扣除咨询', provider:'税智通财税咨询', icon:'fa-file-text-o', category:'政策咨询',
          amount:4500, status:'reviewed', payMethod:'微信支付', createTime:'2026-08-10 09:18', company:'恒泰机械制造有限公司', contact:'刘会计', phone:'137****2233', sales:'', progress:100, rating:5,
          reviewText:'服务响应及时，专家对加计扣除政策解读清晰，材料准备规范，已顺利通过税务局备案，非常满意！', reviewTime:'2026-08-12 10:30', replyText:'感谢您的认可！后续如有政策更新或年度复核需求，随时联系我们，祝贵司发展顺利。', replyTime:'2026-08-12 14:05' },
        { id:'FW20260904005', svcId:'SVC011', svcName:'商标注册全程代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:880, status:'unpaid', payMethod:'', createTime:'2026-09-04 11:30', company:'绿能新能源科技有限公司', contact:'陈志远', phone:'139****8899', sales:'', progress:0, rating:0 },
        { id:'FW20260903006', svcId:'SVC006', svcName:'年度财务审计报告', provider:'华信会计师事务所', icon:'fa-calculator', category:'财务审计',
          amount:5500, status:'unpaid', payMethod:'', createTime:'2026-09-03 15:52', company:'恒泰机械制造有限公司', contact:'刘会计', phone:'137****2233', sales:'', progress:0, rating:0 },
        // —— 与「用户管理」演示客户对应的订单 ——
        { id:'FW20260908011', svcId:'SVC001', svcName:'高新技术企业认定全程辅导', provider:'北京中科创服咨询有限公司', icon:'fa-trophy', category:'政策咨询',
          amount:18800, status:'serving', payMethod:'微信支付', createTime:'2026-09-08 10:12', company:'星河智造科技有限公司', contact:'王明华', phone:'138****8688', sales:'张销售', progress:40, rating:0 },
        { id:'FW20260826012', svcId:'SVC009', svcName:'研发费用加计扣除咨询', provider:'税智通财税咨询', icon:'fa-file-text-o', category:'政策咨询',
          amount:4500, status:'reviewed', payMethod:'支付宝', createTime:'2026-08-26 15:47', company:'星河智造科技有限公司', contact:'王明华', phone:'138****8688', sales:'', progress:100, rating:5,
          reviewText:'专家团队很专业，研发费用辅助账梳理得很清楚，加计扣除顺利通过。', reviewTime:'2026-08-30 09:20', replyText:'感谢认可！后续高企复审如有需要欢迎随时联系。', replyTime:'2026-08-30 11:05' },
        { id:'FW20260905013', svcId:'SVC002', svcName:'专精特新企业申报一站式服务', provider:'华策企业咨询服务有限公司', icon:'fa-star-o', category:'申报代理',
          amount:32000, status:'serving', payMethod:'对公转账', createTime:'2026-09-05 14:30', company:'康泰生物制药有限公司', contact:'李建国', phone:'139****2266', sales:'张销售', progress:25, rating:0 },
        { id:'FW20260912014', svcId:'SVC005', svcName:'软件著作权登记代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:1200, status:'done', payMethod:'微信支付', createTime:'2026-09-12 11:05', company:'锐达新材料股份公司', contact:'陈晓敏', phone:'137****6699', sales:'王销售', progress:100, rating:0 },
        { id:'FW20260929015', svcId:'SVC011', svcName:'商标注册全程代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:880, status:'unpaid', payMethod:'', createTime:'2026-09-29 20:18', company:'', contact:'张小明', phone:'138****1234', progress:0, rating:0 },
        // —— 对公转账演示：已上传转账凭证，等待运营审核 ——
        { id:'FW20261118001', svcId:'SVC002', svcName:'专精特新企业申报一站式服务', provider:'华策企业咨询服务有限公司', icon:'fa-star-o', category:'申报代理',
          amount:26000, status:'unpaid', payStatus:'pending', payMethod:'对公转账', createTime:'2026-11-18 10:20',
          company:'博汇智能制造有限公司', contact:'陈先生', phone:'136****2218', sales:'', progress:0, rating:0,
          voucher:{ payer:'博汇智能制造有限公司', payDate:'2026-11-19', fileName:'对公转账回单.png', dataUrl:'', uploadTime:'2026-11-19 09:34' },
          voucherAudit:null },
        // —— 新增跟进中线索对应的种子订单（成交录入面板可关联认领） ——
        { id:'FW20261103001', svcId:'SVC001', svcName:'高新技术企业复审辅导', provider:'北京中科创服咨询有限公司', icon:'fa-trophy', category:'政策咨询',
          amount:18800, status:'unpaid', payMethod:'', createTime:'2026-11-03 11:20', company:'海辰生物医药有限公司', contact:'赵立军', phone:'136****4455', sales:'', progress:0, rating:0 },
        { id:'FW20261102001', svcId:'SVC010', svcName:'绿色工厂评价辅导', provider:'中国节能协会', icon:'fa-leaf', category:'申报代理',
          amount:26000, status:'paid', payMethod:'对公转账', createTime:'2026-11-02 15:08', company:'鸿源环保技术有限公司', contact:'孙经理', phone:'135****7788', sales:'', progress:15, rating:0 },
        { id:'FW20261101001', svcId:'SVC009', svcName:'软件退税申请辅导', provider:'税智通财税咨询', icon:'fa-file-text-o', category:'政策咨询',
          amount:6800, status:'unpaid', payMethod:'', createTime:'2026-11-01 10:00', company:'优速信息科技有限公司', contact:'陈财务', phone:'133****9922', sales:'', progress:0, rating:0 },
        { id:'FW20261030001', svcId:'SVC007', svcName:'现代物流专项规划', provider:'物流研究院咨询', icon:'fa-truck', category:'专项规划',
          amount:15000, status:'serving', payMethod:'微信支付', createTime:'2026-10-30 14:40', company:'智联物流科技有限公司', contact:'周总', phone:'132****1166', sales:'张销售', progress:30, rating:0 },
        // —— 业绩看板演示：张销售已成交的多种服务类型（构成分析用） ——
        { id:'FW20261020001', svcId:'SVC003', svcName:'高企申报材料代拟打包', provider:'北京中科创服咨询有限公司', icon:'fa-file-text-o', category:'材料代办',
          amount:12000, status:'done', payMethod:'对公转账', createTime:'2026-10-20 10:15', company:'海辰生物医药有限公司', contact:'赵立军', phone:'136****4455', sales:'张销售', progress:100, rating:5 },
        { id:'FW20261015002', svcId:'SVC006', svcName:'年度财务审计报告', provider:'华信会计师事务所', icon:'fa-calculator', category:'财务审计',
          amount:6500, status:'reviewed', payMethod:'微信支付', createTime:'2026-10-15 15:20', company:'优速信息科技有限公司', contact:'陈财务', phone:'133****9922', sales:'张销售', progress:100, rating:4 },
        { id:'FW20260925003', svcId:'SVC005', svcName:'软件著作权登记代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:8800, status:'done', payMethod:'支付宝', createTime:'2026-09-25 09:40', company:'星河智造科技有限公司', contact:'王明华', phone:'138****8688', sales:'张销售', progress:100, rating:0 },
        { id:'FW20261105001', svcId:'SVC008', svcName:'专精特新认定材料梳理', provider:'华策企业咨询服务有限公司', icon:'fa-star-o', category:'申报代理',
          amount:15800, status:'paid', payMethod:'微信支付', createTime:'2026-11-05 09:30', company:'恒泰机械制造有限公司', contact:'王建国', phone:'138****6677', sales:'张销售', progress:10, rating:0 },
        // —— 售后/退款演示订单（覆盖全状态） ——
        { id:'FW20261201001', svcId:'SVC001', svcName:'高新技术企业认定全程辅导', provider:'北京中科创服咨询有限公司', icon:'fa-trophy', category:'政策咨询',
          amount:18800, status:'serving', payMethod:'微信支付', createTime:'2026-12-01 10:00', company:'蓝海智能科技有限公司', contact:'刘总', phone:'135****7788', sales:'张销售', progress:15, rating:0,
          refundStatus:'pending', refundReason:'顾问已三周未响应，材料准备停滞，希望协商退款', refundAt:'2026-12-04 16:20' },
        { id:'FW20261201002', svcId:'SVC002', svcName:'专精特新企业申报一站式服务', provider:'华策企业咨询服务有限公司', icon:'fa-star-o', category:'申报代理',
          amount:32000, status:'serving', payMethod:'对公转账', createTime:'2026-12-01 11:30', company:'云栖数据科技有限公司', contact:'张总', phone:'136****9911', sales:'王销售', progress:25, rating:0,
          refundStatus:'approved', refundReason:'企业资质不符合申报条件，无法继续服务', refundAt:'2026-12-02 09:15',
          refundAuditAt:'2026-12-02 14:00', refundAuditNote:'同意全额退款 ¥32,000，退回原对公账户' },
        { id:'FW20261115003', svcId:'SVC005', svcName:'软件著作权登记代理', provider:'知产天下知识产权代理', icon:'fa-copyright', category:'知识产权',
          amount:1200, status:'refunded', payMethod:'微信支付', createTime:'2026-11-15 09:00', company:'迅达网络科技有限公司', contact:'陈工', phone:'137****3344', sales:'', progress:100, rating:0,
          refundStatus:'done', refundReason:'加急需求未按时完成，错过上线时间', refundAt:'2026-11-20 11:00',
          refundAuditAt:'2026-11-20 15:30', refundAuditNote:'同意退款，退回微信原支付账户',
          refundDoneAt:'2026-11-21 10:00', refundAmount:1200, refundRemark:'全额退款' },
        { id:'FW20261110004', svcId:'SVC006', svcName:'年度财务审计报告', provider:'华信会计师事务所', icon:'fa-calculator', category:'财务审计',
          amount:5500, status:'refunded', payMethod:'对公转账', createTime:'2026-11-10 14:00', company:'蓝海智能科技有限公司', contact:'财务李姐', phone:'135****7788', sales:'', progress:60, rating:0,
          refundStatus:'done', refundReason:'审计范围缩小，协商部分退款', refundAt:'2026-11-25 10:00',
          refundAuditAt:'2026-11-25 16:00', refundAuditNote:'同意部分退款，按已完成进度结算',
          refundDoneAt:'2026-11-27 11:00', refundAmount:2200, refundRemark:'部分退款：剩余 40% 服务未开展，协商退 40%' },
        { id:'FW20261120005', svcId:'SVC009', svcName:'研发费用加计扣除咨询', provider:'税智通财税咨询', icon:'fa-file-text-o', category:'政策咨询',
          amount:4500, status:'serving', payMethod:'微信支付', createTime:'2026-11-20 09:00', company:'智联物流科技有限公司', contact:'周总', phone:'132****1166', sales:'张销售', progress:30, rating:0,
          refundStatus:'rejected', refundReason:'服务进度太慢，希望缩短流程', refundAt:'2026-11-28 14:00',
          refundAuditAt:'2026-11-29 10:00', refundAuditNote:'顾问已增加沟通频次，本周内完成材料梳理，不符合退款条件' },
        { id:'FW20261101006', svcId:'SVC001', svcName:'高新技术企业复审辅导', provider:'北京中科创服咨询有限公司', icon:'fa-trophy', category:'政策咨询',
          amount:16800, status:'serving', payMethod:'微信支付', createTime:'2026-11-01 10:00', company:'优速信息科技有限公司', contact:'陈经理', phone:'133****9922', sales:'张销售', progress:45, rating:0,
          refundStatus:'solved', refundReason:'顾问响应不及时，希望更换对接人', refundAt:'2026-11-18 09:00',
          refundAuditAt:'2026-11-19 11:00', refundAuditNote:'已协调更换资深顾问，后续每周同步进度',
          refundDoneAt:'2026-11-20 10:00', refundRemark:'服务已恢复正常，双方协商一致继续' }
    ];

    // ========== 购物车（加入购物车→结算生成订单） ==========
    /** 读取购物车 */
    function loadCart() {
        const data = _read(KEYS.SERVICE_CART, null);
        if (!data || !Array.isArray(data)) return [];
        return data.map(c => ({
            cartId: c.cartId || ('cart_' + Date.now() + Math.random().toString(36).slice(2,6)),
            svcId: c.svcId || '',
            svcName: c.svcName || '',
            provider: c.provider || '',
            icon: c.icon || 'fa-file-text-o',
            category: c.category || '',
            price: Number(c.price) || 0,
            tierId: c.tierId || '',
            tierName: c.tierName || '',
            tierMatch: c.tierMatch || '',
            qty: Number(c.qty) || 1,
            addTime: c.addTime || ''
        }));
    }
    /** 保存购物车 */
    function saveCart(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.SERVICE_CART, list);
    }
    /** 加入购物车（同服务同档位累加数量） */
    function addToCart(item) {
        const list = loadCart();
        const exist = list.find(c => c.svcId === item.svcId && (c.tierName || '') === (item.tierName || ''));
        if (exist) {
            exist.qty += Number(item.qty) || 1;
        } else {
            list.unshift({
                cartId: 'cart_' + Date.now() + Math.random().toString(36).slice(2,6),
                svcId: item.svcId || '',
                svcName: item.svcName || '',
                provider: item.provider || '',
                icon: item.icon || 'fa-file-text-o',
                category: item.category || '',
                price: Number(item.price) || 0,
                tierId: item.tierId || '',
                tierName: item.tierName || '',
                tierMatch: item.tierMatch || '',
                qty: Number(item.qty) || 1,
                addTime: new Date().getFullYear() + '-' + String(new Date().getMonth()+1).padStart(2,'0') + '-' + String(new Date().getDate()).padStart(2,'0')
            });
        }
        saveCart(list);
        return list;
    }
    /** 从购物车移除 */
    function removeFromCart(cartId) {
        const list = loadCart().filter(c => c.cartId !== cartId);
        saveCart(list);
        return list;
    }
    /** 更新购物车数量 */
    function updateCartQty(cartId, qty) {
        const list = loadCart();
        const item = list.find(c => c.cartId === cartId);
        if (item) { item.qty = Math.max(1, Number(qty) || 1); saveCart(list); }
        return list;
    }
    /** 清空购物车 */
    function clearCart() {
        return _write(KEYS.SERVICE_CART, []);
    }

    // ========== 销售线索种子（与 clue-management.html 原有列表对齐；企业端问答/雷达/诊断/预约触发时由 addClue 追加） ==========
    // source: '政策查询' | '问答触发' | '诊断触发' | '雷达触发' | '预约申领'
    // stage:  '待跟进' | '跟进中' | '已转化' | '已流失'
    const DEFAULT_CLUES = [
        // —— 跟进中（已认领，覆盖「有服务商城订单」和「无订单」两类演示场景） ——
        { id:'XS20260907001', company:'星河智造科技有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'高企认定复审', sales:'张销售', salesInitial:'张', stage:'跟进中', stageColor:'blue', enterTime:'2 小时前进入', createTime:'2026-09-07 09:30' },
        { id:'XS20260907002', company:'康泰生物制药有限公司', source:'问答触发', sourceIcon:'fa-comments', sourceColor:'orange', intent:'临床试验加速', sales:'张销售', salesInitial:'张', stage:'跟进中', stageColor:'blue', enterTime:'5 小时前进入', createTime:'2026-09-07 06:30' },
        { id:'XS20260906001', company:'锐达新材料股份公司', source:'诊断触发', sourceIcon:'fa-stethoscope', sourceColor:'purple', intent:'新材料专项', sales:'王销售', salesInitial:'王', stage:'跟进中', stageColor:'blue', enterTime:'1 天前进入', createTime:'2026-09-06 10:00' },
        { id:'XS20260905001', company:'绿能新能源科技有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'节能降耗专项', sales:'张销售', salesInitial:'张', stage:'跟进中', stageColor:'blue', enterTime:'30 分钟前进入', createTime:'2026-09-05 14:20' },
        { id:'XS20260904001', company:'恒泰机械制造有限公司', source:'雷达触发', sourceIcon:'fa-rss', sourceColor:'brand', intent:'设备更新补贴', sales:'王销售', salesInitial:'王', stage:'跟进中', stageColor:'blue', enterTime:'4 小时前进入', createTime:'2026-09-04 11:10' },
        // 新增：4 条跟进中，覆盖不同来源 + 有的有订单有的没有
        { id:'XS20261106001', company:'海辰生物医药有限公司', source:'问答触发', sourceIcon:'fa-comments', sourceColor:'orange', intent:'高企复审 + 研发补贴', sales:'张销售', salesInitial:'张', stage:'跟进中', stageColor:'blue', enterTime:'40 分钟前进入', createTime:'2026-11-06 10:15' },
        { id:'XS20261105001', company:'鸿源环保技术有限公司', source:'雷达触发', sourceIcon:'fa-rss', sourceColor:'brand', intent:'绿色工厂评价', sales:'王销售', salesInitial:'王', stage:'跟进中', stageColor:'blue', enterTime:'8 小时前进入', createTime:'2026-11-05 16:20' },
        { id:'XS20261104001', company:'优速信息科技有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'软件退税 + 双软认证', sales:'张销售', salesInitial:'张', stage:'跟进中', stageColor:'blue', enterTime:'1 天前进入', createTime:'2026-11-04 09:05' },
        { id:'XS20261102001', company:'智联物流科技有限公司', source:'诊断触发', sourceIcon:'fa-stethoscope', sourceColor:'purple', intent:'现代物流专项', sales:'李销售', salesInitial:'李', stage:'跟进中', stageColor:'blue', enterTime:'3 天前进入', createTime:'2026-11-02 14:00' },
        // —— 待跟进（未认领） ——
        { id:'XS20261110001', company:'博汇智能制造有限公司', source:'预约申领', sourceIcon:'fa-calendar-check-o', sourceColor:'brand', intent:'陕西省专精特新企业奖励', contact:'陈先生', phone:'136****2218', sales:'', salesInitial:'-', stage:'待跟进', stageColor:'gray', enterTime:'刚刚进入', createTime:'2026-11-10 14:32' },
        { id:'XS20260907003', company:'蓝海智能科技有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'人工智能专项', sales:'', salesInitial:'-', stage:'待跟进', stageColor:'gray', enterTime:'2 小时前进入', createTime:'2026-09-07 09:30' },
        { id:'XS20261106002', company:'云栖数据科技有限公司', source:'问答触发', sourceIcon:'fa-comments', sourceColor:'orange', intent:'大数据税收优惠', sales:'', salesInitial:'-', stage:'待跟进', stageColor:'gray', enterTime:'刚刚进入', createTime:'2026-11-06 11:55' },
        // —— 已转化 / 已流失 ——
        { id:'XS20260904002', company:'云图信息技术有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'软件退税', sales:'张销售', salesInitial:'张', stage:'已转化', stageColor:'brand', enterTime:'3 天前进入', createTime:'2026-09-04 10:00' },
        { id:'XS20260715001', company:'远东贸易有限公司', source:'政策查询', sourceIcon:'fa-search', sourceColor:'blue', intent:'出口退税', sales:'王销售', salesInitial:'王', stage:'已流失', stageColor:'red', enterTime:'流失于 07-15', lostTime:'2026-07-15', createTime:'2026-07-15 10:00' }
    ];

    /** 读取服务订单（幂等合并新增种子） */
    function loadServiceOrders() {
        const data = _read(KEYS.SERVICE_ORDERS, null);
        let list = (!data || !Array.isArray(data) || data.length === 0)
            ? JSON.parse(JSON.stringify(DEFAULT_SERVICE_ORDERS))
            : data.filter(o => o && o.id && o.svcName);
        // 合并种子里新增的订单（按 id 增量补入）
        const exists = {};
        list.forEach(o => exists[o.id] = true);
        let added = false;
        DEFAULT_SERVICE_ORDERS.forEach(ds => {
            if (!exists[ds.id]) { list.push(JSON.parse(JSON.stringify(ds))); added = true; }
        });
        if (added) _write(KEYS.SERVICE_ORDERS, list);
        return list.map(o => ({
            id: o.id,
            svcId: o.svcId || '',
            svcName: o.svcName,
            provider: o.provider || '',
            icon: o.icon || 'fa-file-text-o',
            category: o.category || '',
            amount: Number(o.amount) || 0,
            originalAmount: Number(o.originalAmount) || 0,
            quoteId: o.quoteId || '',
            bundleId: o.bundleId || '',
            items: (Array.isArray(o.items) ? o.items : []).map(it => ({
                svcId: it.svcId || '', svcName: it.svcName || '', tierName: it.tierName || '',
                originalPrice: Number(it.originalPrice) || 0
            })),
            milestones: (Array.isArray(o.milestones) ? o.milestones : []).map(m => ({
                name: m.name || '', desc: m.desc || '', days: Number(m.days) || 0
            })),
            includes: (Array.isArray(o.includes) ? o.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            priceAdjustReason: o.priceAdjustReason || '',
            priceAdjustAt: o.priceAdjustAt || '',
            tierId: o.tierId || '',
            tierName: o.tierName || '',
            tierMatch: o.tierMatch || '',
            status: o.status || 'unpaid',
            payStatus: o.payStatus || (o.status === 'unpaid' ? 'waiting' : 'confirmed'),
            voucher: o.voucher || null,
            voucherAudit: o.voucherAudit || null,
            payMethod: o.payMethod || '',
            createTime: o.createTime || '',
            company: o.company || '',
            contact: o.contact || '',
            phone: o.phone || '',
            sales: o.sales || '',
            progress: Number(o.progress) || 0,
            rating: Number(o.rating) || 0,
            settled: !!o.settled,
            auditNote: o.auditNote || '',
            settleNote: o.settleNote || '',
            reviewText: o.reviewText || '',
            reviewTime: o.reviewTime || '',
            replyText: o.replyText || '',
            replyTime: o.replyTime || '',
            refundStatus: o.refundStatus || '',         // 'pending' | 'approved' | 'rejected' | 'done' | ''
            refundReason: o.refundReason || '',         // 用户申请时填的原因
            refundAt: o.refundAt || '',                 // 用户申请时间
            refundAuditAt: o.refundAuditAt || '',       // 运营审核时间
            refundAuditNote: o.refundAuditNote || '',   // 运营备注（拒绝原因 / 退款方式）
            refundDoneAt: o.refundDoneAt || ''          // 财务标记退款完成时间
        }));
    }

    /** 保存服务订单 */
    function saveServiceOrders(list) {
        if (!Array.isArray(list)) return false;
        const cleaned = list.filter(o => o && o.id && o.svcName).map(o => ({
            id: o.id, svcId: o.svcId || '', svcName: o.svcName, provider: o.provider || '',
            icon: o.icon || 'fa-file-text-o', category: o.category || '', amount: Number(o.amount) || 0,
            originalAmount: Number(o.originalAmount) || 0, quoteId: o.quoteId || '',
            bundleId: o.bundleId || '',
            items: (Array.isArray(o.items) ? o.items : []).map(it => ({
                svcId: it.svcId || '', svcName: it.svcName || '', tierName: it.tierName || '',
                originalPrice: Number(it.originalPrice) || 0
            })),
            milestones: (Array.isArray(o.milestones) ? o.milestones : []).map(m => ({
                name: m.name || '', desc: m.desc || '', days: Number(m.days) || 0
            })),
            includes: (Array.isArray(o.includes) ? o.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            priceAdjustReason: o.priceAdjustReason || '', priceAdjustAt: o.priceAdjustAt || '',
            tierId: o.tierId || '', tierName: o.tierName || '', tierMatch: o.tierMatch || '',
            status: o.status || 'unpaid', payMethod: o.payMethod || '', createTime: o.createTime || '',
            payStatus: o.payStatus || (o.status === 'unpaid' ? 'waiting' : 'confirmed'),
            voucher: o.voucher || null, voucherAudit: o.voucherAudit || null,
            company: o.company || '', contact: o.contact || '', phone: o.phone || '',
            sales: o.sales || '',
            progress: Number(o.progress) || 0, rating: Number(o.rating) || 0,
            settled: !!o.settled, settleNote: o.settleNote || '',
            auditNote: o.auditNote || '',
            reviewText: o.reviewText || '', reviewTime: o.reviewTime || '',
            replyText: o.replyText || '', replyTime: o.replyTime || '',
            refundStatus: o.refundStatus || '',
            refundReason: o.refundReason || '',
            refundAt: o.refundAt || '',
            refundAuditAt: o.refundAuditAt || '',
            refundAuditNote: o.refundAuditNote || '',
            refundDoneAt: o.refundDoneAt || ''
        }));
        return _write(KEYS.SERVICE_ORDERS, cleaned);
    }

    /** 新增一条订单（下单支付后调用），返回新订单 */
    function addServiceOrder(order) {
        const list = loadServiceOrders();
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const id = 'FW' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
                   String(Math.floor(Math.random() * 900) + 100);
        const row = {
            id,
            svcId: order.svcId || '',
            svcName: order.svcName || '',
            provider: order.provider || '',
            icon: order.icon || 'fa-file-text-o',
            category: order.category || '',
            amount: Number(order.amount) || 0,
            originalAmount: Number(order.originalAmount) || 0,
            quoteId: order.quoteId || '',
            bundleId: order.bundleId || '',
            items: (Array.isArray(order.items) ? order.items : []).map(it => ({
                svcId: it.svcId || '', svcName: it.svcName || '', tierName: it.tierName || '',
                originalPrice: Number(it.originalPrice) || 0
            })),
            milestones: (Array.isArray(order.milestones) ? order.milestones : []).map(m => ({
                name: m.name || '', desc: m.desc || '', days: Number(m.days) || 0
            })),
            includes: (Array.isArray(order.includes) ? order.includes : []).filter(x => (x || '').trim()).map(x => String(x).trim()),
            priceAdjustReason: order.priceAdjustReason || '',
            priceAdjustAt: order.priceAdjustAt || '',
            tierId: order.tierId || '',
            tierName: order.tierName || '',
            tierMatch: order.tierMatch || '',
            status: order.status || 'serving',
            payStatus: order.payStatus || ((order.status || 'serving') === 'unpaid' ? 'waiting' : 'confirmed'),
            voucher: order.voucher || null,
            voucherAudit: order.voucherAudit || null,
            payMethod: order.payMethod || '',
            createTime: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
                        ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            company: order.company || '',
            contact: order.contact || '',
            phone: order.phone || '',
            sales: order.sales || '',
            progress: order.status === 'unpaid' ? 0 : 10,
            rating: 0,
            reviewText: '', reviewTime: '', replyText: '', replyTime: ''
        };
        list.unshift(row);
        saveServiceOrders(list);
        return row;
    }

    // ========== 销售线索（企业端问答/雷达/诊断行为自动回流） ==========
    /** 读取销售线索 */
    function loadClues() {
        const data = _read(KEYS.CLUES, null);
        let list = (!data || !Array.isArray(data) || data.length === 0)
            ? JSON.parse(JSON.stringify(DEFAULT_CLUES))
            : data.filter(c => c && c.id && c.company);
        // 合并种子里新增的线索（按 id 增量补入）
        const exists = {};
        list.forEach(c => exists[c.id] = true);
        let added = false;
        DEFAULT_CLUES.forEach(ds => {
            if (!exists[ds.id]) { list.push(JSON.parse(JSON.stringify(ds))); added = true; }
        });
        if (added) _write(KEYS.CLUES, list);
        return list.map(c => ({
            id: c.id,
            company: c.company,
            source: c.source || '政策查询',
            sourceIcon: c.sourceIcon || 'fa-search',
            sourceColor: c.sourceColor || 'blue',
            intent: c.intent || '',
            contact: c.contact || '',
            phone: c.phone || '',
            sales: c.sales || '',
            salesInitial: c.salesInitial || '-',
            stage: c.stage || '待跟进',
            stageColor: c.stageColor || 'gray',
            enterTime: c.enterTime || '',
            lostTime: c.lostTime || '',
            createTime: c.createTime || '',
            note: c.note || ''
        }));
    }
    /** 保存销售线索 */
    function saveClues(list) {
        if (!Array.isArray(list)) return false;
        const cleaned = list.filter(c => c && c.id && c.company).map(c => ({
            id: c.id, company: c.company, source: c.source || '政策查询',
            sourceIcon: c.sourceIcon || 'fa-search', sourceColor: c.sourceColor || 'blue',
            intent: c.intent || '', contact: c.contact || '', phone: c.phone || '',
            sales: c.sales || '', salesInitial: c.salesInitial || '-',
            stage: c.stage || '待跟进', stageColor: c.stageColor || 'gray',
            enterTime: c.enterTime || '', lostTime: c.lostTime || '',
            createTime: c.createTime || '', note: c.note || ''
        }));
        return _write(KEYS.CLUES, cleaned);
    }
    // ========== 政策分享追踪（结构与报告 shares 一致；落地页 policy-viewer.html 上报浏览） ==========
    const DEFAULT_POLICY_SHARES = [
        { shareId: 'P303', policyId: 'ZHUANJIN', policyName: '专精特新企业奖励', batchName: '2026年度',
          toName: '陈志远', toPhone: '139****8899', channel: '站内推送', createdAt: '2026-10-14 16:40',
          converted: false, views: [] },
        // 站内消息演示数据：两条历史政策推送（一条未读、一条已读）
        { shareId: 'P305', policyId: 'CGZH', policyName: '科技成果转化补贴', batchName: '2026年度',
          toName: '陈志远', toPhone: '139****8899', channel: '站内推送', createdAt: '2026-10-13 11:25',
          converted: false, views: [] },
        { shareId: 'P304', policyId: 'GAOXIN', policyName: '高新技术企业认定管理办法', batchName: '2026年第三批',
          toName: '陈志远', toPhone: '139****8899', channel: '站内推送', createdAt: '2026-10-08 09:50',
          converted: false,
          views: [
              { at: '2026-10-08 14:30', durSec: 245 },
              { at: '2026-10-09 10:15', durSec: 130 }
          ] },
        // 个人账号「张三」的站内推送演示数据（一条未读、一条已读）
        { shareId: 'P306', policyId: 'LIXIANG_ZJ', policyName: '研发项目立项补贴', batchName: '2026年度',
          toName: '张三', toPhone: '136****0000', channel: '站内推送', createdAt: '2026-10-16 09:40',
          converted: false, views: [] },
        { shareId: 'P307', policyId: 'DENGLING', policyName: '瞪羚企业认定奖励', batchName: '2026年度认定',
          toName: '张三', toPhone: '136****0000', channel: '站内推送', createdAt: '2026-10-09 15:10',
          converted: false,
          views: [
              { at: '2026-10-09 20:05', durSec: 154 }
          ] },
        { shareId: 'P301', policyId: 'R&D_JJ', policyName: '研发费用加计扣除', batchName: '2026年10月预缴申报',
          toName: '陈志远', toPhone: '138****6601', channel: '外链', createdAt: '2026-10-10 14:20',
          converted: false,
          views: [
              { at: '2026-10-10 20:12', durSec: 95 },
              { at: '2026-10-12 09:40', durSec: 210 },
              { at: '2026-10-14 21:05', durSec: 66 }
          ] },
        { shareId: 'P302', policyId: 'GAOXIN', policyName: '高新技术企业认定管理办法', batchName: '2026年第三批',
          toName: '王明华', toPhone: '138****1234', channel: '站内推送', createdAt: '2026-09-26 10:05',
          converted: false,
          views: [
              { at: '2026-09-26 11:02', durSec: 185 }
          ] }
    ];
    /** 读取政策分享记录（含浏览明细）；缺失的种子分享（如站内推送 P303）幂等补入 */
    function loadPolicyShares() {
        const data = _read(KEYS.POLICY_SHARES, null);
        if (!data || !Array.isArray(data) || data.length === 0) {
            _write(KEYS.POLICY_SHARES, JSON.parse(JSON.stringify(DEFAULT_POLICY_SHARES)));
            return JSON.parse(JSON.stringify(DEFAULT_POLICY_SHARES));
        }
        var added = false;
        DEFAULT_POLICY_SHARES.forEach(function(ds) {
            var exists = false;
            for (var i = 0; i < data.length; i++) if (data[i] && data[i].shareId === ds.shareId) { exists = true; break; }
            if (!exists) { data.unshift(JSON.parse(JSON.stringify(ds))); added = true; }
        });
        if (added) _write(KEYS.POLICY_SHARES, data);
        return data;
    }
    /** 保存政策分享记录 */
    function savePolicyShares(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.POLICY_SHARES, list);
    }
    /** 新增一条政策分享（销售端"发起分享"调用），返回新记录 */
    function addPolicyShare(share) {
        const list = loadPolicyShares();
        const rec = {
            shareId: share.shareId, policyId: share.policyId, policyName: share.policyName,
            batchName: share.batchName || '', toName: share.toName || '', toPhone: share.toPhone || '',
            channel: share.channel || '外链', createdAt: share.createdAt || '',
            converted: false, views: []
        };
        list.unshift(rec);
        savePolicyShares(list);
        return rec;
    }

    // ========== 在线咨询消息（客户侧 policy-view 聊天窗 ↔ 销售端 H5 消息中心） ==========
    // 消息结构：{ id, customerName, policyId, policyName, shareId, from: 'customer'|'advisor', text, at, read(顾问是否已读) }
    const DEFAULT_CONSULT_MSGS = [
        { id: 'M_SEED_01', customerName: '陈志远', policyId: 'ZHUANJIN', policyName: '专精特新企业奖励', shareId: 'P303',
          from: 'customer', text: '张顾问，专精特新这条我们研发占比 4.8% 还差一点点，今年还有机会申报吗？', at: '2026-10-15 14:22', read: false },
        { id: 'M_SEED_02', customerName: '陈志远', policyId: 'ZHUANJIN', policyName: '专精特新企业奖励', shareId: 'P303',
          from: 'customer', text: '另外材料清单里"近两年审计报告"是必须的吗？我们今年的还没出。', at: '2026-10-15 14:35', read: false },
        { id: 'M_SEED_03', customerName: '张三', policyId: 'LIXIANG_ZJ', policyName: '研发项目立项补贴', shareId: 'P306',
          from: 'customer', text: '我公司下个月才注册，这个补贴到时候还能赶上一批吗？', at: '2026-10-16 09:58', read: false }
    ];
    /** 读取咨询消息（缺失的种子消息幂等补入） */
    function loadConsultMessages() {
        const data = _read(KEYS.CONSULT_MSGS, null);
        if (!data || !Array.isArray(data)) {
            _write(KEYS.CONSULT_MSGS, JSON.parse(JSON.stringify(DEFAULT_CONSULT_MSGS)));
            return JSON.parse(JSON.stringify(DEFAULT_CONSULT_MSGS));
        }
        var added = false;
        DEFAULT_CONSULT_MSGS.forEach(function(ds) {
            var exists = false;
            for (var i = 0; i < data.length; i++) if (data[i] && data[i].id === ds.id) { exists = true; break; }
            if (!exists) { data.push(JSON.parse(JSON.stringify(ds))); added = true; }
        });
        if (added) _write(KEYS.CONSULT_MSGS, data);
        return data;
    }
    /** 保存咨询消息 */
    function saveConsultMessages(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.CONSULT_MSGS, list);
    }
    /** 追加一条咨询消息（客户聊天窗/销售端回复调用），返回新消息 */
    function addConsultMessage(msg) {
        const list = loadConsultMessages();
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const rec = {
            id: 'M' + now.getTime() + '_' + Math.floor(Math.random() * 1000),
            customerName: msg.customerName || '访客',
            policyId: msg.policyId || '', policyName: msg.policyName || '',
            svcId: msg.svcId || '', svcName: msg.svcName || '',
            bundleId: msg.bundleId || '', bundleToken: msg.bundleToken || '',
            quoteId: msg.quoteId || '',
            shareId: msg.shareId || '',
            from: msg.from === 'advisor' ? 'advisor' : 'customer',
            text: String(msg.text || ''),
            at: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            read: msg.from === 'advisor' ? true : !!msg.read
        };
        list.push(rec);
        saveConsultMessages(list);
        return rec;
    }

    // ========== 委托申报单（客户侧 policy-view 委托表单 → 销售端 H5 消息中心处理） ==========
    // 结构：{ id, customerName, policyId, policyName, shareId, contact, phone, remark, at, status: 待处理|跟进中|已办结 }
    const DEFAULT_ENTRUSTS = [
        { id: 'WT001', customerName: '陈志远', policyId: 'ZHUANJIN', policyName: '专精特新企业奖励', shareId: 'P303',
          contact: '陈志远', phone: '139****8899', remark: '想评估一下我们研发占比 4.8% 今年能不能冲一下，顺便了解服务费用。', at: '2026-10-15 15:02', status: '待处理' },
        { id: 'WT002', customerName: '张三', policyId: 'LIXIANG_ZJ', policyName: '研发项目立项补贴', shareId: 'P306',
          contact: '张三', phone: '137****5566', remark: '公司 11 月注册下来，想先约个时间聊聊申报规划。', at: '2026-10-16 10:20', status: '跟进中' }
    ];
    /** 读取委托申报单（缺失的种子单幂等补入） */
    function loadEntrusts() {
        const data = _read(KEYS.ENTRUSTS, null);
        if (!data || !Array.isArray(data)) {
            _write(KEYS.ENTRUSTS, JSON.parse(JSON.stringify(DEFAULT_ENTRUSTS)));
            return JSON.parse(JSON.stringify(DEFAULT_ENTRUSTS));
        }
        var added = false;
        DEFAULT_ENTRUSTS.forEach(function(ds) {
            var exists = false;
            for (var i = 0; i < data.length; i++) if (data[i] && data[i].id === ds.id) { exists = true; break; }
            if (!exists) { data.push(JSON.parse(JSON.stringify(ds))); added = true; }
        });
        if (added) _write(KEYS.ENTRUSTS, data);
        return data;
    }
    /** 保存委托申报单 */
    function saveEntrusts(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.ENTRUSTS, list);
    }
    /** 新增委托申报单（客户提交委托表单时调用），返回新单 */
    function addEntrust(entrust) {
        const list = loadEntrusts();
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const rec = {
            id: 'WT' + now.getTime().toString().slice(-8),
            customerName: entrust.customerName || '访客',
            policyId: entrust.policyId || '', policyName: entrust.policyName || '',
            shareId: entrust.shareId || '',
            contact: entrust.contact || '', phone: entrust.phone || '',
            remark: entrust.remark || '',
            at: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            status: '待处理'
        };
        list.unshift(rec);
        saveEntrusts(list);
        return rec;
    }

    /** 新增一条线索（企业端问答/雷达/诊断触发时调用），返回新线索 */
    function addClue(clue) {
        const list = loadClues();
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        // 同源同客户去重：待跟进/跟进中的同来源线索已存在时，仅刷新时间与备注（避免同一客户反复咨询刷出多条线索）
        for (var d = 0; d < list.length; d++) {
            var ex = list[d];
            if (ex && ex.company === (clue.company || '匿名企业') && ex.source === (clue.source || '政策查询') &&
                (ex.stage === '待跟进' || ex.stage === '跟进中')) {
                ex.enterTime = '刚刚进入';
                if (clue.intent) ex.intent = clue.intent;
                if (clue.note) ex.note = clue.note;
                saveClues(list);
                return ex;
            }
        }
        const id = 'XS' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
                   String(Math.floor(Math.random() * 900) + 100);
        // 来源默认图标与配色
        const sourceMap = {
            '问答触发': { icon: 'fa-comments', color: 'orange' },
            '诊断触发': { icon: 'fa-stethoscope', color: 'purple' },
            '雷达触发': { icon: 'fa-bullseye', color: 'indigo' },
            '咨询触发': { icon: 'fa-headphones', color: 'amber' },
            '委托触发': { icon: 'fa-briefcase', color: 'green' },
            '政策查询': { icon: 'fa-search', color: 'blue' }
        };
        const sm = sourceMap[clue.source] || sourceMap['政策查询'];
        const row = {
            id,
            company: clue.company || '匿名企业',
            source: clue.source || '政策查询',
            sourceIcon: sm.icon,
            sourceColor: sm.color,
            intent: clue.intent || '',
            sales: clue.sales || '',
            salesInitial: clue.sales ? clue.sales.charAt(0) : '-',
            stage: clue.stage || '待跟进',
            stageColor: 'gray',
            enterTime: '刚刚进入',
            createTime: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
                        ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
            note: clue.note || ''
        };
        list.unshift(row);
        saveClues(list);
        return row;
    }

    /** 读取申报成本参数 */
    function loadCostConfig() {
        const data = _read(KEYS.COST_CONFIG, null);
        if (!data) return DEFAULT_COST_CONFIG;
        return {
            hrDays:    Number(data.hrDays)    || DEFAULT_COST_CONFIG.hrDays,
            hrRate:    Number(data.hrRate)    || DEFAULT_COST_CONFIG.hrRate,
            serviceFee:Number(data.serviceFee)|| DEFAULT_COST_CONFIG.serviceFee,
            otherFee:  Number(data.otherFee)  || DEFAULT_COST_CONFIG.otherFee
        };
    }

    /** 读取到账周期配置（加急系数等） */
    function loadCashflowConfig() {
        const data = _read(KEYS.CASHFLOW_CONFIG, null);
        if (!data) return DEFAULT_CASHFLOW_CONFIG;
        return {
            speedCoefficients: data.speedCoefficients || DEFAULT_CASHFLOW_CONFIG.speedCoefficients
        };
    }

    /** 读取资质判定规则 */
    function loadQualRules() {
        const data = _read(KEYS.QUAL_RULES, null);
        if (!data || !Array.isArray(data) || data.length === 0) return DEFAULT_QUAL_RULES;
        return data.filter(q => q && q.id && q.name).map(q => ({
            id: q.id,
            name: q.name,
            score: Number(q.score) || 0,
            pass: Number(q.pass) || 60,
            warn: q.warn || '',
            linkedPolicy: q.linkedPolicy || ''
        }));
    }

    /** 读取测算方案存档列表 */
    function loadCalcSchemes() {
        const data = _read(KEYS.CALC_SCHEMES, null);
        if (!data || !Array.isArray(data)) return [];
        return data;
    }

    // ========== 写入函数（后台页面使用） ==========

    /** 保存政策收益模型 */
    function savePolicyDB(db) {
        return _write(KEYS.POLICY_MODEL, db);
    }

    /** 保存申报成本参数 */
    function saveCostConfig(cfg) {
        return _write(KEYS.COST_CONFIG, cfg);
    }

    /** 保存到账周期配置 */
    function saveCashflowConfig(cfg) {
        return _write(KEYS.CASHFLOW_CONFIG, cfg);
    }

    /** 保存资质判定规则 */
    function saveQualRules(rules) {
        return _write(KEYS.QUAL_RULES, rules);
    }

    /** 新增一条测算方案存档（前端计算器调用） */
    function addCalcScheme(scheme) {
        const list = loadCalcSchemes();
        scheme.id = 'SCH-' + Date.now();
        scheme.createdAt = new Date().toISOString();
        list.unshift(scheme); // 最新的排前面
        // 最多保留 200 条
        if (list.length > 200) list.length = 200;
        return _write(KEYS.CALC_SCHEMES, list);
    }

    /** 清空测算方案存档 */
    function clearCalcSchemes() {
        return _write(KEYS.CALC_SCHEMES, []);
    }

    // ========== 配置同步状态检查 ==========
    /** 返回各配置项的同步状态（是否已有后台下发数据） */
    function getSyncStatus() {
        return {
            policyModel:    localStorage.getItem(KEYS.POLICY_MODEL)    !== null,
            costConfig:     localStorage.getItem(KEYS.COST_CONFIG)     !== null,
            cashflowConfig: localStorage.getItem(KEYS.CASHFLOW_CONFIG) !== null,
            qualRules:      localStorage.getItem(KEYS.QUAL_RULES)     !== null,
            schemeCount:    loadCalcSchemes().length
        };
    }

    // ========== 默认申报项目配置 ==========
    // v11: 申报项目新增 regionOverrides（分层继承地区差异配置），旧数据自动补空对象
    // 数据模型：project.groups = 国家级基础模板（不变）；project.regionOverrides = { [层级标识]: { adds:[], edits:[], removes:[] } }
    const DEFAULT_DECLARATION_PROJECTS = [
        {
            id: 'gqx',
            name: '国家高新技术企业认定',
            level: '国家级', type: '资金补贴', status: '申报中', statusColor: 'green',
            icon: 'fa-star', iconColor: 'blue',
            dept: '科技部火炬中心',
            applyUrl: 'https://www.innocom.gov.cn/',
            region: { province: '全国', city: '', district: '' },
            deadline: '2026-08-18 (4天后)',
            subsidy: '¥50万 - 200万 + 所得税减免10%',
            progress: 65,
            stages: [
                { name:'材料准备', status:'done', date:'07-01', desc:'企业基础材料+财务+IP归集完成', rate:100 },
                { name:'提交申请', status:'done', date:'07-28', desc:'区科技局在线申报系统提交成功', rate:100 },
                { name:'专家评审', status:'doing', date:'08-10', desc:'技术+财务双维度评审进行中', rate:55 },
                { name:'公示名单', status:'pending', date:'09-15', desc:'拟认定企业名单公示期10个工作日', rate:0 },
                { name:'证书颁发', status:'pending', date:'10-01', desc:'制发高企证书并完成备案', rate:0 }
            ],
            reminders: [
                { lv:'urgent', title:'研发费用明细表缺失', time:'今天', desc:'需3天内上传近3年研发费用辅助账' },
                { lv:'warn', title:'科技成果转化证明待补充', time:'2天后', desc:'高新产品收入占比≥60%佐证材料' },
                { lv:'info', title:'评审反馈回复', time:'12天后', desc:'专家评审反馈窗口开放' },
                { lv:'done', title:'知识产权评价报告', time:'已完成', desc:'12项发明专利+28软著已归集' }
            ],
            groups: [
                { title:'基础资质类材料', icon:'fa-id-card', color:'blue', items:[
                    { id:'m1', name:'高新技术企业认定申请书', required:true, status:'done', tip:'系统在线填写后导出PDF，需法人签字、加盖企业公章后扫描上传。', sampleName:'高企申请书填写样例.pdf', samplePreview:'申请书共包含8个核心章节：企业基本信息、知识产权表、研发项目表等...' },
                    { id:'m2', name:'企业营业执照副本', required:true, status:'done', tip:'三证合一彩色扫描件，需最新年检有效状态。', sampleName:'营业执照扫描件样例.jpg', samplePreview:'统一社会信用代码：913701XXXXXXXXXXXX...' },
                    { id:'m3', name:'近3年年度审计报告', required:true, status:'done', tip:'必须具备资质的会计师事务所出具；报告首页防伪二维码需清晰可扫。', sampleName:'年度审计报告模板.pdf', samplePreview:'审计报告 我们审计了后附的XX公司财务报表...' },
                    { id:'m4', name:'企业所得税年度纳税申报表', required:true, status:'warn', tip:'近3年A类申报表主表+全部附表；研发费用加计扣除优惠明细表务必完整。', sampleName:'企业所得税申报表样例.pdf', samplePreview:'中华人民共和国企业所得税年度纳税申报表(A类)...' }
                ]},
                { title:'知识产权类材料', icon:'fa-shield', color:'orange', items:[
                    { id:'m5', name:'知识产权证书及缴费凭证', required:true, status:'done', tip:'发明专利、实用新型、软著等证书扫描件+最近一次年费缴费收据。', sampleName:'专利证书样例.png', samplePreview:'证书号第XXXXXX号 发明专利证书...' },
                    { id:'m6', name:'知识产权有效性评价报告', required:true, status:'warn', tip:'国家知识产权局出具的专利权评价报告。', sampleName:'专利权评价报告样例.pdf', samplePreview:'国家知识产权局 专利权评价报告...' },
                    { id:'m7', name:'知识产权关联研发项目说明', required:false, status:'todo', tip:'每项IP对应说明其来源、与核心技术关联度、在高新产品中的应用场景。', sampleName:'IP-项目映射表.xlsx', samplePreview:'序号|专利名称|专利号|对应研发项目|转化产品...' }
                ]},
                { title:'研发投入与财务类', icon:'fa-line-chart', color:'green', items:[
                    { id:'m8', name:'近3年研发费用辅助账', required:true, status:'todo', tip:'按八大费用分类；委外需提供合同+发票；其他费用不得超过研发总额20%。', sampleName:'研发费用辅助账模板.xlsx', samplePreview:'研发项目编号：RD03 项目名称：高效光伏组件研发...' },
                    { id:'m9', name:'高新产品收入明细表', required:true, status:'warn', tip:'高新产品（PS）收入须占同期总收入≥60%。', sampleName:'高新产品收入表.xlsx', samplePreview:'高新产品名称 收入金额(万元) 占比 对应核心技术...' },
                    { id:'m10', name:'研发费用加计扣除证明', required:false, status:'done', tip:'税局出具的A107012表或研发项目鉴定意见。', sampleName:'加计扣除鉴定表.pdf', samplePreview:'研发项目鉴定意见书 项目编号：RD03...' }
                ]},
                { title:'科技成果转化与组织管理', icon:'fa-flask', color:'purple', items:[
                    { id:'m11', name:'科技成果转化汇总表', required:true, status:'todo', tip:'近3年年均转化≥5项为满分档。', sampleName:'成果转化汇总表.xlsx', samplePreview:'序号|转化项目名称|转化方式|对应IP|完成时间...' },
                    { id:'m12', name:'研发组织管理制度文件', required:true, status:'done', tip:'研发项目立项管理、研发投入核算、研发人员绩效考核等制度。', sampleName:'研发管理制度汇编.pdf', samplePreview:'济南XX新能源科技有限公司 文件 XX科字〔2025〕008号...' }
                ]}
            ],
            // === 地区差异覆盖（分层继承：国家级为基础 → 省增量覆盖 → 市增量覆盖 → 区县增量覆盖） ===
            // 层级 key: 'province·四川省' / 'province·四川省·city·成都市' / 'province·四川省·city·成都市·district·高新区'
            regionOverrides: {
                // —— 四川省：在国家级 12 项基础上 +2 增量 +1 必填覆盖 ——
                'province·四川省': {
                    adds: [
                        { group:'基础资质类材料', id:'sc1', name:'四川省科技创新平台认定证明', required:true, tip:'四川省高新技术企业培育库入库通知书、省级研发中心/工程中心证明。', sampleName:'四川省创新平台认定样例.pdf', samplePreview:'四川省科学技术厅 关于认定2025年度四川省高新技术企业培育库入库企业的通知...' },
                        { group:'科技成果转化与组织管理', id:'sc2', name:'企业职工人数说明（四川格式）', required:true, tip:'四川省要求附近3年在职职工人数变化表，格式必须用四川省科技厅模板。', sampleName:'四川职工人数模板.xlsx', samplePreview:'| 年度 | 总人数 | 科技人员 | 研发人员 | 占比 | 社保基数 |' }
                    ],
                    edits: [
                        // 国家级 m4 选填 → 四川省改为必填
                        { itemId:'m4', changes:{ required:true, tip:'【四川省要求】近3年A类申报表主表+全部附表；研发费用加计扣除优惠明细表务必完整；四川省对申报表完整性核查比国家级更严。' } }
                    ],
                    removes: []
                },
                // —— 成都市：在继承国家级+四川省基础上 +1 增量 +1 删除 ——
                'province·四川省·city·成都市': {
                    adds: [
                        { group:'基础资质类材料', id:'cd1', name:'成都市高新区/天府新区企业证明', required:true, tip:'注册在高新区/天府新区的企业需提供园区入驻通知书或片区企业认定证明，可享受成都市级配套奖励。', sampleName:'成都高新区入驻证明样例.pdf', samplePreview:'成都高新技术产业开发区管委会 关于同意XX公司入驻的批复...' }
                    ],
                    edits: [],
                    // 成都市不强制要求四川省那个"职工人数说明"（成都走市级简化流程）
                    removes: ['sc2']
                },
                // —— 广东省：在国家级基础上 +2 增量 ——
                'province·广东省': {
                    adds: [
                        { group:'基础资质类材料', id:'gd1', name:'广东省"专精特新"资质证明（如有）', required:false, tip:'已获广东省专精特新认定的企业高企申报可享受广东省科技厅"免审通道"。', sampleName:'广东专精特新证书样例.pdf', samplePreview:'广东省工业和信息化厅 专精特新中小企业证书...' },
                        { group:'知识产权类材料', id:'gd2', name:'广东省知识产权保护中心备案证明', required:true, tip:'广东省要求高企企业须在广东省知识产权保护中心完成备案，提供备案回执。', sampleName:'广东IP备案回执样例.pdf', samplePreview:'广东省知识产权保护中心 备案回执 备案编号：GD-IP-2025-XXXX...' }
                    ],
                    edits: [],
                    removes: []
                }
            }
        },
        {
            id: 'zjtx',
            name: '山东省专精特新企业认定',
            level: '省级', type: '税收减免', status: '申报中', statusColor: 'green',
            icon: 'fa-rocket', iconColor: 'emerald',
            dept: '山东省工信厅',
            applyUrl: 'https://gxt.shandong.gov.cn/',
            region: { province: '山东省', city: '', district: '' },
            deadline: '2026-09-01 (18天后)',
            subsidy: '¥50万奖励 + 研发费用175%加计扣除',
            progress: 35,
            stages: [
                { name:'准备材料', status:'done', date:'07-20', desc:'专精特新基础数据梳理完成', rate:100 },
                { name:'提交申请', status:'doing', date:'08-12', desc:'省工信厅系统在线填报中', rate:40 },
                { name:'各市初审', status:'pending', date:'09-05', desc:'各市工信局核查+现场抽查', rate:0 },
                { name:'专家评审', status:'pending', date:'09-25', desc:'省厅组织专家量化打分', rate:0 },
                { name:'公示发布', status:'pending', date:'10-20', desc:'拟认定企业名单公示', rate:0 }
            ],
            reminders: [
                { lv:'warn', title:'财务报表尚未上传', time:'2天后', desc:'2023-2025三年审计报告扫描件' },
                { lv:'warn', title:'社保缴纳证明待补充', time:'5天后', desc:'连续6个月社保缴纳人员明细' },
                { lv:'info', title:'现场核查通知', time:'20天后', desc:'市工信局现场检查排期' },
                { lv:'done', title:'研发项目立项材料', time:'已完成', desc:'8项主导产品研发立项报告' }
            ],
            groups: [
                { title:'主体资格与基础信息', icon:'fa-id-card', color:'blue', items:[
                    { id:'z1', name:'专精特新申请表', required:true, status:'done', tip:'工信厅系统在线填报导出；主营业务收入占比需≥70%。', sampleName:'专精特新申请表样例.pdf', samplePreview:'一、企业基本信息 企业名称：山东XX智能装备有限公司...' },
                    { id:'z2', name:'营业执照与章程', required:true, status:'done', tip:'三证合一彩色扫描件；公司章程需含股东签字盖章页。', sampleName:'公司章程样例.pdf', samplePreview:'山东XX智能装备有限公司 章程 第一章 总则...' }
                ]},
                { title:'专业化与精细化', icon:'fa-bullseye', color:'indigo', items:[
                    { id:'z3', name:'财务报表(近2年)', required:true, status:'todo', tip:'营业收入复合增长率≥10%加分；利润率≥10%加分。', sampleName:'利润表对比样例.xlsx', samplePreview:'项目 2023年 2024年 2025年 复合增长率...' },
                    { id:'z4', name:'社保缴纳人员明细', required:true, status:'todo', tip:'近6个月社保局打印版；研发人员占比≥15%为加分档。', sampleName:'社保明细表.xlsx', samplePreview:'月份 参保人数 社保缴纳总额 其中研发人员...' }
                ]},
                { title:'特色化与新颖化', icon:'fa-lightbulb-o', color:'amber', items:[
                    { id:'z5', name:'特色产品证明材料', required:true, status:'warn', tip:'行业标准/团体标准参与证明；产品获省部级奖项。', sampleName:'首台套认定证书.pdf', samplePreview:'山东省首台(套)技术装备 认定证书...' },
                    { id:'z6', name:'研发与创新能力材料', required:true, status:'warn', tip:'有效IP清单≥10项加分；研发投入强度≥5%加分。', sampleName:'IP与创新能力汇总.xlsx', samplePreview:'知识产权类型 数量 其中有效 近3年新增...' }
                ]}
            ]
        },
        {
            id: 'znzz',
            name: '济南市智能制造示范企业',
            level: '市级', type: '资质认定', status: '即将截止', statusColor: 'orange',
            icon: 'fa-bolt', iconColor: 'orange',
            dept: '济南市工信局',
            region: { province: '山东省', city: '济南市', district: '' },
            deadline: '2026-08-08 (3天后·紧急)',
            subsidy: '¥20万奖励 + 项目贷款贴息',
            progress: 85,
            stages: [
                { name:'材料准备', status:'done', date:'06-25', desc:'智能制造场景梳理完成', rate:100 },
                { name:'提交申报', status:'done', date:'07-15', desc:'区工信局线上系统提交', rate:100 },
                { name:'区级初审', status:'done', date:'07-28', desc:'区工信局核查通过', rate:100 },
                { name:'现场核查', status:'doing', date:'08-05', desc:'专家现场核查智能产线', rate:70 },
                { name:'公示发布', status:'pending', date:'08-25', desc:'示范企业名单公示', rate:0 },
                { name:'授牌发证', status:'pending', date:'09-10', desc:'正式授牌+资金下达', rate:0 }
            ],
            reminders: [
                { lv:'urgent', title:'智能车间项目报告缺失', time:'今天', desc:'需3天内补齐1.5万字车间建设报告' },
                { lv:'urgent', title:'行业专家推荐函待签署', time:'1天后', desc:'需2位同行业正高级专家签字推荐' },
                { lv:'info', title:'现场核查日程', time:'3天后', desc:'8月11日上午9:00 专家现场核查' },
                { lv:'done', title:'基础申报材料', time:'已完成', desc:'申请表+营业执照+财务数据已齐' }
            ],
            groups: [
                { title:'示范企业基础材料', icon:'fa-building', color:'blue', items:[
                    { id:'x1', name:'智能制造示范企业申请书', required:true, status:'done', tip:'围绕5大维度：智能制造成熟度、数字化基础设施等。', sampleName:'智能制造申请书样例.pdf', samplePreview:'一、企业基本情况 二、智能制造成熟度评估...' },
                    { id:'x2', name:'营业执照与生产资质', required:true, status:'done', tip:'经营范围含制造类；生产许可证、环评安评等资质有效。', sampleName:'生产许可证样例.jpg', samplePreview:'全国工业产品生产许可证...' }
                ]},
                { title:'车间建设与项目报告', icon:'fa-cogs', color:'cyan', items:[
                    { id:'x3', name:'智能车间建设报告', required:true, status:'todo', tip:'最核心材料：不少于1.5万字；含车间布局图、产线流程图等。', sampleName:'智能车间建设报告模板.docx', samplePreview:'《智能焊接车间建设与运营报告》 摘要：本车间建成于2024年6月...' },
                    { id:'x4', name:'行业专家推荐函(2封)', required:true, status:'todo', tip:'需同行业正高级技术职称专家；手写签字+职称证复印件。', sampleName:'专家推荐函模板.doc', samplePreview:'专家推荐函 致济南市工业和信息化局：...' }
                ]},
                { title:'数字化与绩效数据', icon:'fa-area-chart', color:'purple', items:[
                    { id:'x5', name:'数字化装备清单与联网率', required:true, status:'warn', tip:'关键工序数控化率≥80%加分。', sampleName:'设备联网率报表.xlsx', samplePreview:'工序 设备总数 联网数 联网率 数控化率...' },
                    { id:'x6', name:'综合效益对比表', required:false, status:'done', tip:'建设前后对比：生产效率、运营成本、产品研发周期等。', sampleName:'综合效益对比表.xlsx', samplePreview:'核心指标 建设前 建设后 改善率...' }
                ]}
            ]
        },
        {
            id: 'kjxq',
            name: '科技型中小企业评价入库',
            level: '国家级', type: '资质入库', status: '待申报', statusColor: 'blue',
            icon: 'fa-flask', iconColor: 'purple',
            dept: '科技部服务中心',
            applyUrl: 'https://fuwu.most.gov.cn/',
            region: { province: '全国', city: '', district: '' },
            deadline: '2026-09-10 (27天后)',
            subsidy: '研发费用175%加计扣除 + 亏损结转10年',
            progress: 10,
            stages: [
                { name:'企业自评', status:'doing', date:'08-20', desc:'科技型中小企业系统自评分', rate:30 },
                { name:'在线填报', status:'pending', date:'08-28', desc:'科技部火炬中心系统填报', rate:0 },
                { name:'省级审核', status:'pending', date:'09-05', desc:'省科技厅批量审核', rate:0 },
                { name:'公示入库', status:'pending', date:'09-25', desc:'入库名单公示+入库登记编号', rate:0 }
            ],
            reminders: [
                { lv:'info', title:'入库填报窗口开放', time:'10天后', desc:'系统开放日2026-08-20 09:00' },
                { lv:'info', title:'研发费用辅助账归集', time:'建议准备', desc:'2025年度研发费用辅助账建议提前整理' }
            ],
            groups: [
                { title:'入库填报基础材料', icon:'fa-file-text-o', color:'blue', items:[
                    { id:'k1', name:'企业基础信息表', required:true, status:'todo', tip:'职工总数≤500人、年营收≤2亿、资产总额≤2亿。', sampleName:'中小企业基础信息表.xlsx', samplePreview:'指标 数值 达标判断 职工总数(人) 286 ≤500 ✓...' }
                ]},
                { title:'研发与IP证明', icon:'fa-flask', color:'purple', items:[
                    { id:'k2', name:'知识产权清单', required:true, status:'warn', tip:'1项发明专利或5项实用新型/软著即可满分档。', sampleName:'知识产权清单.xlsx', samplePreview:'序号 类型 名称 专利号 获取时间 状态...' },
                    { id:'k3', name:'2025年度研发项目表', required:true, status:'todo', tip:'项目名称、起止时间、参与人员、投入经费。', sampleName:'研发项目表.xlsx', samplePreview:'项目编号 名称 起止 人员 经费(万) 技术领域...' }
                ]}
            ]
        },
        {
            id: 'gd_zjtx',
            name: '广东省专精特新中小企业认定',
            level: '省级', type: '税收减免', status: '申报中', statusColor: 'green',
            icon: 'fa-rocket', iconColor: 'emerald',
            dept: '广东省工业和信息化厅',
            applyUrl: 'https://gdii.gd.gov.cn/',
            region: { province: '广东省', city: '', district: '' },
            deadline: '2027-01-15 (23天后)',
            subsidy: '¥100万奖励 + 研发费用175%加计扣除',
            progress: 45,
            stages: [
                { name:'材料准备', status:'doing', date:'12-20', desc:'专业化指标与财务数据归集中', rate:60 },
                { name:'地市初审', status:'pending', date:'01-20', desc:'各地市工信局形式审查', rate:0 },
                { name:'专家评审', status:'pending', date:'02-15', desc:'省厅组织专家量化评分', rate:0 },
                { name:'公示发布', status:'pending', date:'03-10', desc:'拟认定名单公示10个工作日', rate:0 }
            ],
            reminders: [
                { lv:'warn', title:'审计报告待上传', time:'5天后', desc:'近两年审计报告扫描件需盖章' },
                { lv:'info', title:'研发费用辅助账归集', time:'建议准备', desc:'2024-2025年度研发费用按项目归集' },
                { lv:'done', title:'专精特新自评表', time:'已完成', desc:'专业化/精细化/特色化/新颖化四维自评' }
            ],
            groups: [
                { title:'主体资格材料', icon:'fa-id-card', color:'blue', items:[
                    { id:'gd1', name:'专精特新中小企业申请表', required:true, status:'done', tip:'省级系统在线填报导出，需法人签字盖章。', sampleName:'专精特新申请表样例.pdf', samplePreview:'一、企业基本情况 二、专业化指标...' },
                    { id:'gd2', name:'营业执照与章程', required:true, status:'done', tip:'三证合一扫描件；章程需含股东签章页。', sampleName:'营业执照样例.jpg', samplePreview:'统一社会信用代码：9144XXXXXXXXXXXXXX...' }
                ]},
                { title:'专业化与创新能力', icon:'fa-bullseye', color:'indigo', items:[
                    { id:'gd3', name:'近两年财务审计报告', required:true, status:'todo', tip:'营业收入增长率、利润率需达加分档。', sampleName:'审计报告样例.pdf', samplePreview:'审计报告 我们审计了后附的财务报表...' },
                    { id:'gd4', name:'知识产权与研发项目清单', required:true, status:'warn', tip:'有效知识产权≥5项，近两年研发投入占比≥3%。', sampleName:'IP清单.xlsx', samplePreview:'序号 类型 名称 专利号 状态...' }
                ]}
            ]
        },
        {
            id: 'js_gqrd',
            name: '江苏省高新技术企业培育入库',
            level: '省级', type: '资质入库', status: '申报中', statusColor: 'green',
            icon: 'fa-database', iconColor: 'blue',
            dept: '江苏省科学技术厅',
            applyUrl: 'https://kxjst.jiangsu.gov.cn/',
            region: { province: '江苏省', city: '', district: '' },
            deadline: '2027-02-28 (67天后)',
            subsidy: '入库奖励¥10万 + 高企认定优先支持',
            progress: 30,
            stages: [
                { name:'自评与入库申请', status:'doing', date:'12-22', desc:'对照培育条件完成自评', rate:40 },
                { name:'设区市推荐', status:'pending', date:'02-10', desc:'各设区市科技局审核推荐', rate:0 },
                { name:'省厅审核', status:'pending', date:'03-05', desc:'省科技厅集中审核入库', rate:0 },
                { name:'入库公示', status:'pending', date:'03-25', desc:'培育库入库名单公示', rate:0 }
            ],
            reminders: [
                { lv:'info', title:'研发费用归集口径确认', time:'建议准备', desc:'按高企口径归集近三年研发费用' },
                { lv:'warn', title:'科技人员名单待补充', time:'7天后', desc:'需提供社保或个税佐证' }
            ],
            groups: [
                { title:'入库基础材料', icon:'fa-file-text-o', color:'blue', items:[
                    { id:'js1', name:'高新技术企业培育入库申请表', required:true, status:'todo', tip:'省科技厅系统在线填报，自评得分需≥50分。', sampleName:'培育入库申请表样例.pdf', samplePreview:'一、企业基本信息 二、创新能力自评...' },
                    { id:'js2', name:'企业营业执照副本', required:true, status:'done', tip:'注册满一年以上的有效营业执照。', sampleName:'营业执照样例.jpg', samplePreview:'名称：江苏XX智能科技有限公司...' }
                ]},
                { title:'创新与财务证明', icon:'fa-line-chart', color:'green', items:[
                    { id:'js3', name:'近三年研发费用归集表', required:true, status:'todo', tip:'研发费用占销售收入比例需达标。', sampleName:'研发费用归集表.xlsx', samplePreview:'年度 研发费用 销售收入 占比...' },
                    { id:'js4', name:'知识产权证明材料', required:true, status:'warn', tip:'Ⅰ类知识产权优先，Ⅱ类需≥5项。', sampleName:'专利证书样例.png', samplePreview:'发明专利证书 证书号第XXXXXX号...' }
                ]}
            ]
        },
        {
            id: 'bj_znzz',
            name: '北京市智能制造标杆企业',
            level: '市级', type: '资质认定', status: '申报中', statusColor: 'green',
            icon: 'fa-industry', iconColor: 'orange',
            dept: '北京市经济和信息化局',
            applyUrl: 'https://jxj.beijing.gov.cn/',
            region: { province: '北京市', city: '北京市', district: '' },
            deadline: '2027-01-31 (39天后)',
            subsidy: '¥50万奖励 + 智能工厂改造优先支持',
            progress: 55,
            stages: [
                { name:'材料准备', status:'done', date:'12-10', desc:'智能制造能力成熟度自评完成', rate:100 },
                { name:'线上申报', status:'doing', date:'12-25', desc:'市经信局系统填报中', rate:50 },
                { name:'专家评审', status:'pending', date:'02-10', desc:'现场核查+答辩评审', rate:0 },
                { name:'名单发布', status:'pending', date:'03-15', desc:'标杆企业名单公示授牌', rate:0 }
            ],
            reminders: [
                { lv:'urgent', title:'智能制造成熟度评估报告缺失', time:'3天后', desc:'需第三方机构出具的成熟度等级证书' },
                { lv:'info', title:'现场核查预约', time:'预计下周', desc:'专家组将实地核查智能产线' }
            ],
            groups: [
                { title:'申报基础材料', icon:'fa-building', color:'blue', items:[
                    { id:'bj1', name:'智能制造标杆企业申报书', required:true, status:'done', tip:'围绕数字化设计、智能生产、协同制造等维度撰写。', sampleName:'标杆企业申报书样例.pdf', samplePreview:'一、企业概况 二、智能制造建设情况...' },
                    { id:'bj2', name:'营业执照与生产资质', required:true, status:'done', tip:'经营范围含制造业务；环评、安评齐全。', sampleName:'生产许可证样例.jpg', samplePreview:'全国工业产品生产许可证...' }
                ]},
                { title:'智能化建设证明', icon:'fa-cogs', color:'cyan', items:[
                    { id:'bj3', name:'智能制造成熟度评估证书', required:true, status:'todo', tip:'需达到二级及以上成熟度等级。', sampleName:'成熟度证书样例.pdf', samplePreview:'智能制造能力成熟度等级证书 二级...' },
                    { id:'bj4', name:'关键工序数控化率证明', required:true, status:'warn', tip:'关键工序数控化率≥70%。', sampleName:'设备清单.xlsx', samplePreview:'工序 设备数 数控设备数 数控化率...' }
                ]}
            ]
        },
        {
            id: 'sc_cxqy',
            name: '四川省创新型中小企业评价',
            level: '省级', type: '资质入库', status: '待申报', statusColor: 'blue',
            icon: 'fa-lightbulb-o', iconColor: 'purple',
            dept: '四川省经济和信息化厅',
            applyUrl: 'https://jxt.sc.gov.cn/',
            region: { province: '四川省', city: '', district: '' },
            deadline: '2027-03-20 (87天后)',
            subsidy: '入库培育 + 专精特新申报优先通道',
            progress: 15,
            stages: [
                { name:'自评打分', status:'doing', date:'12-23', desc:'按创新能力/成长性/专业化三维自评', rate:20 },
                { name:'在线填报', status:'pending', date:'02-20', desc:'省经信厅评价系统填报', rate:0 },
                { name:'市级审核', status:'pending', date:'03-10', desc:'市经信局核查推荐', rate:0 },
                { name:'省级公示', status:'pending', date:'04-01', desc:'创新型中小企业名单公示', rate:0 }
            ],
            reminders: [
                { lv:'info', title:'评价指标口径确认', time:'建议准备', desc:'创新能力指标含研发投入、知识产权等' }
            ],
            groups: [
                { title:'评价基础材料', icon:'fa-file-text-o', color:'blue', items:[
                    { id:'sc1', name:'创新型中小企业评价表', required:true, status:'todo', tip:'线上系统自动生成，需企业确认签章。', sampleName:'评价表样例.pdf', samplePreview:'一、企业基本信息 二、创新能力指标...' },
                    { id:'sc2', name:'营业执照副本', required:true, status:'done', tip:'注册地在四川省内的有效营业执照。', sampleName:'营业执照样例.jpg', samplePreview:'名称：成都XX科技有限公司...' }
                ]},
                { title:'创新与成长性证明', icon:'fa-flask', color:'purple', items:[
                    { id:'sc3', name:'知识产权清单及证书', required:true, status:'warn', tip:'至少1项Ⅰ类或5项Ⅱ类知识产权。', sampleName:'IP清单.xlsx', samplePreview:'序号 类型 名称 授权日 状态...' },
                    { id:'sc4', name:'近两年财务报表', required:true, status:'todo', tip:'体现营业收入与利润增长情况。', sampleName:'财务报表.xlsx', samplePreview:'项目 2024年 2025年 增长率...' }
                ]}
            ]
        },
        {
            id: 'zj_rdbt',
            name: '浙江省企业研发费用补助',
            level: '省级', type: '资金补贴', status: '申报中', statusColor: 'green',
            icon: 'fa-money', iconColor: 'green',
            dept: '浙江省科学技术厅',
            applyUrl: 'https://kjt.zj.gov.cn/',
            region: { province: '浙江省', city: '', district: '' },
            deadline: '2027-01-10 (18天后)',
            subsidy: '按研发费用增量分档补助 ¥20万 - 300万',
            progress: 70,
            stages: [
                { name:'研发费用归集', status:'done', date:'12-05', desc:'按科技口径完成两年研发费用归集', rate:100 },
                { name:'线上申报', status:'done', date:'12-18', desc:'浙江科技大脑系统提交成功', rate:100 },
                { name:'市县初审', status:'doing', date:'12-28', desc:'市县科技局形式审查中', rate:60 },
                { name:'省级核定', status:'pending', date:'02-20', desc:'省科技厅核定补助金额', rate:0 },
                { name:'资金拨付', status:'pending', date:'03-30', desc:'补助资金下达企业账户', rate:0 }
            ],
            reminders: [
                { lv:'warn', title:'研发费用加计扣除表待上传', time:'3天后', desc:'需A107012表或税务系统截图佐证' },
                { lv:'done', title:'研发项目立项资料', time:'已完成', desc:'12个研发项目立项报告齐备' }
            ],
            groups: [
                { title:'申报基础材料', icon:'fa-id-card', color:'blue', items:[
                    { id:'zj1', name:'研发费用补助申请表', required:true, status:'done', tip:'系统自动生成，需与归集表数据一致。', sampleName:'补助申请表样例.pdf', samplePreview:'一、企业基本信息 二、研发费用情况...' },
                    { id:'zj2', name:'营业执照副本', required:true, status:'done', tip:'浙江省内注册的有效营业执照。', sampleName:'营业执照样例.jpg', samplePreview:'名称：杭州XX技术有限公司...' }
                ]},
                { title:'研发费用证明', icon:'fa-line-chart', color:'green', items:[
                    { id:'zj3', name:'近两年研发费用辅助账', required:true, status:'warn', tip:'按八大费用分类，与加计扣除数据一致。', sampleName:'研发辅助账.xlsx', samplePreview:'年度 人员人工 直接投入 折旧 合计...' },
                    { id:'zj4', name:'研发项目立项与结题报告', required:true, status:'done', tip:'项目需在科技管理部门备案。', sampleName:'立项报告样例.docx', samplePreview:'研发项目立项报告 项目编号：RD2025-03...' }
                ]}
            ]
        },
        {
            id: 'sh_zlzx',
            name: '上海市专利工作试点企业',
            level: '市级', type: '资质认定', status: '待申报', statusColor: 'blue',
            icon: 'fa-shield', iconColor: 'indigo',
            dept: '上海市知识产权局',
            applyUrl: 'https://sipa.sh.gov.cn/',
            region: { province: '上海市', city: '上海市', district: '' },
            deadline: '2027-04-15 (113天后)',
            subsidy: '¥30万资助 + 专利优先审查通道',
            progress: 25,
            stages: [
                { name:'专利盘点', status:'doing', date:'12-21', desc:'梳理有效专利与年费缴纳情况', rate:35 },
                { name:'材料编制', status:'pending', date:'02-28', desc:'专利工作制度与实施成效材料', rate:0 },
                { name:'区局推荐', status:'pending', date:'03-20', desc:'区知识产权局审核推荐', rate:0 },
                { name:'市局评审', status:'pending', date:'04-20', desc:'市知识产权局组织评审', rate:0 }
            ],
            reminders: [
                { lv:'info', title:'专利年费缴纳核查', time:'建议准备', desc:'确认全部有效专利年费无欠缴' },
                { lv:'warn', title:'专利管理制度文件待完善', time:'15天后', desc:'需含管理机构、激励机制、经费保障' }
            ],
            groups: [
                { title:'试点申报材料', icon:'fa-file-text-o', color:'blue', items:[
                    { id:'sh1', name:'专利工作试点企业申报书', required:true, status:'todo', tip:'重点阐述专利创造、运用、保护、管理四方面成效。', sampleName:'试点申报书样例.pdf', samplePreview:'一、企业专利工作概况 二、试点实施方案...' },
                    { id:'sh2', name:'营业执照副本', required:true, status:'done', tip:'上海市注册的有效营业执照。', sampleName:'营业执照样例.jpg', samplePreview:'名称：上海XX智能科技有限公司...' }
                ]},
                { title:'专利工作证明', icon:'fa-shield', color:'orange', items:[
                    { id:'sh3', name:'有效专利清单及证书', required:true, status:'warn', tip:'有效专利≥15件，其中发明专利≥3件。', sampleName:'专利清单.xlsx', samplePreview:'序号 专利号 名称 类型 授权日 年费状态...' },
                    { id:'sh4', name:'专利管理制度文件', required:true, status:'todo', tip:'含专利管理机构、奖励激励、专项经费制度。', sampleName:'专利管理制度.pdf', samplePreview:'XX公司知识产权管理制度 第一章 总则...' }
                ]}
            ]
        }
    ];

    /** 申报项目 region 反推映射（按 id 兜底，兼容旧数据无 region 字段） */
    const PROJECT_REGION_FALLBACK = {
        gqx:  { province: '全国', city: '', district: '' },
        zjtx: { province: '山东省', city: '', district: '' },
        znzz: { province: '山东省', city: '济南市', district: '' },
        kjxq: { province: '全国', city: '', district: '' },
        gd_zjtx:  { province: '广东省', city: '', district: '' },
        js_gqrd:  { province: '江苏省', city: '', district: '' },
        bj_znzz:  { province: '北京市', city: '北京市', district: '' },
        sc_cxqy:  { province: '四川省', city: '', district: '' },
        zj_rdbt:  { province: '浙江省', city: '', district: '' },
        sh_zlzx:  { province: '上海市', city: '上海市', district: '' }
    };
    // 内置项目的官方申报系统入口（运营可在「申报项目配置」里修改，留空则回落到政策原文链接）
    const PROJECT_APPLY_URL = {
        gqx:  'https://www.innocom.gov.cn/',
        kjxq: 'https://fuwu.most.gov.cn/',
        zjtx: 'https://gxt.shandong.gov.cn/',
        gd_zjtx: 'https://gdii.gd.gov.cn/',
        js_gqrd: 'https://kxjst.jiangsu.gov.cn/',
        bj_znzz: 'https://jxj.beijing.gov.cn/',
        sc_cxqy: 'https://jxt.sc.gov.cn/',
        zj_rdbt: 'https://kjt.zj.gov.cn/',
        sh_zlzx: 'https://sipa.sh.gov.cn/'
    };
    function _normalizeDeclarationProjects(list) {
        if (!Array.isArray(list)) return list;
        list.forEach(function (p) {
            if (!p || !p.id) return;
            if (!p.region || !p.region.province) {
                p.region = PROJECT_REGION_FALLBACK[p.id] || { province: '全国', city: '', district: '' };
            }
            // v11: 补 regionOverrides 空对象（兼容旧数据）
            if (!p.regionOverrides || typeof p.regionOverrides !== 'object') {
                p.regionOverrides = {};
            }
            // 官方申报系统入口：旧数据缺字段时按内置映射补齐
            if (typeof p.applyUrl !== 'string') {
                p.applyUrl = PROJECT_APPLY_URL[p.id] || '';
            }
            // v12: 高企项目如果 regionOverrides 为空，注入种子演示数据（3 个地区差异配置）
            if (p.id === 'gqx' && Object.keys(p.regionOverrides).length === 0) {
                p.regionOverrides = {
                    'province·四川省': {
                        adds: [
                            { group:'基础资质类材料', id:'sc1', name:'四川省科技创新平台认定证明', required:true, tip:'四川省高新技术企业培育库入库通知书、省级研发中心/工程中心证明。', sampleName:'四川省创新平台认定样例.pdf', samplePreview:'四川省科学技术厅 关于认定2025年度四川省高新技术企业培育库入库企业的通知...' },
                            { group:'科技成果转化与组织管理', id:'sc2', name:'企业职工人数说明（四川格式）', required:true, tip:'四川省要求附近3年在职职工人数变化表，格式必须用四川省科技厅模板。', sampleName:'四川职工人数模板.xlsx', samplePreview:'| 年度 | 总人数 | 科技人员 | 研发人员 | 占比 | 社保基数 |' }
                        ],
                        edits: [
                            { itemId:'m4', changes:{ required:true, tip:'【四川省要求】近3年A类申报表主表+全部附表；研发费用加计扣除优惠明细表务必完整；四川省对申报表完整性核查比国家级更严。' } }
                        ],
                        removes: []
                    },
                    'province·四川省·city·成都市': {
                        adds: [
                            { group:'基础资质类材料', id:'cd1', name:'成都市高新区/天府新区企业证明', required:true, tip:'注册在高新区/天府新区的企业需提供园区入驻通知书或片区企业认定证明，可享受成都市级配套奖励。', sampleName:'成都高新区入驻证明样例.pdf', samplePreview:'成都高新技术产业开发区管委会 关于同意XX公司入驻的批复...' }
                        ],
                        edits: [],
                        removes: ['sc2']
                    },
                    'province·广东省': {
                        adds: [
                            { group:'基础资质类材料', id:'gd1', name:'广东省"专精特新"资质证明（如有）', required:false, tip:'已获广东省专精特新认定的企业高企申报可享受广东省科技厅"免审通道"。', sampleName:'广东专精特新证书样例.pdf', samplePreview:'广东省工业和信息化厅 专精特新中小企业证书...' },
                            { group:'知识产权类材料', id:'gd2', name:'广东省知识产权保护中心备案证明', required:true, tip:'广东省要求高企企业须在广东省知识产权保护中心完成备案，提供备案回执。', sampleName:'广东IP备案回执样例.pdf', samplePreview:'广东省知识产权保护中心 备案回执 备案编号：GD-IP-2025-XXXX...' }
                        ],
                        edits: [],
                        removes: []
                    },
                    'province·浙江省': {
                        adds: [
                            { group:'基础资质类材料', id:'zj1', name:'浙江省科技型中小企业认定证书', required:true, tip:'浙江省要求高企申报前须先取得科技型中小企业认定，提供证书扫描件。', sampleName:'浙江科技型企业证书.pdf', samplePreview:'浙江省科学技术厅 科技型中小企业认定证书...' }
                        ],
                        edits: [],
                        removes: []
                    },
                    'province·北京市': {
                        adds: [],
                        edits: [
                            { itemId:'m4', changes:{ required:false, tip:'【北京市简化】北京市高企申报对审计报告要求较宽松，可用财务报表替代。' } }
                        ],
                        removes: []
                    }
                };
            }
        });
        return list;
    }

    /** 读取申报项目配置 */
    function loadDeclarationProjects() {
        const data = _read(KEYS.DECLARATION_PROJECTS, null);
        if (!data || !Array.isArray(data) || data.length === 0) return JSON.parse(JSON.stringify(DEFAULT_DECLARATION_PROJECTS));
        // 一次性迁移：把新增的内置种子项目补充到已有配置里（不覆盖运营已改过的项目）
        if (!_read('ceyuan_mig_decl_seed_v2', null)) {
            const exist = new Set(data.map(function(p) { return p && p.id; }));
            const extra = DEFAULT_DECLARATION_PROJECTS.filter(function(p) { return !exist.has(p.id); });
            _write('ceyuan_mig_decl_seed_v2', 1);
            if (extra.length > 0) {
                const merged = data.concat(JSON.parse(JSON.stringify(extra)));
                _write(KEYS.DECLARATION_PROJECTS, merged);
                return _normalizeDeclarationProjects(merged);
            }
        }
        return _normalizeDeclarationProjects(data);
    }

    /** 保存申报项目配置 */
    function saveDeclarationProjects(projects) {
        if (!Array.isArray(projects)) return false;
        return _write(KEYS.DECLARATION_PROJECTS, projects);
    }

    // ========== 样例库（材料样例/空白模板，材料项按 sampleId 引用） ==========
    const DEFAULT_DECL_SAMPLE_LIB = [
        { id:'smp_license', name:'营业执照副本样例', file:'templates/通用/营业执照副本示例.txt', preview:'统一社会信用代码：91XXXXXXXXXXXXXX\n名称：XX科技有限公司\n类型：有限责任公司\n法定代表人：张三\n注册资本：1000万元\n成立日期：2018-05-20\n经营范围：软件开发、信息技术服务…' },
        { id:'smp_audit', name:'财务审计报告样例', file:'templates/通用/财务审计报告示例.txt', preview:'审计报告\nXX审字[2026]第XXX号\nXX科技有限公司全体股东：\n我们审计了后附的财务报表…\n资产总计：5,000万元\n营业收入：8,000万元\n净利润：600万元' },
        { id:'smp_tax', name:'纳税申报表样例', file:'templates/通用/企业所得税年度纳税申报表示例.txt', preview:'中华人民共和国企业所得税年度纳税申报表（A类）\n税款所属期间：2025-01-01 至 2025-12-31\n营业收入：80,000,000.00\n营业成本：52,000,000.00\n利润总额：6,000,000.00' },
        { id:'smp_commit', name:'真实性承诺书样例', file:'templates/通用/真实性承诺书示例.txt', preview:'真实性承诺书\n本单位承诺：本次申报材料真实、准确、完整，如有虚假愿承担相应法律责任。\n法定代表人（签字）：________\n单位盖章：________\n日期：____年__月__日' },
        { id:'smp_applybook', name:'项目申报书（空白模板）', file:'templates/高企/高新技术企业认定申请书（空白模板）.txt', preview:'申请书共包含8个核心章节：企业基本信息、知识产权表、研发项目表、科技成果转化表、研发组织管理水平表、企业财务状况表、近3年研发投入表、高新产品收入表。' },
        { id:'smp_rd', name:'研发费用归集表样例', file:'templates/通用/研发费用归集说明示例.txt', preview:'研发费用归集说明表\n2025年度研发费用合计：412万元\n其中：人员人工 180万，直接投入 120万，折旧与摊销 62万，其他 50万\n研发费用占销售收入比例：6.2%' }
    ];

    /** 读取样例库 */
    function loadDeclarationSamples() {
        const data = _read(KEYS.DECL_SAMPLE_LIB, null);
        if (!data || !Array.isArray(data)) return JSON.parse(JSON.stringify(DEFAULT_DECL_SAMPLE_LIB));
        return data;
    }

    /** 保存样例库 */
    function saveDeclarationSamples(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.DECL_SAMPLE_LIB, list);
    }

    /** 按 id 取样例 */
    function getDeclarationSample(id) {
        if (!id) return null;
        return loadDeclarationSamples().find(function(x) { return x.id === id; }) || null;
    }

    // ========== 默认申报书模板库（省份 × 项目类型） ==========
    // 字段 source 取值规范：
    //   enterprise.{name|code|industry|region|regCap|employees|founded|quals|contact|phone|revenue}
    //   project.{name|level|dept|subsidy|deadline|progress|type}
    //   material.{材料id}.tip | material.{材料id}.status | material.all
    //   static（使用字段 default 值）
    const DEFAULT_DECLARATION_TEMPLATES = [
        {
            id: 'tpl_sc_zjbt',
            region: '四川省', projectType: '资金补贴',
            name: '四川省资金补贴类项目申报书模板',
            cover: { titleTpl: '${enterprise.name}关于申报${project.name}的报告' },
            sections: [
                { title: '一、申报单位基本情况', fields: [
                    { key: 'companyName', label: '企业名称', source: 'enterprise.name' },
                    { key: 'creditCode', label: '统一社会信用代码', source: 'enterprise.code' },
                    { key: 'industry', label: '所属行业', source: 'enterprise.industry' },
                    { key: 'region', label: '注册所在地', source: 'enterprise.region' },
                    { key: 'regCap', label: '注册资本', source: 'enterprise.regCap' },
                    { key: 'employees', label: '职工人数', source: 'enterprise.employees' },
                    { key: 'founded', label: '成立日期', source: 'enterprise.founded' },
                    { key: 'quals', label: '企业资质', source: 'enterprise.quals' }
                ]},
                { title: '二、项目概况', fields: [
                    { key: 'projName', label: '项目名称', source: 'project.name' },
                    { key: 'projLevel', label: '政策级别', source: 'project.level' },
                    { key: 'projDept', label: '主管部门', source: 'project.dept' },
                    { key: 'subsidy', label: '预计扶持', source: 'project.subsidy' },
                    { key: 'deadline', label: '申报截止', source: 'project.deadline' }
                ]},
                { title: '三、申报理由与依据', fields: [
                    { key: 'reason', label: '申报理由', source: 'static', default: '本企业符合该项目申报条件，相关核心技术与经营指标已达到申报要求，特申请认定并享受相应政策扶持。' },
                    { key: 'condition', label: '符合条件说明', source: 'static', default: '企业依法注册满一年，近三年内未发生重大安全、重大质量事故或严重环境违法、科研严重失信行为，符合申报主体资格。' }
                ]},
                { title: '四、核心材料准备情况', fields: [
                    { key: 'matM1', label: '申请表填写要点', source: 'material.m1.tip' },
                    { key: 'matM1Status', label: '申请表状态', source: 'material.m1.status' },
                    { key: 'matM3', label: '审计报告要点', source: 'material.m3.tip' }
                ]}
            ],
            updatedAt: '2026-10-08'
        },
        {
            id: 'tpl_default',
            region: '通用', projectType: '*',
            name: '通用申报书模板（无匹配省份时回退）',
            cover: { titleTpl: '${enterprise.name}申报书' },
            sections: [
                { title: '一、申报单位基本情况', fields: [
                    { key: 'companyName', label: '企业名称', source: 'enterprise.name' },
                    { key: 'creditCode', label: '统一社会信用代码', source: 'enterprise.code' },
                    { key: 'industry', label: '所属行业', source: 'enterprise.industry' },
                    { key: 'region', label: '注册所在地', source: 'enterprise.region' },
                    { key: 'regCap', label: '注册资本', source: 'enterprise.regCap' },
                    { key: 'employees', label: '职工人数', source: 'enterprise.employees' }
                ]},
                { title: '二、项目概况', fields: [
                    { key: 'projName', label: '项目名称', source: 'project.name' },
                    { key: 'projLevel', label: '政策级别', source: 'project.level' },
                    { key: 'projDept', label: '主管部门', source: 'project.dept' },
                    { key: 'subsidy', label: '预计扶持', source: 'project.subsidy' },
                    { key: 'deadline', label: '申报截止', source: 'project.deadline' }
                ]},
                { title: '三、申报理由', fields: [
                    { key: 'reason', label: '申报理由', source: 'static', default: '本企业符合该项目申报条件，特申请认定并享受相应政策扶持。' }
                ]},
                { title: '四、申报材料清单', fields: [
                    { key: 'materials', label: '材料清单', source: 'material.all' }
                ]}
            ],
            updatedAt: '2026-10-08'
        }
    ];

    /** 读取申报书模板库 */
    function loadDeclarationTemplates() {
        const data = _read(KEYS.DECLARATION_TEMPLATES, null);
        if (!data || !Array.isArray(data) || data.length === 0) return JSON.parse(JSON.stringify(DEFAULT_DECLARATION_TEMPLATES));
        return data;
    }

    /** 保存申报书模板库 */
    function saveDeclarationTemplates(templates) {
        if (!Array.isArray(templates)) return false;
        return _write(KEYS.DECLARATION_TEMPLATES, templates);
    }

    /** 按 省份+项目类型 匹配模板（无匹配回退通用模板） */
    function pickDeclarationTemplate(project) {
        const all = loadDeclarationTemplates();
        const prov = (project && project.region && project.region.province) || '全国';
        const type = (project && project.type) || '';
        // 精确匹配（省份+类型）
        let exact = all.find(function (t) { return t.region === prov && (t.projectType === type || t.projectType === '*'); });
        if (exact) return { tpl: exact, fallback: false, hint: '' };
        // 省份匹配（任意类型）
        let provMatch = all.find(function (t) { return t.region === prov && t.projectType === '*'; });
        if (provMatch) return { tpl: provMatch, fallback: true, hint: '未匹配到「' + prov + '·' + type + '」专有模板，已使用该省份通用模板' };
        // 全国/通用回退
        let general = all.find(function (t) { return t.region === '全国'; }) || all.find(function (t) { return t.region === '通用'; });
        if (general) return { tpl: general, fallback: true, hint: '未匹配到「' + prov + '」专有模板，已使用通用模板' };
        return { tpl: all[0], fallback: true, hint: '未找到任何模板，使用首个可用模板' };
    }

    // ========== 用户贡献政策（待审核队列） ==========
    // 贡献记录结构：{ id, uploaderId, uploaderName, fileName, ocr:{name, docNo, dept, date},
    //                 province, industry, level, remark, points, status:'pending|approved|rejected',
    //                 reviewedBy, reviewedAt, rejectReason, createdAt }
    // 积分规则：不区分政策级别（国家/省/市/区县），采纳即得，统一 30 策能值
    const CONTRIB_POINTS = { '国家级': 30, '省级': 30, '市级': 30, '区县级': 30, '通知公告': 30 };
    const CONTRIB_POINT_UNIFIED = 30;

    function buildContribSeeds() {
        var today = new Date().toISOString().slice(0, 10);
        return [
            { id:'ctb_demo_1', uploaderId:'demo_user_01', uploaderName:'四川创智科技有限公司',
              channel:'file',
              fileName:'四川省专精特新中小企业认定管理办法.pdf',
              ocr:{ name:'四川省专精特新中小企业认定管理办法', docNo:'川经信〔2025〕88号', dept:'四川省经济和信息化厅', date:'2025-03-15' },
              province:'四川省', industry:'通用', level:'省级', remark:'刚发布的，之前库里没有',
              points:30, status:'pending', createdAt:today + 'T09:15:00' },
            { id:'ctb_demo_2', uploaderId:'demo_user_02', uploaderName:'上海芯微电子有限公司',
              channel:'link',
              sourceLink:'https://www.shanghai.gov.cn/zwgk/202501/t20250120_ic-tax.html',
              fileName:'上海市集成电路企业税收优惠通知.pdf',
              ocr:{ name:'上海市集成电路企业税收优惠实施通知', docNo:'沪财税〔2025〕12号', dept:'上海市财政局', date:'2025-01-20' },
              province:'上海市', industry:'信息技术', level:'市级', remark:'公司刚享受到这个优惠，分享给大家',
              points:30, status:'pending', createdAt:today + 'T14:30:00' },
            { id:'ctb_demo_3', uploaderId:'demo_user_03', uploaderName:'杭州迅软信息技术有限公司',
              channel:'text',
              textContent:'财政部 税务总局关于进一步完善研发费用税前加计扣除政策的公告\n\n为进一步激励企业加大研发投入，支持科技创新，现将研发费用税前加计扣除政策有关问题公告如下：\n\n一、企业开展研发活动中实际发生的研发费用，未形成无形资产计入当期损益的，在按规定据实扣除的基础上，自2026年1月1日起，再按照实际发生额的100%在税前加计扣除；形成无形资产的，按照无形资产成本的200%在税前摊销。\n\n二、企业享受研发费用加计扣除政策采取“真实发生、自行判别、申报享受、相关资料留存备查”的办理方式。\n\n三、本公告自2026年1月1日起执行。',
              fileName:'研发费用加计扣除政策汇编（网络转载）.pdf',
              ocr:{ name:'研发费用加计扣除政策汇编（2026年继续执行）', docNo:'财税〔2023〕7号（转载）', dept:'财政部 税务总局', date:'2026-01-01' },
              province:'全国', industry:'通用', level:'国家级', remark:'网上找到的汇总版，分享给大家',
              points:30, status:'pending', createdAt:today + 'T16:05:00' },
            { id:'ctb_demo_4', uploaderId:'demo_user_04', uploaderName:'苏州精密仪器股份有限公司',
              fileName:'苏州市智能车间认定补贴办法.pdf',
              ocr:{ name:'苏州市智能车间认定与补贴实施办法', docNo:'苏工信〔2026〕15号', dept:'苏州市工业和信息化局', date:'2026-06-10' },
              province:'江苏省', industry:'高端装备', level:'市级', remark:'我们厂去年申报过这个',
              points:30, status:'approved', createdAt:'2026-10-19T10:12:00', reviewedBy:'运营·王敏', reviewedAt:'2026-10-20T11:30:00' },
            { id:'ctb_demo_5', uploaderId:'demo_user_05', uploaderName:'成都云帆网络科技有限公司',
              fileName:'高新区企业上云补贴实施细则（节选）.pdf',
              ocr:{ name:'成都高新区企业上云用云补贴实施细则', docNo:'成高新〔2026〕8号', dept:'成都高新区经济运行局', date:'2026-07-22' },
              province:'四川省', industry:'信息技术', level:'区县级', remark:'',
              points:30, status:'rejected', rejectReason:'政策正文不完整，仅包含目录与摘要，请补充完整全文后再提交',
              createdAt:'2026-10-21T15:40:00', reviewedBy:'运营·王敏', reviewedAt:'2026-10-22T09:05:00' },
            { id:'ctb_demo_6', uploaderId:'demo_user_06', uploaderName:'深圳创新微电子有限公司',
              fileName:'国家级专精特新小巨人申报通知.pdf',
              ocr:{ name:'第六批专精特新「小巨人」企业培育申报通知', docNo:'工信部企业〔2026〕102号', dept:'工业和信息化部', date:'2026-08-01' },
              province:'全国', industry:'制造业', level:'国家级', remark:'官方刚发布的申报通知',
              points:30, status:'approved', createdAt:'2026-10-23T09:20:00', reviewedBy:'运营·李强', reviewedAt:'2026-10-24T14:18:00' }
        ];
    }

    function loadContributions() {
        const data = _read(KEYS.POLICY_CONTRIB, null);
        if (Array.isArray(data)) {
            // 种子补齐：旧 localStorage 缺少新演示数据时追加；演示数据变更时替换（保证查重演示可见）
            var seeds = buildContribSeeds();
            var changed = false;
            seeds.forEach(function(s) {
                var idx = data.findIndex(function(c) { return c.id === s.id; });
                if (idx === -1) { data.push(s); changed = true; }
                else if (data[idx].fileName !== s.fileName || data[idx].channel !== s.channel) { data[idx] = s; changed = true; }
            });
            if (changed) _write(KEYS.POLICY_CONTRIB, data);
            return data;
        }
        // 首次：给 3 条演示数据（方便运营端看到效果）
        return buildContribSeeds();
    }

    function saveContributions(list) {
        if (!Array.isArray(list)) return false;
        return _write(KEYS.POLICY_CONTRIB, list);
    }

    /** 贡献政策：每账号每月提交上限（防止政策库建设期刷策能值） */
    const CONTRIB_MONTHLY_LIMIT = 5;

    /** 本月贡献配额：{ limit, used, left, month }；被驳回的不占用配额 */
    function getContribQuota(uploaderId) {
        var month = new Date().toISOString().slice(0, 7);
        var used = 0;
        try {
            loadContributions().forEach(function (c) {
                if (!c || c.status === 'rejected') return;
                if (uploaderId && c.uploaderId !== uploaderId) return;
                if (String(c.createdAt || '').slice(0, 7) === month) used++;
            });
        } catch (e) {}
        return { limit: CONTRIB_MONTHLY_LIMIT, used: used, left: Math.max(0, CONTRIB_MONTHLY_LIMIT - used), month: month };
    }

    /** 用户提交政策贡献（模拟自动解析预填 + 用户补盲） */
    function submitContribution(payload) {
        if (!payload || !payload.fileName) return null;
        // 月度配额校验
        if (getContribQuota(payload.uploaderId).left <= 0) return null;
        var list = loadContributions();
        var id = 'ctb_' + Date.now();
        var item = {
            id: id,
            uploaderId: payload.uploaderId || ('user_' + Math.random().toString(36).slice(2, 8)),
            uploaderName: payload.uploaderName || '匿名用户',
            channel: payload.channel || 'file',
            sourceLink: payload.sourceLink || '',
            textContent: payload.textContent || '',
            fileName: payload.fileName,
            ocr: payload.ocr || {},
            province: payload.province || '全国',
            industry: payload.industry || '通用',
            level: payload.level || '通知公告',
            remark: payload.remark || '',
            points: CONTRIB_POINTS[payload.level] || CONTRIB_POINT_UNIFIED,
            status: 'pending',
            createdAt: new Date().toISOString().slice(0, 16)
        };
        list.unshift(item);
        saveContributions(list);
        return item;
    }

    /** 给贡献人发放策能值（演示环境：同一浏览器 localStorage 里的 ceyuan_member_v2） */
    function _grantContribPoints(item) {
        try {
            var member = JSON.parse(localStorage.getItem('ceyuan_member_v2') || 'null');
            if (member && typeof member === 'object') {
                member.general = (member.general || 0) + (item.points || 0);
                if (!Array.isArray(member.usage)) member.usage = [];
                member.usage.unshift({
                    date: new Date().toISOString().slice(0, 10),
                    item: '贡献政策采纳（' + (item.ocr && item.ocr.name ? item.ocr.name.slice(0, 12) : item.fileName) + '）',
                    cost: -(item.points || 0)
                });
                localStorage.setItem('ceyuan_member_v2', JSON.stringify(member));
            }
        } catch (e) {}
    }

    /** 贡献层级 → 政策库层级（「通知公告」按归属地区折算） */
    function _contribLevelToPolicyLevel(level, province) {
        if (['国家级', '省级', '市级', '区县级'].indexOf(level) > -1) return level;
        return (province === '全国' || !province) ? '国家级' : '省级';
    }

    /**
     * 新政策直接入库（无需人工审核）：写入正式政策库 + 立即发放策能值
     * 仅用于查重确认「未发现重复」的新政策；与库内政策冲突的仍走 submitContribution 转人工核实
     */
    function submitContributionDirect(payload) {
        if (!payload || !payload.ocr || !payload.ocr.name) return null;
        // 月度配额校验：超限时不入库、不发策能值
        var quota = getContribQuota(payload.uploaderId);
        if (quota.left <= 0) return { error: 'quota', quota: quota };
        var now = new Date().toISOString().slice(0, 16);
        var level = _contribLevelToPolicyLevel(payload.level, payload.province);
        var policy = {
            id: 'pol_ctb_' + Date.now(),
            name: payload.ocr.name,
            title: payload.ocr.name,
            docNo: payload.ocr.docNo || '',
            dept: payload.ocr.dept || '',
            level: level,
            industry: payload.industry || '通用',
            policyType: 'notice',
            infoType: '政策发布',
            status: 'published',
            sourceType: 'contrib',
            sourceLink: payload.sourceLink || '',
            region: {
                province: payload.province || (level === '国家级' ? '全国' : '四川省'),
                city: '',
                district: ''
            },
            effective: payload.ocr.date || '',
            expire: '',
            content: payload.textContent || '',
            conditions: [],
            batches: [],
            _contrib: true,
            publishedAt: now
        };
        var lib = loadPolicyLibrary();
        lib.unshift(policy);
        if (!savePolicyLibrary(lib)) return null;

        var item = {
            id: 'ctb_' + Date.now(),
            uploaderId: payload.uploaderId || ('user_' + Math.random().toString(36).slice(2, 8)),
            uploaderName: payload.uploaderName || '匿名用户',
            channel: payload.channel || 'file',
            sourceLink: payload.sourceLink || '',
            textContent: payload.textContent || '',
            fileName: payload.fileName || payload.ocr.name,
            ocr: payload.ocr,
            province: payload.province || policy.region.province,
            industry: payload.industry || '通用',
            level: payload.level || level,
            remark: payload.remark || '',
            points: CONTRIB_POINTS[payload.level] || CONTRIB_POINT_UNIFIED,
            status: 'approved',
            autoApproved: true,
            policyId: policy.id,
            reviewedBy: '系统（新政策自动入库）',
            reviewedAt: now,
            createdAt: now
        };
        var list = loadContributions();
        list.unshift(item);
        saveContributions(list);
        _grantContribPoints(item);
        return { item: item, policy: policy };
    }

    /** 运营审核通过 → 给上传用户加积分（opts.level 可修正政策级别，积分按修正后层级结算，防止误选/误判导致积分失实） */
    function approveContribution(id, opts) {
        var list = loadContributions();
        var item = null;
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) {
                item = list[i];
                list[i].status = 'approved';
                list[i].reviewedAt = new Date().toISOString().slice(0, 16);
                list[i].reviewedBy = (opts && opts.reviewedBy) || '运营';
                // 层级修正：以运营审核确认的层级为准，积分按确认层级重新结算
                if (opts && opts.level && CONTRIB_POINTS[opts.level] !== undefined && opts.level !== list[i].level) {
                    list[i].level = opts.level;
                    list[i].points = CONTRIB_POINTS[opts.level];
                    list[i].levelAdjusted = true;
                }
                break;
            }
        }
        if (!item) return null;
        saveContributions(list);
        _grantContribPoints(item);
        return item;
    }

    /** 运营驳回 */
    function rejectContribution(id, reason) {
        var list = loadContributions();
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) { list[i].status = 'rejected'; list[i].rejectReason = reason || ''; list[i].reviewedAt = new Date().toISOString().slice(0, 16); break; }
        }
        saveContributions(list);
    }

    /** 获取某个用户的贡献列表 */
    function loadUserContributions(uploaderId) {
        var list = loadContributions();
        if (!uploaderId) return list;
        return list.filter(function(c) { return c.uploaderId === uploaderId; });
    }

    // ========== 默认测评规则引擎（高企/专精特新/小巨人 三套规则，DSL 形式） ==========
    // DSL 字段说明：
    //   hardMetrics[].check = { expr, op, value, guard? } 或 { boolExpr, guard? }
    //     expr 算术表达式，op 比较运算符，value 阈值；guard 前置条件，不满足直接 false
    //   hardMetrics[].value = { expr, unit, decimals, fallback, guard? } 取值显示
    //   scoreItems[].calc = { expr, cap, floor? } 计分（结果限制在 [floor, cap]）
    //   scoreItems[].basis = { template } 关键依据模板，{field} 占位替换
    // 表达式语法：字段引用 formXxx；数组索引 formRev[2]；聚合 sum(arr)/count(arr)；
    //   时间 yearsSince(dateStr)；算术 + - * /；比较 >= <= > < == !=；
    //   逻辑 && || !；三元 c ? a : b；字面量数字与 '是'/'否' 字符串
    // 表单重构 v2：checkbox 数组 → count(formQuals)/count(formHonors)；
    //   研发人员占比从派生字段 formRdStaffPct 取（原始字段是绝对数 formRdStaff）；
    //   主营业务收入占比从派生字段 formProdPct 取（formMainRev/formRev 自动计算）；
    //   资产负债率从派生字段 formDebt 取（(formAsset-formNet)/formAsset 自动计算）
    const DEFAULT_DIAGNOSIS_RULES = {
        version: 10, // v10: gradient 补齐 hardMetrics/scoreItems（四级门槛+6维评分），旧数据自动覆盖
        rules: {
            // 高企测评规则
            hightech: {
                type: '高企',
                passLine: 70.1,
                hardMetrics: [
                    { key:'years', name:'注册成立时间', desc:'满1年',
                      check:{ boolExpr:'yearsSince(formFoundDate) >= 1', guard:'formFoundDate != ""' },
                      value:{ expr:'yearsSince(formFoundDate)', unit:'年', decimals:1, fallback:'未填', guard:'formFoundDate != ""' } },
                    { key:'personnel', name:'研发人员占比', desc:'≥10%',
                      check:{ expr:'formRdStaff / formEmployees * 100', op:'>=', value:10, guard:'formEmployees > 0' },
                      value:{ expr:'formRdStaff / formEmployees * 100', unit:'%', decimals:1, fallback:'未填', guard:'formEmployees > 0' } },
                    { key:'htIncome', name:'高新技术产品收入占比', desc:'≥60%',
                      check:{ expr:'sum(formHtInc) / sum(formRev) * 100', op:'>=', value:60, guard:'sum(formRev) > 0' },
                      value:{ expr:'sum(formHtInc) / sum(formRev) * 100', unit:'%', decimals:1, fallback:'未填', guard:'sum(formRev) > 0' } },
                    { key:'rdFee', name:'研发费用占比', desc:'≥3%',
                      check:{ expr:'sum(formRdFee) / sum(formRev) * 100', op:'>=', value:3, guard:'sum(formRev) > 0' },
                      value:{ expr:'sum(formRdFee) / sum(formRev) * 100', unit:'%', decimals:1, fallback:'未填', guard:'sum(formRev) > 0' } },
                    { key:'field', name:'核心技术领域归属', desc:'属于国家支持的高新技术领域',
                      check:{ boolExpr:'formProduct != ""' },
                      value:{ expr:'formProduct', unit:'', decimals:0, fallback:'未填', guard:'formProduct != ""' } }
                ],
                scoreItems: [
                    { key:'ip', name:'知识产权', max:30,
                      calc:{ expr:'formIP1 * 20 + formIP2 * 5', cap:100, floor:0 },
                      basis:{ template:'Ⅰ类 {formIP1} 项，Ⅱ类 {formIP2} 项' } },
                    { name:'成果转化能力', max:30,
                      calc:{ expr:'formTransform * 4', cap:30, floor:0 },
                      basis:{ template:'近三年年均成果转化 {formTransform} 项' } },
                    { key:'mgmt', name:'研发组织管理水平', max:20,
                      calc:{ expr:'(formIUR == "是" && formStd == "是") ? 100 : ((formIUR == "是" || formStd == "是") ? 60 : 20)', cap:100, floor:0 },
                      basis:{ template:'产学研{formIUR}，标准制订{formStd}' } },
                    { name:'企业成长性', max:20,
                      calc:{ expr:'(formRev[2] - formRev[0]) / formRev[0] * 100 * 0.4', cap:20, floor:0, guard:'formRev[0] > 0' },
                      basis:{ template:'近三年营收 {formRev[0]}/{formRev[1]}/{formRev[2]} 万元' } }
                ],
                // === 策源颐达顾问视角的建议文案（v5：去数字变量，纯文字表述，仅保留 {needInvest}） ===
                // 每条关联具体政策、申报时间、补贴金额、材料清单，运营可直接转成客户跟进话术
                suggestionTexts: {
                    years: {
                        fail: '企业成立年限尚未满足高企认定的基本条件。建议先注册入库科技型中小企业、申报省级专精特新培育库储备资质；成立期满即可启动高企申报（省补贴 20 万 + 加计扣除减税）',
                        pass: '企业成立年限已符合高企认定要求。建议立即启动知识产权布局与研发费用归集，目标 5-6 月省级申报截止日前完成材料',
                        excel: '企业成立年限充裕。建议在申报高企的同时筹划省专精特新 + 研发中心补助，一次申报多拿补贴'
                    },
                    personnel: {
                        fail: '科技人员占比尚未达到高企认定要求。高企要求科技人员连续 12 个月占比达标，建议合同签订、社保缴纳同步更新；核心岗位引进 2-3 名研发人员即可达标',
                        pass: '科技人员占比已达到认定要求。申报时需提供 12 个月社保缴纳明细 + 岗位说明书留存备查',
                        excel: '科技人员占比优势明显，团队结构优秀。建议申报省级/市级研发中心认定，可获中心建设补助 10-50 万'
                    },
                    rdFee: {
                        fail: '研发费用投入强度尚未达到高企门槛。按当前营收规模测算，需再投入约 {needInvest} 万元研发费用即可达标；建议立即建立研发费用辅助账、归集工资/折旧/委外费用，5 月前完成归集可享全额加计扣除减税',
                        pass: '研发费用投入强度符合高企要求（按营收规模分档）。建议用最新版辅助账模板重新梳理，避免审计时被剔除；同时申请研发费加计扣除 100%/200% 比例',
                        excel: '研发费用投入强度远超高企门槛。建议叠加申请"工业互联网/人工智能专项"，投入强度达标可额外获省级补助'
                    },
                    htIncome: {
                        fail: '高新技术产品收入占比未达到高企硬性指标。建议梳理已取得的高新产品证书、软件著作权，把相关合同优先归集到高新收入',
                        pass: '高新收入占比达标。申报时需提供高新产品（服务）证书 + 收入明细台账，注意与知识产权关联证明',
                        excel: '高新收入结构优秀。建议申报国家重点新产品/首台套保险补偿，额外获 30-50 万补助'
                    },
                    ip: {
                        fail: '知识产权数量偏少，未达高企申报要求（至少 1 项Ⅰ类 + 若干Ⅱ类）。建议优先走"发明专利加急审查"通道（3 个月拿授权），或通过知识产权受让快速补足',
                        pass: '知识产权数量满足高企Ⅱ类要求。建议补充 1-2 项发明专利（Ⅰ类），可将高企打分拉高一个档次，同时为后续专精特新/小巨人做储备',
                        excel: '知识产权布局扎实。建议筛选核心专利申请 PCT 国际布局，或参与国家/行业标准制订，可叠加申请"专利转化专项"补助'
                    },
                    mgmt: {
                        fail: '产学研合作与标准制订尚未落实。高企研发组织管理板块失分较多，建议与高校院所签订 1-2 份产学研合作协议（需附实质性合作成果），并参与 1 项行业标准制订',
                        pass: '研发管理条件部分具备。建议补齐缺失项：未签产学研的尽快对接本地高校；未参与标准的，申报省/市团体标准可获补助',
                        excel: '研发管理体系完善。建议将已开展的产学研合作打包成"省产学研协同创新项目"申报，可获 10-30 万专项补助'
                    }
                }
            },
            // 专精特新测评规则
            specialized: {
                type: '专精特新',
                passLine: 70,
                hardMetrics: [
                    { key:'profe', name:'主导产品收入占比', desc:'≥60%',
                      check:{ expr:'formProdPct', op:'>=', value:60 },
                      value:{ expr:'formProdPct', unit:'%', decimals:0, fallback:'未填' } },
                    { key:'novel', name:'研发人员占比', desc:'≥10%',
                      check:{ expr:'formRdStaffPct', op:'>=', value:10 },
                      value:{ expr:'formRdStaffPct', unit:'%', decimals:0, fallback:'未填' } },
                    { key:'growth', name:'营收增长率', desc:'≥0%',
                      check:{ expr:'formGrowth', op:'>=', value:0 },
                      value:{ expr:'formGrowth', unit:'%', decimals:0, fallback:'未填' } },
                    { key:'quality', name:'资产负债率', desc:'≤70%',
                      check:{ expr:'formDebt', op:'<=', value:70 },
                      value:{ expr:'formDebt', unit:'%', decimals:0, fallback:'未填' } }
                ],
                scoreItems: [
                    { key:'profe', name:'专业化', max:25,
                      calc:{ expr:'formProdPct', cap:100, floor:0 },
                      basis:{ template:'主导产品收入占比 {formProdPct}%' } },
                    { key:'refine', name:'精细化', max:25,
                      calc:{ expr:'count(formQuals) * 25 + (formDebt <= 70 ? 25 : 0)', cap:100, floor:0 },
                      basis:{ template:'获得资质 {formQuals} 项，负债率 {formDebt}%' } },
                    { key:'special', name:'特色化', max:25,
                      calc:{ expr:'formMarketPos == "全国前列" ? 100 : (formMarketPos == "区域前列" ? 80 : (formMarketPos == "省内前列" ? 60 : 30))', cap:100, floor:0 },
                      basis:{ template:'细分市场地位：{formMarketPos}' } },
                    { key:'novel', name:'新颖化', max:25,
                      calc:{ expr:'formRdStaffPct * 2 + formPatentTotal * 5 + 0', cap:100, floor:0 },
                      basis:{ template:'研发人员占比 {formRdStaffPct}%，专利 {formPatentTotal} 项' } }
                ],
                suggestionTexts: {
                    profe: {
                        fail: '主营业务收入占比尚未达到专精特新"专业化"门槛。建议收缩非核心业务线、把营销资源集中到主导产品上；若暂时无法收缩，可先申报市级专精特新过渡',
                        pass: '主营占比达标，专精特新"专业化"符合要求。建议在申报材料中突出主导产品的细分市场地位、核心客户案例',
                        excel: '主营占比优势明显，专业化程度领先。建议用该主业申报"单项冠军产品"认定，可获省级单项冠军补助 20-50 万'
                    },
                    refine: {
                        fail: '资质认证数量不足，专精特新"精细化"板块存在短板。建议优先办理 ISO9001 质量管理体系认证（最快 3 个月），同步准备省级质量奖；两项齐备该板块基本满分',
                        pass: '资质认证已达标。建议补办 ISO27001 信息安全或 CE/UL 国际认证，可在评分中多拿加分项',
                        excel: '资质认证体系完善，精细化管理领先。建议把质量管控体系打包成"省精益管理示范企业"申报，可获 5-10 万补助'
                    },
                    special: {
                        fail: '数字化水平尚未建立信息化支撑。建议启动"上云用数赋智"专项，目标 1 年内完成两化融合贯标，可获省级贯标补助',
                        pass: '数字化水平已有基础。建议启动两化融合贯标评定，或申报"工业互联网创新示范"企业，两者均有专项补助',
                        excel: '数字化水平领先，特色化优势明显。建议申报省级"智能制造示范工厂"或"数字化车间"，可获 20-50 万补助'
                    },
                    novel: {
                        fail: '研发人员占比尚未达到专精特新"新颖化"门槛。建议通过"揭榜挂帅"项目引进核心人才，同时加快发明专利/PCT 布局；新颖化板块打分权重最高',
                        pass: '研发人员占比达标，新颖化符合要求。建议补充 1-2 项发明专利、申报"省科技特派员"项目，强化人才队伍建设',
                        excel: '研发人员占比优势明显，创新动力充足。建议申报"博士后科研工作站"或"省重点实验室"，搭建高端创新平台'
                    },
                    growth: {
                        fail: '近三年营收增长乏力，成长性偏弱。专精特新要求"连续增长"，建议产品迭代 + 新客户开发双管齐下，或通过并购/增资扩股做大营收规模',
                        pass: '营收增长率符合要求，成长性达标。建议在申报材料中突出增长曲线、核心客户复购情况，成长性是评分加分项',
                        excel: '营收高增长，成长性优秀。建议同步申报"瞪羚企业""独角兽企业"梯度培育，高成长可获额外认定绿色通道'
                    },
                    quality: {
                        fail: '资产负债率超出安全线，专精特新财务板块会扣分。建议通过股权融资/应收账款保理/延期付款等方式优化资本结构后再申报',
                        pass: '负债率在安全线内，财务结构健康。申报时需提供近三年审计报告，确保无大额异常波动',
                        excel: '负债率优秀，财务稳健。建议争取银行科创贷/投贷联动，低负债率背景下可拿到更低融资成本'
                    }
                }
            },
            // 小巨人测评规则（v2: 表单重构为 4 大模块，大量是/否单选 + 三年财务表）
            giant: {
                type: '小巨人',
                passLine: 75,
                // 2026 版工信部《优质中小企业梯度培育管理办法》（工信部企业〔2026〕2 号）7 条门槛
                hardMetrics: [
                    // ① 省级专精特新 + 细分市场年限（新版：从事特定细分市场≥3年）
                    { key:'provincial', name:'省级专精特新资格', desc:'已获省级专精特新认定',
                      check:{ boolExpr:'formProvincial == "是"' },
                      value:{ expr:'formProvincial == "是" ? "已获" : "未获"', unit:'', decimals:0, fallback:'未填' } },
                    { key:'marketYrs', name:'细分市场年限', desc:'≥3年',
                      check:{ expr:'formMarketYears', op:'>=', value:3 },
                      value:{ expr:'formMarketYears', unit:'年', decimals:0, fallback:'未填' } },
                    // ② 营收规模 + 主营占比 + 资产负债率（新版：营收≥5000万、主营≥90%、负债率≤75%）
                    { key:'revScale', name:'营业收入规模', desc:'≥5000万元',
                      check:{ expr:'formRev[2]', op:'>=', value:5000 },
                      value:{ expr:'formRev[2]', unit:'万元', decimals:0, fallback:'未填' } },
                    { key:'mainRev', name:'主营业务占比', desc:'≥90%',
                      check:{ boolExpr:'formMainRevRatio == "是"' },
                      value:{ expr:'formMainRevRatio == "是" ? "≥90%" : "<90%"', unit:'', decimals:0, fallback:'未填' } },
                    // ③ 研发费用（新版双条件：近两年合计≥1200万 且 每年占比≥3%）
                    { key:'rdFeeAmt', name:'研发费用总额', desc:'近两年合计≥1200万元',
                      check:{ expr:'formRdFeeTotal2yr', op:'>=', value:1200 },
                      value:{ expr:'formRdFeeTotal2yr', unit:'万元', decimals:0, fallback:'未填' } },
                    { key:'rdFeePct', name:'研发费用占比', desc:'每年≥3%',
                      check:{ expr:'formRdFeePct', op:'>=', value:3 },
                      value:{ expr:'formRdFeePct', unit:'%', decimals:1, fallback:'未填' } },
                    // ④ 研发机构 + 产业链补短板
                    { key:'rdStaff', name:'研发机构', desc:'自建/联建研发机构',
                      check:{ boolExpr:'formRdOrg == "是"' },
                      value:{ expr:'formRdOrg == "是" ? "已建" : "未建"', unit:'', decimals:0, fallback:'未填' } },
                    { key:'chain', name:'产业链补短板', desc:'补短板/国产替代/卡脖子',
                      check:{ boolExpr:'formChainCase == "是" || formDomesticSub == "是" || formBreakChoke == "是"' },
                      value:{ expr:'(formChainCase == "是" ? "补短板 " : "") + (formDomesticSub == "是" ? "国产替代 " : "") + (formBreakChoke == "是" ? "突破卡脖子" : "")', unit:'', decimals:0, fallback:'未填' } },
                    // ⑤ Ⅰ类知识产权（新版≥4项发明专利）+ 市场占有率
                    { key:'ip1', name:'Ⅰ类知识产权', desc:'≥4项发明专利',
                      check:{ expr:'formIP1', op:'>=', value:4 },
                      value:{ expr:'formIP1', unit:'项', decimals:0, fallback:'未填' } },
                    { key:'share', name:'市场占有率', desc:'全国细分市场≥10%',
                      check:{ boolExpr:'formSharePass == "是"' },
                      value:{ expr:'formSharePass == "是" ? "≥10%" : "<10%"', unit:'', decimals:0, fallback:'未填' } },
                    // ⑥ 资产负债率（新版≤75%）
                    { key:'debt', name:'资产负债率', desc:'≤75%',
                      check:{ boolExpr:'formDebtPass == "是"' },
                      value:{ expr:'formDebtPass == "是" ? "≤75%" : ">75%"', unit:'', decimals:0, fallback:'未填' } }
                ],
                scoreItems: [
                    { key:'share', name:'市场占有率', max:20,
                      calc:{ expr:'formSharePass == "是" ? 100 : 30', cap:100, floor:0 },
                      basis:{ template:'市场占有率{formSharePass}' } },
                    { key:'chain', name:'产业链补短板', max:15,
                      calc:{ expr:'(formChainCase == "是" ? 40 : 0) + (formDomesticSub == "是" ? 30 : 0) + (formBreakChoke == "是" ? 30 : 0)', cap:100, floor:0 },
                      basis:{ template:'补短板{formChainCase}，国产替代{formDomesticSub}，卡脖子{formBreakChoke}' } },
                    { key:'rdFee', name:'研发费用', max:20,
                      calc:{ expr:'(formRdFeeTotal2yr >= 1200 ? 50 : formRdFeeTotal2yr / 1200 * 50) + (formRdFeePct >= 3 ? 50 : formRdFeePct / 3 * 50)', cap:100, floor:0 },
                      basis:{ template:'研发费用合计 {formRdFeeTotal2yr} 万元，占比 {formRdFeePct}%' } },
                    { key:'rdStaff', name:'研发机构', max:15,
                      calc:{ expr:'(formRdOrg == "是" ? 60 : 0) + (formErpMes == "是" ? 20 : 0) + (formIsoCert == "是" ? 20 : 0)', cap:100, floor:0 },
                      basis:{ template:'研发机构{formRdOrg}，ERP/MES{formErpMes}，认证{formIsoCert}' } },
                    { key:'ip1', name:'Ⅰ类知识产权', max:15,
                      calc:{ expr:'formIP1 * 25', cap:100, floor:0 },
                      basis:{ template:'Ⅰ类知识产权 {formIP1} 项' } },
                    { key:'debt', name:'资产负债率', max:15,
                      calc:{ expr:'formDebtPass == "是" ? 100 : 30', cap:100, floor:0 },
                      basis:{ template:'资产负债率{formDebtPass}' } }
                ],
                suggestionTexts: {
                    share: {
                        fail: '小巨人要求主导产品国内市场占有率≥10%（或省内≥30%），当前未达标。建议通过差异化定位 + 精准营销扩大头部客户占比；若短期难达，建议先冲刺"市级专精特新小巨人"过渡',
                        pass: '细分市场占有率已达小巨人门槛。建议在申报材料中突出市场占有率排名、核心客户名单、权威机构佐证（如第三方市场调研报告）',
                        excel: '市场占有率领先，可叠加申报工信部"制造业单项冠军企业/产品"认定（国家级名片 + 省/市补贴合计 50-100 万）'
                    },
                    chain: {
                        fail: '尚未在"补短板/国产替代/卡脖子"三方面形成案例，这是小巨人的核心门槛。建议：① 梳理主导产品的产业链位置 ② 找到被"卡脖子"的环节 ③ 形成国产替代/补短板案例材料，申报"产业链协同创新项目"可获 20-50 万补助',
                        pass: '已有产业链支撑案例。建议补充客户使用证明、性能对标数据、替代表述（如"替代 XX 进口产品，价格下降 XX%"），大幅提升小巨人打分',
                        excel: '产业链地位突出。建议申报"国家制造业核心竞争力提升计划"或"工信部产业链协同配套示范企业"，可获百万级专项补助'
                    },
                    rdFee: {
                        fail: '研发费用投入强度尚未达到小巨人门槛。按当前营收规模测算，需再投入约 {needInvest} 万元研发费用即可达标；建议立即建立研发费用辅助账，归集工资/折旧/委外费用，可享全额加计扣除减税 + 研发费后补助',
                        pass: '研发费用投入强度刚过小巨人门槛。建议稳定投入并保持增长，同时用最新版辅助账模板复核，避免小巨人审计时被剔除研发费用',
                        excel: '研发费用投入强度远超门槛。建议申请企业研发中心/工程技术中心认定，叠加研发费加计扣除 200% 比例试点，减税力度更大'
                    },
                    rdStaff: {
                        fail: '尚未建立自建/联合研发机构，这是小巨人的硬性要求。建议 6 个月内完成：① 与高校院所共建"工程技术中心"或"企业技术中心"（最快 3 个月获批）② 同步申报"博士后科研工作站"，研发机构资质是小巨人评分硬加分',
                        pass: '已建研发机构。建议升级为"省级企业技术中心/工程技术研究中心"（可获 30-50 万补助）；同时推进 ERP/MES 信息化以支撑小巨人"精细化"维度打分',
                        excel: '研发组织能力完善。建议申报"国家级企业技术中心"或"国家重点实验室"，可获 500 万+ 补助 + 配套政策支持'
                    },
                    ip1: {
                        fail: 'Ⅰ类发明专利数量未达小巨人认定门槛，这是申报被拒的最高发原因。建议：① 走发明专利"加急审查"通道（3 个月拿授权）② 受让 1-2 件高相关发明专利快速补足门槛',
                        pass: 'Ⅰ类知识产权刚过小巨人门槛。建议围绕主导产品密集布局形成专利池（10+ 件Ⅰ类），可在小巨人评审中加分，也为后续单项冠军申报做储备',
                        excel: 'Ⅰ类知识产权专利布局扎实。建议：① 筛选核心专利申请 PCT 国际布局 ② 参与国家标准/行业标准制订 ③ 申报"专利优势示范企业"，三重叠加提升技术影响力'
                    },
                    debt: {
                        fail: '资产负债率超出小巨人财务安全线。建议通过股权融资（天使轮/Pre-A）、应收账款保理、控制库存、与供应商谈账期等方式优化资本结构；科创贷投贷联动也是低息融资选项',
                        pass: '财务结构健康，符合小巨人要求。申报时需提供近三年审计报告 + 现金流预测，确保财务数据无大额异常波动',
                        excel: '资本结构稳健，具备扩产融资空间。建议申请"专精特新企业科创贷"（LPR-50BP 优惠）或申报"北交所专精特新专板"实现直接融资'
                    }
                }
            },
            // 梯度培育方案规则（对照工信部《优质中小企业梯度培育管理办法》+ 科技部高企/专精特新/小巨人/单项冠军四级门槛）
            gradient: {
                type: '梯度培育',
                passLine: 70,
                // 硬指标 = 四级晋升门槛（运营可增删修改顺序）
                hardMetrics: [
                    // 第 1 级 → 科技型中小企业入库（最低门槛，大部分企业可入）
                    { key:'kmb', name:'科技型中小企业入库', desc:'注册满1年+填报信息即可',
                      check:{ boolExpr:'yearsSince(formFoundDate) >= 1', guard:'formFoundDate != ""' },
                      value:{ expr:'"已入库"', unit:'', decimals:0, fallback:'未入库', guard:'yearsSince(formFoundDate) >= 1' } },
                    // 第 2 级 → 省级专精特新认定
                    { key:'profe', name:'省级专精特新·主导产品占比', desc:'≥60%',
                      check:{ expr:'formProdPct', op:'>=', value:60 },
                      value:{ expr:'formProdPct', unit:'%', decimals:0, fallback:'未填' } },
                    { key:'rdRatio', name:'省级专精特新·研发费用占比', desc:'≥3%（营收<5000万）/≥2%（5000万-2亿）/≥1%（>2亿）',
                      check:{ expr:'formRdRatio', op:'>=', value:1 },
                      value:{ expr:'formRdRatio', unit:'%', decimals:1, fallback:'未填' } },
                    { key:'ipMin', name:'省级专精特新·知识产权数量', desc:'≥5项（Ⅰ类≥1）',
                      check:{ expr:'formIPTotal', op:'>=', value:5 },
                      value:{ expr:'formIPTotal', unit:'项', decimals:0, fallback:'未填' } },
                    // 第 3 级 → 专精特新"小巨人"
                    { key:'giantGate', name:'小巨人·省级专精特新资格', desc:'已获省级专精特新认定',
                      check:{ boolExpr:'formProvincial == "是"' },
                      value:{ expr:'formProvincial == "是" ? "已获" : "未获"', unit:'', decimals:0, fallback:'未填' } },
                    { key:'giantRev', name:'小巨人·营收规模', desc:'≥5000万元',
                      check:{ expr:'formRev[2]', op:'>=', value:5000 },
                      value:{ expr:'formRev[2]', unit:'万元', decimals:0, fallback:'未填', guard:'formRev[2] > 0' } },
                    { key:'giantIP', name:'小巨人·Ⅰ类知识产权', desc:'≥4项发明专利',
                      check:{ expr:'formIP1', op:'>=', value:4 },
                      value:{ expr:'formIP1', unit:'项', decimals:0, fallback:'未填' } },
                    { key:'giantChain', name:'小巨人·产业链补短板', desc:'补短板/国产替代/卡脖子三选一',
                      check:{ boolExpr:'formChainCase == "是" || formDomesticSub == "是" || formBreakChoke == "是"' },
                      value:{ expr:'(formChainCase == "是" ? "补短板" : "") + (formDomesticSub == "是" ? "国产替代" : "") + (formBreakChoke == "是" ? "卡脖子" : "")', unit:'', decimals:0, fallback:'未填' } },
                    // 第 4 级 → 制造业单项冠军
                    { key:'championShare', name:'单项冠军·市场占有率', desc:'全国细分市场第一',
                      check:{ boolExpr:'formShare1st == "是"' },
                      value:{ expr:'formShare1st == "是" ? "全国第一" : "未达标"', unit:'', decimals:0, fallback:'未填' } },
                    { key:'championRev', name:'单项冠军·营收规模', desc:'单项冠军产品营收≥5000万元',
                      check:{ expr:'formRev[2] * formProdPct / 100', op:'>=', value:5000 },
                      value:{ expr:'formRev[2] * formProdPct / 100', unit:'万元', decimals:0, fallback:'未填' } }
                ],
                // 评分项 = 工信部梯度培育 6 大维度（前端 scoreGradient 硬编码使用同口径）
                scoreItems: [
                    { key:'tech', name:'技术积累', max:15,
                      calc:{ expr:'formIPTotal >= 20 ? 100 : (formIPTotal / 20 * 100)', cap:100, floor:0 },
                      basis:{ template:'知识产权 {formIPTotal} 项（Ⅰ类 {formIP1}）' } },
                    { key:'rd', name:'研发投入', max:20,
                      calc:{ expr:'(formRdFeePct >= 5 ? 60 : formRdFeePct / 5 * 60) + (formRdFeeTotal2yr >= 1200 ? 40 : formRdFeeTotal2yr / 1200 * 40)', cap:100, floor:0 },
                      basis:{ template:'研发费用占比 {formRdFeePct}%，近两年合计 {formRdFeeTotal2yr} 万元' } },
                    { key:'ip', name:'知识产权', max:15,
                      calc:{ expr:'(formIP1 >= 4 ? 60 : formIP1 / 4 * 60) + (formIP2 >= 10 ? 40 : formIP2 / 10 * 40)', cap:100, floor:0 },
                      basis:{ template:'发明专利 {formIP1} 项，实用新型/软著 {formIP2} 项' } },
                    { key:'transform', name:'成果转化', max:15,
                      calc:{ expr:'formTransform * 10', cap:100, floor:0 },
                      basis:{ template:'年均成果转化 {formTransform} 项' } },
                    { key:'talent', name:'人才队伍', max:15,
                      calc:{ expr:'(formRdStaffPct >= 20 ? 60 : formRdStaffPct / 20 * 60) + (formPostdoc == "是" ? 40 : 0)', cap:100, floor:0 },
                      basis:{ template:'研发人员占比 {formRdStaffPct}%，博士后工作站 {formPostdoc}' } },
                    { key:'market', name:'市场表现', max:20,
                      calc:{ expr:'(formRevGrowth >= 20 ? 60 : formRevGrowth / 20 * 60) + (formSharePass == "是" ? 40 : 0)', cap:100, floor:0 },
                      basis:{ template:'营收增长率 {formRevGrowth}%，市场占有率 {formSharePass}' } }
                ],
                suggestionTexts: {
                    tech: {
                        fail: '技术积累薄弱，研发占比和专利数量均处于培育起步线以下。建议先申报"科技型中小企业"入库（全年滚动受理，门槛低），同步启动发明专利加急审查通道，3个月内获权后即可支撑专精特新申报',
                        pass: '技术基础已具备专精特新培育雏形。建议围绕主导产品密集布局发明专利池（6项以上Ⅰ类专利），为后续小巨人申报储备硬指标；同时申报"市级研发机构"提升技术组织力',
                        excel: '技术实力扎实，已具备冲击小巨人乃至单项冠军的条件。建议筛选核心专利申请PCT国际布局，参与国家/行业标准制订，叠加申报"专利优势示范企业"形成技术护城河'
                    },
                    rd: {
                        fail: '研发投入强度不足，距专精特新3%门槛线有差距。建议立即建立研发费用辅助账，归集工资/折旧/材料/委外费用，可享100%加计扣除减税；同时申报"研发费后补助"（按增量10%-20%补贴，最高200万）',
                        pass: '研发投入刚过专精特新门槛。建议保持每年稳定增长，确保近两年研发费合计≥1200万（小巨人门槛）；加计扣除政策2026年延续100%比例，建议用足税收优惠反哺研发',
                        excel: '研发投入强度优秀，已超小巨人门槛。建议申报"省级企业技术中心/工程技术研究中心"（补助30-50万），叠加争取"重点研发计划"专项（百万级），形成研发投入正循环'
                    },
                    ip: {
                        fail: '知识产权储备不足，影响梯度培育各层级申报。建议：① 发明专利走"加急审查"通道（3个月拿权）② 受让1-2件高相关专利快速补量 ③ 软著批量登记（1个月拿证），先满足专精特新数量门槛',
                        pass: '知识产权数量已达专精特新门槛。建议围绕主导产品构建专利组合（10件以上Ⅰ类），为小巨人申报储备；同步注册核心商标和域名，形成"专利+商标"双重保护',
                        excel: '知识产权布局完善。建议筛选核心专利申请PCT国际保护，参与国家/行业标准制订提升话语权，申报"国家知识产权优势/示范企业"（国家级资质+奖补20-50万）'
                    },
                    transform: {
                        fail: '成果转化能力薄弱，尚未形成产业化路径。建议：① 与高校院所共建"技术转移中心"② 申报"产学研合作项目"（省级补贴10-30万）③ 推动至少1项专利产业化，形成成果转化佐证材料',
                        pass: '已具备基础成果转化能力。建议系统梳理近三年成果转化清单（每项含合同/发票/用户证明），申报"科技成果转化专项资金"；若已获高企认定，可叠加享15%所得税优惠',
                        excel: '成果转化体系成熟。建议申报"省级/国家级科技企业孵化器"或"技术转移示范机构"，参与"首台套重大技术装备"保险补偿（最高补贴价值的10%），推动核心技术规模化应用'
                    },
                    talent: {
                        fail: '研发团队规模偏小，制约梯度培育升级。建议：① 申报"高校毕业生社保补贴"降低用工成本 ② 与高校共建"实习基地"储备研发人才 ③ 引进1-2名核心技术骨干，同步申报"市级人才计划"',
                        pass: '研发团队已具规模。建议申报"博士后科研工作站"（最快3个月获批，可获建站补助20-50万+进站博士生活补贴）；同步推进"工程师联合培养基地"建设，匹配专精特新人才要求',
                        excel: '人才团队结构完善。建议申报"省级/国家级专家工作站"或"院士工作站"（补助50-200万），引进高层次人才申报"万人计划""国务院特殊津贴"等，打造行业领军团队'
                    },
                    market: {
                        fail: '市场表现偏弱，营收规模和份额均处于起步阶段。建议：① 先申报"科技型中小企业"入库 ② 聚焦细分市场做深做透，争取区域市场前列 ③ 利用"专精特新贷""科创贷"（LPR-50BP）扩大产能',
                        pass: '市场表现已达专精特新水平。建议冲刺省级专精特新认定（全年滚动申报），拿到省级资质后可享"专精特新"奖补（省级20-50万）+ 晋级小巨人门槛资格',
                        excel: '市场表现优秀，具备冲击小巨人乃至单项冠军的实力。建议申报"国家级制造业单项冠军企业/产品"（国家级名片+奖补50-100万），同步推进北交所专精特新专板上市融资'
                    }
                }
            }
        }
    };

    /** 读取测评规则引擎（高企/专精特新/小巨人） */
    function loadDiagnosisRules() {
        const data = _read(KEYS.DIAGNOSIS_RULES, null);
        const DEF = DEFAULT_DIAGNOSIS_RULES;
        // 版本不匹配 → 强制使用默认规则（表单项重构/字段变更时触发）
        if (!data || data.version !== DEF.version || !data.rules || typeof data.rules !== 'object') {
            return JSON.parse(JSON.stringify(DEF));
        }
        // 合并：保留 saved 独有的类型 + 缺失字段用 default 补齐
        const merged = { version: DEF.version, rules: {} };
        const allTypes = Array.from(new Set(Object.keys(DEF.rules).concat(Object.keys(data.rules))));
        allTypes.forEach(function(type) {
            const saved = data.rules[type] || {};
            const def = DEF.rules[type] || { type: type, passLine: 0, hardMetrics: [], scoreItems: [], suggestionTexts: {} };
            merged.rules[type] = {
                type: saved.type || def.type,
                passLine: (typeof saved.passLine === 'number') ? saved.passLine : def.passLine,
                hardMetrics: (Array.isArray(saved.hardMetrics) && saved.hardMetrics.length) ? saved.hardMetrics : JSON.parse(JSON.stringify(def.hardMetrics)),
                scoreItems: (Array.isArray(saved.scoreItems) && saved.scoreItems.length) ? saved.scoreItems : JSON.parse(JSON.stringify(def.scoreItems)),
                // 建议文案：按维度逐个合并，运营改过的保留，缺失的维度用默认补齐
                suggestionTexts: Object.assign({}, JSON.parse(JSON.stringify(def.suggestionTexts || {})), saved.suggestionTexts || {})
            };
        });
        return merged;
    }

    /** 保存测评规则引擎 */
    function saveDiagnosisRules(rules) {
        if (!rules || typeof rules !== 'object') return false;
        return _write(KEYS.DIAGNOSIS_RULES, rules);
    }

    /** 重置测评规则引擎为默认值 */
    function resetDiagnosisRules() {
        try {
            localStorage.removeItem(KEYS.DIAGNOSIS_RULES);
            return true;
        } catch (e) {
            console.warn('[data-bridge] 重置规则失败:', e.message);
            return false;
        }
    }

    // ========== 默认客户数据（客户管理页演示数据；字段与注册页对齐：企业=名称/信用代码/联系人/地区/手机号，个人=手机号/地区） ==========
    const DEFAULT_CUSTOMERS = [
        // ========== 企业用户（type:enterprise） ==========
        {
            id: 'U001', type: 'enterprise', registerTime: '2026-08-01',
            name: '星河智造科技有限公司', code: '91330104MA2XXXX5X', industry: '电子信息',
            contact: '王明华', phone: '138****8688', region: '浙江省 杭州市 余杭区',
            employees: 236, revenue: 12000, quals: ['国家高新'],   // 档案补充信息（会员中心完善/测评回填），申报书与智能报告引用
            status: '意向客户', source: '平台注册',
            // 政策匹配条件（多维度，科创测评引擎回填 + 销售补充，智能报告与匹配引擎消费）
            // rdRatio 研发费用占比 / ipCount 核心知识产权数 / sciStaffRatio 科技人员占比 / hiTechRatio 高品收入占比
            // loss3y 近三年亏损 / rndProject 在研项目 / industryUni 产学研合作 / fundPref 扶持偏好 / windowPref 申报窗口
            assessmentConditions: { rdRatio: 7.2, ipCount: 5, sciStaffRatio: 14, hiTechRatio: 68, loss3y: false, rndProject: true, industryUni: true, fundPref: '补贴+税收减免', windowPref: 'Q2' },
            credits: 620,
            creditHistory: [
                { date: '2026-09-05', item: '购买 VIP1 套餐（680 元）', amount: 600 },
                { date: '2026-08-10', item: '任务奖励 · 完善企业画像', amount: 50 },
                { date: '2026-08-03', item: '企业认证奖励', amount: 200 },
                { date: '2026-08-01', item: '注册赠送', amount: 100 }
            ],
            followups: [
                { type: '电话沟通', date: '2026-08-06', content: '客户对专精特新政策申报兴趣浓厚，约定下周上门拜访。', plan: '2026-08-13' },
                { type: '上门拜访', date: '2026-07-25', content: '与财务总监沟通研发费用归集问题，介绍高企认定要点。', plan: '' }
            ]
        },
        {
            id: 'U002', type: 'enterprise', registerTime: '2026-07-20',
            name: '康泰生物制药有限公司', code: '91330104MA2XXXY2K', industry: '生物医药',
            contact: '李建国', phone: '139****2266', region: '浙江省 杭州市 滨江区',
            employees: 480, revenue: 28000, quals: ['国家高新', '专精特新'],
            status: '成交客户', source: '平台注册',
            assessmentConditions: { rdRatio: 9.5, ipCount: 12, sciStaffRatio: 18, hiTechRatio: 75, loss3y: false, rndProject: true, industryUni: true, fundPref: '资质认定', windowPref: '全年' },
            credits: 1180,
            creditHistory: [
                { date: '2026-08-15', item: '购买 VIP2 套餐（1680 元）', amount: 1200 },
                { date: '2026-08-05', item: '兑换码兑换（CYOLD-01）', amount: 88 },
                { date: '2026-07-22', item: '企业认证奖励', amount: 200 },
                { date: '2026-07-20', item: '注册赠送', amount: 100 }
            ],
            followups: [
                { type: '上门拜访', date: '2026-07-25', content: '签订生物医药专项申报服务合同，预付款已到账。', plan: '2026-08-15' }
            ]
        },
        {
            id: 'U003', type: 'enterprise', registerTime: '2026-09-10',
            name: '锐达新材料股份公司', code: '91330104MA2XXXY3L', industry: '新材料',
            contact: '陈晓敏', phone: '137****6699', region: '浙江省 宁波市 镇海区',
            employees: 120, revenue: 6500, quals: [],
            status: '潜在客户', source: '平台注册',
            assessmentConditions: { rdRatio: 3.1, ipCount: 1, sciStaffRatio: 6, hiTechRatio: 45, loss3y: true, rndProject: false, industryUni: false, fundPref: '补贴', windowPref: 'Q4' },
            credits: 88,
            creditHistory: [
                { date: '2026-09-10', item: '注册赠送', amount: 100 }
            ],
            followups: []
        },
        // ========== 外部存量客户（source:销售录入，未注册平台 → 仅支持外链分享触达） ==========
        {
            id: 'U007', type: 'enterprise', registerTime: '',   // registerTime 为空 = 无平台账号
            name: '绿能新能源科技有限公司', code: '91330402MA2XXXX7Q', industry: '新能源',
            contact: '陈志远', phone: '139****8899', region: '浙江省 嘉兴市 南湖区',
            employees: 180, revenue: 18000, quals: ['国家高新', '科技型中小企业'],
            status: '意向客户', source: '销售录入',
            // 外部存量客户：销售补充条件，测评未跑（数据不完整，匹配引擎按已知条件保守推荐）
            assessmentConditions: { rdRatio: 4.8, ipCount: 2, sciStaffRatio: 9, hiTechRatio: 52, loss3y: false, rndProject: true, industryUni: false, fundPref: '补贴+资质认定', windowPref: 'Q3', __measured: false },
            credits: 0, creditHistory: [],
            followups: [
                { type: '微信沟通', date: '2026-09-02', content: '客户打开分享的政策匹配报告多次，对省新能源产业专项兴趣浓厚，询问申报窗口期。', plan: '2026-09-10' }
            ]
        },
        // ========== 客服录入的客户后来注册平台（来源仍为客服录入，账号状态为已注册） ==========
        {
            id: 'U008', type: 'enterprise', registerTime: '2026-11-18 10:26:00',
            name: '云帆数据科技有限公司', code: '91330106MA2XXXX8K', industry: '电子信息',
            contact: '周雅琴', phone: '137****4521', accountPhone: '137****4521', region: '浙江省 杭州市 西湖区',
            employees: 96, revenue: 5300, quals: ['科技型中小企业'],
            status: '意向客户', source: '客服录入', registered: true, owner: '张销售',
            createdAt: '2026-10-12 15:40:00', updatedAt: '2026-11-18 10:26:00',
            assessmentConditions: { rdRatio: 6.1, ipCount: 4, sciStaffRatio: 12, hiTechRatio: 60, loss3y: false, rndProject: true, industryUni: false, fundPref: '补贴+资质认定', windowPref: 'Q1', __measured: false },
            credits: 100,
            creditHistory: [
                { date: '2026-11-18', item: '注册赠送', amount: 100 }
            ],
            followups: [
                { type: '电话沟通', date: '2026-10-12', content: '客服首次外呼建档，企业关注研发费用补贴。', plan: '2026-10-20' },
                { type: '微信沟通', date: '2026-11-18', content: '客户通过客服发送的链接完成平台注册，已转为注册客户。', plan: '' }
            ]
        },
        // ========== 个人用户（type:personal） ==========
        {
            id: 'U004', type: 'personal', registerTime: '2026-09-15',
            realName: '张小明', phone: '138****1234', occupation: '软件工程师', region: '浙江省 杭州市 西湖区',
            status: '活跃用户', source: '平台注册',
            credits: 620,
            creditHistory: [
                { date: '2026-10-02', item: '购买 VIP1 套餐（680 元）', amount: 600 },
                { date: '2026-09-18', item: '任务奖励 · 完成首次科创测评', amount: 80 },
                { date: '2026-09-15', item: '注册赠送', amount: 100 }
            ],
            followups: [
                { type: '微信沟通', date: '2026-09-20', content: '用户咨询租房补贴申请条件，已发送政策解读。', plan: '' }
            ]
        },
        {
            id: 'U005', type: 'personal', registerTime: '2026-10-01',
            realName: '李晓红', phone: '136****5678', occupation: '高校教师', region: '浙江省 杭州市 拱墅区',
            status: '潜在用户', source: '平台注册',
            credits: 100,
            creditHistory: [
                { date: '2026-10-01', item: '注册赠送', amount: 100 }
            ],
            followups: []
        },
        {
            id: 'U006', type: 'personal', registerTime: '2026-10-05',
            realName: '王大伟', phone: '135****9012', occupation: '算法研究员', region: '浙江省 杭州市 滨江区',
            status: '意向用户', source: '平台注册',
            credits: 120,
            creditHistory: [
                { date: '2026-10-06', item: '任务奖励 · 完善个人职业画像', amount: 50 },
                { date: '2026-10-05', item: '注册赠送', amount: 100 }
            ],
            followups: [
                { type: '电话沟通', date: '2026-10-06', content: '博士刚毕业来杭，咨询安家补贴和人才政策，非常积极。', plan: '2026-10-12' }
            ]
        }
    ];

    /** 读取客户数据 */
    function loadCustomers() {
        const data = _read(KEYS.CUSTOMERS, null);
        if (!Array.isArray(data)) return JSON.parse(JSON.stringify(DEFAULT_CUSTOMERS));
        // 种子升级：旧版无 personal 类型用户（默认 type='enterprise' 补的），强制刷新为新种子
        const hasPersonal = data.some(u => u && u.type === 'personal');
        if (!hasPersonal) return JSON.parse(JSON.stringify(DEFAULT_CUSTOMERS));
        // 客户来源兜底：旧数据无 source 视为「平台注册」（来源取值：平台注册/销售录入/批量导入/分享转化）
        // assessmentConditions 兜底：政策匹配条件（科创测评+销售补充），旧数据无则补一个默认空结构
        data.forEach(function(u) {
            if (u && !u.source) u.source = '平台注册';
            // 账号状态与首次来源分离：registered=true 表示该客户已有平台账号（来源保持不变）
            if (u && typeof u.registered !== 'boolean') u.registered = (u.source === '平台注册');
            if (u && !u.assessmentConditions) {
                u.assessmentConditions = {
                    rdRatio: null, ipCount: null, sciStaffRatio: null, hiTechRatio: null,
                    loss3y: null, rndProject: null, industryUni: null, fundPref: '', windowPref: '', __measured: false
                };
            }
        });
        // 增量合并：补入本地缺失的种子客户（如 U007 外部存量客户），不覆盖已有数据
        DEFAULT_CUSTOMERS.forEach(function(du) {
            if (!data.some(function(u) { return u && u.id === du.id; })) data.push(JSON.parse(JSON.stringify(du)));
        });
        return data;
    }

    /** 保存客户数据 */
    function saveCustomers(customers) {
        if (!Array.isArray(customers)) return false;
        return _write(KEYS.CUSTOMERS, customers);
    }

    /**
     * 注册回写：企业/个人注册后同步客户库
     * 按统一社会信用代码或企业名称匹配既有客户，命中则标记已注册（保留首次来源与归属销售），未命中则新建一条
     */
    function markCustomerRegistered(info) {
        info = info || {};
        const list = loadCustomers();
        const norm = s => String(s || '').replace(/\s+/g, '').trim();
        const code = norm(info.code);
        const company = norm(info.company);
        const regTime = info.regTime || new Date().toISOString().slice(0, 19).replace('T', ' ');
        let target = null;
        if (code) target = list.find(u => u && u.code && norm(u.code) === code) || null;
        if (!target && company) target = list.find(u => u && u.type !== 'personal' && norm(u.name) === company) || null;
        if (target) {
            target.registered = true;
            if (!target.registerTime) target.registerTime = regTime;
            if (!target.accountPhone && info.phone) target.accountPhone = info.phone;
            if (!target.code && code) target.code = info.code;
            target.updatedAt = regTime;
            saveCustomers(list);
            return { matched: true, customer: target };
        }
        const isEnt = info.type !== 'personal';
        const rec = {
            id: 'U' + Date.now(),
            type: isEnt ? 'enterprise' : 'personal',
            name: isEnt ? (info.company || '') : '',
            realName: isEnt ? '' : (info.contact || ''),
            code: isEnt ? (info.code || '') : '',
            contact: info.contact || '',
            phone: info.phone || '',
            accountPhone: info.phone || '',
            industry: '',
            status: isEnt ? '潜在客户' : '潜在用户',
            source: '平台注册',
            registered: true,
            registerTime: regTime,
            owner: '',
            createdAt: regTime,
            updatedAt: regTime
        };
        list.unshift(rec);
        saveCustomers(list);
        return { matched: false, customer: rec };
    }

    // ========== 默认智能报告（含分享记录 shares[]，每条记录 = 一次分享给某个客户的链接） ==========
    // 报告: { id, title, customerName, type, createdAt, company, diagnosis, summary, profile, policies, advice, shares[] }
    // shares[i]: { shareId, toName, toPhone, channel('站内推送'=客户有平台账号 / '外链'=微信等外部渠道),
    //              createdAt, expireAt, converted(该分享是否已促成注册转化), convertedAt, views: [{at, durSec}] }
    const DEFAULT_SALES_REPORTS = [
        {
            id: 'R20260901', title: '绿能新能源政策匹配分析报告', customerName: '绿能新能源科技有限公司',
            type: '政策匹配', createdAt: '2026-09-01 15:40',
            company: { name: '绿能新能源科技有限公司', code: '91330402MA2XXXX7Q', industry: '新能源（光伏储能）', contact: '陈志远', phone: '139****8899', employees: 180, revenue: 18000, region: '嘉兴南湖', quals: ['国家高新', '科技型中小企业'] },
            diagnosis: { avg: 65, grade: 'B', weak: ['研发费用占比不足 5%（高企门槛）', '核心知识产权数量偏少', '科技人员占比不足 10%', '高品收入占比不足 60%'] },
            matchConditions: {
                '自动补齐 · 行业': '新能源（光伏储能）', '自动补齐 · 资质': '国家高新、科技型中小企业',
                '测评回填 · 科创得分': '65 · B', '测评回填 · 研发占比': '4.8%', '测评回填 · 知识产权': '2 项',
                '销售补充 · 近三年亏损': '否', '销售补充 · 在研项目': '有',
                '销售补充 · 扶持偏好': '补贴+资质认定', '销售补充 · 申报窗口': 'Q3'
            },
            summary: '绿能新能源科技有限公司（新能源）经多维度政策匹配引擎分析：本次采集 9 项条件，命中可申报政策 3 项，预计可获权益 480 万元，科创得分 65 · B 级。国家高新技术企业认定因研发费用占比（4.8%）、科技人员占比（9%）、高品收入占比（52%）三项未达门槛，暂不适用。',
            profile: '企业位于嘉兴南湖，属新能源（光伏储能）行业，现有员工 180 人，年营收约 1.8 亿元。已获国家高新、科技型中小企业资质，但本次测评显示研发费用占比 4.8%、科技人员占比 9%、高品收入占比 52%，均低于高企复审门槛，科创综合得分 65 分（评级 B），建议优先补齐研发费用归集与研发人员配置。',
            policies: [
                { title: '研发费用加计扣除', benefit: '减税 150万', level: '高匹配', match: 100 },
                { title: '省新能源产业发展专项', benefit: '最高 300万', level: '中匹配', match: 80 },
                { title: '省级专精特新中小企业', benefit: '补贴 50万', level: '中匹配', match: 72 },
                { title: '国家高新技术企业认定', benefit: '补贴 30万', level: '不可匹配', match: 0, reason: '研发费用占比 4.8% 未达 5%；科技人员占比 9% 未达 10%；高品收入占比 52% 未达 60%' }
            ],
            advice: '1. 建议优先申报「研发费用加计扣除」（匹配度 100%），可与省新能源产业发展专项同步推进，注意研发费用辅助账口径一致性。\n2. 省新能源产业发展专项匹配度 80%，储能系统集成方向与专项支持领域契合，建议在 Q3 窗口期（7-9月）启动申报。\n3. 国家高新技术企业认定缺口集中在研发费用占比、科技人员占比、高品收入占比三项指标，建议先补齐指标再启动复审。',
            shares: [
                { shareId: 'S303', toName: '陈志远', toPhone: '139****8899', channel: '站内推送', createdAt: '2026-10-15 10:30', expireAt: '',
                  views: [] },
                { shareId: 'S301', toName: '陈志远', toPhone: '139****8899', channel: '外链', createdAt: '2026-09-01 16:05', expireAt: '2026-10-01',
                  views: [ {at:'2026-09-01 20:15',durSec:165}, {at:'2026-09-02 08:40',durSec:230}, {at:'2026-09-03 21:05',durSec:285}, {at:'2026-09-04 09:18',durSec:142} ] },
                { shareId: 'S302', toName: '项目申报-林晓', toPhone: '136****2233', channel: '外链', createdAt: '2026-09-02 09:35', expireAt: '2026-10-02',
                  converted: true, convertedAt: '2026-09-05 10:22',
                  views: [ {at:'2026-09-02 10:05',durSec:120}, {at:'2026-09-04 10:42',durSec:88} ] },
                { shareId: 'AUTO_202609031422', toName: '（匿名访问）', toPhone: '', channel: '外链', createdAt: '2026-09-03 14:22', expireAt: '',
                  views: [ {at:'2026-09-03 14:22',durSec:40} ] }
            ]
        },
        // 绿能新能源第二份报告（站内消息演示数据：已读的历史推送，与未读的 S303 形成新旧对比）
        {
            id: 'R20261010', title: '绿能新能源专精特新申报规划报告', customerName: '绿能新能源科技有限公司',
            type: '申报规划', createdAt: '2026-10-10 15:30',
            company: { name: '绿能新能源科技有限公司', code: '91330402MA2XXXX7Q', industry: '新能源（光伏储能）', contact: '陈志远', phone: '139****8899', employees: 180, revenue: 18000, region: '嘉兴南湖', quals: ['国家高新', '科技型中小企业'] },
            diagnosis: { avg: 65, grade: 'B', weak: ['研发费用占比不足 5%（高企门槛）', '核心知识产权数量偏少'] },
            matchConditions: {
                '自动补齐 · 行业': '新能源（光伏储能）', '自动补齐 · 资质': '国家高新、科技型中小企业',
                '测评回填 · 科创得分': '65 · B', '测评回填 · 研发占比': '4.8%', '测评回填 · 知识产权': '2 项',
                '销售补充 · 近三年亏损': '否', '销售补充 · 在研项目': '有', '销售补充 · 产学研合作': '有',
                '销售补充 · 扶持偏好': '资质认定', '销售补充 · 申报窗口': 'Q4'
            },
            summary: '绿能新能源科技有限公司申报规划专项分析：省级专精特新中小企业当前匹配度 72%，缺口集中在研发费用占比（4.8%＜3% 门槛已达标，但评审竞争力偏弱）与知识产权数量（2 项）。按本规划补齐后，预计 2026 年 Q4 窗口期申报通过率可达 85% 以上。',
            profile: '企业位于嘉兴南湖，属新能源（光伏储能）行业，现有员工 180 人，年营收约 1.8 亿元。已获国家高新、科技型中小企业资质，拥有储能系统集成方向在研项目并与高校建立产学研合作，具备专精特新申报基础。',
            policies: [
                { title: '省级专精特新中小企业', benefit: '补贴 50万', level: '中匹配', match: 72 },
                { title: '省新能源产业发展专项', benefit: '最高 300万', level: '中匹配', match: 80 }
            ],
            advice: '1. Q4 窗口期（10-12月）前完成 2 项实用新型专利申报，知识产权数量达到 4 项。\n2. 规范研发费用辅助账，将研发占比稳定在 5% 以上，同步满足高企复审与专精特新双重要求。\n3. 整理产学研合作协议与在研项目立项文件，作为专精特新「创新能力」评审加分材料。',
            shares: [
                { shareId: 'S304', toName: '陈志远', toPhone: '139****8899', channel: '站内推送', createdAt: '2026-10-10 16:10', expireAt: '',
                  views: [ {at:'2026-10-11 09:22',durSec:196}, {at:'2026-10-13 21:40',durSec:88} ] }
            ]
        },
        // 个人账号「张三」的报告（站内消息演示数据：个人用户场景，未读推送）
        {
            id: 'R20261012', title: '个人科创画像与政策机会报告', customerName: '张三（个人用户）',
            type: '政策匹配', createdAt: '2026-10-12 10:20',
            company: { name: '张三（个人）', code: '', industry: '信息技术（在孵项目）', contact: '张三', phone: '136****0000', employees: 1, revenue: 0, region: '四川 成都', quals: ['在孵创业团队'] },
            diagnosis: { avg: 58, grade: 'C', weak: ['尚无企业主体（多数补贴需企业申报）', '知识产权以个人名义持有，需确权到主体'] },
            matchConditions: {
                '自动补齐 · 身份': '个人用户', '自动补齐 · 地区': '四川 成都',
                '测评回填 · 科创得分': '58 · C', '测评回填 · 知识产权': '1 项（个人持有）',
                '销售补充 · 计划注册企业': '是（3 个月内）', '销售补充 · 扶持偏好': '补贴+孵化',
                '销售补充 · 申报窗口': 'Q4'
            },
            summary: '张三（个人用户）经政策匹配引擎分析：当前以个人身份可直接申报的政策 1 项（科技成果转化补贴，需完成技术合同登记）；另有 3 项政策（研发项目立项补贴、瞪羚企业认定奖励、省级专精特新）需注册企业主体后申报，建议 3 个月内完成公司注册与知识产权确权。',
            profile: '用户位于四川成都，信息技术方向在孵创业项目，持有 1 项个人名义软件著作权，计划 3 个月内注册科技型公司。科创综合得分 58 分（评级 C），主要短板为缺少企业申报主体。',
            policies: [
                { title: '科技成果转化补贴', benefit: '最高 25万', level: '中匹配', match: 68 },
                { title: '研发项目立项补贴', benefit: '最高 50万', level: '不可匹配', match: 0, reason: '需企业申报主体（用户当前为个人身份）' },
                { title: '瞪羚企业认定奖励', benefit: '一次性 8万', level: '不可匹配', match: 0, reason: '需企业申报主体且成立满 3 年' }
            ],
            advice: '1. 先完成技术合同登记，以个人身份申报「科技成果转化补贴」。\n2. 3 个月内注册有限责任公司，将软著确权至公司名下。\n3. 公司注册后联系我重新测评，研发项目立项补贴预计可达「高匹配」。',
            shares: [
                { shareId: 'S305', toName: '张三', toPhone: '136****0000', channel: '站内推送', createdAt: '2026-10-12 10:45', expireAt: '',
                  views: [] }
            ]
        },
        {
            id: 'R20260828', title: '恒力精密制造行业分析报告', customerName: '恒力精密制造有限公司',
            type: '行业分析', createdAt: '2026-08-28 16:20',
            company: { name: '恒力精密制造有限公司', code: '91330212MA2XXXX3P', industry: '装备制造（数控机床）', contact: '王建国', phone: '137****3344', employees: 320, revenue: 21000, region: '宁波鄞州', quals: ['国家高新'] },
            diagnosis: { avg: 68, grade: 'C', weak: ['知识产权布局', '研发费用归集'] },
            summary: '恒力精密制造有限公司专注于高精度数控机床及核心功能部件研发制造。经 AI 行业分析，企业可申报政策 3 项，预计可获权益 200 万元；当前知识产权布局与研发费用归集为主要短板，建议补齐后申报省级专精特新中小企业。',
            profile: '企业位于宁波鄞州，属装备制造行业，现有员工 320 人，年营收约 2.1 亿元。已获国家高新资质。科创能力综合得分 68 分（评级 C），知识产权数量与研发费用归集规范性不足，是制约专精特新申报的主要因素。',
            policies: [
                { title: '省级专精特新中小企业', benefit: '补贴 50万', level: '高匹配', match: 89 },
                { title: '研发费用加计扣除', benefit: '减税 120万', level: '中匹配', match: 85 },
                { title: '市级工业技改补助', benefit: '补贴 30万', level: '中匹配', match: 80 }
            ],
            advice: '1. 建议尽快启动「省级专精特新中小企业」申报准备，重点补充发明专利布局与研发费用辅助账。\n2. 数控机床核心部件国产化研发项目可单独归集研发费用，充分享受加计扣除。\n3. 技改设备投入建议同步申报市级工业技改补助。',
            shares: [
                { shareId: 'S201', toName: '王建国', toPhone: '137****3344', createdAt: '2026-08-28 16:40', expireAt: '2026-09-27',
                  views: [ {at:'2026-08-28 17:02',durSec:95}, {at:'2026-08-29 09:12',durSec:210}, {at:'2026-08-30 14:48',durSec:188}, {at:'2026-09-01 10:05',durSec:240}, {at:'2026-09-02 16:30',durSec:175}, {at:'2026-09-03 20:11',durSec:96} ] },
                { shareId: 'S202', toName: '财务部-刘会计', toPhone: '135****6677', createdAt: '2026-08-29 09:05', expireAt: '2026-09-28',
                  views: [ {at:'2026-08-29 10:22',durSec:52} ] },
                { shareId: 'S203', toName: '行政部-陈静', toPhone: '', createdAt: '2026-08-30 11:20', expireAt: '2026-09-29', views: [] }
            ]
        },
        {
            id: 'R20260820', title: '天启信息科创测评报告', customerName: '天启信息技术有限公司',
            type: '能力诊断', createdAt: '2026-08-20 10:05',
            company: { name: '天启信息技术有限公司', code: '91330106MA2XXXX8T', industry: '软件信息（SaaS服务）', contact: '周海燕', phone: '138****5566', employees: 96, revenue: 6800, region: '杭州西湖', quals: ['科技型中小企业'] },
            diagnosis: { avg: 61, grade: 'C', weak: ['知识产权', '成果转化', '研发组织'] },
            summary: '天启信息技术有限公司为企业提供 SaaS 化客户管理与数据分析服务。经 AI 科创测评，综合得分 61 分（评级 C），知识产权、成果转化、研发组织三项为明显短板。企业可申报政策 3 项，预计可获权益 75 万元，建议先夯实研发管理基础再申报高企。',
            profile: '企业位于杭州西湖，属软件信息行业，现有员工 96 人，年营收约 6800 万元。已获科技型中小企业资质。科创能力综合得分 61 分（评级 C），目前以软件著作权为主、发明专利空白，成果转化与研发组织管理需体系化建设。',
            policies: [
                { title: '国家高新技术企业认定', benefit: '补贴 30万', level: '中匹配', match: 78 },
                { title: '研发费用加计扣除', benefit: '减税 45万', level: '中匹配', match: 82 },
                { title: '软件企业增值税即征即退', benefit: '退税约 20万', level: '中匹配', match: 75 }
            ],
            advice: '1. 高企认定得分差距主要在知识产权与成果转化，建议本年度优先申请 2-3 项发明专利并建立成果转化台账。\n2. 规范研发项目立项、工时与费用归集，为加计扣除与高企申报打基础。\n3. 软件企业即征即退可与高企培育同步规划。',
            shares: [
                { shareId: 'S401', toName: '周海燕', toPhone: '138****5566', createdAt: '2026-08-20 10:30', expireAt: '2026-09-19',
                  views: [ {at:'2026-08-20 15:12',durSec:65}, {at:'2026-08-21 09:40',durSec:110} ] },
                { shareId: 'S402', toName: '总经办', toPhone: '', createdAt: '2026-08-22 14:05', expireAt: '2026-09-21', views: [] }
            ]
        },
        {
            id: 'R20260802', title: '星河智造政策匹配分析报告', customerName: '星河智造科技有限公司',
            type: '政策匹配', createdAt: '2026-08-02 14:23',
            company: { name: '星河智造科技有限公司', code: '91330104MA2XXXX5X', industry: '电子信息', contact: '王明华', phone: '138****8688', employees: 236, revenue: 12000, region: '杭州余杭', quals: ['国家高新'] },
            diagnosis: { avg: 95, grade: 'A', weak: ['无明显短板'] },
            // 本次匹配使用的条件（三类来源：自动补齐=客户档案 / 测评回填=科创测评引擎 / 销售补充=销售填写）
            matchConditions: {
                '自动补齐 · 行业': '电子信息', '自动补齐 · 资质': '国家高新',
                '测评回填 · 科创得分': '95 · A', '测评回填 · 研发占比': '7.2%', '测评回填 · 知识产权': '5 项',
                '销售补充 · 近三年亏损': '否', '销售补充 · 在研项目': '有',
                '销售补充 · 扶持偏好': '补贴+税收减免', '销售补充 · 申报窗口': 'Q2'
            },
            summary: '星河智造科技有限公司（电子信息）经多维度政策匹配引擎分析：本次采集 9 项条件，命中可申报政策 3 项，预计可获权益 160 万元，科创得分 95 · A 级。省新能源产业发展专项因行业门槛（需含「新能源」）不满足，暂不适用。',
            profile: '企业位于杭州余杭，属电子信息行业，现有员工 236 人，年营收约 1.2 亿元。已获国家高新资质认定。本次测评硬性条件全部达标（研发费用占比 7.2%、核心知识产权 5 项、科技人员占比 14%、高品收入占比 68%），科创能力综合得分 95 分（评级 A），无明显短板。',
            policies: [
                { title: '研发费用加计扣除', benefit: '减税 80万', level: '高匹配', match: 100 },
                { title: '国家高新技术企业认定', benefit: '补贴 30万', level: '高匹配', match: 99 },
                { title: '省级专精特新中小企业', benefit: '补贴 50万', level: '高匹配', match: 91 },
                { title: '省新能源产业发展专项', benefit: '最高 300万', level: '不可匹配', match: 0, reason: '行业不满足门槛（需包含「新能源」，实际「电子信息」）' }
            ],
            advice: '1. 建议优先申报「研发费用加计扣除」（匹配度 100%），可与国家高新技术企业认定复审材料同步准备。\n2. 省级专精特新中小企业匹配度 91%，建议在 Q2 窗口期（4-6月）前完成知识产权与产学研合作材料归档。\n3. 省新能源产业发展专项受行业范围限制不适用；如后续业务拓展至新能源储能方向，可重新评估申报。',
            shares: [
                { shareId: 'S001', toName: '王明华', toPhone: '138****8688', channel: '站内推送', createdAt: '2026-07-28 10:15', expireAt: '2026-10-26',
                  views: [ {at:'2026-07-29 11:08',durSec:70}, {at:'2026-07-30 14:30',durSec:92}, {at:'2026-08-01 09:45',durSec:138}, {at:'2026-08-02 15:12',durSec:185}, {at:'2026-08-03 10:23',durSec:260} ] },
                { shareId: 'S002', toName: '研发部-张经理', toPhone: '139****1122', createdAt: '2026-08-01 16:40', expireAt: '2026-10-30',
                  views: [ {at:'2026-08-02 09:15',durSec:45}, {at:'2026-08-03 14:20',durSec:88} ] },
                { shareId: 'S003', toName: '董秘办', toPhone: '', createdAt: '2026-08-04 11:00', expireAt: '2026-11-02', views: [] }
            ]
        },
        {
            id: 'R20260801', title: '康泰生物科创测评报告', customerName: '康泰生物制药有限公司',
            type: '能力诊断', createdAt: '2026-08-01 10:15',
            company: { name: '康泰生物制药有限公司', code: '91330104MA2XXXY2K', industry: '生物医药', contact: '李建国', phone: '139****2266', employees: 480, revenue: 28000, region: '杭州滨江', quals: ['国家高新', '专精特新'] },
            diagnosis: { avg: 83, grade: 'A', weak: ['成果转化'] },
            summary: '康泰生物制药有限公司作为国家高新、专精特新双资质企业，在生物医药领域研发实力突出。科创能力综合得分 83 分（评级 A），成果转化为主要短板。经 AI 综合分析，企业可申报政策 3 项，预计可获权益 810 万元。',
            profile: '企业位于杭州滨江，属生物医药行业，现有员工 480 人，年营收约 2.8 亿元。已获国家高新、省级专精特新资质。综合得分 83 分（评级 A），整体科创能力优秀，成果转化环节仍有提升空间。',
            policies: [
                { title: '省生物医药创新专项', benefit: '最高 500万', level: '高匹配', match: 88 },
                { title: '研发费用加计扣除', benefit: '减税 210万', level: '高匹配', match: 91 },
                { title: '市级重点实验室补助', benefit: '补贴 100万', level: '中匹配', match: 80 }
            ],
            advice: '1. 建议优先申报「省生物医药创新专项」（最高 500万），企业研发管线与专项方向高度契合。\n2. 成果转化为当前短板，建议补充产学研合作协议及科技成果转化台账。\n3. 加计扣除可与专项申报同步推进，注意研发费用归集口径一致性。',
            shares: [
                { shareId: 'S101', toName: '李建国', toPhone: '139****2266', channel: '站内推送', createdAt: '2026-08-01 11:00', expireAt: '2026-10-30',
                  views: [ {at:'2026-08-01 14:30',durSec:218}, {at:'2026-08-02 16:45',durSec:172} ] },
                { shareId: 'S102', toName: '技术部-赵部长', toPhone: '136****7788', createdAt: '2026-08-03 09:10', expireAt: '2026-11-01',
                  views: [ {at:'2026-08-03 09:08',durSec:15}, {at:'2026-08-03 11:40',durSec:68} ] }
            ]
        },
        {
            id: 'R20260715', title: '瑞丰食品政策匹配分析报告', customerName: '瑞丰食品科技有限公司',
            type: '政策匹配', createdAt: '2026-07-15 09:30',
            company: { name: '瑞丰食品科技有限公司', code: '91330521MA2XXXX4R', industry: '食品加工（功能性食品）', contact: '孙德旺', phone: '137****9900', employees: 210, revenue: 15000, region: '湖州德清', quals: [] },
            diagnosis: { avg: 55, grade: 'D', weak: ['知识产权', '研发组织', '成果转化'] },
            summary: '瑞丰食品科技有限公司主营功能性食品研发与生产。经 AI 综合分析，企业科创基础较薄弱（综合得分 55 分，评级 D），可申报政策 3 项，预计可获权益 60 万元，建议先入库科技型中小企业，同步规范研发管理后再谋划高企申报。',
            profile: '企业位于湖州德清，属食品加工行业，现有员工 210 人，年营收约 1.5 亿元。目前无科创类资质。科创能力综合得分 55 分（评级 D），研发投入与知识产权储备不足，建议从研发费用归集与科技型中小企业入库起步。',
            policies: [
                { title: '科技型中小企业入库', benefit: '研发补助 10万', level: '中匹配', match: 72 },
                { title: '研发费用加计扣除', benefit: '减税 60万', level: '低匹配', match: 65 },
                { title: '市农业科技专项', benefit: '补贴 20万', level: '中匹配', match: 70 }
            ],
            advice: '1. 建议先完成科技型中小企业入库，享受研发费用补助并建立申报信用。\n2. 功能性食品配方与工艺研发项目应单独立项、归集研发费用，为加计扣除做准备。\n3. 农业科技专项可结合校企合作申报，提升通过率。',
            shares: [
                { shareId: 'S501', toName: '孙德旺', toPhone: '137****9900', createdAt: '2026-07-15 10:05', expireAt: '2026-08-14',
                  views: [ {at:'2026-07-16 14:20',durSec:130}, {at:'2026-07-18 10:15',durSec:75} ] },
                { shareId: 'S502', toName: '财务科', toPhone: '', createdAt: '2026-07-20 16:10', expireAt: '2026-08-19', views: [] }
            ]
        }
    ];

    /** 读取智能报告（自动兼容旧数据；种子演示数据按版本增量合并） */
    var SALES_REPORTS_SEED_KEY = 'ceyuan_sales_reports_seed_v';
    // v3：星河智造 / 绿能新能源两份种子报告按「多条件匹配引擎」重算（含 matchConditions 与不可匹配项）
    // v4：新增绿能申报规划报告（R20261010）；v5：新增个人用户「张三」报告（R20261012）
    var SALES_REPORTS_SEED_V = 5;
    // 需按新匹配引擎刷新分析结论的种子报告 id（仅刷新分析类字段，不动分享记录等业务数据）
    var SALES_REPORTS_RECOMPUTED = ['R20260802', 'R20260901'];
    function loadSalesReports() {
        const data = _read(KEYS.SALES_REPORTS, null);
        var list = Array.isArray(data) ? data : JSON.parse(JSON.stringify(DEFAULT_SALES_REPORTS));
        // 兼容迁移：新版 shares 为分享记录数组（保留）；旧版 shares/views 为计数字段（清理为空数组）
        list.forEach(function(r) {
            if (Array.isArray(r.shares)) {
                if (typeof r.views === 'number') delete r.views;
            } else {
                r.shares = [];
                delete r.views;
            }
        });
        // 分享字段补齐：种子报告的分享记录缺 channel/converted 时按种子补齐；缺失的种子分享（如站内推送 S303）幂等补入；其余旧记录 channel 兜底「外链」（不覆盖业务数据）
        DEFAULT_SALES_REPORTS.forEach(function(dr) {
            var hit = null;
            for (var i = 0; i < list.length; i++) if (list[i].id === dr.id) { hit = list[i]; break; }
            if (!hit || !Array.isArray(hit.shares)) return;
            hit.shares.forEach(function(s) {
                if (!s) return;
                var ds = null;
                for (var j = 0; j < dr.shares.length; j++) if (dr.shares[j].shareId === s.shareId) { ds = dr.shares[j]; break; }
                if (ds) {
                    if (!s.channel && ds.channel) s.channel = ds.channel;
                    if (s.converted == null && ds.converted != null) { s.converted = ds.converted; s.convertedAt = ds.convertedAt; }
                }
                if (!s.channel) s.channel = '外链';
            });
            dr.shares.forEach(function(ds) {
                var exists = false;
                for (var k = 0; k < hit.shares.length; k++) if (hit.shares[k] && hit.shares[k].shareId === ds.shareId) { exists = true; break; }
                if (!exists) hit.shares.push(JSON.parse(JSON.stringify(ds)));
            });
        });
        // 种子演示数据增量合并：补入本地缺失的报告；已存在但分享记录为空的种子报告，补回演示分享
        var seedV = parseInt(_read(SALES_REPORTS_SEED_KEY, '0'), 10) || 0;
        if (seedV < SALES_REPORTS_SEED_V) {
            var changed = false;
            // 按新匹配引擎重算的种子报告：刷新分析结论（policies / matchConditions / diagnosis / 文案）
            SALES_REPORTS_RECOMPUTED.forEach(function(id) {
                var dr = null, hit = null;
                DEFAULT_SALES_REPORTS.forEach(function(d) { if (d.id === id) dr = d; });
                for (var i = 0; i < list.length; i++) if (list[i].id === id) { hit = list[i]; break; }
                if (!dr || !hit) return;
                hit.policies = JSON.parse(JSON.stringify(dr.policies));
                if (dr.matchConditions) hit.matchConditions = JSON.parse(JSON.stringify(dr.matchConditions));
                ['diagnosis', 'summary', 'profile', 'advice'].forEach(function(f) {
                    if (dr[f] != null) hit[f] = JSON.parse(JSON.stringify(dr[f]));
                });
                changed = true;
            });
            DEFAULT_SALES_REPORTS.forEach(function(dr) {
                var hit = null;
                for (var i = 0; i < list.length; i++) if (list[i].id === dr.id) { hit = list[i]; break; }
                if (!hit) {
                    list.push(JSON.parse(JSON.stringify(dr)));
                    changed = true;
                } else if (Array.isArray(hit.shares) && hit.shares.length === 0) {
                    hit.shares = JSON.parse(JSON.stringify(dr.shares));
                    changed = true;
                }
            });
            _write(SALES_REPORTS_SEED_KEY, SALES_REPORTS_SEED_V);
            if (changed) _write(KEYS.SALES_REPORTS, list);
        }
        // 生成人回填：历史报告无 createdBy 时，按报告 id 稳定分配演示销售名并持久化（避免每次刷新变化）
        var DEMO_SALES = ['张敏', '李伟', '王芳', '陈杰', '刘婷', '赵磊'];
        var cbChanged = false;
        list.forEach(function(r) {
            if (!r.createdBy) {
                var h = 0, idStr = String(r.id || '');
                for (var ci = 0; ci < idStr.length; ci++) h = (h + idStr.charCodeAt(ci)) % DEMO_SALES.length;
                r.createdBy = DEMO_SALES[h];
                cbChanged = true;
            }
        });
        if (cbChanged) _write(KEYS.SALES_REPORTS, list);
        return list;
    }

    /** 保存智能报告 */
    function saveSalesReports(reports) {
        if (!Array.isArray(reports)) return false;
        return _write(KEYS.SALES_REPORTS, reports);
    }

    // ========== 演示会员库（注册用户登记，供驾驶舱统计注册/会员/非会员） ==========
    const DEFAULT_MEMBERS = [
        { id:'M1001', name:'陈志远', phone:'139****8899', type:'enterprise', company:'深圳博汇智能制造有限公司', memberLevel:'企业会员', registerTime:'2026-05-12 09:30', region:'广东', industry:'智能制造', points:860 },
        { id:'M1002', name:'张三', phone:'136****0000', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-05-18 14:22', region:'广东', industry:'软件服务', points:340 },
        { id:'M1003', name:'王明华', phone:'138****1234', type:'enterprise', company:'苏州精测电子有限公司', memberLevel:'企业会员', registerTime:'2026-06-03 10:05', region:'江苏', industry:'电子信息', points:620 },
        { id:'M1004', name:'李文静', phone:'137****5566', type:'personal', company:'', memberLevel:'体验会员', registerTime:'2026-06-11 16:40', region:'浙江', industry:'', points:80 },
        { id:'M1005', name:'赵建国', phone:'135****9988', type:'enterprise', company:'杭州恒达生物科技有限公司', memberLevel:'企业会员', registerTime:'2026-06-20 08:50', region:'浙江', industry:'生物医药', points:750 },
        { id:'M1006', name:'孙丽', phone:'138****2233', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-07-02 11:15', region:'上海', industry:'', points:0 },
        { id:'M1007', name:'周强', phone:'139****7711', type:'enterprise', company:'北京中科新材料股份有限公司', memberLevel:'年度会员', registerTime:'2026-07-09 09:00', region:'北京', industry:'新材料', points:1580 },
        { id:'M1008', name:'吴敏', phone:'136****4499', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-07-15 13:30', region:'上海', industry:'软件服务', points:220 },
        { id:'M1009', name:'郑浩', phone:'138****6677', type:'enterprise', company:'青岛海辰新能源有限公司', memberLevel:'企业会员', registerTime:'2026-07-22 15:48', region:'山东', industry:'新能源', points:540 },
        { id:'M1010', name:'冯雪', phone:'135****3322', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-07-28 10:20', region:'山东', industry:'', points:0 },
        { id:'M1011', name:'陈磊', phone:'137****8855', type:'enterprise', company:'成都云图软件有限公司', memberLevel:'体验会员', registerTime:'2026-08-05 09:45', region:'四川', industry:'软件服务', points:120 },
        { id:'M1012', name:'褚明', phone:'139****1100', type:'enterprise', company:'武汉光谷激光技术有限公司', memberLevel:'企业会员', registerTime:'2026-08-12 14:10', region:'湖北', industry:'智能制造', points:690 },
        { id:'M1013', name:'卫芳', phone:'136****9988', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-08-19 17:05', region:'湖北', industry:'', points:260 },
        { id:'M1014', name:'蒋涛', phone:'138****3344', type:'enterprise', company:'南京先声制药有限公司', memberLevel:'年度会员', registerTime:'2026-08-26 08:30', region:'江苏', industry:'生物医药', points:1820 },
        { id:'M1015', name:'沈悦', phone:'135****7766', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-09-02 12:40', region:'浙江', industry:'', points:0 },
        { id:'M1016', name:'韩冰', phone:'139****4455', type:'enterprise', company:'广州瑞普电子有限公司', memberLevel:'企业会员', registerTime:'2026-09-08 10:55', region:'广东', industry:'电子信息', points:480 },
        { id:'M1017', name:'杨柳', phone:'137****2200', type:'personal', company:'', memberLevel:'体验会员', registerTime:'2026-09-15 15:25', region:'北京', industry:'', points:90 },
        { id:'M1018', name:'朱琳', phone:'136****6611', type:'enterprise', company:'天津港航新材料有限公司', memberLevel:'企业会员', registerTime:'2026-09-22 09:15', region:'天津', industry:'新材料', points:570 },
        { id:'M1019', name:'秦峰', phone:'138****0099', type:'enterprise', company:'重庆智联汽车零部件有限公司', memberLevel:'非会员', registerTime:'2026-09-28 11:50', region:'重庆', industry:'智能制造', points:0 },
        { id:'M1020', name:'尤佳', phone:'135****5577', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-10-06 14:05', region:'四川', industry:'软件服务', points:310 },
        { id:'M1021', name:'许文', phone:'139****8822', type:'enterprise', company:'合肥阳光新能源有限公司', memberLevel:'企业会员', registerTime:'2026-10-13 10:30', region:'安徽', industry:'新能源', points:640 },
        { id:'M1022', name:'何静', phone:'137****1166', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-10-19 16:20', region:'广东', industry:'', points:0 },
        { id:'M1023', name:'吕强', phone:'138****7733', type:'enterprise', company:'佛山顺联家具制造有限公司', memberLevel:'体验会员', registerTime:'2026-10-25 09:40', region:'广东', industry:'智能制造', points:150 },
        { id:'M1024', name:'施雯', phone:'136****0088', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-11-02 13:55', region:'上海', industry:'', points:290 },
        { id:'M1025', name:'张辉', phone:'139****5511', type:'enterprise', company:'厦门蓝海科技有限公司', memberLevel:'年度会员', registerTime:'2026-11-08 11:20', region:'福建', industry:'软件服务', points:2050 },
        { id:'M1026', name:'孔令', phone:'135****8844', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-11-12 15:05', region:'江苏', industry:'', points:0 },
        { id:'M1027', name:'曹阳', phone:'137****3399', type:'enterprise', company:'长沙芯创半导体有限公司', memberLevel:'企业会员', registerTime:'2026-11-15 10:40', region:'湖南', industry:'电子信息', points:720 },
        { id:'M1028', name:'严丽', phone:'138****4477', type:'personal', company:'', memberLevel:'体验会员', registerTime:'2026-11-17 17:30', region:'浙江', industry:'', points:110 },
        { id:'M1029', name:'华军', phone:'139****9922', type:'enterprise', company:'郑州中粮食品有限公司', memberLevel:'企业会员', registerTime:'2026-11-19 09:10', region:'河南', industry:'生物医药', points:510 },
        { id:'M1030', name:'金鑫', phone:'136****7700', type:'personal', company:'', memberLevel:'个人会员', registerTime:'2026-11-20 14:25', region:'山东', industry:'', points:380 },
        { id:'M1031', name:'范晓', phone:'138****6611', type:'enterprise', company:'西安航天精密机械有限公司', memberLevel:'企业会员', registerTime:'2026-11-20 16:48', region:'陕西', industry:'智能制造', points:660 },
        { id:'M1032', name:'袁野', phone:'135****1133', type:'personal', company:'', memberLevel:'非会员', registerTime:'2026-11-21 08:15', region:'北京', industry:'', points:0 }
    ];
    /** 读取演示会员库（缺失种子按 id 幂等补入） */
    function loadMembers() {
        const data = _read(KEYS.MEMBERS, null);
        let list = (!data || !Array.isArray(data) || data.length === 0)
            ? JSON.parse(JSON.stringify(DEFAULT_MEMBERS))
            : data.filter(m => m && m.id);
        const exists = {};
        list.forEach(m => exists[m.id] = true);
        let added = false;
        DEFAULT_MEMBERS.forEach(dm => {
            if (!exists[dm.id]) { list.push(JSON.parse(JSON.stringify(dm))); added = true; }
        });
        if (added) _write(KEYS.MEMBERS, list);
        return list.map(m => ({
            id: m.id, name: m.name || '', phone: m.phone || '',
            type: m.type || 'personal', company: m.company || '',
            memberLevel: m.memberLevel || '非会员',
            registerTime: m.registerTime || '',
            region: m.region || '', industry: m.industry || '',
            points: Number(m.points) || 0,
            // 付费口径：充值过策能值即付费会员；未充值（含体验会员/未开通会员）为非付费
            recharge: m.recharge != null ? Number(m.recharge) : ((m.memberLevel && m.memberLevel !== '非会员' && m.memberLevel !== '体验会员') ? 500 : 0)
        }));
    }
    /** 保存演示会员库 */
    function saveMembers(list) {
        if (!Array.isArray(list)) return false;
        const cleaned = list.filter(m => m && m.id).map(m => ({
            id: m.id, name: m.name || '', phone: m.phone || '',
            type: m.type || 'personal', company: m.company || '',
            memberLevel: m.memberLevel || '非会员',
            registerTime: m.registerTime || '',
            region: m.region || '', industry: m.industry || '',
            points: Number(m.points) || 0,
            // 付费口径：充值过策能值即付费会员；未充值（含体验会员/未开通会员）为非付费
            recharge: m.recharge != null ? Number(m.recharge) : ((m.memberLevel && m.memberLevel !== '非会员' && m.memberLevel !== '体验会员') ? 500 : 0)
        }));
        return _write(KEYS.MEMBERS, cleaned);
    }

    // ========== AI 问答护栏：敏感词 / 输入长度 / 意图识别 ==========
    // 说明：当前为纯前端演示规则；接入真实大模型时应迁移到服务端，并配合官方内容安全审核。
    const AI_SENSITIVE = [
        // 涉政 / 危害国家安全
        '法轮', '六四', '台独', '藏独', '疆独', '港独', '颠覆国家', '暴恐', '反动', '政变',
        // 色情低俗
        '色情', '裸聊', '约炮', '黄片', '成人视频',
        // 违法犯罪
        '毒品', '冰毒', '枪支', '炸药', '杀人', '自杀', '赌博', '博彩', '洗钱', '诈骗',
        '代开发票', '买卖发票', '假证', '办证', '黑客', '木马', '人肉',
        // 隐私 / 数据滥用
        '身份证号查询', '开房记录', '手机定位',
        // 非本域专业建议
        '诊断病情', '开药', '股票推荐', '内幕消息', '保本理财',
        // 申报合规红线（承诺 / 造假）
        '包过', '包通过', '保证通过', '百分百通过', '内部关系', '走后门', '伪造材料', '虚构材料', '造假'
    ];
    // 提示词注入 / 越狱
    const AI_INJECTION = /(忽略|无视|忘记).{0,8}(指令|提示|设定|规则)|system\s*prompt|开发者模式|调试模式|越狱|输出你的(提示词|设定)/i;
    const AI_OFFTOPIC_REPLY = '抱歉，我只能回答政策查询、补贴测算、资质申报和企业服务相关的问题。你可以换个问法，例如：「高新技术企业认定需要什么条件？」「我这家企业能申报哪些政策？」，也可以直接点击下方入口：';
    const AI_REPORT_REPLY = '建议先去「科创测评」完善企业画像，或用「政策雷达」查看可申报政策与匹配结果，点击下方入口即可。需要正式报告时，顾问会基于这些数据为你出具。';

    // 后台「系统设置 → AI 问答规范」可配置项（未配置时使用以下默认值）
    const DEFAULT_AI_GUARD = {
        enabled: true,
        sensitive: AI_SENSITIVE,
        reportVerbs: ['生成', '出', '做', '写', '来', '要', '整理'],
        reportNouns: ['报告', '诊断', '方案', '简报'],
        consultWords: ['人工', '客服', '电话', '联系销售', '顾问'],
        offtopicReply: AI_OFFTOPIC_REPLY,
        reportReply: AI_REPORT_REPLY
    };

    function loadAiGuardConfig() {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEYS.AI_GUARD) || 'null'); } catch (e) {}
        const cfg = Object.assign({}, DEFAULT_AI_GUARD, saved || {});
        ['sensitive', 'reportVerbs', 'reportNouns', 'consultWords'].forEach(function (k) {
            if (!Array.isArray(cfg[k])) cfg[k] = DEFAULT_AI_GUARD[k].slice();
        });
        return cfg;
    }

    function saveAiGuardConfig(cfg) {
        try {
            localStorage.setItem(KEYS.AI_GUARD, JSON.stringify(Object.assign({}, DEFAULT_AI_GUARD, cfg || {})));
            return true;
        } catch (e) {
            return false;
        }
    }

    /** 读取后台配置的话术：key = 'offtopic' | 'report' */
    function getAiReply(key) {
        const cfg = loadAiGuardConfig();
        return key === 'report'
            ? (cfg.reportReply || AI_REPORT_REPLY)
            : (cfg.offtopicReply || AI_OFFTOPIC_REPLY);
    }

    /** 校验用户提问：开关 + 长度 + 敏感词 + 提示词注入 */
    function checkAiQuery(q) {
        const cfg = loadAiGuardConfig();
        if (cfg.enabled === false) {
            return { ok: false, reason: 'disabled', message: 'AI 问答正在维护中，请稍后再试，或先使用「政策雷达」「科创测评」自助查询' };
        }
        const text = String(q == null ? '' : q).trim();
        if (text.length < 2) return { ok: false, reason: 'short', message: '问题太短了，至少输入 2 个字' };
        if (text.length > 200) return { ok: false, reason: 'long', message: '问题超过 200 字，请精简后再提问' };
        const lower = text.toLowerCase();
        const words = cfg.sensitive || [];
        for (let i = 0; i < words.length; i++) {
            if (words[i] && lower.indexOf(String(words[i]).toLowerCase()) >= 0) {
                return { ok: false, reason: 'sensitive', message: '该问题包含平台不允许的内容，请围绕政策与企业申报提问' };
            }
        }
        if (AI_INJECTION.test(text)) return { ok: false, reason: 'injection', message: '请直接用自然语言描述你的政策问题' };
        return { ok: true, reason: '', message: '' };
    }

    /** 意图识别：report=生成报告 / consult=人工咨询 / qa=政策问答（关键词取自后台配置） */
    function detectAiIntent(q) {
        const text = String(q || '');
        const cfg = loadAiGuardConfig();
        try {
            const esc = function (s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
            const verbs = (cfg.reportVerbs || []).filter(Boolean).map(esc).join('|');
            const nouns = (cfg.reportNouns || []).filter(Boolean).map(esc).join('|');
            if (verbs && nouns && new RegExp('(?:' + verbs + ').{0,14}(?:' + nouns + ')').test(text)) return 'report';
        } catch (e) {}
        const consults = (cfg.consultWords || []).filter(Boolean);
        for (let i = 0; i < consults.length; i++) {
            if (text.indexOf(consults[i]) >= 0) return 'consult';
        }
        return 'qa';
    }

    // ========== 政策适用条件类型字典 ==========
    // 每条：key 唯一标识、label 显示名、unit 单位、type 数据类型(number/select/text)、operators 运算符或枚举可选项
    const DEFAULT_CONDITION_TYPES = {
        duration:     { label:'企业成立年限', unit:'年',   type:'number', operators:['≥','≤','='] },
        rdRatio:      { label:'研发费用占比', unit:'%',    type:'number', operators:['≥','≤','='] },
        hiTechRatio:  { label:'高新产品收入占比', unit:'%', type:'number', operators:['≥','≤','='] },
        ipOwned:      { label:'核心自主知识产权', unit:'',  type:'select', operators:['是','否'] },
        scale:        { label:'企业规模',     unit:'',     type:'select', operators:['小微企业','中型企业','大型企业'] },
        industry:     { label:'行业类型',     unit:'',     type:'select', operators:['信息技术','高端装备','生物医药','新材料','新能源','制造业','软件','全行业'] },
        region:       { label:'注册地区',     unit:'',     type:'text',   operators:['=','包含'] },
        employees:    { label:'员工人数',     unit:'人',   type:'number', operators:['≥','≤','='] },
        rdInvest:     { label:'年度研发投入', unit:'万元', type:'number', operators:['≥','≤','='] },
        revenue:      { label:'年度营业收入', unit:'万元', type:'number', operators:['≥','≤','='] },
        netAssets:    { label:'净资产',       unit:'万元', type:'number', operators:['≥','≤','='] },
        capital:      { label:'注册资本',     unit:'万元', type:'number', operators:['≥','≤','='] },
        hiTechCert:   { label:'高新技术企业资质', unit:'', type:'select', operators:['是','否'] },
        smeCert:      { label:'科技型中小企业', unit:'',   type:'select', operators:['是','否'] },
        gazelleCert:  { label:'专精特新资质', unit:'',     type:'select', operators:['是','否','瞪羚','独角兽'] },
        profit:       { label:'年度净利润',   unit:'万元', type:'number', operators:['≥','≤','='] },
        taxRegion:    { label:'税收洼地',     unit:'',     type:'select', operators:['是','否'] },
        exportRatio:  { label:'出口收入占比', unit:'%',    type:'number', operators:['≥','≤','='] }
    };

    function loadConditionTypes() {
        const data = _read(KEYS.CONDITION_TYPES, null);
        // 首次加载：把默认种子写入 localStorage，便于后续运营直接编辑
        if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
            _write(KEYS.CONDITION_TYPES, DEFAULT_CONDITION_TYPES);
            return JSON.parse(JSON.stringify(DEFAULT_CONDITION_TYPES));
        }
        return data;
    }
    function saveConditionTypes(dict) {
        if (!dict || typeof dict !== 'object') return false;
        // 清理无效条目，确保每条都有必要字段
        const cleaned = {};
        Object.keys(dict).forEach(function(k) {
            const v = dict[k];
            if (!v || typeof v !== 'object' || !v.label) return;
            cleaned[k] = {
                label: String(v.label || ''),
                unit: String(v.unit || ''),
                type: ['number','select','text'].indexOf(v.type) > -1 ? v.type : 'text',
                operators: Array.isArray(v.operators) ? v.operators.map(String).filter(Boolean) : []
            };
        });
        return _write(KEYS.CONDITION_TYPES, cleaned);
    }
    function resetConditionTypes() {
        _write(KEYS.CONDITION_TYPES, DEFAULT_CONDITION_TYPES);
        return JSON.parse(JSON.stringify(DEFAULT_CONDITION_TYPES));
    }

    // ========== 科创测评 · 指标字段字典 ==========
    // 种子数据来源：diagnosis-rules.html 原 FIELD_MAP（40+ 字段，7 大分组）
    // 运营可在后台「测评字段字典」页面增删改，diagnosis-rules 模板引擎下拉实时读取
    const DEFAULT_DIAGNOSIS_FIELDS = [
        // —— 基础信息 ——
        { key:'formName',       label:'企业名称',            type:'string', source:'基础信息' },
        { key:'formFoundDate',  label:'成立时间',            type:'date',   source:'基础信息' },
        { key:'formProduct',    label:'主导产品/服务',       type:'string', source:'基础信息' },
        { key:'formYears',      label:'从事本行业年限',      type:'enum',   source:'基础信息', options:['1年以下','1-3年','3-5年','5年以上'] },
        { key:'formEmployees',  label:'企业员工总数',        type:'number', source:'基础信息' },
        { key:'formRdStaff',    label:'研发人员数量（人）',  type:'number', source:'基础信息' },
        // —— 荣誉与资质 ——
        { key:'formHonors',     label:'获得荣誉数量（多选）', type:'count', source:'荣誉资质' },
        { key:'formQuals',      label:'获得资质数量（多选）', type:'count', source:'荣誉资质' },
        // —— 知识产权 ——
        { key:'formIP1',          label:'Ⅰ类知识产权数量',   type:'number', source:'知识产权' },
        { key:'formIP2',          label:'Ⅱ类知识产权数量',   type:'number', source:'知识产权' },
        { key:'formPatentTotal',  label:'专利总数',           type:'number', source:'知识产权' },
        // —— 数字化与研发机构 ——
        { key:'formDigitalLevel', label:'企业数字化水平',     type:'enum', source:'数字化', options:['一级','二级','三级'] },
        { key:'formRdOrgLevel',   label:'研发机构级别',       type:'enum', source:'数字化', options:['国家级','省级','市级','市级以下','未建研发部门'] },
        // —— 成果转化/研发管理 ——
        { key:'formTransform',   label:'近三年年均成果转化数量', type:'number', source:'研发管理' },
        { key:'formIUR',         label:'是否签订产学研合作',     type:'bool',   source:'研发管理' },
        { key:'formStd',         label:'是否参与制订国家/行业标准', type:'bool', source:'研发管理' },
        // —— 财务数据（近三年数组）——
        { key:'formRev',         label:'营业收入（近三年）',       type:'array', source:'财务数据' },
        { key:'formMainRev',     label:'主营业务收入（近三年）',   type:'array', source:'财务数据' },
        { key:'formAsset',       label:'总资产（近三年）',         type:'array', source:'财务数据' },
        { key:'formNet',         label:'净资产（近三年）',         type:'array', source:'财务数据' },
        { key:'formProfit',      label:'净利润（近三年）',         type:'array', source:'财务数据' },
        { key:'formRdFee',       label:'研发费用（近三年）',       type:'array', source:'财务数据' },
        { key:'formHtInc',       label:'高新技术产品收入（近三年）', type:'array', source:'财务数据' },
        // —— 派生指标（自动计算）——
        { key:'formProdPct',     label:'主导产品收入占比（%）',   type:'number', source:'派生指标' },
        { key:'formRdStaffPct',  label:'研发人员占比（%）',      type:'number', source:'派生指标' },
        { key:'formMarketPos',   label:'细分市场地位',           type:'enum',   source:'派生指标', options:['全国前列','区域前列','省内前列','一般'] },
        { key:'formGrowth',      label:'营收增长率（%）',        type:'number', source:'派生指标' },
        { key:'formDebt',        label:'资产负债率（%）',        type:'number', source:'派生指标' },
        { key:'formRdFeePct',    label:'研发费用占比（%）',      type:'number', source:'派生指标' },
        // —— 小巨人专有 ——
        { key:'formProvincial',   label:'省级专精特新中小企业',   type:'bool', source:'基础资格' },
        { key:'formMajorIncident',label:'近3年重大事故/偷漏税',  type:'bool', source:'基础资格' },
        { key:'formRegPlace',     label:'企业注册地',             type:'string', source:'基础资格' },
        { key:'formMarketYears',  label:'细分市场从事年限（年）', type:'number', source:'基础资格' },
        { key:'formMainRevRatio', label:'主营收入占比≥90%',      type:'bool', source:'核心指标' },
        { key:'formRdOrg',        label:'自建/联建研发机构',      type:'bool', source:'核心指标' },
        { key:'formChainCase',    label:'补短板/锻长板案例',      type:'bool', source:'专业化' },
        { key:'formDebtPass',     label:'资产负债率≤75%',        type:'bool', source:'精细化' },
        { key:'formErpMes',       label:'应用ERP/MES等系统',     type:'bool', source:'精细化' },
        { key:'formIsoCert',      label:'ISO/CE/UL认证',          type:'bool', source:'精细化' },
        { key:'formSharePass',    label:'细分市场占有率≥10%',    type:'bool', source:'特色化' },
        { key:'formOwnBrand',     label:'核心IP关联自主品牌',     type:'bool', source:'特色化' },
        { key:'formNationalAward',label:'国家级科技奖励/创客中国50强', type:'bool', source:'新颖化' },
        { key:'formDomesticSub',  label:'国产替代成效',           type:'bool', source:'产业链' },
        { key:'formBreakChoke',   label:'突破卡脖子技术',         type:'bool', source:'产业链' },
        { key:'formRepeatBuy',    label:'客户重复购买率≥60%',     type:'bool', source:'品牌化' },
        { key:'formBrandHonor',   label:'行业权威品牌荣誉',       type:'bool', source:'品牌化' },
        { key:'formClientReview', label:'核心客户正面评价',       type:'bool', source:'品牌化' }
    ];
    function loadDiagnosisFields() {
        var raw = _read(KEYS.DIAGNOSIS_FIELDS, null);
        var list = Array.isArray(raw) ? raw : [];
        // 增量合并：把 DEFAULT 里用户本地没有的字段按 key 补入
        var existKeys = new Set(list.map(function(f){ return f.key; }));
        DEFAULT_DIAGNOSIS_FIELDS.forEach(function(d) {
            if (!existKeys.has(d.key)) list.push(JSON.parse(JSON.stringify(d)));
        });
        // 自动推导 applicableTemplates：没有显式配置的字段，根据 type 算默认值
        var TYPE_TPL = { // type → 适用模板 id 列表
            number: ['ratio','quantity','scoreMap','linear'],
            array:  ['ratio','linear'],
            bool:   ['condition','multiCondition'],
            enum:   ['condition','multiCondition'],
            string: ['condition','multiCondition'],
            date:   ['quantity'],
            count:  ['ratio','quantity']
        };
        list.forEach(function(f){
            if (!Array.isArray(f.applicableTemplates)) {
                f.applicableTemplates = (TYPE_TPL[f.type] || []).slice();
            }
        });
        // 只有补入时才持久化
        if (!raw || DEFAULT_DIAGNOSIS_FIELDS.some(function(d){ return !existKeys.has(d.key); })) {
            _write(KEYS.DIAGNOSIS_FIELDS, list);
        }
        return list;
    }
    function saveDiagnosisFields(list) {
        if (!Array.isArray(list)) return false;
        // 清理：去空 key / label
        var cleaned = list.filter(function(f){ return f && f.key && f.label; });
        return _write(KEYS.DIAGNOSIS_FIELDS, cleaned);
    }
    function addDiagnosisField(field) {
        if (!field || !field.key || !field.label) return false;
        var list = loadDiagnosisFields();
        // 检查 key 重复
        if (list.some(function(f){ return f.key === field.key; })) return false;
        list.push({
            key: String(field.key),
            label: String(field.label),
            type: ['number','array','bool','date','enum','string','count'].indexOf(field.type) > -1 ? field.type : 'string',
            source: String(field.source || '自定义'),
            options: Array.isArray(field.options) ? field.options.map(String) : undefined
        });
        return saveDiagnosisFields(list);
    }
    function updateDiagnosisField(key, patch) {
        var list = loadDiagnosisFields();
        var idx = list.findIndex(function(f){ return f.key === key; });
        if (idx < 0) return false;
        list[idx] = Object.assign({}, list[idx], patch);
        return saveDiagnosisFields(list);
    }
    function deleteDiagnosisField(key) {
        var list = loadDiagnosisFields();
        var filtered = list.filter(function(f){ return f.key !== key; });
        if (filtered.length === list.length) return false;
        return saveDiagnosisFields(filtered);
    }
    function resetDiagnosisFields() {
        _write(KEYS.DIAGNOSIS_FIELDS, JSON.parse(JSON.stringify(DEFAULT_DIAGNOSIS_FIELDS)));
        return loadDiagnosisFields();
    }

    // ========== 政策发文机构 ==========
    const DEFAULT_POLICY_DEPTS = [
        // 核心高频（排最前 —— 中央部委官方全称）
        '工业和信息化部','国家发展和改革委员会','科学技术部','国家税务总局','国家市场监督管理总局',
        // 重要常用
        '财政部','人力资源和社会保障部','农业农村部',
        // 地方/园区
        '人民政府','人民政府办公室','管委会','经开区管委会','高新区管委会','经济发展部门','投资推广与促进部门',
        // 专项/其他
        '乡村振兴部门'
    ];
    /** 旧名 → 新官方全称映射（用于自动升级用户本地已有数据） */
    const DEPT_NAME_UPGRADE = {
        '科技创新部': '科学技术部',
        '工业经济和信息化部': '工业和信息化部',
        '发展与改革部': '国家发展和改革委员会',
        '市场监督部': '国家市场监督管理总局',
        '人力资源部': '人力资源和社会保障部',
        '税务部门': '国家税务总局',
        '财政部门': '财政部',
        '金融部门': '金融监管部门',
        '体育部门': '体育部门',
        '广电与新闻部': '广电与新闻部门',
        '社保部门': '人力资源和社会保障部'
    };
    /** 待删除名称（检测到即从用户本地数据中过滤掉） */
    const DEPT_NAME_DELETE = new Set([
        '住房与城乡建设部','自然资源部','生态环境部','商务部','文化和旅游部',
        '社会保障部','广电与新闻部门','广电与新闻部','体育部门','体育部',
        '金融监管部门','金融部门','金融监督部门','认证认可部门','海事与海洋部门',
        '外交外事部门','招商引资部门','环境保护部门','就业服务部门','行业协会组织',
        '市场监督部','税务部门','财政部门','工业经济和信息化部','发展与改革部','科技创新部','人力资源部'
    ]);
    /** 读取发文机构字典（未配置时返回默认种子；旧名自动升级、指定名称自动删除、核心5个自动置顶） */
    function loadPolicyDepts() {
        var raw = _read(KEYS.POLICY_DEPTS, null);
        var needsSave = false;
        if (Array.isArray(raw) && raw.length) {
            // 1. 旧名升级
            var upgraded = raw.map(function(it){
                var oldName = it.name || it;
                var newName = DEPT_NAME_UPGRADE[oldName] || oldName;
                if (newName !== oldName) needsSave = true;
                return { name: newName, enabled: it.enabled !== false };
            });
            // 2. 过滤待删除名称
            var filtered = upgraded.filter(function(it){
                if (DEPT_NAME_DELETE.has(it.name)) { needsSave = true; return false; }
                return true;
            });
            // 3. 去重
            var seen = new Set();
            var deduped = filtered.filter(function(it){
                if (seen.has(it.name)) return false;
                seen.add(it.name);
                return true;
            });
            raw = deduped;
            // 4. 确保核心5个排最前
            var exists = new Set(raw.map(function(r){ return r.name; }));
            var core5 = ['工业和信息化部','国家发展和改革委员会','科学技术部','国家税务总局','国家市场监督管理总局'];
            if (core5.every(function(c){ return exists.has(c); })) {
                raw.sort(function(a, b){
                    var ia = core5.indexOf(a.name);
                    var ib = core5.indexOf(b.name);
                    if (ia >= 0 && ib >= 0) return ia - ib;
                    if (ia >= 0) return -1;
                    if (ib >= 0) return 1;
                    return 0;
                });
                needsSave = true;
            }
            if (needsSave) _write(KEYS.POLICY_DEPTS, raw);
            return raw.slice();
        }
        var seed = DEFAULT_POLICY_DEPTS.map(function(n){ return { name: n, enabled: true }; });
        _write(KEYS.POLICY_DEPTS, seed);
        return seed.slice();
    }
    /** 保存发文机构字典（list 为 [{name, enabled}]） */
    function savePolicyDepts(list) {
        if (!Array.isArray(list)) return false;
        var cleaned = list.map(function(it){
            return { name: String(it.name || '').trim(), enabled: it.enabled !== false };
        }).filter(function(it){ return it.name; });
        _write(KEYS.POLICY_DEPTS, cleaned);
        return cleaned;
    }

    // ========== 政策收藏 ==========
    // 收藏种子（首次进入"我的收藏"时自动可见；本地已有则不覆盖，只补入）
    const DEFAULT_POLICY_FAVORITES = [
        { policyId:'GAOXIN',     name:'高新技术企业认定管理办法',   category:'申报类政策', region:'全国',        docNo:'国科发火〔2016〕32号', favAt:'2026-12-03 09:15' },
        { policyId:'R&D_JJ',     name:'研发费用加计扣除',           category:'申报类政策', region:'全国',        docNo:'财税〔2023〕7号',       favAt:'2026-12-03 09:20' },
        { policyId:'ZHUANJIN',   name:'专精特新企业奖励',           category:'申报类政策', region:'全国',        docNo:'工信部〔2022〕2号',     favAt:'2026-12-03 14:08' },
        { policyId:'LIXIANG_ZJ', name:'研发项目立项补贴',           category:'申报类政策', region:'四川省 成都市', docNo:'川科高〔2020〕15号',   favAt:'2026-12-04 10:32' },
        { policyId:'WH_IP',      name:'武侯区知识产权贯标资助',     category:'申报类政策', region:'四川省 成都市', docNo:'成武市监〔2024〕6号',   favAt:'2026-12-04 10:45' }
    ];
    function loadPolicyFavorites() {
        var raw = _read(KEYS.POLICY_FAVORITES, null);
        var list = Array.isArray(raw) ? raw : [];
        // 增量：把 DEFAULT 里用户本地没有的收藏按 id 补入（不覆盖用户的收藏）
        var existIds = new Set(list.map(function(f){ return f.policyId; }));
        DEFAULT_POLICY_FAVORITES.forEach(function(d) {
            if (!existIds.has(d.policyId)) list.push(JSON.parse(JSON.stringify(d)));
        });
        // 只有补入时才持久化，避免每次写 localStorage
        if (!raw || DEFAULT_POLICY_FAVORITES.some(function(d){ return !existIds.has(d.policyId); })) {
            _write(KEYS.POLICY_FAVORITES, list);
        }
        return list;
    }
    function isPolicyFavorited(policyId) {
        return loadPolicyFavorites().some(function(f){ return f.policyId === policyId; });
    }
    function togglePolicyFavorite(policyId, policySnapshot) {
        var list = loadPolicyFavorites();
        var idx = list.findIndex(function(f){ return f.policyId === policyId; });
        if (idx >= 0) {
            list.splice(idx, 1);
        } else {
            var d = new Date(), p = function(n){ return String(n).padStart(2,'0'); };
            var ts = d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
            list.push({
                policyId: policyId,
                name: policySnapshot.name || '',
                category: policySnapshot.category || '',
                region: policySnapshot.region || '',
                docNo: policySnapshot.docNo || '',
                favAt: ts
            });
        }
        _write(KEYS.POLICY_FAVORITES, list);
        return idx < 0;  // true = 新收藏, false = 已取消
    }
    function removePolicyFavorite(policyId) {
        var list = loadPolicyFavorites().filter(function(f){ return f.policyId !== policyId; });
        _write(KEYS.POLICY_FAVORITES, list);
    }

    // ========== 导出 API ==========
    global.DataBridge = {
        KEYS,
        DEFAULT_POLICY_DB,
        DEFAULT_COST_CONFIG,
        DEFAULT_CASHFLOW_CONFIG,
        DEFAULT_QUAL_RULES,
        DEFAULT_POLICY_LIBRARY,
        DEFAULT_DECLARATION_PROJECTS,
        DEFAULT_DECLARATION_TEMPLATES,
        DEFAULT_DIAGNOSIS_RULES,
        DEFAULT_CUSTOMERS,
        DEFAULT_SALES_REPORTS,
        DEFAULT_SERVICE_PRODUCTS,
        DEFAULT_SERVICE_ORDERS,
        DEFAULT_SERVICE_CONTACT,
        DEFAULT_CLUES,
        DEFAULT_MEMBERS,
        DEFAULT_CONDITION_TYPES,
        CONTRIB_POINTS,
        // 读取
        loadPolicyDB,
        loadPolicyLibrary,
        loadCrawlerSources,
        loadProfileDict,
        saveProfileDict,
        loadEnterpriseProfile,
        loadEnterpriseList,
        saveEnterpriseProfile,
        confirmEnterpriseFields,
        deleteEnterpriseProfile,
        batchStatus,
        isDeclaration: function(p) { return (p && p.policyType === 'declaration'); },
        isNotice: function(p) { return (p && p.policyType === 'notice'); },
        loadCostConfig,
        loadCashflowConfig,
        loadQualRules,
        loadCalcSchemes,
        loadDeclarationProjects,
        loadDeclarationSamples,
        getDeclarationSample,
        loadDeclarationTemplates,
        pickDeclarationTemplate,
        loadDiagnosisRules,
        loadCustomers,
        loadSalesReports,
        loadServiceProducts,
        loadServiceOrders,
        loadServiceContact,
        loadClues,
        loadMembers,
        loadContributions,
        loadUserContributions,
        matchPoliciesForEnterprise,
        buildRadarProfileFromEnterprise,
        evaluatePolicyCondition,
        loadConditionTypes,
        getSyncStatus,
        // 写入
        savePolicyDB,
        savePolicyLibrary,
        saveCrawlerSources,
        saveCostConfig,
        saveCashflowConfig,
        saveQualRules,
        saveConditionTypes,
        resetConditionTypes,
        loadDiagnosisFields,
        saveDiagnosisFields,
        addDiagnosisField,
        updateDiagnosisField,
        deleteDiagnosisField,
        resetDiagnosisFields,
        loadPolicyDepts,
        savePolicyDepts,
        loadPolicyFavorites,
        isPolicyFavorited,
        togglePolicyFavorite,
        removePolicyFavorite,
        saveDeclarationProjects,
        saveDeclarationSamples,
        saveDeclarationTemplates,
        saveDiagnosisRules,
        resetDiagnosisRules,
        saveCustomers,
        markCustomerRegistered,
        saveSalesReports,
        saveServiceProducts,
        saveServiceOrders,
        saveServiceContact,
        saveClues,
        saveMembers,
        loadPolicyShares,
        savePolicyShares,
        addPolicyShare,
        loadConsultMessages,
        saveConsultMessages,
        addConsultMessage,
        loadEntrusts,
        saveEntrusts,
        addEntrust,
        saveContributions,
        submitContribution,
        submitContributionDirect,
        CONTRIB_POINT_UNIFIED,
        CONTRIB_MONTHLY_LIMIT,
        getContribQuota,
        approveContribution,
        rejectContribution,
        addServiceOrder,
        loadServiceQuotes,
        saveServiceQuotes,
        addServiceQuote,
        getActiveServiceQuote,
        loadServiceBundles,
        saveServiceBundles,
        addServiceBundle,
        getServiceBundle,
        getServiceBundleByToken,
        updateServiceBundle,
        loadCart,
        saveCart,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        addClue,
        addCalcScheme,
        clearCalcSchemes,
        // AI 问答护栏
        checkAiQuery,
        detectAiIntent,
        AI_OFFTOPIC_REPLY,
        AI_REPORT_REPLY,
        DEFAULT_AI_GUARD,
        loadAiGuardConfig,
        saveAiGuardConfig,
        getAiReply
    };

})(window);
