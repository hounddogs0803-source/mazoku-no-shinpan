/*:
 * @target MZ
 * @plugindesc Exchange Shop B: MEDAL → Items (Tap-first, bulk qty). Default: Melon items only. v1.7
 * @author コード23
 *
 * @help
 * 【v1.7修正】
 * - 一覧画面用の「戻る」ボタンを右下→左上へ移動（被り防止）
 * - 右パネル表示中は左上戻るを非表示（誤タップ防止）
 * - 既存の右パネル内「戻る」＆キャンセル戻りは維持
 *
 * @command OpenMedalExchangeShopB
 * @text 交換所B（メダル→アイテム）を開く
 * @desc メダルを消費してアイテムを交換購入する画面を開きます（タップUI）
 *
 * @param medalVarId
 * @text メダル変数ID
 * @type variable
 * @default 15
 *
 * @param titleText
 * @text タイトル
 * @type string
 * @default メダル交換所B
 *
 * @param maxBuy
 * @text 1回の最大購入数
 * @type number
 * @min 1
 * @default 999
 *
 * @param seOk
 * @text 成功SE
 * @type file
 * @dir audio/se
 * @default Coin
 *
 * @param seBuzzer
 * @text 失敗SE
 * @type file
 * @dir audio/se
 * @default Buzzer1
 *
 * @param seClick
 * @text タップSE
 * @type file
 * @dir audio/se
 * @default Cursor1
 *
 * @param items
 * @text 交換アイテム一覧
 * @type struct<ExchangeItem>[]
 * @default ["{\"itemId\":\"31\",\"costMedal\":\"3000\",\"label\":\"いのちのメロン\"}","{\"itemId\":\"32\",\"costMedal\":\"3000\",\"label\":\"こころのメロン\"}","{\"itemId\":\"33\",\"costMedal\":\"3000\",\"label\":\"ちからのメロン\"}","{\"itemId\":\"34\",\"costMedal\":\"3000\",\"label\":\"まもりのメロン\"}","{\"itemId\":\"35\",\"costMedal\":\"3000\",\"label\":\"まりょくのメロン\"}","{\"itemId\":\"36\",\"costMedal\":\"3000\",\"label\":\"ていこうのメロン\"}","{\"itemId\":\"37\",\"costMedal\":\"3000\",\"label\":\"はやさのメロン\"}","{\"itemId\":\"38\",\"costMedal\":\"3000\",\"label\":\"運値のメロン\"}"]
 *
 */
/*~struct~ExchangeItem:
 * @param itemId
 * @text アイテムID
 * @type item
 * @default 31
 *
 * @param costMedal
 * @text 価格(メダル)
 * @type number
 * @min 1
 * @default 3000
 *
 * @param label
 * @text 表示名(任意)
 * @type string
 * @default
 */
