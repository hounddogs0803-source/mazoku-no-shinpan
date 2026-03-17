/*:
 * @target MZ
 * @plugindesc 怪物祭（2回戦）専用HPレース v2.0（進行変数対応：#0030推奨）（既存HPレースに干渉しない／マップ上で完結／メニュー禁止）
 * @author ChatGPT
 *
 * @help
 * ■目的
 * - 既存のHPレース/戦闘システムには一切干渉せず、怪物祭（2回戦）だけで使う
 *   “専用HPレース”をマップ上の演出として実行します。
 * - 新規シーン push は使わない（ブラックアウト/フリーズ回避）。
 * - 進行中（会話/戦闘/演出中）はメニューを開けない（メニューでバトルが壊れる対策）。
 *
 * ■必要画像
 * - セブン 会話フェイス: img/faces/seven.face.png（通常の顔グラ方式）
 * - プレイヤー（モグリン）バトル用画像: img/faces/mogurinbattleface.png（230x230推奨）
 * - ゾーンA 会話フェイス: img/faces/2kaisenkaiwa.png
 * - ゾーンA バトル用フェイス: img/faces/2kaisenbattle.png
 * - レフェリーモンキー 会話フェイス: img/faces/refereemonkey.face.png（※拡張子はプロジェクトに合わせて）
 *   ※MZは通常 .png です。ファイル名は「refereemonkey.face」をそのまま指定しています。
 *
 * ■固定仕様（ユーザー指定）
 * - 受付：マップ18 セブン(6,3)のイベントからプラグインコマンドを呼ぶ（1回戦と同じ場所でOK）
 * - 2回戦会場マップID: 22
 * - 会場開始座標（主人公）: (6,9) / 右向き
 * - 戻り：マップ18 (6,5) / 上向き
 * - 敵（ゾーンA）ステ: HP3000 / ATK350 / DEF350 / LUK350
 * - 報酬（ちからのメロン）アイテムID: 33 を1個
 * - 敗北時: 即マップ18へ戻し、下段メッセージウインドウで「負けた気がしたけど気のせいだった」（顔グラなし）
 *
 * ■進行分岐（ユーザー指定）
 * - 「1回戦突破後」だけ、セブンの受付セリフを変更する：
 *    セブン：「またきたな、ちびすけ。2回戦も挑戦するんか？」
 *   ※判定は「R1突破スイッチ」で行う。下のプラグインパラメータでIDを指定。
 *
 * @command StartReceptionR2
 * @text 怪物祭：2回戦 受付開始
 * @desc 受付会話→会場へ→前口上→HPレース→勝敗→戻り/報酬
 *
 * @param zoomScale
 * @text 会場ズーム倍率
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 3.00
 * @default 1.80

 *
 * @param festivalVarId
 * @text 怪物祭進行 変数ID
 * @type variable
 * @desc 勝利時にこの変数を 1 にする（推奨：0030）。0なら更新しない
 * @default 30
 *
 *
 */

