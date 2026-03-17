/*:
 * @target MZ
 * @plugindesc 初心者向け 反射神経トレーニング v2.0（バックボタン統一・確認ウィンドウ文字修正）
 * @author ChatGPT
 *
 * @param DefaultCost
 * @text 参加費(デフォルト)
 * @type number
 * @min 0
 * @default 100
 *
 * @param DefaultTries
 * @text 試行回数(デフォルト)
 * @type number
 * @min 1
 * @default 15
 *
 * @param RewardPerSuccess
 * @text 成功1回あたり俊敏+
 * @type number
 * @min 0
 * @default 1
 *
 * @param MaxReward
 * @text 最大俊敏UP
 * @type number
 * @min 0
 * @default 15
 *
 * @command Reception
 * @text 受付で反射神経トレーニング
 * @desc 受付→やる/やめる→100G支払い→開始
 * @arg cost
 * @text 参加費
 * @type number
 * @min 0
 * @default 100
 * @arg actorId
 * @text 反映先アクターID
 * @type actor
 * @default 1
 * @arg tries
 * @text 試行回数
 * @type number
 * @min 1
 * @default 15
 *
 * @command Start
 * @text （直開始）反射神経トレーニング
 * @desc 受付無しで開始（テスト用）
 * @arg actorId
 * @text 反映先アクターID
 * @type actor
 * @default 1
 * @arg tries
 * @text 試行回数
 * @type number
 * @min 1
 * @default 15
 *
 * @help
 * 【起動方法】
 * 1) プラグインコマンド：受付で反射神経トレーニング（推奨）
 * 2) イベントコマンド「スクリプト」：
 *    TrainingGymReflexMiniGame.startReception();   // 受付あり（デフォルト設定）
 *    TrainingGymReflexMiniGame.start(1, 15);       // 直開始（actorId, tries）
 *
 * 【変更点 v2.0】
 * ・「やめる」ボタンは削除し、右上のバックボタン（キャンセル）だけに統一
 * ・「やめる/やめない」確認ウィンドウの文字が出ない不具合を修正
 */

