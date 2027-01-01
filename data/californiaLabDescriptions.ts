import type { LocalizedText } from "@/types";

/**
 * Directory descriptions for the California G4-G12 labs. Each one says what the
 * student does in the activity that opens first (the topic's `primary` in
 * `data/signatureLabAssignments.ts`), so update both together. K-G3 labs use
 * the play-lab blurbs in `data/kidPlayLabs.ts`. `zhHans` uses mainland terms
 * (数轴, 变量), so it is not a character conversion of `zh`.
 */
export const californiaLabDescriptions: Partial<Record<string, Required<LocalizedText>>> = {
  "us-ca-math-p4-4-g-lines-shapes": {
    en: "Draw points, lines, rays, and segments, then build parallel lines, square corners, and sharp or wide angles.",
    zh: "畫出點、直線、射線和線段，再作平行線、直角、銳角和鈍角。",
    zhHans: "画出点、直线、射线和线段，再作平行线、直角、锐角和钝角。"
  },
  "us-ca-math-p4-4-md-conversion-angles": {
    en: "Measure one length in two units and see why smaller units need a bigger count.",
    zh: "用兩種單位量度同一長度，看看為甚麼單位越小，數目越大。",
    zhHans: "用两种单位测量同一长度，看看为什么单位越小，数目越大。"
  },
  "us-ca-math-p4-4-nbt-multi-digit": {
    en: "Compare large numbers digit by digit from the left and decide which is greater.",
    zh: "從左邊起逐位比較大數，判斷哪一個較大。",
    zhHans: "从左边起逐位比较大数，判断哪一个较大。"
  },
  "us-ca-math-p4-4-nf-fraction-decimal": {
    en: "Find different names for the same fraction and test whether two fractions are equal.",
    zh: "找出同一分數的不同寫法，並檢驗兩個分數是否相等。",
    zhHans: "找出同一分数的不同写法，并检验两个分数是否相等。"
  },
  "us-ca-math-p4-4-oa-factors-patterns": {
    en: "Build rectangles to find every factor pair, then sort numbers into prime and composite.",
    zh: "砌長方形找出所有因數對，再分辨質數和合數。",
    zhHans: "拼长方形找出所有因数对，再分辨质数和合数。"
  },
  "us-ca-math-p5-5-g-coordinate-shapes": {
    en: "Use two numbers to give any point an address on the coordinate plane.",
    zh: "用兩個數為坐標平面上的任何一點標出位置。",
    zhHans: "用两个数为坐标平面上的任何一点标出位置。"
  },
  "us-ca-math-p5-5-md-volume-data": {
    en: "Fill a box with unit cubes, layer by layer, to see where length × width × height comes from.",
    zh: "用單位立方體逐層填滿盒子，看看長 × 闊 × 高從何而來。",
    zhHans: "用单位立方体逐层填满盒子，看看长 × 宽 × 高从何而来。"
  },
  "us-ca-math-p5-5-nbt-decimals": {
    en: "Split a whole into tenths and hundredths, then build and compare decimals.",
    zh: "把一個整體分成十分之一和百分之一，再組成和比較小數。",
    zhHans: "把一个整体分成十分之一和百分之一，再组成和比较小数。"
  },
  "us-ca-math-p5-5-nf-operations": {
    en: "Cut fractions into same-size pieces so you can add and subtract them.",
    zh: "把分數切成同樣大小的份，再進行加減。",
    zhHans: "把分数切成同样大小的份，再进行加减。"
  },
  "us-ca-math-p5-5-oa-expressions-patterns": {
    en: "See how parentheses and the order of operations change the value of an expression.",
    zh: "看看括號和運算次序怎樣改變算式的值。",
    zhHans: "看看括号和运算次序怎样改变算式的值。"
  },
  "us-ca-math-p6-chapter-01": {
    en: "Mix two amounts, scale the batch up, and find equivalent ratios and the unit rate.",
    zh: "混合兩種分量並按比例增加，找出等比和單位率。",
    zhHans: "混合两种分量并按比例增加，找出等价比和单位比率。"
  },
  "us-ca-math-p6-chapter-02": {
    en: "Cut the number line into equal pieces to place fractions, decimals, and negative numbers.",
    zh: "把數線分成相等的份，標出分數、小數和負數的位置。",
    zhHans: "把数轴分成相等的份，标出分数、小数和负数的位置。"
  },
  "us-ca-math-p6-chapter-03": {
    en: "Change the value of a variable and watch what happens to the expression it belongs to.",
    zh: "改變變數的值，觀察整個代數式怎樣隨之改變。",
    zhHans: "改变变量的值，观察整个代数式怎样随之改变。"
  },
  "us-ca-math-p6-chapter-04": {
    en: "Stack unit cubes to find the volume of a box, then explore area and surface area in the other tabs.",
    zh: "堆疊單位立方體求盒子的體積，再到其他分頁探索面積和表面積。",
    zhHans: "堆叠单位立方体求盒子的体积，再到其他标签页探索面积和表面积。"
  },
  "us-ca-math-p6-chapter-05": {
    en: "Decide which questions need data from many people, and build a statistical question of your own.",
    zh: "判斷哪些問題需要向許多人收集數據，並設計自己的統計問題。",
    zhHans: "判断哪些问题需要向许多人收集数据，并设计自己的统计问题。"
  },
  "us-ca-math-s1-chapter-01": {
    en: "Test whether two quantities are proportional by checking y ÷ x and a line through the origin.",
    zh: "檢查 y ÷ x 和通過原點的直線，判斷兩個量是否成正比例。",
    zhHans: "检查 y ÷ x 和通过原点的直线，判断两个量是否成正比例。"
  },
  "us-ca-math-s1-chapter-02": {
    en: "Add and subtract positive and negative numbers as arrows marching along a number line.",
    zh: "把正負數看成數線上的箭頭，進行加法和減法。",
    zhHans: "把正负数看成数轴上的箭头，进行加法和减法。"
  },
  "us-ca-math-s1-chapter-03": {
    en: "Expand a product such as 3(x + 2), then run it backwards to factor.",
    zh: "展開 3(x + 2) 這類乘積，再反過來提取公因式。",
    zhHans: "展开 3(x + 2) 这类乘积，再反过来提取公因式。"
  },
  "us-ca-math-s1-chapter-04": {
    en: "Turn the scale on a blueprint and compare how lengths and areas change.",
    zh: "調整藍圖的比例尺，比較長度和面積怎樣改變。",
    zhHans: "调整蓝图的比例尺，比较长度和面积怎样改变。"
  },
  "us-ca-math-s1-chapter-05": {
    en: "Take samples from a hidden pond and see how well each one estimates the whole.",
    zh: "從看不見的池塘中抽取樣本，看看每次抽樣能否準確估計整體。",
    zhHans: "从看不见的池塘中抽取样本，看看每次抽样能否准确估计整体。"
  },
  "us-ca-math-s2-chapter-01": {
    en: "Keep a scale balanced to solve linear equations, including ones with no solution or endless solutions.",
    zh: "保持天平平衡來解一次方程，包括無解和有無限多個解的情況。",
    zhHans: "保持天平平衡来解一次方程，包括无解和有无限多个解的情况。"
  },
  "us-ca-math-s2-chapter-02": {
    en: "Test the rule that makes a function: each input has exactly one output.",
    zh: "檢驗函數的規則：每個輸入只有一個輸出。",
    zhHans: "检验函数的规则：每个输入只有一个输出。"
  },
  "us-ca-math-s2-chapter-03": {
    en: "Slide, flip, and turn a flag on the grid, and see what every move keeps the same.",
    zh: "在方格上平移、翻轉和旋轉旗子，看看每次移動後有甚麼保持不變。",
    zhHans: "在方格上平移、翻转和旋转旗子，看看每次移动后有什么保持不变。"
  },
  "us-ca-math-s2-chapter-04": {
    en: "Rearrange four triangles inside a square to prove that a² + b² = c².",
    zh: "在正方形內重新排列四個三角形，證明 a² + b² = c²。",
    zhHans: "在正方形内重新排列四个三角形，证明 a² + b² = c²。"
  },
  "us-ca-math-s2-chapter-05": {
    en: "Fit a line to a cloud of points, measure the misses, and use it to predict.",
    zh: "為散佈的點配一條直線，量度誤差，再用它作預測。",
    zhHans: "为散布的点配一条直线，测量误差，再用它进行预测。"
  },
  "us-ca-math-s3-chapter-01": {
    en: "Put known values into real formulas and rearrange them to find the missing quantity.",
    zh: "把已知數值代入實際公式，再變換公式求出未知量。",
    zhHans: "把已知数值代入实际公式，再变换公式求出未知量。"
  },
  "us-ca-math-s3-chapter-02": {
    en: "Decide what counts as a function, then read its domain and range from a graph.",
    zh: "判斷甚麼是函數，再從圖像讀出定義域和值域。",
    zhHans: "判断什么是函数，再从图象读出定义域和值域。"
  },
  "us-ca-math-s3-chapter-03": {
    en: "Adjust the slope and intercept of a line, then switch tabs to shape a parabola.",
    zh: "調整直線的斜率和截距，再切換分頁改變拋物線的形狀。",
    zhHans: "调整直线的斜率和截距，再切换标签页改变抛物线的形状。"
  },
  "us-ca-math-s3-chapter-04": {
    en: "Move and resize a circle on the plane and watch its equation change.",
    zh: "在坐標平面上移動和縮放圓，觀察圓的方程怎樣改變。",
    zhHans: "在坐标平面上移动和缩放圆，观察圆的方程怎样改变。"
  },
  "us-ca-math-s3-chapter-05": {
    en: "Turn a data set into a box plot and use it to describe center, spread, and outliers.",
    zh: "把一組數據製成箱形圖，描述中心、離散程度和離群值。",
    zhHans: "把一组数据制成箱形图，描述中心、离散程度和离群值。"
  },
  "us-ca-math-s4-chapter-01": {
    en: "Prove two figures are congruent by carrying one exactly onto the other.",
    zh: "把一個圖形準確移到另一個圖形上，證明兩者全等。",
    zhHans: "把一个图形准确移到另一个图形上，证明两者全等。"
  },
  "us-ca-math-s4-chapter-02": {
    en: "Enlarge a figure from a center point and see which measurements scale and which stay the same.",
    zh: "從中心點放大圖形，看看哪些量會按比例改變，哪些保持不變。",
    zhHans: "从中心点放大图形，看看哪些量会按比例改变，哪些保持不变。"
  },
  "us-ca-math-s4-chapter-03": {
    en: "Move a point around a circle and compare the angles that share the same arc.",
    zh: "沿圓周移動一點，比較對應同一條弧的角。",
    zhHans: "沿圆周移动一点，比较对应同一条弧的角。"
  },
  "us-ca-math-s4-chapter-04": {
    en: "Complete the square piece by piece to see where the quadratic formula comes from.",
    zh: "逐步配方，看看二次公式從何而來。",
    zhHans: "逐步配方，看看二次公式从何而来。"
  },
  "us-ca-math-s4-chapter-05": {
    en: "Narrow the field to one condition and see whether it changes the probability.",
    zh: "把範圍縮小到符合某個條件的情況，看看概率有沒有改變。",
    zhHans: "把范围缩小到符合某个条件的情况，看看概率有没有改变。"
  },
  "us-ca-math-s5-chapter-01": {
    en: "Run a function backwards, step by step, to build its inverse.",
    zh: "把函數的步驟逐一倒轉，求出它的反函數。",
    zhHans: "把函数的步骤逐一倒转，求出它的反函数。"
  },
  "us-ca-math-s5-chapter-02": {
    en: "Change the starting value and growth factor to model exponential growth and decay.",
    zh: "改變初始值和增長因子，模擬指數增長和衰減。",
    zhHans: "改变初始值和增长因子，模拟指数增长和衰减。"
  },
  "us-ca-math-s5-chapter-03": {
    en: "Wrap an angle around the unit circle and unroll it into a sine wave.",
    zh: "讓角沿單位圓轉動，再把它展開成正弦波。",
    zhHans: "让角沿单位圆转动，再把它展开成正弦波。"
  },
  "us-ca-math-s5-chapter-04": {
    en: "Fit a line to data and use the misses, called residuals, to judge the model.",
    zh: "為數據配一條直線，用殘差判斷模型是否合適。",
    zhHans: "为数据配一条直线，用残差判断模型是否合适。"
  },
  "us-ca-math-s5-chapter-05": {
    en: "Compare small, large, and biased samples to see what you can claim about a population.",
    zh: "比較小樣本、大樣本和有偏差的樣本，看看可以對總體作出甚麼推斷。",
    zhHans: "比较小样本、大样本和有偏差的样本，看看可以对总体作出什么推断。"
  },
  "us-ca-math-s6-chapter-01": {
    en: "Work with formulas whose quantities carry units, and rearrange them to find the one you need.",
    zh: "運用各個量都帶有單位的公式，並變換公式求出所需的量。",
    zhHans: "运用各个量都带有单位的公式，并变换公式求出所需的量。"
  },
  "us-ca-math-s6-chapter-02": {
    en: "Add and multiply polynomials by lining up terms of the same degree.",
    zh: "把同次項對齊，進行多項式的加法和乘法。",
    zhHans: "把同次项对齐，进行多项式的加法和乘法。"
  },
  "us-ca-math-s6-chapter-03": {
    en: "Find the average payoff of a game of chance and adjust it until it is fair.",
    zh: "計算機會遊戲的平均回報，再調整至公平。",
    zhHans: "计算机会游戏的平均回报，再调整至公平。"
  },
  "us-ca-math-s6-chapter-04": {
    en: "Test what makes a function, then compare function families in the other tabs.",
    zh: "檢驗甚麼是函數，再到其他分頁比較不同類型的函數。",
    zhHans: "检验什么是函数，再到其他标签页比较不同类型的函数。"
  },
  "us-ca-math-s6-chapter-05": {
    en: "Build a model from data, measure how far it misses, and use it to forecast.",
    zh: "根據數據建立模型，量度它的誤差，再用它作預測。",
    zhHans: "根据数据建立模型，测量它的误差，再用它进行预测。"
  }
};