(() => {
  'use strict';

  const PLUGIN_NAME = (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) || 'MonsterFestival_R2_StandaloneHP';

  // -------- Params --------
  const params = PluginManager.parameters(PLUGIN_NAME);
  const FESTIVAL_VAR_ID = Number(params.festivalVarId || 0);
  function getFestivalProgress() {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) return Number($gameVariables.value(FESTIVAL_VAR_ID) || 0);
    return 0;
  }
  function setFestivalProgress(v) {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) $gameVariables.setValue(FESTIVAL_VAR_ID, Number(v||0));
  }

  // -------- Fixed config (as requested) --------
  const CFG = {
    returnMapId: 18,
    returnX: 6,
    returnY: 5,
    returnDir: 8, // up

    venueMapId: 22,
    venueX: 6,
    venueY: 9,
    venueDir: 6, // right

    faceSeven: 'seven.face',

    cameraOffsetX: 2,
    cameraOffsetY: -2,

    faceEnemyTalk: '2kaisenkaiwa',
    faceEnemyBattle: '2kaisenbattle',
    facePlayerBattle: 'mogurinbattleface',
    faceMonkeyTalk: 'refereemonkey.face',
    faceIndex: 0,

    rewardItemId: 33,

    enemy: {
      name: 'ゾーンA',
      hp: 3000,
      atk: 350,
      def: 350,
      luk: 350,
    },
  };

  // -------- Temp state --------
  function mf() {
    return ($gameTemp._mfR2 = $gameTemp._mfR2 || {
      phase: 'idle',
      zoomScale: 1.80,
      queue: [],
      overlay: null,
      battle: null,
      runOnMapStart: null,
      afterMessage: null,
      afterVictory: null,
      waitFrames: 0,
      inputBlock: 0,
      battleHandled: false,
    pendingBattleResult: null,
      resultShown: false,
    });
  }

  function resetAll() {
    const t = mf();
    t.phase = 'idle';
    t.queue.length = 0;
    t.runOnMapStart = null;
    t.afterMessage = null;
    t.afterVictory = null;
    t.battleHandled = false;
    t.pendingBattleResult = null;
    t.resultShown = false;
    // unlock
    if ($gamePlayer) $gamePlayer._mfLocked = false;
    if (t.overlay) { t.overlay.destroy?.(); t.overlay = null; }
    if (t.battle) { t.battle.destroy?.(); t.battle = null; }
  }

  function blockInput(frames = 10) {
    const t = mf();
    t.inputBlock = Math.max(t.inputBlock || 0, Number(frames || 0));
  }

  function canAcceptTap() {
    const t = mf();
    return (t.inputBlock || 0) <= 0;
  }

  function isMfLocked() {
    const t = mf();
    return (t.phase !== 'idle') || !!t.battle;
  }

  function setMfLock(on) {
    if (!$gamePlayer) return;
    $gamePlayer._mfLocked = !!on;
    if (on && $gameTemp && $gameTemp.clearDestination) {
      $gameTemp.clearDestination();
    }
  }

  // -------- Helpers --------
  function tileCenterX(x) { return (x + 0.5) * $gameMap.tileWidth(); }
  function tileCenterY(y) { return (y + 0.5) * $gameMap.tileHeight(); }

  function isTapOk() {
    return Input.isTriggered('ok') || TouchInput.isTriggered() || TouchInput.isReleased();
  }

  function showSpeaker(name) {
    if ($gameMessage.setSpeakerName) $gameMessage.setSpeakerName(name);
  }

  function enqueueText({ speaker, faceName, faceIndex = 0, text }) {
    const t = mf();
    t.queue.push({ speaker, faceName, faceIndex, text: String(text) });
  }

  function enqueueNoFace(text) {
    enqueueText({ speaker: '', faceName: '', faceIndex: 0, text: String(text) });
  }

  function pumpMessageQueue() {
    const t = mf();
    if ($gameMessage.isBusy()) return;

    if (!t.queue.length) {
      if (typeof t.afterMessage === 'function') {
        const fn = t.afterMessage;
        t.afterMessage = null;
        try { fn(); } catch (e) { console.error(e); resetAll(); }
      }
      return;
    }

    const msg = t.queue.shift();
    $gameMessage.setFaceImage(msg.faceName || '', Number(msg.faceIndex || 0));
    $gameMessage.setBackground(0);
    $gameMessage.setPositionType(2);
    showSpeaker(msg.speaker || '');
    for (const ln of msg.text.split('\n')) $gameMessage.add(ln);
  }

  // -------- Overlay (not used for win/lose text in R2; kept for safety) --------
  class MFOverlay {
    constructor(scene) {
      this._scene = scene;
      this._w = Math.min(520, Graphics.width - 80);
      this._h = 86;
      this._sprite = new Sprite(new Bitmap(this._w, this._h));
      this._sprite.z = 9999;
      this._sprite.visible = false;
      this._sprite.x = Math.floor((Graphics.width - this._w) / 2);
      this._sprite.y = Math.floor((Graphics.height - this._h) / 2);
      scene.addChild(this._sprite);
    }
    showCenter(text) {
      const b = this._sprite.bitmap;
      b.clear();
      b.fillRect(0, 0, this._w, this._h, 'rgba(0,0,0,0.85)');
      b.fillRect(0, 0, this._w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, this._h - 3, this._w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, 0, 3, this._h, 'rgba(255,255,255,0.25)');
      b.fillRect(this._w - 3, 0, 3, this._h, 'rgba(255,255,255,0.25)');

      b.fontSize = 40;
      b.textColor = '#ffffff';
      b.drawText(text, 0, 0, this._w, this._h, 'center');
      this._sprite.visible = true;

      try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
    }
    hide() {
      this._sprite.bitmap.clear();
      this._sprite.visible = false;
    }
    destroy() {
      if (this._sprite && this._sprite.parent) this._sprite.parent.removeChild(this._sprite);
      this._sprite?.bitmap?.destroy?.();
      this._sprite = null;
      this._scene = null;
    }
  }

  // -------- Standalone HP Race Battle (runs on Scene_Map) --------
  class MFHPRaceBattle {
    constructor(scene, zoomScale) {
      this._scene = scene;
      this._done = false;
      this._result = null; // 'win'|'lose'

      const a = $gameParty.leader();
      this._actorMaxHp = Math.max(1, a ? a.mhp : 1);
      this._actorHp = this._actorMaxHp;
      this._actorAtk = a ? a.atk : 10;
      this._actorDef = a ? a.def : 10;
      this._actorLuk = a ? a.luk : 10;

      this._enemyName = CFG.enemy.name;
      this._enemyMaxHp = CFG.enemy.hp;
      this._enemyHp = this._enemyMaxHp;
      this._enemyAtk = CFG.enemy.atk;
      this._enemyDef = CFG.enemy.def;
      this._enemyLuk = CFG.enemy.luk;

      this._acc = 0;
      this._stepMs = 50;
      // keep same feel as R1; difficulty comes from enemy stats
      this._speedCoef = 0.08;

      this._hud = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._hud.z = 9998;
      scene.addChild(this._hud);

      this._faceE = new Sprite();
      this._faceE.z = 9998;
      scene.addChild(this._faceE);

      this._faceP = new Sprite();
      this._faceP.z = 9998;
      scene.addChild(this._faceP);

      this._faceReady = false;
      this._applyZoom(zoomScale);
      this._loadBattleFace();

      setMfLock(true);
      mf().phase = 'battle_running';
      mf().battleHandled = false;
    }

    _applyZoom(scale) {
      const s = Math.max(1.0, Math.min(3.0, Number(scale || 1.8)));
      if ($gameScreen && $gameScreen.setZoom) {
        const fx = $gamePlayer.x + (CFG.cameraOffsetX||0);
        const fy = $gamePlayer.y + (CFG.cameraOffsetY||0);
        $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), s);
      }
    }

    _resetZoom() {
      if ($gameScreen && $gameScreen.setZoom) {
        $gameScreen.setZoom(0, 0, 1.0);
      }
    }

    _loadBattleFace() {
      this._enemyBmp = ImageManager.loadBitmap('img/faces/', CFG.faceEnemyBattle);
      this._playerBmp = ImageManager.loadBitmap('img/faces/', CFG.facePlayerBattle);
      this._faceE.bitmap = this._enemyBmp;
      this._faceE.visible = false;
      this._faceP.bitmap = this._playerBmp;
      this._faceP.visible = false;
    }

    _blitFaceIfReady() {
  if (this._faceReady) return;
  const eb = this._enemyBmp;
  const pb = this._playerBmp;
  if (!eb || !pb || !eb.isReady() || !pb.isReady()) return;

  const target = 230;

  // Create 230x230 frames (same size as images)
  if (!this._panelE) {
    const bw = target;
    const bh = target;
    const makePanel = () => {
      const s = new Sprite(new Bitmap(bw, bh));
      const b = s.bitmap;
      b.clear();
      // subtle border
      b.fillRect(0, 0, bw, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, bh - 3, bw, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, 0, 3, bh, 'rgba(255,255,255,0.25)');
      b.fillRect(bw - 3, 0, 3, bh, 'rgba(255,255,255,0.25)');
      s.z = 9997;
      s.anchor.set(0, 0);
      return s;
    };
    this._panelP = makePanel();
    this._panelE = makePanel();
    this._scene.addChild(this._panelP);
    this._scene.addChild(this._panelE);

    // anchor normalize
    this._faceP.anchor.set(0, 0);
    this._faceE.anchor.set(0, 0);
  }

  // Ensure sprites are top-left based to avoid drift
  this._panelP.anchor.set(0, 0);
  this._panelE.anchor.set(0, 0);
  this._faceP.anchor.set(0, 0);
  this._faceE.anchor.set(0, 0);

  // Place exactly aligned (same x/y for frame and image)
  const y = Math.floor(Graphics.height / 2 - target / 2);

  const playerX = 50;
  this._panelP.x = playerX;
  this._panelP.y = y;
  this._faceP.x = playerX;
  this._faceP.y = y;
  this._faceP.scale.x = 1.0;
  this._faceP.scale.y = 1.0;
  this._faceP.visible = true;

  const enemyX = Graphics.width - target - 50;
  this._panelE.x = enemyX;
  this._panelE.y = y;
  this._faceE.x = enemyX;
  this._faceE.y = y;
  this._faceE.scale.x = 1.0;
  this._faceE.scale.y = 1.0;
  this._faceE.visible = true;

  this._faceReady = true;
}

