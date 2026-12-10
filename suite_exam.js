/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）データ分析刑事・一匹狼の事件簿
 */
(function initCh6DetectiveSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-detective';
    const PASSCODE = '因果関係は不明だが、ちゅ〜るには即座に反応する猫';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'データ分析刑事・一匹狼の事件簿',
                chapter: 6,
                charName: '一匹狼刑事（※完全室内飼い）',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'データ分析刑事・一匹狼の事件簿',
        chapter: 6,
        unitTitle: '相関と因果・散布図・回帰直線（最小二乗法と残差）',
        charName: '一匹狼刑事（※完全室内飼い）',
        mascotSrc: './avatar_wolfcat.jpg',
        mascotQuote: '相関があるだけで因果と断定するなガル！交絡因子と外れ値と残差を暴け！',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: 'コタツ見習い巡査' },
            { minScore: 1000, title: '散布図捜査官' },
            { minScore: 2200, title: '擬似相関論破警部' },
            { minScore: 3400, title: '伝説の一匹狼統計刑事' }
        ],
        cramFormulas: [
            { head: '相関係数 r の範囲', body: '-1 ≦ r ≦ +1（+1近＝強い正、0近＝無相関、-1近＝強い負 ／ 1超は絶対不可！）' },
            { head: '相関 ≠ 因果（擬似相関）', body: 'アイス売上と水難事故のように、背後の第3変数（交絡因子：気温）が両方動かす！' },
            { head: '最小二乗法と残差', body: '残差 ＝ 実測値y − 予測値ŷ（縦のズレ！）／ 残差の2乗和を最小にするのが回帰直線！' },
            { head: '外れ値と外挿の罠', body: '外れ値1点でrや回帰直線が激変！データ範囲外を予測する「外挿」は危険！' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ'].includes(q.label)) {
                return { id: 'corr_read', name: '相関係数＆散布図よみちがい症', tip: '右上がり＝正、右下がり＝負、丸い雲＝無相関(0付近)！外れ値1点でrは大きく変わる！' };
            }
            if (['エ', 'オ'].includes(q.label)) {
                return { id: 'spurious', name: '相関＝因果早合点病', tip: '「AとBが一緒に動く」だけでは因果の証拠にならない！第3の交絡因子を疑え！' };
            }
            return { id: 'reg_resid', name: '最小二乗法・残差＆外挿ミス症', tip: '残差は垂線ではなく「y座標（縦）の差」！実測値 − 予測値 で符号も確認！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：散布図・相関係数 ＆ 外れ値1点の罠（2025共テ型）',
                badge: '3連散布図SVG・外れ値前後比較表（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：相関係数の範囲', body: '必ず <b>-1 ≦ r ≦ +1</b>！右上がり＝正、バラバラ＝無相関(0付近)、右下がり＝負！' },
                    { head: 'STEP 2：外れ値1点＆曲線の罠', body: 'たった1点の<b>外れ値</b>で r が激変！U字型曲線でも直線傾向がないので r ≈ <b>0</b>！' },
                    { head: 'STEP 3：散布図＋各軸箱ひげ図', body: '2025共テ頻出！2変数の相関と同時に<b>各変数の分布と外れ値</b>を一目で確認できる！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        2つの量的データの関係を点の位置で可視化した<strong>図1</strong>のようなグラフを <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。直線的な関係の強さを数値化した相関係数 <code>r</code> は必ず <span class="ls-blank-chip" id="ls-chip-1">イ</span> の範囲の値をとり、一方の変数が増えるともう一方も減る右下がりの関係（図1③）を <span class="ls-blank-chip" id="ls-chip-2">ウ</span> の相関という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📈 図1：相関係数 r の3パターン散布図 ＆ 表1：外れ値1点の影響（捜査データ）</div>
                        <div class="ls-img-figure">
                            <img src="./hero_detective.jpg" alt="データ分析刑事 一匹狼の事件簿" class="ls-img-thumb">
                            <svg class="ls-svg-light" viewBox="0 0 350 104" style="flex:1;min-width:220px;" aria-label="相関係数3連散布図">
                                <rect x="6" y="6" width="104" height="92" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
                                <text x="58" y="20" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1d4ed8">① 正の相関</text>
                                <circle cx="24" cy="76" r="3" fill="#2563eb"/><circle cx="38" cy="66" r="3" fill="#2563eb"/>
                                <circle cx="54" cy="56" r="3" fill="#2563eb"/><circle cx="70" cy="44" r="3" fill="#2563eb"/>
                                <circle cx="88" cy="32" r="3" fill="#2563eb"/>
                                <text x="58" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1e3a8a">r = +0.92</text>

                                <rect x="122" y="6" width="104" height="92" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
                                <text x="174" y="20" text-anchor="middle" font-size="9.5" font-weight="800" fill="#475569">② 無相関</text>
                                <circle cx="142" cy="36" r="3" fill="#64748b"/><circle cx="156" cy="72" r="3" fill="#64748b"/>
                                <circle cx="174" cy="50" r="3" fill="#64748b"/><circle cx="192" cy="34" r="3" fill="#64748b"/>
                                <circle cx="204" cy="68" r="3" fill="#64748b"/>
                                <text x="174" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155">r = +0.02</text>

                                <rect x="238" y="6" width="104" height="92" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
                                <text x="290" y="20" text-anchor="middle" font-size="9.5" font-weight="800" fill="#dc2626">③ 負の相関</text>
                                <circle cx="256" cy="32" r="3" fill="#ef4444"/><circle cx="272" cy="44" r="3" fill="#ef4444"/>
                                <circle cx="290" cy="55" r="3" fill="#ef4444"/><circle cx="308" cy="66" r="3" fill="#ef4444"/>
                                <circle cx="322" cy="76" r="3" fill="#ef4444"/>
                                <text x="290" y="92" text-anchor="middle" font-size="8.5" font-weight="700" fill="#991b1b">r = -0.91</text>
                            </svg>
                        </div>
                        <table class="ls-table" style="margin-top:8px;">
                            <thead><tr><th>データ条件（広告費xと来店数y）</th><th>相関係数 r</th><th>散布図の見え方</th></tr></thead>
                            <tbody>
                                <tr><td>全20店舗（外れ値1点を含む）</td><td class="hl-blank">+0.86</td><td>19店はバラバラだが右上の超巨大な1点だけ突出</td></tr>
                                <tr><td>外れ値1点を除外した19店舗</td><td class="hl-blank">+0.04</td><td>右上がり傾向は消失し、［エ］状態!</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>の捜査データでは、全20店舗で計算すると <code>r = +0.86</code> だが、極端な1店舗（外れ値）を除くと <code>r = +0.04</code> となり <span class="ls-blank-chip" id="ls-chip-3">エ</span> になった。このように相関係数はたった1点の <span class="ls-blank-chip" id="ls-chip-4">オ</span> に大きく左右されるため、数値だけで判断せず必ず図を描いて確認すべきである。また、U字型・逆U字型のように「曲線的な関係」があるデータでも、相関係数は直線関係しか測れないため <span class="ls-blank-chip" id="ls-chip-5">カ</span> に近い値になる。なお、散布図の各軸に箱ひげ図を併記する手法（共通テスト頻出）の利点は、2変数の関係と同時に <span class="ls-blank-chip" id="ls-chip-6">キ</span> を一目で把握できる点にある。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：2つの量的データを縦軸・横軸にプロットして関係を見るグラフ（図1）', opts: ['散布図', '帯グラフ', '円グラフ', 'レーダー図'], ans: 0, hint: '点が散らばって分布する様子を見るグラフ！', exp: '2つの量的変数の相関関係を確認する基本グラフが<strong>散布図</strong>です。' },
                    { label: 'イ', title: '空欄［イ］：相関係数 r がとり得る値の範囲', opts: ['-1 ≦ r ≦ 1', '0 ≦ r ≦ 1', '-100 ≦ r ≦ 100', '0 ≦ r ≦ ∞'], ans: 0, hint: '負の完全相関が -1、正の完全相関が +1 だよ！', exp: '相関係数 r は必ず <strong>-1 ≦ r ≦ 1</strong> の値をとります（1超えは計算ミス！）。' },
                    { label: 'ウ', title: '空欄［ウ］：図1③のように右下がり（xが増えるとyが減る）の関係', opts: ['負', '正', 'ゼロ', '二重'], ans: 0, hint: 'r = -0.91 のようにマイナス符号が付く相関！', exp: '一方の増加に伴い他方が減少する関係を<strong>負の相関</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：表1で外れ値1点を除外した結果（r = +0.04）が示す状態', opts: ['ほぼ無相関', '強い正の相関', '強い負の相関', '完全な因果関係'], ans: 0, hint: 'r が 0 に極めて近いときの関係！', exp: 'r = +0.04 は 0 に極めて近く、直線的な関係がない（<strong>ほぼ無相関</strong>）状態です。' },
                    { label: 'オ', title: '空欄［オ］：表1のように相関係数や回帰直線を大きく歪める極端な1データ', opts: ['外れ値', '中央値', '最頻値', '四分位値'], ans: 0, hint: '1点だけ遠くに離れた異常データ！', exp: '相関係数と回帰直線は<strong>外れ値</strong>1点の影響を強く受けるため、散布図での確認が不可欠です。' },
                    { label: 'カ', title: '空欄［カ］：U字型の曲線関係があるデータで相関係数 r を計算したときの値', opts: ['0', '+1', '-1', '+2'], ans: 0, hint: '相関係数は「直線的な」傾向しか測れないため、対称な曲線では打ち消し合うよ！', exp: 'U字型・凸型（前半正・後半負）は直線関係ではないため相関係数は <strong>0</strong> 付近になります。' },
                    { label: 'キ', title: '空欄［キ］：2025共テのように散布図の各軸に箱ひげ図を併記して同時に読み取れる情報', opts: ['各変数の分布と外れ値', 'データ作成者の年齢', 'ファイルの圧縮率', '通信プロトコル種別'], ans: 0, hint: '箱ひげ図は各変数単体の中央値・四分位範囲・外れ値を表すよ！', exp: '散布図＋各軸箱ひげ図により、2変数の関係と<strong>各変数の分布と外れ値</strong>を同時に把握できます。' }
                ]
            },
            {
                shortName: '類題2（応用）：擬似相関 ＆ 回帰直線（最小二乗法・残差・外挿）',
                badge: '擬似相関トライアングルSVG・回帰直線＆残差SVG（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：擬似相関と黒幕', body: '図1のとおり、アイス売上と熱中症を両方動かす「気温」が<b>交絡因子</b>！見かけの相関が<b>擬似相関</b>！' },
                    { head: 'STEP 2：最小二乗法と残差', body: '残差＝縦の差(実測y − 予測ŷ)。図2では 66 − (2×25+10) ＝ <b>+6個</b>！残差の2乗和を最小にする！' },
                    { head: 'STEP 3：範囲外＝外挿の危険', body: '観測10〜30℃の直線で50℃を予測する<b>外挿</b>は前提崩壊で大外れする！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>図1</strong>のように、アイス売上と熱中症搬送件数の間には強い正の相関があるが、「アイスを食べると熱中症になる」という直接の因果関係はない。このような見かけ上の相関を <span class="ls-blank-chip" id="ls-chip-0">ア</span> といい、双方に共通して影響を与えている「気温」のような第3の変数を <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🕵️ 図1：擬似相関（交絡因子）の構造 ＆ 図2：回帰直線 ŷ=2x+10 と残差・外挿警告</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：見かけの相関と黒幕</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 132" aria-label="擬似相関と交絡因子">
                                    <rect x="64" y="8" width="122" height="30" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/>
                                    <text x="125" y="27" text-anchor="middle" font-size="10" font-weight="800" fill="#92400e">黒幕［イ］: 気温上昇</text>
                                    <line x1="94" y1="38" x2="62" y2="76" stroke="#d97706" stroke-width="2.2"/>
                                    <line x1="156" y1="38" x2="188" y2="76" stroke="#d97706" stroke-width="2.2"/>
                                    <text x="58" y="60" font-size="8.5" font-weight="800" fill="#b45309">因果</text>
                                    <text x="180" y="60" font-size="8.5" font-weight="800" fill="#b45309">因果</text>
                                    <rect x="8" y="78" width="94" height="34" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="1.6"/>
                                    <text x="55" y="99" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1e3a8a">アイス売上増</text>
                                    <rect x="148" y="78" width="94" height="34" rx="6" fill="#fee2e2" stroke="#dc2626" stroke-width="1.6"/>
                                    <text x="195" y="99" text-anchor="middle" font-size="9.5" font-weight="800" fill="#991b1b">熱中症件数増</text>
                                    <line x1="104" y1="95" x2="146" y2="95" stroke="#64748b" stroke-width="1.8" stroke-dasharray="4 3"/>
                                    <text x="125" y="125" text-anchor="middle" font-size="9" font-weight="800" fill="#dc2626">直接の因果なし＝［ア］</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図2：回帰直線 ŷ = 2x + 10（観測10〜30℃）</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 132" aria-label="回帰直線と残差と外挿">
                                    <rect x="182" y="12" width="60" height="94" fill="#fee2e2" opacity="0.7"/>
                                    <text x="212" y="25" text-anchor="middle" font-size="8.5" font-weight="800" fill="#dc2626">範囲外</text>
                                    <text x="212" y="36" text-anchor="middle" font-size="8.5" font-weight="800" fill="#dc2626">［カ］危険</text>
                                    <line x1="28" y1="106" x2="240" y2="106" stroke="#334155" stroke-width="1.4"/>
                                    <line x1="28" y1="14" x2="28" y2="106" stroke="#334155" stroke-width="1.4"/>
                                    <line x1="36" y1="96" x2="232" y2="24" stroke="#2563eb" stroke-width="2.2"/>
                                    <circle cx="64" cy="84" r="3" fill="#0f172a"/>
                                    <circle cx="104" cy="74" r="3" fill="#0f172a"/>
                                    <circle cx="148" cy="36" r="4" fill="#dc2626"/>
                                    <line x1="148" y1="36" x2="148" y2="55" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="3 2"/>
                                    <text x="142" y="29" text-anchor="end" font-size="8.5" font-weight="800" fill="#dc2626">実測(25,66)</text>
                                    <rect x="130" y="61" width="52" height="14" rx="3" fill="#ffffff" stroke="#fca5a5" stroke-width="1"/>
                                    <text x="156" y="71" text-anchor="middle" font-size="8" font-weight="800" fill="#dc2626">残差［オ］</text>
                                    <text x="40" y="120" font-size="8.5" fill="#475569">10℃</text>
                                    <text x="140" y="120" font-size="8.5" fill="#475569">25℃</text>
                                    <text x="205" y="120" font-size="8.5" fill="#dc2626">50℃</text>
                                </svg>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        次に<strong>図2</strong>は、気温 <code>x</code> からアイスの売上個数 <code>y</code> を予測する回帰直線 <code>ŷ = 2x + 10</code> である。この回帰直線は、各データ点と直線上の予測値との縦の差（残差）の <span class="ls-blank-chip" id="ls-chip-2">ウ</span> を最小にする <span class="ls-blank-chip" id="ls-chip-3">エ</span> 法によって求められる。気温 <code>x = 25</code>℃ の日に実際の売上が 66 個だった場合、予測値は 60 個なので、残差（実測値 − 予測値）は <span class="ls-blank-chip" id="ls-chip-4">オ</span> 個となる。なお、観測データの範囲（10〜30℃）を大きく超えた 50℃ の売上をこの直線で強引に予測する行為を <span class="ls-blank-chip" id="ls-chip-5">カ</span> といい、予測精度が急落する危険がある。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：直接の因果関係がないのに別の要因のせいで生じる見かけの相関（図1）', opts: ['擬似相関', '正の因果', '完全相関', '相互排他'], ans: 0, hint: 'ニセモノ（擬似）の相関関係という意味の重要用語！', exp: '第3の要因によって生じる見かけだけの相関を<strong>擬似相関</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：アイス売上と熱中症件数の双方に影響を与える「気温」のような第3変数（図1）', opts: ['交絡因子', '従属変数', '標準誤差', '基底係数'], ans: 0, hint: '2つの変数に絡み合って擬似相関を生み出す背後要因！', exp: '両方の変数に影響を与え擬似相関を引き起こす第3の要因を<strong>交絡因子</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：回帰直線を決定する際に最小化する「残差」の統計量', opts: ['2乗の総和', '単純な総和', '積の平方根', '最大値のみ'], ans: 0, hint: '正負の残差が打ち消し合わないよう2乗してから全部足し合わせるよ！', exp: '各点の残差（y座標の差）の<strong>2乗の総和</strong>が最小になる直線を求めます。' },
                    { label: 'エ', title: '空欄［エ］：残差の2乗和を最小にして回帰直線を求める標準手法', opts: ['最小二乗', '最大公約', 'モンテカルロ', '二分探索'], ans: 0, hint: '「二乗」和を「最小」にする手法そのままの名前！', exp: '残差の2乗和を最小にする回帰直線の求め方を<strong>最小二乗法</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：図2で気温 x=25℃（予測値60個）、実測売上66個のときの残差（個）', opts: ['+6', '-6', '+16', '+60'], ans: 0, hint: '残差 ＝ 実測値 y − 予測値 ŷ ＝ 66 − 60 だよ！', exp: '予測値 ŷ = 2×25 + 10 = 60。実測値 66 との差は 66 − 60 ＝ <strong>+6個</strong> です。' },
                    { label: 'カ', title: '空欄［カ］：観測データの範囲外（50℃など）へ回帰直線を延長して予測すること（図2）', opts: ['外挿', '内挿', '層別', '標本化'], ans: 0, hint: 'データ範囲の内側が「内挿」、外側へはみ出す予測が「外挿」！', exp: '観測範囲の外側を予測する<strong>外挿</strong>（がいそう）は、前提関係が崩れて大外れする危険があります。' }
                ]
            },
            {
                shortName: '類題3（2027予想）：残差プロット(±3σ) ＆ 因果関係3条件・時系列の移動平均',
                badge: '残差プロット±3σ SVG・因果3条件＆移動平均表（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：残差 ＝ 実測値 − 推定値', body: '<code>ŷ = 4x + 20</code> で <code>x=10</code> なら推定60、実測75なら残差は <b>+15</b>！予測が良いほど 0 の水平線付近に集まる！' },
                    { head: 'STEP 2：±3σ ラインの外側を正確に数える', body: '図1の赤破線 <code>±12(±3σ)</code> の外側にあるのは <b>+15 と -14 の2個</b>！（+11は内側なので数えない！）' },
                    { head: 'STEP 3：因果3条件 ＆ 移動平均（2026追試型）', body: '因果＝相関＋<b>逆因果</b>の否定＋<b>第三の要因</b>の否定！3日移動平均 <code>[12, 24, 18]</code> は 54÷3 ＝ <b>18</b>（短期ノイズ除去）！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        2026年追試験・最新進研模試で注目される<strong>残差プロット</strong>・<strong>因果関係3条件</strong>・<strong>時系列の移動平均</strong>を検証しよう。単回帰直線 <code>ŷ = 4x + 20</code> において、<code>x = 10</code> の観測データの実際値（実測値）が <code>75</code> であったとき、残差（<code>実測値 − 推定値</code>）は <span class="ls-blank-chip" id="ls-chip-0">ア</span> である。回帰直線の当てはまり（予測精度）が高いほど、残差プロットの点群は <span class="ls-blank-chip" id="ls-chip-1">イ</span> 傾向を示す。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📉 図1：残差プロット（標準偏差 σ=4 → ±3σ = ±12）＆ 表1：因果3条件・移動平均チェック</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：±3σ（赤破線 ±12）を超える外れ値は［ウ］個</div>
                                <svg class="ls-svg-light" viewBox="0 0 264 134" aria-label="残差プロットと3シグマ外れ値図">
                                    <line x1="30" y1="12" x2="30" y2="116" stroke="#334155" stroke-width="1.3"/>
                                    <line x1="30" y1="64" x2="252" y2="64" stroke="#2563eb" stroke-width="1.6"/>
                                    <!-- ±3σ (±12 -> 1pt=3px -> y=28, y=100) -->
                                    <line x1="30" y1="28" x2="252" y2="28" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3"/>
                                    <line x1="30" y1="100" x2="252" y2="100" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3"/>
                                    <text x="26" y="31" text-anchor="end" font-size="7.5" font-weight="800" fill="#dc2626">+12</text>
                                    <text x="26" y="67" text-anchor="end" font-size="7.5" font-weight="800" fill="#2563eb">0</text>
                                    <text x="26" y="103" text-anchor="end" font-size="7.5" font-weight="800" fill="#dc2626">-12</text>
                                    <text x="250" y="23" text-anchor="end" font-size="7.5" font-weight="800" fill="#dc2626">+3σ (+12)</text>
                                    <text x="250" y="112" text-anchor="end" font-size="7.5" font-weight="800" fill="#dc2626">-3σ (-12)</text>
                                    <!-- 正常8点（内側） -->
                                    <circle cx="52" cy="58" r="3.2" fill="#0f172a"/>
                                    <circle cx="76" cy="72" r="3.2" fill="#0f172a"/>
                                    <circle cx="102" cy="54" r="3.2" fill="#0f172a"/>
                                    <circle cx="122" cy="31" r="3.2" fill="#0f172a"/><text x="122" y="42" text-anchor="middle" font-size="7" fill="#475569">+11</text>
                                    <circle cx="148" cy="78" r="3.2" fill="#0f172a"/>
                                    <circle cx="170" cy="60" r="3.2" fill="#0f172a"/>
                                    <circle cx="212" cy="70" r="3.2" fill="#0f172a"/>
                                    <circle cx="236" cy="56" r="3.2" fill="#0f172a"/>
                                    <!-- 外れ値2点（±12の外側） -->
                                    <circle cx="188" cy="19" r="4.5" fill="#dc2626" stroke="#fef08a" stroke-width="1.4"/>
                                    <text x="188" y="13" text-anchor="middle" font-size="7.5" font-weight="900" fill="#dc2626">+15</text>
                                    <circle cx="90" cy="106" r="4.5" fill="#dc2626" stroke="#fef08a" stroke-width="1.4"/>
                                    <text x="90" y="121" text-anchor="middle" font-size="7.5" font-weight="900" fill="#dc2626">-14</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：因果3条件 ＆ 移動平均チェック</div>
                                <table class="ls-table">
                                    <thead><tr><th>検証項目</th><th>注目ポイント・計算例</th></tr></thead>
                                    <tbody>
                                        <tr><td>因果条件②</td><td class="hl-blank">時間順が逆（［エ］）</td></tr>
                                        <tr><td>因果条件③</td><td class="hl-blank">［オ］の背後関与</td></tr>
                                        <tr><td>3日移動平均</td><td class="hl-blank">連続3日 [12, 24, 18] → ［カ］</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        <strong>図1</strong>（残差の標準偏差 <code>σ = 4</code>、<code>±3σ = ±12</code>）において、<code>±3σ</code> の赤破線の外側にプロットされている外れ値候補のデータは <span class="ls-blank-chip" id="ls-chip-2">ウ</span> 個である。また、2変数間に因果関係があると結論づけるには、相関の存在に加えて「かぜ薬を飲むから発熱する」ではなく「発熱するからかぜ薬を飲む」といった <span class="ls-blank-chip" id="ls-chip-3">エ</span> でないこと、および共通の <span class="ls-blank-chip" id="ls-chip-4">オ</span> がないことの計3条件を検証する必要がある。さらに、日別データ <code>[12, 24, 18]</code> に対し中心日の前後±1日（3日分）の移動平均を求めると、値と役割の組合せは <span class="ls-blank-chip" id="ls-chip-5">カ</span> である。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：回帰直線 ŷ = 4x + 20 で x = 10・実測値 75 のときの残差（実測 − 推定）', opts: ['+15', '-15', '+35', '+60'], ans: 0, hint: 'まず推定値 ŷ = 4×10 + 20 = 60 を求め、実測値 75 から引くよ！', exp: '推定値 60、残差 ＝ 75 − 60 ＝ <strong>+15</strong> です（引き算の向きに注意！）。' },
                    { label: 'イ', title: '空欄［イ］：回帰直線の予測精度が高いときに残差プロットが示す点群の形状', opts: ['0 の水平線付近に狭くランダムに集まる', '右上がりの急な直線上にすべて一直線に並ぶ', 'すべて正の領域だけに偏って大きく広がる', 'データの個数が半分に減少して曲線を描く'], ans: 0, hint: '予測と実測の誤差が0に近いほど、0のライン付近にギュッと集まるよ！', exp: '誤差が小さいほど残差は <strong>0 の水平線付近に狭くランダムに集まる</strong> 形状になります。' },
                    { label: 'ウ', title: '空欄［ウ］：図1で ±3σ（±12）の赤破線より外側にある外れ値データ点の個数', opts: ['2', '3', '1', '4'], ans: 0, hint: '+11 は +12 より内側だよ！赤破線の完全に外側にある赤丸を数えよう！', exp: '+12より上の <strong>+15</strong> と、-12より下の <strong>-14</strong> の計 <strong>2個</strong> です。' },
                    { label: 'エ', title: '空欄［エ］：原因と結果の向きを取り違えている状態（例：薬を飲むから発熱すると誤認）', opts: ['逆因果（時間的順序の誤り）', '外挿（観測範囲外の推定）', '多重共線（説明変数の重複）', '桁落ち（有効数字の減少）'], ans: 0, hint: '原因と結果が「逆」になっている因果の取り違え！', exp: '本来は「発熱→服薬」なのに向きを取り違える誤りを<strong>逆因果（時間的順序の誤り）</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：因果関係の3条件において相関・時間的順序とあわせて否定すべき要因', opts: ['第三の要因（交絡因子）の存在', '相関係数が負の値である事実', '標本サイズが100を超える条件', '平均値と中央値の一致する点'], ans: 0, hint: '両方の変数を裏から同時に動かす共通の黒幕！', exp: '因果関係3条件は①相関 ②時間的順序 ③<strong>第三の要因（交絡因子）</strong>がないことです。' },
                    { label: 'カ', title: '空欄［カ］：連続3日データ [12, 24, 18] の前後±1日（3日移動平均）の値と役割', opts: ['18（短期ノイズをならして全体傾向を見る平滑化手法）', '24（最大値だけを抜き出して短期ノイズを強調する手法）', '54（3日間の値をすべて足し上げて累積和を広げる手法）', '12（最小値だけで代表させてデータの外れ値を消す手法）'], ans: 0, hint: '(12 ＋ 24 ＋ 18) ÷ 3 ＝ 54 ÷ 3 ＝ ？ 短期的なブレをならす平滑化手法だよ！', exp: '(12＋24＋18)÷3 ＝ <strong>18</strong>！移動平均は短期のブレをならして全体傾向を見る平滑化手法です（幅を広げると滑らかになる一方、両端で計算できない日数が増えます）。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'det-rp1', tab: '答案1：相関＝因果の暴走', student: '🎩 短絡シャディ社長の答案',
                intro: '「靴のサイズが大きい小学生ほど漢字テストが高い(r=+0.82)」を盛大に誤読！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '全小学生を調べたら「靴のサイズ」と「漢字得点」に r=+0.82 の強い正の相関があったぞ。', isWrong: false },
                    { text: '強い正の相関があるので「大きな靴を履くことが得点上昇の直接原因だ」と断定したぞ！', isWrong: true },
                    { text: '同じ学年（年齢）で層別すると相関はほぼ消える（黒幕の交絡因子＝年齢）。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 一匹狼刑事らしく「相関≠因果」で論破せよ！',
                tsukkomiOpts: [
                    '相関関係と因果関係は別物！背後に「学年（年齢）」という交絡因子がある擬似相関だ！',
                    '相関係数が +0.8 以上なら数学的に100%因果関係が証明されたことになる！',
                    '靴のサイズと漢字力は負の相関なので逆に小さい靴を履くべきだ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'spurious', name: '相関＝因果早合点病', tip: '相関があっても即因果ではない！必ず第3の交絡因子を疑え！' },
                exp: '相関があっても即因果ではない！第3の<strong>交絡因子</strong>（年齢・気温等）の有無を必ず検証します。'
            },
            {
                id: 'det-rp2', tab: '答案2：残差＝垂線距離の誤解', student: '📐 図形オタク猫の答案',
                intro: '最小二乗法で最小化する「残差」の向きを取り違えている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '散布図から説明変数 x で目的変数 y を予測する回帰直線を引いたニャ。', isWrong: false },
                    { text: '最小二乗法では、各点から直線へ垂直に下ろした垂線（斜め最短距離）を残差にするニャ！', isWrong: true },
                    { text: '正しくは同じ x 座標での実測値 y と直線上の予測値 ŷ の縦方向の差が残差だニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 共テ模試超頻出の「残差の向き」を訂正せよ！',
                tsukkomiOpts: [
                    '残差は垂線ではなく、同じx座標での縦の差（実測値y − 予測値ŷ）だ！',
                    '残差は同じy座標での横の差（x座標の差）だけを使う決まりだ！',
                    '残差は必ずプラスになるので2乗せずそのまま足して最小化する！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'reg_resid', name: '残差方向（垂線⇔縦差）混同症', tip: '最小二乗法の残差＝同じxにおける縦の差（y − ŷ）！' },
                exp: '共通テスト模試でも出題された重要罠！残差は垂線ではなく<strong>同じxでの縦方向（y座標）の差</strong>です。'
            },
            {
                id: 'det-rp3', tab: '答案3：相関係数 r = +1.45 事件', student: '🧮 電卓暴走ねこの答案',
                intro: 'あり得ない相関係数をドヤ顔で提出してきた！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '共分散と各標準偏差から2変数の相関係数 r を手計算したガル。', isWrong: false },
                    { text: '答えが +1.45 になったので「+1.0よりさらに強いウルトラ正の相関だ」と報告したガル！', isWrong: true },
                    { text: '相関係数は必ず -1〜+1 の範囲に収まるため、即座に検算すべきだったガル…。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 相関係数 r の絶対範囲を突きつけろ！',
                tsukkomiOpts: [
                    '相関係数 r は必ず -1 ≦ r ≦ +1 の範囲！+1.45 は確実に計算ミスだ！',
                    'データ件数が100件を超えると相関係数は +1 を超えることがある！',
                    '相関係数は 0 から +2 の範囲なので +1.45 は中程度の相関だ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'corr_read', name: '相関係数レンジ逸脱症', tip: '相関係数 r は必ず -1 ≦ r ≦ +1！1超えは100%計算ミス！' },
                exp: '相関係数 r は数学的に絶対値が 1 を超えることは絶対にありません（<strong>-1 ≦ r ≦ +1</strong>）。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '相関係数', text: '相関係数 r がとり得る正しい範囲は？', o: ['-1≦r≦1', '0≦r≦1', '-10≦r≦10', 'r≧0'], a: 0 },
                { tag: '散布図', text: 'r = -0.89 が示す散布図の傾向は？', o: ['強い負の相関', '強い正の相関', 'ほぼ無相関', '計算エラー'], a: 0 },
                { tag: '相関vs因果', text: 'アイス売上と熱中症のように黒幕「気温」が作る相関は？', o: ['擬似相関', '直接因果', '完全無相関', '層別相関'], a: 0 },
                { tag: '黒幕', text: '擬似相関の背後に潜む第3の共通要因を何という？', o: ['交絡因子', '残差値', '四分位差', '外挿点'], a: 0 },
                { tag: '回帰分析', text: '残差の2乗和を最小にして回帰直線を求める手法は？', o: ['最小二乗法', 'モンテカルロ法', '二分探索法', 'ハフマン法'], a: 0 },
                { tag: '残差', text: '予測値60・実測値68のとき、残差(実測−予測)は？', o: ['+8', '-8', '+128', '+60'], a: 0 },
                { tag: '予測の罠', text: '観測データ範囲の外側を回帰直線で予測する危険行為は？', o: ['外挿', '内挿', '標本化', '量子化'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 相関係数の範囲', q: '相関係数 r の値がとり得る最小値と最大値の組合せは？', choices: ['① 0 〜 1', '② -1 〜 +1', '③ -100 〜 +100', '④ 0 〜 ∞'], ans: 1, exp: '相関係数 r は必ず -1 ≦ r ≦ +1！1を超えたら即計算ミス！' },
            { badge: 'LIVE Q2 // 擬似相関', q: '「アイス売上」と「熱中症件数」のような見かけ上の相関を何という？', choices: ['① 負の相関', '② 擬似相関', '③ 完全相関', '④ 最小二乗相関'], ans: 1, exp: '黒幕「気温」＝交絡因子によって生じる「擬似相関」！' },
            { badge: 'LIVE Q3 // 残差の向き', q: '最小二乗法で最小化する「残差」は、各点と回帰直線のどの方向の差？', choices: ['① 直線への垂線距離', '② 横方向(x座標の差)', '③ 縦方向(y座標の差：実測y−予測ŷ)', '④ 原点からの距離'], ans: 2, exp: '垂線ではなく「同じxにおける縦方向(y)の差」！共テ模試超頻出！' },
            { badge: 'LIVE Q4 // 残差計算', q: '回帰直線 ŷ = 3x + 5 で x=10 の日、実測が32だった。残差は？', choices: ['① -3', '② +3', '③ +35', '④ -32'], ans: 0, exp: '予測値 ŷ=35、残差＝実測32 − 予測35 ＝ -3！' },
            { badge: 'LIVE Q5 // 外挿の罠', q: '観測データの範囲外へ回帰直線を伸ばして予測する行為を何という？', choices: ['① 内挿', '② 外挿', '③ 層別', '④ 量子化'], ans: 1, exp: '範囲内が内挿、範囲外が「外挿」（前提崩壊で精度急落の危険！）' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
