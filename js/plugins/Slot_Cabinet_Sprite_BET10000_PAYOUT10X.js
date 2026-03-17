/*:
 * @target MZ
 * @plugindesc Slot Cabinet (Sprite-based) - FIXED layout. v3.8: 🍒ステップ(0-4)制御 + 画像常時表示(通常/ボーナス/モンスターRUSH) + 優先順位(🍒>RUSH突入>ボーナス>RUSH中>通常) + LCD詰め(画像左/文字右). LCD-only image loading (ALLY only). Coin var0001, BET=10000 fixed (payouts x10 from v3.8), mid-line judge, no other triples always. MonsterRUSH naming, BB/RB rename.
 * @author ChatGPT
 *
 * @command OpenCabinet
 * @text OpenCabinet
 * @desc Open the slot cabinet scene.
 *
 * @help
 * ■ファイル名：Slot_Cabinet_Sprite_BET10000_PAYOUT10X.js（別プラグイン）
 *  ※既存の Slot_Cabinet_Sprite.js はそのまま残してOK（同時ONは非推奨）
 *
 * ■画像読み込み
 *  - 筐体/リール/ボタン：画像は一切読み込みません（Bitmap描画だけ）
 *  - LCD演出のみ：img/pictures/ から読み込みを許可（味方のみ）
 *
 * 【🍒シーケンス（最優先 / 1ステップ=1画像）】
 *  ally_chance.png（step0：チャンス/大チャンス）
 *  ally_kehai.png  （step1：気配）
 *  ally_found.png  （step2：発見）
 *  ally_battle.png （step3：勝負）
 *  ally_finish.png （step4：決着ベース）
 *  ally_win.png    （step4当たり：勝利 ※無ければ ally_finish をコピーして同名でOK）
 *  ally_lose.png   （step4ハズレ：敗北）
 *
 * 【通常（🍒等が無いときのベース表示）】
 *  ally_walk_day.png      （LOW：昼）
 *  ally_walk_evening.png  （HIGH：夕方）
 *  ally_walk_night.png    （SUPER：夜）
 *
 * 【ボーナス中（🍒等が無いときのベース表示）】
 *  ally_bonus_day.png
 *  ally_bonus_evening.png
 *  ally_bonus_night.png
 *
 * 【モンスターRUSH（ART）】
 *  ally_rush_enter.png（突入表示中）
 *  ally_rush.png       （RUSH中）
 *
 * ■通貨（通貨分離）
 *  - コイン：変数0001（BET/返還）
 *  - メダル：変数0015（払い出し/純増/ボーナス獲得＝増えるもの全部）
 *  - BET：1回転=10000コイン（払い出し/純増はv3.8の10倍）
 *
 * ■判定ライン：中段のみ
 * ■上段/下段/斜めの3揃い：常時禁止
 *
 * ■役
 *  - 7：BB（15G）→LCD「セブンボーナス」
 *  - BAR：RB（5G）→LCD「モグボーナス」
 *  - 💰：+1000メダル（旧BET10相当×10）
 *  - 🍋：+200メダル（旧BET10相当×10）＋モード昇格＋モンスターRUSH抽選/延長
 *  - 🍒：リプレイ（BET返還＝コイン返還）＋4G後決着（BB/RB or NONE）＋🍒ステップ演出
 *  - 🔔：通常役（🔔🔔🔔はRUSH抽選、LCDは「チャンス」）
 *
 * ■🍒演出テンポ（確定）
 *  🍒成立G（第3停止後）：
 *    🍒2→「チャンス」 / 🍒3→「大チャンス」 画像：ally_chance
 *  +1G 第3停止後： 「モンスターの気配…！」 画像：ally_kehai
 *  +2G 第3停止後： 「モンスター発見！」     画像：ally_found
 *  +3G 第3停止後： 「勝負！」               画像：ally_battle
 *  +4G 第3停止後： 「決着！」               画像：ally_win/ally_lose（当たりのみオーラ）
 *
 * ■🍒予約（内部）
 *  - 🍒2：弱（当選15%）
 *  - 🍒3：強（当選65%）
 *  - 当選時BB:RB=1:1、ハズレはNONE（決着スピンは🍋🍋🍋にする）
 *
 * ■状態示唆（文字は出さない・点滅しない）
 *  - LOW：昼 / HIGH：夕方 / SUPER：夜（背景アニメのみ）
 *
 * ■モンスターRUSH（旧ART）
 *  - 継続：40G / 上限：100G
 *  - 純増：RUSH中（ボーナス中を除く）毎回転、BET後に +150メダル
 *
 *  - ①RUSH突入抽選（通常回転）
 *     中段🍋が1個以上 → 🍋1/2/3で抽選（p1/p2/p3）
 *     🔔🔔🔔 → 🍋1個と同じ確率（p1）で抽選、LCDは「チャンス」
 *
 *  - ②RUSH延長（ゲート10/25/60 ＋ 控えめ上乗せ）
 *     RUSH中に中段🍋が出た回転で抽選（上限100G）
 *     🍋1：10% / 🍋2：25% / 🍋3：60%
 *     当選時：D:+3〜8(65%) C:+10〜18(25%) B:+20〜30(8%) A:+35〜50(1.8%) S:+60〜80(0.2%)
 *
 *  - ③ボーナス中のRUSH抽選（仕様変更）
 *     a) RUSH中にボーナス：毎ゲーム「上乗せ抽選」
 *        50%：上乗せなし
 *        50%：段階抽選（D/C/B/A/S）に振り分け（比率はC案のまま）
 *
 *     b) RUSH外でボーナス：毎ゲーム「RUSH獲得抽選」(独立確率 1/40)
 *        当選した瞬間：LCD「モンスターRUSH獲得」
 *        ボーナス消化後：LCD「モンスターRUSH突入」→「モンスターRUSH 40G」→開始
 */

