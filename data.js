// 窓口は何割？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、e-Gov 法令検索の国民健康保険法42条・健康保険法74条と110条・高齢者の医療の確保に関する法律（高確法）48条・50条・52条・67条に書いてあることだけ
// （2026-11-24 に読んだ。要点は共有フォルダ games/futan-research.md）。
// 扱うのは「病院の窓口で払う割合（一部負担金の割合）」だけ。医療費控除（医療費控除いくら？ iryohi-ikura）・年金・保険料とは重ねない。
// 自治体の子ども医療費の助成（地域ごとにちがう）は答えにしない。
// 1問は、人の年齢と所得の区分を見て窓口で払う割合を選ぶ（正解したら2段目「どの決まり？」）か、しくみの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    kokuho: ["国民健康保険法 第42条（e-Gov 法令検索）", "https://laws.e-gov.go.jp/law/333AC0000000192"],
    kenpo: ["健康保険法 第74条・第110条（e-Gov 法令検索）", "https://laws.e-gov.go.jp/law/211AC0000000070"],
    koukaku: ["高齢者の医療の確保に関する法律 第48条・第50条・第52条・第67条（e-Gov 法令検索）", "https://laws.e-gov.go.jp/law/357AC0000000080"],
  };

  // 窓口で払う割合は3つ
  const LEVELS = ["1割", "2割", "3割"];
  const stageOf = (r) => r - 1;
  const RANGE = LEVELS;

  // 2段目「どの決まり？」の4つ
  const GROUPS = {
    gensoku: { name: "6歳〜69歳のきほん", sub: "小学校に入ってから70歳になるまで" },
    mishugaku: { name: "小学校に入る前の子", sub: "6歳に達する日以後の最初の3月31日まで" },
    zenki: { name: "70歳〜74歳", sub: "70歳になった月の次の月から" },
    kouki: { name: "後期高齢者医療", sub: "75歳以上など" },
  };
  const GRP_WHY = {
    gensoku: "6歳に達する日以後の最初の3月31日の次の日から、70歳になった月までは、窓口で3割を払います（国民健康保険法42条1号・健康保険法74条1号）。",
    mishugaku: "6歳に達する日以後の最初の3月31日まで（小学校に入る前の子）は、窓口で2割を払います（国民健康保険法42条2号・健康保険法110条）。",
    zenki: "70歳になった月の次の月から、窓口で2割を払います。現役並みの所得の区分の人は3割です（国民健康保険法42条3号・4号・健康保険法74条2号・3号）。",
    kouki: "75歳以上の人と、65〜74歳で一定の障害の認定を受けた人は、後期高齢者医療に入ります。窓口で払うのは1割で、所得が一定以上なら2割、現役並みなら3割です（高確法50条・67条）。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:lenFix:begin（shared-workflows の template/parts/data/lenFix.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function lenFix(R, ans, ws, ds) { const L = (s) => [...String(s)].length; if (ds.some((d) => L(d) >= L(ans)) || R() < 1 / (ds.length + 1)) return ds; const longer = ws.filter((w) => w !== ans && !ds.includes(w) && L(w) >= L(ans)); if (!longer.length) return ds; const out = ds.slice(); out[ri(R, 0, out.length - 1)] = longer[ri(R, 0, longer.length - 1)]; return out; }
  // part:lenFix:end
  // part:wrongByNum:begin（shared-workflows の template/parts/data/wrongByNum.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByNum(R, ans, ws, n) { const f = (o) => { const m = String(o).match(/\d+/g); return m && m.length === 1 ? Number(m[0]) : NaN; }, u = [...new Set(ws)].filter((o) => o !== ans), v = [ans, ...u].map(f); if (v.some(isNaN) || new Set(v).size !== v.length) return pickN(R, u, n); return wrongByRank(R, f(ans), u.map(f), n).map((x) => u.find((o) => f(o) === x)); }
  // part:wrongByNum:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  const MEDIA = { mado: "窓口で何割？", kodomo: "子どもの決まり", korei: "70歳からの決まり", kouki: "後期高齢者医療", kotoba: "ことばとしくみ" };

  // 問いの言い方（p は人の説明）
  const SIT = [
    (p) => `${p}が病院へ行きました。窓口で払うのは医療費の何割？`,
    (p) => `${p}が、かぜで診てもらいました。窓口で払う割合は？`,
    (p) => `${p}が、くすりを出してもらいました。窓口で払うのは何割？`,
    (p) => `${p}が、けがの手当てを受けました。窓口で払う割合は？`,
    (p) => `${p}が、歯医者で虫歯を治しました。窓口で払うのは何割？`,
    (p) => `${p}が、熱を出して診療所へ。窓口で払う割合は？`,
    (p) => `${p}が、目の検査を受けました。窓口で払うのは何割？`,
    (p) => `${p}が、ねんざで整形外科へ。窓口で払う割合は？`,
    (p) => `${p}が、せきが続いて内科へ。窓口で払うのは何割？`,
    (p) => `${p}が、皮ふのかゆみで皮ふ科へ。窓口で払う割合は？`,
    (p) => `${p}が、腹痛で病院へ行きました。窓口で払うのは何割？`,
    (p) => `${p}が、耳の痛みで耳鼻科へ。窓口で払う割合は？`,
    (p) => `${p}が、薬局で処方せんの薬を受け取りました。窓口で払うのは何割？`,
  ];
  function act(person, r) {
    const st = stageOf(r);
    return (R) => {
      const si = ri(R, 0, SIT.length - 1), order = shuffle(R, [0, 1, 2]);
      return { type: "act", media: MEDIA.mado, q: SIT[si](person), opts: order.map((i) => LEVELS[i]), ans: LEVELS[st], rev: false, v: `${si}:${order.join(".")}` };
    };
  }
  // 人の問題。id は p から始める。person：問いに出す人、r：窓口で払う割合（1〜3）、g：2段目の決まり
  const T = (id, lv, person, r, g, look, src) => ({
    id, lv, a: stageOf(r), ans: LEVELS[r - 1], grp: g, col: "mado", name: `${person}：${LEVELS[r - 1]}`, look, person, src,
    key: `${GROUPS[g].name}の決まりで、${person}は${LEVELS[r - 1]}です。`,
    why: `${person}は「${GROUPS[g].name}」の決まりに当たるので、窓口で払うのは${LEVELS[r - 1]}です。`, make: act(person, r),
  });
  // 2027-01-02 以降の日と練習：数の入った選び肢は大きさで同じ割合に分け（wrongByNum）、文の選び肢は正解だけがいちばん長くならないよう長いまちがいを入れる（lenFix）。足したまちがいの候補は、それ以前の日には使わない（過去の日は変えない）
  const FRESH_FROM = "2027-01-02";
  let freshNow = false;
  const NEW_WS = new Set(["国民年金の老齢基礎年金", "労働者災害補償保険の年金", "保険料の前払い金", "受診のたびに払う手数料", "全国健康保険協会（協会けんぽ）", "各市区町村の国民健康保険課", "1割・2割の2つだけで、3割はない", "1割・3割・5割の3つ", "会社員は3割で、自営業は1割で済む", "どちらも1割で、あとから精算する", "65〜74歳で要介護の認定を受けた人はみんな", "65〜74歳で年金を受け取っている人はみんな", "70歳に達する日がある月の次の次の月から", "70歳に達した次の年の4月から", "7歳に達する日以後の最初の3月31日まで", "小学校に入る日以後の最初の3月31日まで", "年金のほかに収入が少しでもある人はみんな", "入院が3日をこえた人はみんな"]);
  function factWrong(R, ans, ws, n) {
    if (!freshNow) return pickN(R, ws.filter((x) => !NEW_WS.has(x)), n);
    return lenFix(R, ans, ws, wrongByNum(R, ans, ws, n));
  }
  // しくみの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = factWrong(R, ans, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, src, name, look, key, why, sit, ans, ws) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: [src], make: fact(col, sit, ans, ws) });

  const KINDS = [
    // ---- やさしい ----
    T("p30", 0, "30歳の会社員", 3, "gensoku", "6歳〜69歳です。", ["kenpo"]),
    T("p45", 0, "45歳の自営業の人", 3, "gensoku", "6歳〜69歳です。", ["kokuho"]),
    T("p3", 0, "3歳の子ども", 2, "mishugaku", "小学校に入る前です。", ["kokuho", "kenpo"]),
    T("p80", 0, "80歳で、所得が一定以上ではない人", 1, "kouki", "75歳以上です。", ["koukaku"]),
    F("kouki", 0, "kouki", "koukaku", "75歳以上は後期高齢者医療", "75歳からの医療の制度です。", "75歳以上の人は、後期高齢者医療の被保険者になります（高確法50条1号）。",
      "高確法50条で、広域連合の区域に住む75歳以上の人は、後期高齢者医療の被保険者になります。",
      ["75歳以上の人が入る、医療の制度は？", "75歳になると入る医療の制度は？", "75歳以上の人の医療は、どの制度で受ける？"], "後期高齢者医療", ["介護保険", "雇用保険", "国民年金", "労災保険", "生活保護", "国民年金の老齢基礎年金", "労働者災害補償保険の年金"]),
    F("ichibu", 0, "kotoba", "kokuho", "窓口で払うお金は一部負担金", "医療費の一部を払います。", "病院の窓口で払うお金を、法律では一部負担金といいます。",
      "国民健康保険法42条・健康保険法74条・高確法67条は、窓口で払うお金を「一部負担金」と呼びます。",
      ["病院の窓口で払うお金を、法律では何という？", "医療費のうち窓口で払う分の、法律での名前は？", "窓口で払うお金。法律での呼び名は？"], "一部負担金", ["保険料", "手数料", "初診料の前払い", "税金", "給付金", "保険料の前払い金", "受診のたびに払う手数料"]),
    // ---- ふつう ----
    T("p5", 1, "5歳の年長の子", 2, "mishugaku", "小学校に入る前です。", ["kokuho", "kenpo"]),
    T("p7", 1, "7歳の小学2年生", 3, "gensoku", "もう小学校に入っています。", ["kokuho", "kenpo"]),
    T("p16", 1, "16歳の高校生", 3, "gensoku", "6歳〜69歳です。", ["kokuho", "kenpo"]),
    T("p72", 1, "72歳で、現役並みの所得の区分ではない人", 2, "zenki", "70歳〜74歳です。", ["kokuho", "kenpo"]),
    T("p77", 1, "77歳で、所得が一定以上（現役並みではない）の人", 2, "kouki", "75歳以上で、所得が一定以上です。", ["koukaku"]),
    T("p90", 1, "90歳で、所得が一定以上ではない人", 1, "kouki", "75歳以上です。", ["koukaku"]),
    F("kouiki", 1, "kouki", "koukaku", "後期高齢者医療は広域連合が行う", "都道府県ごとに、市町村が集まって作ります。", "後期高齢者医療は、都道府県ごとに全部の市町村が入る後期高齢者医療広域連合が行います（高確法48条）。",
      "高確法48条で、市町村は都道府県の区域ごとに、全部の市町村が入る後期高齢者医療広域連合をつくります。",
      ["後期高齢者医療を行うのは？", "後期高齢者医療の保険を運営するのは？", "都道府県ごとに市町村が集まって後期高齢者医療を行う所は？"], "後期高齢者医療広域連合", ["日本年金機構", "健康保険組合", "国の厚生労働省", "勤め先の会社", "郵便局", "全国健康保険協会（協会けんぽ）", "各市区町村の国民健康保険課"]),
    F("kubun3", 1, "kouki", "koukaku", "後期高齢者医療は1割・2割・3割", "所得で3つに分かれます。", "後期高齢者医療の窓口の割合は、1割・2割・3割の3つです（高確法67条）。",
      "高確法67条で、窓口で払う割合は、ふつうは1割、所得が一定以上なら2割、さらに上の額以上なら3割です。",
      ["後期高齢者医療で、窓口で払う割合は何通り？", "後期高齢者医療の窓口の割合の分け方は？", "75歳以上の窓口の割合にあるのは？"], "1割・2割・3割の3つ", ["1割だけ", "3割だけ", "1割と3割の2つ", "0割・1割の2つ", "5割まで5つ", "1割・2割の2つだけで、3割はない", "1割・3割・5割の3つ"]),
    F("dochira", 1, "kotoba", "kokuho", "会社員も自営業も6〜69歳は3割", "入っている保険がちがっても同じです。", "健康保険（会社員）も国民健康保険（自営業など）も、6〜69歳の窓口は3割です。",
      "健康保険法74条1号と国民健康保険法42条1号は、どちらも70歳になった月までを3割（国保は小学校に入ってから）としています。",
      ["40歳の会社員と40歳の自営業の人。窓口の割合は？", "健康保険と国民健康保険。50歳の窓口の割合は？", "会社員と自営業で、60歳の窓口の割合はちがう？"], "どちらも3割", ["会社員だけ1割", "自営業だけ1割", "会社員3割・自営業2割", "どちらも1割", "どちらも払わない", "会社員は3割で、自営業は1割で済む", "どちらも1割で、あとから精算する"]),
    F("shogai", 1, "kouki", "koukaku", "65〜74歳でも障害の認定で後期高齢者医療に入る", "75歳より前でも入る人がいます。", "65〜74歳で一定の障害の状態にあると広域連合の認定を受けた人も、後期高齢者医療に入ります（高確法50条2号）。",
      "高確法50条2号で、65歳以上75歳未満で一定の障害の状態にあると認定を受けた人も、後期高齢者医療の被保険者です。",
      ["75歳より前に後期高齢者医療に入れるのは？", "後期高齢者医療に入る65〜74歳の人は？", "75歳未満で後期高齢者医療の被保険者になるのは？"], "65〜74歳で一定の障害の認定を受けた人", ["60歳で仕事をやめた人", "70歳になった人はみんな", "子どもがいない人", "40歳以上の人はみんな", "海外に住む人", "65〜74歳で要介護の認定を受けた人はみんな", "65〜74歳で年金を受け取っている人はみんな"]),
    // ---- むずかしい ----
    T("p6", 2, "小学1年生になった6歳の子（入学した後の6月）", 3, "gensoku", "6歳に達する日以後の最初の3月31日は過ぎました。", ["kokuho", "kenpo"]),
    T("p6m", 2, "6歳になった年長の子（小学校に入る前の2月）", 2, "mishugaku", "6歳でも、最初の3月31日はまだです。", ["kokuho", "kenpo"]),
    T("p69", 2, "69歳の会社員", 3, "gensoku", "70歳になる前です。", ["kenpo"]),
    T("p73", 2, "73歳で、現役並みの所得の区分に当たる人", 3, "zenki", "70歳〜74歳で、現役並みの所得です。", ["kokuho", "kenpo"]),
    T("p74", 2, "74歳で、現役並みの所得の区分ではない人", 2, "zenki", "75歳の前です。", ["kokuho", "kenpo"]),
    T("p76", 2, "76歳で、現役並みの所得の区分に当たる人", 3, "kouki", "75歳以上で、現役並みの所得です。", ["koukaku"]),
    T("p68", 2, "68歳で障害の認定を受け、後期高齢者医療に入った人（所得は一定以上ではない）", 1, "kouki", "後期高齢者医療に入っています。", ["koukaku"]),
    T("p75", 2, "75歳になったばかりで、所得が一定以上（現役並みではない）の人", 2, "kouki", "75歳からは後期高齢者医療です。", ["koukaku"]),
    F("m70", 2, "korei", "kokuho", "2割になるのは70歳になった月の次の月から", "その月のうちは、まだ3割です。", "70歳からの2割は、70歳に達する日がある月の次の月からです（国民健康保険法42条3号・健康保険法74条2号）。",
      "国民健康保険法42条と健康保険法74条は、「70歳に達する日の属する月の翌月以後」を2割としています。その月までは3割です。",
      ["70歳からの2割負担は、いつから？", "3割から2割に変わるのは、いつから？", "70歳の人の窓口が2割になる時期は？"], "70歳に達する日がある月の次の月から", ["70歳に達する日がある月から", "70歳になる年の4月から", "71歳の誕生日から", "70歳になる年の1月から", "65歳の誕生日から", "70歳に達する日がある月の次の次の月から", "70歳に達した次の年の4月から"]),
    F("m6", 2, "kodomo", "kokuho", "子どもの2割は6歳に達する日以後の最初の3月31日まで", "小学校に入る前の日までです。", "子どもの2割は、6歳に達する日以後の最初の3月31日までです（国民健康保険法42条2号・健康保険法110条）。",
      "国民健康保険法42条2号と健康保険法110条2項は、「6歳に達する日以後の最初の3月31日以前」を2割（給付は8割）としています。",
      ["子どもの窓口の2割は、いつまで？", "小さな子の2割負担が終わるのは？", "子どもが3割になるのは、何の後から？"], "6歳に達する日以後の最初の3月31日まで", ["6歳の誕生日まで", "3歳の誕生日まで", "中学校に入るまで", "12歳の誕生日まで", "20歳になるまで", "7歳に達する日以後の最初の3月31日まで", "小学校に入る日以後の最初の3月31日まで"]),
    F("k75", 2, "kouki", "koukaku", "75歳に達したときから後期高齢者医療", "月の始まりを待ちません。", "75歳以上の人は、75歳に達したときに後期高齢者医療の被保険者になります（高確法52条1号）。",
      "高確法52条1号で、区域に住む人は、75歳に達したときに後期高齢者医療の被保険者の資格を取ります。",
      ["75歳の人が後期高齢者医療に入るのは、いつ？", "後期高齢者医療の資格を取るのはいつ？", "75歳になる人が後期高齢者医療の被保険者になる時は？"], "75歳に達したとき", ["75歳になる年の4月1日", "75歳に達した月の次の月", "76歳に達したとき", "75歳になる年の1月1日", "自分で申しこんだ日"]),
    F("genyaku", 2, "korei", "kokuho", "70〜74歳で3割は現役並みの所得の区分の人", "所得で決まります。", "70〜74歳でも、現役並みの所得の区分に当たる人は3割です（国民健康保険法42条4号・健康保険法74条3号）。",
      "70〜74歳でも、所得（報酬）が政令の額以上なら3割です。国保では、同じ世帯の加入者の所得で決まり、本人の所得が高くなくても当たることがあります（42条4号）。",
      ["70〜74歳で窓口が3割になるのは？", "72歳で3割を払うのは、どんな人？", "70歳を過ぎても3割になる人は？"], "現役並みの所得の区分に当たる人", ["持病がある人", "一人で住んでいる人", "初めて病院へ行く人", "子どもがいる人", "大きな病院へ行く人", "年金のほかに収入が少しでもある人はみんな", "入院が3日をこえた人はみんな"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "p30|2026-11-24:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    freshNow = freshTag(tag, FRESH_FROM);
    const p = k.make(rng(seedOf(tag)), k.lv);
    freshNow = false;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2027-01-02 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2027-01-02";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const FWR = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, LEVELS, RANGE, ORGS: LEVELS, MEDIA, stageOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = FWR; else root.FWR = FWR;
})(typeof self !== "undefined" ? self : this);
