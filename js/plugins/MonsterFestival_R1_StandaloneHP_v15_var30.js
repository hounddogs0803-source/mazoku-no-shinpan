/*:
 * @target MZ
 * @plugindesc 怪物祭（1回戦）専用HPレース v15.0（進行変数対応：#0030推奨）（既存HPレースに干渉しない／マップ上で完結／メニュー禁止）
 * @author ChatGPT
 *
 * @help
 * ■目的
 * - 既存のHPレース/戦闘システムには一切干渉せず、怪物祭（1回戦）だけで使う
 *   “専用HPレース”をマップ上の演出として実行します。
 * - 新規シーン push は使わない（ブラックアウト/フリーズ回避）。
 * - 進行中（会話/戦闘/演出中）はメニューを開けない（メニューでバトルが壊れる対策）。
 *
 * ■必要画像
 * - セブン 会話フェイス: img/faces/seven.face.png（通常の顔グラ方式）
 * - プレイヤー（モグリン）バトル用画像: img/faces/mogurinbattleface.png（230x230推奨）

 * - オオカミ男 会話フェイス: img/faces/1kaisenkaiwa.png
 * - オオカミ男 バトル用フェイス: img/faces/1kaisenbattle.png
 * - レフェリーモンキー 会話フェイス: img/faces/refereemonkey.face.png（※拡張子はプロジェクトに合わせて）
 *   ※MZは通常 .png です。ファイル名は「refereemonkey.face」をそのまま指定しています。
 *
 * ■固定仕様（ユーザー指定）
 * - 受付：マップ18 セブン(6,3)のイベントからプラグインコマンドを呼ぶ
 * - 1回戦会場マップID: 21
 * - 会場開始座標（主人公）: (6,9) / 右向き
 * - 戻り：マップ18 (6,5)
 * - 敵（オオカミ男）ステ: HP200 / ATK30 / DEF30 / LUK30
 * - メロン（いのちのメロン）アイテムID: 31
 * - 敗北時: 即マップ18へ戻し、中央に「負けた気がしたけど気のせいだった」（タップで閉じる）
 *
 * @command StartReceptionR1
 * @text 怪物祭：1回戦 受付開始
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
 */

