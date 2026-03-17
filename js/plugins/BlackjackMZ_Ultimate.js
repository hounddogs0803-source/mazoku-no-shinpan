/*:
 * @target MZ
 * @plugindesc Ultimate Blackjack (Win x10 / BJ x500 / Streak Bonus / Dealer Pic / SE Safe / Deal Animation / Card Images)
 * @author
 *
 * @param CoinVariableId
 * @text Coin Variable ID
 * @type variable
 * @default 1
 *
 * @param StreakVariableId
 * @text Streak Variable ID (optional)
 * @type variable
 * @default 0
 * @desc If 0, streak is kept only during the blackjack scene. If set, it will persist in that variable.
 *
 * @param BetOptions
 * @text Bet Options
 * @type string
 * @default 10,100,1000,10000,100000
 *
 * @param NormalWinMultiplier
 * @text Normal Win Multiplier (incl. bet)
 * @type number
 * @default 10
 *
 * @param BlackjackMultiplier
 * @text Blackjack Multiplier (incl. bet)
 * @type number
 * @default 500
 *
 * @param StreakBonusStep
 * @text Streak Bonus Step
 * @type number
 * @decimals 2
 * @default 0.5
 * @desc Bonus formula: (1 + streak * step)
 *
 * @param DealerPictureName
 * @text Dealer Picture Name (img/pictures/)
 * @type string
 * @default dealer
 * @desc Leave blank to disable dealer picture.
 *
 * @param DealDelayFrames
 * @text Deal Delay Frames
 * @type number
 * @default 10
 *
 * @param FontSize
 * @text Font Size
 * @type number
 * @default 26
 *
 * @param SeCard
 * @text SE: Card
 * @type string
 * @default card
 *
 * @param SeWin
 * @text SE: Win
 * @type string
 * @default win
 *
 * @param SeBigWin
 * @text SE: BigWin
 * @type string
 * @default bigwin
 *
 * @param SeLose
 * @text SE: Lose
 * @type string
 * @default lose
 *
 * @command OpenBlackjack
 * @text Open Blackjack
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "BlackjackMZ_Ultimate";
  const p = PluginManager.parameters(PLUGIN_NAME);

  const COIN_VAR = Number(p.CoinVariableId || 1);
  const STREAK_VAR = Number(p.StreakVariableId || 0);

  const BETS = String(p.BetOptions || "10,100,1000,10000,100000")
    .split(",")
    .map(s => Number(s.trim()))
    .filter(n => Number.isFinite(n) && n > 0);

  const NORMAL_WIN_MULT = Number(p.NormalWinMultiplier || 10);
  const BJ_MULT = Number(p.BlackjackMultiplier || 500);
  const STREAK_STEP = Number(p.StreakBonusStep || 0.5);

  const DEALER_PIC = String(p.DealerPictureName || "dealer").trim(); // blank => disable
  const DEAL_DELAY = Math.max(0, Number(p.DealDelayFrames || 10));

  const FONT_SIZE = Number(p.FontSize || 26);
  const RESULT_FONT_SIZE = FONT_SIZE + 10; // 好きに調整（+8～+14おすすめ）

  const SE = {
    card: String(p.SeCard || "card"),
    win: String(p.SeWin || "win"),
    bigwin: String(p.SeBigWin || "bigwin"),
    lose: String(p.SeLose || "lose"),
  };

  // ===== カード画像（cards.png 1625×752 / 13×4）=====
  // 置き場所：img/pictures/cards.png
  const CARD_SHEET_NAME = "cards";
  const CARD_W = 125; // 1625 / 13
  const CARD_H = 188; // 752 / 4

  // 画面内表示サイズ（必要ならここだけ調整）
  const CARD_DRAW_W = 50;
  const CARD_DRAW_H = 75;
  const CARD_GAP = 8;

  // ===== レイアウト =====
  const STATUS_LEFT_PAD = 260; // 左にディーラー絵の余白
  const DEALER_X = 260;
  const DEALER_Y = 110;
  const DEALER_TONE = [80, 80, 80, 0]; // 濃さ（右上の要望に合わせてトーンで調整）

  // ---------- Helpers ----------
  function coin() {
    return Number($gameVariables.value(COIN_VAR) || 0);
  }
  function setCoin(v) {
    $gameVariables.setValue(COIN_VAR, Math.max(0, Math.floor(v)));
  }
  function addCoin(v) {
    setCoin(coin() + v);
  }

  function getStreak(scene) {
    if (STREAK_VAR > 0) return Number($gameVariables.value(STREAK_VAR) || 0);
    return Number(scene._streak || 0);
  }
  function setStreak(scene, v) {
    v = Math.max(0, Math.floor(v));
    if (STREAK_VAR > 0) $gameVariables.setValue(STREAK_VAR, v);
    else scene._streak = v;
  }

  // --- SE 安全再生（NW.jsなら存在チェック / 無ければ鳴らさない） ---
  function _nwExists(path) {
    try {
      if (Utils.isNwjs && Utils.isNwjs()) {
        const fs = require("fs");
        return fs.existsSync(path);
      }
    } catch (e) {}
    return null;
  }
  function safePlaySe(name, volume = 90, pitch = 100, pan = 0) {
    if (!name) return;

    const base = "audio/se/" + name;
    const eOgg = _nwExists(base + ".ogg");
    const eWav = _nwExists(base + ".wav");
    const eM4a = _nwExists(base + ".m4a");
    if (eOgg !== null) {
      if (!eOgg && !eWav && !eM4a) return;
    }
    try {
      AudioManager.playSe({ name, volume, pitch, pan });
    } catch (e) {}
  }

  // ---------- Cards ----------
  function makeDeck() {
    const d = [];
    for (let s = 0; s < 4; s++) {
      for (let r = 1; r <= 13; r++) d.push({ r, s }); // r:1..13, s:0..3
    }
    return d;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function ensureDeck(scene) {
    if (!scene._deck || scene._deck.length === 0) scene._deck = shuffle(makeDeck());
  }
  function drawCard(scene, hand) {
    ensureDeck(scene);
    const c = scene._deck.pop();
    if (!c) return;
    safePlaySe(SE.card);
    hand.push(c);
  }

  function cardValue(r) {
    if (r === 1) return 11;
    if (r >= 11) return 10;
    return r;
  }
  function handValue(hand) {
    let total = 0;
    let aces = 0;
    for (const c of hand) {
      if (!c) continue;
      total += cardValue(c.r);
      if (c.r === 1) aces++;
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    return total;
  }
  function isBlackjack(hand) {
    return hand.length === 2 && handValue(hand) === 21;
  }

  // ---------- Windows ----------
  class Window_BJTop extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE;
      this._text = "";
      this.refresh();
    }
    setText(t) {
      this._text = String(t || "");
      this.refresh();
    }
    refresh() {
      this.contents.clear();
      this.drawText(this._text, 0, 0, this.innerWidth, "center");
    }
  }

  class Window_BJStatus extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE;
      this._scene = null;
      this.refresh();
    }
    setScene(scene) {
      this._scene = scene;
      this.refresh();
    }

    drawCardImage(card, dx, dy) {
      const bmp = ImageManager.loadPicture(CARD_SHEET_NAME);
      if (!bmp.isReady()) {
        this.contents.paintOpacity = 160;
        this.contents.fillRect(dx, dy, CARD_DRAW_W, CARD_DRAW_H, "#000000");
        this.contents.paintOpacity = 255;
        return;
      }
      if (!card) return;
      const sx = (card.r - 1) * CARD_W;
      const sy = card.s * CARD_H;
      this.contents.blt(bmp, sx, sy, CARD_W, CARD_H, dx, dy, CARD_DRAW_W, CARD_DRAW_H);
    }

    drawCardBack(dx, dy) {
      this.contents.paintOpacity = 200;
      this.contents.fillRect(dx, dy, CARD_DRAW_W, CARD_DRAW_H, "#000000");
      this.contents.paintOpacity = 255;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("?", dx, dy + Math.floor(CARD_DRAW_H / 2) - 18, CARD_DRAW_W, "center");
      this.resetTextColor();
    }

    drawHandImages(hand, startX, y, hideSecond) {
      let x = startX;
      for (let i = 0; i < hand.length; i++) {
        if (hideSecond && i === 1) this.drawCardBack(x, y);
        else this.drawCardImage(hand[i], x, y);
        x += CARD_DRAW_W + CARD_GAP;
      }
    }

    refresh() {
      this.contents.clear();
      const s = this._scene;
      if (!s) return;

      const lh = this.lineHeight();
      let y = 0;

      const leftPad = STATUS_LEFT_PAD;
      const w = this.innerWidth - leftPad;

      const st = getStreak(s);
      const bonusMul = 1 + st * STREAK_STEP;

     this.drawText(`コイン: ${coin()}`, leftPad, y, w, "left");
      this.drawText(`連勝: ${st}`, leftPad, y, w, "right");
      y += lh;

      this.drawText(`ベット: ${s._bet || 0}`, leftPad, y, w, "left");
      this.drawText(`ボーナス: x${bonusMul.toFixed(1)}`, leftPad, y, w, "right");
      y += lh;

      y += 4;

      // Dealer
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("ディーラー", leftPad, y, w, "left");
      this.resetTextColor();
      y += lh;

      this.drawHandImages(s._dealerHand, leftPad, y, !s._revealDealer);
      y += (CARD_DRAW_H + 6);

      const dealerVal = s._revealDealer ? handValue(s._dealerHand) : "?";
      this.drawText(`合計: ${dealerVal}`, leftPad, y, w, "left");
      y += lh;

      y += 6;

      // Player
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("プレイヤー", leftPad, y, w, "left");
      this.resetTextColor();
      y += lh;

      this.drawHandImages(s._playerHand, leftPad, y, false);
      y += (CARD_DRAW_H + 6);

      const playerVal = handValue(s._playerHand);
      this.drawText(`合計: ${playerVal}`, leftPad, y, w, "left");
      y += lh;

      if (s._roleText) {
  const prevSize = this.contents.fontSize;
  this.contents.fontSize = RESULT_FONT_SIZE;

  this.changeTextColor(ColorManager.systemColor());

  const text = String(s._roleText);

  // ★ここが追加：結果用のX位置（右寄せ）
  const resultX = leftPad + 200;   // ← 数値を増やすほど右へ
  const resultW = this.innerWidth - resultX - 20;

  const lines = 3;
  const boxH = this.lineHeight() * lines;
  const yBottom = this.innerHeight - boxH - 6;

  // 背景
  this.contents.paintOpacity = 160;
  this.contents.fillRect(resultX, yBottom, resultW, boxH, "#000000");
  this.contents.paintOpacity = 255;

  // 文字
  this.drawTextEx(text, resultX, yBottom, resultW);

  this.resetTextColor();
  this.contents.fontSize = prevSize;
}




    }
  }

  class Window_BJCommand extends Window_Command {
    initialize(rect) {
      super.initialize(rect);
      this._mode = "bet"; // bet / play / result
    }
    setMode(mode) {
      this._mode = mode;
      this.refresh();
    }
    makeCommandList() {
      if (this._mode === "bet") {
        for (const b of BETS) this.addCommand(String(b), "bet", true, b);
        this.addCommand("やめる", "cancel");
      } else if (this._mode === "play") {
        this.addCommand("ヒット", "hit");
        this.addCommand("スタンド", "stand");
      } else if (this._mode === "result") {
        this.addCommand("もう一回", "again");
        this.addCommand("やめる", "exit");
      }
    }
  }

  // ---------- Scene ----------
  class Scene_BlackjackUltimate extends Scene_MenuBase {
    create() {
      super.create();

      // runtime state
      this._deck = shuffle(makeDeck());
      this._bet = 0;
      this._playerHand = [];
      this._dealerHand = [];
      this._revealDealer = false;
      this._roleText = "";
      if (STREAK_VAR === 0) this._streak = 0;

      this._dealQueue = [];
      this._dealWait = 0;

      this.createDealerSprite();
      this.createTopWindow();
      this.createCommandWindow(); // 先に作る（高さ確定）
      this.createStatusWindow();  // コマンドの上まで伸ばす

      this.refreshAll();
      this.showBetMode();
    }

    // ★モードごとにコマンド窓の高さを変え、余った分をステータスに回す
    adjustCommandWindowHeight(rows) {
  const lastIndex = this._cmdWindow.index();

  // コマンド窓の高さ
  const wh = this.calcWindowHeight(rows, true);
  this._cmdWindow.height = wh;
  this._cmdWindow.y = Graphics.boxHeight - wh; // 下余白ゼロ

  // 中身作り直し
  this._cmdWindow.createContents();
  this._cmdWindow.refresh();

  // index補正
  const max = Math.max(0, this._cmdWindow.maxItems() - 1);
  this._cmdWindow.select(Math.min(Math.max(0, lastIndex), max));

  // ★ステータス窓：コマンド窓の直上まで“ピッタリ”伸ばす
  const wyStatus = this._topWindow.height;
  const newH = this._cmdWindow.y - wyStatus;

  this._statusWindow.y = wyStatus;
  this._statusWindow.height = newH;
  this._statusWindow.createContents();
  this._statusWindow.refresh();
}



    createDealerSprite() {
      if (!DEALER_PIC) return;

      const bmp = ImageManager.loadPicture(DEALER_PIC);
      this._dealerSprite = new Sprite(bmp);
      this._dealerSprite.x = DEALER_X;
      this._dealerSprite.y = DEALER_Y;
      this._dealerSprite.setColorTone(DEALER_TONE);

      // ウィンドウより奥に置く（後から addWindow するので下に入れるのが安全）
      this.addChildAt(this._dealerSprite, 0);
    }

    createTopWindow() {
      const rect = new Rectangle(0, 0, Graphics.boxWidth, 72);
      this._topWindow = new Window_BJTop(rect);
      this.addWindow(this._topWindow);
    }

    createCommandWindow() {
      const ww = 340;
      const betRows = Math.min(BETS.length + 1, 8);
      const wh = this.calcWindowHeight(betRows, true);

      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = Graphics.boxHeight - wh; // 下余白ゼロ
      const rect = new Rectangle(wx, wy, ww, wh);

      this._cmdWindow = new Window_BJCommand(rect);
      this.addWindow(this._cmdWindow);
    }

    createStatusWindow() {
      const wy = this._topWindow.height;
      const wh = Math.max(240, this._cmdWindow.y - wy); // コマンドの上まで
      const rect = new Rectangle(0, wy, Graphics.boxWidth, wh);

      this._statusWindow = new Window_BJStatus(rect);
      this._statusWindow.setScene(this);
      this.addWindow(this._statusWindow);
    }

    refreshAll() {
      this._statusWindow.refresh();
    }

    // ---------- Modes ----------
    showBetMode() {
      this._roleText = "";
      this._revealDealer = false;

      this._topWindow.setText("ベットを選んでください");
      this._cmdWindow.setMode("bet");
      this._cmdWindow.setHandler("bet", this.onBetOk.bind(this));
      this._cmdWindow.setHandler("cancel", this.popScene.bind(this));

      this.adjustCommandWindowHeight(Math.min(BETS.length + 1, 8));

      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.refreshAll();
    }

    showPlayMode() {
      this._topWindow.setText("ヒット or スタンド");
      this._cmdWindow.setMode("play");
      this._cmdWindow.setHandler("hit", this.onHit.bind(this));
      this._cmdWindow.setHandler("stand", this.onStand.bind(this));

      this.adjustCommandWindowHeight(2);

      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.refreshAll();
    }

    showResultMode() {
      this._topWindow.setText("結果");
      this._cmdWindow.setMode("result");
      this._cmdWindow.setHandler("again", this.onAgain.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));

      this.adjustCommandWindowHeight(2);

      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.refreshAll();
    }

    // ---------- Betting ----------
    onBetOk() {
      const bet = this._cmdWindow.currentExt();
      if (!bet || bet <= 0) return;

      if (coin() < bet) {
        SoundManager.playBuzzer();
        this._topWindow.setText("コインが足りない");
        this._cmdWindow.activate();
        return;
      }

      this._bet = bet;
      addCoin(-bet);

      this._playerHand = [];
      this._dealerHand = [];
      this._revealDealer = false;
      this._roleText = "";

      this._dealQueue = [
        () => drawCard(this, this._playerHand),
        () => drawCard(this, this._dealerHand),
        () => drawCard(this, this._playerHand),
        () => drawCard(this, this._dealerHand),
        () => this.afterInitialDeal()
      ];
      this._dealWait = 0;

      this._topWindow.setText("配布中…");
      this._cmdWindow.deactivate();
      this.refreshAll();
    }

    afterInitialDeal() {
      if (isBlackjack(this._playerHand)) {
        this._revealDealer = true;
        this.resolveBlackjack();
        return;
      }
      this.showPlayMode();
    }

    // ---------- Player actions ----------
    onHit() {
      this._cmdWindow.deactivate();
      this._dealQueue = [
        () => drawCard(this, this._playerHand),
        () => {
          const pv = handValue(this._playerHand);
          if (pv > 21) this.resolveBust();
          else this.showPlayMode();
        }
      ];
      this._dealWait = 0;
      this._topWindow.setText("ヒット…");
      this.refreshAll();
    }

    onStand() {
      this._cmdWindow.deactivate();
      this._topWindow.setText("ディーラーのターン…");
      this._revealDealer = true;

      this._dealQueue = [];
      this._dealWait = 0;

      const pushDealerStep = () => {
        const dv = handValue(this._dealerHand);
        if (dv < 17) {
          this._dealQueue.push(() => drawCard(this, this._dealerHand));
          this._dealQueue.push(() => pushDealerStep());
        } else {
          this._dealQueue.push(() => this.resolveStandResult());
        }
      };
      pushDealerStep();
      this.refreshAll();
    }

    // ---------- Results ----------
    streakBonus() {
      const st = getStreak(this);
      return 1 + st * STREAK_STEP;
    }

    resolveBlackjack() {
      safePlaySe(SE.bigwin);
      const mul = BJ_MULT * this.streakBonus();
      const pay = Math.floor(this._bet * mul);
      addCoin(pay);

      setStreak(this, getStreak(this) + 1);

      this._roleText = `BLACKJACK!!  x${mul.toFixed(1)}`;
      this._topWindow.setText("ブラックジャック！");
      this.refreshAll();
      this.showResultMode();
    }

    resolveBust() {
      safePlaySe(SE.lose);
      setStreak(this, 0);
      this._revealDealer = true;

      this._roleText = "BUST... LOSE";
      this._topWindow.setText("バースト…");
      this.refreshAll();
      this.showResultMode();
    }

    resolveStandResult() {
      const pv = handValue(this._playerHand);
      const dv = handValue(this._dealerHand);

      if (dv > 21) {
        safePlaySe(SE.win);
        const mul = NORMAL_WIN_MULT * this.streakBonus();
        addCoin(Math.floor(this._bet * mul));
        setStreak(this, getStreak(this) + 1);
        this._roleText = `ディーラーバースト！\n勝ち  倍率 x${mul.toFixed(1)}`;
        this._topWindow.setText("勝ち！");
      } else if (pv > dv) {
        safePlaySe(SE.win);
        const mul = NORMAL_WIN_MULT * this.streakBonus();
        addCoin(Math.floor(this._bet * mul));
        setStreak(this, getStreak(this) + 1);
        this._roleText = `勝ち  x${mul.toFixed(1)}`;
        this._topWindow.setText("勝ち！");
      } else if (pv < dv) {
        safePlaySe(SE.lose);
        setStreak(this, 0);
        this._roleText = "負け…";
        this._topWindow.setText("負け…");
      } else {
        addCoin(this._bet); // push
        this._roleText = "引き分け";
        this._topWindow.setText("引き分け");
      }

      this.refreshAll();
      this.showResultMode();
    }

    onAgain() {
      this.showBetMode();
    }

    // ---------- Update loop (deal animation) ----------
    update() {
      super.update();

      if (this._dealQueue && this._dealQueue.length > 0) {
        if (this._dealWait > 0) {
          this._dealWait--;
        } else {
          const fn = this._dealQueue.shift();
          if (fn) fn();
          this._dealWait = DEAL_DELAY;
          this.refreshAll();
        }
      }
    }
  }

  // ---------- Plugin Command ----------
  PluginManager.registerCommand(PLUGIN_NAME, "OpenBlackjack", () => {
    SceneManager.push(Scene_BlackjackUltimate);
  });

})();
