const [faces,models,coords]=[[["深海双翼", "Ocean telemetry", "#081e31", "#61f1de", "#edf9ff", "#a5c4d5", "半透明双翼 · 细线趋势", "Glass rails · line plots", 8], ["曜石仪表", "Obsidian gauges", "#17191e", "#ffbd63", "#fff9ed", "#cdc6b9", "圆弧仪表 · 琥珀刻度", "Arc gauges · amber ticks", 18], ["白瓷精控", "Porcelain lab", "#f7fafc", "#0064ae", "#122337", "#536779", "白底窄栏 · 蓝色游标", "Thin white cards · blue cursor", 12], ["极光战术", "Aurora HUD", "#0b1235", "#8adaff", "#ecf6ff", "#adbfe9", "折角瞄框 · 冰蓝扫描", "Cut corners · ice scanner", 0], ["松墨调度", "Jade dispatch", "#092924", "#9deb92", "#e7fff3", "#a2cbbd", "紧凑表格 · 荧绿色阶", "Dense tables · lime scales", 3], ["钛银图纸", "Titanium plan", "#eeeae1", "#903915", "#2c2724", "#655a53", "细线分格 · 工程编号", "Ruled grid · indexed labels", 0]], [["studio", "拉丝不锈钢", "Brushed steel", "暖白天光 · 银灰护皮 · 青漆管", "White skylight · satin steel · teal enamel", 0.82, 0.32], ["graphite", "枪灰机加工", "Gunmetal", "暖边光 · 喷砂铝 · 橙色涂装", "Warm rim · blasted alloy · orange enamel", 0.77, 0.43], ["garden", "象牙微缩", "Ivory miniature", "漫射日光 · 奶白烤漆 · 草绿管", "Diffuse noon · ivory lacquer · grass green", 0.12, 0.49], ["night", "夜航锌钢", "Dock at night", "冷环境 · 深锌钢 · 发光管线", "Cool fill · galvanized steel · luminous pipes", 0.7, 0.29], ["clay", "砂岩素模", "Sandstone clay", "柔光 · 石膏漫反射 · 陶土流线", "Softbox · plaster · terracotta runs", 0.02, 0.88], ["blueprint", "工程线框", "Blueprint", "蓝底 · 壳体线框 · 实体管路", "Blue ground · wire shells · solid lines", 0.15, 0.55], ["holo", "翡翠透视", "Jade cutaway", "青玻璃壳 · 内部结构 · 透明叠层", "Tinted shells · visible internals · alpha layers", 0.25, 0.17], ["archive", "铜褐纪实", "Aged copper", "暖灰侧光 · 氧化铜 · 暗铜管", "Warm grey fill · patina · dark copper", 0.73, 0.46]], {"000": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "001": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "010": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "011": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "100": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "101": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "110": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "111": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "200": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "201": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "210": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "211": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "300": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "301": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "310": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "311": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "400": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "401": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "410": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "411": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "500": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "501": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "510": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "511": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "600": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "601": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "610": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "611": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]], "700": [[1.3938569182212169e-16, 0.21149845527265176], [-0.07314314009196878, 0.4193808861679591], [1.3938569182212169e-16, 0.3893828274102396], [1.3938569182212169e-16, 0.5201801598643483], [-0.06582882608277188, 0.6456874894174475], [-0.010907487761089567, 0.7658391493024236]], "701": [[0, 0.2114984552726517], [-0.07361325686755528, 0.43078056070016507], [0, 0.3893828274102395], [0, 0.5201801598643482], [-0.06625193118079975, 0.6559471964964327], [0.010247061960431722, 0.765890449547838]], "710": [[1.3938569182212169e-16, 0.09564938938472695], [-0.24283522510533662, 0.4057444342453568], [0.08411461110576438, 0.3258854227004655], [0.08411461110576438, 0.5269396080156382], [0.018285785022992357, 0.7227037904298015], [-0.010907487761089567, 0.8704770152657104]], "711": [[0, 0.09564938938472689], [-0.24439601280028353, 0.44359135369228064], [0.08465524539768857, 0.3127757969884285], [0.08465524539768857, 0.5138299823036012], [0.01840331421688881, 0.7198538717967499], [0.010247061960431722, 0.870528315511125]]}];
const $ = (q) => document.querySelector(q);
const plans = [
  [
    "云白展台",
    "总装车间 · 悬浮目录与右侧讲解",
    "e7edee 183236 007a70 ffffffd9 22",
  ],
  [
    "石墨机台",
    "大水工厂 · 橙色游标与底部状态栏",
    "24272b f6f5ef ff963e 181a1ee6 10",
  ],
  [
    "夜航视镜",
    "超级炼油厂 · 原位瞄框与遥测刻度",
    "04131f dfffff 60edff 06273bc9 0",
  ],
  [
    "潮汐双翼",
    "化工厂 · 收窄双翼，释放设备空间",
    "081d2d efffff 55efd1 113248db 14",
  ],
  [
    "工位卡册",
    "总装车间 · 工序索引与分步教学",
    "f3f1eb 202629 db4427 ffffffee 3",
  ],
  [
    "轨道扫描",
    "极光战术 · 同心轨道和环形读数",
    "080d1e eaf5ff 98baff 111c38df 26",
  ],
  [
    "机库警戒",
    "枪灰机加工 · 斜切标题和警示色带",
    "18191a f5f5ef ffd541 303031eb 0",
  ],
  [
    "光学透镜",
    "翡翠透视 · 玻璃气泡与局部聚焦",
    "d4e9e6 123d41 006866 ffffff99 40",
  ],
  [
    "蓝图测绘",
    "钛银图纸 · 三视图式引线与图签",
    "103e85 f3faff a3e3ff 0d3576cc 0",
  ],
  [
    "荧光终端",
    "松墨调度 · 命令行和点阵矩阵",
    "091a14 d5fbea 91ff99 0c251aee 2",
  ],
  [
    "白瓷仪表",
    "白瓷精控 · 模块仪表与趋势矩阵",
    "ecf1f8 1b3050 1659db ffffffff 20",
  ],
  [
    "模拟仪盘",
    "曜石仪表 · 双机械表头与中控台",
    "201d1c fff0d9 ffb459 322c26ef 14",
  ],
  [
    "工艺路径",
    "工艺编排 · 从物流节点进入部件",
    "eff3ec 1a3931 006f50 ffffffde 12",
  ],
  ["密集监控", "控制室 · 固定表头和可选行", "111a26 f3f7fa 72baff 1c2939f2 4"],
  [
    "夜班示波",
    "趋势看板 · 全宽曲线与侧边读数",
    "140e26 f7efff dfafff 281f40da 12",
  ],
  [
    "设备年鉴",
    "模型图鉴 · 杂志跨页与大号章序",
    "efeade 292823 99572e f7f3e9ff 0",
  ],
  [
    "极简发布",
    "产品展厅 · 单句标题与编号热点",
    "f6f6f6 161719 195ee1 ffffffe0 36",
  ],
  [
    "赤橙构成",
    "工业海报 · 非对称色块与纵向字标",
    "ff522d 17191c 17191c fff5ebff 0",
  ],
  [
    "午夜剧场",
    "演示片 · 宽银幕光束与字幕导览",
    "08090b fffbf2 ebd3a0 151519ba 2",
  ],
  [
    "青瓷长卷",
    "东方图录 · 竖排目录与留白注释",
    "e6ebe3 1c413b 9e3729 f7f7eef0 2",
  ],
];
const names = [
  "塔顶封头",
  "塔节剖面",
  "上段塔盘",
  "泡罩组件",
  "降液管",
  "塔釜",
];
const notes = [
  "上升蒸气从塔顶离开，进入冷凝段。",
  "剖开塔节，观察塔盘、泡罩和降液管的相对位置。",
  "回流液横穿塔盘，与上升的蒸气接触。",
  "蒸气从泡罩边缘分散成小气泡，穿过液层。",
  "液体从塔盘一侧溢流，经降液管流向下一层。",
  "塔底汇集液体，部分液体送往再沸器。",
];
const pad = (n) => String(n).padStart(2, "0");
let part = 3,
  model = 0,
  split = 1,
  angle = 0,
  filter = 0,
  current = 0,
  pair = false,
  stars = [];