(() => {
  'use strict';

  const PLUGIN_NAME = (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) || 'MonsterFestival_R1_StandaloneHP';


  // -------- Params --------
  const params = PluginManager.parameters(PLUGIN_NAME);
  const FESTIVAL_VAR_ID = Number(params.festivalVarId || 0);
  function setFestivalProgress(v) {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) $gameVariables.setValue(FESTIVAL_VAR_ID, Number(v || 0));
  }

  // -------- Fixed config (as requested) --------
  const CFG = {
    returnMapId: 18,
    returnX: 6,
    returnY: 5,

    venueMapId: 21,
    venueX: 6,
    venueY: 9,
    venueDir: 6, // right

    faceSeven: 'seven.face',
    faceMogu: 'mogu.face',

    // Map18: slightly zoomed-in (requested)
    returnZoomScale: 1.00,

    cameraOffsetX: 2,
    cameraOffsetY: -2,

    faceWolfTalk: '1kaisenkaiwa',
    faceWolfBattle: '1kaisenbattle',
    facePlayerBattle: 'mogurinbattleface',
    faceMonkeyTalk: 'refereemonkey.face',
    faceIndex: 0,

    melonItemId: 31,

    enemy: {
      name: 'オオカミ男',
      hp: 200,
      atk: 30,
      def: 30,
      luk: 30,
    },
  };

  // -------- Temp state --------
  function mf() {
    return ($gameTemp._mfR1 = $gameTemp._mfR1 || {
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
      pendingCenterText: null,
      pendingCenterPhase: null,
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
    t.pendingCenterText = null;
    t.pendingCenterPhase = null;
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
    // Touch UI can behave differently per device; allow both trigger and release.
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

  // -------- Overlay (center text) --------
  class MFOverlay {
    constructor(scene) {
      this._scene = scene;
      // Small centered opaque window so text doesn't feel "floating".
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
      // Opaque background + subtle border
      b.fillRect(0, 0, this._w, this._h, 'rgba(0,0,0,0.85)');
      b.fillRect(0, 0, this._w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, this._h - 3, this._w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, 0, 3, this._h, 'rgba(255,255,255,0.25)');
      b.fillRect(this._w - 3, 0, 3, this._h, 'rgba(255,255,255,0.25)');

      b.fontSize = 40;
      b.textColor = '#ffffff';
      b.drawText(text, 0, 0, this._w, this._h, 'center');
      this._sprite.visible = true;

      // Prevent the same tap that closed the previous message from immediately closing this overlay.
      try {
        if (Input && Input.clear) Input.clear();
        if (TouchInput && TouchInput.clear) TouchInput.clear();
      } catch (_) {}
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
  
  // Ensure overlay exists on current Scene_Map and is on top.
  function ensureOverlay(scene) {
    const t = mf();
    const sc = scene || SceneManager._scene;
    if (!sc || !sc.addChild) return null;
    if (!t._overlay || t._overlay._destroyed) {
      t._overlay = new MFOverlay();
      t._overlay._destroyed = false;
      t._overlay.z = 9999;
      sc.addChild(t._overlay);
    } else if (t._overlay.parent !== sc) {
      try { t._overlay.parent && t._overlay.parent.removeChild(t._overlay); } catch (e) {}
      t._overlay.z = 9999;
      sc.addChild(t._overlay);
    }
    // keep it top-most
    if (t._overlay.parent === sc) {
      sc.removeChild(t._overlay);
      sc.addChild(t._overlay);
    }
    return t._overlay;
  }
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
      this._speedCoef = 0.08;

      this._hud = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._hud.z = 9998;
      scene.addChild(this._hud);

      this._face = new Sprite();
      this._face.z = 9998;
      scene.addChild(this._face);
      this._faceReady = false;

      this._faceP = new Sprite();
      this._faceP.z = 9998;
      scene.addChild(this._faceP);

      this._applyZoom(zoomScale);
      this._loadBattleFace();

      // lock player + menu (keep lock while battle)
      setMfLock(true);
      mf().phase = 'battle_running';
      mf().battleHandled = false;
    }

    _applyZoom(scale) {
      const s = Math.max(1.0, Math.min(3.0, Number(scale || 1.6)));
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
      // Battle images are single 230x230 PNGs in img/faces (not MZ face sheets).
      this._enemyBmp = ImageManager.loadBitmap('img/faces/', CFG.faceWolfBattle);
      this._playerBmp = ImageManager.loadBitmap('img/faces/', CFG.facePlayerBattle);
      this._face.bitmap = this._enemyBmp;
      this._face.visible = false;

      this._faceP.bitmap = this._playerBmp;
      this._faceP.visible = false;
    }

    _blitFaceIfReady() {
      if (this._faceReady) return;
      const eb = this._enemyBmp;
      const pb = this._playerBmp;
      if (!eb || !pb || !eb.isReady() || !pb.isReady()) return;

      const target = 230;
      const fitScaleE = target / Math.max(1, eb.width);
      const fitScaleP = target / Math.max(1, pb.width);

      // Panels behind images (to reduce "background showing" cheap look)
      if (!this._panelE) {
        const bw = target;
        const bh = target;
        const makePanel = () => {
          const s = new Sprite(new Bitmap(bw, bh));
          const b = s.bitmap;
          b.clear();
          // simple border
          b.fillRect(0, 0, bw, 3, 'rgba(255,255,255,0.25)');
          b.fillRect(0, bh-3, bw, 3, 'rgba(255,255,255,0.25)');
          b.fillRect(0, 0, 3, bh, 'rgba(255,255,255,0.25)');
          b.fillRect(bw-3, 0, 3, bh, 'rgba(255,255,255,0.25)');
          s.z = 9997;
          return s;
        };
        this._panelP = makePanel();
        this._panelE = makePanel();
        this._scene.addChild(this._panelP);
        this._scene.addChild(this._panelE);
      }

      const y = Math.floor(Graphics.height / 2 - target / 2);
      // Anchor & positioning policy:
      // - Panels are exactly 230x230 (same as battle images).
      // - Panel top-left and image top-left are identical to avoid any visible "offset".
      // - All sprites use top-left origin (anchor 0,0).
      this._panelP.anchor?.set?.(0, 0);
      this._panelE.anchor?.set?.(0, 0);
      this._faceP.anchor?.set?.(0, 0);
      this._face.anchor?.set?.(0, 0);

      // Player (left)
      const px = 50;
      this._panelP.x = px;
      this._panelP.y = y;
      this._faceP.x = px;
      this._faceP.y = y;
      this._faceP.scale.x = fitScaleP;
      this._faceP.scale.y = fitScaleP;
      this._faceP.visible = true;

      // Enemy (right)
      const ex = Graphics.width - target - 50;
      this._panelE.x = ex;
      this._panelE.y = y;
      this._face.x = ex;
      this._face.y = y;
      this._face.scale.x = fitScaleE;
      this._face.scale.y = fitScaleE;
      this._face.visible = true;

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

      if (this._result) {
        // Stop immediately; controller decides when to destroy/reset zoom.
        this._done = true;
      }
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
      // 4x thicker than before for readability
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
      // lock is managed by global flow
      this._resetZoom();
      if (this._panelP && this._panelP.parent) this._panelP.parent.removeChild(this._panelP);
      if (this._panelE && this._panelE.parent) this._panelE.parent.removeChild(this._panelE);
      if (this._hud && this._hud.parent) this._hud.parent.removeChild(this._hud);
      if (this._faceP && this._faceP.parent) this._faceP.parent.removeChild(this._faceP);
      if (this._face && this._face.parent) this._face.parent.removeChild(this._face);
      this._panelP?.bitmap?.destroy?.();
      this._panelE?.bitmap?.destroy?.();
      this._hud?.bitmap?.destroy?.();
      // Do NOT destroy shared ImageManager bitmaps; only sprite bitmaps created manually (none here)
      this._hud = null;
      this._panelP = null;
      this._panelE = null;
      this._faceP = null;
      this._face = null;
      this._scene = null;
    }
  }

  // -------- Flow --------
  function startReception(zoomScale) {
    const t = mf();
    resetAll();
    t.zoomScale = Number(zoomScale || 1.80);
    t.phase = 'reception';
    setMfLock(true);

    // Keep the initial text visible while the choice window is open.
    if (!$gameMessage.isBusy()) {
      $gameMessage.setFaceImage(CFG.faceSeven, 0);
      $gameMessage.setBackground(0);
      $gameMessage.setPositionType(2);
      showSpeaker('セブン');
      $gameMessage.add('怪物祭の受付はここや。');
      $gameMessage.add('なんやちっこいの。');
      $gameMessage.add('お前も参加するんか？');
      $gameMessage.setChoices(['もちろん', 'しない'], 0, -1);
      $gameMessage.setChoiceCallback((n) => {
        const tt = mf();
        tt.afterMessage = () => {
          if (n === 1) {
            enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
              text: 'なんや冷やかしかいな。\n肝まで小さいとは笑かすわ。\nシッシッ。' });
            tt.afterMessage = () => {
              setFestivalProgress(1);
              tt.phase = 'idle';
              setMfLock(false);
            };
          } else {
            enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
              text: '身のほど知らずとはこのことやな！\nええで。会場は1回戦からここ\n魔王スタジアムや。' });
            tt.phase = 'accept';
            tt.afterMessage = () => transferToVenue();
          }
        };
      });
    } else {
      enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
        text: '怪物祭の受付はここや。\nなんやちっこいの。\nお前も参加するんか？' });
      t.afterMessage = () => startReception(zoomScale);
    }
  }

  function transferToVenue() {
    const t = mf();
    t.phase = 'transfer_to_venue';
    setMfLock(true);

    t.runOnMapStart = () => {
      const tt = mf();
      // face right
      $gamePlayer.setDirection(CFG.venueDir);

      // Zoom the venue camera during the pre-battle talk (requested 1.8x).
      const zs = Math.max(1.0, Math.min(3.0, Number(tt.zoomScale || 1.8)));
      if ($gameScreen && $gameScreen.setZoom) {
        const fx = $gamePlayer.x + (CFG.cameraOffsetX||0);
        const fy = $gamePlayer.y + (CFG.cameraOffsetY||0);
        $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), zs);
      }

      // venue dialogues split
      enqueueText({ speaker: CFG.enemy.name, faceName: CFG.faceWolfTalk, faceIndex: 0,
        text: '1回戦がこんなザコとは\nついてるぜ。' });
      enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
        text: 'ウッキー…' });
      enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
        text: 'ウッキー！！' });

      // after last message closes -> battle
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

    // Handle battle end only once (avoid resetting inputBlock every frame)
    if (t.battleHandled) return;
    t.battleHandled = true;

    const scene = SceneManager._scene;
    t.overlay = t.overlay || new MFOverlay(scene);

    if (res === 'win') {
      // Show "勝利！！" immediately ON the battle screen.
      t.overlay.showCenter('勝利！！');
      blockInput(12);
      t.phase = 'victory_center_wait';
      t.afterVictory = () => {
        // Now tear down the battle view.
        if (t.battle) {
          t.battle.destroy();
          t.battle = null;
        }
        enqueueText({ speaker: CFG.enemy.name, faceName: CFG.faceWolfTalk, faceIndex: 0,
          text: 'ぐっ…今日は調子が悪かっただけだ。' });
        enqueueText({ speaker: 'レフェリーモンキー', faceName: CFG.faceMonkeyTalk, faceIndex: 0,
          text: 'ウッキー！' });
        t.afterMessage = () => {
          enqueueNoFace('1回戦を突破した！');
          t.afterMessage = () => {
            doWinReturnReward();
          };
        };
      };
    } else {
      // Show defeat overlay on the battle screen first.
      t.overlay.showCenter('敗北…');
      blockInput(12);
      t.phase = 'defeat_center_wait';
    }
  }

  function doWinReturnReward() {
    const t = mf();
    t.phase = 'win_return';
    setMfLock(true);
    // return facing UP (requested)
    $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, 8, 0);

    t.runOnMapStart = () => {
      const tt = mf();
      // Map18 zoom a bit (requested)
      if ($gameScreen && $gameScreen.setZoom) {
        $gameScreen.setZoom(0, 0, 1.0);
      }

      enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
        text: 'やるやんけお前。ほれ、\n賞品のメロン100個や。' });

      tt.afterMessage = () => {
          const item = $dataItems[CFG.melonItemId];
          if (item) $gameParty.gainItem(item, 1);
          enqueueNoFace('いのちのメロンを1個手に入れた');
          tt.afterMessage = () => {
            (() => {
          const a = $gameParty.leader && $gameParty.leader();
          const fn = a && a.faceName ? a.faceName() : '';
          const fi = a && a.faceIndex ? a.faceIndex() : 0;
          enqueueText({ speaker: 'モグリン', faceName: fn, faceIndex: fi,
            text: 'あれ、1個しかもらってないよ？' });
        })();
            enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
              text: 'お前みたいなちびっこには持ちきれんと\n思ってな。代わりに食べといたったわ。\n持ちやすくなったやろ？ギャハハ！' });
            tt.afterMessage = () => {
              setFestivalProgress(1);
              tt.phase = 'idle';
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

    // If we have a pending "center message" to show after a transfer, show it now.
    if (t.pendingCenterText) {
      ensureOverlay();
      t.overlay.showCenter(t.pendingCenterText);
      setMfLock(true);
      blockInput(12);
      if (t.pendingCenterPhase) t.phase = t.pendingCenterPhase;
      t.pendingCenterText = null;
      t.pendingCenterPhase = null;
    }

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

    // Debounce taps between phases (prevents instant closing right after map transfer).
    t.inputBlock = Math.max(0, (t.inputBlock || 0) - 1);

    // While locked, prevent tap-to-move destination from being set/kept.
    if (isMfLocked() && $gameTemp && $gameTemp.clearDestination) {
      $gameTemp.clearDestination();
    }

    pumpMessageQueue();

    if (t.battle) {
      t.battle.update();
      onBattleEndIfAny();
    }

    if (t.phase === 'victory_center_wait') {
      if (canAcceptTap() && isTapOk()) {
        try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
        t.overlay.hide();
        t.phase = 'victory_after';
        const fn = t.afterVictory;
        t.afterVictory = null;
        if (typeof fn === 'function') fn();
      }
    }

    
    if (t.phase === 'defeat_center_wait') {
      // Tap on "敗北…" => end battle, fade out, then return to map18 and show the message there.
      if (canAcceptTap() && isTapOk()) {
        try { if (Input && Input.clear) Input.clear(); if (TouchInput && TouchInput.clear) TouchInput.clear(); } catch (_) {}
        t.overlay.hide();
        if (t.battle) {
          t.battle.destroy();
          t.battle = null;
        }
        if ($gameScreen && $gameScreen.startFadeOut) $gameScreen.startFadeOut(20);
        t.waitFrames = 20;
        t.phase = 'defeat_fadeout_wait';
      }
    }

    if (t.phase === 'defeat_fadeout_wait') {
      t.waitFrames = Math.max(0, (t.waitFrames || 0) - 1);
      if (t.waitFrames <= 0) {
        t.phase = 'lose_returning';
        // return facing UP (requested)
        $gamePlayer.reserveTransfer(CFG.returnMapId, CFG.returnX, CFG.returnY, 8, 0);

        t.runOnMapStart = () => {
          // Map18 zoom (requested)
          if ($gameScreen && $gameScreen.setZoom) {
        $gameScreen.setZoom(0, 0, 1.0);
      }
          if ($gameScreen && $gameScreen.startFadeIn) $gameScreen.startFadeIn(20);

          enqueueNoFace('負けた気がしたけど気のせいだった');
          t.afterMessage = () => {
            t.phase = 'idle';
            setMfLock(false);
          };
        };
      }
    }

if (t.phase === 'postwin_breakthrough_wait') {
      if (canAcceptTap() && isTapOk()) {
        t.overlay.hide();
        t.phase = 'win_returning';
        doWinReturnReward();
      }
    }

    if (t.phase === 'win_map18_breakthrough_wait') {
      // Tap on "1回戦を突破した！" => show melon obtained, then proceed
      if (canAcceptTap() && isTapOk()) {
        t.overlay.hide();
        const item = $dataItems[CFG.melonItemId];
        if (item) $gameParty.gainItem(item, 1);
        t.overlay.showCenter('いのちのメロンを1個手に入れた');
        blockInput(12);
        t.phase = 'reward_center_wait';
      }
    }

    if (t.phase === 'reward_center_wait') {
      if (canAcceptTap() && isTapOk()) {
        t.overlay.hide();
        t.phase = 'reward_messages';
        enqueueText({ speaker: 'モグリン', faceName: CFG.faceMogu, faceIndex: 0,
          text: 'あれ、1個しかもらってないよ？' });
        enqueueText({ speaker: 'セブン', faceName: CFG.faceSeven, faceIndex: 0,
          text: 'お前みたいなちびっこには持ちきれんと\n思ってな。代わりに食べといたったわ。\n持ちやすくなったやろ？ギャハハ！' });
        t.afterMessage = () => {
          t.phase = 'idle';
          setMfLock(false);
        };
      }
    }

    if (t.phase === 'lose_center_wait') {
      if (canAcceptTap() && isTapOk()) {
        t.overlay.hide();
        t.phase = 'idle';
        setMfLock(false);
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

  // Also hard-block menu call while locked (touch menu button safety)
  const _Scene_Map_updateCallMenu = Scene_Map.prototype.updateCallMenu;
  Scene_Map.prototype.updateCallMenu = function() {
    if (isMfLocked()) return;
    _Scene_Map_updateCallMenu.call(this);
  };

  // -------- Plugin Command --------
  const _MF_PLUGIN_ALIASES = [PLUGIN_NAME, 'MonsterFestival_R1_StandaloneHP_v5', 'MonsterFestival_R1_StandaloneHP_v6', 'MonsterFestival_R1_StandaloneHP_v7', 'MonsterFestival_R1_StandaloneHP_v8', 'MonsterFestival_R1_StandaloneHP_v9', 'MonsterFestival_R1_StandaloneHP_v10', 'MonsterFestival_R1_StandaloneHP_v10_fix', 'MonsterFestival_R1_StandaloneHP_v11'];
  for (const _pn of _MF_PLUGIN_ALIASES) PluginManager.registerCommand(_pn, 'StartReceptionR1', function(args) {
    const zoomScale = Number(args.zoomScale || 1.60);
    startReception(zoomScale);
  });

})();