(() => {
  "use strict";

  const PLUGIN_NAME = "MedalExchangeShopB_Tap";
  const params = PluginManager.parameters(PLUGIN_NAME);

  const medalVarId = Number(params.medalVarId || 15);
  const titleText  = String(params.titleText || "メダル交換所B");
  const maxBuy     = Math.max(1, Number(params.maxBuy || 999));
  const seOk       = String(params.seOk || "Coin");
  const seBuzzer   = String(params.seBuzzer || "Buzzer1");
  const seClick    = String(params.seClick || "Cursor1");

  function playSe(name, volume=90, pitch=100, pan=0) {
    if (!name) return;
    AudioManager.playSe({ name, volume, pitch, pan });
  }

  function parseItems(raw) {
    const arr = [];
    try {
      const list = JSON.parse(raw || "[]");
      for (const s of list) {
        const o = JSON.parse(s);
        const itemId = Number(o.itemId || 0);
        const costMedal = Math.max(1, Number(o.costMedal || 1));
        const label = String(o.label || "");
        if (itemId > 0) arr.push({ itemId, costMedal, label });
      }
    } catch (e) {
      console.warn(`[${PLUGIN_NAME}] items parse failed`, e);
    }
    return arr;
  }
  const exchangeItems = parseItems(params.items);

  function medal() { return $gameVariables.value(medalVarId) || 0; }
  function setMedal(v) { $gameVariables.setValue(medalVarId, Math.max(0, v|0)); }

  PluginManager.registerCommand(PLUGIN_NAME, "OpenMedalExchangeShopB", () => {
    SceneManager.push(Scene_MedalExchangeShopB);
  });

  class SimpleButton {
    constructor(x, y, w, h, text, onClick) {
      this.x = x; this.y = y; this.w = w; this.h = h;
      this.text = text;
      this.onClick = onClick;
      this.enabled = true;
      this.visible = true;
    }
    hitTest(px, py) {
      return this.visible && this.enabled &&
        px >= this.x && py >= this.y && px < this.x + this.w && py < this.y + this.h;
    }
  }

  class Scene_MedalExchangeShopB extends Scene_MenuBase {
    createCancelButton() { /* hide TouchUI × */ }

    create() {
      super.create();
      this.createGoldWindow();
      this.createItemWindow();
      this.createRightWindow();
      this.createExitButton(); // v1.7
      this.refreshAll();
    }

    goldWindowRect() {
      const ww = Math.min(Graphics.boxWidth, 420);
      const wh = this.calcWindowHeight(1, true);
      const wx = Graphics.boxWidth - ww;
      const wy = 0;
      return new Rectangle(wx, wy, ww, wh);
    }

    createGoldWindow() {
      const rect = this.goldWindowRect();
      this._goldWindow = new Window_MedalHeader(rect);
      this.addWindow(this._goldWindow);
    }

    itemWindowRect() {
      const wx = 0;
      const wy = this._goldWindow.height;
      const ww = Math.floor(Graphics.boxWidth * 0.56);
      const wh = Graphics.boxHeight - wy;
      return new Rectangle(wx, wy, ww, wh);
    }

    createItemWindow() {
      const rect = this.itemWindowRect();
      this._itemWindow = new Window_ExchangeItemListB(rect);
      this._itemWindow.setData(exchangeItems);
      this._itemWindow.setHandler("ok", this.onItemOk.bind(this));
      this._itemWindow.setHandler("cancel", this.popScene.bind(this));
      this._itemWindow.activate();
      this._itemWindow.select(0);
      this.addWindow(this._itemWindow);
    }

    rightWindowRect() {
      const wx = this._itemWindow.width;
      const wy = this._goldWindow.height;
      const ww = Graphics.boxWidth - wx;
      const wh = Graphics.boxHeight - wy;
      return new Rectangle(wx, wy, ww, wh);
    }

    createRightWindow() {
      const rect = this.rightWindowRect();
      this._rightWindow = new Window_ExchangeTapPanel(rect);
      this._rightWindow.setHandler("buy", this.onBuy.bind(this));
      this._rightWindow.setHandler("back", this.onBack.bind(this));
      this.addWindow(this._rightWindow);
    }

    // 右下に常時「戻る」ボタン（一覧画面用）
    exitButtonRect() {
      const ww = 220;
      const wh = this.calcWindowHeight(1, true);
      const wx = 0;
      const wy = 0;
      return new Rectangle(wx, wy, ww, wh);
    }

    createExitButton() {
      const rect = this.exitButtonRect();
      this._exitButton = new Window_ExitButton(rect);
      this._exitButton.show();
      this._exitButton.setHandler("exit", this.popScene.bind(this));
      this._exitButton.activate();
      this.addWindow(this._exitButton);
    }

    refreshAll() {
      this._goldWindow.refresh();
      this._itemWindow.refresh();
      this.syncSelection();
    }

    syncSelection() {
      const data = this._itemWindow.currentData();
      this._rightWindow.setItemData(data);
      this._goldWindow.refresh();
    }

    update() {
      super.update();

      // 一覧画面でもタッチキャンセルで退出
      if (TouchInput.isCancelled() && this._itemWindow && this._itemWindow.active) {
        this.popScene();
        return;
      }

      if (this._itemWindow && this._itemWindow.active) {
        if (this._lastIndex !== this._itemWindow.index()) {
          this._lastIndex = this._itemWindow.index();
          this.syncSelection();
        }
      }
      if (this._rightWindow) {
        if (this._lastQty !== this._rightWindow.qty()) {
          this._lastQty = this._rightWindow.qty();
          this._goldWindow.refresh();
        }
      }
    }

    onItemOk() {
      this._rightWindow.activate();
      this._rightWindow.open();
      this._itemWindow.deactivate();
      this._exitButton.deactivate(); // 右パネル中は一覧用戻るを無効
      this._exitButton.hide();
    }

    onBack() {
      this._rightWindow.deactivate();
      this._rightWindow.close();
      this._itemWindow.activate();
      this._exitButton.show();
      this._exitButton.activate();
    }

    onBuy() {
      const data = this._itemWindow.currentData();
      if (!data) { playSe(seBuzzer); return; }
      const item = $dataItems[data.itemId];
      if (!item) { playSe(seBuzzer); return; }

      const qtyWanted = this._rightWindow.qty();
      const unit = data.costMedal;
      const have = medal();
      const maxByMedal = Math.floor(have / unit);
      const buy = Math.max(0, Math.min(qtyWanted, maxBuy, maxByMedal));

      if (buy <= 0) {
        playSe(seBuzzer);
        this._rightWindow.flashNoMoney();
        return;
      }

      $gameParty.gainItem(item, buy);
      setMedal(have - buy * unit);
      playSe(seOk);

      this._goldWindow.refresh();
      this._rightWindow.afterBuyApplied();
      this._rightWindow.refresh();
      this._itemWindow.refresh();
    }
  }

  class Window_ExitButton extends Window_Command {
    makeCommandList() {
      this.addCommand("戻る", "exit", true);
    }
    maxCols() { return 1; }
    itemTextAlign() { return "center"; }
    drawItem(index) {
      const rect = this.itemLineRect(index);
      this.resetTextColor();
      this.drawText(this.commandName(index), rect.x, rect.y, rect.width, "center");
    }
    // タッチ優先：カーソルや決定キー依存を減らす
    processOk() {
      playSe(seClick);
      super.processOk();
    }
  }

  class Window_MedalHeader extends Window_Base {
    refresh() {
      this.contents.clear();
      const w = this.innerWidth;
      this.drawText(titleText, 0, 0, w, "left");

      const value = medal();
      const labelW = 70;
      const numW = 140;
      const x0 = w - (labelW + numW);
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("MEDAL", x0, 0, labelW, "left");
      this.resetTextColor();
      this.drawText(String(value), x0 + labelW, 0, numW, "right");
    }
  }

  class Window_ExchangeItemListB extends Window_Selectable {
    initialize(rect) { super.initialize(rect); this._data = []; }
    setData(arr) { this._data = arr || []; this.refresh(); }
    maxItems() { return this._data.length; }
    currentData() { return this._data[this.index()] || null; }
    itemHeight() { return Math.max(44, super.itemHeight()); }

    drawItem(index) {
      const rect = this.itemLineRect(index);
      const data = this._data[index];
      if (!data) return;
      const item = $dataItems[data.itemId];
      if (!item) return;

      const name = data.label && data.label.length ? data.label : item.name;
      const cost = data.costMedal;

      this.resetTextColor();
      this.drawIcon(item.iconIndex, rect.x, rect.y + 4);

      const nameX = rect.x + ImageManager.iconWidth + 10;
      const costW = 140;
      this.drawText(name, nameX, rect.y, rect.width - (nameX - rect.x) - costW, "left");

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("MEDAL", rect.x + rect.width - costW, rect.y, 70, "left");
      this.resetTextColor();
      this.drawText(String(cost), rect.x + rect.width - costW + 70, rect.y, costW - 70, "right");
    }
  }

  class Window_ExchangeTapPanel extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this._handlers = {};
      this._data = null;
      this._qty = 1;
      this._step = 1;
      this._noMoneyFlash = 0;
      this._buttons = [];
      this._summaryTopY = 0;
      this.openness = 0;
      this.makeButtons();
      this.refresh();
      this.deactivate();
    }

    setHandler(sym, fn) { this._handlers[sym] = fn; }
    callHandler(sym) { if (this._handlers[sym]) this._handlers[sym](); }

    setItemData(data) {
      this._data = data;
      this._qty = 1;
      this._step = 1;
      this._noMoneyFlash = 0;
      this.refresh();
    }

    qty() { return this._qty; }

    afterBuyApplied() {
      const max = this.maxAffordableQty();
      if (this._qty > max && max > 0) this._qty = max;
      if (max <= 0) this._qty = 1;
    }

    flashNoMoney() { this._noMoneyFlash = 30; }

    maxAffordableQty() {
      if (!this._data) return 0;
      const unit = this._data.costMedal;
      const have = medal();
      const maxByMedal = Math.floor(have / unit);
      return Math.max(0, Math.min(maxBuy, maxByMedal));
    }

    makeButtons() {
      this._buttons = [
        new SimpleButton(0,0,0,0,"+1",   () => this.setStep(1)),
        new SimpleButton(0,0,0,0,"+10",  () => this.setStep(10)),
        new SimpleButton(0,0,0,0,"+100", () => this.setStep(100)),
        new SimpleButton(0,0,0,0,"+1000",() => this.setStep(1000)),
        new SimpleButton(0,0,0,0,"＋",   () => this.addQty(+this._step)),
        new SimpleButton(0,0,0,0,"－",   () => this.addQty(-this._step)),
        new SimpleButton(0,0,0,0,"MAX",  () => this.setQty(this.maxAffordableQty() || 1)),
        new SimpleButton(0,0,0,0,"交換する", () => this.callHandler("buy")),
        new SimpleButton(0,0,0,0,"戻る",   () => this.callHandler("back")),
      ];
    }

    setStep(v) { this._step = v; playSe(seClick); this.refresh(); }
    setQty(v) {
      const clamped = Math.max(1, Math.min(maxBuy, v|0));
      this._qty = clamped;
      playSe(seClick);
      this.refresh();
    }
    addQty(d) {
      const max = this.maxAffordableQty();
      const clampedMax = Math.max(1, Math.min(maxBuy, max || maxBuy));
      this._qty = Math.max(1, Math.min(clampedMax, this._qty + (d|0)));
      playSe(seClick);
      this.refresh();
    }

    touchToContentsX() { return TouchInput.x - (this.x + this.padding); }
    touchToContentsY() { return TouchInput.y - (this.y + this.padding); }

    update() {
      super.update();

      if (this.isOpen() && this.active && (Input.isTriggered("cancel") || TouchInput.isCancelled())) {
        playSe(seClick);
        this.callHandler("back");
        return;
      }

      if (this._noMoneyFlash > 0) {
        this._noMoneyFlash--;
        if (this._noMoneyFlash % 10 === 0) this.refresh();
      }

      if (this.isOpen() && TouchInput.isTriggered()) {
        const lx = this.touchToContentsX();
        const ly = this.touchToContentsY();
        for (const b of this._buttons) {
          if (b.hitTest(lx, ly)) { b.onClick(); return; }
        }
      }
    }

    refreshButtons() {
      const pad = 10;
      const w = this.innerWidth;
      const line = this.lineHeight();
      const btnH = Math.max(44, line + 10);

      const buttonsTop = line * 3 + 8;

      const stepY = buttonsTop;
      const stepGap = 8;
      const stepW = Math.floor((w - pad*2 - stepGap*3) / 4);
      const stepX0 = pad;
      for (let i=0;i<4;i++){
        const b = this._buttons[i];
        b.x = stepX0 + i*(stepW + stepGap);
        b.y = stepY;
        b.w = stepW;
        b.h = btnH;
      }

      const qtyY = stepY + btnH + 14;
      const qtyGap = 10;
      const qtyW = Math.floor((w - pad*2 - qtyGap*2) / 3);
      for (let i=0;i<3;i++){
        const b = this._buttons[4+i];
        b.x = pad + i*(qtyW + qtyGap);
        b.y = qtyY;
        b.w = qtyW;
        b.h = btnH;
      }

      const actGap = 10;
      const actW = Math.floor((w - pad*2 - actGap) / 2);
      const actY = this.innerHeight - btnH - pad;
      const buyBtn = this._buttons[7];
      const backBtn= this._buttons[8];
      buyBtn.x = pad; buyBtn.y = actY; buyBtn.w = actW; buyBtn.h = btnH;
      backBtn.x= pad + actW + actGap; backBtn.y = actY; backBtn.w = actW; backBtn.h = btnH;

      this._summaryTopY = qtyY + btnH + 14;

      const hasItem = !!(this._data && $dataItems[this._data.itemId]);
      for (let i=0;i<=7;i++) this._buttons[i].enabled = hasItem;
      this._buttons[8].enabled = true;
    }

    drawButton(b, isSelected=false) {
      if (!b.visible) return;
      const x = b.x, y = b.y, w = b.w, h = b.h;
      const bg = isSelected ? ColorManager.pendingColor() : ColorManager.dimColor1();

      this.contents.paintOpacity = b.enabled ? 255 : 120;
      this.contents.fillRect(x, y, w, h, bg);
      this.contents.paintOpacity = 255;

      this.contents.fillRect(x, y, w, 2, ColorManager.textColor(0));
      this.contents.fillRect(x, y+h-2, w, 2, ColorManager.textColor(0));
      this.contents.fillRect(x, y, 2, h, ColorManager.textColor(0));
      this.contents.fillRect(x+w-2, y, 2, h, ColorManager.textColor(0));

      this.resetTextColor();
      this.drawText(b.text, x, y + Math.floor((h - this.lineHeight())/2), w, "center");
    }

    refresh() {
      this.contents.clear();
      this.refreshButtons();

      const data = this._data;
      const item = data ? $dataItems[data.itemId] : null;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("交換内容", 0, 0, this.innerWidth, "left");
      this.resetTextColor();

      const y0 = this.lineHeight();
      if (item) {
        this.drawIcon(item.iconIndex, 0, y0 + 4);
        const name = (data.label && data.label.length) ? data.label : item.name;
        this.drawText(name, ImageManager.iconWidth + 10, y0, this.innerWidth - 10, "left");
      } else {
        this.drawText("（左の一覧から選択）", 0, y0, this.innerWidth, "left");
      }

      const unit = data ? data.costMedal : 0;
      const have = medal();
      const total = (this._qty * unit) | 0;
      const maxByMedal = unit > 0 ? Math.floor(have / unit) : 0;
      const buy = Math.max(0, Math.min(this._qty, maxBuy, maxByMedal));
      const remain = have - buy * unit;

      const yS = this._summaryTopY || (this.lineHeight() * 6);
      const labelW = 120;

      const rows = [
        ["所持MEDAL", String(have)],
        ["単価", unit ? `${unit} MEDAL` : "-"],
        ["個数", String(this._qty)],
        ["合計", unit ? `${total} MEDAL` : "-"],
        ["購入", `${buy} 個`],
        ["残り", `${remain} MEDAL`],
      ];

      for (let i=0;i<rows.length;i++){
        const y = yS + i*this.lineHeight();
        this.changeTextColor(ColorManager.systemColor());
        this.drawText(rows[i][0], 0, y, labelW, "left");
        this.resetTextColor();
        this.drawText(rows[i][1], labelW, y, this.innerWidth - labelW, "left");
      }

      if (this._noMoneyFlash > 0) {
        this.changeTextColor(ColorManager.crisisColor());
        this.drawText("メダル不足です", 0, yS + rows.length*this.lineHeight(), this.innerWidth, "center");
        this.resetTextColor();
      }

      for (let i=0;i<4;i++) this.drawButton(this._buttons[i], this._buttons[i].text === ("+"+this._step));
      for (let i=4;i<7;i++) this.drawButton(this._buttons[i], false);

      this._buttons[7].enabled = !!item && buy > 0;
      this.drawButton(this._buttons[7], false);
      this.drawButton(this._buttons[8], false);
    }
  }

})();
