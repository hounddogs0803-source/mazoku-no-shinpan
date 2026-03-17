/*:
 * @target MZ
 * @plugindesc Slot Reel Sprite Minimal Demo (3 reels spin/stop) - Sprite based reels
 * @author
 *
 * @command OpenSlotReelDemo
 * @text スロット（リールSpriteデモ）を開く
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "Slot_ReelSprite_Min";

  // =========================
  // Reel Sprite (最小)
  // =========================
  class Sprite_Reel extends Sprite {
    constructor(symbols, options = {}) {
      const w = options.width ?? 120;
      const h = options.symbolH ?? 64;
      const visible = options.visible ?? 3;

      const bmp = new Bitmap(w, h * visible);
      super(bmp);

      this._symbols = symbols.slice();
      this._w = w;
      this._symbolH = h;
      this._visible = visible;

      this._index = 0;      // 表示の先頭シンボルindex（上段）
      this._offset = 0;     // 0..symbolH のスクロール量
      this._speed = 0;      // px/frame
      this._spinning = false;

      this._needsRedraw = true;
      this.redraw();
    }

    start(speed = 18) {
      this._speed = speed;
      this._spinning = true;
    }

    stop() {
      // 止める＝「次のコマ境界にスナップ」するため、スピードを落としてスナップに入る
      this._spinning = false;
    }

    isSpinning() {
      return this._spinning || this._offset !== 0; // スナップ中も回転扱いにしたい場合
    }

    // 中段の結果シンボル
    middleSymbol() {
      const midRow = 1; // 0上 1中 2下
      return this._symbols[(this._index + midRow) % this._symbols.length];
    }

    update() {
      super.update();

      if (this._spinning) {
        this._offset += this._speed;
        while (this._offset >= this._symbolH) {
          this._offset -= this._symbolH;
          this._index = (this._index + 1) % this._symbols.length;
        }
        this._needsRedraw = true;
      } else {
        // スナップ：offsetを0に寄せる（ピタ止まり）
        if (this._offset !== 0) {
          // 速すぎるとガクるので、スナップ速度固定
          const snapSpeed = Math.min(12, Math.max(4, Math.floor(this._speed / 2)));
          this._offset += snapSpeed;

          if (this._offset >= this._symbolH) {
            this._offset -= this._symbolH;
            this._index = (this._index + 1) % this._symbols.length;
          }

          // 0に十分近いなら0に固定（ピタッ）
          if (this._offset <= snapSpeed) {
            this._offset = 0;
          }

          this._needsRedraw = true;
        }
      }

      if (this._needsRedraw) {
        this._needsRedraw = false;
        this.redraw();
      }
    }

    redraw() {
      const b = this.bitmap;
      b.clear();

      // 枠
      b.fillRect(0, 0, this._w, this._symbolH * this._visible, "rgba(0,0,0,0.45)");
      b.fillRect(2, 2, this._w - 4, this._symbolH * this._visible - 4, "rgba(0,0,0,0.35)");

      // シンボル描画（上中下3段）
      for (let row = 0; row < this._visible; row++) {
        const sym = this._symbols[(this._index + row) % this._symbols.length];
        const y = row * this._symbolH - this._offset;

        // 背景（段ごと）
        b.fillRect(6, y + 6, this._w - 12, this._symbolH - 12, "rgba(255,255,255,0.06)");

        // 文字
        b.fontSize = 28;
        b.textColor = "#ffffff";
        b.outlineColor = "rgba(0,0,0,0.7)";
        b.outlineWidth = 6;
        b.drawText(String(sym), 0, y, this._w, this._symbolH, "center");

        // 中段だけ薄いラインで強調（実機の停止ラインっぽく）
        if (row === 1) {
          const lineY = row * this._symbolH;
          b.fillRect(0, lineY + 1, this._w, 2, "rgba(255,255,255,0.35)");
          b.fillRect(0, lineY + this._symbolH - 3, this._w, 2, "rgba(255,255,255,0.35)");
        }
      }
    }
  }

  // =========================
  // Small command window
  // =========================
  class Window_SlotMiniCmd extends Window_Command {
    initialize(rect) {
      super.initialize(rect);
      this._mode = "idle"; // idle / spin / result
    }
    setMode(m) {
      this._mode = m;
      this.refresh();
    }
    numVisibleRows() {
      // 2行固定（大きくならない）
      return 2;
    }
    makeCommandList() {
      if (this._mode === "idle") {
        this.addCommand("レバーON", "lever");
        this.addCommand("やめる", "exit");
      } else if (this._mode === "spin") {
        this.addCommand("STOP 1", "stop1");
        this.addCommand("STOP 2", "stop2");
        this.addCommand("STOP 3", "stop3");
      } else if (this._mode === "result") {
        this.addCommand("次のゲーム", "next");
        this.addCommand("やめる", "exit");
      }
    }
  }

  class Window_SlotLCD extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this._title = "通常";
      this._sub = "レバーONでスタート";
      this._big = "";
      this.refresh();
    }
    setText(title, sub = "", big = "") {
      this._title = title ?? "";
      this._sub = sub ?? "";
      this._big = big ?? "";
      this.refresh();
    }
    refresh() {
      this.contents.clear();
      const w = this.innerWidth;
      let y = 0;

      this.contents.fontSize = 34;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText(this._title, 0, y, w, "center");
      this.resetTextColor();
      y += this.lineHeight() + 6;

      this.contents.fontSize = 22;
      this.drawText(this._sub, 0, y, w, "center");
      y += this.lineHeight() + 6;

      if (this._big) {
        this.contents.fontSize = 40;
        this.changeTextColor(ColorManager.systemColor());
        this.drawText(this._big, 0, y + 10, w, "center");
        this.resetTextColor();
      }
    }
  }

  // =========================
  // Scene
  // =========================
  class Scene_SlotReelDemo extends Scene_MenuBase {
    create() {
      super.create();

      this._stopped = [false, false, false];

      this.createWindows();
      this.createReels();
      this.toIdle();
    }

    createWindows() {
      // Top
      this._topWindow = new Window_Base(new Rectangle(0, 0, Graphics.boxWidth, 72));
      this.addWindow(this._topWindow);
      this._topWindow.contents.fontSize = 32;
      this._topWindow.drawText("スロット（Spriteリール デモ）", 0, 0, this._topWindow.innerWidth, "center");

      // LCD
      const wy = this._topWindow.height;
      const wh = 210;
      this._lcdWindow = new Window_SlotLCD(new Rectangle(0, wy, Graphics.boxWidth, wh));
      this.addWindow(this._lcdWindow);

      // Command (小さく＆前面)
      const cmdW = 360;
      const cmdH = this.calcWindowHeight(2, true); // 2行固定
      const cmdX = Math.floor((Graphics.boxWidth - cmdW) / 2);
      const cmdY = Graphics.boxHeight - cmdH;
      this._cmdWindow = new Window_SlotMiniCmd(new Rectangle(cmdX, cmdY, cmdW, cmdH));
      this.addWindow(this._cmdWindow);

      this._cmdWindow.setHandler("lever", this.onLever.bind(this));
      this._cmdWindow.setHandler("stop1", () => this.onStop(0));
      this._cmdWindow.setHandler("stop2", () => this.onStop(1));
      this._cmdWindow.setHandler("stop3", () => this.onStop(2));
      this._cmdWindow.setHandler("next", this.onNext.bind(this));
      this._cmdWindow.setHandler("exit", this.popScene.bind(this));
    }

    createReels() {
      // リール表示エリア：LCDの下に置く（WindowじゃなくSpriteで描く）
      const baseY = this._lcdWindow.y + this._lcdWindow.height + 20;

      // シンボル（最小：文字）
      const symbols = ["★", "7", "🔔", "🍒", "BAR", "リ"];

      const reelW = 140;
      const symbolH = 70;
      const visible = 3;
      const gap = 22;

      const totalW = reelW * 3 + gap * 2;
      const startX = Math.floor((Graphics.boxWidth - totalW) / 2);

      this._reels = [];
      for (let i = 0; i < 3; i++) {
        const r = new Sprite_Reel(symbols, { width: reelW, symbolH, visible });
        r.x = startX + i * (reelW + gap);
        r.y = baseY;
        this.addChild(r); // WindowLayerじゃないので、ウインドウに隠れない
        this._reels.push(r);
      }

      // 停止ライン（見た目用の細いスプライト）
      const line = new Sprite(new Bitmap(Graphics.boxWidth, 4));
      line.bitmap.fillRect(0, 0, Graphics.boxWidth, 4, "rgba(255,255,255,0.35)");
      line.x = 0;
      line.y = baseY + symbolH + 1; // 中段の境界付近
      this.addChild(line);
    }

    bringWindowToFront(win) {
      if (!win || !this._windowLayer) return;
      this._windowLayer.removeChild(win);
      this._windowLayer.addChild(win);
    }

    toIdle() {
      this._lcdWindow.setText("通常", "レバーONでスタート");
      this._cmdWindow.setMode("idle");
      this._cmdWindow.refresh();
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.bringWindowToFront(this._cmdWindow);
    }

    toSpin() {
      this._stopped = [false, false, false];
      this._lcdWindow.setText("回転中…", "STOPで止めろ！");
      this._cmdWindow.setMode("spin");
      this._cmdWindow.refresh();
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.bringWindowToFront(this._cmdWindow);

      // 3本回転（少し速度差）
      this._reels[0].start(20);
      this._reels[1].start(24);
      this._reels[2].start(28);
    }

    toResult(text) {
      this._lcdWindow.setText("結果", "", text);
      this._cmdWindow.setMode("result");
      this._cmdWindow.refresh();
      this._cmdWindow.show();
      this._cmdWindow.activate();
      this._cmdWindow.select(0);
      this.bringWindowToFront(this._cmdWindow);
    }

    onLever() {
      this.toSpin();
    }

    onStop(i) {
      if (this._stopped[i]) return;

      this._reels[i].stop();
      this._stopped[i] = true;

      // 全停止チェック：offsetが0になるまで少し待ってから結果へ
      if (this._stopped.every(Boolean)) {
        this._waitForSnap = 20;
      } else {
        // 次のSTOPを選びやすいように選択を動かす
        const next = this._stopped[0] ? (this._stopped[1] ? 2 : 1) : 0;
        this._cmdWindow.select(next);
      }
    }

    onNext() {
      this.toIdle();
    }

    update() {
      super.update();

      // 全停止後、スナップが終わったら結果表示
      if (this._waitForSnap != null) {
        this._waitForSnap--;
        const snapping = this._reels.some(r => r._offset !== 0); // 内部参照だけど最小なので許容
        if (this._waitForSnap <= 0 && !snapping) {
          this._waitForSnap = null;

          const a = this._reels[0].middleSymbol();
          const b = this._reels[1].middleSymbol();
          const c = this._reels[2].middleSymbol();

          let msg = `${a}  ${b}  ${c}`;
          if (a === b && b === c) msg += "  ★揃い！";
          else msg += "  ハズレ";

          this.toResult(msg);
        }
      }
    }
  }

  // =========================
  // Plugin Command
  // =========================
  PluginManager.registerCommand(PLUGIN_NAME, "OpenSlotReelDemo", () => {
    SceneManager.push(Scene_SlotReelDemo);
  });

})();
