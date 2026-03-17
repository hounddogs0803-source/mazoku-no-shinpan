/*:
 * @target MZ
 * @plugindesc A+ART Slot (BIG/REG + ART games + 3-spin Battle) / JP UI / SE Safe / Reel Visible + LCD Window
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
 * @param FontSize
 * @text フォントサイズ
 * @type number
 * @default 26
 *
 * @param SpinSe
 * @text SE: レバーON/スタート
 * @type string
 * @default card
 *
 * @param StopSe
 * @text SE: 停止
 * @type string
 * @default card
 *
 * @param PaySe
 * @text SE: 払い出し
 * @type string
 * @default win
 *
 * @param BigSe
 * @text SE: BIG
 * @type string
 * @default bigwin
 *
 * @param RegSe
 * @text SE: REG
 * @type string
 * @default win
 *
 * @param LoseSe
 * @text SE: 失敗
 * @type string
 * @default lose
 *
 * @param ReelDelayFrames
 * @text リール回転更新間隔（フレーム）
 * @type number
 * @default 2
 *
 * @param StopSnapFrames
 * @text 停止スナップ演出（フレーム）
 * @type number
 * @default 6
 *
 * @param ArtInitGames
 * @text ART初期ゲーム数
 * @type number
 * @default 30
 *
 * @param BigPayoutMul
 * @text BIG 払い出し倍率（ベット×）
 * @type number
 * @decimals 0
 * @default 50
 *
 * @param RegPayoutMul
 * @text REG 払い出し倍率（ベット×）
 * @type number
 * @decimals 0
 * @default 10
 *
 * @param BigArtChance
 * @text BIG後 ART当選率（0-1）
 * @type number
 * @decimals 2
 * @default 0.70
 *
 * @param RegArtChance
 * @text REG後 ART当選率（0-1）
 * @type number
 * @decimals 2
 * @default 0.30
 *
 * @param ArtBattleChance
 * @text ART中 バトル突入率（1Gあたり 0-1）
 * @type number
 * @decimals 3
 * @default 0.060
 *
 * @param BattleSpins
 * @text バトル回数（回転数）
 * @type number
 * @default 3
 *
 * @param BattleHitChance
 * @text バトル1回の攻撃成功率（0-1）
 * @type number
 * @decimals 2
 * @default 0.55
 *
 * @param BattleWinNeedHits
 * @text バトル勝利に必要な成功数
 * @type number
 * @default 2
 *
 * @param BattleWinAddGamesMin
 * @text 勝利時 上乗せG（最小）
 * @type number
 * @default 20
 *
 * @param BattleWinAddGamesMax
 * @text 勝利時 上乗せG（最大）
 * @type number
 * @default 60
 *
 * @command OpenSlot
 * @text A+ARTスロットを開く
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "SlotAART_Ultimate";
  const p = PluginManager.parameters(PLUGIN_NAME);

  const COIN_VAR = Number(p.CoinVariableId || 1);

  const BETS = String(p.BetOptions || "10,100,1000,10000,100000")
    .split(",")
    .map(s => Number(s.trim()))
    .filter(n => Number.isFinite(n) && n > 0);

  const FONT_SIZE = Number(p.FontSize || 26);

  const SE = {
    spin: String(p.SpinSe || "card"),
    stop: String(p.StopSe || "card"),
    pay:  String(p.PaySe  || "win"),
    big:  String(p.BigSe  || "bigwin"),
    reg:  String(p.RegSe  || "win"),
    lose: String(p.LoseSe || "lose"),
  };

  const REEL_DELAY = Math.max(1, Number(p.ReelDelayFrames || 2));
  const STOP_SNAP = Math.max(0, Number(p.StopSnapFrames || 6));

  const ART_INIT_G = Math.max(0, Number(p.ArtInitGames || 30));

  const BIG_MUL = Math.max(0, Number(p.BigPayoutMul || 50));
  const REG_MUL = Math.max(0, Number(p.RegPayoutMul || 10));
  const BIG_ART_CH = clamp01(Number(p.BigArtChance || 0.7));
  const REG_ART_CH = clamp01(Number(p.RegArtChance || 0.3));

  const ART_BATTLE_CH = clamp01(Number(p.ArtBattleChance || 0.06));
  const BATTLE_SPINS = Math.max(1, Number(p.BattleSpins || 3));
  const BATTLE_HIT_CH = clamp01(Number(p.BattleHitChance || 0.55));
  const BATTLE_NEED = Math.max(1, Number(p.BattleWinNeedHits || 2));
  const ADD_G_MIN = Math.max(0, Number(p.BattleWinAddGamesMin || 20));
  const ADD_G_MAX = Math.max(ADD_G_MIN, Number(p.BattleWinAddGamesMax || 60));

  // 見た目（リールと液晶）
  const LCD_LINES = 2;         // 液晶メッセージ行
  const LCD_FONT_ADD = 12;     // 液晶文字の大きさ追加
  const REEL_FONT_ADD = 28;    // リール文字の大きさ追加（大きくして見えるように）
  const REEL_CELL_W = 96;
  const REEL_CELL_H = 72;
  const REEL_COL_GAP = 24;
  const REEL_ROW_GAP = 10;

  // ---------------- Helpers ----------------
  function clamp01(x){ return Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0)); }

  function coin() { return Number($gameVariables.value(COIN_VAR) || 0); }
  function setCoin(v) { $gameVariables.setValue(COIN_VAR, Math.max(0, Math.floor(v))); }
  function addCoin(v) { setCoin(coin() + v); }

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
    try { AudioManager.playSe({ name, volume, pitch, pan }); } catch (e) {}
  }

  function rndInt(a,b){
    a = Math.floor(a); b = Math.floor(b);
    if (b <= a) return a;
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  // ---------------- Slot Symbols ----------------
  const SYM = {
    BLANK: 0,
    REPLAY: 1,
    BELL: 2,
    CHERRY: 3,
    BIG: 4,
    REG: 5,
    CHANCE: 6,
  };

  // 文字は大きくするので、1文字に寄せて視認性を上げる
  const SYM_TEXT = {
    [SYM.BLANK]:  "・",
    [SYM.REPLAY]: "リ",
    [SYM.BELL]:   "ベ",
    [SYM.CHERRY]: "チ",
    [SYM.BIG]:    "B",
    [SYM.REG]:    "R",
    [SYM.CHANCE]: "★",
  };

  const REEL1 = [
    SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.REPLAY, SYM.BLANK,
    SYM.CHERRY, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.CHANCE,
    SYM.BLANK, SYM.REPLAY, SYM.BLANK, SYM.BELL, SYM.BLANK,
    SYM.CHERRY, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.BIG, SYM.REG
  ];
  const REEL2 = [
    SYM.BLANK, SYM.REPLAY, SYM.BLANK, SYM.BELL, SYM.BLANK,
    SYM.CHANCE, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.REPLAY,
    SYM.BLANK, SYM.CHERRY, SYM.BLANK, SYM.BELL, SYM.BLANK,
    SYM.REPLAY, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.BIG, SYM.REG
  ];
  const REEL3 = [
    SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.REPLAY, SYM.BLANK,
    SYM.CHANCE, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.REPLAY,
    SYM.BLANK, SYM.CHERRY, SYM.BLANK, SYM.BELL, SYM.BLANK,
    SYM.REPLAY, SYM.BLANK, SYM.BELL, SYM.BLANK, SYM.BIG, SYM.REG
  ];
  const REELS = [REEL1, REEL2, REEL3];

  function reelAt(reelIndex, pos){
    const arr = REELS[reelIndex];
    const n = arr.length;
    let i = pos % n;
    if (i < 0) i += n;
    return arr[i];
  }

  // ---------------- Windows ----------------
  class Window_SlotTop extends Window_Base {
    initialize(rect){
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE;
      this._text = "";
      this.refresh();
    }
    setText(t){ this._text = String(t||""); this.refresh(); }
    refresh(){
      this.contents.clear();
      this.drawText(this._text, 0, 0, this.innerWidth, "center");
    }
  }

  class Window_SlotStatus extends Window_Base {
    initialize(rect){
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE;
      this._scene = null;
      this.refresh();
    }
    setScene(s){ this._scene = s; this.refresh(); }
    refresh(){
      this.contents.clear();
      const s = this._scene;
      if (!s) return;

      const lh = this.lineHeight();
      let y = 0;

      this.drawText(`コイン: ${coin()}`, 0, y, this.innerWidth, "left");
      this.drawText(`ベット: ${s._bet||0}`, 0, y, this.innerWidth, "right");
      y += lh;

      const art = s._inArt ? `ART: 残り ${s._artGames}G` : "ART: なし";
      this.drawText(art, 0, y, this.innerWidth, "left");

      if (s._battleActive) {
        this.drawText(`バトル ${s._battleStep}/${BATTLE_SPINS}  成功:${s._battleHits}`, 0, y, this.innerWidth, "right");
      }
    }
  }

  // ★液晶（演出）ウィンドウ
  class Window_SlotLCD extends Window_Base {
    initialize(rect){
      super.initialize(rect);
      this._scene = null;
      this._blink = 0;
      this.contents.fontSize = FONT_SIZE + LCD_FONT_ADD;
      this.refresh();
    }
    setScene(s){ this._scene = s; this.refresh(); }

    update(){
      super.update();
      // チャンス/バトル中は点滅でそれっぽく
      if (this._scene && (this._scene._lcdFlash || this._scene._battleActive)) {
        this._blink = (this._blink + 1) % 30;
        if (this._blink === 0) this.refresh();
      }
    }

    refresh(){
      this.contents.clear();
      const s = this._scene;
      if (!s) return;

      // 背景を少し濃くして読みやすくする
      this.contents.paintOpacity = 80;
      this.contents.fillRect(0, 0, this.innerWidth, this.innerHeight, "#000000");
      this.contents.paintOpacity = 255;

      const text = String(s._lcdText || "");
      const sub  = String(s._lcdSubText || "");

      // 点滅
      const blinkOn = !(s._lcdFlash || s._battleActive) || (this._blink < 15);

      if (blinkOn) {
        this.changeTextColor(ColorManager.systemColor());
        this.drawText(text, 0, 0, this.innerWidth, "center");
        this.resetTextColor();
      }

      if (sub) {
        const prev = this.contents.fontSize;
        this.contents.fontSize = Math.max(18, prev - 10);
        this.drawText(sub, 0, this.lineHeight() + 8, this.innerWidth, "center");
        this.contents.fontSize = prev;
      }
    }
  }

  class Window_SlotCommand extends Window_Command {
    initialize(rect){
      super.initialize(rect);
      this._mode = "bet"; // bet / spin / stop1 / stop2 / stop3 / result
    }
    setMode(m){ this._mode = m; this.refresh(); }
    makeCommandList(){
      if (this._mode === "bet"){
        for (const b of BETS) this.addCommand(String(b), "bet", true, b);
        this.addCommand("やめる", "exit");
      } else if (this._mode === "spin"){
        this.addCommand("レバーON", "spin");
        this.addCommand("やめる", "exit");
      } else if (this._mode === "stop1"){
        this.addCommand("STOP 1", "stop1");
      } else if (this._mode === "stop2"){
        this.addCommand("STOP 2", "stop2");
      } else if (this._mode === "stop3"){
        this.addCommand("STOP 3", "stop3");
      } else if (this._mode === "result"){
        this.addCommand("次のゲーム", "next");
        this.addCommand("やめる", "exit");
      }
    }
  }

  // ★リール（枠つき・大きく）
  class Window_SlotReels extends Window_Base {
    initialize(rect){
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE + REEL_FONT_ADD;
      this._scene = null;
      this.refresh();
    }
    setScene(s){ this._scene = s; this.refresh(); }

    refresh(){
      this.contents.clear();
      const s = this._scene;
      if (!s) return;

      const innerW = this.innerWidth;
      const innerH = this.innerHeight;

      // グリッドサイズ
      const gridW = 3 * REEL_CELL_W + 2 * REEL_COL_GAP;
      const gridH = 3 * REEL_CELL_H + 2 * REEL_ROW_GAP;

      const baseX = Math.floor((innerW - gridW) / 2);
      const baseY = Math.floor((innerH - gridH) / 2);

      // 背景（リール部）
      this.contents.paintOpacity = 90;
      this.contents.fillRect(baseX - 18, baseY - 18, gridW + 36, gridH + 36, "#000000");
      this.contents.paintOpacity = 255;

      // 中段ライン強調
      const midY = baseY + 1 * (REEL_CELL_H + REEL_ROW_GAP) + Math.floor(REEL_CELL_H / 2);
      this.contents.paintOpacity = 160;
      this.contents.fillRect(baseX - 18, midY - 2, gridW + 36, 4, "#ffffff");
      this.contents.paintOpacity = 255;

      for (let r = 0; r < 3; r++){
        for (let c = 0; c < 3; c++){
          const sym = s.getReelSymbol(c, r - 1);
          const t = SYM_TEXT[sym] ?? "?";

          const x = baseX + c * (REEL_CELL_W + REEL_COL_GAP);
          const y = baseY + r * (REEL_CELL_H + REEL_ROW_GAP);

          // 枠
          this.contents.paintOpacity = 220;
          this.contents.fillRect(x, y, REEL_CELL_W, REEL_CELL_H, "#1a1a1a");
          this.contents.paintOpacity = 255;
          this.contents.strokeRect(x, y, REEL_CELL_W, REEL_CELL_H, "#ffffff");

          // 中段は色を変えて目立たせる
          if (r === 1) this.changeTextColor(ColorManager.systemColor());
          else this.resetTextColor();

          this.drawText(t, x, y + Math.floor((REEL_CELL_H - this.lineHeight())/2) - 4, REEL_CELL_W, "center");
          this.resetTextColor();
        }
      }
    }
  }

  // ---------------- Scene ----------------
  class Scene_SlotAART extends Scene_MenuBase {
    create(){
      super.create();

      this._bet = 0;
      this._roleText = "";

      // LCD
      this._lcdText = "ベットを選んでください";
      this._lcdSubText = "";
      this._lcdFlash = false;

      // reel runtime
      this._reelPos = [0,0,0];
      this._reelSpinning = [false,false,false];
      this._reelWait = 0;
      this._busy = false;
      this._snapWait = 0;

      // A+ART
      this._inArt = false;
      this._artGames = 0;

      // battle
      this._battleActive = false;
      this._battleStep = 0;
      this._battleHits = 0;

      this.createTopWindow();
      this.createStatusWindow();
      this.createCommandWindow(); // ★先に作って高さ確保
      this.createLCDWindow();
      this.createReelWindow();

      this.layoutWindows();

      this.showBetMode();
      this.refreshAll();
    }

    // WindowLayer最前面へ
    bringWindowToFront(win){
      if (!win) return;
      this._windowLayer.removeChild(win);
      this._windowLayer.addChild(win);
    }

    layoutWindows(){
      // コマンド位置を基準に、LCD/リールを「コマンドに被らない高さ」で配置
      const cmdTopY = this._cmdWindow.y;

      const wy = this._topWindow.height + this._statusWindow.height;

      // LCD高さ：2行分+余白
      const lcdH = this.calcWindowHeight(LCD_LINES, true) + 70;
      const lcdRect = new Rectangle(0, wy, Graphics.boxWidth, lcdH);
      this._lcdWindow.move(lcdRect.x, lcdRect.y, lcdRect.width, lcdRect.height);
      this._lcdWindow.createContents();

      // リールはLCDの下～コマンド上まで
      const reelY = wy + lcdH;
      const reelH = Math.max(220, cmdTopY - reelY);
      this._reelWindow.move(0, reelY, Graphics.boxWidth, reelH);
      this._reelWindow.createContents();
      this._reelWindow.refresh();
    }

    createTopWindow(){
      const rect = new Rectangle(0, 0, Graphics.boxWidth, 72);
      this._topWindow = new Window_SlotTop(rect);
      this.addWindow(this._topWindow);
    }

    createStatusWindow(){
      const wy = this._topWindow.height;
      const wh = this.calcWindowHeight(2, true) + 18;
      const rect = new Rectangle(0, wy, Graphics.boxWidth, wh);
      this._statusWindow = new Window_SlotStatus(rect);
      this._statusWindow.setScene(this);
      this.addWindow(this._statusWindow);
    }

    createLCDWindow(){
      const rect = new Rectangle(0, 0, Graphics.boxWidth, 180); // 仮。layoutWindowsで確定
      this._lcdWindow = new Window_SlotLCD(rect);
      this._lcdWindow.setScene(this);
      this.addWindow(this._lcdWindow);
    }

    createReelWindow(){
      const rect = new Rectangle(0, 0, Graphics.boxWidth, 260); // 仮。layoutWindowsで確定
      this._reelWindow = new Window_SlotReels(rect);
      this._reelWindow.setScene(this);
      this.addWindow(this._reelWindow);
    }

    createCommandWindow(){
      const ww = 420;
      const rows = Math.min(BETS.length + 1, 8);
      const wh = this.calcWindowHeight(rows, true);
      const wx = Math.floor((Graphics.boxWidth - ww)/2);
      const wy = Graphics.boxHeight - wh;
      const rect = new Rectangle(wx, wy, ww, wh);
      this._cmdWindow = new Window_SlotCommand(rect);
      this.addWindow(this._cmdWindow);
    }

    refreshAll(){
      this._statusWindow.refresh();
      this._lcdWindow.refresh();
      this._reelWindow.refresh();
    }

    // reel symbol getter: reelIndex 0..2, offset -1/0/+1
    getReelSymbol(reelIndex, offset){
      const pos = this._reelPos[reelIndex] + offset;
      return reelAt(reelIndex, pos);
    }

    // ---------- Modes ----------
    showBetMode(){
      this._roleText = "";
      this._lcdText = "ベットを選んでください";
      this._lcdSubText = "";
      this._lcdFlash = false;

      this._topWindow.setText("スロット");
      this._cmdWindow.setMode("bet");
      this._cmdWindow.setHandler("bet", this.onBetOk.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));
      this._cmdWindow.show(); this._cmdWindow.activate(); this._cmdWindow.select(0);

      this.bringWindowToFront(this._cmdWindow);

      this.refreshAll();
    }

    showSpinMode(){
      this._roleText = this._inArt ? "ART中：レバーON" : "レバーON";
      this._lcdText = this._inArt ? "ART消化中" : "通常";
      this._lcdSubText = this._inArt ? "レバーONで1G消化" : "レバーONでスタート";
      this._lcdFlash = false;

      this._topWindow.setText("スロット v2");
      this._cmdWindow.setMode("spin");
      this._cmdWindow.setHandler("spin", this.onSpin.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));
      this._cmdWindow.show(); this._cmdWindow.activate(); this._cmdWindow.select(0);

      this.bringWindowToFront(this._cmdWindow);

      this.refreshAll();
    }

    showStopMode(n){
      this._cmdWindow.setMode(`stop${n}`);
      this._cmdWindow.setHandler(`stop${n}`, (() => {
        if (n===1) this.onStop(0);
        if (n===2) this.onStop(1);
        if (n===3) this.onStop(2);
      }).bind(this));
      this._cmdWindow.show(); this._cmdWindow.activate(); this._cmdWindow.select(0);
      this.bringWindowToFront(this._cmdWindow);
    }

    showResultMode(){
      this._topWindow.setText("結果");
      this._cmdWindow.setMode("result");
      this._cmdWindow.setHandler("next", this.onNext.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));
      this._cmdWindow.show(); this._cmdWindow.activate(); this._cmdWindow.select(0);
      this.bringWindowToFront(this._cmdWindow);
      this.refreshAll();
    }

    // ---------- Betting ----------
    onBetOk(){
      const bet = this._cmdWindow.currentExt();
      if (!bet || bet <= 0) return;

      if (coin() < bet){
        SoundManager.playBuzzer();
        this._lcdText = "コインが足りない";
        this._lcdSubText = "";
        this._lcdFlash = true;
        this._cmdWindow.activate();
        this.refreshAll();
        return;
      }

      this._bet = bet;
      addCoin(-bet);

      this._inArt = false;
      this._artGames = 0;

      this._battleActive = false;
      this._battleStep = 0;
      this._battleHits = 0;

      this._reelPos = [
        rndInt(0, REELS[0].length-1),
        rndInt(0, REELS[1].length-1),
        rndInt(0, REELS[2].length-1),
      ];

      this.showSpinMode();
    }

    // ---------- Spin ----------
    onSpin(){
      if (this._busy) return;

      if (this._inArt){
        this._artGames = Math.max(0, this._artGames - 1);
      }

      safePlaySe(SE.spin);

      this._lcdText = "回転中…";
      this._lcdSubText = "STOPで止めろ！";
      this._lcdFlash = false;

      this._reelSpinning = [true,true,true];
      this._reelWait = 0;
      this._snapWait = 0;
      this._busy = true;

      this.showStopMode(1);
      this.refreshAll();
    }

    onStop(reelIndex){
      if (!this._reelSpinning[reelIndex]) return;
      safePlaySe(SE.stop);
      this._reelSpinning[reelIndex] = false;

      if (reelIndex === 0) this.showStopMode(2);
      else if (reelIndex === 1) this.showStopMode(3);
      else {
        this._snapWait = STOP_SNAP;
        this._cmdWindow.deactivate();
      }
    }

    // ---------- Resolve ----------
    resolvePay(){
      const a = this.getReelSymbol(0, 0);
      const b = this.getReelSymbol(1, 0);
      const c = this.getReelSymbol(2, 0);

      this._lcdFlash = false;

      if (a === SYM.BIG && b === SYM.BIG && c === SYM.BIG) {
        safePlaySe(SE.big);
        const pay = Math.floor(this._bet * BIG_MUL);
        addCoin(pay);
        this._lcdText = "BIG！！";
        this._lcdSubText = `+${pay}  （ART抽選）`;
        this._roleText = `BIG +${pay}`;
        if (Math.random() < BIG_ART_CH) this.startArt();
        return;
      }

      if (a === SYM.REG && b === SYM.REG && c === SYM.REG) {
        safePlaySe(SE.reg);
        const pay = Math.floor(this._bet * REG_MUL);
        addCoin(pay);
        this._lcdText = "REG！";
        this._lcdSubText = `+${pay}  （ART抽選）`;
        this._roleText = `REG +${pay}`;
        if (Math.random() < REG_ART_CH) this.startArt();
        return;
      }

      if (a === SYM.REPLAY || b === SYM.REPLAY || c === SYM.REPLAY) {
        safePlaySe(SE.pay);
        addCoin(this._bet);
        this._lcdText = "リプレイ！";
        this._lcdSubText = "ベット返却";
        this._roleText = "リプレイ（ベット返却）";
        return;
      }

      const bellCount = [a,b,c].filter(x => x === SYM.BELL).length;
      if (bellCount >= 2) {
        safePlaySe(SE.pay);
        const pay = Math.floor(this._bet * 2);
        addCoin(pay);
        this._lcdText = "ベル！";
        this._lcdSubText = `+${pay}`;
        this._roleText = `ベル +${pay}`;
        return;
      }

      if (a === SYM.CHERRY || b === SYM.CHERRY || c === SYM.CHERRY) {
        safePlaySe(SE.pay);
        const pay = Math.floor(this._bet * 1);
        addCoin(pay);
        this._lcdText = "チェリー！";
        this._lcdSubText = `+${pay}`;
        this._roleText = `チェリー +${pay}`;
        return;
      }

      if (a === SYM.CHANCE || b === SYM.CHANCE || c === SYM.CHANCE) {
        this._lcdText = "チャンス！";
        this._lcdSubText = this._inArt ? "バトル期待度UP" : "何か起きるかも…";
        this._lcdFlash = true;
        this._roleText = "チャンス";
        return;
      }

      this._lcdText = "ハズレ";
      this._lcdSubText = "";
      this._roleText = "ハズレ";
    }

    startArt(){
      if (this._inArt) {
        this._artGames += Math.max(10, Math.floor(ART_INIT_G / 2));
        this._lcdText = "ART 上乗せ！";
        this._lcdSubText = `残り ${this._artGames}G`;
        this._lcdFlash = true;
        this._roleText = "ART上乗せ";
      } else {
        this._inArt = true;
        this._artGames = ART_INIT_G;
        this._lcdText = "ART 突入！";
        this._lcdSubText = `初期 ${this._artGames}G`;
        this._lcdFlash = true;
        this._roleText = `ART ${this._artGames}G`;
      }
    }

    // ---------- Battle (3-spin) ----------
    maybeStartBattle(){
      if (!this._inArt) return false;
      if (this._battleActive) return false;
      if (this._artGames <= 0) return false;

      if (Math.random() < ART_BATTLE_CH) {
        this._battleActive = true;
        this._battleStep = 0;
        this._battleHits = 0;
        this._lcdText = "バトル突入！";
        this._lcdSubText = "次のゲームで攻撃！";
        this._lcdFlash = true;
        this._roleText = "モンスター出現！";
        return true;
      }
      return false;
    }

    battleAdvance(){
      this._battleStep++;
      const hit = Math.random() < BATTLE_HIT_CH;
      if (hit) this._battleHits++;

      this._lcdText = hit ? "攻撃ヒット！！" : "攻撃ミス…";
      this._lcdSubText = `(${this._battleStep}/${BATTLE_SPINS}) 成功:${this._battleHits}`;
      this._lcdFlash = hit;

      this._roleText = hit ? `ヒット(${this._battleHits})` : "ミス";

      if (this._battleStep >= BATTLE_SPINS) {
        const win = this._battleHits >= BATTLE_NEED;
        if (win) {
          safePlaySe(SE.big);
          const add = rndInt(ADD_G_MIN, ADD_G_MAX);
          this._artGames += add;
          this._lcdText = "勝利！！";
          this._lcdSubText = `+${add}G  残り ${this._artGames}G`;
          this._lcdFlash = true;
          this._roleText = `勝利 +${add}G`;
        } else {
          safePlaySe(SE.lose);
          this._lcdText = "敗北…";
          this._lcdSubText = "ART終了";
          this._lcdFlash = false;
          this._roleText = "敗北（ART終了）";
          this._inArt = false;
          this._artGames = 0;
        }
        this._battleActive = false;
      }
    }

    // ---------- Next ----------
    onNext(){
      // バトル中は「次のゲーム」押すたびに1回進む（3回で決着）
      if (this._battleActive) {
        this.battleAdvance();
        this.showResultMode();
        this.refreshAll();
        return;
      }

      // ART終了チェック
      if (this._inArt && this._artGames <= 0) {
        this._inArt = false;
        this._lcdText = "ART終了";
        this._lcdSubText = "";
        this._lcdFlash = false;
        this._roleText = "ART終了";
      }

      // ART中はバトル抽選
      if (this._inArt && this.maybeStartBattle()) {
        this.showResultMode();
        this.refreshAll();
        return;
      }

      // 次ゲームへ（※あなたの仕様：毎ゲームベットを取るならここで引く、今は「最初にベット→続行」で統一）
      this.showSpinMode();
    }

    // ---------- Update ----------
    update(){
      super.update();

      // 回転中
      if (this._busy) {
        if (this._reelWait > 0) {
          this._reelWait--;
        } else {
          this._reelWait = REEL_DELAY;
          for (let i=0;i<3;i++){
            if (this._reelSpinning[i]) this._reelPos[i] = (this._reelPos[i] + 1) % REELS[i].length;
          }
          this._reelWindow.refresh();
        }

        // 全停止後の待ち
        if (!this._reelSpinning[0] && !this._reelSpinning[1] && !this._reelSpinning[2]) {
          if (this._snapWait > 0) {
            this._snapWait--;
          } else {
            this._busy = false;

            // 役精算
            this.resolvePay();

            // 結果画面へ
            this.showResultMode();
          }
        }
      }
    }
  }

  // ---------------- Plugin Command ----------------
  PluginManager.registerCommand(PLUGIN_NAME, "OpenSlot", () => {
    SceneManager.push(Scene_SlotAART);
  });

})();