try {
  stars = JSON.parse(localStorage.goodnight20 || "[]");
} catch {}
let image,pts;
function shot(){
 const k=String(model)+split+Number(Boolean(angle))
 image=k+'.webp'
 pts=coords[k]
}
shot();
function art(n) {
  const [title, origin, pal] = plans[n - 1],
    [bg, ink, a, glass, rad] = pal.split(" ");
  let back = "",
    front = "",
    cx = 640,
    cy = 350,
    h = 650,
    extra = "";
  const at = (x, y, w, str, cl = "", st = "") =>
    '<div class="' +
    cl +
    '" style="left:' +
    x +
    "px;top:" +
    y +
    "px;width:" +
    w +
    "px;" +
    st +
    '">' +
    str +
    "</div>";
  const add = (...args) => (front += at(...args)),
    dec = (...args) => (back += at(...args));
  const box = (x, y, w, str, st = "") => add(x, y, w, str, "box", st);
  const modelAt = (x, y, size) => {
    cx = x;
    cy = y;
    h = size;
  };
  const txt = (x, y, w, str, size = 18, st = "") =>
    add(x, y, w, str, "", "font-size:" + size + "px;" + st);
  const mark = "<i>GOODNIGHT　/　T-301</i>",
    id = "<em>●</em>　教学模拟",
    head = mark + "<h2>泡罩精馏塔</h2>",
    num = '<div class="num">69.55 <small>°C</small></div>';
  const note =
    "<em>0" +
    (part + 1) +
    "　/　06</em><h3>" +
    names[part] +
    '</h3><div class="desc">' +
    notes[part] +
    "</div>";
  const brief = "蒸气上升，液体沿降液管下行。两股物流在塔盘上逐层接触。";
  const tag = (i, t = names[i], style = "") =>
    '<button data-p="' +
    i +
    '" class="tag ' +
    (part === i ? "sel" : "") +
    '" style="' +
    style +
    '">' +
    t +
    "</button>";
  const list = (st = "") =>
    '<div class="list">' +
    names.map((s, i) => tag(i, "<i>" + pad(i + 1) + "</i>" + s, st)).join("") +
    "</div>";
  const strip = names.map((s, i) => tag(i)).join(" ");
  const chart =
    '<svg class="chart" viewBox="0 0 300 68" preserveAspectRatio="none"><path d="M0 8H300M0 34H300M0 60H300" stroke="var(--line)"/><path d="M0 49Q20 46 33 29T68 22T100 34T148 27T189 41T227 31T267 16T298 31V67H0Z" fill="var(--a)" opacity=".1"/><path d="M0 49Q20 46 33 29T68 22T100 34T148 27T189 41T227 31T267 16T298 31" stroke="var(--a)" stroke-width="3" fill="none"/><circle cx="298" cy="31" r="5" fill="var(--a)"/></svg>';
  const temp = "塔温　<i>30 s</i>" + num + chart;
  const dial = (x, y, w, val, unit) =>
    add(
      x,
      y,
      w,
      '<div class="dial"><div><strong class="num">' +
        val +
        "</strong>" +
        unit +
        "</div></div>",
    );
  const ring = (x, y, d, st = "") =>
    dec(
      x - d / 2,
      y - d / 2,
      d,
      "",
      "",
      "height:" + d + "px;border-radius:50%;border:1px solid var(--line);" + st,
    );
  const rect = (x, y, w, h, c, st = "") =>
    dec(x, y, w, "", "", "height:" + h + "px;background:" + c + ";" + st);
  const rail = (y, l = mark, r = id) =>
    add(42, y, 1196, l + "<span>" + r + "</span>", "rail");
  const grid = () => (back += '<div class="grid"></div>');
  function line(i, x, y) {
    const X = cx + pts[i][0] * h,
      Y = cy + (pts[i][1] - 0.5) * h;
    front +=
      '<svg class="wire" width="1280" height="720"><path d="M' +
      x +
      " " +
      y +
      "H" +
      (x + (X - x) * 0.32) +
      "L" +
      X +
      " " +
      Y +
      '" fill="none" stroke="var(--a)" opacity="' +
      (part === i ? 1 : 0.58) +
      '" stroke-width="' +
      (part === i ? 2 : 1) +
      '"/><circle cx="' +
      X +
      '" cy="' +
      Y +
      '" r="5" stroke="var(--bgc)" fill="var(--a)"/></svg>';
  }
  function wings(x, y, gap, right, st = "") {
    [0, 1, 5, 2, 3, 4].forEach((i, j) => {
      let l = j < 3,
        X = l ? x : right,
        Y = y + (j % 3) * gap;
      line(i, l ? X + 166 : X, Y + 23);
      add(X, Y, 175, tag(i, pad(i + 1) + "　" + names[i], "width:166px;" + st));
    });
  }
  const glow = (c) =>
    (extra = "radial-gradient(ellipse at 50% 46%," + c + ",transparent 68%),");
  const step =
    '<span class="key touch" data-p="' +
    ((part + 1) % 6) +
    '">下一部件　→</span>';
  switch (n) {
    case 1:
      glow("#ffffff");
      box(38, 45, 286, head + "<hr>" + list("border:none") + "<hr>" + id);
      box(943, 60, 297, note + "<hr>" + step);
      box(943, 422, 297, temp);
      break;
    case 2:
      glow("#555e64");
      modelAt(799, 312, 615);
      box(38, 39, 355, head + "<hr>" + note + "<hr>" + temp);
      add(38, 614, 1204, "<em>部件索引　/</em>" + strip, "box strip");
      txt(1025, 45, 245, id);
      rect(0, 0, 8, 720, "var(--a)");
      break;
    case 3:
      grid();
      glow("#094560");
      [408, 452, 520].forEach((d, i) =>
        ring(640, 350, d, i === 2 ? "border:2px dashed #56daff55" : ""),
      );
      rail(25);
      txt(42, 78, 340, "<b>泡罩精馏塔</b>", 35);
      wings(50, 180, 146, 1060, "border-width:0 0 1px");
      txt(48, 593, 328, "<em>◈　" + names[part] + "</em><br>" + notes[part]);
      txt(1010, 555, 225, num + chart);
      rect(410, 346, 465, 2, "#75ecff55", "box-shadow:0 0 25px cyan");
      break;
    case 4:
      glow("#184961");
      txt(47, 35, 370, head);
      box(910, 34, 330, note);
      wings(50, 254, 110, 1060);
      box(50, 567, 300, "塔盘层数　<b>10 层</b><hr>蒸气 ↑　　 液体 ↓");
      box(948, 557, 285, "塔温　<em>69.55 °C</em>" + chart);
      break;
    case 5:
      modelAt(800, 355, 675);
      rect(0, 0, 460, 720, "#fff");
      txt(
        44,
        42,
        385,
        mark +
          '<hr><span class="big"><em>0' +
          (part + 1) +
          "</em></span>　/　06<h2>" +
          names[part] +
          "</h2>" +
          notes[part] +
          "<hr>" +
          step,
        22,
      );
      txt(44, 612, 350, "设备手册　 /　泡罩精馏塔");
      names.forEach((s, i) =>
        add(
          1082,
          98 + 84 * i,
          180,
          tag(
            i,
            pad(i + 1) + " " + s,
            "border:none;border-left:4px solid var(--a)",
          ),
        ),
      );
      break;
    case 6:
      glow("#253869");
      [488, 560, 612].forEach((d) => ring(640, 351, d, "border-style:dashed"));
      ring(
        640,
        351,
        530,
        "box-shadow:0 0 55px #587aff4d,inset 0 0 26px #7db2ff44",
      );
      [0, 1, 5, 2, 3, 4].forEach((i, j) => {
        let x = j < 3 ? 245 : 915,
          y = 133 + (j % 3) * 194;
        add(
          x + (j % 3 === 1 ? (j < 3 ? -94 : 94) : 0),
          y,
          165,
          tag(i, "◉ " + names[i]),
        );
      });
      rail(26);
      txt(40, 572, 350, note, 16);
      txt(978, 593, 282, "T-301　/　塔温" + num);
      break;
    case 7:
      rect(
        0,
        0,
        490,
        720,
        "#ffd541",
        "clip-path:polygon(0 0,100% 0,75% 100%,0 100%)",
      );
      modelAt(730, 360, 695);
      txt(
        40,
        53,
        440,
        '<i>UNIT　/　DISTILLATION</i><div class="big">T-301</div><h2>泡罩精馏塔</h2>',
        22,
        "color:#171717",
      );
      txt(
        44,
        392,
        290,
        "<b>0" + (part + 1) + "　" + names[part] + "</b><hr>" + notes[part],
        22,
        "color:#171717",
      );
      rect(
        0,
        657,
        355,
        24,
        "repeating-linear-gradient(-55deg,#111 0 12px,transparent 12px 24px)",
      );
      add(
        1010,
        152,
        237,
        list(
          "clip-path:polygon(10% 0,100% 0,100% 100%,0 100%);padding:14px 35px",
        ),
      );
      break;
    case 8:
      modelAt(640, 320, 630);
      glow("#fff");
      ring(
        640,
        360,
        637,
        "background:#ffffff44;box-shadow:inset 0 0 70px #ffffff,0 35px 70px #42797733",
      );
      ring(640, 360, 520);
      box(44, 60, 330, head + "<hr>" + note);
      box(933, 390, 300, temp);
      add(98, 637, 1110, strip, "strip", "justify-content:center");
      break;
    case 9:
      grid();
      rect(22, 22, 1236, 676, "none", "border:2px solid #fff9");
      txt(48, 45, 360, head);
      wings(
        69,
        192,
        124,
        1036,
        "background:none;border:1px solid currentColor",
      );
      box(842, 545, 416, note, "border-color:#fffa");
      txt(
        60,
        586,
        450,
        "图号　GN-26-T301　 /　教学示意<hr>泡罩塔盘 × 10　　 非比例图",
      );
      break;
    case 10:
      extra =
        "repeating-linear-gradient(0deg,#74ff9210 0 1px,transparent 1px 5px),";
      rail(33, "SYS / 26　 >　 T301　 >　塔内件", "● SIMULATOR　　[ 06 ]");
      txt(
        40,
        128,
        320,
        "<em>部件路径</em><hr>" +
          list(
            "background:transparent;color:inherit;border:0;border-left:2px solid currentColor",
          ) +
          "<hr>选中　<em>▸ " +
          names[part] +
          "</em>",
      );
      txt(
        944,
        125,
        292,
        "<i>PROCESS_TEMP</i>" +
          num +
          chart +
          "<hr>" +
          note +
          "<hr>▌ 气相 ↑　液相 ↓",
      );
      break;
    case 11:
      modelAt(351, 349, 675);
      rect(
        25,
        25,
        642,
        670,
        "linear-gradient(#fff,#deebfb)",
        "border-radius:28px",
      );
      box(690, 25, 560, head);
      box(690, 182, 304, temp);
      box(
        1010,
        182,
        240,
        '塔盘层数<div class="num">10</div><hr>蒸气 ↑　液体 ↓',
      );
      box(690, 406, 560, note);
      add(
        690,
        586,
        560,
        strip,
        "",
        "display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px",
      );
      break;
    case 12:
      glow("#514135");
      rail(28);
      dial(65, 133, 262, "69.55", "塔温 °C");
      dial(953, 133, 262, "10", "泡罩塔盘 / 层");
      txt(59, 450, 315, "<h3>泡罩精馏塔</h3>" + brief);
      txt(928, 440, 310, note);
      modelAt(640, 309, 640);
      add(190, 617, 900, strip, "box strip", "justify-content:center");
      break;
    case 13:
      grid();
      modelAt(958, 368, 688);
      txt(52, 42, 500, head);
      box(46, 186, 480, "<i>01</i>　进料　　酯化反应液");
      txt(82, 264, 100, "↓", 26);
      box(
        46,
        315,
        480,
        "<em>02　气液接触</em><hr>" + note,
        "border-left:6px solid var(--a)",
      );
      txt(82, 531, 100, "↓", 26);
      box(46, 583, 480, "<i>03</i>　分流　　产品段 / 回收段");
      add(560, 244, 150, list("padding:7px"));
      break;
    case 14:
      modelAt(317, 373, 640);
      rail(27, "●　T-301　/　精制工段", id);
      rect(20, 83, 583, 604, "linear-gradient(120deg,#23374e,#101825)");
      box(
        625,
        82,
        625,
        "<b>部件台账</b>　　　　位号　　　　　　名称　　　　　　序号<hr>" +
          names
            .map((s, i) =>
              tag(
                i,
                "T-301　 /　 " + s + "　　　　　　　　 " + pad(i + 1),
                "width:100%;margin-bottom:3px;border:none;font-size:17px",
              ),
            )
            .join(""),
      );
      box(625, 502, 320, note);
      box(957, 502, 293, "塔温　69.55 °C" + chart);
      break;
    case 15:
      modelAt(883, 286, 578);
      glow("#412556");
      txt(
        54,
        42,
        485,
        mark +
          '<h2>泡罩精馏塔</h2><hr>塔温　/　°C<div class="big"><em>69.55</em></div><br>' +
          note,
      );
      add(1094, 85, 155, list("font-size:16px"));
      add(
        48,
        540,
        1184,
        "<i>温度趋势　/　30 s</i>" +
          chart.replace('class="chart"', 'style="width:100%;height:118px"'),
      );
      break;
    case 16:
      modelAt(885, 364, 734);
      rect(536, 0, 2, 720, "#a397783a");
      txt(
        51,
        37,
        435,
        '<i>良夜工业图鉴　　 VOL. 01</i><hr><span class="big">301</span><h2 style="font-size:62px">泡罩精馏塔</h2><br>' +
          note +
          "<hr>" +
          strip,
        21,
        "font-family:SimSun,serif",
      );
      txt(1050, 645, 200, "FIG. 0" + (part + 1) + "　/　06");
      break;
    case 17:
      modelAt(768, 360, 710);
      glow("#fff");
      txt(
        70,
        133,
        384,
        mark +
          '<h2 style="font-size:65px">泡罩精馏塔</h2><br>' +
          note +
          "<br>" +
          step,
        21,
      );
      names.forEach((s, i) => {
        let y = 123 + i * 84;
        line(i, 1110, y + 21);
        add(1108, y, 82, tag(i, pad(i + 1)));
      });
      break;
    case 18:
      modelAt(762, 360, 690);
      rect(410, 0, 722, 720, "#fcf7ec", "transform:skew(-10deg)");
      txt(
        38,
        48,
        380,
        '<i>GN / INDUSTRIAL</i><div class="big">T<br>301</div><h2>泡罩精馏塔</h2>',
      );
      txt(
        38,
        447,
        300,
        "<b>0" + (part + 1) + " / " + names[part] + "</b><hr>" + notes[part],
        21,
      );
      add(
        1168,
        92,
        65,
        names
          .map((s, i) =>
            tag(
              i,
              pad(i + 1),
              "margin-bottom:25px;font-weight:bold;display:block",
            ),
          )
          .join(""),
      );
      break;
    case 19:
      extra = "radial-gradient(ellipse at 48% 15%,#71614c88,transparent 49%),";
      modelAt(635, 322, 620);
      rail(38, mark, "T-301　　/　　教学示意");
      txt(
        66,
        235,
        354,
        "<i>CHAPTER　0" +
          (part + 1) +
          "</i><h2>泡罩精馏塔</h2><em>——　" +
          names[part] +
          "</em>",
      );
      txt(951, 298, 283, notes[part], 22);
      rect(45, 610, 1190, 2, "#ffffff35");
      rect(45, 610, (1190 * (part + 1)) / 6, 2, "var(--a)");
      add(45, 634, 1190, strip, "strip", "justify-content:space-between");
      break;
    case 20:
      modelAt(626, 350, 685);
      ring(
        610,
        369,
        616,
        "background:linear-gradient(#fff9,#9db5a634);border:none",
      );
      txt(
        1094,
        60,
        100,
        "泡罩精馏塔",
        58,
        "writing-mode:vertical-rl;font-family:SimSun,serif;letter-spacing:14px;font-weight:bold",
      );
      txt(
        1018,
        64,
        60,
        "良夜　·　设备图录　〇一",
        20,
        "writing-mode:vertical-rl;letter-spacing:5px",
      );
      txt(120, 74, 235, note, 23, "font-family:SimSun,serif");
      add(
        112,
        337,
        260,
        strip,
        "",
        "display:grid;grid-template-columns:1fr 1fr;gap:13px",
      );
      txt(1024, 578, 184, '<span class="key">精制</span>　 T-301');
      break;
  }
  const [px, py] = pts[part];
  add(
    cx + px * h - 16,
    cy + (py - 0.5) * h - 16,
    32,
    "",
    "",
    "pointer-events:none;height:32px;border-radius:100%;border:2px solid var(--a);background:radial-gradient(circle,var(--a) 0 4px,transparent 5px);box-shadow:0 0 0 3px #fff9,0 0 18px #0005",
  );
  return (
    '<div class="art" style="--bgc:#' +
    bg +
    ";--bg:" +
    extra +
    "#" +
    bg +
    ";--ink:#" +
    ink +
    ";--a:#" +
    a +
    ";--glass:#" +
    glass +
    ";--r:" +
    rad +
    "px;--line:#" +
    ink +
    '33">' +
    back +
    at(
      cx - h * 0.3375,
      cy - h / 2,
      h * 0.675,
      "",
      "device",
      "height:" + h + "px",
    ) +
    front +
    "</div>"
  );
}
const grid = $("#grid"),
  dlg = $("dialog"),
  nav = $("#filter-nav") || $("nav");
