/*:
 * @target MZ
 * @plugindesc v1.41 果実まとめ食い(<BulkFruit>)＋通常まとめ使用(<BulkUse>)＋所持上限999。使用結果をメニューで表示し、果実は成功分だけ能力値を恒久上昇させます。
 * @author code24
 *
 * @help
 * 【機能】
 * 1) 全アイテム所持上限を 99 → 999 に変更。
 * 2) メニュー「アイテム」で <BulkFruit> / <BulkUse> 付きアイテムは、使用時に個数選択してまとめて使用可能。
 * 3) まとめて使用後、メニュー上でも必ず「結果メッセージ」を表示（専用ポップアップ）。
 * 4) <BulkFruit> は成功回数ぶんだけ対象アクターの能力値を恒久上昇（addParam）します。
 *
 * 【タグ（アイテムのメモ欄）】
 * - <BulkFruit>
 *   <FruitParam:mhp|mmp|atk|def|mat|mdf|agi|luk>
 *   <FruitAmount:数値>  例) 20
 *   <FruitChance:数値>  0〜100(%) 例) 3
 *
 * - <BulkUse> : 通常アイテムもまとめ使用対象にする
 *
 * 【補足】
 * - 所持数表示が 990 などに見えるのは「現在の所持数」です。上限が999になっているだけで、常に999表示ではありません。
 */

(() => {
  "use strict";

  //--------------------------------------------------------------------------
  // Utils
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

  function metaValue(item, key, defVal) {
    if (!item || !item.note) return defVal;
    const re = new RegExp(`<\\s*${key}\\s*:\\s*([^>]+)\\s*>`, "i");
    const m = item.note.match(re);
    return m ? String(m[1]).trim() : defVal;
  }

  function paramIdFromKey(key) {
    const k = String(key || "").toLowerCase();
    // RPG Maker MZ paramId: 0 MHP,1 MMP,2 ATK,3 DEF,4 MAT,5 MDF,6 AGI,7 LUK
    const map = { mhp:0, mmp:1, atk:2, def:3, mat:4, mdf:5, agi:6, luk:7 };
    return (k in map) ? map[k] : null;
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
  // 2) Result popup window (menu-safe)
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
    const lines = (this._text || "").split("\n");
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
    const ww = Math.min(Graphics.boxWidth - 40, 520);
    const wh = 260;
    const wx = Math.floor((Graphics.boxWidth - ww) / 2);
    const wy = Math.floor((Graphics.boxHeight - wh) / 2);

    this._bulkUseCountWindow = new Window_BulkUseCount(new Rectangle(wx, wy, ww, wh));
    this._bulkUseCountWindow.setHandler("use", this.onBulkUseOk.bind(this));
    this._bulkUseCountWindow.setHandler("back", this.onBulkUseCancel.bind(this));
    ["minus1000","minus100","minus10","minus1","plus1","plus10","plus100","plus1000","max"].forEach(sym=>{
      this._bulkUseCountWindow.setHandler(sym, ()=>{});
    });
    this.addWindow(this._bulkUseCountWindow);

    const rw = Math.min(Graphics.boxWidth - 80, 560);
    const rh = 170;
    const rx = Math.floor((Graphics.boxWidth - rw) / 2);
    const ry = Math.floor((Graphics.boxHeight - rh) / 2);
    this._bulkResultWindow = new Window_BulkResult(new Rectangle(rx, ry, rw, rh));
    this.addWindow(this._bulkResultWindow);

    this._bulkResultCooldown = 0;
  };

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
    this._bulkResultCooldown = 10; // 同フレームのタップで即閉じしない
  };

  const _Scene_Item_update = Scene_Item.prototype.update;
  Scene_Item.prototype.update = function() {
    _Scene_Item_update.call(this);

    if (this._bulkResultWindow && this._bulkResultWindow.isOpen()) {
      this._bulkResultCooldown = (this._bulkResultCooldown || 0) - 1;
      const triggered =
        Input.isTriggered("ok") ||
        Input.isTriggered("cancel") ||
        TouchInput.isTriggered() ||
        TouchInput.isCancelled();

      if (this._bulkResultCooldown <= 0 && triggered) {
        SoundManager.playOk();
        this._bulkResultWindow.close();
        this._bulkResultWindow.deactivate();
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

    const targets = this.itemTargetActors();

    // 最大HP/MPが増えたときは「現在HP/MPも最大に追従」させる（果実/通常アイテム両対応）
    const _beforeMax = (targets || []).map(t => ({ t, mhp: t.mhp, mmp: t.mmp }));
    const _syncHpMpToMaxIfIncreased = () => {
      for (const r of _beforeMax) {
        if (r.t && r.t.mhp > r.mhp) r.t.setHp(r.t.mhp);
        if (r.t && r.t.mmp > r.mmp) r.t.setMp(r.t.mmp);
      }
    };

    const isFruit = hasTag(item, "BulkFruit");

    if (!targets || targets.length <= 0) {
      return `${item.name}を${times}回使った！`;
    }

    if (!isFruit) {
      // 通常アイテム：従来通り apply を回すだけ
      for (let i = 0; i < times; i++) {
        const action = new Game_Action(this.user());
        action.setItemObject(item);
        targets.forEach(t => action.apply(t));
        $gameParty.consumeItem(item);
      }
      this.checkCommonEvent();
      _syncHpMpToMaxIfIncreased();
      this._actorWindow.refresh();
      return `${item.name}を${times}回使った！`;
    }

    // 果実：成功回数ぶんだけ能力恒久上昇
    const key = metaValue(item, "FruitParam", "");
    const pid = paramIdFromKey(key);
    const amount = Number(metaValue(item, "FruitAmount", "0")) || 0;
    const chance = Number(metaValue(item, "FruitChance", "100")) || 0;

    let success = 0;
    let totalUp = 0;

    for (let i = 0; i < times; i++) {
      const rollOk = (Math.randomInt(100) < clamp(chance, 0, 100));
      if (rollOk && pid !== null && amount !== 0) {
        success += 1;
        const delta = amount;
        totalUp += delta;
        // 対象全員に同じ上昇（scopeが単体なら1人、全体なら全員）
        targets.forEach(t => t.addParam(pid, delta));
      }

      // 既存の「食べる」演出/コモンイベント等がある場合に備え、applyも回す
      const action = new Game_Action(this.user());
      action.setItemObject(item);
      targets.forEach(t => action.apply(t));

      $gameParty.consumeItem(item);
    }

    this.checkCommonEvent();
    _syncHpMpToMaxIfIncreased();
    this._actorWindow.refresh();

    const paramName = (pid !== null) ? TextManager.param(pid) : "能力";
    const who = (targets.length === 1) ? targets[0].name() : "全員";

    if (pid === null || amount === 0) {
      return `${item.name}を${times}個使った！\n成功${success}回`;
    }
    // 例：攻撃力 +33（成功33回×1）
    const per = Math.abs(amount);
    return `${who}に${item.name}を${times}個使った！\n成功${success}回  ${paramName} +${totalUp}（${per}×${success}）`;
  };

})();
