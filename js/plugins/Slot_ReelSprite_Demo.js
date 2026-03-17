/*:
 * @target MZ
 * @plugindesc Slot Reel Sprite Minimal Demo (3 reels spin/stop) - no assets required
 * @author
 *
 * @param FontSize
 * @text フォントサイズ
 * @type number
 * @default 28
 *
 * @param ReelWidth
 * @text リール幅
 * @type number
 * @default 140
 *
 * @param ReelHeight
 * @text リール高さ（見える窓）
 * @type number
 * @default 210
 *
 * @param SymbolHeight
 * @text シンボル高さ
 * @type number
 * @default 70
 *
 * @command OpenReelDemo
 * @text リールデモを開く
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "Slot_ReelSprite_Min";
  const p = PluginManager.parameters(PLUGIN_NAME);

  const FONT_SIZE = Number(p.FontSize || 28);
  const REEL_W = Number(p.ReelWidth || 140);
  const REEL_H = Number(p.ReelHeight || 210);
  const SYM_H  = Number(p.SymbolHeight || 70);

  // ===== 文字で作るシンボル（素材なしで動作確認できる）
  const SYMBOLS = ["７", "ＢＡＲ", "★", "🍒", "🔔", "リ"];
  // 1リールに縦に並べる個数（最低 SYMBOLS.length 以上推奨）
  const STRIP_COUNT = SYMBOLS.length;

  // ----------------------------
  // ReelSprite: 回転するリール（マスクで窓表示）
  // ----------------------------
  class ReelSprite extends Sprite {
    constructor() {
      super();
      this._speed = 0;
      this._spinning = false;
      this._stopping = false;
      this._targetIndex = 0;

      // ストリップ（縦長ビットマップ）
      this._stripBmp = new Bitmap(REEL_W, SYM_H * STRIP_COUNT);
      this._stripSpr = new Sprite(this._stripBmp);
      this.addChild(this._stripSpr);

      // マスク（窓枠）
      this._maskG = new PIXI.Graphics();
      this._maskG.beginFill(0xFFFFFF);
      this._maskG.drawRect(0, 0, REEL_W, REEL_H);
      this._maskG.endFill();
      this.addChild(this._maskG);
      this._stripSpr.mask = this._maskG;

      // 枠線（見やすく）
      this._frameG = new PIXI.Graphics();
      this._frameG.lineStyle(2, 0xFFFFFF, 0.9);
      this._frameG.drawRect(0, 0, REEL_W, REEL_H);
      this.addChild(this._frameG);

      this._yOffset = 0;
      this.redrawStrip();
      this.snapToIndex(0);
    }

    redrawStrip() {
      this._stripBmp.clear();
      this._stripBmp.fontSize = FONT_SIZE;
      this._stripBmp.textColor = "#ffffff";

      for (let i = 0; i < STRIP_COUNT; i++) {
        const s = SYMBOLS[i % SYMBOLS.length];
        const y = i * SYM_H;

        // 背景
        this._stripBmp.paintOpacity = 200;
        this._stripBmp.fillRect(0, y, REEL_W, SYM_H, "#000000");
        this._stripBmp.paintOpacity = 255;

        // 中央寄せテキスト
        this._stripBmp.drawText(s, 0, y, REEL_W, SYM_H, "center");
      }
    }

    startSpin() {
      this._spinning = true;
      this._stopping = false;
      this._speed = 22; // 速度
    }

    // targetIndex: 0..STRIP_COUNT-1（止めたい絵柄）
    stopAt(targetIndex) {
      if (!this._spinning) return;
      this._stopping = true;
      this._targetIndex = (targetIndex % STRIP_COUNT + STRIP_COUNT) % STRIP_COUNT;
    }

    isSpinning() {
      return this._spinning;
    }

    currentIndex() {
      // “窓の中央”に来てるシンボルの概算
      const centerY = this._yOffset + Math.floor(REEL_H / 2);
      let idx = Math.floor(centerY / SYM_H) % STRIP_COUNT;
      if (idx < 0) idx += STRIP_COUNT;
      return idx;
    }

    snapToIndex(index) {
      // 窓中央が index の中心に来るようにオフセット合わせ
      const targetCenter = index * SYM_H + Math.floor(SYM_H / 2);
      const windowCenter = Math.floor(REEL_H / 2);
      this._yOffset = targetCenter - windowCenter;
      this.normalizeOffset();
      this.applyOffset();
    }

    normalizeOffset() {
      const stripH = SYM_H * STRIP_COUNT;
      // 0..stripH に収める（見た目が安定）
      while (this._yOffset < 0) this._yOffset += stripH;
      while (this._yOffset >= stripH) this._yOffset -= stripH;
    }

    applyOffset() {
      // ストリップは上にずらす（負方向）
      this._stripSpr.y = -this._yOffset;
    }

    update() {
      super.update();
      if (!this._spinning) return;

      // 回転
      this._yOffset += this._speed;
      this.normalizeOffset();
      this.applyOffset();

      // 停止処理（減速→狙った絵柄にスナップ）
      if (this._stopping) {
        // 減速
        this._speed = Math.max(6, this._speed - 1);

        // 目標絵柄が中央に来たら停止（近似）
        const idx = this.currentIndex();
        if (this._speed <= 6 && idx === this._targetIndex) {
          this._spinning = false;
          this._stopping = false;
          this._speed = 0;
          this.snapToIndex(this._targetIndex);
        }
      }
    }
  }

  // ----------------------------
  // コマンド（STOP1/2/3）
  // ----------------------------
  class Window_ReelCommand extends Window_Command {
    initialize(rect) {
      super.initialize(rect);
      this._phase = "start"; // start / stop1 / stop2 / stop3 / done
      this.refresh();
    }
    setPhase(phase) {
      this._phase = phase;
      this.refresh();
    }
    makeCommandList() {
      if (this._phase === "start") {
        this.addCommand("レバーON", "start");
        this.addCommand("やめる", "exit");
      } else if (this._phase === "stop1") {
        this.addCommand("STOP 1", "stop1");
      } else if (this._phase === "stop2") {
        this.addCommand("STOP 2", "stop2");
      } else if (this._phase === "stop3") {
        this.addCommand("STOP 3", "stop3");
      } else {
        this.addCommand("次のゲーム", "again");
        this.addCommand("やめる", "exit");
      }
    }
  }

  class Window_ReelInfo extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.contents.fontSize = FONT_SIZE;
      this._title = "スロット（リールデモ）";
      this._sub = "レバーONでスタート";
      this.refresh();
    }
    setText(title, sub) {
      this._title = title;
      this._sub = sub;
      this.refresh();
    }
    refresh() {
      this.contents.clear();
      this.drawText(this._title, 0, 0, this.innerWidth, "center");
      this.drawText(this._sub, 0, this.lineHeight(), this.innerWidth, "center");
    }
  }

  // ----------------------------
  // Scene
  // ----------------------------
  class Scene_SlotReelDemo extends Scene_MenuBase {
    create() {
      super.create();

      this.createInfoWindow();
      this.createReels();
      this.createCommandWindow();
      this._result = null;

      this.toStartPhase();
    }

    createBackground() {
      super.createBackground();
      this._backgroundSprite.opacity = 180;
    }

    createInfoWindow() {
      const rect = new Rectangle(0, 0, Graphics.boxWidth, this.calcWindowHeight(2, true));
      this._infoWindow = new Window_ReelInfo(rect);
      this.addWindow(this._infoWindow);
    }

    createReels() {
      // リール表示エリア（ウィンドウを使わずSpriteで置く：隠れない）
      this._reelLayer = new Sprite();
      this.addChild(this._reelLayer); // windowLayerより下だが、ウィンドウで覆わないので見える

      const topY = this._infoWindow.height + 40;

      // 3つ作成
      this._reels = [new ReelSprite(), new ReelSprite(), new ReelSprite()];

      // 横配置（中央寄せ）
      const totalW = REEL_W * 3 + 26 * 2;
      const startX = Math.floor((Graphics.boxWidth - totalW) / 2);

      for (let i = 0; i < 3; i++) {
        const r = this._reels[i];
        r.x = startX + i * (REEL_W + 26);
        r.y = topY;
        this._reelLayer.addChild(r);
      }
    }

    createCommandWindow() {
      // 小さめコマンド（邪魔にならない）
      const ww = 340;
      const wh = this.calcWindowHeight(2, true); // start/doneは2行、stopは1行だが余裕で
      const wx = Math.floor((Graphics.boxWidth - ww) / 2);
      const wy = Graphics.boxHeight - wh;
      const rect = new Rectangle(wx, wy, ww, wh);

      this._cmdWindow = new Window_ReelCommand(rect);
      this._cmdWindow.setHandler("start", this.onStart.bind(this));
      this._cmdWindow.setHandler("stop1", this.onStop1.bind(this));
      this._cmdWindow.setHandler("stop2", this.onStop2.bind(this));
      this._cmdWindow.setHandler("stop3", this.onStop3.bind(this));
      this._cmdWindow.setHandler("again", this.onAgain.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));
      this.addWindow(this._cmdWindow);
    }

    toStartPhase() {
      this._infoWindow.setText("スロット v2（最小リール）", "レバーONでスタート");
      this._cmdWindow.setPhase("start");
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
    }

    toStopPhase(n) {
      this._infoWindow.setText("回転中…", "STOPで止めろ！");
      this._cmdWindow.setPhase(`stop${n}`);
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
    }

    toDonePhase(text) {
      this._infoWindow.setText("結果", text);
      this._cmdWindow.setPhase("done");
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
    }

    onStart() {
      // 全リール回転
      this._reels.forEach(r => r.startSpin());

      // ランダムに止め位置を決めとく（デモ）
      this._targets = this._reels.map(() => Math.floor(Math.random() * STRIP_COUNT));

      this.toStopPhase(1);
    }

    onStop1() {
      this._reels[0].stopAt(this._targets[0]);
      this.toStopPhase(2);
    }
    onStop2() {
      this._reels[1].stopAt(this._targets[1]);
      this.toStopPhase(3);
    }
    onStop3() {
      this._reels[2].stopAt(this._targets[2]);

      // 全部止まるまで待って結果表示
      this._waitResult = true;
      this._cmdWindow.deactivate();
    }

    onAgain() {
      // リセット
      this._reels.forEach(r => r.snapToIndex(0));
      this.toStartPhase();
    }

    update() {
      super.update();

      if (this._waitResult) {
        const anySpinning = this._reels.some(r => r.isSpinning());
        if (!anySpinning) {
          this._waitResult = false;
          const a = this._reels[0].currentIndex();
          const b = this._reels[1].currentIndex();
          const c = this._reels[2].currentIndex();
          const same = (a === b && b === c);
          const txt = same ? "揃い！" : "ハズレ";
          this.toDonePhase(`${txt}（${SYMBOLS[a]} / ${SYMBOLS[b]} / ${SYMBOLS[c]}）`);
        }
      }
    }
  }

  // Plugin Command
  PluginManager.registerCommand(PLUGIN_NAME, "OpenReelDemo", () => {
    SceneManager.push(Scene_SlotReelDemo);
  });
})();