update() {
      if (this._done) return;

      this._blitFaceIfReady();

      const dt = (Graphics && Graphics.deltaTime && Graphics.deltaTime > 0) ? Graphics.deltaTime : (1/60);
      const dtMs = dt * 1000;
      this._acc += dtMs;

      if (this._acc < this._stepMs) {
        this._draw();
        return;
      }

      while (this._acc >= this._stepMs) {
        this._acc -= this._stepMs;
        this._tickOnce(this._stepMs / 1000);
        if (this._result) break;
      }

      this._draw();

      if (this._result) this._done = true;
    }

    _tickOnce(dtSec) {
      const coef = this._speedCoef;
      const aCrit = Math.max(0.03, Math.min(0.25, 0.03 + this._actorLuk * 0.001));
      const eCrit = Math.max(0.03, Math.min(0.25, 0.03 + this._enemyLuk * 0.001));
      const aMul = (Math.random() < aCrit) ? 1.6 : 1.0;
      const eMul = (Math.random() < eCrit) ? 1.6 : 1.0;

      const aBase = Math.max(1, this._actorAtk - this._enemyDef * 0.35);
      const eBase = Math.max(1, this._enemyAtk - this._actorDef * 0.35);

      const aDmg = aBase * aMul * coef * 60 * dtSec;
      const eDmg = eBase * eMul * coef * 60 * dtSec;

      this._enemyHp -= aDmg;
      this._actorHp -= eDmg;

      if (this._enemyHp <= 0 && this._actorHp > 0) this._result = 'win';
      else if (this._actorHp <= 0 && this._enemyHp > 0) this._result = 'lose';
      else if (this._actorHp <= 0 && this._enemyHp <= 0) this._result = 'lose';
    }

    _draw() {
      const b = this._hud.bitmap;
      b.clear();

      const margin = 18;
      const barW = Graphics.width - margin * 2;
      const barH = 72;

      const aRate = this._actorMaxHp > 0 ? this._actorHp / this._actorMaxHp : 0;
      b.fillRect(margin, margin, barW, barH, 'rgba(0,0,0,0.6)');
      b.fillRect(margin, margin, Math.floor(barW * Math.max(0, Math.min(1, aRate))), barH, 'rgba(80,200,120,0.9)');
      b.fontSize = 44;
      const pname = (($gameParty.leader && $gameParty.leader()) ? $gameParty.leader().name() : null) || 'モグリン';
      b.drawText(`${pname}  HP ${Math.max(0, Math.floor(this._actorHp))}/${this._actorMaxHp}`, margin, margin - 6, barW, barH + 12, 'center');

      const eRate = this._enemyMaxHp > 0 ? this._enemyHp / this._enemyMaxHp : 0;
      const y = Graphics.height - margin - barH;
      b.fillRect(margin, y, barW, barH, 'rgba(0,0,0,0.6)');
      b.fillRect(margin, y, Math.floor(barW * Math.max(0, Math.min(1, eRate))), barH, 'rgba(220,80,80,0.9)');
      b.fontSize = 40;
      b.drawText(`${this._enemyName}  HP ${Math.max(0, Math.floor(this._enemyHp))}/${this._enemyMaxHp}`, margin, y - 6, barW, barH + 12, 'center');
    }

    result() { return this._result; }

    destroy() {
      this._resetZoom();
      if (this._dim && this._dim.parent) this._dim.parent.removeChild(this._dim);
      if (this._panelP && this._panelP.parent) this._panelP.parent.removeChild(this._panelP);
      if (this._panelE && this._panelE.parent) this._panelE.parent.removeChild(this._panelE);
      if (this._hud && this._hud.parent) this._hud.parent.removeChild(this._hud);
      if (this._faceP && this._faceP.parent) this._faceP.parent.removeChild(this._faceP);
      if (this._faceE && this._faceE.parent) this._faceE.parent.removeChild(this._faceE);
      this._dim?.bitmap?.destroy?.();
      this._panelP?.bitmap?.destroy?.();
      this._panelE?.bitmap?.destroy?.();
      this._hud?.bitmap?.destroy?.();
      this._hud = null;
      this._dim = null;
      this._panelP = null;
      this._panelE = null;
      this._faceP = null;
      this._faceE = null;
      this._scene = null;
    }
  }

  // -------- Flow --------
  function isR1Cleared() {
    // 変数方式：進行が1以上なら「1回戦突破扱い」
    const p = getFestivalProgress();
    if (p >= 1) return true;
    // fallback（保険）：いのちのメロン(ID31)所持
    try {
      const it = $dataItems && $dataItems[31];
      if (it && $gameParty) return $gameParty.numItems(it) > 0;
    } catch (_) {}
    return false;
  }

  function startReception(zoomScale) {
    const t = mf();
    resetAll();
    t.zoomScale = Number(zoomScale || 1.80);
    t.phase = 'reception';
    setMfLock(true);

    const cleared = isR1Cleared();

    if (!$gameMessage.isBusy()) {
      $gameMessage.setFaceImage(CFG.faceSeven, 0);
      $gameMessage.setBackground(0);
      $gameMessage.setPositionType(2);
      showSpeaker('セブン');

      if (cleared) {
        $gameMessage.add('またきたな、ちびすけ。');
        $gameMessage.add('2回戦も挑戦するんか？');
      } else {
        $gameMessage.add('怪物祭の受付はここや。');
        $gameMessage.add('なんやちっこいの。');
        $gameMessage.add('お前も参加するんか？');
      }

      $gameMessage.setChoices(['もちろん', 'しない'], 0, -1);
      $gameMessage.setChoiceCallback((n) => {
        const tt = mf();
        tt.afterMessage = () => {
          if (n === 1) {
            // user requested: "しない"は常にR1と同じ拒否セリフ
            enqueueText({
              speaker: 'セブン',
              faceName: CFG.faceSeven,
              faceIndex: 0,
              text: 'なんや冷やかしかいな。\n肝まで小さいとは笑かすわ。\nシッシッ。'
            });
            tt.afterMessage = () => {
              tt.phase = 'idle';
              setMfLock(false);
            };
          } else {
            // accept -> to venue 22
            enqueueText({
              speaker: 'セブン',
              faceName: CFG.faceSeven,
              faceIndex: 0,
              text: 'ええで。会場は2回戦も\n魔王スタジアムや。'
            });
            tt.phase = 'accept';
            tt.afterMessage = () => transferToVenue();
          }
        };
      });
    } else {
      enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0, text: '……' });
      t.afterMessage = () => startReception(zoomScale);
    }
  }

  function transferToVenue() {
    const t = mf();
    t.phase = 'transfer_to_venue';
    setMfLock(true);

    t.runOnMapStart = () => {
      const tt = mf();
      $gamePlayer.setDirection(CFG.venueDir);

      // Zoom during pre-battle talk
      const zs = Math.max(1.0, Math.min(3.0, Number(tt.zoomScale || 1.8)));
      if ($gameScreen && $gameScreen.setZoom) {
        const fx = $gamePlayer.x + (CFG.cameraOffsetX||0);
        const fy = $gamePlayer.y + (CFG.cameraOffsetY||0);
        $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), zs);
      }

      // Pre-battle talk
      enqueueText({ speaker: CFG.enemy.name, faceName: CFG.faceEnemyTalk, faceIndex: 0,
        text: '俺の強さにおどろくだろうなぁ。' });
      enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
        text: 'ウッキー…' });
      enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
        text: 'ウッキー！！' });

      tt.afterMessage = () => {
        const sc = SceneManager._scene;
        tt.battle = new MFHPRaceBattle(sc, tt.zoomScale);
      };
    };

    $gamePlayer.reserveTransfer(CFG.venueMapId, CFG.venueX, CFG.venueY, CFG.venueDir, 0);
  }

  function onBattleEndIfAny() {
  const t = mf();
  if (!t.battle) return;

  const res = t.battle.result();
  if (!res) return;

  // Handle battle end only once
  if (t.battleHandled) return;
  t.battleHandled = true;
  t.pendingBattleResult = res;
  t.resultShown = false;

  // Show result overlay on the battle screen first (R1と同じ挙動)
  const scene = SceneManager._scene;
  t.overlay = t.overlay || new MFOverlay(scene);
  t.overlay.showCenter(res === 'win' ? '勝利！！' : '敗北…');
  blockInput(12);
  t.phase = (res === 'win') ? 'victory_center_wait' : 'defeat_center_wait';
}

  function doLoseReturn() {
    const t = mf();
    t.phase = 'lose_returning';
    setMfLock(true);

    // optional fade out (same as R1)
    if ($gameScreen && $gameScreen.startFadeOut) $gameScreen.startFadeOut(20);
    t.waitFrames = 20;

    t.phase = 'lose_fadeout_wait';
  }

  function doWinReturnReward() {
    const t = mf();
    t.phase = 'win_return';
    setMfLock(true);

    // 2回戦突破 → 進行を2に更新
    setFestivalProgress(2);

    $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, CFG.returnDir, 0);

    t.runOnMapStart = () => {
      // reset zoom
      if ($gameScreen && $gameScreen.setZoom) $gameScreen.setZoom(0, 0, 1.0);

      enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
        text: 'お前結構やるやないか。ほれ、\n賞品のメロン200個や。' });

      t.afterMessage = () => {
        const item = $dataItems[CFG.rewardItemId];
        if (item) $gameParty.gainItem(item, 1);

        enqueueNoFace('ちからのメロンを1個手に入れた');

        t.afterMessage = () => {
          // mogurin face uses current leader face if set
          const a = $gameParty.leader && $gameParty.leader();
          const fn = a && a.faceName ? a.faceName() : '';
          const fi = a && a.faceIndex ? a.faceIndex() : 0;

          enqueueText({ speaker: 'モグリン', faceName: fn, faceIndex: fi,
            text: 'あれ、また1個だけ…' });

          enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
            text: '腕への負担が軽くなるように、\n代わりに食べといたったで。\nセブン様は親切すぎるわ！ギャハハ！' });

          t.afterMessage = () => {
            t.phase = 'idle';
            setMfLock(false);
          };
        };
      };
    };
  }

  // -------- Scene_Map hooks --------
  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    const t = mf();
    if (typeof t.runOnMapStart === 'function') {
      const fn = t.runOnMapStart;
      t.runOnMapStart = null;
      try { fn(); } catch (e) { console.error(e); resetAll(); }
    }
  };

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);

    const t = mf();
    t.inputBlock = Math.max(0, (t.inputBlock || 0) - 1);

    if (isMfLocked() && $gameTemp && $gameTemp.clearDestination) {
      $gameTemp.clearDestination();
    }

    pumpMessageQueue();

    if (t.battle) {
  t.battle.update();
  onBattleEndIfAny();
}

