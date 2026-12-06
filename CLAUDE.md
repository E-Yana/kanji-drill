# かんじドリル（小4）— このアプリの説明（Claude向け）

小学4年生の漢字「書き取り」アプリ。iPadで使う。公開サイト: https://e-yana.github.io/kanji-drill/
子どもの学習記録はiPadの中にしか無く、外から書き込めない。**問題を足したい時は `inbox.json` に書き足す**。
アプリは開くたびにこのファイルを読み、新しい問題を「間違えた漢字」（最優先）として自動で入れる。

## 間違えた漢字を足す手順（Macが無くてもできる）
1. `inbox.json` の `problems` の末尾に、次の形で足す。**id は既存の最大番号の次**（例: 最後が `m-0035` なら `m-0036`）。一度使った id は使い回さない
   `{ "id": "m-0036", "prompt": "目を{__}ます", "answer": "覚", "reading": "さ", "word": "覚ます" }`
2. 例文の「書く場所」は `{__}` にする（`(__)` や `＿` は不可）。`answer` は空欄に入る漢字（送りがなも含める）、`reading` は読み、`word` は答え合わせで見せる語
3. 公開リポジトリなので、名前・学校名・住所などは書かない。例文は教材の語句だけにする
4. コミットして公開する。web版Claude Codeは別の枝にpushするため、**GitHubで「マージ」を押すと公開される**。公開後、iPadでアプリを開くと自動で入る
5. 取り込み済みの問題を直したい時は、同じ id を書き換えず（取り込み済みの id は二度と読まれない）、下の `fixes` に足す

## 写真から取り込む（2026-10-25〜・v22・コピペ不要）
- claude.ai アプリに写真を貼る → スキル `kanji-photo-to-json` が JSON 配列にして、Drive の「漢字Apps」に `kanji_drill_import_<日時>.json` を置く（Drive コネクタの create_file・変換なし）
- アプリは起動時・画面に戻った時・開いている間3分おき（v23〜。30秒以内の連続は間引く）と、管理画面の「📥 ドライブから とりこむ」で、受け口の `import_list` で取り込み待ちを読み、貼り付けと同じ `importFromText` に通す（検査に掛かった行は編集カードへ）→ `import_done` でゴミ箱へ。ドライブの設定（`kanjiDrill_driveSync`）が無い端末では何もしない
- 読んだファイルの Drive id は `store.meta.driveImportSeen`（直近50件）。解釈できた時点で足し、取り込みと同じ保存に乗せる＝ゴミ箱移動が失敗しても二重に入らない。JSON として読めないファイルは消さず、名前を出す
- 通信の形は `drive_import.js`（`window.DriveImport`・試験 `tests/drive_import_test.js`）。ファイル名の約束 `kanji_drill_import_*.json` は受け口・スキルと同じ文字列
- Drive のフォルダ id はこのリポジトリ（公開）に書かない

## 取り込み済みの問題を直す（2026-10-24〜・v20）
- iPadの中の問題（取り込み分）は、`inbox.json` の `fixes` に足すと次の起動で直る。id・学習記録・要復習の印は残る
  `{ "match": { "prompt": "車に{__}。", "answer": "乗" }, "set": { "prompt": "車に{__}る。" } }`
- `match` は端末にある例文＋答えの完全一致（端末の中身は Drive の `kanji_drill_latest.json` の `state.imported` で見る）。`set` で変えられるのは prompt・answer・reading・word だけ
- 直した後は一致しなくなるので、残しておいても二重には直らない。直した結果が別の問題と重なる時・`{__}` が無い時は飛ばす
- 同梱の `kanji_data.js`・`grade3_data.js` は id が固定なので、そのファイルを直接直す（版上げが要る）
- 直したら `node tools/check_problems.js inbox.json` で「止める」0件を確かめる

## 問題の検査（2026-10-24〜・v21）
- 検査は `problem_fix.js` の `checkProblem`（1か所）。段階は「止める」（空欄・答え・読みの形の崩れ、送りがな抜け、答えの漢字が語に無い）と「確認」（答えを入れた文に語が無い・「〜す」で終わる・手がかりが薄い・語が空）
- 使う場所：①管理画面の貼り付け／1問追加＝検査に掛かった行は取り込まず「たしかめて とりこむ」の編集カードへ（別キー `kanjiDrill_pendingImport`・バックアップ対象外・再読み込みでも残る）②取り込み済みの一覧＝⚠印と「なおす」（id・学習記録は残る）③GitHub Actions（`.github/workflows/test.yml`）＝push・PRで全試験＋inbox の検査④`node tools/check_problems.js <inbox.json｜バックアップJSON｜配列>`＝「止める」があれば終了コード1
- ルールを変えたら `tests/fixtures/problem_cases.json`（10/24の実例11件＋正しい問題）に見本を足し、`for f in tests/*_test.js; do node "$f" || exit 1; done`
- ⚠️ 検査は配当学年の外の漢字を見ない。かな交じり（衣ふく）は「確認」に出るが正しい

## ホームのれんぞく欄と「できた／おやすみ」（2026-11-01〜・v25）
- 処理は `week.js`（`window.DrillWeek`・試験 `tests/week_test.js`）。**都道府県ドリル `progress.js` の `studyDates`・`recentDays`・`shownStreak`・`stepRestKind`（と補助の日付関数）の写し**＝`backup.js` と同じ扱いで、ずれたら両方直す
- 🔥の数字は `shownStreak`（最後が今日か昨日なら `meta.streak`、休み明け・記録なしは 0）。保存値 `meta.streak` は変えない。バックアップ要約の `streak` も表示値、`lastStudyDate` はそのまま
- 7日の●○は id が `v-` で始まらないカード（漢字）の `history` の日付だけ。ことばクイズは数えない（連続日数を数えるのが漢字テストだけなので）
- `renderHome` は問題0件の時、`stepRestKind` で「✅ きょうの ぶん できた」（＋おわったよ！の案内）か「💤 きょうは おやすみ」に分け、ボタンに `rest` クラス（灰色）。ことばクイズも同様（「🗣 ことばクイズ できた！」／「🗣 ことばは おやすみ」）
- 旧表示（問題0件を一律「問題なし」と出す文言）は廃止。やり終えた日が「おやすみ」に見える不具合の原因だった

