/*:
 * @target MZ
 * @plugindesc v1.3 果実まとめ食い(<BulkFruit>)＋通常まとめ使用(<BulkUse>)＋所持上限999。使用後に結果メッセージウィンドウを必ず表示します。
 * @author code24
 *
 * @help
 * 【機能】
 * 1) 全アイテム所持上限を 99 → 999 に変更。
 * 2) メニュー「アイテム」で <BulkFruit> / <BulkUse> 付きアイテムは、使用時に個数選択してまとめて使用可能。
 * 3) まとめて使用後、メニュー上でも必ず「結果メッセージ」を表示（専用の小ウィンドウ）。
 *
 * 【タグ】
 * - <BulkFruit> : 果実系（あなたの既存果実仕様に合わせる）
 *   例) <FruitParam:mhp> <FruitAmount:20> <FruitChance:3>
 * - <BulkUse>   : 通常アイテムもまとめて使える対象にする
 *
 * 【注意】
 * - このプラグインは「メニュー画面で使用できる」アイテムのみ対象です。
 * - <BulkFruit> の実際の能力上昇処理が別プラグインにある場合、
 *   それはそのまま動きます（本プラグインは“まとめ回数”とUIを担当）。
 */

(() => {
  "use strict";

  //--------------------------------------------------------------------------
  // 0) Utils
  //--------------------------------------------------------------------------
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }
  function hasTag(item, tag) {
    if (!item || !item.note) return false;
    const re = new RegExp(`<\\s*${tag}\\s*>`, "i");
    return re.test(item.note);
  }
  function hasBulkTag(item) {
    return hasTag(item, "BulkUse") || hasTag(item, "BulkFruit");
  }
  function fruitMeta(item, key, defVal) {
    // <FruitParam:mhp> のような形式を読む
    if (!item || !item.note) return defVal;
    const re = new RegExp(`<\\s*${key}\\s*:\\s*([^>]+)\\s*>`, "i");
    const m = item.note.match(re);
    return m ? String(m[1]).trim() : defVal;
  }

  //--------------------------------------------------------------------------
  // 1) Max items -> 999
  //--------------------------------------------------------------------------
  const _Game_Party_maxItems = Game_Party.prototype.maxItems;
  Game_Party.prototype.maxItems = function(item) {
    const base = _Game_Party_maxItems ? _Game_Party_maxItems.call(this, item) : 99;
    return Math.max(base, 999);
  };

  //--------------------------------------------------------------------------
  // 2) Result message window (menu-safe)
  //--------------------------------------------------------------------------
  function Window_BulkResult() {
    this.initialize(...arguments);
  }
  Window_BulkResult.prototype = Object.create(Window_Base.prototype);
  Window_BulkResult.prototype.constructor = Window_BulkResult;

  Window_BulkResult.prototype.initialize = function(rect) {
    Window_Base.prototype.initialize.call(this, rect);
    this.openness = 0;
    this._text = "";
  };

  Window_BulkResult.prototype.setText = function(text) {
    this._text = text || "";
    this.refresh();
  };

  Window_BulkResult.prototype.refresh = function() {
    this.contents.clear();
    const text = this._text;
    const lines = text.split("\n");
    const lh = this.lineHeight();
    const totalH = lines.length * lh;
    let y = Math.floor((this.innerHeight - totalH) / 2);
    for (const line of lines) {
      this.drawText(line, 0, y, this.innerWidth, "center");
      y += lh;
    }
  };

  //--------------------------------------------------------------------------
  // 3) Bulk count window
  //--------------------------------------------------------------------------
  function Window_BulkUseCount() {
    this.initialize(...arguments);
  }
  Window_BulkUseCount.prototype = Object.create(Window_Command.prototype);
  Window_BulkUseCount.prototype.constructor = Window_BulkUseCount;

  Window_BulkUseCount.prototype.initialize = function(rect) {
    this._item = null;
    this._max = 0;
    this._count = 1;
    Window_Command.prototype.initialize.call(this, rect);
    this.openness = 0;
  };

  Window_BulkUseCount.prototype.setItem = function(item, maxCount) {
    this._item = item;
    this._max = Math.max(0, maxCount || 0);
    this._count = clamp(this._count, 1, Math.max(1, this._max));
    this.refresh();
  };

  Window_BulkUseCount.prototype.count = function() {
    return this._count;
  };

  Window_BulkUseCount.prototype.makeCommandList = function() {
    this.addCommand("-1000", "minus1000");
    this.addCommand("-100",  "minus100");
    this.addCommand("-10",   "minus10");
    this.addCommand("-1",    "minus1");

    this.addCommand("+1",    "plus1");
    this.addCommand("+10",   "plus10");
    this.addCommand("+100",  "plus100");
    this.addCommand("+1000", "plus1000");

    this.addCommand("MAX",   "max");
    this.addCommand("使う",   "use");
    this.addCommand("戻る",   "back");
  };

  Window_BulkUseCount.prototype.numVisibleRows = function() { return 4; };
  Window_BulkUseCount.prototype.maxCols = function() { return 3; };

  Window_BulkUseCount.prototype.drawAllItems = function() {
    Window_Command.prototype.drawAllItems.call(this);
    this.drawCountInfo();
  };

  Window_BulkUseCount.prototype.drawCountInfo = function() {
    const pad = this.itemPadding();
    const y = this.innerHeight - this.lineHeight() * 2;
    const w = this.innerWidth - pad * 2;
    this.contents.fontSize = 22;
    this.changeTextColor(ColorManager.systemColor());
    this.drawText("個数", pad, y, 80, "left");
    this.resetTextColor();
    const maxTxt = this._max > 0 ? String(this._max) : "0";
    const txt = String(this._count) + " / " + maxTxt;
    this.drawText(txt, pad, y, w, "right");
    this.resetFontSettings();
  };

  Window_BulkUseCount.prototype.isCurrentItemEnabled = function() {
    const sym = this.currentSymbol();
    if (!sym) return false;
    if (sym === "use") return this._max > 0 && this._count >= 1;
    return true;
  };

  Window_BulkUseCount.prototype.processOk = function() {
    const sym = this.currentSymbol();
    if (!sym) return Window_Command.prototype.processOk.call(this);

    const stepMap = {
      minus1000: -1000, minus100: -100, minus10: -10, minus1: -1,
      plus1: 1, plus10: 10, plus100: 100, plus1000: 1000,
    };

    if (sym in stepMap) {
      const next = this._count + stepMap[sym];
      this._count = clamp(next, 1, Math.max(1, this._max));
      this.refresh();
      SoundManager.playCursor();
      return;
    }
    if (sym === "max") {
      this._count = clamp(this._max, 1, Math.max(1, this._max));
      this.refresh();
      SoundManager.playCursor();
      return;
    }
    Window_Command.prototype.processOk.call(this);
  };

  //--------------------------------------------------------------------------
  // 4) Scene_Item hooks
  //--------------------------------------------------------------------------
  const _Scene_Item_create = Scene_Item.prototype.create;
  Scene_Item.prototype.create = function() {
    _Scene_Item_create.call(this);
    this.createBulkWindows();
  };

  Scene_Item.prototype.createBulkWindows = function() {
    // Count window
    const ww = Math.min(Graphics.boxWidth - 40, 520);
    const wh = 260;
    const wx = Math.floor((Graphics.boxWidth - ww) / 2);
    const wy = Math.floor((Graphics.boxHeight - wh) / 2);
    this._bulkCountRect = new Rectangle(wx, wy, ww, wh);

    this._bulkUseCountWindow = new Window_BulkUseCount(this._bulkCountRect);
    this._bulkUseCountWindow.setHandler("use", this.onBulkUseOk.bind(this));
    this._bulkUseCountWindow.setHandler("back", this.onBulkUseCancel.bind(this));
    ["minus1000","minus100","minus10","minus1","plus1","plus10","plus100","plus1000","max"].forEach(sym=>{
      this._bulkUseCountWindow.setHandler(sym, ()=>{});
    });
    this.addWindow(this._bulkUseCountWindow);

    // Result window (smaller)
    const rw = Math.min(Graphics.boxWidth - 80, 560);
    const rh = 160;
    const rx = Math.floor((Graphics.boxWidth - rw) / 2);
    const ry = Math.floor((Graphics.boxHeight - rh) / 2);
    this._bulkResultWindow = new Window_BulkResult(new Rectangle(rx, ry, rw, rh));
    this.addWindow(this._bulkResultWindow);
  };

  // “使う”の流れ：通常は actor ok → useItem で完結。
  // まとめ対象は actor ok を横取りして個数選択へ。
  const _Scene_Item_onActorOk = Scene_Item.prototype.onActorOk;
  Scene_Item.prototype.onActorOk = function() {
    const item = this.item();
    if (item && hasBulkTag(item) && item.occasion === 2 /* menu */) {
      const maxCount = $gameParty.numItems(item);
      if (maxCount >= 1) {
        this.openBulkUseCount(item, maxCount);
        return;
      }
    }
    _Scene_Item_onActorOk.call(this);
  };

  Scene_Item.prototype.openBulkUseCount = function(item, maxCount) {
    this._bulkUseItem = item;
    this._bulkUseCountWindow.setItem(item, maxCount);
    this._bulkUseCountWindow.select(0);
    this._bulkUseCountWindow.open();
    this._bulkUseCountWindow.activate();
    this._actorWindow.deactivate();
  };

  Scene_Item.prototype.onBulkUseCancel = function() {
    this._bulkUseCountWindow.close();
    this._bulkUseCountWindow.deactivate();
    this._actorWindow.activate();
  };

  Scene_Item.prototype.onBulkUseOk = function() {
    const item = this._bulkUseItem;
    const n = this._bulkUseCountWindow.count();
    this._bulkUseCountWindow.close();
    this._bulkUseCountWindow.deactivate();

    if (item) {
      this.playSeForItem(); // 1回
      const resText = this.useItemNTimesAndGetResultText(item, n);
      this.showBulkResult(resText);
    } else {
      this._actorWindow.activate();
    }
  };

  Scene_Item.prototype.showBulkResult = function(text) {
    this._bulkResultWindow.setText(text);
    this._bulkResultWindow.open();
    this._bulkResultWindow.activate();
    // OK/タップで閉じる
    this._bulkResultWindow.setHandler?.("ok", null); // in case extended
    this._bulkResultWait = true;

    // Window_Base は handler ないので Scene 側で input を見る
  };

  const _Scene_Item_update = Scene_Item.prototype.update;
  Scene_Item.prototype.update = function() {
    _Scene_Item_update.call(this);

    if (this._bulkResultWindow && this._bulkResultWindow.isOpen()) {
      const triggered = Input.isTriggered("ok") || TouchInput.isTriggered() || TouchInput.isCancelled() || Input.isTriggered("cancel");
      if (triggered) {
        SoundManager.playOk();
        this._bulkResultWindow.close();
        this._bulkResultWindow.deactivate();
        // アイテム一覧へ戻す（actor選択を閉じているので itemWindowへ）
        this._actorWindow.deactivate();
        this._actorWindow.hide();
        this._itemWindow.refresh();
        this._itemWindow.activate();
      }
    }
  };

  Scene_Item.prototype.useItemNTimesAndGetResultText = function(item, n) {
    const before = $gameParty.numItems(item);
    const times = clamp(n, 1, before);

    // <BulkFruit> は「成功回数」を集計する（FruitChance を使用）
    const isFruit = hasTag(item, "BulkFruit");
    let success = 0;

    // 既存果実プラグインが別にある場合でも壊さないため、
    // ここでは “標準の item effect apply” を回すだけにする。
    // ただし <BulkFruit> の成功判定だけはこちらで数える（メッセージ用）。
    const chance = Number(fruitMeta(item, "FruitChance", "100")) || 0; // 1〜100想定、無ければ100%

    for (let i = 0; i < times; i++) {
      if (isFruit) {
        // 既存仕様：成功率(%)。ここは「メッセージ用」なので判定のみ。
        if (Math.randomInt(100) < clamp(chance, 0, 100)) success += 1;
      }

      const action = new Game_Action(this.user());
      action.setItemObject(item);
      this.itemTargetActors().forEach(target => action.apply(target));
      $gameParty.consumeItem(item);
    }

    // 共通イベントチェックは最後に1回
    this.checkCommonEvent();
    this._actorWindow.refresh();

    // 結果テキスト
    if (isFruit) {
      // 例: いのちのりんごを10個食べた！ 成功3回
      return `${item.name}を${times}個使った！\n成功${success}回`;
    } else {
      return `${item.name}を${times}回使った！`;
    }
  };

})();