// Result overlays (勝利！！ / 敗北…) : tap to proceed
if (t.phase === 'victory_center_wait') {
  if (canAcceptTap() && isTapOk()) {
    try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
    t.overlay && t.overlay.hide();

    // tear down battle view
    if (t.battle) { t.battle.destroy(); t.battle = null; }

    // Continue win flow (R2 original)
    enqueueText({ speaker: CFG.enemy.name, faceName: CFG.faceEnemyTalk, faceIndex: 0,
      text: '俺の強さにおどろかないなんてなぁ。' });
    enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
      text: 'ウッキー！' });

    t.afterMessage = () => {
      enqueueNoFace('2回戦を突破した！');
      t.afterMessage = () => doWinReturnReward();
    };

    t.phase = 'after_victory';
    setMfLock(true);
  }
}

if (t.phase === 'defeat_center_wait') {
  if (canAcceptTap() && isTapOk()) {
    try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
    t.overlay && t.overlay.hide();

    // tear down battle view
    if (t.battle) { t.battle.destroy(); t.battle = null; }

    // Continue lose flow (R2 original)
    doLoseReturn();
  }
}


    if (t.phase === 'lose_fadeout_wait') {
      t.waitFrames = Math.max(0, (t.waitFrames || 0) - 1);
      if (t.waitFrames <= 0) {
        t.phase = 'lose_returning';
        $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, CFG.returnDir, 0);

        t.runOnMapStart = () => {
          if ($gameScreen && $gameScreen.setZoom) $gameScreen.setZoom(0, 0, 1.0);
          if ($gameScreen && $gameScreen.startFadeIn) $gameScreen.startFadeIn(20);

          enqueueNoFace('負けた気がしたけど気のせいだった');
          t.afterMessage = () => {
            t.phase = 'idle';
            setMfLock(false);
          };
        };
      }
    }
  };

  // -------- Prevent player movement while locked --------
  const _Game_Player_canMove = Game_Player.prototype.canMove;
  Game_Player.prototype.canMove = function() {
    if (this._mfLocked) return false;
    return _Game_Player_canMove.call(this);
  };

  // -------- Disable menu while MF is running --------
  const _Scene_Map_isMenuEnabled = Scene_Map.prototype.isMenuEnabled;
  Scene_Map.prototype.isMenuEnabled = function() {
    const t = mf();
    if (t.phase !== 'idle' || t.battle) return false;
    return _Scene_Map_isMenuEnabled.call(this);
  };

  const _Scene_Map_updateCallMenu = Scene_Map.prototype.updateCallMenu;
  Scene_Map.prototype.updateCallMenu = function() {
    if (isMfLocked()) return;
    _Scene_Map_updateCallMenu.call(this);
  };

  // -------- Plugin Command --------
  const _MF_PLUGIN_ALIASES = [PLUGIN_NAME];
  for (const _pn of _MF_PLUGIN_ALIASES) PluginManager.registerCommand(_pn, 'StartReceptionR2', function(args) {
    const zoomScale = Number(args.zoomScale || 1.80);
    startReception(zoomScale);
  });

})();
