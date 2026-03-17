/*:
 * @target MZ
 * @plugindesc 特別版HPレース（怪物祭HPレース“完全版”抜粋）v1.1（マップ上で完結／既存戦闘に干渉しない／イベントから起動）
 * @author ChatGPT
 *
 * @help
 * ■目的
 * - ユーザー既存プロジェクト内で使っている「怪物祭R1専用HPレース v15系」の
 *   “中身の詰まった戦闘（HPレース）部分”だけを抜き出して、イベントページから差し込める
 *   “特別版HPレース”として使えるようにしたプラグインです。
 *
 * - 会話/転送/報酬などのストーリー進行は一切含みません（イベント側で作る前提）。
 * - 新規シーン push は使わず Scene_Map 上で描画するので、ブラックアウト/フリーズ回避。
 * - 実行中はプレイヤー移動・メニューを禁止（壊れ防止）。
 *
 * ■画像
 * - 本プラグインは img/faces/ 配下の「単体PNG（例: 230x230推奨）」をそのまま表示します。
 *   例：enemyFaceBattle = "1kaisenbattle" → img/faces/1kaisenbattle.png
 *   例：playerFaceBattle = "mogurinbattleface" → img/faces/mogurinbattleface.png
 *
 * ■使い方
 * イベントコマンド「プラグインコマンド」→「特別版HPレース開始」
 * 勝利/敗北は指定スイッチをONにして返します（以降の分岐はイベント側で）。
 *
 * ■注意
 * - 既存HPレース/他プラグインへの干渉を避けるため、名前空間はこのプラグイン内に閉じています。
 * - もし別の特別版を複数同時に走らせたい場合は、同時起動は非対応です（1つずつ）。
 *
 * @command StartSpecialHPRace
 * @text 特別版HPレース開始
 * @desc マップ上でHPレース戦闘を開始し、勝敗スイッチをONにして終了します。
 *
 * @arg zoomScale
 * @text ズーム倍率
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 3.00
 * @default 1.80
 *
 * @arg cameraOffsetX
 * @text カメラ補正X(マス)
 * @type number
 * @decimals 0
 * @default 2
 *
 * @arg cameraOffsetY
 * @text カメラ補正Y(マス)
 * @type number
 * @decimals 0
 * @default -2
 *
 * @arg playerName
 * @text プレイヤー表示名
 * @type string
 * @default
 * @desc 空ならパーティ先頭アクター名（なければ「モグリン」）
 *
 * @arg playerFaceBattle
 * @text プレイヤー画像（バトル用）
 * @type string
 * @default
 * @desc img/faces/ のファイル名（拡張子不要）。空なら表示しない。
 *
 * @arg enemyName
 * @text 敵表示名
 * @type string
 * @default オオカミ男
 *
 * @arg enemyFaceBattle
 * @text 敵画像（バトル用）
 * @type string
 * @default
 * @desc img/faces/ のファイル名（拡張子不要）。空なら表示しない。
 *
 * @arg enemyHp
 * @text 敵 最大HP
 * @type number
 * @min 1
 * @default 200
 *
 * @arg enemyAtk
 * @text 敵 攻撃
 * @type number
 * @min 0
 * @default 30
 *
 * @arg enemyDef
 * @text 敵 防御
 * @type number
 * @min 0
 * @default 30
 *
 * @arg enemyLuk
 * @text 敵 運
 * @type number
 * @min 0
 * @default 30
 *
 * @arg victorySwitchId
 * @text 勝利スイッチID
 * @type switch
 * @default 0
 * @desc 0なら操作しない
 *
 * @arg defeatSwitchId
 * @text 敗北スイッチID
 * @type switch
 * @default 0
 * @desc 0なら操作しない
 *
 * @arg victoryText
 * @text 勝利表示テキスト
 * @type string
 * @default 勝利！！
 *
 * @arg defeatText
 * @text 敗北表示テキスト
 * @type string
 * @default 敗北…
 */
