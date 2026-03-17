/*:
 * @target MZ
 * @plugindesc Bulk Use (quantity select) + Fruit chance param up + Max items 999 v1.2.0
 * @author code24
 *
 * @help
 * アイテムを「個数選択してまとめて使用」できるようにします。
 *
 * ■ 対象
 * 1) <BulkFruit> … 確率で能力が上がる「果実」専用（成功回数を集計して1回だけ表示）
 * 2) <BulkUse>   … 通常アイテムを、選んだ対象に回数ぶん繰り返し使用
 *
 * ■ 所持上限
 * - 全アイテムの所持数上限を 999 にします。
 *
 * ■ 果実（<BulkFruit>）のメモ例
 *   <BulkFruit>
 *   <FruitParam:atk>    // mhp/mmp/atk/def/mat/mdf/agi/luk
 *   <FruitAmount:1>     // 1回成功あたりの上昇量（整数）
 *   <FruitChance:30>    // 成功確率（0〜100、%）
 *
 * ■ 通常まとめ使い（<BulkUse>）
 * - メニューで使えるアイテム（使用可能時：メニュー画面/常時）に付けてください。
 * - 対象選択後、使用個数を選べます（所持数まで）。
 *
 * @param maxUse
 * @text 1回の最大使用数
 * @type number
 * @min 1
 * @max 9999
 * @default 999
 *
 * @param stepButtons
 * @text 個数ボタン
 * @type string
 * @default 1,10,100,1000
 *
 * @param showTotalOnly
 * @text 果実メッセージは集計1回のみ
 * @type boolean
 * @default true
 *
 * @param preventWasteAtCap
 * @text 果実：上限到達で以降は使用しない
 * @type boolean
 * @default true
 *
 * @param bigSuccessRateThreshold
 * @text 大成功判定(成功率)
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0.5
 *
 * @param successSe
 * @text 成功SE
 * @type string
 * @default Item3
 *
 * @param bigSuccessSe
 * @text 大成功SE
 * @type string
 * @default Item2
 *
 * @param seOk
 * @text 決定SE
 * @type file
 * @dir audio/se
 * @default
 *
 * @param sePlus
 * @text ＋ボタンSE
 * @type file
 * @dir audio/se
 * @default
 *
 * @param seMinus
 * @text −ボタンSE
 * @type file
 * @dir audio/se
 * @default
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "BulkFruitUse";
  const params = PluginManager.parameters(PLUGIN_NAME);

  const MAX_USE = Number(params.maxUse || 999);
  const STEP_BUTTONS = String(params.stepButtons || "1,10,100,1000")
    .split(",")
    .map(s => Number(s.trim()))
    .filter(n => Number.isFinite(n) && n > 0);

  const SHOW_TOTAL_ONLY = String(params.showTotalOnly || "true") === "true";
  const PREVENT_WASTE_AT_CAP = String(params.preventWasteAtCap || "true") === "true";
  const BIG_SUCCESS_RATE_THRESHOLD = Math.max(0, Math.min(1, Number(params.bigSuccessRateThreshold || 0.5)));
  const SUCCESS_SE = String(params.successSe || "Item3");
  const BIG_SUCCESS_SE = String(params.bigSuccessSe || "Item2");

  const SE_OK = String(params.seOk || "");
  const SE_PLUS = String(params.sePlus || "");
  const SE_MINUS = String(params.seMinus || "");

  //--------------------------------------------------------------------------
  // 0) Max items -> 999
  //--------------------------------------------------------------------------
  const _Game_Party_maxItems = Game_Party.prototype.maxItems;
  Game_Party.prototype.maxItems = function(item) {
    const base = _Game_Party_maxItems ? _Game_Party_maxItems.call(this, item) : 99;
    return Math.max(base, 999);
  };

  //--------------------------------------------------------------------------
  // Helpers
  //--------------------------------------------------------------------------
  const PARAM_MAP = { mhp:0, mmp:1, atk:2, def:3, mat:4, mdf:5, agi:6, luk:7 };

  function playSe(name) {
    if (!name) return;
    AudioManager.playSe({ name, volume: 90, pitch: 100, pan: 0 });
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function isBulkFruitItem(item) {
    return !!(item && item.meta && item.meta.BulkFruit !== undefined);
  }

  function isBulkUseItem(item) {
    return !!(item && item.meta && item.meta.BulkUse !== undefined);
  }

  function readMetaInt(obj, key, defVal) {
    const raw = obj && obj.meta ? obj.meta[key] : undefined;
    if (raw === undefined || raw === null || raw === "") return defVal;
    const n = Number(raw);
    return Number.isFinite(n) ? n : defVal;
  }

  function readMetaStr(obj, key, defVal) {
    const raw = obj && obj.meta ? obj.meta[key] : undefined;
    if (raw === undefined || raw === null || raw === "") return defVal;
    return String(raw);
  }

  function fruitSpec(item) {
    const p = readMetaStr(item, "FruitParam", "atk").toLowerCase();
    const paramId = PARAM_MAP[p];
    const amount = readMetaInt(item, "FruitAmount", 1);
    const chance = readMetaInt(item, "FruitChance", 100);
    return {
      paramKey: p,
      paramId: Number.isFinite(paramId) ? paramId : 2,
      amount: Math.max(0, Math.floor(amount)),
      chance: Math.max(0, Math.min(100, Math.floor(chance))),
    };
  }

  function paramLabel(paramKey) {
    switch (paramKey) {
      case "mhp": return "最大HP";
      case "mmp": return "最大MP";
      case "atk": return "攻撃力";
      case "def": return "防御力";
      case "mat": return "魔法攻撃力";
      case "mdf": return "魔法防御力";
      case "agi": return "俊敏性";
      case "luk": return "運";
      default: return "能力";
    }
  }

  //--------------------------------------------------------------------------
  // Quantity Select Window (touch friendly)
  //--------------------------------------------------------------------------
  class Window_BulkQuantity extends Window_Selectable {
    initialize(rect) {
      super.initialize(rect);
      this._max = 1;
      this._value = 1;
      this._steps = STEP_BUTTONS.length ? STEP_BUTTONS : [1,10,100,1000];
      this._commands = [];
      this.refresh();
      this.activate();
      this.select(0);
    }

    setMax(max) {
      this._max = Math.max(1, Math.floor(max));
      this._value = clamp(this._value, 1, this._max);
      this.refresh();
    }

    value() { return this._value; }

    makeCommandList() {
      const cmds = [];
      for (const s of this._steps) cmds.push({ symbol:"plus", step:s, name:`+${s}` });
      for (const s of this._steps) cmds.push({ symbol:"minus", step:s, name:`-${s}` });
      cmds.push({ symbol:"max", step:0, name:"MAX" });
      cmds.push({ symbol:"ok", step:0, name:"OK" });
      cmds.push({ symbol:"cancel", step:0, name:"キャンセル" });
      this._commands = cmds;
    }

    maxItems() { return this._commands.length; }
    maxCols() { return 4; }
    itemHeight() { return this.lineHeight() + 6; }
    colSpacing() { return 10; }

    itemRect(index) {
      const rect = super.itemRect(index);
      rect.y += this.lineHeight() + 14; // value area offset
      return rect;
    }

    itemLineRect(index) {
      const rect = this.itemRect(index);
      rect.height = this.itemHeight();
      return rect;
    }

    commandName(index) { return this._commands[index] ? this._commands[index].name : ""; }
    symbol(index) { return this._commands[index] ? this._commands[index].symbol : ""; }
    step(index) { return this._commands[index] ? this._commands[index].step : 0; }

    refresh() {
      this.makeCommandList();
      this.createContents();
      this.drawAllItems();
      this.drawValueBox();
    }

    drawAllItems() {
      super.drawAllItems();
      this.drawValueBox();
    }

    drawValueBox() {
      const pad = 12;
      const h = this.lineHeight() + 10;
      this.contents.clearRect(0, 0, this.innerWidth, h + 6);
      this.resetTextColor();
      this.drawText(`使用個数：${this._value} / ${this._max}`, pad, 0, this.innerWidth - pad*2, "center");
    }

    drawItem(index) {
      const rect = this.itemLineRect(index);
      this.resetTextColor();
      this.changePaintOpacity(this.isCommandEnabled(index));
      this.drawText(this.commandName(index), rect.x, rect.y, rect.width, "center");
      this.changePaintOpacity(true);
    }

    isCommandEnabled(index) {
      const sym = this.symbol(index);
      if (sym === "plus") return this._value < this._max;
      if (sym === "minus") return this._value > 1;
      return true;
    }

    processOk() {
      const idx = this.index();
      const sym = this.symbol(idx);
      const st = this.step(idx);

      if (sym === "plus") {
        if (this._value < this._max) {
          this._value = Math.min(this._max, this._value + st);
          playSe(SE_PLUS);
          this.refresh();
        } else {
          SoundManager.playBuzzer();
        }
        return;
      }

      if (sym === "minus") {
        if (this._value > 1) {
          this._value = Math.max(1, this._value - st);
          playSe(SE_MINUS);
          this.refresh();
        } else {
          SoundManager.playBuzzer();
        }
        return;
      }

      if (sym === "max") {
        this._value = this._max;
        playSe(SE_PLUS);
        this.refresh();
        return;
      }

      if (sym === "ok") {
        playSe(SE_OK);
        this.callOkHandler();
        return;
      }

      if (sym === "cancel") {
        this.processCancel();
        return;
      }

      super.processOk();
    }

    processCancel() {
      SoundManager.playCancel();
      this.callCancelHandler();
    }
  }

  class Window_BulkHelp extends Window_Help {
    setBulkText(itemName) {
      this.setText(`${itemName} を何個まとめて使う？`);
    }
  }

  //--------------------------------------------------------------------------
  // Scene_Item hook
  //--------------------------------------------------------------------------
  const _Scene_Item_create = Scene_Item.prototype.create;
  Scene_Item.prototype.create = function() {
    _Scene_Item_create.call(this);
    this._bulkHelpWindow = null;
    this._bulkQtyWindow = null;
    this._bulkTargetActors = null;
    this._bulkItem = null;
    this._bulkMode = null; // "fruit" | "use"
    this.createBulkWindows();
  };

  Scene_Item.prototype.createBulkWindows = function() {
    const helpRect = new Rectangle(0, 0, Graphics.boxWidth, this.helpAreaHeight());
    this._bulkHelpWindow = new Window_BulkHelp(helpRect);
    this._bulkHelpWindow.hide();
    this.addWindow(this._bulkHelpWindow);

    const ww = Graphics.boxWidth;
    const wh = Math.floor(Graphics.boxHeight * 0.36);
    const wx = 0;
    const wy = Math.floor((Graphics.boxHeight - wh) / 2);
    const rect = new Rectangle(wx, wy, ww, wh);

    this._bulkQtyWindow = new Window_BulkQuantity(rect);
    this._bulkQtyWindow.hide();
    this._bulkQtyWindow.deactivate();
    this._bulkQtyWindow.setHandler("ok", this.onBulkQtyOk.bind(this));
    this._bulkQtyWindow.setHandler("cancel", this.onBulkQtyCancel.bind(this));
    this.addWindow(this._bulkQtyWindow);
  };

  function isMenuUsableItem(item) {
    // 0:Never 1:Battle 2:Menu 3:Always
    return item && (item.occasion === 2 || item.occasion === 3);
  }

  const _Scene_Item_useItem = Scene_Item.prototype.useItem;
  Scene_Item.prototype.useItem = function() {
    const item = this.item();

    // BulkFruit / BulkUse only for menu-usable items
    if (isBulkFruitItem(item) && isMenuUsableItem(item)) {
      this.startBulk("fruit", item);
      return;
    }
    if (isBulkUseItem(item) && isMenuUsableItem(item)) {
      this.startBulk("use", item);
      return;
    }

    _Scene_Item_useItem.call(this);
  };

  Scene_Item.prototype.startBulk = function(mode, item) {
    const owned = $gameParty.numItems(item);
    const max = Math.min(owned, MAX_USE);

    if (max <= 0) {
      SoundManager.playBuzzer();
      return;
    }

    // targets: for normal use, use Scene_Item's current target selection
    // itemTargetActors() returns array based on scope and actor selection
    this._bulkTargetActors = this.itemTargetActors ? this.itemTargetActors() : [$gameParty.menuActor()];
    this._bulkItem = item;
    this._bulkMode = mode;

    // Fruit cap check (optional)
    if (mode === "fruit" && PREVENT_WASTE_AT_CAP) {
      const actor = this._bulkTargetActors[0] || $gameParty.menuActor();
      const spec = fruitSpec(item);
      const maxV = actor && actor.paramMax ? actor.paramMax(spec.paramId) : NaN;
      if (Number.isFinite(maxV) && actor.param(spec.paramId) >= maxV) {
        SoundManager.playBuzzer();
        $gameMessage.add(`${paramLabel(spec.paramKey)}はすでに上限に達している！`);
        return;
      }
    }

    // deactivate other windows
    if (this._itemWindow) this._itemWindow.deactivate();
    if (this._categoryWindow) this._categoryWindow.deactivate();
    if (this._actorWindow) this._actorWindow.deactivate();

    this._bulkHelpWindow.setBulkText(item.name);
    this._bulkHelpWindow.show();
    this._bulkQtyWindow.setMax(max);
    this._bulkQtyWindow.show();
    this._bulkQtyWindow.activate();
    this._bulkQtyWindow.select(0);
  };

  Scene_Item.prototype.closeBulk = function() {
    this._bulkQtyWindow.hide();
    this._bulkQtyWindow.deactivate();
    this._bulkHelpWindow.hide();
  };

  Scene_Item.prototype.onBulkQtyCancel = function() {
    this.closeBulk();
    if (this._actorWindow) {
      this._actorWindow.activate();
      this._actorWindow.show();
    } else if (this._itemWindow) {
      this._itemWindow.activate();
    }
  };

  Scene_Item.prototype.onBulkQtyOk = function() {
    const qty = this._bulkQtyWindow.value();
    const item = this._bulkItem;
    const targets = this._bulkTargetActors && this._bulkTargetActors.length ? this._bulkTargetActors : [$gameParty.menuActor()];
    const mode = this._bulkMode;

    this.closeBulk();

    if (mode === "fruit") {
      // Fruit is designed for single-actor use. Use first target.
      this.applyBulkFruit(item, targets[0], qty);
    } else if (mode === "use") {
      this.applyBulkUse(item, targets, qty);
    }

    // refresh
    if (this._itemWindow) this._itemWindow.refresh();
    if (this._actorWindow && this._actorWindow.refresh) this._actorWindow.refresh();
    if (this._statusWindow && this._statusWindow.refresh) this._statusWindow.refresh();

    if (this._itemWindow) this._itemWindow.activate();
  };

  //--------------------------------------------------------------------------
  // BulkUse: repeat normal item application
  //--------------------------------------------------------------------------
  Scene_Item.prototype.applyBulkUse = function(item, targets, qty) {
    const owned = $gameParty.numItems(item);
    const times = clamp(qty, 1, Math.min(owned, MAX_USE));

    if (times <= 0) return;

    this.playSeForItem(); // once

    for (let i = 0; i < times; i++) {
      const action = new Game_Action(this.user());
      action.setItemObject(item);
      targets.forEach(t => action.apply(t));
      $gameParty.consumeItem(item);
    }

    this.checkCommonEvent();
  };

  //--------------------------------------------------------------------------
  // BulkFruit: chance-based param up + summary message
  //--------------------------------------------------------------------------
  Scene_Item.prototype.applyBulkFruit = function(item, actor, qty) {
    if (!actor) actor = $gameParty.menuActor();

    const owned = $gameParty.numItems(item);
    qty = clamp(qty, 1, Math.min(owned, MAX_USE));

    const spec = fruitSpec(item);
    const label = paramLabel(spec.paramKey);

    const maxV = actor.paramMax ? actor.paramMax(spec.paramId) : NaN;
    let current = actor.param(spec.paramId);

    let used = 0;
    let success = 0;
    let totalUp = 0;

    if (PREVENT_WASTE_AT_CAP && Number.isFinite(maxV) && current >= maxV) {
      SoundManager.playBuzzer();
      if (SHOW_TOTAL_ONLY) $gameMessage.add(`${label}はすでに上限に達している！`);
      return;
    }

    SoundManager.playUseItem();

    for (let i = 0; i < qty; i++) {
      if (PREVENT_WASTE_AT_CAP && Number.isFinite(maxV) && current >= maxV) break;

      used++;

      const r = Math.random() * 100;
      if (r < spec.chance && spec.amount > 0) {
        let add = spec.amount;

        if (Number.isFinite(maxV)) {
          const remain = Math.max(0, maxV - current);
          add = Math.min(add, remain);
        }

        if (add > 0) {
          actor.addParam(spec.paramId, add);
          current += add;
          success++;
          totalUp += add;
        }

        if (PREVENT_WASTE_AT_CAP && Number.isFinite(maxV) && current >= maxV) break;
      }
    }

    const unused = Math.max(0, qty - used);

    if (used > 0) $gameParty.loseItem(item, used);

    if (totalUp > 0) {
      const rate = used > 0 ? (success / used) : 0;
      const seName = (spec.chance >= 50 || rate >= BIG_SUCCESS_RATE_THRESHOLD) ? BIG_SUCCESS_SE : SUCCESS_SE;
      if (seName) AudioManager.playSe({ name: seName, volume: 90, pitch: 100, pan: 0 });
    }

    if (SHOW_TOTAL_ONLY) {
      $gameMessage.add(`${item.name}を${used}個使った！`);
      if (unused > 0) $gameMessage.add(`（上限のため残り${unused}個は使わなかった）`);

      if (success > 0) {
        const rate = used > 0 ? (success / used) : 0;
        if (spec.chance >= 50 || rate >= BIG_SUCCESS_RATE_THRESHOLD) {
          $gameMessage.add(`大成功！ ${label}が +${totalUp} 上がった！（成功 ${success}/${used}）`);
        } else {
          $gameMessage.add(`${label}が +${totalUp} 上がった！（成功 ${success}/${used}）`);
        }
      } else {
        $gameMessage.add(`${label}は上がらなかった…（成功 0/${used}）`);
      }
    }
  };

})();
