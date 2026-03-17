/*:
 * @target MZ
 * @plugindesc 怪物祭（決勝）スタンドアロンHPレース v2（変数0030方式・フル版）
 * @author ChatGPT
 *
 * @help
 * ■概要
 * - 怪物祭：決勝（マキシゴー）用の「マップ上で完結する」HPレース。
 * - 勝利で 変数0030（怪物祭進行）を 4 に更新。
 * - 進行中は移動/メニューを禁止。
 *
 * ■必要画像（img/faces/）
 * - seven.face
 * - mogurinbattleface
 * - maxigo.face
 * - maxigobattle
 * - refereemonkey.face
 * - palpal.face
 *
 * @command StartReceptionFinal
 * @text 怪物祭：決勝 受付開始
 * @desc 受付 → 会場へ転送 → 前口上 → HPレース → 勝敗 → 戻り/報酬（決勝後会話含む）
 *
 * @param festivalVarId
 * @text 怪物祭進行 変数ID
 * @type variable
 * @default 30
 *
 * @param zoomScale
 * @text 会場ズーム倍率
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 3.00
 * @default 1.80

 *
 * @param winSwitchId
 * @text 優勝スイッチID
 * @type switch
 * @default 201

 */

(() => {
  'use strict';

  const PLUGIN_NAME = (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) || 'MonsterFestival_Final_StandaloneHP_v2_var30';
  const params = PluginManager.parameters(PLUGIN_NAME);

  const FESTIVAL_VAR_ID = Number(params.festivalVarId || 30);

  const WIN_SWITCH_ID = Number(params.winSwitchId || 201);

  const CFG = {
    // 会場
    venueMapId: 23,
    venueX: 6,
    venueY: 9,
    venueDir: 6,
    zoomScale: Number(params.zoomScale || 1.80),
    cameraOffsetX: 2,
    cameraOffsetY: -2,

    // 受付/戻り
    returnMapId: 18,
    returnX: 6,
    returnY: 5,
    returnDir: 8,

    // 敵（固定）
    enemy: { name:'マキシゴー', hp:15000, atk:800, def:800, luk:800 },

    // 報酬
    rewardItemId: 37, // はやさのメロン

    // 顔
    faceSeven: 'seven.face',
    faceEnemyTalk: 'maxigo.face',
    faceEnemyBattle: 'maxigobattle',
    facePlayerBattle: 'mogurinbattleface',
    faceMonkey: 'refereemonkey.face',
    facePalpal: 'palpal.face',
  };

  function progress() {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) return Number($gameVariables.value(FESTIVAL_VAR_ID) || 0);
    return 0;
  }
  function setProgress(v) {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) $gameVariables.setValue(FESTIVAL_VAR_ID, Number(v || 0));
  }

  function state() {
    return ($gameTemp._mfFinal = $gameTemp._mfFinal || {
      phase: 'idle',
      queue: [],
      afterMessage: null,
      runOnMapStart: null,
      waitFrames: 0,
      battle: null,
      battleHandled: false,
      overlay: null,
      inputBlock: 0,
      pendingBattleResult: null,
      resultShown: false,
    });
  }

  function resetAll() {
    const s = state();
    s.phase = 'idle';
    s.queue.length = 0;
    s.afterMessage = null;
    s.runOnMapStart = null;
    s.waitFrames = 0;
    s.battleHandled = false;
    s.inputBlock = 0;
    s.pendingBattleResult = null;
    s.resultShown = false;
    if (s.overlay) { s.overlay.destroy?.(); s.overlay = null; }
    if (s.battle) { s.battle.destroy(); s.battle = null; }
    if ($gamePlayer) $gamePlayer._mfLocked = false;
  }

  function lock(on) {
    if (!$gamePlayer) return;
    $gamePlayer._mfLocked = !!on;
    if (on && $gameTemp && $gameTemp.clearDestination) $gameTemp.clearDestination();
  }

  // ----------------
  // 入力ブロック / タップ判定
  // ----------------
  function isTapOk() {
    return Input.isTriggered('ok') || TouchInput.isTriggered() || TouchInput.isReleased();
  }
  function blockInput(frames = 10) {
    const s = state();
    s.inputBlock = Math.max(s.inputBlock || 0, Number(frames || 0));
  }
  function canAcceptTap() {
    const s = state();
    return (s.inputBlock || 0) <= 0;
  }

  // ----------------
  // 中央表示オーバーレイ（勝利！！/敗北…）
  // ----------------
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
      b.drawText(String(text || ''), 0, 0, this._w, this._h, 'center');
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

  function showSpeaker(name) { if ($gameMessage.setSpeakerName) $gameMessage.setSpeakerName(name); }

  function enqueue(speaker, faceName, faceIndex, text) {
    state().queue.push({
      speaker: speaker || '',
      faceName: faceName || '',
      faceIndex: Number(faceIndex || 0),
      text: String(text || ''),
    });
  }
  function enqueueNoFace(text) { enqueue('', '', 0, text); }

  function pumpQueue() {
    const s = state();
    if ($gameMessage.isBusy()) return;
    if (!s.queue.length) {
      if (typeof s.afterMessage === 'function') {
        const fn = s.afterMessage;
        s.afterMessage = null;
        try { fn(); } catch (e) { console.error(e); resetAll(); }
      }
      return;
    }
    const msg = s.queue.shift();
    $gameMessage.setFaceImage(msg.faceName, msg.faceIndex);
    $gameMessage.setBackground(0);
    $gameMessage.setPositionType(2);
    showSpeaker(msg.speaker);
    for (const ln of msg.text.split('\n')) $gameMessage.add(ln);
  }

  function actorFace() {
    const a = $gameParty.leader && $gameParty.leader();
    const fn = a && a.faceName ? a.faceName() : '';
    const fi = a && a.faceIndex ? a.faceIndex() : 0;
    return { fn, fi };
  }

  function tileCenterX(x) { return (x + 0.5) * $gameMap.tileWidth(); }
  function tileCenterY(y) { return (y + 0.5) * $gameMap.tileHeight(); }

  class HPRaceBattle {
    constructor(scene, zoomScale) {
      this._scene = scene;
      this._result = null;
      this._done = false;

      const a = $gameParty.leader();
      this._aMax = Math.max(1, a ? a.mhp : 1);
      this._aHp  = this._aMax;
      this._aAtk = a ? a.atk : 10;
      this._aDef = a ? a.def : 10;
      this._aLuk = a ? a.luk : 10;

      this._eName = CFG.enemy.name;
      this._eMax  = CFG.enemy.hp;
      this._eHp   = this._eMax;
      this._eAtk  = CFG.enemy.atk;
      this._eDef  = CFG.enemy.def;
      this._eLuk  = CFG.enemy.luk;

      this._accMs = 0;
      this._stepMs = 50;
      this._speedCoef = 0.08;

      this._hud = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._hud.z = 9998;
      scene.addChild(this._hud);

      this._faceReady = false;
      this._faceP = new Sprite(); this._faceP.z = 9998; scene.addChild(this._faceP);
      this._faceE = new Sprite(); this._faceE.z = 9998; scene.addChild(this._faceE);

      this._bmpP = ImageManager.loadBitmap('img/faces/', CFG.facePlayerBattle);
      this._bmpE = ImageManager.loadBitmap('img/faces/', CFG.faceEnemyBattle);
      this._faceP.bitmap = this._bmpP; this._faceP.visible = false;
      this._faceE.bitmap = this._bmpE; this._faceE.visible = false;

      this._applyZoom(zoomScale);
      lock(true);
    }

    _applyZoom(scale) {
      const s = Math.max(1.0, Math.min(3.0, Number(scale || 1.8)));
      if ($gameScreen && $gameScreen.setZoom) {
        const fx = $gamePlayer.x + (CFG.cameraOffsetX || 0);
        const fy = $gamePlayer.y + (CFG.cameraOffsetY || 0);
        $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), s);
      }
    }

    _resetZoom() {
      if ($gameScreen && $gameScreen.setZoom) $gameScreen.setZoom(0, 0, 1.0);
    }
    _ensureFacePanels() {
      if (this._faceReady) return;
      if (!this._bmpP.isReady() || !this._bmpE.isReady()) return;

      const target = 230;

      // Create 230x230 frames (same size as images)
      if (!this._panelP) {
        const bw = target;
        const bh = target;
        const makePanel = () => {
          const s = new Sprite(new Bitmap(bw, bh));
          const b = s.bitmap;
          b.clear();
          // keep background transparent (no darkening)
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

        this._faceP.anchor.set(0, 0);
        this._faceE.anchor.set(0, 0);
      }

      // Place exactly aligned (same x/y for frame and image)
      const y = Math.floor(Graphics.height / 2 - target / 2);

      const playerX = 50;
      this._panelP.x = playerX;
      this._panelP.y = y;
      this._faceP.x = playerX;
      this._faceP.y = y;
      this._faceP.scale.set(1.0, 1.0);
      this._faceP.visible = true;

      const enemyX = Graphics.width - target - 50;
      this._panelE.x = enemyX;
      this._panelE.y = y;
      this._faceE.x = enemyX;
      this._faceE.y = y;
      this._faceE.scale.set(1.0, 1.0);
      this._faceE.visible = true;

      this._faceReady = true;
    }

    update() {
      if (this._done) return;

      this._ensureFacePanels();

      const dt = (Graphics && Graphics.deltaTime && Graphics.deltaTime > 0) ? Graphics.deltaTime : (1 / 60);
      this._accMs += dt * 1000;

      if (this._accMs >= this._stepMs) {
        while (this._accMs >= this._stepMs) {
          this._accMs -= this._stepMs;
          this._tick(this._stepMs / 1000);
          if (this._result) break;
        }
      }

      this._drawHud();

      if (this._result) this._done = true;
    }

    _tick(dtSec) {
      const coef = this._speedCoef;

      const aCrit = Math.max(0.03, Math.min(0.25, 0.03 + this._aLuk * 0.001));
      const eCrit = Math.max(0.03, Math.min(0.25, 0.03 + this._eLuk * 0.001));
      const aMul = (Math.random() < aCrit) ? 1.6 : 1.0;
      const eMul = (Math.random() < eCrit) ? 1.6 : 1.0;

      const aBase = Math.max(1, this._aAtk - this._eDef * 0.35);
      const eBase = Math.max(1, this._eAtk - this._aDef * 0.35);

      this._eHp -= aBase * aMul * coef * 60 * dtSec;
      this._aHp -= eBase * eMul * coef * 60 * dtSec;

      if (this._eHp <= 0 && this._aHp > 0) this._result = 'win';
      else if (this._aHp <= 0 && this._eHp > 0) this._result = 'lose';
      else if (this._aHp <= 0 && this._eHp <= 0) this._result = 'lose';
    }

    _drawHud() {
      const b = this._hud.bitmap;
      b.clear();

      const margin = 18;
      const barW = Graphics.width - margin * 2;
      const barH = 72;

      const aRate = this._aMax > 0 ? (this._aHp / this._aMax) : 0;
      b.fillRect(margin, margin, barW, barH, 'rgba(0,0,0,0.6)');
      b.fillRect(margin, margin, Math.floor(barW * Math.max(0, Math.min(1, aRate))), barH, 'rgba(80,200,120,0.9)');
      b.fontSize = 44;
      const pname = ($gameParty.leader && $gameParty.leader()) ? $gameParty.leader().name() : 'モグリン';
      b.drawText(`${pname}  HP ${Math.max(0, Math.floor(this._aHp))}/${this._aMax}`, margin, margin - 6, barW, barH + 12, 'center');

      const eRate = this._eMax > 0 ? (this._eHp / this._eMax) : 0;
      const y = Graphics.height - margin - barH;
      b.fillRect(margin, y, barW, barH, 'rgba(0,0,0,0.6)');
      b.fillRect(margin, y, Math.floor(barW * Math.max(0, Math.min(1, eRate))), barH, 'rgba(220,80,80,0.9)');
      b.fontSize = 40;
      b.drawText(`${this._eName}  HP ${Math.max(0, Math.floor(this._eHp))}/${this._eMax}`, margin, y - 6, barW, barH + 12, 'center');
    }

    result() { return this._result; }

    destroy() {
      this._resetZoom();
      const rm = (spr) => { try { spr && spr.parent && spr.parent.removeChild(spr); } catch (_) {} };
      rm(this._hud); rm(this._faceP); rm(this._faceE); rm(this._panelP); rm(this._panelE);
try { this._hud.bitmap.destroy(); } catch (_) {}
      try { this._panelP && this._panelP.bitmap && this._panelP.bitmap.destroy(); } catch (_) {}
      try { this._panelE && this._panelE.bitmap && this._panelE.bitmap.destroy(); } catch (_) {}
      this._scene = null;
    }
  }

  function startReception() {
    const s = state();
    resetAll();
    s.phase = 'reception';
    lock(true);

    if ($gameMessage.isBusy()) return;

    $gameMessage.setFaceImage(CFG.faceSeven, 0);
    $gameMessage.setBackground(0);
    $gameMessage.setPositionType(2);
    showSpeaker('セブン');
    $gameMessage.add('まさかちびっこが決勝とは。マキシゴーはさすがに');
    $gameMessage.add('負けたりせんやろうがな。決勝に挑戦するんか？');

    $gameMessage.setChoices(['もちろん', 'しない'], 0, -1);
    $gameMessage.setChoiceCallback((n) => {
      s.afterMessage = () => {
        if (n === 1) {
          enqueue('セブン', CFG.faceSeven, 0, 'なんや冷やかしかいな。\n肝まで小さいとは笑かすわ。\nシッシッ。');
          s.afterMessage = () => { s.phase = 'idle'; lock(false); };
        } else {
          enqueue('セブン', CFG.faceSeven, 0, '決勝戦もステージは同じや。\n勝ったほうが四天王やで！');
          s.afterMessage = () => transferToVenue();
        }
      };
    });
  }

  function transferToVenue() {
    const s = state();
    s.phase = 'transfer_to_venue';
    lock(true);

    s.runOnMapStart = () => {
      const zs = Math.max(1.0, Math.min(3.0, Number(CFG.zoomScale || 1.8)));
      if ($gameScreen && $gameScreen.setZoom) {
        const fx = $gamePlayer.x + (CFG.cameraOffsetX || 0);
        const fy = $gamePlayer.y + (CFG.cameraOffsetY || 0);
        $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), zs);
      }
      $gamePlayer.setDirection(CFG.venueDir);

      enqueue(CFG.enemy.name, CFG.faceEnemyTalk, 0, '四天王になれると本気で思っているの？\nおめでたいやつ。現実を教えてあげる…\nあたしとあんたの差ってやつをね！');
      enqueue('レフェリーモンキー', CFG.faceMonkey, 0, 'ウッキー…');
      enqueue('レフェリーモンキー', CFG.faceMonkey, 0, 'ウッキー！！');

      s.afterMessage = () => {
        s.battle = new HPRaceBattle(SceneManager._scene, CFG.zoomScale);
        s.phase = 'battle_running';
        s.battleHandled = false;
    s.inputBlock = 0;
    s.pendingBattleResult = null;
    s.resultShown = false;
    if (s.overlay) { s.overlay.destroy?.(); s.overlay = null; }
      };
    };

    $gamePlayer.reserveTransfer(CFG.venueMapId, CFG.venueX, CFG.venueY, CFG.venueDir, 0);
  }

  
  function handleBattleEnd() {
    const s = state();
    if (!s.battle) return;
    const res = s.battle.result();
    if (!res) return;
    if (s.battleHandled) return;

    s.battleHandled = true;
    s.pendingBattleResult = res;
    s.resultShown = false;

    const scene = SceneManager._scene;
    s.overlay = s.overlay || new MFOverlay(scene);
    s.overlay.showCenter(res === 'win' ? '勝利！！' : '敗北…');
    blockInput(12);
    s.phase = (res === 'win') ? 'victory_center_wait' : 'defeat_center_wait';
  }

  function loseReturn() {
    const s = state();
    s.phase = 'lose_fadeout';
    lock(true);
    if ($gameScreen && $gameScreen.startFadeOut) $gameScreen.startFadeOut(20);
    s.waitFrames = 20;
  }

  function winReturnReward() {
    const s = state();
    s.phase = 'win_return';
    lock(true);

    // 進行更新：決勝突破
    setProgress(4);

    // 優勝スイッチON（イベントページ移行用）
    if (WIN_SWITCH_ID > 0) $gameSwitches.setValue(WIN_SWITCH_ID, true);

    $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, CFG.returnDir, 0);
    s.runOnMapStart = () => {
      if ($gameScreen && $gameScreen.setZoom) $gameScreen.setZoom(0, 0, 1.0);

      enqueue('セブン', CFG.faceSeven, 0,
        'ほんまに優勝しよるとは。今日からモグリンも\nこのセブン様と同じ四天王や。ちょっとの間だけな…\nほれ、賞品のメロン1000個や。');

      s.afterMessage = () => {
        const item = $dataItems[CFG.rewardItemId];
        if (item) $gameParty.gainItem(item, 1);

        enqueueNoFace('はやさのメロンを1個手に入れた');

        s.afterMessage = () => {
          const af = actorFace();

          enqueue('モグリン', af.fn, af.fi, 'もうおどろかないぞ。');

          enqueue('セブン', CFG.faceSeven, 0,
            '一人で食べるのは大変な量やと思ってな。\nがんばって減らしといたった。新人四天王に\nこの優しさは感動ものやで。ギャハハ！');

          enqueue('セブン', CFG.faceSeven, 0,
            'そうや、四天王になったなら魔王スタジアムの\n魔王族会議にも近いうちに呼ばれるで。\nそれまで自由やな。何か質問はあるかね新人クン？');

          enqueue('モグリン', af.fn, af.fi,
            'そうだ、四天王になると『きわみのかじつ』を\n食べられるんだよね？');

          enqueue('セブン', CFG.faceSeven, 0,
            'きわみのかじつ…？\n…ああ、そんなんいくらでも食べられるで。\n魔王スタジアムでならな…');

          enqueue('モグリン', af.fn, af.fi,
            'わーい、ミミズよりおいしいたべもの楽しみ！\nパルパルも一緒に食べよう。');

          enqueue('パルパル', CFG.facePalpal, 0,
            'え、ぼくも行っていいの？\nぼくは決勝でソン老師に負けちゃったけど。');

          enqueue('モグリン', af.fn, af.fi, 'きっと一緒に食べたほうがおいしいよ。');

          enqueue('パルパル', CFG.facePalpal, 0,
            'モグリン…なんて優しいんだ…ありがとう！\nじゃあいったん村長さんに報告しにいこうか！');

          enqueue('モグリン', af.fn, af.fi, 'うん！');

          s.afterMessage = () => { s.phase = 'idle'; lock(false); };
        };
      };
    };
  }

  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    const s = state();
    if (typeof s.runOnMapStart === 'function') {
      const fn = s.runOnMapStart;
      s.runOnMapStart = null;
      try { fn(); } catch (e) { console.error(e); resetAll(); }
    }
  };

  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);

    const s = state();
    s.inputBlock = Math.max(0, (s.inputBlock || 0) - 1);

    pumpQueue();

    if (s.battle) {
      s.battle.update();
      handleBattleEnd();
    }

    // Result overlays (勝利！！ / 敗北…) : tap to proceed
    if (s.phase === 'victory_center_wait') {
      if (canAcceptTap() && isTapOk()) {
        try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
        s.overlay && s.overlay.hide();

        // tear down battle view
        if (s.battle) { s.battle.destroy(); s.battle = null; }

        // Continue win flow (original Final v2)
        enqueue(CFG.enemy.name, CFG.faceEnemyTalk, 0,
          'やだ…このあたしが負けるなんて…\nあんた強いじゃない。今日からあんたが\n四天王の一人よ。むね肉を張りなさい。');
        const af = actorFace();
        enqueue('モグリン', af.fn, af.fi, '可食部位で言わないでほしいな。');

        s.afterMessage = () => {
          enqueueNoFace('優勝して四天王になった！');
          s.afterMessage = () => winReturnReward();
        };

        s.phase = 'after_victory';
        lock(true);
      }
    }

    if (s.phase === 'defeat_center_wait') {
      if (canAcceptTap() && isTapOk()) {
        try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
        s.overlay && s.overlay.hide();

        // tear down battle view
        if (s.battle) { s.battle.destroy(); s.battle = null; }

        // Continue lose flow (original Final v2)
        loseReturn();
      }
    }


    if (s.phase === 'lose_fadeout') {
      s.waitFrames = Math.max(0, (s.waitFrames || 0) - 1);
      if (s.waitFrames <= 0) {
        s.phase = 'lose_return';
        $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, CFG.returnDir, 0);
        s.runOnMapStart = () => {
          if ($gameScreen && $gameScreen.setZoom) $gameScreen.setZoom(0, 0, 1.0);
          if ($gameScreen && $gameScreen.startFadeIn) $gameScreen.startFadeIn(20);
          enqueueNoFace('負けた気がしたけど気のせいだった');
          s.afterMessage = () => { s.phase = 'idle'; lock(false); };
        };
      }
    }
  };

  const _Game_Player_canMove = Game_Player.prototype.canMove;
  Game_Player.prototype.canMove = function() {
    if (this._mfLocked) return false;
    return _Game_Player_canMove.call(this);
  };

  const _Scene_Map_isMenuEnabled = Scene_Map.prototype.isMenuEnabled;
  Scene_Map.prototype.isMenuEnabled = function() {
    const s = state();
    if (s.phase !== 'idle' || s.battle) return false;
    return _Scene_Map_isMenuEnabled.call(this);
  };

  const _Scene_Map_updateCallMenu = Scene_Map.prototype.updateCallMenu;
  Scene_Map.prototype.updateCallMenu = function() {
    const s = state();
    if (s.phase !== 'idle' || s.battle) return;
    _Scene_Map_updateCallMenu.call(this);
  };

  PluginManager.registerCommand(PLUGIN_NAME, 'StartReceptionFinal', function() {
    if (progress() !== 3) return;
    startReception();
  });

})();