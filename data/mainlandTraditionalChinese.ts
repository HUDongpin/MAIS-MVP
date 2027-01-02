import { traditionalToSimplifiedMap } from "@/lib/i18n";

/**
 * Simplified -> Traditional Chinese (Hong Kong forms) for the Mainland question banks.
 *
 * traditionalToSimplifiedMap is many-to-one (別/彆 -> 别, 面/麵/麪 -> 面), so it cannot simply be
 * inverted: whichever entry came last used to win, which served 正麪, 坐標係, 分彆 and 併指出.
 * A character whose Traditional form depends on the word needs a decision here:
 *
 *   1. wordRules  - the word settles it (關係 but 坐標系; 合併 but 並且)
 *   2. characterDefaults - what to use when no word rule applies
 *
 * Only characters with exactly one Traditional form fall through to the inverted map.
 * mainlandServedBankWording.test.ts fails if an ambiguous character has no entry here.
 */
export const characterDefaults: Readonly<Record<string, string>> = {
  // The Simplified and Traditional forms are the same unless a word rule says otherwise.
  布: "布", 干: "干", 系: "系", 周: "周", 制: "制", 注: "注", 杆: "杆", 杯: "杯", 游: "游", 只: "只",
  斗: "斗", 凶: "凶", 台: "台", 卜: "卜", 姜: "姜", 丑: "丑", 表: "表", 板: "板", 胡: "胡", 郁: "郁",
  面: "面", 岳: "岳", 卷: "卷", 梁: "梁", 沈: "沈", 御: "御", 唇: "唇", 蔑: "蔑", 核: "核", 辟: "辟",
  刮: "刮", 恤: "恤", 昆: "昆", 岩: "岩", 污: "污", 吁: "吁", 狸: "狸", 扎: "扎", 志: "志",
  // The Traditional form differs unless a word rule says otherwise.
  占: "佔", 价: "價", 别: "別", 团: "團", 涂: "塗", 奖: "獎", 几: "幾", 广: "廣", 汇: "匯", 复: "複",
  征: "徵", 挂: "掛", 采: "採", 据: "據", 于: "於", 历: "歷", 极: "極", 冲: "衝", 泄: "洩", 准: "準",
  发: "發", 尽: "盡", 确: "確", 范: "範", 签: "簽", 咨: "諮", 迹: "跡", 适: "適", 余: "餘", 松: "鬆",
  党: "黨", 里: "裡", 并: "並", 划: "劃", 后: "後", 万: "萬", 荐: "薦", 舍: "捨", 种: "種", 叶: "葉",
  苹: "蘋", 云: "雲", 杰: "傑", 佣: "傭", 胜: "勝", 尸: "屍", 朴: "樸", 脏: "髒", 虫: "蟲", 蜡: "蠟",
  赞: "讚", 丰: "豐", 铺: "鋪", 愿: "願", 亘: "亙", 碱: "鹼", 柜: "櫃", 涌: "湧", 帘: "簾", 腊: "臘",
  夸: "誇", 喂: "餵", 咸: "鹹", 棱: "稜", 蝎: "蠍",
  // Absent from traditionalToSimplifiedMap, so the inverted map left them Simplified.
  厂: "廠", 筑: "築", 杠: "槓", 淀: "澱", 脚: "腳", 践: "踐", 织: "織", 虽: "雖", 兴: "興", 烛: "燭",
  烧: "燒", 净: "淨", 缓: "緩", 缴: "繳", 悬: "懸", 栋: "棟", 捞: "撈", 伦: "倫", 颠: "顛", 诵: "誦",
  卧: "臥", 丢: "丟", 军: "軍", 拨: "撥", 艳: "艷", 烦: "煩", 荧: "熒", 诀: "訣", 钓: "釣", 顿: "頓",
  仓: "倉", 亿: "億", 顷: "頃", 凯: "凱", 浓: "濃", 锈: "鏽", 枫: "楓", 栖: "棲", 纹: "紋", 饺: "餃",
  拧: "擰", 凉: "涼", 违: "違", 萝: "蘿", 渔: "漁", 笼: "籠", 纠: "糾", 铜: "銅", 圣: "聖", 韦: "韋"
};

/**
 * [Simplified pattern, Traditional text]. A pattern is a literal word, with lookarounds only where
 * two words share the characters (秒表 the stopwatch, but "用秒表示"). Matches are never re-converted.
 */