(() => {
  'use strict';

  const PLUGIN_NAME = (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) || 'SpecialHPRace_Full_v1_1_align230';

  // -----------------------
  // Internal state (one at a time)
  // -----------------------
  function st() {
    return ($gameTemp._specialHPRace = $gameTemp._specialHPRace || {
      running: false,
      inputBlock: 0,
      overlay: null,
      battle: null,
      victorySwitchId: 0,
      defeatSwitchId: 0,
      victoryText: '勝利！！',
      defeatText: '敗北…',
    });
  }

  function blockInput(frames = 10) {
    const t = st();
    t.inputBlock = Math.max(t.inputBlock || 0, Number(frames || 0));
  }
  function canAcceptTap() {
    return (st().inputBlock || 0) <= 0;
  }
  function isTapOk() {
    return Input.isTriggered('ok') || TouchInput.isTriggered() || TouchInput.isReleased();
  }

  function setLock(on) {
    if (!$gamePlayer) return;
    $gamePlayer._specialHPRaceLocked = !!on;
    if (on && $gameTemp?.clearDestination) $gameTemp.clearDestination();
  }
  function isLocked() {
    const t = st();
    return !!t.running;
  }

  // -----------------------
  // Helpers
  // -----------------------
  function tileCenterX(x) { return (x + 0.5) * $gameMap.tileWidth(); }
  function tileCenterY(y) { return (y + 0.5) * $gameMap.tileHeight(); }

  function applyZoom(scale, offsetX, offsetY) {
    const s = Math.max(1.0, Math.min(3.0, Number(scale || 1.0)));
    if ($gameScreen?.setZoom) {
      const fx = ($gamePlayer?.x ?? 0) + Number(offsetX || 0);
      const fy = ($gamePlayer?.y ?? 0) + Number(offsetY || 0);
      $gameScreen.setZoom(tileCenterX(fx), tileCenterY(fy), s);
    }
  }
  function resetZoom() {
    if ($gameScreen?.setZoom) $gameScreen.setZoom(0, 0, 1.0);
  }

  function setSwitch(id, on) {
    const n = Number(id || 0);
    if (n > 0 && $gameSwitches) $gameSwitches.setValue(n, !!on);
  }

  // -----------------------
  // Overlay
  // -----------------------
  class SpecialOverlay extends Sprite {
    constructor() {
      super(new Bitmap(1, 1));
      this.bitmap = new Bitmap(Math.min(520, Graphics.width - 80), 86);
      this.z = 9999;
      this.visible = false;
      this.x = Math.floor((Graphics.width - this.bitmap.width) / 2);
      this.y = Math.floor((Graphics.height - this.bitmap.height) / 2);
    }
    showCenter(text) {
      const w = this.bitmap.width;
      const h = this.bitmap.height;
      const b = this.bitmap;
      b.clear();
      b.fillRect(0, 0, w, h, 'rgba(0,0,0,0.85)');
      b.fillRect(0, 0, w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, h - 3, w, 3, 'rgba(255,255,255,0.25)');
      b.fillRect(0, 0, 3, h, 'rgba(255,255,255,0.25)');
      b.fillRect(w - 3, 0, 3, h, 'rgba(255,255,255,0.25)');
      b.fontSize = 40;
      b.textColor = '#ffffff';
      b.drawText(String(text || ''), 0, 0, w, h, 'center');
      this.visible = true;

      // prevent accidental double-tap close
      try { Input.clear?.(); TouchInput.clear?.(); } catch (_) {}
    }
    hide() {
      this.bitmap.clear();
      this.visible = false;
    }
    destroySelf() {
      try { this.parent?.removeChild(this); } catch (_) {}
      try { this.bitmap?.destroy?.(); } catch (_) {}
    }
  }

  function ensureOverlay(scene) {
    const t = st();
    const sc = scene || SceneManager._scene;
    if (!sc?.addChild) return null;
    if (!t.overlay) {
      t.overlay = new SpecialOverlay();
      sc.addChild(t.overlay);
    } else if (t.overlay.parent !== sc) {
      try { t.overlay.parent?.removeChild(t.overlay); } catch (_) {}
      sc.addChild(t.overlay);
    }
    // keep top
    try { sc.removeChild(t.overlay); sc.addChild(t.overlay); } catch (_) {}
    return t.overlay;
  }

  // -----------------------
  // Full HP Race Battle (extracted & reusable)
  // -----------------------
  class SpecialHPRaceBattle {
    constructor(scene, opts) {
      this._scene = scene;
      this._done = false;
      this._result = null; // 'win'|'lose'

      const a = $gameParty?.leader?.();
      this._actorMaxHp = Math.max(1, a ? a.mhp : 1);
      this._actorHp = this._actorMaxHp;
      this._actorAtk = a ? a.atk : 10;
      this._actorDef = a ? a.def : 10;
      this._actorLuk = a ? a.luk : 10;

      this._enemyName = String(opts.enemyName || '敵');
      this._enemyMaxHp = Math.max(1, Number(opts.enemyHp || 1));
      this._enemyHp = this._enemyMaxHp;
      this._enemyAtk = Number(opts.enemyAtk || 0);
      this._enemyDef = Number(opts.enemyDef || 0);
      this._enemyLuk = Number(opts.enemyLuk || 0);

      this._acc = 0;
      this._stepMs = 50;
      this._speedCoef = 0.08; // ※v15系のまま

      this._dim = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._dim.bitmap.fillRect(0, 0, Graphics.width, Graphics.height, 'rgba(0,0,0,0.5)');
      this._dim.z = 9996;
      scene.addChild(this._dim);

      this._hud = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._hud.z = 9998;
      scene.addChild(this._hud);

      // faces (optional)
      this._enemyFaceName = String(opts.enemyFaceBattle || '');
      this._playerFaceName = String(opts.playerFaceBattle || '');
      this._playerLabelOverride = String(opts.playerName || '');

      this._enemyBmp = null;
      this._playerBmp = null;
      this._faceE = new Sprite();
      this._faceE.z = 9998;
      scene.addChild(this._faceE);
      this._faceP = new Sprite();
      this._faceP.z = 9998;
      scene.addChild(this._faceP);
      this._faceReady = false;

      if (this._enemyFaceName) this._enemyBmp = ImageManager.loadBitmap('img/faces/', this._enemyFaceName);
      if (this._playerFaceName) this._playerBmp = ImageManager.loadBitmap('img/faces/', this._playerFaceName);
      this._faceE.visible = false;
      this._faceP.visible = false;

      applyZoom(opts.zoomScale, opts.cameraOffsetX, opts.cameraOffsetY);
      setLock(true);
      st().running = true;
    }

    _blitFacesIfReady() {
      if (this._faceReady) return;

      const target = 230;
      const eb = this._enemyBmp;
      const pb = this._playerBmp;

      // If both empty, just mark ready.
      if (!eb && !pb) { this._faceReady = true; return; }

      const eReady = !eb || eb.isReady();
      const pReady = !pb || pb.isReady();
      if (!eReady || !pReady) return;

      const y = Math.floor(Graphics.height / 2 - target / 2);

      const ensurePanels = () => {
        if (this._panelP && this._panelE) return;

        // Frame size must match face target size exactly
        const bw = target;
        const bh = target;

        const makePanel = () => {
          const s = new Sprite(new Bitmap(bw, bh));
          const b = s.bitmap;
          // subtle dark frame background (same size as face)
          b.fillRect(0, 0, bw, bh, 'rgba(0,0,0,0.15)');
          // 1px border to avoid shifting visuals
          b.fillRect(0, 0, bw, 2, 'rgba(255,255,255,0.25)');
          b.fillRect(0, bh - 2, bw, 2, 'rgba(255,255,255,0.25)');
          b.fillRect(0, 0, 2, bh, 'rgba(255,255,255,0.25)');
          b.fillRect(bw - 2, 0, 2, bh, 'rgba(255,255,255,0.25)');
          s.z = 9997;
          s.anchor.set(0, 0);
          return s;
        };

        this._panelP = makePanel();
        this._panelE = makePanel();
        this._scene.addChild(this._panelP);
        this._scene.addChild(this._panelE);
      };

      ensurePanels();

      // Player (left)
      this._panelP.x = 80;
      this._panelP.y = y;

      if (pb) {
        const fitP = target / Math.max(1, pb.width);
        this._faceP.anchor.set(0, 0);
        this._faceP.bitmap = pb;
        // Align top-left of face to frame exactly
        this._faceP.x = this._panelP.x;
        this._faceP.y = this._panelP.y;
        this._faceP.scale.x = fitP;
        this._faceP.scale.y = fitP;
        this._faceP.visible = true;
      }

      // Enemy (right)
      this._panelE.x = Graphics.width - target - 80;
      this._panelE.y = y;

      if (eb) {
        const fitE = target / Math.max(1, eb.width);
        this._faceE.anchor.set(0, 0);
        this._faceE.bitmap = eb;
        // Align top-left of face to frame exactly
        this._faceE.x = this._panelE.x;
        this._faceE.y = this._panelE.y;
        this._faceE.scale.x = fitE;
        this._faceE.scale.y = fitE;
        this._faceE.visible = true;
      }

      this._faceReady = true;
    }

    update() {
      if (this._done) return;
      this._blitFacesIfReady();

      const dt = (Graphics?.deltaTime && Graphics.deltaTime > 0) ? Graphics.deltaTime : (1/60);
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

      // v15系のクリティカル/計算を維持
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

      const pname = (this._playerLabelOverride && this._playerLabelOverride.trim())
        ? this._playerLabelOverride.trim()
        : (($gameParty?.leader?.() ? $gameParty.leader().name() : '') || 'モグリン');

      const aRate = this._actorMaxHp > 0 ? this._actorHp / this._actorMaxHp : 0;
      b.fillRect(margin, margin, barW, barH, 'rgba(0,0,0,0.6)');
      b.fillRect(margin, margin, Math.floor(barW * Math.max(0, Math.min(1, aRate))), barH, 'rgba(80,200,120,0.9)');
      b.fontSize = 44;
      b.textColor = '#ffffff';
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
      resetZoom();

      try { this._dim?.parent?.removeChild(this._dim); } catch (_) {}
      try { this._panelP?.parent?.removeChild(this._panelP); } catch (_) {}
      try { this._panelE?.parent?.removeChild(this._panelE); } catch (_) {}
      try { this._hud?.parent?.removeChild(this._hud); } catch (_) {}
      try { this._faceP?.parent?.removeChild(this._faceP); } catch (_) {}
      try { this._faceE?.parent?.removeChild(this._faceE); } catch (_) {}

      try { this._dim?.bitmap?.destroy?.(); } catch (_) {}
      try { this._panelP?.bitmap?.destroy?.(); } catch (_) {}
      try { this._panelE?.bitmap?.destroy?.(); } catch (_) {}
      try { this._hud?.bitmap?.destroy?.(); } catch (_) {}

      this._scene = null;
      this._dim = null;
      this._panelP = null;
      this._panelE = null;
      this._hud = null;
      this._faceP = null;
      this._faceE = null;
    }
  }

  function cleanupAll() {
    const t = st();
    try { t.overlay?.hide?.(); } catch (_) {}
    try { t.overlay?.destroySelf?.(); } catch (_) {}
    t.overlay = null;

    try { t.battle?.destroy?.(); } catch (_) {}
    t.battle = null;

    t.running = false;
    t.inputBlock = 0;
    setLock(false);
  }

  // -----------------------
  // Scene_Map hooks
  // -----------------------
  const _Scene_Map_update = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update.call(this);

    const t = st();
    t.inputBlock = Math.max(0, (t.inputBlock || 0) - 1);

    if (isLocked() && $gameTemp?.clearDestination) $gameTemp.clearDestination();

    if (t.battle) {
      t.battle.update();
      const res = t.battle.result();
      if (res) {
        // show result overlay once
        if (!t._resultShown) {
          t._resultShown = true;
          ensureOverlay(this);
          t.overlay.showCenter(res === 'win' ? t.victoryText : t.defeatText);
          blockInput(12);
        } else {
          // wait for tap to close
          if (canAcceptTap() && isTapOk()) {
            try { Input.clear?.(); TouchInput.clear?.(); } catch (_) {}
            t.overlay.hide();

            // set switches
            if (res === 'win') setSwitch(t.victorySwitchId, true);
            else setSwitch(t.defeatSwitchId, true);

            // end
            cleanupAll();
          }
        }
      }
    }
  };

  // movement lock
  const _Game_Player_canMove = Game_Player.prototype.canMove;
  Game_Player.prototype.canMove = function() {
    if (this._specialHPRaceLocked) return false;
    return _Game_Player_canMove.call(this);
  };

  // menu lock
  const _Scene_Map_isMenuEnabled = Scene_Map.prototype.isMenuEnabled;
  Scene_Map.prototype.isMenuEnabled = function() {
    if (isLocked()) return false;
    return _Scene_Map_isMenuEnabled.call(this);
  };
  const _Scene_Map_updateCallMenu = Scene_Map.prototype.updateCallMenu;
  Scene_Map.prototype.updateCallMenu = function() {
    if (isLocked()) return;
    _Scene_Map_updateCallMenu.call(this);
  };

  // -----------------------
  // Plugin command
  // -----------------------
  PluginManager.registerCommand(PLUGIN_NAME, 'StartSpecialHPRace', function(args) {
    const t = st();
    // already running -> ignore
    if (t.running || t.battle) return;

    // store switches/text
    t.victorySwitchId = Number(args.victorySwitchId || 0);
    t.defeatSwitchId = Number(args.defeatSwitchId || 0);
    t.victoryText = String(args.victoryText || '勝利！！');
    t.defeatText = String(args.defeatText || '敗北…');
    t._resultShown = false;

    const opts = {
      zoomScale: Number(args.zoomScale || 1.80),
      cameraOffsetX: Number(args.cameraOffsetX || 2),
      cameraOffsetY: Number(args.cameraOffsetY || -2),
      playerName: String(args.playerName || ''),
      playerFaceBattle: String(args.playerFaceBattle || ''),
      enemyName: String(args.enemyName || '敵'),
      enemyFaceBattle: String(args.enemyFaceBattle || ''),
      enemyHp: Number(args.enemyHp || 1),
      enemyAtk: Number(args.enemyAtk || 0),
      enemyDef: Number(args.enemyDef || 0),
      enemyLuk: Number(args.enemyLuk || 0),
    };

    // clear accidental tap, then start
    try { Input.clear?.(); TouchInput.clear?.(); } catch (_) {}
    setLock(true);
    t.running = true;
    ensureOverlay(SceneManager._scene);

    t.battle = new SpecialHPRaceBattle(SceneManager._scene, opts);
  });

})();
