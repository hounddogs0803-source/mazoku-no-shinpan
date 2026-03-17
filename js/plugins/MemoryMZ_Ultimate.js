/*:
 * @target MZ
 * @plugindesc Memory (Concentration) 8 cards / 4 pairs (Attempts limit / Bet / Card Images / SE Safe / JP UI)
 * @author
 *
 * @param CoinVariableId
 * @text コイン変数ID
 * @type variable
 * @default 1
 *
 * @param BetOptions
 * @text ベット候補
 * @type string
 * @default 10,100,1000,10000,100000
 *
 * @param WinMultiplier
 * @text 勝利倍率（賭け金込み）
 * @type number
 * @decimals 2
 * @default 5.00
 *
 * @param Attempts
 * @text 試行回数（2枚めくり=1回）
 * @type number
 * @default 7
 *
 * @param CheckDelayFrames
 * @text 判定ディレイ（フレーム）
 * @type number
 * @default 18
 *
 * @param FontSize
 * @text フォントサイズ
 * @type number
 * @default 26
 *
 * @param SeFlip
 * @text SE: めくる
 * @type string
 * @default card
 *
 * @param SeMatch
 * @text SE: 揃い
 * @type string
 * @default win
 *
 * @param SeWin
 * @text SE: 勝利
 * @type string
 * @default bigwin
 *
 * @param SeLose
 * @text SE: 失敗
 * @type string
 * @default lose
 *
 * @command OpenMemory
 * @text 神経衰弱を開く
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "MemoryMZ_Ultimate";
  const p = PluginManager.parameters(PLUGIN_NAME);

  const COIN_VAR = Number(p.CoinVariableId || 1);

  const BETS = String(p.BetOptions || "10,100,1000,10000,100000")
    .split(",")
    .map(s => Number(s.trim()))
    .filter(n => Number.isFinite(n) && n > 0);

  const WIN_MULT = Number(p.WinMultiplier || 5.0);
  const ATTEMPTS_MAX = Math.max(1, Number(p.Attempts || 10));
  const CHECK_DELAY = Math.max(0, Number(p.CheckDelayFrames || 18));
  const FONT_SIZE = Number(p.FontSize || 26);

  const SE = {
    flip: String(p.SeFlip || "card"),
    match: String(p.SeMatch || "win"),
    win: String(p.SeWin || "bigwin"),
    lose: String(p.SeLose || "lose"),
  };

  // ===== cards.png（1625×752 / 13×4）=====
  const CARD_SHEET_NAME = "cards"; // img/pictures/cards.png
  const CARD_W = 125;
  const CARD_H = 188;

  // ★少しだけ小さく（ここだけ好みで微調整OK）
  const CARD_DRAW_W = 102;  // 110 -> 102
  const CARD_DRAW_H = 153;  // 165 -> 153
  const GAP_X = 16;         // 18 -> 16
  const GAP_Y = 16;         // 18 -> 16

  // 盤面（8枚 = 4列×2行）
  const GRID_COLS = 4;
  const GRID_ROWS = 2;
  const TOTAL_CARDS = GRID_COLS * GRID_ROWS; // 8
  const PAIRS = TOTAL_CARDS / 2; // 4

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

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 盤面用に 4種類（ペア）を作る：ランク4つ選んで各2枚
  function buildMemoryCards() {
    const ranks = shuffle([...Array(13)].map((_, i) => i + 1)).slice(0, PAIRS);
    const cards = [];
    for (const r of ranks) {
      cards.push({ r, s: 0 });
      cards.push({ r, s: 2 });
    }
    return shuffle(cards);
  }

  // ---------- Windows ----------
  class Window_MemTop extends Window_Base {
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

  class Window_MemStatus extends Window_Base {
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
    refresh() {
      this.contents.clear();
      const s = this._scene;
      if (!s) return;

      const lh = this.lineHeight();
      let y = 0;

      this.drawText(`コイン: ${coin()}`, 0, y, this.innerWidth, "left");
      y += lh;

      this.drawText(`ベット: ${s._bet || 0}`, 0, y, this.innerWidth, "left");
      this.drawText(`残り回数: ${s._attempts}`, 0, y, this.innerWidth, "right");
      y += lh;

      this.drawText(`成立: ${s._matchedPairs}/${PAIRS}`, 0, y, this.innerWidth, "left");
      y += lh;

      if (s._resultText) {
        y += 6;
        const prev = this.contents.fontSize;
        this.contents.fontSize = FONT_SIZE + 10;
        this.changeTextColor(ColorManager.systemColor());
        this.drawTextEx(String(s._resultText), 0, y, this.innerWidth);
        this.resetTextColor();
        this.contents.fontSize = prev;
      }
    }
  }

  class Window_MemBetCommand extends Window_Command {
    makeCommandList() {
      for (const b of BETS) this.addCommand(String(b), "bet", true, b);
      this.addCommand("やめる", "cancel");
    }
  }

  class Window_MemResultCommand extends Window_Command {
    makeCommandList() {
      this.addCommand("もう一回", "again");
      this.addCommand("やめる", "exit");
    }
  }

  class Window_MemoryBoard extends Window_Selectable {
    initialize(rect) {
      super.initialize(rect);
      this._scene = null;
      this._cards = [];
      this._faceUp = [];
      this._matched = [];
      this._lock = false;

      // ★カード画像を先読みして、読み込み完了したらrefresh
      this._sheetBmp = ImageManager.loadPicture(CARD_SHEET_NAME);
      this._needsRefreshOnReady = false;
      this._sheetBmp.addLoadListener(() => {
        if (this._needsRefreshOnReady) {
          this._needsRefreshOnReady = false;
          this.refresh();
        }
      });

      this.refresh();
      this.activate();
      this.select(0);
    }

    setScene(scene) { this._scene = scene; }

    setup(cards) {
      this._cards = cards.slice(0, TOTAL_CARDS);
      this._faceUp = Array(TOTAL_CARDS).fill(false);
      this._matched = Array(TOTAL_CARDS).fill(false);
      this._lock = false;
      this.setTopRow(0);
      this.refresh();
      this.select(0);
    }

    maxItems() { return TOTAL_CARDS; }
    maxCols() { return GRID_COLS; }
    maxRows() { return GRID_ROWS; }

    // ★Selectableが「ページに収まってる」と確実に判断するように固定
    maxPageRows() { return GRID_ROWS; }
    maxPageItems() { return TOTAL_CARDS; }

    spacing() { return 0; }

    // ★スクロール完全殺し（矢印/ホイール/タッチスクロール）
    isScrollEnabled() { return false; }
    maxTopRow() { return 0; }
    setTopRow(_row) { super.setTopRow(0); }
    upArrowVisible() { return false; }
    downArrowVisible() { return false; }
    processWheelScroll() {}
    processTouchScroll() {}

    itemWidth() { return CARD_DRAW_W + GAP_X; }
    itemHeight() { return CARD_DRAW_H + GAP_Y; }

    isCurrentItemEnabled() {
      const i = this.index();
      if (this._lock) return false;
      if (i < 0) return false;
      if (this._matched[i]) return false;
      if (this._faceUp[i]) return false;
      return true;
    }

    // ★盤面を中央寄せ
    gridWidth() {
      return GRID_COLS * CARD_DRAW_W + (GRID_COLS - 1) * GAP_X;
    }
    gridHeight() {
      return GRID_ROWS * CARD_DRAW_H + (GRID_ROWS - 1) * GAP_Y;
    }
    offsetX() {
      return Math.max(0, Math.floor((this.innerWidth - this.gridWidth()) / 2));
    }
    offsetY() {
      return Math.max(0, Math.floor((this.innerHeight - this.gridHeight()) / 2));
    }

    itemRect(index) {
      const rect = new Rectangle();
      const col = index % GRID_COLS;
      const row = Math.floor(index / GRID_COLS);

      rect.width = CARD_DRAW_W;
      rect.height = CARD_DRAW_H;
      rect.x = this.padding + this.offsetX() + col * (CARD_DRAW_W + GAP_X);
      rect.y = this.padding + this.offsetY() + row * (CARD_DRAW_H + GAP_Y);
      return rect;
    }

    drawItem(index) {
      const rect = this.itemRect(index);
      this.contents.clearRect(rect.x, rect.y, rect.width, rect.height);

      if (this._matched[index] || this._faceUp[index]) {
        this.drawCardFace(this._cards[index], rect.x, rect.y);
      } else {
        this.drawCardBack(rect.x, rect.y);
      }
    }

    drawCardFace(card, dx, dy) {
      const bmp = this._sheetBmp;
      if (!bmp.isReady()) {
        // ★最初の1枚目問題：読み込み終わったらrefresh
        this._needsRefreshOnReady = true;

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
      this.contents.paintOpacity = 210;
      this.contents.fillRect(dx, dy, CARD_DRAW_W, CARD_DRAW_H, "#000000");
      this.contents.paintOpacity = 255;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("?", dx, dy + Math.floor(CARD_DRAW_H / 2) - 18, CARD_DRAW_W, "center");
      this.resetTextColor();
    }

    flipUp(index) { this._faceUp[index] = true; this.redrawItem(index); }
    flipDown(index) { this._faceUp[index] = false; this.redrawItem(index); }
    setMatched(index) { this._matched[index] = true; this._faceUp[index] = true; this.redrawItem(index); }

    lock() { this._lock = true; }
    unlock() { this._lock = false; }
  }

  // ---------- Scene ----------
  class Scene_MemoryUltimate extends Scene_MenuBase {
    create() {
      super.create();

      this._bet = 0;
      this._attempts = ATTEMPTS_MAX;
      this._matchedPairs = 0;
      this._resultText = "";

      this._cards = [];
      this._firstIndex = -1;
      this._secondIndex = -1;

      this._queue = [];
      this._wait = 0;

      this.createTopWindow();
      this.createStatusWindow();
      this.createBetWindow();
      this.createResultWindow();
      this.createBoardWindow(); // ★最後

      this.showBetMode();
      this.refreshAll();
    }

    // ★追加：指定ウィンドウを最前面へ
    bringWindowToFront(win) {
      if (!win) return;
      if (!this._windowLayer) return;
      if (win.parent === this._windowLayer) {
        this._windowLayer.removeChild(win);
        this._windowLayer.addChild(win);
      }
    }

    createTopWindow() {
      const rect = new Rectangle(0, 0, Graphics.boxWidth, 72);
      this._topWindow = new Window_MemTop(rect);
      this.addWindow(this._topWindow);
    }

    createStatusWindow() {
      const wy = this._topWindow.height;
      const wh = this.calcWindowHeight(3, true) + 18;
      const rect = new Rectangle(0, wy, Graphics.boxWidth, wh);
      this._statusWindow = new Window_MemStatus(rect);
      this._statusWindow.setScene(this);
      this.addWindow(this._statusWindow);
    }

    createBetWindow() {
      const ww = 380;
      const rows = Math.min(BETS.length + 1, 8);
      const wh = this.calcWindowHeight(rows, true);
      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = Graphics.boxHeight - wh;
      const rect = new Rectangle(wx, wy, ww, wh);

      this._betWindow = new Window_MemBetCommand(rect);
      this._betWindow.setHandler("bet", this.onBetOk.bind(this));
      this._betWindow.setHandler("cancel", this.popScene.bind(this));
      this.addWindow(this._betWindow);
    }

    createResultWindow() {
      const ww = 380;
      const wh = this.calcWindowHeight(2, true);
      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = Graphics.boxHeight - wh;
      const rect = new Rectangle(wx, wy, ww, wh);

      this._resultWindow = new Window_MemResultCommand(rect);
      this._resultWindow.setHandler("again", this.onAgain.bind(this));
      this._resultWindow.setHandler("exit", this.popScene.bind(this));
      this.addWindow(this._resultWindow);

      this._resultWindow.hide();
      this._resultWindow.deactivate();
    }

    createBoardWindow() {
      const wy = this._topWindow.height + this._statusWindow.height;

      // ★盤面は下まで使う（結果窓は上に重なるのでOK）
      const h = Graphics.boxHeight - wy - 8;

      const rect = new Rectangle(0, wy, Graphics.boxWidth, h);
      this._boardWindow = new Window_MemoryBoard(rect);
      this._boardWindow.setScene(this);
      this._boardWindow.setHandler("ok", this.onBoardOk.bind(this));
      this._boardWindow.setHandler("cancel", this.onBoardCancel.bind(this));
      this.addWindow(this._boardWindow);
    }

    refreshAll() {
      this._statusWindow.refresh();
      this._boardWindow.refresh();
    }

    // ----- Modes -----
    showBetMode() {
      this._topWindow.setText("ベットを選んでください");
      this._resultText = "";
      this._bet = 0;

      this._boardWindow.deactivate();
      this._boardWindow.hide();

      this._resultWindow.deactivate();
      this._resultWindow.hide();

      this._betWindow.show();
      this._betWindow.activate();
      this._betWindow.select(0);

      // ★ベット窓も最前面に
      this.bringWindowToFront(this._betWindow);

      this.refreshAll();
    }

    startGame() {
      this._attempts = ATTEMPTS_MAX;
      this._matchedPairs = 0;
      this._resultText = "";

      this._cards = buildMemoryCards();
      this._firstIndex = -1;
      this._secondIndex = -1;

      this._boardWindow.setup(this._cards);

      this._topWindow.setText("神経衰弱：2枚めくって揃えよう");

      this._betWindow.deactivate();
      this._betWindow.hide();

      this._resultWindow.deactivate();
      this._resultWindow.hide();

      this._boardWindow.show();
      this._boardWindow.activate();
      this._boardWindow.select(0);

      this.refreshAll();
    }

    showResultMode() {
      this._boardWindow.deactivate();
      this._boardWindow.unlock();

      this._resultWindow.show();
      this._resultWindow.activate();
      this._resultWindow.select(0);

      // ★ここが必須：結果ウィンドウを最前面へ
      this.bringWindowToFront(this._resultWindow);

      this.refreshAll();
    }

    // ----- Bet -----
    onBetOk() {
      const bet = this._betWindow.currentExt();
      if (!bet || bet <= 0) return;

      if (coin() < bet) {
        SoundManager.playBuzzer();
        this._topWindow.setText("コインが足りない");
        this._betWindow.activate();
        return;
      }

      this._bet = bet;
      addCoin(-bet);
      this.startGame();
    }

    // ----- Board -----
    onBoardCancel() {
      this._topWindow.setText("やめました（ベットは戻りません）");
      this._resultText = "中断";
      this.showResultMode();
    }

    onBoardOk() {
      if (this._queue.length > 0) return;

      const idx = this._boardWindow.index();
      if (!this._boardWindow.isCurrentItemEnabled()) {
        SoundManager.playBuzzer();
        this._boardWindow.activate();
        return;
      }

      safePlaySe(SE.flip);
      this._boardWindow.flipUp(idx);

      if (this._firstIndex < 0) {
        this._firstIndex = idx;
        this._boardWindow.activate();
        return;
      }

      // 2枚目
      this._secondIndex = idx;
      this._boardWindow.lock();
      this._boardWindow.deactivate();

      // 1試行消費
      this._attempts = Math.max(0, this._attempts - 1);
      this.refreshAll();

      this._queue = [() => this.checkPair()];
      this._wait = CHECK_DELAY;
    }

    checkPair() {
      const a = this._firstIndex;
      const b = this._secondIndex;

      const ca = this._cards[a];
      const cb = this._cards[b];

      const isMatch = ca && cb && ca.r === cb.r;
      if (isMatch) {
        safePlaySe(SE.match);
        this._boardWindow.setMatched(a);
        this._boardWindow.setMatched(b);
        this._matchedPairs++;

        this._firstIndex = -1;
        this._secondIndex = -1;
        this._boardWindow.unlock();

        if (this._matchedPairs >= PAIRS) {
          safePlaySe(SE.win);
          const pay = Math.floor(this._bet * WIN_MULT);
          addCoin(pay);
          this._topWindow.setText("クリア！");
          this._resultText = `勝ち！\n倍率 x${WIN_MULT.toFixed(2)}`;
          this.showResultMode();
          return;
        }

        this._boardWindow.activate();
        this.refreshAll();
        return;
      }

      // 不一致：ディレイ後に戻す
      this._queue = [() => {
        this._boardWindow.flipDown(a);
        this._boardWindow.flipDown(b);

        this._firstIndex = -1;
        this._secondIndex = -1;
        this._boardWindow.unlock();

        if (this._attempts <= 0) {
          safePlaySe(SE.lose);
          this._topWindow.setText("失敗…");
          this._resultText = "失敗…";
          this.showResultMode();
          return;
        }

        this._boardWindow.activate();
        this.refreshAll();
      }];
      this._wait = CHECK_DELAY;
    }

    // ----- Result -----
    onAgain() {
      this.showBetMode();
    }

    // ----- Update -----
    update() {
      super.update();
      if (this._queue && this._queue.length > 0) {
        if (this._wait > 0) {
          this._wait--;
        } else {
          const fn = this._queue.shift();
          if (fn) fn();
        }
      }
    }
  }

  PluginManager.registerCommand(PLUGIN_NAME, "OpenMemory", () => {
    SceneManager.push(Scene_MemoryUltimate);
  });

})();