const wordRules: ReadonlyArray<readonly [string, string]> = [
  // House style: both spellings of "graph" read 圖像.
  ["图象", "圖像"],

  ["关系", "關係"], ["系数", "係數"], ["联系", "聯繫"], ["维系", "維繫"],
  ["合并", "合併"], ["归并", "歸併"], ["兼并", "兼併"], ["吞并", "吞併"], ["并入(?!选)", "併入"], ["并购", "併購"],

  ["面包(?![含围括])", "麵包"], ["(?<!表)面粉(?!刷)", "麵粉"], ["面条(?!件)", "麵條"], ["面食", "麵食"],
  ["面团", "麵團"], ["拉面", "拉麵"], ["面馆", "麵館"], ["方便面", "方便麵"],

  ["恢复", "恢復"], ["修复", "修復"], ["复原", "復原"], ["复兴", "復興"], ["康复", "康復"], ["往复", "往復"],
  ["复活", "復活"], ["反复", "反覆"], ["回复", "回覆"], ["答复", "答覆"], ["复核", "覆核"], ["复查", "覆查"],

  ["分布", "分佈"], ["排布", "排佈"], ["公布", "公佈"], ["发布", "發佈"], ["宣布", "宣佈"], ["遍布", "遍佈"],
  ["散布", "散佈"], ["布局", "佈局"], ["布置", "佈置"],

  ["尽可能", "儘可能"], ["尽量", "儘量"], ["尽管", "儘管"], ["尽快", "儘快"], ["尽早", "儘早"],
  ["标签", "標籤"], ["抽签", "抽籤"], ["书签", "書籤"], ["牙签", "牙籤"], ["竹签", "竹籤"], ["签筒", "籤筒"],
  ["汇总", "彙總"], ["词汇", "詞彙"], ["汇编", "彙編"], ["汇集", "彙集"],

  // 限制/控制 come first so that "限制作用" is not read as 制作.
  ["限制", "限制"], ["控制", "控制"], ["复制", "複製"], ["绘制", "繪製"], ["制作", "製作"], ["制造", "製造"],
  ["制成", "製成"], ["制品", "製品"], ["制图", "製圖"], ["研制", "研製"], ["自制", "自製"], ["配制", "配製"],
  ["缝制", "縫製"], ["印制", "印製"], ["编制", "編製"],

  // 若干 comes first so that "若干线段" is not read as 干线.
  ["若干", "若干"], ["干部", "幹部"], ["树干", "樹幹"], ["题干", "題幹"], ["主干", "主幹"], ["骨干", "骨幹"],
  ["枝干", "枝幹"], ["能干(?![扰涉预])", "能幹"], ["干活", "幹活"], ["干劲", "幹勁"], ["干线", "幹線"],
  ["干什么", "幹什麼"], ["干燥", "乾燥"], ["干净", "乾淨"], ["饼干", "餅乾"], ["晒干", "曬乾"], ["晾干", "晾乾"],
  ["擦干", "擦乾"], ["烘干", "烘乾"], ["风干", "風乾"], ["吹干", "吹乾"], ["葡萄干", "葡萄乾"], ["干旱", "乾旱"],
  ["干粮", "乾糧"], ["干草", "乾草"], ["干果", "乾果"], ["干冰", "乾冰"], ["干电池", "乾電池"],

  ["公里", "公里"], ["海里", "海里"], ["英里", "英里"], ["千里", "千里"], ["万里", "萬里"], ["里程", "里程"],
  ["皇后", "皇后"], ["王后", "王后"], ["太后", "太后"], ["茶几", "茶几"], ["拮据", "拮据"], ["占卜", "占卜"],

  // 计划/规划 come first so that "计划算" is not read as 划算.
  ["计划", "計劃"], ["规划", "規劃"], ["划算", "划算"], ["划船", "划船"], ["划龙舟", "划龍舟"], ["划水", "划水"],
  ["划艇", "划艇"],

  ["批准", "批准"], ["准许", "准許"], ["准予", "准予"], ["获准", "獲准"], ["不准(?!确)", "不准"],
  ["宿舍", "宿舍"], ["校舍", "校舍"], ["房舍", "房舍"], ["农舍", "農舍"], ["旅舍", "旅舍"],
  ["长征", "長征"], ["出征", "出征"], ["征服", "征服"], ["征程", "征程"], ["征途", "征途"],
  ["日历(?![时经])", "日曆"], ["月历(?![时经])", "月曆"], ["年历(?![时经史])", "年曆"], ["挂历", "掛曆"],
  ["台历", "枱曆"], ["农历", "農曆"], ["阳历", "陽曆"], ["阴历", "陰曆"], ["公历", "公曆"],
  ["冲水", "沖水"], ["冲洗", "沖洗"], ["冲刷", "沖刷"], ["冲泡", "沖泡"], ["冲淡", "沖淡"], ["冲茶", "沖茶"],
  ["头发(?![生现])", "頭髮"], ["(?<![整处])理发", "理髮"], ["毛发", "毛髮"],
  ["风采", "風采"], ["神采", "神采"], ["精采", "精采"],
  ["松树", "松樹"], ["松鼠", "松鼠"], ["松果", "松果"], ["松柏", "松柏"], ["松木", "松木"], ["松江", "松江"],
  ["佣金", "佣金"],

  ["手表(?![示达明现])", "手錶"], ["(?<![分秒])钟表(?![示达明现])", "鐘錶"], ["秒表(?![示达明现])", "秒錶"],
  ["电子表(?![格示达明现])", "電子錶"], ["电表(?![示达明现])", "電錶"], ["水表(?![面示达明现])", "水錶"],

  ["游戏", "遊戲"], ["游客", "遊客"], ["旅游", "旅遊"], ["春游", "春遊"], ["秋游", "秋遊"], ["游玩", "遊玩"],
  ["郊游", "郊遊"], ["游乐", "遊樂"], ["导游", "導遊"], ["游览", "遊覽"], ["游园", "遊園"], ["游行", "遊行"],

  ["杠杆", "槓桿"], ["笔杆", "筆桿"], ["秤杆", "秤桿"],
  ["卷起", "捲起"], ["卷成", "捲成"], ["卷尺", "捲尺"], ["卷筒", "捲筒"],
  ["备注", "備註"], ["注明", "註明"], ["注释", "註釋"], ["标注", "標註"], ["附注", "附註"], ["注册", "註冊"],
  ["标志", "標誌"], ["杂志", "雜誌"], ["日志", "日誌"],
  ["心脏", "心臟"], ["内脏", "內臟"], ["肝脏", "肝臟"], ["肾脏", "腎臟"],
  ["赞成", "贊成"], ["赞同", "贊同"], ["赞助", "贊助"],
  ["战斗", "戰鬥"], ["奋斗", "奮鬥"], ["斗争", "鬥爭"],
  ["台风", "颱風"], ["老板", "老闆"], ["萝卜", "蘿蔔"], ["生姜", "生薑"], ["丑陋", "醜陋"], ["丑小鸭", "醜小鴨"],
  ["胡子", "鬍子"], ["胡须", "鬍鬚"], ["忧郁", "憂鬱"], ["桥梁", "橋樑"], ["横梁", "橫樑"], ["沈阳", "瀋陽"],
  ["防御", "防禦"], ["抵御", "抵禦"], ["开辟", "開闢"], ["呼吁", "呼籲"], ["包扎", "包紮"],
  ["稻谷", "稻穀"], ["谷物", "穀物"], ["五谷", "五穀"],
  ["荡秋千", "盪鞦韆"], ["秋千", "鞦韆"],

  // 只 is a measure word (隻) only when it counts something; "8只出现5次" is the adverb.
  ["(?<=[\\d一二两三四五六七八九十百几每这那多少])只(?=[，。、；？）]|灯泡|狗|猫|鸡|鸭|鹅|兔|羊|牛|鸟|鱼|猴|虫|蚂蚁|蜜蜂|蝴蝶|青蛙|手|脚|鞋|袜|杯|碗|船)", "隻"]
];

const simplifiedToTraditionalMap: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    Object.entries(traditionalToSimplifiedMap).map(([traditional, simplified]) => [simplified, traditional])
  ),
  ...characterDefaults
};

// One pass, leftmost match first and longest rule first at each position.
const sortedWordRules = [...wordRules].sort(
  ([left], [right]) => literalLength(right) - literalLength(left)
);
const wordPattern = new RegExp(sortedWordRules.map(([pattern]) => `(${pattern})`).join("|"), "gu");

function literalLength(pattern: string) {
  return pattern.replace(/\(\?[^)]*\)/g, "").length;
}

function convertCharacters(value: string) {
  return Array.from(value, (char) => simplifiedToTraditionalMap[char] ?? char).join("");
}

export function toTraditionalMainlandText(value: string) {
  let converted = "";
  let position = 0;
  for (const match of value.matchAll(wordPattern)) {
    const ruleIndex = match.slice(1).findIndex((group) => group !== undefined);
    converted += convertCharacters(value.slice(position, match.index)) + sortedWordRules[ruleIndex][1];
    position = match.index + match[0].length;
  }
  return converted + convertCharacters(value.slice(position));
}