(() => {
  "use strict";

  // --- plugin name detection (file name without .js) ---
  const SCRIPT_NAME = (() => {
    const cs = document.currentScript;
    if (cs && cs.src) {
      const m = cs.src.match(/([^\\/]+)\.js$/);
      if (m) return m[1];
    }
    return "TrainingGymReflexMiniGame_v2.0";
  })();

  const PARAMS = PluginManager.parameters(SCRIPT_NAME);
  const DEFAULT_COST = Number(PARAMS.DefaultCost || 100);
  const DEFAULT_TRIES = Number(PARAMS.DefaultTries || 15);
  const REWARD_PER_SUCCESS = Number(PARAMS.RewardPerSuccess || 1);
  const MAX_REWARD = Number(PARAMS.MaxReward || 15);

  const ALIASES = [
    SCRIPT_NAME,
    "TrainingGymReflexMiniGame",
    "TrainingGymReflexMiniGame_v1.0",
    "TrainingGymReflexMiniGame_v1.1",
    "TrainingGymReflexMiniGame_v1.2",
    "TrainingGymReflexMiniGame_v1.3",
    "TrainingGymReflexMiniGame_v1.4",
    "TrainingGymReflexMiniGame_v1.5",
    "TrainingGymReflexMiniGame_v1.6",
    "TrainingGymReflexMiniGame_v1.6_fixed",
    "TrainingGymReflexMiniGame_v1.7",
    "TrainingGymReflexMiniGame_v1.8",
    "TrainingGymReflexMiniGame_v2.0",
  ];

  // ------------------------------------------------------------
  // Utilities
  // ------------------------------------------------------------
  const AGI_PARAM_ID = 6;

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const quadrantFromXY = (x, y) => {
    const left = x < Graphics.width / 2;
    const top = y < Graphics.height / 2;
    if (left && top) return 0;
    if (!left && top) return 1;
    if (left && !top) return 2;
    return 3;
  };

  const centerOfQuadrant = (q) => {
    const cx = q % 2 === 0 ? Graphics.width * 0.25 : Graphics.width * 0.75;
    const cy = q < 2 ? Graphics.height * 0.25 : Graphics.height * 0.75;
    return { x: cx, y: cy };
  };

  // ------------------------------------------------------------
  // Confirm window (fix: ensure text draws)
  // ------------------------------------------------------------
  function Window_ReflexQuitConfirm(rect) {
    this.initialize(...arguments);
  }
  Window_ReflexQuitConfirm.prototype = Object.create(Window_Command.prototype);
  Window_ReflexQuitConfirm.prototype.constructor = Window_ReflexQuitConfirm;

  Window_ReflexQuitConfirm.prototype.initialize = function(rect) {
    Window_Command.prototype.initialize.call(this, rect);
    this.openness = 0;
  };

  Window_ReflexQuitConfirm.prototype.makeCommandList = function() {
    this.addCommand("やめる", "quit");
    this.addCommand("やめない", "stay");
  };

  // ------------------------------------------------------------
  // Scene
  // ------------------------------------------------------------
  function Scene_ReflexTraining() {
    this.initialize(...arguments);
  }

  Scene_ReflexTraining.prototype = Object.create(Scene_MenuBase.prototype);
  Scene_ReflexTraining.prototype.constructor = Scene_ReflexTraining;

  Scene_ReflexTraining.setup = function(actorId, tries) {
    this._actorId = Number(actorId || 1);
    this._tries = Number(tries || DEFAULT_TRIES);
  };

  Scene_ReflexTraining.prototype.initialize = function() {
    Scene_MenuBase.prototype.initialize.call(this);

    this._actorId = Scene_ReflexTraining._actorId || 1;
    this._triesTotal = Scene_ReflexTraining._tries || DEFAULT_TRIES;

    this._triesLeft = this._triesTotal;
    this._success = 0;
    this._fail = 0;

    this._phase = "countdown"; // countdown -> gap -> signal -> result
    this._countNum = 3;
    this._countTimer = 0;
    this._gapTimer = 0;
    this._signalTimer = 0;
    this._signalQuad = 0;

    this._inputLocked = false;

    // timings (frames)
    this._countBeat = 18;
    this._afterOneWait = 20;
    this._startShow = 24;

    this._gapMin = 18;
    this._gapMax = 42;

    this._signalMin = 36;
    this._signalMax = 48;
  };

  Scene_ReflexTraining.prototype.create = function() {
    Scene_MenuBase.prototype.create.call(this);
    this.createDimmer();
    this.createCrossLines();
    this.createHud();
    this.createSignalAndCenterText();
    this.createQuitConfirm();
    this.startCountdown();
  };

  Scene_ReflexTraining.prototype.createDimmer = function() {
    this._dimmer = new Sprite(new Bitmap(Graphics.width, Graphics.height));
    this._dimmer.bitmap.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(0,0,0,0.35)");
    this.addChild(this._dimmer);
  };

  Scene_ReflexTraining.prototype.createCrossLines = function() {
    this._lines = new Sprite(new Bitmap(Graphics.width, Graphics.height));
    const b = this._lines.bitmap;
    b.fillRect(Math.floor(Graphics.width/2)-1, 0, 2, Graphics.height, "rgba(255,255,255,0.25)");
    b.fillRect(0, Math.floor(Graphics.height/2)-1, Graphics.width, 2, "rgba(255,255,255,0.25)");
    this.addChild(this._lines);
  };

  Scene_ReflexTraining.prototype.createHud = function() {
    this._hud = new Sprite(new Bitmap(260, 120));
    this._hud.x = 20;
    this._hud.y = 14;
    this.addChild(this._hud);
    this.refreshHud();
  };

  Scene_ReflexTraining.prototype.refreshHud = function() {
    const b = this._hud.bitmap;
    b.clear();
    b.fontSize = 28;
    b.textColor = "#ffffff";
    b.drawText(`残り: ${this._triesLeft}`, 0, 0, 260, 34, "left");
    b.drawText(`成功: ${this._success}`, 0, 36, 260, 34, "left");
    b.drawText(`失敗: ${this._fail}`, 0, 72, 260, 34, "left");
  };

  Scene_ReflexTraining.prototype.createSignalAndCenterText = function() {
    const size = 120;
    this._signal = new Sprite(new Bitmap(size, size));
    const b = this._signal.bitmap;
    b.drawCircle(size/2, size/2, 54, "rgba(255,255,255,0.95)");
    b.drawCircle(size/2, size/2, 44, "rgba(0,0,0,0.35)");
    b.drawCircle(size/2, size/2, 40, "rgba(255,255,255,0.95)");
    this._signal.anchor.set(0.5, 0.5);
    this._signal.visible = false;
    this.addChild(this._signal);

    this._centerText = new Sprite(new Bitmap(360, 80));
    this._centerText.anchor.set(0.5, 0.5);
    this._centerText.x = Graphics.width / 2;
    this._centerText.y = Graphics.height / 2;
    this.addChild(this._centerText);
    this.setCenterText("");
  };

  Scene_ReflexTraining.prototype.setCenterText = function(text) {
    const b = this._centerText.bitmap;
    b.clear();
    if (!text) return;
    b.fontSize = 56;
    b.textColor = "#ffffff";
    b.drawText(text, 0, 0, 360, 80, "center");
  };

  Scene_ReflexTraining.prototype.createQuitConfirm = function() {
    // 2行ぴったりの高さにする（空白を作らない）
    const w = 360;
    const h = this.calcWindowHeight(2, true);
    const rect = new Rectangle((Graphics.width - w)/2, (Graphics.height - h)/2 + 40, w, h);

    this._quitConfirm = new Window_ReflexQuitConfirm(rect);
    this._quitConfirm.setHandler("quit", this.onQuitConfirmed.bind(this));
    this._quitConfirm.setHandler("stay", this.onQuitCanceled.bind(this));
    this._quitConfirm.deactivate();
    this._quitConfirm.hide();

    this.addWindow(this._quitConfirm);

    // keep window layer top & confirm window front
    if (this._windowLayer) {
      this._windowLayer.sortableChildren = true;
      this._quitConfirm.z = 9999;
      this.removeChild(this._windowLayer);
      this.addChild(this._windowLayer);
    }

    this._confirmLabel = new Sprite(new Bitmap(Graphics.width, 64));
    this._confirmLabel.y = rect.y - 70;
    this._confirmLabel.visible = false;
    this.addChild(this._confirmLabel);

    const lb = this._confirmLabel.bitmap;
    lb.fontSize = 40;
    lb.textColor = "#ffffff";
    lb.drawText("途中でやめますか？", 0, 0, Graphics.width, 64, "center");
  };

  Scene_ReflexTraining.prototype.openQuitConfirm = function() {
    this._inputLocked = true;
    this._confirmLabel.visible = true;

    if (this._windowLayer) {
      this._windowLayer.removeChild(this._quitConfirm);
      this._windowLayer.addChild(this._quitConfirm);
      this._quitConfirm.z = 9999;
      this.removeChild(this._windowLayer);
      this.addChild(this._windowLayer);
    }

    this._quitConfirm.show();
    this._quitConfirm.open();
    this._quitConfirm.activate();
    this._quitConfirm.select(0);
  };

  Scene_ReflexTraining.prototype.onQuitCanceled = function() {
    this._quitConfirm.deactivate();
    this._quitConfirm.close();
    this._quitConfirm.hide();
    this._confirmLabel.visible = false;
    this._inputLocked = false;
  };

  Scene_ReflexTraining.prototype.onQuitConfirmed = function() {
    this.finishTraining(true);
  };

  Scene_ReflexTraining.prototype.startCountdown = function() {
    this._phase = "countdown";
    this._countNum = 3;
    this._countTimer = this._countBeat;
    this.setCenterText("3");
  };

  Scene_ReflexTraining.prototype.startGap = function() {
    this._phase = "gap";
    this.setCenterText("");
    this._gapTimer = Math.floor(this._gapMin + Math.random()*(this._gapMax - this._gapMin + 1));
  };

  Scene_ReflexTraining.prototype.startSignal = function() {
    this._phase = "signal";
    this._signalQuad = Math.floor(Math.random()*4);
    const c = centerOfQuadrant(this._signalQuad);
    this._signal.x = c.x;
    this._signal.y = c.y;
    this._signal.visible = true;
    this._signalTimer = Math.floor(this._signalMin + Math.random()*(this._signalMax - this._signalMin + 1));
  };

  Scene_ReflexTraining.prototype.endSignal = function(missedTimeout) {
    this._signal.visible = false;
    if (missedTimeout) this._fail++;
    this._triesLeft--;
    this.refreshHud();

    if (this._triesLeft <= 0) this.finishTraining(false);
    else this.startGap();
  };

  Scene_ReflexTraining.prototype.finishTraining = function() {
    this._phase = "result";
    this._inputLocked = true;
    this._signal.visible = false;
    this.setCenterText("");

    const actor = $gameActors.actor(this._actorId) || $gameParty.leader();
    const gain = clamp(this._success * REWARD_PER_SUCCESS, 0, MAX_REWARD);
    if (actor && gain > 0) actor.addParam(AGI_PARAM_ID, gain);

    const msg = `反射神経トレーニング終了！\n成功:${this._success} 失敗:${this._fail}\n俊敏性 +${gain}`;
    SceneManager.pop();
    setTimeout(() => $gameMessage.add(msg), 0);
  };

  Scene_ReflexTraining.prototype.update = function() {
    Scene_MenuBase.prototype.update.call(this);

    if (this._phase === "result") return;

    // Back button / cancel only (統一)
    if (!this._inputLocked) {
      if (Input.isTriggered("cancel") || TouchInput.isCancelled()) {
        this.openQuitConfirm();
        return;
      }
    } else {
      return;
    }

    if (this._phase === "countdown") {
      this._countTimer--;
      if (this._countTimer <= 0) {
        if (this._countNum > 1) {
          this._countNum--;
          this.setCenterText(String(this._countNum));
          this._countTimer = this._countBeat;
        } else if (this._countNum === 1) {
          this._countNum = 0;
          this._countTimer = this._afterOneWait;
          this.setCenterText("1");
        } else if (this._countNum === 0) {
          this._countNum = -1;
          this._countTimer = this._startShow;
          this.setCenterText("START");
        } else {
          this.startGap();
        }
      }
      return;
    }

    if (this._phase === "gap") {
      this._gapTimer--;
      if (this._gapTimer <= 0) this.startSignal();
      return;
    }

    if (this._phase === "signal") {
      if (TouchInput.isTriggered()) {
        const q = quadrantFromXY(TouchInput.x, TouchInput.y);
        if (q === this._signalQuad) this._success++;
        else this._fail++;
        this._triesLeft--;
        this.refreshHud();

        this._signal.visible = false;

        if (this._triesLeft <= 0) this.finishTraining(false);
        else this.startGap();
        return;
      }

      this._signalTimer--;
      if (this._signalTimer <= 0) {
        this.endSignal(true);
      }
      return;
    }
  };

  // ------------------------------------------------------------
  // Reception flow (uses $gameMessage choices)
  // ------------------------------------------------------------
  function startTraining(actorId, tries) {
    Scene_ReflexTraining.setup(actorId, tries);
    SceneManager.push(Scene_ReflexTraining);
  }

  function startReception(cost = DEFAULT_COST, actorId = 1, tries = DEFAULT_TRIES) {
    const c = Number(cost || 0);
    const a = Number(actorId || 1);
    const t = Number(tries || DEFAULT_TRIES);

    $gameMessage.add(`ここは初心者向けの反射神経トレーニングです。\n一回${c}Gですが、やりますか？`);
    $gameMessage.setChoices(["やる", "やめる"], 0, 1);
    $gameMessage.setChoiceCallback((n) => {
      if (n === 0) {
        if ($gameParty.gold() < c) {
          $gameMessage.add("お金が足りません。");
          return;
        }
        if (c > 0) $gameParty.loseGold(c);
        startTraining(a, t);
      }
    });
  }

  // Global fallback (script call)
  window.TrainingGymReflexMiniGame = {
    startReception: () => startReception(DEFAULT_COST, 1, DEFAULT_TRIES),
    start: (actorId = 1, tries = DEFAULT_TRIES) => startTraining(actorId, tries),
    startReceptionEx: startReception,
  };

  // Register plugin commands for all aliases
  for (const name of ALIASES) {
    try {
      PluginManager.registerCommand(name, "Start", (args) => {
        const actorId = Number(args.actorId || 1);
        const tries = Number(args.tries || DEFAULT_TRIES);
        startTraining(actorId, tries);
      });
    } catch (e) {}

    try {
      PluginManager.registerCommand(name, "Reception", (args) => {
        const cost = Number(args.cost || DEFAULT_COST);
        const actorId = Number(args.actorId || 1);
        const tries = Number(args.tries || DEFAULT_TRIES);
        startReception(cost, actorId, tries);
      });
    } catch (e) {}
  }
})();