## ホームの「すすみぐあい」（2026-11-01〜・v26）
- 処理は `home_progress.js`（`window.KanjiHomeProgress.bandCounts`・試験 `tests/home_progress_test.js`）。`week.js` と違い**漢字ドリル専用**（他アプリへの写しは無い）
- 3色の意味：mastered＝箱4以上（「⭐ おぼえた」＝`masteredCount` と同じ基準）／practicing＝`history` が1回以上で箱3以下／unseen＝カードが無い、または `history` が空。問題の id で `store.progress` を引く
- `renderHomeProgress`（`renderHome` から呼ぶ）が4本（3年＝`GRADE3_PROBLEMS`／4年もとから＝`SEED_PROBLEMS`／学校のドリル＝`store.imported`／ことば＝`VOCAB_PROBLEMS`）を出す。ことばの id は "v-" 付きのまま引く。全体0件の行は出さない
- 色は style.css の `.band-seg.mastered`（`--main`）・`.practicing`（`#8fb0d6`）・下地の灰（`#e3e8ef`）。`state` とバックアップの形は変えていない

## 守ること
- `app.js` の `APP_VERSION` と `sw.js` の `CACHE` は対で上げる（アプリ本体を変えた時だけ。`inbox.json` だけの更新は不要）
- `priority_data.js` は旧・非公開の控え（git管理外）。新しい問題は入れない

## バックアップ兼きろく（2026-10-17〜）
- ホームの「きろくを ほぞん」で `kanji_drill_backup_YYYY-MM-DD.json`（`app`・`format`・`summary`＝読む用・`state`＝復元用）。処理は `backup.js`（都道府県と同一内容）、試験は `node tests/backup_test.js`
- `kanjiDrill_lastBackup`＝受け口が ok を返した日、または共有/ダウンロードを**実行した日**。Driveに入った保証は受け口 ok の時のみ。旧 `store.meta.lastBackup` は読むだけ
- `kanjiDrill_driveSync`＝`{url, token}` のJSON（ドライブ設定欄で入れる）。記録 `kanjiDrill_v1` とは別キー。値をコード・ログ・コミットに書かない。ドライブ送信が失敗した時は保存日を記録せず共有も自動で開かず、次のタップで従来の共有/ダウンロード
- 受け口は Apps Script「学習アプリ受け口」（3アプリ共用・`tani_drill/CLAUDE.md` 参照）
- 復元前の退避は `kanjiDrill_v1_restore_<日付>[_n]`（新しい2本だけ残る）。戻したい時は、その値を `kanjiDrill_v1` に書き戻す
- 復元しても `inboxSeen` は合算しない（バックアップ後に足した inbox の問題は復元後に取り込み直される）
- 結果画面の自動送信（v24〜）：漢字・ことばクイズの結果画面に入ったら、ドライブ設定済みの時だけ裏で送る（`autoBackupToDrive`・入口は `enterResultScreen`）。仕様は `.claude/rules/home-apps.md` の自動送信の行と同じ。写真の取り込み（`driveImportBusy`）とは旗が別

## 効果音（2026-11-07〜・v27）
- `sound.js`（`window.DrillSound`: correct/wrong/soft/isOn/setOn）。Web Audio で合成（音声ファイルなし・音量 gain 0.15）。ON/OFF は localStorage の `kanjiDrill_sound`（既定オン・バックアップ/復元の対象外）。ホームの「おと」ボタンで切替
- 鳴らす場所: `gradeCurrent`（○=correct／×=soft）と `selectVocabChoice`（correct/wrong）。自己採点の×はブザーにせず柔らかい音（soft）にする（正直に×を押しにくくしない）
- iPadのマナー/消音スイッチがオンだと Web Audio は鳴らない。AudioContext は最初に鳴らす時に作る

## ことばクイズの「もういちど」（2026-12-06〜・v31）
- 本編（今日の語）を終えた時、×だった語があれば、同じ回の最後に同じ3択を答えを隠して1回ずつ出し直す（選択肢は並べ替え直す）。進み具合は「もういちど 1 / 2」。都道府県 v20（⑥の再出題）と同じ型
- 再出題の結果は SRS（箱・`history`・`wrongCount`）にも `store.vocabMistakes` にも、結果画面の点数にも入れない。別の保存先 `store.vocabRetryLog`（直近20件 `{date, id, word, ok}`・日をまたいで残す・SRSの判定には使わない）にだけ残す。バックアップ summary では `vocabRetry`。`STATE_VERSION` は動かさない
- 処理は `vocab_retry.js`（`window.VocabRetry`・試験 `tests/vocab_retry_test.js`）。セッションの形は `store.vocabSession.retry = {ids, index, results}`。途中で閉じても再出題の続きから出る。壊れた retry（ids に無い語・index 超過・形の崩れ）は飛ばして本編の結果へ進む。日付が変われば vocabSession ごと捨てる（今まで通り）
- 「その日の分が終わったか」は `week.js` の `sessionFinished`（都道府県 `progress.js` の写し）で見る。再出題が残っている間はホームが「つづきをする」のまま（問題0件の日も「できた」にならない）。`stepRestKind`・ホーム・結果画面の「つづけて」導線はすべてこれ経由
- `backup.js`（都道府県と同一内容）は触っていない