(() => {
  "use strict";
  const PLUGIN_NAME = "Slot_Cabinet_Sprite_BET10000_PAYOUT10X";
  const VERSION = "v3.8-fixedLayout-LCDImage-ALLYonly-CherryStep0to4-AlwaysBaseImages-LCDTight";

  // ============================================================
  // 経済（通貨分離：コイン=変数0001 / メダル=変数0015、BET固定10）
  // ============================================================
  const ECON = { coinVarId: 1, medalVarId: 15, bet: 10000, payoutBet: 100, payX2: 2, payX10: 10 };

  // ============================================================
  // 図柄
  // ============================================================
  const SYMBOLS = ["🍒", "🍋", "💰", "BAR", "7", "🔔"];

  function rotate(arr, k) {
    const n = arr.length;
    const r = ((k % n) + n) % n;
    return arr.slice(r).concat(arr.slice(0, r));
  }
  const REEL_STRIPS = [
    SYMBOLS.slice(),        // L
    rotate(SYMBOLS, 2),     // C
    rotate(SYMBOLS, 4),     // R
  ];

  // ============================================================
  // 直撃（非ボーナス時）
  // ============================================================
  const MODE = { LOW: 0, HIGH: 1, SUPER: 2 };
  const DIRECT = {
    [MODE.LOW]:   { bb: 1 / 350, rb: 1 / 350 },
    [MODE.HIGH]:  { bb: 1 / 220, rb: 1 / 220 },
    [MODE.SUPER]: { bb: 1 / 140, rb: 1 / 140 },
  };

  // ============================================================
  // 🍒頻度ターゲット（planで狙って出す）
  // ============================================================
  const CHERRY = {
    pTriple: 1 / 70,
    pDouble: 1 / 10,
    weakWin: 0.15,
    strongWin: 0.65,
    delaySpins: 4, // 決着までのレバー回数（+4G）
  };

  // ============================================================
  // ボーナス
  // ============================================================
  const BONUS = { BB_G: 15, RB_G: 5 };

  // ============================================================
  // 🍋（昇格トリガー）
  // ============================================================
  const LEMON_UP = {
    low_to_high: { triple: 1.00, double: 0.40, single: 0.10 },
    high_to_super: { triple: 0.35, double: 0.12, single: 0.03 },
    guardHigh: 20,
    guardSuper: 10,
    fallSuperToHigh: 1 / 8,
    fallHighToLow: 1 / 18,
  };

  // ============================================================
  // 通常時「それ以外」の停止目分布（中段）
  // ※🍒は plan で狙って出すので入れない
  // ============================================================
  const STOP_DIST_REST = [
    { sym: "🍋",  p: 0.25 },
    { sym: "BAR", p: 0.24 },
    { sym: "7",   p: 0.24 },
    { sym: "🔔",  p: 0.24 },
    { sym: "💰",  p: 0.03 },
  ];

  // ============================================================
  // モンスターRUSH
  // ============================================================
  const RUSH = {
    G: 40,
    cap: 100,
    addPerSpin: 150, // 純増はメダルへ加算


    p1: 1 / 80,
    p2: 1 / 25,
    p3: 1 / 8,

    dist: [
      { sym: "🍋",  p: 0.40 },
      { sym: "🔔",  p: 0.35 },
      { sym: "BAR", p: 0.10 },
      { sym: "7",   p: 0.10 },
      { sym: "💰",  p: 0.05 },
    ],

    extendStages: [
      { name: "D", p: 0.65, min: 3,  max: 8 },
      { name: "C", p: 0.25, min: 10, max: 18 },
      { name: "B", p: 0.08, min: 20, max: 30 },
      { name: "A", p: 0.018, min: 35, max: 50 },
      { name: "S", p: 0.002, min: 60, max: 80 },
    ],

    bonusAddNoneP: 0.50,
    awardP: 1 / 40,

    startMsgFrames: 30,
  };

  // ============================================================
  // LCD用画像（img/pictures）※味方のみ
  // ============================================================
  const LCD_PICS = {
    // Cherry sequence (priority #1)
    cherryChance: "ally_chance",
    cherryKehai:  "ally_kehai",
    cherryFound:  "ally_found",
    cherryBattle: "ally_battle",
    cherryFinish: "ally_finish",
    cherryWin:    "ally_win",
    cherryLose:   "ally_lose",

    // Base (normal walk by mode) (priority #5)
    walkDay:      "ally_walk_day",
    walkEvening:  "ally_walk_evening",
    walkNight:    "ally_walk_night",

    // Base during bonus by mode (priority #3)
    // Base during bonus (single)
    bonus:        "ally_bonus1",
    bonusEnd:     "ally_bonus_end",

    // RUSH) (priority #2 / #4)
    rushEnter:    "ally_rush_enter",
    rush:         "ally_rush",
    rushAdd:      "ally_rush_add",
  };

  // ============================================================
  // LCD内配置（見た目調整用）
  // ============================================================
  const LCD_PLACEMENT = {
    // 画像（左寄り）
    ally: { x: 22, y: 56, s: 0.62 },

    // テキスト領域（右側に詰める）
    text: {
      x: 250, y: 60, w: 250, h: 160,
      titleFont: 30,
      subFont: 18,
      align: "center",
    },

    // 上段ステータス（詰め）
    hud: {
      font: 16,
      y1: 10,
      y2: 30,
    },
  };

  // ============================================================
  // THEME（固定）
  // ============================================================
  const THEME = {
    dim: "rgba(0,0,0,0.32)",

    cabinetOuter: "rgba(85,85,85,0.55)",
    cabinetInner: "rgba(45,45,45,0.85)",
    bevel: "rgba(255,255,255,0.22)",
    bevelStrong: "rgba(255,255,255,0.30)",

    buttonOuter: "rgba(95,95,95,0.70)",
    buttonInner: "rgba(50,50,50,0.95)",
    buttonText: "#ffffff",
    buttonDisabled: "rgba(255,255,255,0.35)",

    reelOuter: "rgba(85,85,85,0.60)",
    reelInner: "rgba(12,12,12,0.92)",
    reelCell: "rgba(255,255,255,0.12)",
    reelCenterLine: "rgba(255,255,255,0.32)",
    reelCenterGlow: "rgba(180,255,180,0.12)",

    lcdOuter: "rgba(120,180,120,0.32)",
    lcdInner: "rgba(0,55,0,0.72)",
    lcdInset: "rgba(0,0,0,0.34)",
    lcdText: "#b8ffb8",
    lcdTitle: "#e8ffe8",
    lcdBorder: "rgba(190,255,190,0.40)",
  };

  // ============================================================
  // LAYOUT（固定）
  // ============================================================
  const LAYOUT = {
    w: 760,
    h: 560,

    leftColumnW: 120,
    rightColumnW: 130,

    lcd: { y: 50, w: 520, h: 240 },

    reel: { w: 96, h: 132, padY: 0, gapX: 18, cols: 3 },

    stopBaselineReelH: 120,
    stopGapFromReel: 36,

    stop: { w: 121, h: 57 },
    back: { w: 120, h: 50 },
    lever: { w: 80, h: 126 },

    bottomMargin: 30,
    sideMargin: 20,
    leverStopSafeGap: 10,
    leverShiftTowardReels: 0.5,
  };

  // ============================================================
  // Utils
  // ============================================================
  function randInt(n) { return (Math.random() * n) | 0; }
  function randBool(p) { return Math.random() < p; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function randRangeInt(min, max) {
    const a = Math.min(min, max);
    const b = Math.max(min, max);
    return a + randInt((b - a) + 1);
  }
  function pickByProb(table) {
    const r = Math.random();
    let acc = 0;
    for (const it of table) {
      acc += it.p;
      if (r < acc) return it;
    }
    return table[table.length - 1];
  }

  function drawPanel(b, w, h, outer, inner, border, border2) {
    b.clear();
    b.fillRect(0, 0, w, h, outer);
    b.fillRect(3, 3, w - 6, h - 6, inner);
    b.fillRect(3, 3, w - 6, 2, border);
    b.fillRect(3, h - 5, w - 6, 2, border);
    b.fillRect(3, 3, 2, h - 6, border);
    b.fillRect(w - 5, 3, 2, h - 6, border);
    if (border2) {
      b.fillRect(7, 7, w - 14, 2, border2);
      b.fillRect(7, h - 9, w - 14, 2, border2);
      b.fillRect(7, 7, 2, h - 14, border2);
      b.fillRect(w - 9, 7, 2, h - 14, border2);
    }
  }

  function makeButtonBitmap(w, h, label, enabled = true) {
    const b = new Bitmap(w, h);
    drawPanel(b, w, h, THEME.buttonOuter, THEME.buttonInner, THEME.bevel, THEME.bevelStrong);
    b.fontSize = 20;
    b.textColor = enabled ? THEME.buttonText : THEME.buttonDisabled;
    b.drawText(label, 0, 0, w, h, "center");
    return b;
  }

  function hit(sprite, gx, gy) {
    if (!sprite || !sprite.visible) return false;
    const r = sprite.getBounds();
    return gx >= r.x && gx < r.x + r.width && gy >= r.y && gy < r.y + r.height;
  }

  function calcLayout() {
    const R = LAYOUT.reel;
    const reelsW = (R.w * R.cols) + (R.gapX * (R.cols - 1));

    const lcdX = Math.floor((LAYOUT.w - LAYOUT.lcd.w) / 2);
    const lcdY = LAYOUT.lcd.y;

    const cabinetCenterX = Math.floor(LAYOUT.w / 2);
    const middleIndex = 1;
    const middleCenterOffset = middleIndex * (R.w + R.gapX) + Math.floor(R.w / 2);
    let reelX = cabinetCenterX - middleCenterOffset;

    const leftLimit = LAYOUT.leftColumnW + LAYOUT.sideMargin;
    const rightLimit = (LAYOUT.w - LAYOUT.rightColumnW) - reelsW - LAYOUT.sideMargin;
    reelX = Math.max(leftLimit, Math.min(rightLimit, reelX));

    const reelY = lcdY + LAYOUT.lcd.h + 30;
    const stopY = reelY + LAYOUT.stopBaselineReelH + LAYOUT.stopGapFromReel;

    const backColX = LAYOUT.w - LAYOUT.rightColumnW;
    const backX = backColX + Math.floor((LAYOUT.rightColumnW - LAYOUT.back.w) / 2);
    const backY = LAYOUT.h - LAYOUT.back.h - LAYOUT.bottomMargin;

    const baseLeverX = Math.floor((LAYOUT.leftColumnW - LAYOUT.lever.w) / 2);
    const leverNudge = Math.floor(LAYOUT.lever.w * LAYOUT.leverShiftTowardReels);
    let leverX = baseLeverX + leverNudge;
    leverX = Math.max(LAYOUT.sideMargin, leverX);

    let leverY = reelY - 10;
    const minLeverY = lcdY + LAYOUT.lcd.h + 10;
    if (leverY < minLeverY) leverY = minLeverY;

    const maxLeverBottom = stopY - LAYOUT.leverStopSafeGap;
    const bottomIf = leverY + LAYOUT.lever.h;
    if (bottomIf > maxLeverBottom) {
      leverY -= (bottomIf - maxLeverBottom);
      if (leverY < minLeverY) leverY = minLeverY;
    }

    return { reelX, reelY, stopY, leverX, leverY, backX, backY, lcdX, lcdY };
  }

  function stopSetAt(strip, midIndex) {
    const n = strip.length;
    const i = ((midIndex % n) + n) % n;
    const top = strip[(i - 1 + n) % n];
    const mid = strip[i];
    const bot = strip[(i + 1) % n];
    return { top, mid, bot, i };
  }

  function buildBoardFromMidIndices(strips3, midIdx3) {
    const L = stopSetAt(strips3[0], midIdx3[0]);
    const C = stopSetAt(strips3[1], midIdx3[1]);
    const R = stopSetAt(strips3[2], midIdx3[2]);
    return { L, C, R };
  }

  function isTriple(a, b, c) { return a === b && b === c; }

  function violatesNoOtherTriples(board) {
    const { L, C, R } = board;
    if (isTriple(L.top, C.top, R.top)) return true;
    if (isTriple(L.bot, C.bot, R.bot)) return true;
    if (isTriple(L.top, C.mid, R.bot)) return true;
    if (isTriple(L.bot, C.mid, R.top)) return true;
    return false;
  }

  // ============================================================
  // Reel sprite（7を超極太 / 中段判定と描画を一致）
  // ============================================================
  class Sprite_Reel extends Sprite {
    constructor(w, h, padY, symbols) {
      super(new Bitmap(w, h));
      this._w = w;
      this._h = h;
      this._padY = padY;

      this._symbols = symbols.slice();
      this._cellH = 44;

      this._offset = 0;
      this._speed = 22;

      this._state = "idle";
      this._target = 0;
      this._plannedTarget = null;
      this._stopRequested = false;

      this.refresh();
    }

    symbols() { return this._symbols.slice(); }

    startSpin(plannedTargetIndex) {
      this._state = "spin";
      this._plannedTarget = (plannedTargetIndex === null || plannedTargetIndex === undefined) ? null : plannedTargetIndex;
      this._stopRequested = false;
    }

    requestStop() {
      if (this._state !== "spin") return;
      if (this._plannedTarget !== null) this._target = this._plannedTarget;
      else this._target = randInt(this._symbols.length);
      this._state = "stopping";
      this._stopRequested = true;
    }

    isSpinning() { return this._state === "spin" || this._state === "stopping"; }
    isIdle() { return this._state === "idle"; }

    currentIndex() {
      const n = this._symbols.length;
      const total = n * this._cellH;
      const centerCoord = (this._h / 2) + this._offset;
      const norm = ((centerCoord % total) + total) % total;
      return Math.floor(norm / this._cellH) % n;
    }

    currentSymbol() { return this._symbols[this.currentIndex()]; }

    snapToTarget() {
      const n = this._symbols.length;
      const total = n * this._cellH;
      const targetCenter = (this._target * this._cellH) + (this._cellH / 2);
      const windowCenter = this._h / 2;
      let off = targetCenter - windowCenter;
      off = ((off % total) + total) % total;
      this._offset = off;
    }

    update() {
      super.update();
      const total = this._symbols.length * this._cellH;

      if (this._state === "spin") {
        this._offset = (this._offset + this._speed) % total;
        this.refresh();
      } else if (this._state === "stopping") {
        const step = Math.max(8, Math.floor(this._speed * 0.6));
        this._offset = (this._offset + step) % total;

        if (this.currentIndex() === this._target) {
          this.snapToTarget();
          this._state = "idle";
        }
        this.refresh();
      }
    }

    drawSymbolBold(b, text, x, y, w, h) {
      if (text !== "7") {
        b.drawText(text, x, y, w, h, "center");
        return;
      }
      const r = 3;
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          b.drawText(text, x + ox, y + oy, w, h, "center");
        }
      }
    }

    refresh() {
      const b = this.bitmap;
      b.clear();

      b.fillRect(0, 0, this._w, this._h, THEME.reelOuter);
      b.fillRect(3, 3, this._w - 6, this._h - 6, THEME.reelInner);

      const bandY = Math.floor(this._h / 2 - this._cellH / 2);
      b.fillRect(4, bandY, this._w - 8, this._cellH, THEME.reelCenterGlow);

      const n = this._symbols.length;
      const total = n * this._cellH;
      const centerCoord = (this._h / 2) + this._offset;
      const norm = ((centerCoord % total) + total) % total;

      const base = Math.floor(norm / this._cellH) % n;
      const within = norm - (base * this._cellH);
      const frac = within - (this._cellH / 2);

      b.fontSize = 28;
      b.textColor = "#ffffff";

      for (let i = -3; i <= 3; i++) {
        const idx = (base + i + n) % n;
        const sym = this._symbols[idx];

        const y = this._padY + (this._h / 2 - this._cellH / 2) + (i * this._cellH) - frac;
        const iy = Math.floor(y);

        b.fillRect(6, iy + 2, this._w - 12, this._cellH - 4, THEME.reelCell);

        b.fontSize = (sym === "BAR") ? 24 : 28;
        this.drawSymbolBold(b, String(sym), 0, iy, this._w, this._cellH);
      }

      const cy = Math.floor(this._h / 2);
      b.fillRect(0, cy - 1, this._w, 2, THEME.reelCenterLine);
    }
  }

  // ============================================================
  // Scene
  // ============================================================
  
class Scene_SlotCabinet extends Scene_Base {
    create() {
      super.create();

      this._phase = "idle";
      this._games = 0;

      this._mode = MODE.LOW;
      this._guard = 0;

      this._bonusRemain = 0;
      this._bonusType = "";

      // モンスターRUSH
      this._rushRemain = 0;
      this._rushAwarded = false;
      this._rushAwardFlash = 0;

      this._rushStartCue = 0;
      this._rushStartShowG = 0;
      this._rushEnterHoldLevers = 0; // 突入画像の保持（レバー回数）

      // RUSH開始の遅延キュー（🍒連続演出と重なった場合に、演出終了後に開始する）
      this._queuedRushStart = false;
      this._queuedRushG = 0;

      // RUSH上乗せ表示（次レバーまで保持）
      this._showRushAddImage = false;
      this._rushAddText = "";

      // 🍒ステップシーケンス（確定仕様）
      //  step: -1(なし) / 0..4(表示中)
      this._cherrySeqStep = -1;
      this._cherrySeqStrong = false;
      this._cherrySeqResult = "NONE"; // "BB"|"RB"|"NONE"
      this._cherryDecisionCountdown = -1; // レバー回数で減算。0になったスピンが「決着スピン」
      this._cherryClearOnNextLever = false;

      // 🍒決着でのボーナスは「次のゲーム（次レバー）」で発動させる
      this._pendingBonusType = ""; // "BB"|"RB"|""

      // 決着勝利レインボーオーラ
      this._auraT = 0;
      this._auraHoldUntilLever = false;

      // plan
      this._plannedTargets = [null, null, null];
      this._lastBetPaid = 0;

      // LCD
      this._lcdCenterText = "READY";
      this._lcdSubText = "";
      this._lcdEffectT = 0;
      this._lcdDirty = true;
      this._lcdRedrawCooldown = 0;

      this.createDim();
      this.createRoot();
      this.createCabinetFrame();
      this.createLCD();
      this.createLCDSprites();
      this.createReels();
      this.createButtons();
      this.createExitConfirmModal();

      this.setPhase("idle");
    }

    coin() { return $gameVariables.value(ECON.coinVarId) || 0; }
    gainCoin(n) {
      const v = this.coin() + (n | 0);
      $gameVariables.setValue(ECON.coinVarId, Math.max(0, v));
    }

    medal() { return $gameVariables.value(ECON.medalVarId) || 0; }
    gainMedal(n) {
      const v = this.medal() + (n | 0);
      $gameVariables.setValue(ECON.medalVarId, Math.max(0, v));
    }


    isBonus() { return this._bonusRemain > 0; }
    isRush() { return this._rushRemain > 0; }

    createDim() {
      const s = new Sprite(new Bitmap(Graphics.boxWidth, Graphics.boxHeight));
      s.bitmap.fillRect(0, 0, Graphics.boxWidth, Graphics.boxHeight, THEME.dim);
      this.addChild(s);
    }

    createRoot() {
      this._root = new Sprite();
      this._root.x = Math.floor((Graphics.boxWidth - LAYOUT.w) / 2);
      this._root.y = Math.floor((Graphics.boxHeight - LAYOUT.h) / 2);
      this.addChild(this._root);
    }

    createCabinetFrame() {
      const b = new Bitmap(LAYOUT.w, LAYOUT.h);
      drawPanel(b, LAYOUT.w, LAYOUT.h, THEME.cabinetOuter, THEME.cabinetInner, THEME.bevel, THEME.bevelStrong);
      this._cabinet = new Sprite(b);
      this._root.addChild(this._cabinet);

      const vb = new Bitmap(760, 24);
      vb.fontSize = 14;
      vb.textColor = "rgba(255,255,255,0.65)";
      vb.drawText(VERSION, 0, 0, 760, 24, "left");
      const vs = new Sprite(vb);
      vs.x = 10;
      vs.y = LAYOUT.h - 28;
      this._root.addChild(vs);
    }

    createLCD() {
      const P = calcLayout();
      const L = LAYOUT.lcd;

      this._lcd = new Sprite(new Bitmap(L.w, L.h));
      this._lcd.x = P.lcdX;
      this._lcd.y = P.lcdY;
      this._root.addChild(this._lcd);

      this.requestLCDRedraw();
    }

    setPictureIfChanged(sprite, name) {
      if (!sprite) return;
      if (sprite._picName === name) return;
      sprite._picName = name;
      const bmp = ImageManager.loadPicture(name);
      // 画像ロード完了後にフィット計算をやり直す（width/height=0問題を避ける）
      if (bmp && bmp.addLoadListener) {
        bmp.addLoadListener(() => {
          if (this && this.requestLCDRedraw) this.requestLCDRedraw();
        });
      }
      sprite.bitmap = bmp;
    }

    createLCDSprites() {
      // LCD画像レイヤ（1枚だけを差し替えて常時表示）
      // ※画像が大きい/非透過でも文字と被らないよう「左エリアにクリップ」する
      this._lcdLayer = new Sprite();
      this._lcdLayer.x = this._lcd.x;
      this._lcdLayer.y = this._lcd.y;
      this._root.addChild(this._lcdLayer);

      this._allySpr = new Sprite();
      this._allySpr._picName = "";
      this._allySpr.visible = true;

      // 左エリア（画像枠）と右エリア（文字枠）を分離
      const T = LCD_PLACEMENT.text;
      const maskW = Math.max(10, T.x - 14); // 右テキスト開始より少し手前までを画像エリアにする
      const maskH = LAYOUT.lcd.h;

      this._allyMask = new PIXI.Graphics();
      this._allyMask.beginFill(0xffffff, 1);
      this._allyMask.drawRect(0, 0, maskW, maskH);
      this._allyMask.endFill();

      this._allySpr.mask = this._allyMask;
      this._lcdLayer.addChild(this._allyMask);

      // 初期位置（最終的な拡大縮小は redrawLCD() で画像サイズに合わせて毎回フィット）
      this._allySpr.x = 8;
      this._allySpr.y = 34; // HUDの下から表示
      this._allySpr.scale.x = this._allySpr.scale.y = 1.0;

      this._lcdLayer.addChild(this._allySpr);

      // --- Added: overlay layer for texts above image ---
      this._lcdOverlay = new Sprite(new Bitmap(LAYOUT.lcd.w, LAYOUT.lcd.h));
      this._lcdOverlay.x = 0;
      this._lcdOverlay.y = 0;
      this._lcdLayer.addChild(this._lcdOverlay);
    }

    createReels() {
      const P = calcLayout();
      const R = LAYOUT.reel;

      this._reels = [];
      for (let i = 0; i < R.cols; i++) {
        const reel = new Sprite_Reel(R.w, R.h, R.padY, REEL_STRIPS[i]);
        reel.x = P.reelX + i * (R.w + R.gapX);
        reel.y = P.reelY;
        this._root.addChild(reel);
        this._reels.push(reel);
      }
    }

    createButtons() {
      const P = calcLayout();
      const R = LAYOUT.reel;
      const S = LAYOUT.stop;

      this._stops = [];
      for (let i = 0; i < 3; i++) {
        const spr = new Sprite(makeButtonBitmap(S.w, S.h, "STOP", false));
        spr.x = P.reelX + i * (R.w + R.gapX) + Math.floor((R.w - S.w) / 2);
        spr.y = P.stopY;
        spr._enabled = false;
        this._root.addChild(spr);
        this._stops.push(spr);
      }

      this._lever = new Sprite(makeButtonBitmap(LAYOUT.lever.w, LAYOUT.lever.h, "レバー", true));
      this._lever.x = P.leverX;
      this._lever.y = P.leverY;
      this._lever._enabled = true;
      this._root.addChild(this._lever);

      this._back = new Sprite(makeButtonBitmap(LAYOUT.back.w, LAYOUT.back.h, "BACK", true));
      this._back.x = P.backX;
      this._back.y = P.backY;
      this._back._enabled = true;
      this._root.addChild(this._back);
    }


    // ============================================================
    // BACK確認（やめる/続ける）
    // ============================================================
    // ============================================================
    // BACK確認モーダル（Spriteベース：BET1000版と同じ見た目）
    // ============================================================
    createExitConfirmModal() {
      const w = 420;
      const h = 180;

      this._confirmExitVisible = false;

      this._confirmExit = new Sprite(new Bitmap(w, h));
      this._confirmExit.x = Math.floor((Graphics.boxWidth - w) / 2);
      this._confirmExit.y = Math.floor((Graphics.boxHeight - h) / 2);
      this._confirmExit.visible = false;

      // window
      drawPanel(this._confirmExit.bitmap, w, h, "rgba(0,0,0,0.55)", "rgba(20,20,20,0.95)", THEME.bevelStrong, THEME.bevel);

      const b = this._confirmExit.bitmap;
      b.fontSize = 26;
      b.textColor = "#ffffff";
      b.drawText("やめますか？", 0, 22, w, 40, "center");

      // Buttons
      const bw = 160;
      const bh = 56;
      const gap = 24;
      const y = h - bh - 26;
      const x1 = Math.floor((w - (bw * 2 + gap)) / 2);

      this._confirmExitYes = new Sprite(makeButtonBitmap(bw, bh, "やめる", true));
      this._confirmExitYes.x = this._confirmExit.x + x1;
      this._confirmExitYes.y = this._confirmExit.y + y;
      this._confirmExitYes._enabled = true;
      this._confirmExitYes.visible = false;

      this._confirmExitNo = new Sprite(makeButtonBitmap(bw, bh, "続ける", true));
      this._confirmExitNo.x = this._confirmExit.x + x1 + bw + gap;
      this._confirmExitNo.y = this._confirmExit.y + y;
      this._confirmExitNo._enabled = true;
      this._confirmExitNo.visible = false;

      this.addChild(this._confirmExit);
      this.addChild(this._confirmExitYes);
      this.addChild(this._confirmExitNo);
    }

    showExitConfirm() {
      if (this._confirmExitVisible) return;
      this._confirmExitVisible = true;
      if (this._confirmExit) this._confirmExit.visible = true;
      if (this._confirmExitYes) this._confirmExitYes.visible = true;
      if (this._confirmExitNo) this._confirmExitNo.visible = true;
    }

    hideExitConfirm() {
      this._confirmExitVisible = false;
      if (this._confirmExit) this._confirmExit.visible = false;
      if (this._confirmExitYes) this._confirmExitYes.visible = false;
      if (this._confirmExitNo) this._confirmExitNo.visible = false;
    }
    setStopsEnabled(enabled) {
      const S = LAYOUT.stop;
      for (const s of this._stops) {
        s.bitmap = makeButtonBitmap(S.w, S.h, "STOP", enabled);
        s._enabled = !!enabled;
      }
    }

    setLeverEnabled(enabled) {
      const L = LAYOUT.lever;
      this._lever.bitmap = makeButtonBitmap(L.w, L.h, "レバー", enabled);
      this._lever._enabled = !!enabled;
    }

    requestLCDRedraw() { this._lcdDirty = true; }

    forceLCD(centerText, subText = "") {
      this._lcdCenterText = centerText;
      this._lcdSubText = subText;
      this.requestLCDRedraw();
    }

    // ============================================================
    // モード：転落
    // ============================================================
    updateModeDecay() {
      if (this._guard > 0) { this._guard--; return; }
      if (this._mode === MODE.SUPER) {
        if (randBool(LEMON_UP.fallSuperToHigh)) {
          this._mode = MODE.HIGH;
          this._guard = Math.min(10, LEMON_UP.guardHigh);
        }
      } else if (this._mode === MODE.HIGH) {
        if (randBool(LEMON_UP.fallHighToLow)) {
          this._mode = MODE.LOW;
          this._guard = 0;
        }
      }
    }

    applyLemonUp(kind) {
      if (this._mode === MODE.LOW) {
        const p = LEMON_UP.low_to_high[kind] || 0;
        if (randBool(p)) { this._mode = MODE.HIGH; this._guard = LEMON_UP.guardHigh; }
      } else if (this._mode === MODE.HIGH) {
        const p = LEMON_UP.high_to_super[kind] || 0;
        if (randBool(p)) { this._mode = MODE.SUPER; this._guard = LEMON_UP.guardSuper; }
      }
    }

    // ============================================================
    // 🍒：結果確定＆シーケンス開始
    // ============================================================
    decideCherryResult(isStrong) {
      const winP = isStrong ? CHERRY.strongWin : CHERRY.weakWin;
      const win = randBool(winP);
      if (!win) return "NONE";
      return randBool(0.5) ? "BB" : "RB";
    }

    startCherrySequence(isStrong) {
      // すでに進行中でも、最新を優先して上書き（仕様上OK）
      this._cherrySeqStrong = !!isStrong;
      this._cherrySeqResult = this.decideCherryResult(!!isStrong);

      this._cherrySeqStep = 0;                 // 成立G：step0
      this._cherryDecisionCountdown = CHERRY.delaySpins; // 次のレバーから 4回目で決着スピン
      this._cherryClearOnNextLever = false;     // step4表示後にtrueへ
    }

    // 🍒シーケンスを完全リセット（決着→次レバーONでベース画像へ戻す用）
    clearCherrySequence() {
      this._cherrySeqStep = -1;
      this._cherrySeqStrong = false;
      this._cherrySeqResult = "NONE";
      this._cherryDecisionCountdown = -1;
      this._cherryClearOnNextLever = false;
      this._auraT = 0;
      this._auraHoldUntilLever = false;
      // テキストはforceLCD側で上書きされるが、念のため
      // （ベース表示は currentLCDText/currentLCDPicName が担う）
    }


// 🍒連続演出中の「結果書き換え抽選」
// 連続演出（決着前）に再度🍒を引いた場合、シーケンスをリセットせず結果だけ抽選で書き換える。
isCherrySequenceRunning() {
  return (this._cherrySeqStep >= 0 && this._cherrySeqStep < 4 && this._cherryDecisionCountdown > 0);
}

tryRewriteCherryResult(isStrong) {
  // 既にBBならこれ以上は上げない
  if (this._cherrySeqResult === "BB") return false;

  // 強🍒を引いたなら「強」扱いに上書き（表示上のチャンス/大チャンスにも効く）
  if (isStrong) this._cherrySeqStrong = true;

  // 書き換えテーブル（控えめ）：NONE→RB/BB、RB→BB
  // ※ユーザー要望：演出リセットではなく“結果の書き換え抽選”を行う
  let changed = false;

  if (this._cherrySeqResult === "NONE") {
    const toBB = randBool(isStrong ? 0.14 : 0.08);
    if (toBB) {
      this._cherrySeqResult = "BB";
      changed = true;
    } else {
      const toRB = randBool(isStrong ? 0.28 : 0.18);
      if (toRB) {
        this._cherrySeqResult = "RB";
        changed = true;
      }
    }
  } else if (this._cherrySeqResult === "RB") {
    const toBB = randBool(isStrong ? 0.20 : 0.10);
    if (toBB) {
      this._cherrySeqResult = "BB";
      changed = true;
    }
  }

  return changed;
}

    // ============================================================
    // モンスターRUSH：開始演出
    // ============================================================
    queueRushStartLCD(showG) {
      this._rushStartCue = RUSH.startMsgFrames;
      this._rushStartShowG = showG | 0;
      // 突入画像は「突入の次のレバーON」ではなく「さらにその次のレバーON」まで（合計2回）保持
      this._rushEnterHoldLevers = 2;
      this.forceLCD("モンスターRUSH突入", "");
    }

    updateRushStartCue() {
      if (this._rushStartCue <= 0) return;
      this._rushStartCue--;
      if (this._rushStartCue === 0) {
        const g = (this._rushStartShowG > 0) ? this._rushStartShowG : RUSH.G;
        this.forceLCD(`モンスターRUSH ${g}G`, "");
      }
    }

    isRushEntering() {
      // 画像はレバー回数で保持。テキストキュー中も突入扱いにする。
      return (this._rushEnterHoldLevers > 0) || (this._rushStartCue > 0);
    }


    // 🍒連続演出とRUSH開始が重なった場合：演出が終わったタイミングで開始する
    hasCherrySequence() {
      return this._cherrySeqStep >= 0 || this._cherryDecisionCountdown >= 0;
    }

    queueRushStartAfterCherry(g) {
      this._queuedRushStart = true;
      this._queuedRushG = g | 0;
    }

    startQueuedRushIfAny() {
      if (!this._queuedRushStart) return false;
      if (this.hasCherrySequence()) return false; // まだ演出中
      if (this._rushRemain > 0) { // 既に開始済み
        this._queuedRushStart = false;
        this._queuedRushG = 0;
        return false;
      }
      const g = (this._queuedRushG > 0) ? this._queuedRushG : RUSH.G;
      this._queuedRushStart = false;
      this._queuedRushG = 0;
      this._rushRemain = g;
      this.queueRushStartLCD(g);
      this._lcdDirty = true;
      return true;
    }

    showRushAdd(addG) {
      this._showRushAddImage = true;
      this._rushAddText = `+${addG}G`;
      this._lcdDirty = true;
      // 次レバーで消す（消す処理は onLever() で一括）
    }


    tryStartRushByLemonCount(lemonCount) {
      if (this._rushRemain > 0) return false;

      let p = 0;
      if (lemonCount >= 3) p = RUSH.p3;
      else if (lemonCount === 2) p = RUSH.p2;
      else if (lemonCount === 1) p = RUSH.p1;

      if (p > 0 && randBool(p)) {
        // 🍒連続演出と重なったら、演出終了後にRUSH突入表示→開始
        if (this.hasCherrySequence()) {
          this.queueRushStartAfterCherry(RUSH.G);
          return true;
        }
        this._rushRemain = RUSH.G;
        this.queueRushStartLCD(RUSH.G);
        return true;
      }
      return false;
    }

    tryStartRushByBellTriple() {
      if (this._rushRemain > 0) return false;
      if (randBool(RUSH.p1)) {
        if (this.hasCherrySequence()) {
          this.queueRushStartAfterCherry(RUSH.G);
          return true;
        }
        this._rushRemain = RUSH.G;
        this.queueRushStartLCD(RUSH.G);
        return true;
      }
      return false;
    }

    tryExtendRushByLemon(lemonCount) {
      if (lemonCount <= 0) return { extended: false, add: 0 };
      if (!this.isRush()) return { extended: false, add: 0 };
      if (this._rushRemain >= RUSH.cap) return { extended: false, add: 0 };

      // 上乗せ抽選ゲート（RUSH中のみ）
      let gateP = 0;
      if (lemonCount >= 3) gateP = 0.18;
      else if (lemonCount === 2) gateP = 0.08;
      else if (lemonCount === 1) gateP = 0.03;

      if (!randBool(gateP)) return { extended: false, add: 0 };

      const stage = pickByProb(RUSH.extendStages);
      const rawAdd = randRangeInt(stage.min, stage.max);

      const before = this._rushRemain;
      const after = clamp(before + rawAdd, 0, RUSH.cap);
      const add = after - before;
      if (add > 0) {
        this._rushRemain = after;
        return { extended: true, add };
      }
      return { extended: false, add: 0 };
    }

    tryBonusRushAdd() {
      if (!this.isRush()) return { added: false, add: 0 };
      if (this._rushRemain >= RUSH.cap) return { added: false, add: 0 };

      if (randBool(RUSH.bonusAddNoneP)) return { added: false, add: 0 };

      const stage = pickByProb(RUSH.extendStages);
      const rawAdd = randRangeInt(stage.min, stage.max);

      const before = this._rushRemain;
      const after = clamp(before + rawAdd, 0, RUSH.cap);
      const add = after - before;
      if (add > 0) {
        this._rushRemain = after;
        return { added: true, add };
      }
      return { added: false, add: 0 };
    }

    tryAwardRushDuringBonus() {
      if (this.isRush()) return false;
      if (this._rushAwarded) return false;
      if (randBool(RUSH.awardP)) {
        this._rushAwarded = true;
        this._rushAwardFlash = 45;
        this.forceLCD("モンスターRUSH獲得", "");
        return true;
      }
      return false;
    }

    // ============================================================
    // 停止目の事前決定
    // ============================================================
    planOutcome() {
      const strips = [this._reels[0].symbols(), this._reels[1].symbols(), this._reels[2].symbols()];
      const idx = (reelIndex, sym) => strips[reelIndex].indexOf(sym);

      // ボーナス中は💰揃いで“遊技感”維持（仕様維持）
      if (this.isBonus()) {
        this._plannedTargets = [idx(0, "💰"), idx(1, "💰"), idx(2, "💰")];
        return;
      }

      // 🍒決着スピン（カウントが0になったスピン）を強制
      if (this._cherryDecisionCountdown === 0) {
        if (this._cherrySeqResult === "BB") {
          this._plannedTargets = [idx(0, "7"), idx(1, "7"), idx(2, "7")];
        } else if (this._cherrySeqResult === "RB") {
          this._plannedTargets = [idx(0, "BAR"), idx(1, "BAR"), idx(2, "BAR")];
        } else {
          // NONE は 🍋🍋🍋
          this._plannedTargets = [idx(0, "🍋"), idx(1, "🍋"), idx(2, "🍋")];
        }
        return;
      }

      const d = DIRECT[this._mode] || DIRECT[MODE.LOW];
      if (randBool(d.bb)) { this._plannedTargets = [idx(0, "7"), idx(1, "7"), idx(2, "7")]; return; }
      if (randBool(d.rb)) { this._plannedTargets = [idx(0, "BAR"), idx(1, "BAR"), idx(2, "BAR")]; return; }

      // 🍒を狙って出す（決着予約とは独立でOK：演出が重いならここで抑制も可能）
      if (randBool(CHERRY.pTriple)) {
        const midIdx = [idx(0, "🍒"), idx(1, "🍒"), idx(2, "🍒")];
        const board = buildBoardFromMidIndices(strips, midIdx);
        if (!violatesNoOtherTriples(board)) { this._plannedTargets = midIdx; return; }
      }
      if (randBool(CHERRY.pDouble)) {
        const pat = randInt(3);
        const otherChoices = ["🍋", "💰", "BAR", "7", "🔔"];
        const other = otherChoices[randInt(otherChoices.length)];

        const tSym = [other, other, other];
        if (pat === 0) { tSym[0] = "🍒"; tSym[1] = "🍒"; }
        if (pat === 1) { tSym[0] = "🍒"; tSym[2] = "🍒"; }
        if (pat === 2) { tSym[1] = "🍒"; tSym[2] = "🍒"; }

        const midIdx = [idx(0, tSym[0]), idx(1, tSym[1]), idx(2, tSym[2])];
        const board = buildBoardFromMidIndices(strips, midIdx);
        if (!violatesNoOtherTriples(board)) { this._plannedTargets = midIdx; return; }
      }

      const dist = (this.isRush() ? RUSH.dist : STOP_DIST_REST);

      for (let attempt = 0; attempt < 300; attempt++) {
        const midSyms = [pickByProb(dist).sym, pickByProb(dist).sym, pickByProb(dist).sym];
        const midIdx = [idx(0, midSyms[0]), idx(1, midSyms[1]), idx(2, midSyms[2])];

        const board = buildBoardFromMidIndices(strips, midIdx);
        if (violatesNoOtherTriples(board)) continue;

        this._plannedTargets = midIdx;
        return;
      }

      this._plannedTargets = [idx(0, "🍋"), idx(1, "🔔"), idx(2, "BAR")];
    }

    // ============================================================
    // 中段判定
    // ============================================================
    readMidLine() {
      return [this._reels[0].currentSymbol(), this._reels[1].currentSymbol(), this._reels[2].currentSymbol()];
    }

    countSymbol(line, sym) {
      let c = 0;
      for (const s of line) if (s === sym) c++;
      return c;
    }

    // ============================================================
    // 判定＆払い出し（RUSH抽選/延長）
    // ============================================================
    judgeAndPayout() {
      const betPaid = this._lastBetPaid | 0;

      // ======================================================
      // 🍒決着スピンは「事前抽選の結果」を優先（表示＝ally_win なら必ずBB/RB）
      // ※プレイヤー停止タイミング等でリール表示がズレても、結果はブレさせない
      // ======================================================
      if (this._cherryDecisionCountdown === 0) {
        if (this._cherrySeqResult === "BB") {
          // 決着スピンでは“次のゲームで”ボーナス発動（ally_win→次レバーでBB）
          this._pendingBonusType = "BB";
          return { kind: "CHERRY_DECIDE_BB", msg: "" };
        } else if (this._cherrySeqResult === "RB") {
          this._pendingBonusType = "RB";
          return { kind: "CHERRY_DECIDE_RB", msg: "" };
        } else {
          // NONE は 🍋🍋🍋 相当（+20枚＋昇格＋（RUSH中なら上乗せゲート））
          const pay = ECON.payoutBet * ECON.payX2;
          this.gainMedal(pay);
          this.applyLemonUp("triple");

          if (!this.isRush()) {
            const started = this.tryStartRushByLemonCount(3);
            if (started) return { kind: "RUSH_START", msg: "" };
          } else {
            const ex = this.tryExtendRushByLemon(3);
            if (ex.extended) return { kind: "RUSH_EXT", msg: `+${ex.add}G`, addG: ex.add };
          }
          return { kind: "x2", msg: `+${pay}` };
        }
      }

      const [a, b, c] = this.readMidLine();

      if (a === b && b === c) {
        const x = a;

        if (x === "💰") {
          const pay = ECON.payoutBet * ECON.payX10;
          this.gainMedal(pay);
          return { kind: "x10", msg: `+${pay}` };
        }

        if (x === "🍋") {
          const pay = ECON.payoutBet * ECON.payX2;
          this.gainMedal(pay);
          this.applyLemonUp("triple");

          if (!this.isRush()) {
            const started = this.tryStartRushByLemonCount(3);
            if (started) return { kind: "RUSH_START", msg: "" };
          } else {
            const ex = this.tryExtendRushByLemon(3);
            if (ex.extended) return { kind: "RUSH_EXT", msg: `+${ex.add}G`, addG: ex.add };
          }
          return { kind: "x2", msg: `+${pay}` };
        }

        if (x === "7") {
          // 🍒連続演出中の直撃は「即ボーナス」ではなく「決着結果の書き換え」にする
          if (this.isCherrySequenceRunning()) {
            this._cherrySeqResult = "BB";
            return { kind: "CHERRY_DIRECT_BB", msg: "" };
          }

          this._bonusType = "BB";
          this._bonusRemain = BONUS.BB_G;
          this._games = 0;
          return { kind: "BB", msg: "" };
        }

        if (x === "BAR") {
          // 🍒連続演出中の直撃は「即ボーナス」ではなく「決着結果の書き換え」にする
          if (this.isCherrySequenceRunning()) {
            this._cherrySeqResult = "RB";
            return { kind: "CHERRY_DIRECT_RB", msg: "" };
          }

          this._bonusType = "RB";
          this._bonusRemain = BONUS.RB_G;
          this._games = 0;
          return { kind: "RB", msg: "" };
        }

        if (x === "🍒") {
          if (betPaid > 0) this.gainCoin(betPaid);

          // 🍒連続演出中は「リセット」ではなく「結果書き換え抽選」
          if (this.isCherrySequenceRunning()) {
            this.tryRewriteCherryResult(true);
            return { kind: "CRS_REWRITE", msg: "" };
          }

          this.startCherrySequence(true); // 🍒🍒🍒 は強扱い
          return { kind: "CRS", msg: "" };
        }

        if (x === "🔔") {
          const started = this.tryStartRushByBellTriple();
          return { kind: started ? "RUSH_START_BELL" : "BELL_CHANCE", msg: "" };
        }

        return { kind: "triple", msg: "" };
      }

      const cherryCount = this.countSymbol([a, b, c], "🍒");
      if (cherryCount === 2) {
        if (betPaid > 0) this.gainCoin(betPaid);

        // 🍒連続演出中は「リセット」ではなく「結果書き換え抽選」
        if (this.isCherrySequenceRunning()) {
          this.tryRewriteCherryResult(false);
          return { kind: "CRW_REWRITE", msg: "" };
        }

        this.startCherrySequence(false); // 🍒2は弱
        return { kind: "CRW", msg: "" };
      }

      const lemonCount = this.countSymbol([a, b, c], "🍋");
      if (lemonCount === 2) this.applyLemonUp("double");
      else if (lemonCount === 1) this.applyLemonUp("single");

      if (lemonCount >= 1) {
        if (!this.isRush()) {
          const started = this.tryStartRushByLemonCount(lemonCount);
          if (started) return { kind: "RUSH_START", msg: "" };
        } else {
          const ex = this.tryExtendRushByLemon(lemonCount);
          if (ex.extended) return { kind: "RUSH_EXT", msg: `+${ex.add}G`, addG: ex.add };
        }
      }

      return { kind: "lose", msg: "" };
    }

    // ============================================================
    // LCD描画
    // ============================================================
    drawLCDBorder(b, L) {
      b.fillRect(0, 0, L.w, L.h, THEME.lcdOuter);
      b.fillRect(4, 4, L.w - 8, L.h - 8, THEME.lcdInner);
      b.fillRect(10, 10, L.w - 20, L.h - 20, THEME.lcdInset);

      b.fillRect(4, 4, L.w - 8, 2, THEME.lcdBorder);
      b.fillRect(4, L.h - 6, L.w - 8, 2, THEME.lcdBorder);
      b.fillRect(4, 4, 2, L.h - 8, THEME.lcdBorder);
      b.fillRect(L.w - 6, 4, 2, L.h - 8, THEME.lcdBorder);
    }

    drawModeSky(b, L) {
      const t = this._lcdEffectT;
      const innerX = 12, innerY = 12, innerW = L.w - 24, innerH = L.h - 24;

      let top, mid, bot, band, stars;
      if (this._mode === MODE.LOW) {
        top = "rgba(170,255,190,0.18)";
        mid = "rgba(110,240,150,0.12)";
        bot = "rgba(30,120,60,0.10)";
        band = "rgba(255,255,255,0.05)";
        stars = false;
      } else if (this._mode === MODE.HIGH) {
        top = "rgba(255,190,120,0.16)";
        mid = "rgba(255,140,80,0.12)";
        bot = "rgba(120,55,30,0.12)";
        band = "rgba(255,220,180,0.06)";
        stars = false;
      } else {
        top = "rgba(120,160,255,0.14)";
        mid = "rgba(80,110,230,0.10)";
        bot = "rgba(25,35,110,0.14)";
        band = "rgba(180,200,255,0.06)";
        stars = true;
      }

      b.fillRect(innerX, innerY, innerW, Math.floor(innerH * 0.35), top);
      b.fillRect(innerX, innerY + Math.floor(innerH * 0.35), innerW, Math.floor(innerH * 0.35), mid);
      b.fillRect(innerX, innerY + Math.floor(innerH * 0.70), innerW, innerH - Math.floor(innerH * 0.70), bot);

      const waveX = innerX + ((t * 1.2) % (innerW + 80)) - 80;
      b.fillRect(Math.floor(waveX), innerY + 22, 80, innerH - 44, band);

      if (stars) {
        const base = (t * 0.6);
        for (let i = 0; i < 14; i++) {
          const sx = innerX + Math.floor((base + i * 47) % innerW);
          const sy = innerY + 18 + Math.floor(((base * 0.7) + i * 29) % (innerH - 36));
          b.fillRect(sx, sy, 2, 2, "rgba(220,235,255,0.10)");
        }
      }
    }

    drawRainbowAura(b, L) {
      const colors = [
        "rgba(255,70,70,0.55)",
        "rgba(255,170,70,0.55)",
        "rgba(255,255,70,0.55)",
        "rgba(70,255,120,0.55)",
        "rgba(70,200,255,0.55)",
        "rgba(120,70,255,0.55)",
        "rgba(255,70,220,0.55)",
      ];
      const thick = 16;
      for (let i = 0; i < thick; i++) {
        const c = colors[(i + (this._lcdEffectT >> 2)) % colors.length];
        b.fillRect(4 - i, 4 - i, L.w - 8 + i * 2, 2, c);
        b.fillRect(4 - i, L.h - 6 + i, L.w - 8 + i * 2, 2, c);
        b.fillRect(4 - i, 4 - i, 2, L.h - 8 + i * 2, c);
        b.fillRect(L.w - 6 + i, 4 - i, 2, L.h - 8 + i * 2, c);
      }
    }

    // ============================================================
    // LCD画像：優先順位で「今の1枚」を決める（常時表示）
    // 優先：🍒step > RUSH突入 > ボーナス中 > RUSH中 > 通常(モード歩き)
    // ============================================================
    modeWalkPic() {
      if (this._mode === MODE.SUPER) return LCD_PICS.walkNight;
      if (this._mode === MODE.HIGH)  return LCD_PICS.walkEvening;
      return LCD_PICS.walkDay;
    }

    modeBonusPic() {
      return LCD_PICS.bonus;
    }

    cherryStepPic(step, isWin) {
      if (step === 0) return LCD_PICS.cherryChance;
      if (step === 1) return LCD_PICS.cherryKehai;
      if (step === 2) return LCD_PICS.cherryFound;
      if (step === 3) return LCD_PICS.cherryBattle;
      if (step === 4) return isWin ? LCD_PICS.cherryWin : LCD_PICS.cherryLose;
      return LCD_PICS.cherryChance;
    }

    currentLCDPicName() {
      // 1) 🍒シーケンス最優先
      if (this._cherrySeqStep >= 0) {
        const isWin = (this._cherrySeqResult === "BB" || this._cherrySeqResult === "RB");
        return this.cherryStepPic(this._cherrySeqStep, isWin);
      }

            // 2) RUSH上乗せ表示（次レバーまで）
      if (this._showRushAddImage) {
        return LCD_PICS.rushAdd;
      }

      // 3) ボーナス最終G（BB/RB共通）
      if (this.isBonus() && this._bonusRemain === 1) {
        return LCD_PICS.bonusEnd;
      }

      // 4) RUSH突入表示中
      if (this.isRushEntering()) {
        return LCD_PICS.rushEnter;
      }

      // 3) ボーナス中（モード別）
      if (this.isBonus()) {
        return this.modeBonusPic();
      }

      // 4) RUSH中
      if (this.isRush()) {
        return LCD_PICS.rush;
      }

      // 5) 通常（モード別歩き）
      return this.modeWalkPic();
    }

    // ============================================================
    // LCDテキスト：右側に詰めて表示
    // ============================================================
    currentLCDText() {
      // rush獲得フラッシュは最優先（ただし🍒よりは弱くしたいならここで調整）
      if (this._rushAwardFlash > 0 && this._cherrySeqStep < 0) {
        return { title: "モンスターRUSH獲得", sub: "" };
      }

      // 🍒ステップ
      if (this._cherrySeqStep >= 0) {
        if (this._cherrySeqStep === 0) {
          return { title: (this._cherrySeqStrong ? "大チャンス" : "チャンス"), sub: "" };
        }
        if (this._cherrySeqStep === 1) return { title: "モンスターの気配…！", sub: "" };
        if (this._cherrySeqStep === 2) return { title: "モンスター発見！", sub: "" };
        if (this._cherrySeqStep === 3) return { title: "勝負！", sub: "" };
        if (this._cherrySeqStep === 4) return { title: "決着！", sub: "" };
      }

      // ボーナス表示（名称確定）
      if (this.isBonus()) {
        if (this._bonusType === "BB") return { title: "セブンボーナス", sub: "" };
        if (this._bonusType === "RB") return { title: "モグボーナス", sub: "" };
      }

      // RUSH突入表示（キュー中は forceLCD を使ってるのでそっちも尊重）
      if (this.isRushEntering()) {
        return { title: this._lcdCenterText || "モンスターRUSH突入", sub: this._lcdSubText || "" };
      }

      // 通常：基本は forceLCD の内容（READY/SPIN等）
      return { title: this._lcdCenterText || "READY", sub: this._lcdSubText || "" };
    }

    redrawLCD() {
      const L = LAYOUT.lcd;
      const b = this._lcd.bitmap;
      b.clear();

      this.drawLCDBorder(b, L);
      this.drawModeSky(b, L);

      if (this._auraT > 0) this.drawRainbowAura(b, L);

      // 上段HUD（詰め）
      const HUD = LCD_PLACEMENT.hud;
      b.fontSize = HUD.font;
      b.textColor = THEME.lcdTitle;

      // 1段目：通貨（COIN / MEDAL）
      b.drawText(`COIN:${this.coin()}`, 16, HUD.y1, 230, 20, "left");
      b.drawText(`MEDAL:${this.medal()}`, L.w - 250, HUD.y1, 234, 20, "right");

      // 2段目：ゲーム数 / 残りG / ボーナス
      b.drawText(`G:${this._games}`, 16, HUD.y2, 130, 20, "left");
      if (this.isRush()) b.drawText(`RUSH:${this._rushRemain}`, 150, HUD.y2, 200, 20, "left");
      if (this.isBonus()) b.drawText(`BONUS:${this._bonusRemain}`, L.w - 220, HUD.y2, 204, 20, "right");

      // 右側テキスト領域
      const T = LCD_PLACEMENT.text;
      const txt = this.currentLCDText();

      if (txt.sub) {
        b.fontSize = T.subFont;
        b.textColor = THEME.lcdTitle;
        b.drawText(txt.sub, T.x, T.y + 98, T.w, 26, T.align);
      }

      b.fontSize = T.titleFont;
      b.textColor = THEME.lcdText;
      b.drawText(txt.title, T.x, T.y, T.w, T.h, T.align);

      // 画像（常時）
      const pic = this.currentLCDPicName();
      this.setPictureIfChanged(this._allySpr, pic);
      // --- Added: overlay text above image ---
      if (this._lcdOverlay && this._lcdOverlay.bitmap) {
        const ob = this._lcdOverlay.bitmap;
        ob.clear();
        // RUSH上乗せ +nG（白＋黒影）
        if (pic === LCD_PICS.rushAdd && this._rushAddText) {
          const ox = 22;
          const oy = L.h - 88;
          ob.fontSize = 44;
          ob.textColor = "#000000";
          ob.drawText(this._rushAddText, ox + 2, oy + 2, 260, 56, "left");
          ob.textColor = "#FFFFFF";
          ob.drawText(this._rushAddText, ox, oy, 260, 56, "left");
        }
        // ボーナス最終G：獲得メダル表示（RB=5000 / BB=15000）
        if (pic === LCD_PICS.bonusEnd) {
          const gain = (this._bonusType === "BB") ? 15000 : 5000;
          const t = `獲得${gain}メダル`;
          const ox = 22;
          const oy = L.h - 92;
          ob.fontSize = 34;
          ob.textColor = "#000000";
          ob.drawText(t, ox + 2, oy + 2, 420, 44, "left");
          ob.textColor = "#FFFFFF";
          ob.drawText(t, ox, oy, 420, 44, "left");
        }
      }

      // 画像サイズに合わせて「左エリア」にフィット（非透過の大画像でも文字と被らない）
      const bmp = this._allySpr.bitmap;
      if (bmp && bmp.width > 0 && bmp.height > 0) {
        const T = LCD_PLACEMENT.text;
        const maskW = Math.max(10, T.x - 14);
        const maskH = LAYOUT.lcd.h;

        // HUD分の下げ（上段文字に被らない）
        const hud = LCD_PLACEMENT.hud;
        const topPad = Math.max(0, (hud.y2 || 30) + 6);
        const innerH = Math.max(10, maskH - topPad - 10);
        const innerW = Math.max(10, maskW - 16);

        // 🍒ステップ中（特に発見/勝負/決着）は「できるだけ大きく」見せたい
        const isCherry = this._cherrySeqStep >= 0;

        // 通常（昼/夕方/夜）とRUSH表示は「少し小さく・少し右へ」
        const isWalkPic = (pic === LCD_PICS.walkDay || pic === LCD_PICS.walkEvening || pic === LCD_PICS.walkNight);
        const isRushPic = (pic === LCD_PICS.rush || pic === LCD_PICS.rushEnter);
        const isBaseSmall = (!isCherry) && (isWalkPic || isRushPic);

        // ■サイズは「高さ基準」で固定（昼/夕方/夜で見た目サイズを揃える）
        // 横はマスクでクリップされるので、多少のはみ出しはOK
        let targetH;
        let biasX;
        if (isCherry) {
          const boost = (this._cherrySeqStep >= 2) ? 1.10 : 1.00;
          targetH = innerH * 0.98 * boost;
          biasX = 18;
        } else if (isBaseSmall) {
          targetH = innerH * 0.72; // 通常/ RUSH は小さめ
          biasX = 58;              // 右寄せ
        } else {
          targetH = innerH * 0.88; // ボーナス等
          biasX = 34;
        }

        const s = (targetH / bmp.height);
        this._allySpr.scale.x = this._allySpr.scale.y = s;

        // ■マスク内で中央寄せ（＋右バイアス）
        const areaX = 8;
        const areaW = maskW - 16;
        let x = areaX + ((areaW - bmp.width * s) / 2) + biasX;

        // 左へ飛び出しすぎると「中央寄せに見えない」ので、ここだけ抑える
        x = Math.max(-24, x);
        // 右方向も行き過ぎないように（通常は当たらないが安全策）
        x = Math.min(areaX + areaW - 10, x);

        this._allySpr.x = Math.floor(x);
        this._allySpr.y = topPad + Math.floor((innerH - bmp.height * s) / 2);

      }
    }

    setPhase(phase) {
      this._phase = phase;
      if (phase === "idle") {
        this.setStopsEnabled(false);
        this.setLeverEnabled(true);
        this.forceLCD("READY", "");
      } else if (phase === "spinning") {
        this.setStopsEnabled(true);
        this.setLeverEnabled(false);
        this.forceLCD("SPIN!", `BET -${ECON.bet}`);
      } else if (phase === "settled") {
        this.setStopsEnabled(false);
        this.setLeverEnabled(true);
      }
    }

    update() {
      super.update();
      this.handleInput();

      this._lcdEffectT++;
      if (this._auraT > 0 && !this._auraHoldUntilLever) this._auraT--;
      if (this._rushAwardFlash > 0) this._rushAwardFlash--;

      this.updateRushStartCue();

      // LCDは背景が動くので定期更新（クールダウンあり）
      this._lcdDirty = true;
      if (this._lcdDirty) {
        if (this._lcdRedrawCooldown <= 0) {
          this.redrawLCD();
      // 🍒演出が終わったタイミングで、遅延していたRUSH開始を処理
      this.startQueuedRushIfAny();

          this._lcdDirty = false;
          this._lcdRedrawCooldown = 2;
        } else {
          this._lcdRedrawCooldown--;
        }
      }

      if (this._phase === "spinning") {
        let stopped = 0;
        for (const r of this._reels) {
          if (r.isIdle() && r._stopRequested) stopped++;
        }
        if (stopped >= 3) {
          this._games++;

          const wasBonusSpin = (this._bonusRemain > 0);
          const res = this.judgeAndPayout();

          // ボーナス中のRUSH抽選/上乗せ
          // 仕様変更：ボーナス中はRUSH上乗せを行わない（0%）
          if (wasBonusSpin) {
            if (!this.isRush()) {
              this.tryAwardRushDuringBonus();
            }
          }

          // RUSH減算（通常回転のときのみ）
          if (!wasBonusSpin && this._rushRemain > 0) {
            this._rushRemain--;
            if (this._rushRemain < 0) this._rushRemain = 0;
          }

          // ボーナス減算＆終了処理
          if (this._bonusRemain > 0) {
            this._bonusRemain--;
            if (this._bonusRemain <= 0) {
              this._bonusRemain = 0;
              this._bonusType = "";

              if (this._rushAwarded && !this.isRush()) {
                this._rushAwarded = false;
                this._rushRemain = RUSH.G;
                this.queueRushStartLCD(RUSH.G);
              }
            }
          }

          // 🍒ステップ進行（各ゲーム第3停止後に進める）
          if (this._cherrySeqStep >= 0) {
            if (this._cherrySeqStep < 4) {
              this._cherrySeqStep++;

              // step4に到達した瞬間に「次レバーで消す」を予約する
              // これで「決着」が次のスピンまで持ち越されず、1ゲームだけ表示になる
              if (this._cherrySeqStep === 4) {
                this._cherryClearOnNextLever = true;

                // step4到達時のみオーラ（当たりBB/RB）
                const isWin = (this._cherrySeqResult === "BB" || this._cherrySeqResult === "RB");
                if (isWin) { this._auraT = 1; this._auraHoldUntilLever = true; }
                // 再発防止：決着表示(step4)が「Win」なら、必ず“次レバーでボーナス開始”を予約する
                // judgeAndPayout() 側の分岐条件がズレても、見た目(ally_win)と結果が食い違わないように固定する
                if (isWin && !this._pendingBonusType && !this.isBonus()) {
                  this._pendingBonusType = (this._cherrySeqResult === "BB") ? "BB" : "RB";
                }
              }
            } else {
              // 既にstep4なら維持（レバーで消える）
              this._cherryClearOnNextLever = true;
            }
          }

          this.updateModeDecay();

          // LCDテキストの“通常通知”（🍒中は currentLCDText が優先する）
          if (res.kind === "BB") {
            this.setPhase("settled");
            this.forceLCD("セブンボーナス", "");
          } else if (res.kind === "RB") {
            this.setPhase("settled");
            this.forceLCD("モグボーナス", "");
          } else if (res.kind === "RUSH_START" || res.kind === "RUSH_START_BELL") {
            this.setPhase("settled");
            // queueRushStartLCD() がテキストを握っているのでここは触らない
          } else if (res.kind === "RUSH_EXT") {
            this.setPhase("settled");
            // 上乗せは「画像＋+G」を次レバーまで表示
            const addG = res.addG || 0;
            if (addG > 0) this.showRushAdd(addG);
          } else if (res.kind === "BELL_CHANCE") {
            this.setPhase("settled");
            // 🔔🔔🔔は「チャンス」扱い（テキストのみ）
            this.forceLCD("チャンス", "");
          } else if (res.kind === "x10" || res.kind === "x2") {
            this.setPhase("settled");
            // コイン加算の見せ方は最低限
            this.forceLCD("GET!", res.msg);
          } else {
            this.setPhase("settled");
            // 何もなければ、表示はベース（画像は常時）に戻る
            if (this._cherrySeqStep < 0 && !this.isRushEntering() && !this.isBonus()) {
              this.forceLCD("READY", "");
            }
          }
        }
      }
    }

    // ============================================================
    // 入力
    // ============================================================
    handleInput() {
      // 確認モーダル中の入力
      if (this._confirmExitVisible) {
        if (Input.isTriggered('cancel')) {
          SoundManager.playOk();
          this.hideExitConfirm();
          return;
        }
        if (TouchInput.isTriggered()) {
          const x = TouchInput.x;
          const y = TouchInput.y;

          if (hit(this._confirmExitYes, x, y) && this._confirmExitYes._enabled) {
            SoundManager.playCancel();
            this.hideExitConfirm();
            SceneManager.pop();
            return;
          }
          if (hit(this._confirmExitNo, x, y) && this._confirmExitNo._enabled) {
            SoundManager.playOk();
            this.hideExitConfirm();
            return;
          }
        }
        return;
      }

      // 通常時のBACK（キーボード/タップ）
      if (Input.isTriggered('cancel')) {
        SoundManager.playOk();
        this.showExitConfirm();
        return;
      }

      if (TouchInput.isTriggered()) {
        const x = TouchInput.x;
        const y = TouchInput.y;
        // TouchInput.x/y are screen coords; sprite.getBounds() is also global.

        // BACK
        if (hit(this._back, x, y) && this._back._enabled) {
          SoundManager.playOk();
          this.showExitConfirm();
          return;
        }

        // STOP
        if (this._phase === "spinning") {
          for (let i = 0; i < 3; i++) {
            const s = this._stops[i];
            if (hit(s, x, y) && s._enabled) {
              SoundManager.playOk();
              this._reels[i].requestStop();
              // 押したSTOPだけ無効化（連打防止）
              s._enabled = false;
              s.bitmap = makeButtonBitmap(LAYOUT.stop.w, LAYOUT.stop.h, "STOP", false);
              return;
            }
          }
        }

        // LEVER
        if (hit(this._lever, x, y) && this._lever._enabled) {
          this.onLever();
          return;
        }
      }
    }

    // ============================================================
    // レバー：1回転開始
    // ============================================================
    onLever() {
      if (this._phase !== "idle" && this._phase !== "settled") return;
      if (!this._lever._enabled) return;

      // 勝利レインボーオーラは「次レバーON」まで保持し、レバーONで確実に消す
      if (this._auraHoldUntilLever) {
        this._auraHoldUntilLever = false;
        this._auraT = 0;
        this._lcdDirty = true;
      }

      // RUSH突入画像の保持：レバーONごとにカウントを進める（0になったら次回から通常RUSH画像へ）
      if (this._rushEnterHoldLevers > 0) {
        this._rushEnterHoldLevers--;
        if (this._rushEnterHoldLevers <= 0) {
          this._rushEnterHoldLevers = 0;
          this._lcdDirty = true;
        }
      }

      // 🍒演出が終わっているなら、遅延していたRUSH開始をここで処理
      // RUSH上乗せ表示は次レバーで消す
      if (this._showRushAddImage) {
        this._showRushAddImage = false;
        this._rushAddText = "";
        this._lcdDirty = true;
      }

      this.startQueuedRushIfAny();


      // step4を「次レバーで消す」（決着は次レバーまで表示し、レバーONで即ベースに戻す）
      if (this._cherryClearOnNextLever) {
        this.clearCherrySequence();
        // 画像の切替をレバーON即時に反映（1フレーム残り対策）
        this._lcdDirty = true;
        this.redrawLCD();
      }
      // 🍒決着勝利後：次レバーでボーナスを発動させる（必ずここで確定）
      const startedBonusNow = !!this._pendingBonusType;
      if (startedBonusNow) {
        this._bonusType = this._pendingBonusType;
        this._bonusRemain = (this._pendingBonusType === "BB") ? BONUS.BB_G : BONUS.RB_G;
        this._pendingBonusType = "";
        // ボーナスを引いたらGカウンタを0にリセット（RUSHはリセットしない）
        this._games = 0;
        // ボーナス開始を即時反映
        this._lcdDirty = true;
      }

      // BET支払い（ボーナス中はFREE：コイン不足で止まらないようにする）
      if (!this.isBonus()) {
        
              const bet = ECON.bet;
              const c = this.coin();
              if (c < bet) {
                SoundManager.playBuzzer();
                this.forceLCD("コイン不足", "");
                return;
              }
              this.gainCoin(-bet);
              this._lastBetPaid = bet;
              } else {
        this._lastBetPaid = 0;
      }

      // モンスターRUSH純増（ボーナス中を除く）：BET後に+15
      if (this.isRush() && !this.isBonus()) {
        this.gainMedal(RUSH.addPerSpin);
      }

      // 🍒決着カウント（レバー回数で減算：0になった今回転が決着スピン）
      if (this._cherryDecisionCountdown >= 0) {
        this._cherryDecisionCountdown--;
        if (this._cherryDecisionCountdown < 0) this._cherryDecisionCountdown = -1;
      }

      // 次回転の停止目を事前決定
      this.planOutcome();

      // リール回転開始（plannedTargets を渡す）
      for (let i = 0; i < 3; i++) {
        this._reels[i].startSpin(this._plannedTargets[i]);
      }

      // STOPを全部有効化
      for (const s of this._stops) {
        s._enabled = true;
        s.bitmap = makeButtonBitmap(LAYOUT.stop.w, LAYOUT.stop.h, "STOP", true);
      }

      this.setPhase("spinning");
      SoundManager.playOk();
    }
  }

  // ============================================================
  // Plugin Command
  // ============================================================
  PluginManager.registerCommand(PLUGIN_NAME, "OpenCabinet", () => {
    SceneManager.push(Scene_SlotCabinet);
  });
})();
