/* ============================================================================
   データ分析刑事 一匹狼の事件簿 (main.js)
   情報I 第6章 共通テスト完全対応（散布図・外れ値・箱ひげ図・クロス集計・擬似相関・回帰直線・残差）
   ============================================================================ */

(() => {
    'use strict';

    /* ===== ユーティリティ ===== */
    const $id = (id) => document.getElementById(id);
    const wolfFix = (suffix = '！') =>
        `<span class="wolf-strike">ニャ${suffix}</span><span class="wolf-fix">ガル${suffix}</span>`;

    function setHtml(id, html) {
        const el = $id(id);
        if (el) el.innerHTML = html;
    }

    function setText(id, text) {
        const el = $id(id);
        if (el) el.textContent = text;
    }

    function showFeedback(id, html, isOk) {
        const el = $id(id);
        if (!el) return;
        el.innerHTML = html;
        el.className = `feedback-box show ${isOk ? 'ok' : 'ng'}`;
    }

    function hideFeedback(id) {
        const el = $id(id);
        if (!el) return;
        el.className = 'feedback-box';
        el.innerHTML = '';
    }

    /* ===== 選択肢シャッフル ＆ 昇進試験・均等分散バランス配置 ===== */
    function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function buildBalancedSlots(count, optionCount = 4) {
        const slots = [];
        const fullSets = Math.floor(count / optionCount);
        const rem = count % optionCount;
        for (let s = 0; s < fullSets; s++) {
            for (let k = 0; k < optionCount; k++) slots.push(k);
        }
        if (rem > 0) {
            const extra = shuffleArray(Array.from({ length: optionCount }, (_, k) => k)).slice(0, rem);
            slots.push(...extra);
        }
        return shuffleArray(slots);
    }

    function buildBalancedExamOptions(q, targetSlot) {
        const correctText = q.opts[q.ans];
        const distractors = shuffleArray(q.opts.filter((_, idx) => idx !== q.ans));
        const ordered = distractors.slice();
        ordered.splice(targetSlot, 0, correctText);
        return { ordered, ansIdx: targetSlot };
    }

    /* ===== オーディオエンジン（BGM初期OFF / SE初期ON / ハードボイルドWeb Audioシンセ） ===== */
    class DetectiveAudio {
        constructor() {
            this.ctx = null;
            this.bgmEnabled = false; // デフォルトOFF厳守
            this.seEnabled = true;
            this.bgmTimer = null;
            this.stepIdx = 0;
        }

        ensureCtx() {
            if (!this.ctx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) this.ctx = new Ctx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        tone(freq, dur = 0.12, type = 'triangle', gainVal = 0.14, delay = 0) {
            if (!this.seEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime + delay;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        bgmNote(freq, dur, type, gainVal) {
            if (!this.bgmEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        toggleBgm(btn) {
            this.bgmEnabled = !this.bgmEnabled;
            if (btn) {
                btn.textContent = this.bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
                btn.classList.toggle('is-on', this.bgmEnabled);
                btn.setAttribute('aria-pressed', String(this.bgmEnabled));
            }
            if (this.bgmEnabled) {
                this.ensureCtx();
                this.startBgmLoop();
            } else {
                this.stopBgmLoop();
            }
        }

        toggleSe(btn) {
            this.seEnabled = !this.seEnabled;
            if (btn) {
                btn.textContent = this.seEnabled ? '🔊 SE: ON' : '🔇 SE: OFF';
                btn.classList.toggle('is-on', this.seEnabled);
                btn.setAttribute('aria-pressed', String(this.seEnabled));
            }
            if (this.seEnabled) this.playClick();
        }

        startBgmLoop() {
            this.stopBgmLoop();
            // 探偵ジャズ風ウォーキングベース（Dm7 -> G7 -> Cm7 -> A7）
            const bassLine = [
                146.83, 174.61, 220.00, 196.00,
                196.00, 246.94, 293.66, 261.63,
                130.81, 155.56, 196.00, 174.61,
                110.00, 138.59, 164.81, 155.56
            ];
            const chordHit = [293.66, 349.23, 261.63, 220.00];
            this.bgmTimer = setInterval(() => {
                if (!this.bgmEnabled) return;
                const b = bassLine[this.stepIdx % bassLine.length];
                this.bgmNote(b, 0.28, 'triangle', 0.065);
                if (this.stepIdx % 4 === 0) {
                    const c = chordHit[Math.floor(this.stepIdx / 4) % chordHit.length];
                    this.bgmNote(c, 0.42, 'sine', 0.035);
                    this.bgmNote(c * 1.2, 0.42, 'sine', 0.025);
                }
                this.stepIdx++;
            }, 340);
        }

        stopBgmLoop() {
            if (this.bgmTimer) {
                clearInterval(this.bgmTimer);
                this.bgmTimer = null;
            }
        }

        playClick() { this.tone(620, 0.06, 'triangle', 0.13); }
        playDragPop(r) {
            const f = 360 + Math.max(0, (r + 1) / 2) * 440;
            this.tone(f, 0.05, 'sine', 0.08);
        }
        playSuccess() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
                this.tone(f, 0.14, 'triangle', 0.16, i * 0.06);
            });
        }
        playWrong() {
            this.tone(210, 0.16, 'sawtooth', 0.16, 0);
            this.tone(165, 0.24, 'sawtooth', 0.16, 0.13);
        }
        playRulerSlash() {
            this.tone(150, 0.08, 'sawtooth', 0.22, 0);
            this.tone(880, 0.16, 'square', 0.12, 0.05);
            this.tone(1174.66, 0.24, 'triangle', 0.16, 0.12);
        }
        playPasteSqueeze() {
            if (!this.seEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(340, t);
                osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
                g.gain.setValueAtTime(0.15, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + 0.11);
            } catch (e) {}
        }
        playFanfare() {
            const seq = [
                { f: 523.25, t: 0.00, d: 0.14 },
                { f: 659.25, t: 0.13, d: 0.14 },
                { f: 783.99, t: 0.26, d: 0.14 },
                { f: 1046.5, t: 0.40, d: 0.45 }
            ];
            seq.forEach(n => this.tone(n.f, n.d, 'triangle', 0.18, n.t));
        }
    }

    const audio = new DetectiveAudio();

    /* ===== アプリ全体状態 ===== */
    const state = {
        currentScreen: 'title',
        unlocked: { case1: true, case2: false, case3: false, case4: false, case5: false },
        completed: { case1: false, case2: false, case3: false, case4: false, case5: false },
        misses: 0,
        examPerfect: false
    };

    const STEP_ORDER = ['case1', 'case2', 'case3', 'case4', 'case5'];

    function updateStepper() {
        const pills = document.querySelectorAll('#case-stepper .step-pill');
        pills.forEach(pill => {
            const key = pill.dataset.step;
            const isUnlocked = !!state.unlocked[key];
            const isDone = !!state.completed[key];
            const isActive = state.currentScreen === key;
            pill.disabled = !isUnlocked;
            pill.classList.toggle('active', isActive);
            pill.classList.toggle('done', isDone && !isActive);
        });
    }

    function showScreen(name) {
        state.currentScreen = name;
        document.querySelectorAll('.screen').forEach(sec => {
            sec.classList.toggle('active', sec.id === `screen-${name}`);
        });
        updateStepper();
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (name === 'case1') drawCase1();
        if (name === 'case2') drawCase2Boxplot();
        if (name === 'case4') drawCase4();
    }

    /* ===== 虎の巻モーダル（LegoUI活用） ===== */
    const TORA_TABS = [
        {
            label: '📈 散布図・相関',
            html: `
                <div class="tora-card">
                    <h4>相関係数 r の範囲と読み方</h4>
                    <p><span class="tora-formula">-1 &lt;= r &lt;= 1</span> の値をとる（単位はなし）。</p>
                    <ul>
                        <li><strong>r が +1 に近い</strong>：強い正の相関（右上がり）</li>
                        <li><strong>r が -1 に近い</strong>：強い負の相関（右下がり）</li>
                        <li><strong>r が 0 に近い</strong>：直線的な相関が弱い（無相関）</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>共通テスト超頻出の2大トラップ</h4>
                    <ul>
                        <li><strong>外れ値の影響</strong>：たった1個の極端なデータで <code>r</code> が大きく歪む！必ず散布図を目で確認する。</li>
                        <li><strong>非線形関係</strong>：U字型（放物線）のように強い関係があっても、直線でなければ <code>r</code> は0に近くなる。</li>
                    </ul>
                </div>
            `
        },
        {
            label: '📦 箱ひげ・クロス',
            html: `
                <div class="tora-card">
                    <h4>箱ひげ図の5数要約＆記号（2025/2026本試ド真ん中）</h4>
                    <ul>
                        <li>左端から順に <strong>最小値・第1四分位数(Q1)・中央値(Q2)・第3四分位数(Q3)・最大値</strong>。</li>
                        <li>各区間にデータが<strong>約25%ずつ</strong>入る。よって<strong>「中央値以上（以下）」は必ず半数（50%）以上</strong>！</li>
                        <li><strong>四分位範囲 (IQR)</strong> = <span class="tora-formula">Q3 - Q1</span>（真ん中50%の散らばり。外れ値に影響されにくい）。</li>
                        <li><strong>平均値（×印）</strong>は外れ値（○印）に引っ張られやすい。右に外れ値があると <strong>平均値 &gt; 中央値</strong> になりやすい。</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>クロス集計表（層別分析）と行比率の重要性</h4>
                    <p>全体合計の<strong>単純集計</strong>だけを見ると、グループ構成比の変化で逆の傾向に見えることがある（シンプソン現象）。属性別に分ける<strong>クロス集計</strong>を行い、各行の合計に対する割合（<strong>行比率</strong>）で比較することで真実を確認する。</p>
                </div>
            `
        },
        {
            label: '📏 擬似相関・交絡',
            html: `
                <div class="tora-card">
                    <h4>相関関係 ≠ 因果関係</h4>
                    <p>2つの変数 A・B の相関係数 <code>r</code> が高くても、「Aが原因でBが起きた」とは限らない！</p>
                    <ul>
                        <li><strong>擬似相関</strong>：直接の因果はないのに、見た目上強い相関が出ること。</li>
                        <li><strong>交絡因子（第3の変数）</strong>：AとBの<strong>両方</strong>に影響を与えている隠れた黒幕（例：夏の気温、年齢、人口など）。</li>
                    </ul>
                </div>
            `
        },
        {
            label: '💣 回帰直線・残差',
            html: `
                <div class="tora-card">
                    <h4>単回帰直線と最小二乗法（2026本試・追試頻出）</h4>
                    <p>回帰式：<span class="tora-formula">y = ax + b</span>（<code>a</code>：傾き＝xが1増えたときのyの増加予測量、<code>b</code>：切片）。</p>
                    <p>各データ点と直線の縦のズレ（<strong>残差 = 実測値 - 予測値</strong>）の2乗の和を最小にする手法を<strong>最小二乗法</strong>という。</p>
                </div>
                <div class="tora-card">
                    <h4>回帰直線の上側／下側の意味</h4>
                    <ul>
                        <li><strong>直線より上にある点</strong>：実測値 &gt; 予測値（残差がプラス）</li>
                        <li><strong>直線より下にある点</strong>：実測値 &lt; 予測値（残差がマイナス）</li>
                    </ul>
                </div>
            `
        }
    ];

    let toraModal = null;
    if (window.LegoUI) {
        toraModal = window.LegoUI.createToraModal({
            modalId: 'detective-tora-modal',
            title: '📘 データ分析刑事の虎の巻（情報I 第6章 公式・頻出まとめ）',
            tabs: TORA_TABS
        });
    }

    /* ========================================================================
       事件①：散布図 ＆ 相関係数ドラッグ捜査（＋外れ値1個の罠）
       ======================================================================== */
    const case1 = {
        step: 'A', // 'A' or 'B'
        fixedPoints: [
            { x: 14, y: 18 },
            { x: 34, y: 36 },
            { x: 64, y: 62 },
            { x: 86, y: 84 }
        ],
        dragPoints: [
            { x: 22, y: 78 },
            { x: 44, y: 16 },
            { x: 58, y: 84 },
            { x: 78, y: 24 }
        ],
        outlierPoint: { x: 8, y: 94 },
        outlierActive: false,
        outlierExcludedOnce: false,
        draggingIdx: -1,
        quizDone: false
    };

    function calcStats(pts) {
        const n = pts.length;
        if (n < 2) return { r: 0, a: 0, b: 50 };
        let sx = 0, sy = 0;
        pts.forEach(p => { sx += p.x; sy += p.y; });
        const mx = sx / n;
        const my = sy / n;
        let sxx = 0, syy = 0, sxy = 0;
        pts.forEach(p => {
            const dx = p.x - mx;
            const dy = p.y - my;
            sxx += dx * dx;
            syy += dy * dy;
            sxy += dx * dy;
        });
        const denom = Math.sqrt(sxx * syy);
        const r = denom > 1e-9 ? sxy / denom : 0;
        const a = sxx > 1e-9 ? sxy / sxx : 0;
        const b = my - a * mx;
        return { r, a, b };
    }

    function getCase1AllPoints() {
        const pts = [...case1.fixedPoints, ...case1.dragPoints];
        if (case1.step === 'B' && case1.outlierActive) {
            pts.push(case1.outlierPoint);
        }
        return pts;
    }

    function getCase1Pad() {
        return { left: 54, right: 24, top: 24, bottom: 44 };
    }

    function case1DataToCanvas(canvas, dx, dy) {
        const pad = getCase1Pad();
        const w = canvas.width - pad.left - pad.right;
        const h = canvas.height - pad.top - pad.bottom;
        return {
            cx: pad.left + (dx / 100) * w,
            cy: pad.top + (1 - dy / 100) * h
        };
    }

    function case1CanvasToData(canvas, cx, cy) {
        const pad = getCase1Pad();
        const w = canvas.width - pad.left - pad.right;
        const h = canvas.height - pad.top - pad.bottom;
        const dx = Math.max(4, Math.min(96, ((cx - pad.left) / w) * 100));
        const dy = Math.max(4, Math.min(96, (1 - (cy - pad.top) / h) * 100));
        return { x: dx, y: dy };
    }

    function describeR(r) {
        const c = Math.round(r * 100);
        if (c >= 85) return { text: '🔥 超強い正の相関！（証拠レベル）', color: '#0f766e' };
        if (c >= 60) return { text: '📈 やや強い正の相関', color: '#14b8a6' };
        if (c >= 25) return { text: '↗ 弱い正の相関', color: '#d97706' };
        if (c > -25) return { text: '☁️ ほぼ無相関（バラバラ）', color: '#64748b' };
        if (c > -60) return { text: '↘ 弱い負の相関', color: '#ea580c' };
        return { text: '📉 強い負の相関', color: '#dc2626' };
    }

    function drawCase1() {
        const canvas = $id('canvas-case1');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const pad = getCase1Pad();
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, W, H);

        // グリッド
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let v = 0; v <= 100; v += 20) {
            const p = case1DataToCanvas(canvas, v, v);
            ctx.beginPath();
            ctx.moveTo(p.cx, pad.top);
            ctx.lineTo(p.cx, H - pad.bottom);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(pad.left, p.cy);
            ctx.lineTo(W - pad.right, p.cy);
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(v), p.cx, H - pad.bottom + 16);
            ctx.textAlign = 'right';
            ctx.fillText(String(v), pad.left - 8, p.cy + 4);
        }

        // 軸
        ctx.strokeStyle = '#172136';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pad.left, pad.top);
        ctx.lineTo(pad.left, H - pad.bottom);
        ctx.lineTo(W - pad.right, H - pad.bottom);
        ctx.stroke();

        // 軸ラベル
        ctx.fillStyle = '#172136';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('怪しい夜の巡回回数 x（回）', pad.left + plotW / 2, H - 8);
        ctx.save();
        ctx.translate(16, pad.top + plotH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('消えたまぐろ缶 y（個）', 0, 0);
        ctx.restore();

        // 統計量計算＆回帰直線描画（表示値と判定値を小数第2位丸めで完全統一）
        const allPts = getCase1AllPoints();
        const { r, a, b } = calcStats(allPts);
        const rCents = Math.round(r * 100);
        const rDisp = rCents === 0 ? 0 : rCents / 100;

        ctx.save();
        ctx.beginPath();
        ctx.rect(pad.left, pad.top, plotW, plotH);
        ctx.clip();
        const pStart = case1DataToCanvas(canvas, 0, a * 0 + b);
        const pEnd = case1DataToCanvas(canvas, 100, a * 100 + b);
        ctx.strokeStyle = rCents >= 85 ? '#0f766e' : '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(pStart.cx, pStart.cy);
        ctx.lineTo(pEnd.cx, pEnd.cy);
        ctx.stroke();
        ctx.restore();

        // 固定点（紺ピン）
        case1.fixedPoints.forEach(pt => {
            const p = case1DataToCanvas(canvas, pt.x, pt.y);
            ctx.beginPath();
            ctx.arc(p.cx, p.cy, 7, 0, Math.PI * 2);
            ctx.fillStyle = '#1e3a8a';
            ctx.fill();
            ctx.strokeStyle = '#172136';
            ctx.lineWidth = 2;
            ctx.stroke();
        });

        // ドラッグ点（赤ピン）
        case1.dragPoints.forEach((pt, idx) => {
            const p = case1DataToCanvas(canvas, pt.x, pt.y);
            ctx.beginPath();
            ctx.arc(p.cx, p.cy, case1.draggingIdx === idx ? 12 : 10, 0, Math.PI * 2);
            ctx.fillStyle = case1.step === 'A' ? '#dc2626' : '#0f766e';
            ctx.fill();
            ctx.strokeStyle = '#172136';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(idx + 1), p.cx, p.cy + 3.5);
        });

        // 外れ値点（STEP Bのみ）
        if (case1.step === 'B') {
            const op = case1DataToCanvas(canvas, case1.outlierPoint.x, case1.outlierPoint.y);
            ctx.save();
            ctx.globalAlpha = case1.outlierActive ? 1.0 : 0.25;
            ctx.beginPath();
            ctx.arc(op.cx, op.cy, 13, 0, Math.PI * 2);
            ctx.fillStyle = '#7c3aed';
            ctx.fill();
            ctx.strokeStyle = '#172136';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★', op.cx, op.cy + 4.5);

            ctx.fillStyle = '#6d28d9';
            ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(case1.outlierActive ? '特例データ(外れ値)' : '除外中(クリックで戻す)', op.cx + 16, op.cy + 4);
            ctx.restore();
        }

        // UI数値反映（丸め後の単一基準 rDisp / rCents で表示・ラベル・ボタン活性を完全一致）
        const rStr = (rDisp >= 0 ? '+' : '') + rDisp.toFixed(2);
        setText('case1-r-val', rStr);
        const rPin = $id('case1-r-pin');
        if (rPin) {
            const pct = Math.max(0, Math.min(100, ((rDisp + 1) / 2) * 100));
            rPin.style.left = `${pct}%`;
        }
        const desc = describeR(rDisp);
        const statusEl = $id('case1-r-status');
        if (statusEl) {
            statusEl.textContent = desc.text;
            statusEl.style.background = desc.color;
        }

        const submitA = $id('btn-case1-submitA');
        if (submitA && case1.step === 'A') {
            submitA.disabled = rCents < 85;
            submitA.classList.toggle('pulse-cta', rCents >= 85);
        }
    }

    function initCase1Events() {
        const canvas = $id('canvas-case1');
        if (!canvas) return;

        const getPos = (ev) => {
            const rect = canvas.getBoundingClientRect();
            const sx = canvas.width / rect.width;
            const sy = canvas.height / rect.height;
            return {
                cx: (ev.clientX - rect.left) * sx,
                cy: (ev.clientY - rect.top) * sy
            };
        };

        canvas.addEventListener('pointerdown', (ev) => {
            const { cx, cy } = getPos(ev);

            if (case1.step === 'B') {
                const op = case1DataToCanvas(canvas, case1.outlierPoint.x, case1.outlierPoint.y);
                if (Math.hypot(cx - op.cx, cy - op.cy) <= 22) {
                    toggleCase1Outlier();
                }
                return;
            }

            let hit = -1;
            case1.dragPoints.forEach((pt, idx) => {
                const p = case1DataToCanvas(canvas, pt.x, pt.y);
                if (Math.hypot(cx - p.cx, cy - p.cy) <= 22) hit = idx;
            });
            if (hit !== -1) {
                case1.draggingIdx = hit;
                canvas.setPointerCapture(ev.pointerId);
                audio.playClick();
                drawCase1();
            }
        });

        canvas.addEventListener('pointermove', (ev) => {
            if (case1.draggingIdx === -1 || case1.step !== 'A') return;
            const { cx, cy } = getPos(ev);
            const d = case1CanvasToData(canvas, cx, cy);
            case1.dragPoints[case1.draggingIdx] = d;
            drawCase1();
        });

        const endDrag = () => {
            if (case1.draggingIdx !== -1) {
                const { r } = calcStats(getCase1AllPoints());
                audio.playDragPop(r);
                case1.draggingIdx = -1;
                drawCase1();
            }
        };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        const autoBtn = $id('btn-case1-auto');
        if (autoBtn) {
            autoBtn.addEventListener('click', () => {
                audio.playClick();
                case1.dragPoints = [
                    { x: 24, y: 26 },
                    { x: 46, y: 48 },
                    { x: 56, y: 58 },
                    { x: 76, y: 74 }
                ];
                drawCase1();
            });
        }

        const submitA = $id('btn-case1-submitA');
        if (submitA) {
            submitA.addEventListener('click', () => {
                audio.playSuccess();
                startCase1StepB();
            });
        }

        const toggleOutlierBtn = $id('btn-case1-toggle-outlier');
        if (toggleOutlierBtn) {
            toggleOutlierBtn.addEventListener('click', toggleCase1Outlier);
        }
    }

    function startCase1StepB() {
        case1.step = 'B';
        case1.outlierActive = true;
        setText('case1-sub-badge', 'STEP 2/2：外れ値1個の罠');
        setText('case1-caption', '🚨 紫色の★特例ピン（外れ値）をクリック、または右のボタンで除外してみよう！');

        const talk = $id('case1-talk');
        if (talk) talk.className = 'talk-strip villain';
        const av = $id('case1-avatar');
        if (av) av.src = './avatar_shady.jpg';
        setText('case1-speaker', '🎩 シャディ社長（割り込み）');
        setHtml('case1-line', 'フン！『巡回8回なのに94缶爆買いしたセレブ猫』を1匹混ぜたら <code>r</code> はガタ落ちだ！相関ゼロだからシロだな！');

        const areaA = $id('case1-stepA-area');
        const areaB = $id('case1-stepB-area');
        if (areaA) areaA.style.display = 'none';
        if (areaB) areaB.style.display = 'block';
        hideFeedback('case1-feedback');
        drawCase1();
    }

    function toggleCase1Outlier() {
        case1.outlierActive = !case1.outlierActive;
        audio.playRulerSlash();
        const btn = $id('btn-case1-toggle-outlier');
        if (btn) {
            btn.textContent = case1.outlierActive
                ? '🔍 外れ値（★特例データ）を除外してみる'
                : '↩️ 外れ値（★特例データ）を戻して比較する';
        }
        drawCase1();

        if (!case1.outlierActive && !case1.outlierExcludedOnce) {
            case1.outlierExcludedOnce = true;
            const talk = $id('case1-talk');
            if (talk) talk.className = 'talk-strip';
            const av = $id('case1-avatar');
            if (av) av.src = './avatar_wolfcat.jpg';
            setText('case1-speaker', '🕵️ 一匹狼刑事');
            setHtml('case1-line', `見たか！たった1個の外れ値を取り除いただけで <code>r</code> が一気に元へ戻った${wolfFix('！')}仕上げのチェックだ！`);
            renderCase1Quiz();
        }
    }

    function renderCase1Quiz() {
        const wrap = $id('case1-quiz-wrap');
        const optsEl = $id('case1-quiz-opts');
        if (!wrap || !optsEl) return;
        wrap.style.display = 'block';
        optsEl.innerHTML = '';

        const opts = shuffleArray([
            { text: '相関係数 r は外れ値1個の影響を強く受けるため、必ず散布図も確認する', ok: true },
            { text: '相関係数 r は外れ値の影響をまったく受けない頑丈な指標である', ok: false },
            { text: '相関係数 r は -100 から +100 の範囲をとる', ok: false }
        ]);

        opts.forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (case1.quizDone) return;
                if (o.ok) {
                    case1.quizDone = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('case1-feedback', `✅ <strong>事件① 論破成功！</strong> 相関係数 <code>r</code> は外れ値に弱く、しかも <code>-1 &lt;= r &lt;= 1</code> の直線関係しか測れません。必ず散布図とセットで見よう！`, true);
                    state.completed.case1 = true;
                    state.unlocked.case2 = true;
                    updateStepper();
                    const nr = $id('case1-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    state.misses++;
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('case1-feedback', '❌ おっと罠だ！今見た通り、外れ値1個で r は激変したぞ。もう1回選んでみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    /* ========================================================================
       事件②：箱ひげ図 ＆ クロス集計アリバイ崩し（2025/2026本試ド真ん中）
       ======================================================================== */
    const case2 = {
        showLabels: false,
        hideOutlier: false,
        boxStep: 0, // 0 -> Q1, 1 -> Q2, 2 -> done
        crossOpened: false,
        crossDone: false
    };

    const BOX_DATA = {
        A: { label: 'A組（ボクバナナ班）', min: 6, q1: 11, med: 15, q3: 19, max: 30, outlier: 65, meanFull: 20.0, meanClean: 15.4, color: '#f59e0b' },
        B: { label: 'B組（チルペンギン班）', min: 10, q1: 16, med: 21, q3: 26, max: 31, outlier: null, meanFull: 20.0, meanClean: 20.0, color: '#0ea5e9' }
    };

    function drawCase2Boxplot() {
        const canvas = $id('canvas-case2');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const padL = 42, padR = 24, padT = 32, padB = 46;
        const plotW = W - padL - padR;

        const valToX = (v) => padL + (v / 70) * plotW;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, W, H);

        // 縦グリッド（0〜70分）
        for (let v = 0; v <= 70; v += 10) {
            const x = valToX(v);
            ctx.strokeStyle = v === 20 ? '#dc2626' : '#e2e8f0';
            ctx.lineWidth = v === 20 ? 2 : 1;
            ctx.setLineDash(v === 20 ? [6, 4] : []);
            ctx.beginPath();
            ctx.moveTo(x, padT - 6);
            ctx.lineTo(x, H - padB);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = v === 20 ? '#dc2626' : '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(v), x, H - padB + 16);
        }

        // 20分ライン注釈
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('基準20分', valToX(20), 18);

        // 下軸
        ctx.strokeStyle = '#172136';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        ctx.fillStyle = '#172136';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('配達遅延時間（分）  ※ ×＝平均値 / ○＝外れ値', padL + plotW / 2, H - 10);

        const drawOne = (d, yCenter, hideOut) => {
            const boxH = 42;
            const yTop = yCenter - boxH / 2;
            const yBot = yCenter + boxH / 2;

            // グループ名（Q1/Q3ラベルと絶対に重ならない上段に配置）
            ctx.fillStyle = '#172136';
            ctx.font = 'bold 13px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(d.label, padL + 4, yTop - 22);

            // ひげ
            ctx.strokeStyle = '#172136';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(valToX(d.min), yCenter);
            ctx.lineTo(valToX(d.q1), yCenter);
            ctx.moveTo(valToX(d.q3), yCenter);
            ctx.lineTo(valToX(d.max), yCenter);
            // 最小・最大端バー
            ctx.moveTo(valToX(d.min), yCenter - 12);
            ctx.lineTo(valToX(d.min), yCenter + 12);
            ctx.moveTo(valToX(d.max), yCenter - 12);
            ctx.lineTo(valToX(d.max), yCenter + 12);
            ctx.stroke();

            // 箱（Q1〜Q3）
            const x1 = valToX(d.q1);
            const x3 = valToX(d.q3);
            ctx.fillStyle = d.color;
            ctx.globalAlpha = 0.35;
            ctx.fillRect(x1, yTop, x3 - x1, boxH);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#172136';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x1, yTop, x3 - x1, boxH);

            // 中央値ライン
            const xm = valToX(d.med);
            ctx.strokeStyle = '#991b1b';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(xm, yTop);
            ctx.lineTo(xm, yBot);
            ctx.stroke();

            // 平均値 ×
            const meanVal = hideOut ? d.meanClean : d.meanFull;
            const xMean = valToX(meanVal);
            ctx.strokeStyle = '#6d28d9';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(xMean - 6, yCenter - 6);
            ctx.lineTo(xMean + 6, yCenter + 6);
            ctx.moveTo(xMean + 6, yCenter - 6);
            ctx.lineTo(xMean - 6, yCenter + 6);
            ctx.stroke();

            // 平均値ラベル
            ctx.fillStyle = '#6d28d9';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`×${meanVal.toFixed(1)}`, xMean, yBot + 15);

            // 外れ値 ○
            if (d.outlier !== null && !hideOut) {
                const xo = valToX(d.outlier);
                ctx.beginPath();
                ctx.arc(xo, yCenter, 6, 0, Math.PI * 2);
                ctx.fillStyle = '#fef08a';
                ctx.fill();
                ctx.strokeStyle = '#dc2626';
                ctx.lineWidth = 2.5;
                ctx.stroke();

                ctx.fillStyle = '#dc2626';
                ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`外れ値(${d.outlier})`, xo - 14, yTop - 8);
            }

            // ラベルオーバーレイ
            if (case2.showLabels) {
                ctx.font = 'bold 10px "JetBrains Mono", monospace';
                ctx.fillStyle = '#0f766e';
                ctx.textAlign = 'right';
                ctx.fillText(`Q1=${d.q1}`, x1 + 4, yTop - 6);
                ctx.textAlign = 'left';
                ctx.fillText(`Q3=${d.q3}`, x3 - 4, yTop - 6);
                ctx.fillStyle = '#991b1b';
                ctx.textAlign = 'center';
                ctx.fillText(`中央=${d.med}`, xm, yBot + 29);
            }
        };

        drawOne(BOX_DATA.A, 112, case2.hideOutlier);
        drawOne(BOX_DATA.B, 232, false);
    }

    const CASE2_BOX_QUIZZES = [
        {
            prompt: '🎯 <strong>鑑識Q1/2（2026本試型）：</strong>「遅延が20分以上の配達が<strong>半数（50%）以上</strong>ある」と箱ひげ図から確実に言えるのは？',
            opts: [
                { text: 'B組（中央値が21分なので、データの50%以上が20分以上！）', ok: true },
                { text: 'A組（平均値が20分なので、必ず半分以上が20分以上！）', ok: false },
                { text: 'A組もB組も平均値が20分だから両方とも確実に半数以上！', ok: false }
            ],
            okMsg: '✅ <strong>大正解！</strong>「半数以上かどうか」を決めるのは平均値ではなく<strong>中央値</strong>！A組の中央値は15分（Q3でも19分）なので、20分以上は25%未満しかありません！'
        },
        {
            prompt: '🎯 <strong>鑑識Q2/2（2026追試型）：</strong>A組の平均値（×＝20.0分）が中央値（15分）より大きく右に引っ張られている最大の理由は？',
            opts: [
                { text: '65分という極端な外れ値（○）が平均値を押し上げているから', ok: true },
                { text: 'A組の箱の幅（四分位範囲）がB組より広すぎるから', ok: false },
                { text: '中央値はいつも平均値より小さくなる決まりだから', ok: false }
            ],
            okMsg: '✅ <strong>箱ひげ図アリバイ完全粉砕！</strong> 外れ値○を隠すとA組の平均は15.4分まで下がります。次はシャディの「単純集計のウソ」をクロス集計で暴くぞ！'
        }
    ];

    function renderCase2BoxQuiz() {
        const q = CASE2_BOX_QUIZZES[case2.boxStep];
        if (!q) return;
        setHtml('case2-q-prompt', q.prompt);
        const optsEl = $id('case2-box-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        shuffleArray(q.opts).forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('case2-box-feedback', q.okMsg, true);
                    case2.boxStep++;
                    if (case2.boxStep < CASE2_BOX_QUIZZES.length) {
                        const nextBtn = document.createElement('button');
                        nextBtn.type = 'button';
                        nextBtn.className = 'btn-teal';
                        nextBtn.style.marginTop = '8px';
                        nextBtn.textContent = '次の鑑識Q2へ →';
                        nextBtn.addEventListener('click', () => {
                            audio.playClick();
                            hideFeedback('case2-box-feedback');
                            renderCase2BoxQuiz();
                        });
                        optsEl.appendChild(nextBtn);
                    } else {
                        const goCross = document.createElement('button');
                        goCross.type = 'button';
                        goCross.className = 'btn-primary pulse-cta';
                        goCross.style.marginTop = '8px';
                        goCross.textContent = '🗂️ STEP 2/2（クロス集計の罠）へ進む →';
                        goCross.addEventListener('click', () => {
                            audio.playClick();
                            startCase2StepB();
                        });
                        optsEl.appendChild(goCross);
                    }
                } else {
                    state.misses++;
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('case2-box-feedback', '❌ シャディの口車に乗せられるな！箱ひげ図の赤い太線（中央値）と紫の×（平均値）を見比べるのだ！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    function startCase2StepB() {
        setText('case2-sub-badge', 'STEP 2/2：クロス集計（層別分析）');
        const stepA = $id('case2-stepA-area');
        const stepB = $id('case2-stepB-area');
        if (stepA) stepA.style.display = 'none';
        if (stepB) stepB.style.display = 'block';

        const talk = $id('case2-talk');
        if (talk) talk.className = 'talk-strip villain';
        const av = $id('case2-avatar');
        if (av) av.src = './avatar_shady.jpg';
        setText('case2-speaker', '🎩 シャディ社長（第2の言い訳）');
        setHtml('case2-line', '深夜パトロールを強化したら、全店舗のクレーム率が 18% → 21% に悪化したぞ！パトロールは逆効果だ！');
    }

    function initCase2Events() {
        const lblBtn = $id('btn-box-labels');
        if (lblBtn) {
            lblBtn.addEventListener('click', () => {
                audio.playClick();
                case2.showLabels = !case2.showLabels;
                lblBtn.textContent = case2.showLabels ? '🏷️ ラベルを隠す' : '🏷️ Q1・中央値・Q3ラベル表示';
                drawCase2Boxplot();
            });
        }

        const outBtn = $id('btn-box-outlier');
        if (outBtn) {
            outBtn.addEventListener('click', () => {
                audio.playRulerSlash();
                case2.hideOutlier = !case2.hideOutlier;
                outBtn.textContent = case2.hideOutlier ? '↩️ 外れ値○を戻す（平均20.0分）' : '🧪 A組の外れ値○を隠して実験';
                drawCase2Boxplot();
            });
        }

        const crossBtn = $id('btn-cross-toggle');
        if (crossBtn) {
            crossBtn.addEventListener('click', () => {
                if (case2.crossOpened) return;
                case2.crossOpened = true;
                audio.playRulerSlash();
                crossBtn.classList.remove('pulse-cta');
                crossBtn.textContent = '✅ 店舗サイズ別クロス集計に展開済み！';
                crossBtn.disabled = true;

                const cw = $id('table-cross-wrap');
                if (cw) cw.style.display = 'block';

                const talk = $id('case2-talk');
                if (talk) talk.className = 'talk-strip';
                const av = $id('case2-avatar');
                if (av) av.src = './avatar_wolfcat.jpg';
                setText('case2-speaker', '🕵️ 一匹狼刑事');
                setHtml('case2-line', `見ろ！大型店も小型店も両方5ポイント改善してる${wolfFix('！')}全体の割合が変わっただけのトリックだ！`);

                renderCase2CrossQuiz();
            });
        }

        renderCase2BoxQuiz();
    }

    function renderCase2CrossQuiz() {
        const optsEl = $id('case2-cross-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        const opts = shuffleArray([
            { text: '大型店・小型店ともクレーム率は改善したが、もともと率の高い大型店の調査割合が増えたため全体平均だけ悪化して見えた', ok: true },
            { text: 'パトロール強化は小型店だけで効果があり、大型店ではクレームが悪化していた', ok: false },
            { text: 'クロス集計をすると合計件数が変わってしまうため、単純集計だけを信じるべきである', ok: false }
        ]);

        opts.forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (case2.crossDone) return;
                if (o.ok) {
                    case2.crossDone = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('case2-cross-feedback', '✅ <strong>事件② 完全論破！</strong> 全体合計（単純集計）だけでは構成比の罠（シンプソン現象）を見抜けない。属性別の<strong>クロス集計（層別分析）</strong>が武器になるぞ！', true);
                    state.completed.case2 = true;
                    state.unlocked.case3 = true;
                    updateStepper();
                    const nr = $id('case2-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    state.misses++;
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('case2-cross-feedback', '❌ 表の数字をよく見よう！大型店は 30%→25%、小型店は 10%→5% とどちらも改善しているぞ！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    /* ========================================================================
       事件③：ダブル擬似相関 ＆ 交絡因子 論破法廷（回帰直線定規アタック）
       ======================================================================== */
    const CASE3_ROUNDS = [
        {
            badge: 'ROUND 1 / 2（夏の売上事件）',
            shadyLine: '「冷やしバナナジュースの売上」と「チルペンギンのエアコン故障件数」は <code>r = +0.91</code>！つまりボクバナナのせいでエアコンが壊れたんだ！',
            varA: '🍌 冷やしバナナジュース売上',
            varB: '🐧 エアコン故障件数',
            rBadge: 'r = +0.91（ウソ因果➡）',
            confounderLabel: '☀️ 猛暑日（気温の上昇）',
            cards: [
                { title: '☀️ 猛暑日（気温の上昇）', sub: '暑いとジュースが売れ、同時にエアコン酷使で故障も増える', ok: true },
                { title: '🍌 バナナの皮の滑りやすさ', sub: 'エアコンの室外機とは直接関係なさそう', ok: false },
                { title: '🐱 一匹狼刑事の昼寝時間', sub: '毎日14時間固定なので変動しない', ok: false },
                { title: '📦 段ボール箱の在庫数', sub: '気温やジュース売上を同時に動かす要因ではない', ok: false }
            ],
            okMsg: '📏 <strong>定規論破成功！</strong> 暑い日（交絡因子）が「ジュース売上」と「エアコン故障」の<strong>両方</strong>を増やしただけの<strong>擬似相関</strong>だ！'
        },
        {
            badge: 'ROUND 2 / 2（猫ヒゲとテスト事件）',
            shadyLine: '小学生〜高校生全体で見ると「猫のヒゲの長さ」と「情報Iのテストの点数」は <code>r = +0.88</code>！ヒゲを伸ばせば共通テスト満点だ！',
            varA: '🐱 猫のヒゲの長さ',
            varB: '📝 情報Iテストの点数',
            rBadge: 'r = +0.88（ウソ因果➡）',
            confounderLabel: '🎂 年齢（成長・学年）',
            cards: [
                { title: '🎂 年齢（成長・学年）', sub: '成長するとヒゲも伸び、同時に学力・学習範囲も上がる', ok: true },
                { title: '🐟 高級まぐろペーストの塩分', sub: 'ヒゲの長さも情報Iの点数も直接は変えない', ok: false },
                { title: '🖊️ ボールペンのインク残量', sub: 'ヒゲの成長スピードとは無関係', ok: false },
                { title: '☔ 年間の降水量', sub: '学年ごとのテスト点数上昇とは無関係', ok: false }
            ],
            okMsg: '📏 <strong>ダブル擬似相関 完全粉砕！</strong> <strong>相関関係があっても因果関係とは限らない</strong>。常に第3の変数（交絡因子）を疑え！'
        }
    ];

    const case3 = {
        roundIdx: 0,
        roundCleared: false
    };

    function renderCase3Round() {
        const rd = CASE3_ROUNDS[case3.roundIdx];
        if (!rd) return;
        case3.roundCleared = false;

        setText('case3-sub-badge', rd.badge);
        const talk = $id('case3-talk');
        if (talk) talk.className = 'talk-strip villain';
        const av = $id('case3-avatar');
        if (av) av.src = './avatar_shady.jpg';
        setText('case3-speaker', '🎩 シャディ社長（屁理屈主張）');
        setHtml('case3-line', rd.shadyLine);

        const confEl = $id('causal-confounder');
        if (confEl) {
            confEl.textContent = '❓ 真の黒幕（交絡因子）を選べ！';
            confEl.classList.remove('revealed');
        }
        setText('causal-varA', rd.varA);
        setText('causal-varB', rd.varB);
        const fakeBadge = $id('causal-fake-badge');
        if (fakeBadge) {
            fakeBadge.textContent = rd.rBadge;
            fakeBadge.classList.remove('busted');
        }
        const slash = $id('ruler-slash-banner');
        if (slash) slash.classList.remove('show');
        hideFeedback('case3-feedback');

        const nr = $id('case3-next-row');
        if (nr) nr.style.display = 'none';

        const cardsWrap = $id('case3-cards');
        if (!cardsWrap) return;
        cardsWrap.innerHTML = '';

        shuffleArray(rd.cards).forEach((c) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.innerHTML = `<div style="font-size:0.92rem; margin-bottom:2px;">${c.title}</div><div style="font-size:0.76rem; color:var(--muted); font-weight:700;">${c.sub}</div>`;
            btn.addEventListener('click', () => {
                if (case3.roundCleared) return;
                if (c.ok) {
                    case3.roundCleared = true;
                    audio.playRulerSlash();
                    btn.classList.add('correct');
                    cardsWrap.querySelectorAll('button').forEach(x => { x.disabled = true; });

                    // ボード演出
                    const board = $id('causal-board');
                    if (board) {
                        board.classList.remove('shake-hit');
                        void board.offsetWidth;
                        board.classList.add('shake-hit');
                    }
                    if (confEl) {
                        confEl.textContent = `🎯 交絡因子：${rd.confounderLabel}`;
                        confEl.classList.add('revealed');
                    }
                    if (fakeBadge) {
                        fakeBadge.textContent = '💥 擬似相関（直接因果なし！）';
                        fakeBadge.classList.add('busted');
                    }
                    if (slash) slash.classList.add('show');

                    if (talk) talk.className = 'talk-strip success';
                    if (av) av.src = './avatar_wolfcat.jpg';
                    setText('case3-speaker', '🕵️ 一匹狼刑事（定規アタック！）');
                    setHtml('case3-line', `異議あり${wolfFix('！')}真の黒幕は「${rd.confounderLabel}」だ！相関と因果をすり替えるな！`);

                    showFeedback('case3-feedback', rd.okMsg, true);

                    const advBtn = $id('btn-case3-advance');
                    if (advBtn) {
                        if (case3.roundIdx < CASE3_ROUNDS.length - 1) {
                            advBtn.textContent = '📏 ROUND 2/2 へ進む →';
                        } else {
                            state.completed.case3 = true;
                            state.unlocked.case4 = true;
                            updateStepper();
                            advBtn.textContent = '💣 事件④（回帰直線＆残差爆弾）へ →';
                        }
                    }
                    if (nr) nr.style.display = 'flex';
                } else {
                    state.misses++;
                    audio.playWrong();
                    btn.classList.add('wrong');
                    btn.disabled = true;
                    showFeedback('case3-feedback', '❌ それだと2つの変数の<strong>両方</strong>を同時に動かす説明にならないぞ！もう1枚探してみよう！', false);
                }
            });
            cardsWrap.appendChild(btn);
        });
    }

    function initCase3Events() {
        const advBtn = $id('btn-case3-advance');
        if (advBtn) {
            advBtn.addEventListener('click', () => {
                audio.playClick();
                if (case3.roundIdx < CASE3_ROUNDS.length - 1) {
                    case3.roundIdx++;
                    renderCase3Round();
                } else {
                    showScreen('case4');
                }
            });
        }
        renderCase3Round();
    }

    /* ========================================================================
       事件④：回帰直線 y = ax + b 予測 ＆ 残差（上側／下側）爆弾解除
       ======================================================================== */
    // 厳密に最小二乗法の回帰直線が y = 1.5x + 10 になる10点（検算済み）
    const CASE4_POINTS = [
        { x: 2,  y: 11, label: '' },
        { x: 4,  y: 18, label: '' },
        { x: 6,  y: 21, label: '' },
        { x: 8,  y: 19, label: '' },
        { x: 10, y: 33, label: 'P' }, // 予測25, 実測33 -> 残差 +8（上側最大！）
        { x: 12, y: 20, label: 'R' }, // 予測28, 実測20 -> 残差 -8（下側最大！）
        { x: 14, y: 31, label: 'Q' }, // 予測31, 実測31 -> 残差 0（直線上！）
        { x: 16, y: 33, label: '' },
        { x: 18, y: 37, label: '' },
        { x: 20, y: 42, label: '' }
    ];

    const case4 = {
        a: 0.5,
        b: 25,
        locked: false,
        predictDone: false,
        resStep: 0, // 0 -> 点Pを選ぶ, 1 -> 点Rの意味, 2 -> 完了
        done: false
    };

    function calcCase4SSE(a, b) {
        let sse = 0;
        CASE4_POINTS.forEach(p => {
            const pred = a * p.x + b;
            sse += (p.y - pred) * (p.y - pred);
        });
        return sse;
    }

    function drawCase4() {
        const canvas = $id('canvas-case4');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const padL = 52, padR = 24, padT = 24, padB = 44;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const toCanvas = (dx, dy) => ({
            cx: padL + (dx / 22) * plotW,
            cy: padT + (1 - dy / 50) * plotH
        });

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, W, H);

        // グリッド
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let xv = 0; xv <= 20; xv += 5) {
            const p = toCanvas(xv, 0);
            ctx.beginPath();
            ctx.moveTo(p.cx, padT);
            ctx.lineTo(p.cx, H - padB);
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(xv), p.cx, H - padB + 16);
        }
        for (let yv = 0; yv <= 50; yv += 10) {
            const p = toCanvas(0, yv);
            ctx.beginPath();
            ctx.moveTo(padL, p.cy);
            ctx.lineTo(W - padR, p.cy);
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(String(yv), padL - 8, p.cy + 4);
        }

        // 軸
        ctx.strokeStyle = '#172136';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        // 軸タイトル
        ctx.fillStyle = '#172136';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('宣伝チラシ x（百枚）', padL + plotW / 2, H - 8);
        ctx.save();
        ctx.translate(16, padT + plotH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('売上 y（万円）', 0, 0);
        ctx.restore();

        // 残差の縦線（各点から回帰直線まで）
        CASE4_POINTS.forEach(pt => {
            const pred = case4.a * pt.x + case4.b;
            const pActual = toCanvas(pt.x, pt.y);
            const pPred = toCanvas(pt.x, pred);
            ctx.strokeStyle = pt.label && case4.predictDone ? '#dc2626' : 'rgba(220, 38, 38, 0.45)';
            ctx.lineWidth = pt.label && case4.predictDone ? 2.5 : 1.8;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(pActual.cx, pActual.cy);
            ctx.lineTo(pPred.cx, pPred.cy);
            ctx.stroke();
        });
        ctx.setLineDash([]);

        // 回帰直線
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT, plotW, plotH);
        ctx.clip();
        const lStart = toCanvas(0, case4.a * 0 + case4.b);
        const lEnd = toCanvas(22, case4.a * 22 + case4.b);
        ctx.strokeStyle = case4.locked ? '#0f766e' : '#d97706';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(lStart.cx, lStart.cy);
        ctx.lineTo(lEnd.cx, lEnd.cy);
        ctx.stroke();
        ctx.restore();

        // データ点描画
        CASE4_POINTS.forEach(pt => {
            const p = toCanvas(pt.x, pt.y);
            const isSpecial = !!pt.label && case4.predictDone;
            ctx.beginPath();
            ctx.arc(p.cx, p.cy, isSpecial ? 10 : 6.5, 0, Math.PI * 2);
            if (isSpecial) {
                ctx.fillStyle = pt.label === 'P' ? '#dc2626' : (pt.label === 'R' ? '#2563eb' : '#0f766e');
            } else {
                ctx.fillStyle = '#1e293b';
            }
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            if (isSpecial) {
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 12px "JetBrains Mono", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(pt.label, p.cx, p.cy + 4);
            }
        });

        // 式・SSE表示更新
        setText('case4-eq-display', `y = ${case4.a.toFixed(1)}x + ${case4.b}`);
        const sse = Math.round(calcCase4SSE(case4.a, case4.b));
        setText('case4-sse-badge', `残差2乗和: ${sse}`);
    }

    function initCase4Events() {
        const sA = $id('slider-a');
        const sB = $id('slider-b');

        const onSlide = () => {
            if (case4.locked) return;
            case4.a = parseFloat(sA.value);
            case4.b = parseInt(sB.value, 10);
            setText('val-a', case4.a.toFixed(1));
            setText('val-b', String(case4.b));
            drawCase4();
        };

        if (sA) sA.addEventListener('input', onSlide);
        if (sB) sB.addEventListener('input', onSlide);

        const lockBtn = $id('btn-case4-lock');
        if (lockBtn) {
            lockBtn.addEventListener('click', () => {
                if (case4.locked) return;
                const aOk = Math.abs(case4.a - 1.5) <= 0.25;
                const bOk = Math.abs(case4.b - 10) <= 3;
                if (aOk && bOk) {
                    case4.locked = true;
                    case4.a = 1.5;
                    case4.b = 10;
                    if (sA) { sA.value = '1.5'; sA.disabled = true; }
                    if (sB) { sB.value = '10'; sB.disabled = true; }
                    setText('val-a', '1.5');
                    setText('val-b', '10');
                    lockBtn.textContent = '✅ 最小二乗法ロック完了（y = 1.5x + 10）';
                    lockBtn.disabled = true;
                    audio.playSuccess();
                    drawCase4();
                    setText('case4-bomb-state', '第1ロック解除！予測計算へ');
                    showFeedback('case4-feedback', '✅ <strong>最小二乗法ロック成功！</strong> 残差の2乗和が最小になる真の回帰直線 <code>y = 1.5x + 10</code> を特定したぞ！', true);
                    renderCase4PredictQuiz();
                } else {
                    state.misses++;
                    audio.playWrong();
                    const hintA = case4.a < 1.3 ? '傾き a をもっと大きく' : (case4.a > 1.7 ? '傾き a を少し小さく' : '傾き a はバッチリ');
                    const hintB = case4.b < 7 ? '切片 b をもっと大きく' : (case4.b > 13 ? '切片 b をもっと小さく' : '切片 b はバッチリ');
                    showFeedback('case4-feedback', `⚠️ まだズレが大きいぞ！（ヒント：${hintA}、${hintB}してみよう！爆発しないから安心して調整OK！）`, false);
                }
            });
        }
    }

    function renderCase4PredictQuiz() {
        const wrap = $id('case4-predict-wrap');
        const optsEl = $id('case4-predict-opts');
        if (!wrap || !optsEl) return;
        wrap.style.display = 'block';
        optsEl.innerHTML = '';

        const opts = [
            { text: '30万円', ok: false },
            { text: '40万円（1.5 × 20 + 10）', ok: true },
            { text: '45万円', ok: false },
            { text: '215万円', ok: false }
        ];

        opts.forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (case4.predictDone) return;
                if (o.ok) {
                    case4.predictDone = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    startCase4StepB();
                } else {
                    state.misses++;
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('case4-feedback', '❌ 回帰式 <code>y = 1.5x + 10</code> の <code>x</code> に <code>20</code> を代入して計算してみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    const CASE4_RES_QUIZZES = [
        {
            prompt: '🎯 <strong>残差ロック 1/2（2026共通テスト型）：</strong>散布図の点 P・Q・R のうち、<strong>「回帰直線による予測値より、実測値のほうが大きく上回っている点」</strong>はどれ？',
            opts: [
                { text: '点P（回帰直線より大きく上側にある：実測33 ＞ 予測25）', ok: true },
                { text: '点Q（回帰直線のほぼ真上にある：実測31 ＝ 予測31）', ok: false },
                { text: '点R（回帰直線より大きく下側にある：実測20 ＜ 予測28）', ok: false }
            ],
            okMsg: '✅ <strong>正解！</strong> 回帰直線より<strong>上側にある点＝実測値が予測値より大きい（プラスの残差）</strong>！共通テスト超頻出ポイントだ！'
        },
        {
            prompt: '🎯 <strong>残差ロック 2/2（最終解除）：</strong>逆に、回帰直線より大きく<strong>下側にある点R</strong>は何を意味している？',
            opts: [
                { text: '予測値よりも実測値のほうが大きく下回っている（残差がマイナス）', ok: true },
                { text: '予測値よりも実測値のほうが大きく上回っている（残差がプラス）', ok: false },
                { text: 'チラシ枚数 x のデータが記録ミスで消えている', ok: false }
            ],
            okMsg: '🎉 <strong>プシューッ…紙吹雪ボム完全無力化！</strong> シャディ社長を確保した！いよいよ最終ステージ「共通テスト昇進試験8問」だ！'
        }
    ];

    function startCase4StepB() {
        setText('case4-sub-badge', 'STEP 2/2：残差トラップ（2026本試型）');
        setText('case4-bomb-state', '最終ロック：点P・Q・Rの残差を判定せよ！');

        const areaA = $id('case4-stepA-area');
        const areaB = $id('case4-stepB-area');
        if (areaA) areaA.style.display = 'none';
        if (areaB) areaB.style.display = 'block';

        const talk = $id('case4-talk');
        if (talk) talk.className = 'talk-strip';
        setHtml('case4-line', `点P・Q・Rが浮かび上がった${wolfFix('！')}回帰直線より<strong>上か下か</strong>で実測値と予測値を見抜け！`);
        hideFeedback('case4-feedback');
        drawCase4();
        renderCase4ResQuiz();
    }

    function renderCase4ResQuiz() {
        const q = CASE4_RES_QUIZZES[case4.resStep];
        if (!q) return;
        setHtml('case4-res-prompt', q.prompt);
        const optsEl = $id('case4-res-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        shuffleArray(q.opts).forEach((o) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('case4-feedback', q.okMsg, true);
                    case4.resStep++;
                    if (case4.resStep < CASE4_RES_QUIZZES.length) {
                        const nextBtn = document.createElement('button');
                        nextBtn.type = 'button';
                        nextBtn.className = 'btn-teal';
                        nextBtn.style.marginTop = '8px';
                        nextBtn.textContent = '残差ロック 2/2 へ →';
                        nextBtn.addEventListener('click', () => {
                            audio.playClick();
                            hideFeedback('case4-feedback');
                            renderCase4ResQuiz();
                        });
                        optsEl.appendChild(nextBtn);
                    } else {
                        case4.done = true;
                        setText('case4-bomb-state', '🎊 解除完了！（中から降参の紙吹雪）');
                        state.completed.case4 = true;
                        state.unlocked.case5 = true;
                        updateStepper();
                        const nr = $id('case4-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    state.misses++;
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('case4-feedback', '❌ 縦軸 y（実測値）が回帰直線（予測値）より上にあるか、下にあるかを見てみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    /* ========================================================================
       事件⑤：共通テスト実戦・刑事昇進試験（全8問＋誤答のみ再特訓）
       ======================================================================== */
    const EXAM_QUESTIONS = [
        {
            tag: '散布図・外れ値',
            text: '散布図と相関係数 r についての記述として、最も適切なものはどれか。',
            opts: [
                'r は -1 以上 1 以下をとり、外れ値1個でも大きく変化する。',
                '相関係数 r が 0 に近ければ、2変数間に曲線的な関係も一切存在しない。',
                '相関係数 r には元のデータの単位（cm や kg など）がそのまま付く。',
                '外れ値が存在しても、データ数が10個以上あれば r はほぼ影響を受けない。'
            ],
            ans: 0,
            exp: '相関係数 r は単位を持たず -1 <= r <= 1 の範囲をとります。外れ値1個に強く影響され、また U字型などの非線形関係は測れません。'
        },
        {
            tag: '散布図・非線形',
            text: '横軸 x と縦軸 y の散布図を描くと、きれいな左右対称の U字型（放物線）に点が並んでいた。このデータの相関係数 r はどうなるか。',
            opts: [
                '強い関係があるので r は +1.0 に極めて近くなる。',
                '直線的な関係ではないため、強い法則があっても r は 0 に近くなる。',
                '曲線なので相関係数 r は +1.0 を超えて +2.0 程度になる。',
                '右上がりと右下がりが混ざるため、r は必ず -1.0 になる。'
            ],
            ans: 1,
            exp: '相関係数 r は「直線的な関係の強さ」だけを測る指標です。左右対称の放物線では正の傾きと負の傾きが打ち消し合い、r は 0 付近になります。'
        },
        {
            tag: '箱ひげ図（2026本試型）',
            text: 'あるクラスのテスト得点（40人）の箱ひげ図で、最小値32点、第1四分位数54点、中央値68点、第3四分位数80点、最大値96点だった。確実に言えることはどれか。',
            opts: [
                'クラスの平均点は必ず68点以上になっている。',
                '68点以上の生徒が半数（20人）以上いる。',
                'ちょうど60点の生徒が必ず1人以上含まれる。',
                '80点以上の生徒はちょうど15人在籍している。'
            ],
            ans: 1,
            exp: '中央値が68点なので、データの50%以上が68点以上（かつ50%以上が68点以下）と確実に言えます！平均点や個別点数の有無は箱ひげ図だけでは確定できません。'
        },
        {
            tag: '箱ひげ図・平均と外れ値（2026追試型）',
            text: 'ほとんどの生徒の通学時間は10〜20分だが、1人だけ新幹線通学の「120分」という極端な外れ値が含まれている。このデータの平均値と中央値の関係として最も起こりやすいのはどれか。',
            opts: [
                '平均値のほうが中央値より大きく引き上げられる。',
                '中央値のほうが平均値より大きく引き上げられる。',
                '外れ値は平均値と中央値のどちらにもまったく影響しない。',
                '四分位範囲（Q3 - Q1）が100分以上に跳ね上がる。'
            ],
            ans: 0,
            exp: '平均値は全データの合計を人数で割るため、大きい外れ値に強く引っ張られて「平均値 ＞ 中央値」になります。中央値や四分位範囲は外れ値の影響を受けにくいのが強みです！'
        },
        {
            tag: '四分位範囲（IQR）',
            text: 'データの散らばりを示す「四分位範囲（IQR）」の説明として正しいものはどれか。',
            opts: [
                '最大値から最小値を引いた全データの幅である。',
                'Q3 から Q1 を引いた中央50%のデータの幅である。',
                '全データの平均値から中央値を引いた差である。',
                'データの標準偏差を2で割って求めた値である。'
            ],
            ans: 1,
            exp: '四分位範囲は Q3 - Q1（箱の長さそのもの）で、全データの中央50%が収まる範囲を表します。最大値 − 最小値は「範囲（レンジ）」です。'
        },
        {
            tag: 'クロス集計・層別分析',
            text: '全店舗合計の単純集計では「キャンペーン後に売上が下がった」ように見えたが、店舗規模別（大型／小型）にクロス集計すると、どちらの規模でも売上が上がっていた。この現象から学べる正しい分析姿勢はどれか。',
            opts: [
                '全体の単純集計だけを見れば常に正しい結論を導き出せる。',
                '構成比の偏りが結果を歪めるためクロス集計で確認すべき。',
                'クロス集計と単純集計が食い違った場合は必ず改ざんである。',
                '売上が上がった店舗のデータだけを抜き出してグラフ化する。'
            ],
            ans: 1,
            exp: '全体合計ではグループ構成比の変化により逆の傾向が見えること（シンプソン現象）があります。属性別のクロス集計（層別分析）が不可欠です。'
        },
        {
            tag: '擬似相関・交絡因子',
            text: '「アイスクリームの売上」と「水難事故の件数」に強い正の相関（r = +0.89）があった。この分析として最も適切な判断はどれか。',
            opts: [
                'アイスクリームの販売を禁止すれば水難事故は大幅に減少する。',
                '水難事故が増えるほど人々がアイスを食べたくなる因果がある。',
                '夏の気温など第3の変数（交絡因子）による擬似相関の可能性が高い。',
                '相関係数が 0.8 を超えているので因果関係が数学的に証明された。'
            ],
            ans: 2,
            exp: '相関関係がいくら強くても、直ちに因果関係とは言えません！両方を動かす第3の変数「交絡因子（気温・夏休み等）」による擬似相関を疑いましょう。'
        },
        {
            tag: '回帰直線・残差（2026本試・追試型）',
            text: '勉強時間 x（時間）からテスト得点 y（点）を予測する回帰直線が y = 4.5x + 35 と求められた。ある生徒Aの点がこの回帰直線よりも大きく「上側」にあるとき、正しい解釈はどれか。',
            opts: [
                '生徒Aの実際のテスト得点は、勉強時間から予測される得点よりも高い（残差がプラス）。',
                '生徒Aの実際のテスト得点は、勉強時間から予測される得点よりも低い（残差がマイナス）。',
                '勉強時間が1時間増えるごとに、テスト得点は平均35点ずつ増える予測になる。',
                '生徒Aの勉強時間が0時間でも、必ず4.5点は取れることが確定している。'
            ],
            ans: 0,
            exp: '回帰直線より上側にある点は「実測値 ＞ 予測値（残差プラス）」を意味します！また傾き4.5が「xが1時間増えたときのyの増加予測量」、切片35が「x=0の予測値」です。'
        }
    ];

    const exam = {
        queue: [], // 出題インデックス配列
        ansSlots: [],
        pos: 0,
        wrongSet: new Set(),
        answeredCount: 0,
        correctInRun: 0,
        isRetryMode: false,
        locked: false
    };

    function startExam(retryOnly = false) {
        exam.isRetryMode = retryOnly;
        exam.queue = retryOnly
            ? Array.from(exam.wrongSet).sort((a, b) => a - b)
            : EXAM_QUESTIONS.map((_, i) => i);
        exam.ansSlots = buildBalancedSlots(exam.queue.length, 4);
        exam.pos = 0;
        exam.correctInRun = 0;
        if (!retryOnly) exam.wrongSet.clear();

        setText('case5-mode-badge', retryOnly ? `🔁 誤答のみ再特訓（${exam.queue.length}問）` : '全8問・通常試験');
        const qArea = $id('exam-question-area');
        const sumArea = $id('exam-summary-area');
        if (qArea) qArea.style.display = 'block';
        if (sumArea) sumArea.style.display = 'none';

        renderExamQuestion();
    }

    function renderExamQuestion() {
        const qIdx = exam.queue[exam.pos];
        const q = EXAM_QUESTIONS[qIdx];
        if (!q) return;
        exam.locked = false;

        setText('exam-progress-text', `第 ${exam.pos + 1} 問 / 全 ${exam.queue.length} 問`);
        setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
        setText('exam-q-tag', `Q${qIdx + 1}：${q.tag}`);
        setText('exam-q-text', q.text);
        hideFeedback('exam-q-feedback');

        const nr = $id('exam-next-row');
        if (nr) nr.style.display = 'none';

        const optsEl = $id('exam-q-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        const targetSlot = exam.ansSlots[exam.pos] ?? Math.floor(Math.random() * q.opts.length);
        const { ordered, ansIdx } = buildBalancedExamOptions(q, targetSlot);

        ordered.forEach((optText, oIdx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.textContent = `${oIdx + 1}. ${optText}`;
            btn.addEventListener('click', () => {
                if (exam.locked) return;
                exam.locked = true;
                const isOk = oIdx === ansIdx;
                optsEl.querySelectorAll('button').forEach((b, i) => {
                    b.disabled = true;
                    if (i === ansIdx) b.classList.add('correct');
                    else if (i === oIdx && !isOk) b.classList.add('wrong');
                });

                if (isOk) {
                    exam.correctInRun++;
                    exam.wrongSet.delete(qIdx);
                    audio.playSuccess();
                    showFeedback('exam-q-feedback', `✅ <strong>正解！</strong> ${q.exp}`, true);
                } else {
                    state.misses++;
                    exam.wrongSet.add(qIdx);
                    audio.playWrong();
                    showFeedback('exam-q-feedback', `❌ <strong>不正解！</strong> ${q.exp}`, false);
                }

                setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
                const nextBtn = $id('btn-exam-next');
                if (nextBtn) {
                    nextBtn.textContent = exam.pos < exam.queue.length - 1 ? '次の問題へ →' : '採点結果を見る →';
                }
                if (nr) nr.style.display = 'flex';
            });
            optsEl.appendChild(btn);
        });
    }

    function finishExamRun() {
        const qArea = $id('exam-question-area');
        const sumArea = $id('exam-summary-area');
        if (qArea) qArea.style.display = 'none';
        if (sumArea) sumArea.style.display = 'block';

        const remainingWrong = exam.wrongSet.size;
        state.completed.case5 = true;
        updateStepper();

        const btns = $id('exam-summary-btns');
        if (!btns) return;
        btns.innerHTML = '';

        if (remainingWrong === 0) {
            state.examPerfect = true;
            audio.playFanfare();
            setText('exam-summary-icon', '🏆');
            setText('exam-summary-title', '昇進試験 全8問コンプリート！！');
            setHtml('exam-summary-desc', `全問完全理解だ${wolfFix('！')}特級データ分析刑事の給与明細と「あいことば」を受け取れ！`);

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-primary pulse-cta';
            goClear.textContent = '📄 給与明細 ＆ あいことばを受け取る →';
            goClear.addEventListener('click', () => openClearScreen());
            btns.appendChild(goClear);
        } else {
            audio.playClick();
            setText('exam-summary-icon', '📋');
            setText('exam-summary-title', `今回 ${exam.correctInRun} / ${exam.queue.length} 問正解！（残りミス ${remainingWrong} 問）`);
            setHtml('exam-summary-desc', `間違えた ${remainingWrong} 問だけサクッと再特訓して満点ボーナスを狙うか、そのまま給与明細へ進めるぞ！`);

            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'btn-crimson pulse-cta';
            retryBtn.textContent = `🔁 間違えた ${remainingWrong} 問だけ再特訓する`;
            retryBtn.addEventListener('click', () => {
                audio.playClick();
                startExam(true);
            });
            btns.appendChild(retryBtn);

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-teal';
            goClear.textContent = '📄 このまま給与明細＆あいことばへ →';
            goClear.addEventListener('click', () => openClearScreen());
            btns.appendChild(goClear);
        }
    }

    function initCase5Events() {
        const nextBtn = $id('btn-exam-next');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                audio.playClick();
                if (exam.pos < exam.queue.length - 1) {
                    exam.pos++;
                    renderExamQuestion();
                } else {
                    finishExamRun();
                }
            });
        }
    }

    /* ========================================================================
       クリア画面（給与明細書カウントアップ＆現行あいことば維持）
       ======================================================================== */
    let salaryTimer = null;

    function openClearScreen() {
        showScreen('clear');
        audio.playFanfare();

        setText(
            'clear-rank-title',
            state.examPerfect ? '🏆 全事件解決！特級データ分析刑事' : '🎖️ 全事件解決！一匹狼データ分析刑事'
        );

        const basePay = 3;
        const scatterPay = 2;
        const boxCrossPay = 2;
        const rulerPay = 2;
        const residualPay = 2;
        const perfectBonus = state.examPerfect ? 3 : 0;
        const penalty = Math.min(4, state.misses);
        const total = Math.max(3, basePay + scatterPay + boxCrossPay + rulerPay + residualPay + perfectBonus - penalty);

        const renderRows = (curTotal) => {
            const tbody = $id('salary-tbody');
            if (!tbody) return;
            tbody.innerHTML = `
                <tr><td>🐾 捜査特別基本給</td><td>高級まぐろペースト（液状おやつ） ${basePay} 本</td></tr>
                <tr><td>📈 事件① 散布図＆外れ値鑑定手当</td><td>高級まぐろペースト（液状おやつ） ${scatterPay} 本</td></tr>
                <tr><td>📦 事件② 箱ひげ図＆クロス集計論破手当</td><td>高級まぐろペースト（液状おやつ） ${boxCrossPay} 本</td></tr>
                <tr><td>📏 事件③ 回帰直線定規ボーナス</td><td>高級まぐろペースト（液状おやつ） ${rulerPay} 本 ＋ 特製コタツ利用権</td></tr>
                <tr><td>💣 事件④ 回帰予測＆残差爆弾解除手当</td><td>高級まぐろペースト（液状おやつ） ${residualPay} 本</td></tr>
                <tr><td>🎓 事件⑤ 昇進試験満点ボーナス</td><td>高級まぐろペースト（液状おやつ） ${perfectBonus} 本</td></tr>
                <tr style="color:var(--crimson); font-weight:800;"><td>💥 捜査ミスによる始末書減給（${state.misses}回）</td><td>－${penalty} 本（※最低3本保証）</td></tr>
                <tr class="salary-total-row">
                    <td>✨ 差引支給総額</td>
                    <td>高級まぐろペースト（液状おやつ） <strong style="font-size:1.15rem; color:var(--crimson);">${curTotal} 本</strong> ＋ 刑事の誇り</td>
                </tr>
            `;
        };

        if (salaryTimer) clearInterval(salaryTimer);
        let cur = 0;
        renderRows(0);
        salaryTimer = setInterval(() => {
            if (cur < total) {
                cur++;
                audio.playPasteSqueeze();
                renderRows(cur);
            } else {
                clearInterval(salaryTimer);
                salaryTimer = null;
            }
        }, 120);
    }

    /* ========================================================================
       初期化＆共通ボタン結線
       ======================================================================== */
    function resetAllAndStart() {
        case1.step = 'A';
        case1.dragPoints = [
            { x: 22, y: 78 },
            { x: 44, y: 16 },
            { x: 58, y: 84 },
            { x: 78, y: 24 }
        ];
        case1.outlierActive = false;
        case1.outlierExcludedOnce = false;
        case1.quizDone = false;
        setText('case1-sub-badge', 'STEP 1/2：証拠調律');
        const c1A = $id('case1-stepA-area');
        const c1B = $id('case1-stepB-area');
        const c1Q = $id('case1-quiz-wrap');
        const c1N = $id('case1-next-row');
        if (c1A) c1A.style.display = 'block';
        if (c1B) c1B.style.display = 'none';
        if (c1Q) c1Q.style.display = 'none';
        if (c1N) c1N.style.display = 'none';
        const c1Talk = $id('case1-talk');
        if (c1Talk) c1Talk.className = 'talk-strip';
        const c1Av = $id('case1-avatar');
        if (c1Av) c1Av.src = './avatar_wolfcat.jpg';
        setText('case1-speaker', '🕵️ 一匹狼刑事');
        setHtml('case1-line', `赤いピンをドラッグして、「巡回回数」と「消えたまぐろ缶」に<strong>強い正の相関（r &gt;= 0.85）</strong>を復元する${wolfFix('！')}`);
        hideFeedback('case1-feedback');

        case2.showLabels = false;
        case2.hideOutlier = false;
        case2.boxStep = 0;
        case2.crossOpened = false;
        case2.crossDone = false;
        setText('case2-sub-badge', 'STEP 1/2：箱ひげ図鑑定（2026本試型）');
        const c2A = $id('case2-stepA-area');
        const c2B = $id('case2-stepB-area');
        const c2W = $id('table-cross-wrap');
        const c2N = $id('case2-next-row');
        const c2Btn = $id('btn-cross-toggle');
        if (c2A) c2A.style.display = 'block';
        if (c2B) c2B.style.display = 'none';
        if (c2W) c2W.style.display = 'none';
        if (c2N) c2N.style.display = 'none';
        if (c2Btn) {
            c2Btn.disabled = false;
            c2Btn.classList.add('pulse-cta');
            c2Btn.textContent = '🗂️ 店舗サイズ別（大型／小型）でクロス集計する！';
        }
        hideFeedback('case2-box-feedback');
        hideFeedback('case2-cross-feedback');
        renderCase2BoxQuiz();

        case3.roundIdx = 0;
        case3.roundCleared = false;
        renderCase3Round();

        case4.a = 0.5;
        case4.b = 25;
        case4.locked = false;
        case4.predictDone = false;
        case4.resStep = 0;
        case4.done = false;
        const sA = $id('slider-a');
        const sB = $id('slider-b');
        const lBtn = $id('btn-case4-lock');
        if (sA) { sA.value = '0.5'; sA.disabled = false; }
        if (sB) { sB.value = '25'; sB.disabled = false; }
        setText('val-a', '0.5');
        setText('val-b', '25');
        if (lBtn) { lBtn.disabled = false; lBtn.textContent = '🔧 この回帰直線で解除コードを生成！'; }
        const c4A = $id('case4-stepA-area');
        const c4B = $id('case4-stepB-area');
        const c4P = $id('case4-predict-wrap');
        const c4N = $id('case4-next-row');
        if (c4A) c4A.style.display = 'block';
        if (c4B) c4B.style.display = 'none';
        if (c4P) c4P.style.display = 'none';
        if (c4N) c4N.style.display = 'none';
        setText('case4-sub-badge', 'STEP 1/2：最小二乗法ロック');
        setText('case4-bomb-state', '未解除（赤い縦線＝残差を小さくせよ！）');
        hideFeedback('case4-feedback');

        state.misses = 0;
        state.examPerfect = false;
        showScreen('case1');
    }

    function bindGlobalControls() {
        const bgmBtn = $id('btn-bgm');
        if (bgmBtn) bgmBtn.addEventListener('click', () => audio.toggleBgm(bgmBtn));

        const seBtn = $id('btn-se');
        if (seBtn) seBtn.addEventListener('click', () => audio.toggleSe(seBtn));

        const openTora = () => {
            audio.playClick();
            if (toraModal) toraModal.open(0);
        };
        ['btn-tora', 'btn-title-tora', 'btn-clear-tora'].forEach(id => {
            const b = $id(id);
            if (b) b.addEventListener('click', openTora);
        });

        const homeBtn = $id('btn-home');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => {
                audio.playClick();
                showScreen('title');
            });
        }

        const startBtn = $id('btn-start-game');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                audio.playSuccess();
                showScreen('case1');
            });
        }

        document.querySelectorAll('#case-stepper .step-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const target = pill.dataset.step;
                if (!state.unlocked[target]) return;
                audio.playClick();
                if (target === 'case5') startExam(false);
                showScreen(target);
            });
        });

        const toC2 = $id('btn-to-case2');
        if (toC2) toC2.addEventListener('click', () => { audio.playClick(); showScreen('case2'); });

        const toC3 = $id('btn-to-case3');
        if (toC3) toC3.addEventListener('click', () => { audio.playClick(); showScreen('case3'); });

        const toC5 = $id('btn-to-case5');
        if (toC5) {
            toC5.addEventListener('click', () => {
                audio.playClick();
                startExam(false);
                showScreen('case5');
            });
        }

        const copyBtn = $id('btn-copy-keyword');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const valEl = $id('keyword-val');
                const toastEl = $id('keyword-toast');
                if (!valEl) return;
                const txt = valEl.textContent.trim();
                audio.playSuccess();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(txt).catch(() => {});
                }
                if (toastEl) {
                    toastEl.innerHTML = `✅ コピー完了${wolfFix('！')}そのままGoogle Classroomに貼り付けて提出しよう！`;
                }
            });
        }

        const replayBtn = $id('btn-replay-all');
        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                audio.playClick();
                resetAllAndStart();
            });
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        bindGlobalControls();
        initCase1Events();
        initCase2Events();
        initCase3Events();
        initCase4Events();
        initCase5Events();
        updateStepper();
    });
})();