const observe = new ResizeObserver((es) =>
  es.forEach(
    (e) =>
      (e.target.firstChild.style.transform =
        "scale(" + e.contentRect.width / 1280 + ")"),
  ),
);
function layout() {
  observe.disconnect();
  document.querySelectorAll(".port").forEach((p) => {
    observe.observe(p);
    p.firstChild.style.transform = "scale(" + p.clientWidth / 1280 + ")";
    p.querySelector(".device").style.background =
      "center/contain no-repeat url(" + image + ")";
  });
}
const select = () => {
  const cur = models[model];
  return (
    '<div class="mat-dd" data-dd><button type="button" class="mat-dd-trigger" data-dd-toggle aria-haspopup="listbox" aria-expanded="false">' +
    '<span class="mat-thumb" style="background-image:url(' +
    model +
    '10.webp)"></span>' +
    '<span class="mat-code">M' +
    (model + 1) +
    "</span><span>" +
    cur[1] +
    '</span><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>' +
    '<div class="mat-dd-menu" role="listbox">' +
    models
      .map(
        (m, i) =>
          '<button type="button" class="mat-dd-item' +
          (i === model ? " selected" : "") +
          '" role="option" aria-selected="' +
          (i === model) +
          '" data-model="' +
          i +
          '"><span class="mat-thumb" style="background-image:url(' +
          i +
          '10.webp)"></span><span class="mat-info"><strong><code>M' +
          (i + 1) +
          "</code>" +
          m[1] +
          "</strong><small>" +
          m[3] +
          '</small></span><span class="mat-check">✓</span></button>',
      )
      .join("") +
    "</div></div>"
  );
};
const fav = (n) =>
  '<button data-f="' +
  n +
  '" class="fav ' +
  (stars.includes(n) ? "yes" : "") +
  '" aria-label="收藏 ' +
  n +
  '">' +
  (stars.includes(n) ? "★" : "☆") +
  "</button>";
