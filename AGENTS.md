# AGENTS.md

窓口は何割？：人の年齢と所得の区分を見て、病院の窓口で払う割合（1割・2割・3割）を当てる1日5問の学習ゲーム。正解したら、どの決まり（6歳〜69歳のきほん・小学校に入る前の子・70〜74歳・後期高齢者医療）に当たるかも選ぶ。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（28種類×3000問：選び肢・答えは1つ・答えと2段目が法律の決まりどおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は e-Gov 法令検索の国民健康保険法42条・健康保険法74条と110条・高齢者の医療の確保に関する法律（高確法）48条・50条・52条・67条に書いてあることだけ（2026-11-24 に読んだ。要点は共有フォルダ games/futan-research.md）。種類を足すときも条文を読み、`qa/run.mjs` の表（`PEOPLE` と `rule()`・`FACT`）にも足す。
- 扱うのは、病院の窓口で払う割合（一部負担金の割合）だけ。医療費控除（医療費控除いくら？ iryohi-ikura）・年金・保険料の額と重ねない。自治体の子どもの医療費の助成（地域ごとにちがう）・所得の区分の金額（政令で決まり、変わることがある）は答えにしない。
- 言い方：遊び方と「このゲームについて」と README に、問題の人は練習のための例で本物の人ではないこと・助成は入れていないことを置く（QA が見る）。
- 問題は2つの形。人の問題（`p<年齢>`）は、窓口の割合（1割・2割・3割の3つ）を選び、正解したら2段目でどの決まり（4つ）に当たるかを選ぶ。答えは QA が data.js と別に書いた `rule()` で確かめる。しくみの問題は答え1つとまちがい2〜3つで、2段目は無い。2回目のヒントはまちがいを消して2つにしぼり、要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- 法律が変わったら（割合・年齢の境目）、条文を読み直して data.js と QA の表を直す（shared-workflows の freshness.md に載せる）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「どの決まりに当たる？」・復習（1→3→7日後）。記録 `fwr-v1`・文字 `fwr-fs`・復習 `fwr-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は星の等級よみ（toukyu-yomi）から写した（ひな形の部品は `node scripts/new-game.mjs` で入れた）。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
- 2027-01-02 から上級の種類は前の日と重ならないよう回して選ぶ（`hardPick`。5種類から3つをでたらめに選ぶと前の日と6割重なったため。足りない種類は「ふつう」から1つ足す。今日のむずかしい1問は上級の3種類のほかから選ぶ）。それより前の日の問題は変えない。QA が3年分で見る。