const ids = () =>
  filter === 5
    ? stars
    : plans
        .map((_, i) => i + 1)
        .filter((n) => !filter || Math.ceil(n / 5) === filter);
function toast(msg) {
  const z = $("#notice");
  z.textContent = msg;
  z.hidden = false;
  clearTimeout(window.__styleToast);
  window.__styleToast = setTimeout(() => (z.hidden = true), 2200);
}
function promptFor(n) {
  const [title, origin, pal] = plans[n - 1];
  const [bg, ink, a] = pal.split(" ");
  const m = models[model];
  return (
    "industrial-digital-twin · Layout L" +
    pad(n) +
    " " +
    title +
    " (" +
    origin +
    ", bg #" +
    bg +
    ", ink #" +
    ink +
    ", accent #" +
    a +
    ") · 3D M" +
    (model + 1) +
    " " +
    m[1] +
    " (" +
    m[0] +
    ", " +
    m[3] +
    ", metalness " +
    m[5] +
    ", roughness " +
    m[6] +
    ")。保持界面与材质解耦，保留设备安全色，支持原位拆解与部件讲解。"
  );
}
function copyPrompt(n) {
  const text = promptFor(n);
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => toast("已复制 L" + pad(n) + " × M" + (model + 1) + " AI 指令"))
      .catch(() => toast("指令已生成，请手动复制"));
  } else toast("指令已生成，请手动复制");
}
function syncHeaderButtons() {
  const cmp = $("#compare");
  const sav = $("#save");
  const cnt = $("#stat-starred");
  if (cmp) cmp.textContent = stars.length >= 2 ? "并排对比 (" + Math.min(stars.length, 2) + ")" : "并排对比";
  if (sav) sav.textContent = stars.length ? "导出入选 (" + stars.length + ") ↓" : "导出入选清单 ↓";
  if (cnt) cnt.textContent = String(stars.length);
}
function paint() {
  const groups = [
    "全部 20",
    "往期演化",
    "科幻探索",
    "数据监控",
    "图鉴叙事",
    "★ 已收藏 " + stars.length,
  ];
  nav.innerHTML =
    '<div class="filter-group">' +
    groups
      .map(
        (s, i) =>
          '<button type="button" class="' +
          (i === filter ? "on" : "") +
          (i === 5 ? " fav-tab" : "") +
          '" data-g="' +
          i +
          '">' +
          s +
          "</button>",
      )
      .join("") +
    '</div><div class="control-group">' +
    '<button type="button" class="ctrl-pill' +
    (split ? " active" : "") +
    '" data-q>' +
    (split ? "拆解态" : "复装态") +
    "</button>" +
    '<button type="button" class="ctrl-pill' +
    (angle ? " active" : "") +
    '" data-angle>' +
    (angle ? "侧透视角" : "正视视角") +
    "</button>" +
    select() +
    "</div>";
  const list = ids();
  grid.innerHTML =
    list
      .map((n) => {
        const [title, origin, pal] = plans[n - 1];
        const [bg, ink, a] = pal.split(" ");
        const isFav = stars.includes(n);
        return (
          '<article class="tile' +
          (isFav ? " starred" : "") +
          '"><div class="port" role="button" tabindex="0" data-n="' +
          n +
          '">' +
          art(n) +
          '</div><div class="row"><span class="code-badge">L' +
          pad(n) +
          "</span><b>" +
          title +
          '</b><span class="push"></span>' +
          fav(n) +
          '</div><div class="tile-meta"><p>' +
          origin +
          '</p><span class="palette-dots" title="主题色板"><span style="background:#' +
          bg +
          '"></span><span style="background:#' +
          a +
          '"></span><span style="background:#' +
          ink +
          '"></span></span></div></article>'
        );
      })
      .join("") ||
    '<div class="empty-state"><h3>还没有收藏任何方案</h3><p>点击任意卡片右上角的 ☆ 加入对比清单，即可一键并排对比或导出。</p></div>';
  syncHeaderButtons();
  layout();
}
function show(n, compare = false) {
  current = n;
  pair = compare;
  const ns = pair ? stars.slice(0, 2) : [n];
  dlg.innerHTML =
    '<div class="tools"><button type="button" data-close>← 返回总览</button>' +
    (pair
      ? '<span class="dlg-title"><code>对比模式</code> 并排审阅 · M' + (model + 1) + " " + models[model][1] + "</span>"
      : '<span class="dlg-title"><code>L' + pad(n) + "</code>" + plans[n - 1][0] + "</span>" + fav(n)) +
    '<span class="push"></span>' +
    select() +
    '<button type="button" data-q>' +
    (split ? "切换复装" : "切换拆解") +
    '</button><button type="button" data-angle>' +
    (angle ? "切回正视" : "切换侧透") +
    "</button>" +
    (pair
      ? ""
      : '<button type="button" class="primary" data-copy="' +
        n +
        '">复制 AI 指令</button><button type="button" data-prev>←</button><button type="button" data-next>→</button>') +
    '</div><div class="stage-area">' +
    (pair
      ? '<div id="pair">' +
        ns
          .map(
            (i) =>
              '<div class="pair-card"><div class="pair-label"><span><code>L' +
              pad(i) +
              "</code>" +
              plans[i - 1][0] +
              " · " +
              plans[i - 1][1] +
              "</span>" +
              fav(i) +
              '</div><div class="port">' +
              art(i) +
              "</div></div>",
          )
          .join("") +
        "</div>"
      : '<div class="port">' + art(n) + "</div>") +
    '</div><footer class="dlg-foot"><div class="part-pills">' +
    names
      .map(
        (nm, idx) =>
          '<button type="button" class="' +
          (idx === part ? "active" : "") +
          '" data-p="' +
          idx +
          '">' +
          nm +
          "</button>",
      )
      .join("") +
    "</div><div>" +
    notes[part] +
    ' · <span style="opacity:.55">Esc 返回</span></div></footer>';
  if (!dlg.open) dlg.showModal();
  layout();
}
function move(d) {
  let ar = ids();
  if (!ar.includes(current)) ar = plans.map((_, i) => i + 1);
  show(ar[(ar.indexOf(current) + d + ar.length) % ar.length]);
}
function refresh() {
  paint();
  if (dlg.open) show(current, pair);
}
document.onchange = (e) => {
  if (e.target.tagName === "SELECT") {
    model = +e.target.value;
    shot();
    refresh();
  }
};
function closeAllMenus() {
  document.querySelectorAll(".mat-dd.open").forEach((el) => {
    el.classList.remove("open");
    const t = el.querySelector("[data-dd-toggle]");
    if (t) t.setAttribute("aria-expanded", "false");
  });
}
document.onclick = (e) => {
  const toggle = e.target.closest("[data-dd-toggle]");
  if (toggle) {
    const wrap = toggle.closest(".mat-dd");
    const wasOpen = wrap.classList.contains("open");
    closeAllMenus();
    if (!wasOpen) {
      wrap.classList.add("open");
      toggle.setAttribute("aria-expanded", "true");
    }
    return;
  }
  if (!e.target.closest(".mat-dd-menu")) closeAllMenus();
  const b = e.target.closest("button,[data-p],[data-n],[data-model]");
  if (!b) return;
  const d = b.dataset;
  if ("model" in d) {
    closeAllMenus();
    model = +d.model;
    shot();
    refresh();
    toast("已切换模型材质：M" + (model + 1) + " " + models[model][1]);
  } else if ("copy" in d) {
    copyPrompt(+d.copy);
  } else if ("f" in d) {
    const n = +d.f;
    stars = stars.includes(n) ? stars.filter((i) => i !== n) : stars.concat(n);
    try {
      localStorage.goodnight20 = JSON.stringify(stars);
    } catch {}
    if (pair && dlg.open && stars.length < 2) dlg.close();
    refresh();
  } else if ("g" in d) {
    filter = +d.g;
    paint();
  } else if ("n" in d) show(+d.n);
  else if ("p" in d) {
    part = +d.p;
    if (dlg.open) show(current, pair);
  } else if ("prev" in d) move(-1);
  else if ("next" in d) move(1);
  else if ("q" in d || "angle" in d) {
    if ("q" in d) split = 1 - split;
    else angle = angle ? 0 : -0.62;
    shot();
    refresh();
  } else if ("close" in d) dlg.close();
  else if (b.id === "compare" || b.id === "save") {
    if (stars.length < (b.id === "save" ? 1 : 2)) {
      toast("先点卡片上的 ☆ 选出" + (b.id === "save" ? "至少一" : "至少两") + "套界面");
      return;
    }
    if (b.id === "compare") show(stars[0], true);
    else {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob(
          [
            "良夜 T-301　当前材质 M" +
              (model + 1) +
              " " +
              models[model][1] +
              "\n" +
              stars
                .map((i) => "L" + pad(i) + " " + plans[i - 1].slice(0, 2).join("　"))
                .join("\n"),
          ],
          { type: "text/plain;charset=utf-8" },
        ),
      );
      link.download = "良夜界面入选清单.txt";
      link.click();
      toast("已导出入选清单（" + stars.length + " 项）");
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  }
};
document.onkeydown = (e) => {
  if (e.key === "Escape") closeAllMenus();
  if (e.target.tagName === "SELECT") return;
  if (dlg.open && !pair && ["ArrowLeft", "ArrowRight"].includes(e.key))
    move(e.key === "ArrowLeft" ? -1 : 1);
  if (e.key === "Enter" && e.target.dataset.n) show(+e.target.dataset.n);
};
dlg.onclose = () => {
  pair = false;
  dlg.innerHTML = "";
  paint();
};
paint();

const query=new URLSearchParams(location.search)
const start=Number(query.get('layout')),mat=Number(query.get('model'))
if(Number.isInteger(mat)&&mat>=1&&mat<=8){model=mat-1;shot();paint()}
if(Number.isInteger(start)&&start>=1&&start<=20)show(start)
