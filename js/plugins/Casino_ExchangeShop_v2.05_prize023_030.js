/*:
 * @target MZ
 * @plugindesc Casino Exchange Shops v2.05 - コイン交換所（A:G→COIN / B:COIN→G & COIN→景品）タップUI + 所持上限チェック + 交換画面終了までイベント待機
 * @author ChatGPT
 *
 * @help
 * ■概要
 * 「コイン交換所」プラグイン1本に、交換所A/Bの両方を同梱します。
 *
 * 【交換所A】G→COIN（購入）
 *  - プラグインコマンド：OpenGoldToCoinExchange
 *
 * 【交換所B】COIN→G（換金） / COIN→景品（アイテム/果実）
 *  - プラグインコマンド：OpenCoinExchangeHub
 *
 * ■重要仕様
 * 1) COIN→景品は所持上限（$gameParty.maxItems(item)）を超える交換を禁止（無駄交換しない）
 * 2) プラグインコマンド実行後、交換画面を閉じるまでイベントを確実に待機（「また来いよ。」に進まない）
 * 3) 景品設定(prizeItems)は、Casino_ExchangeShop系プラグイン（ON/OFF問わず）から自動で拾う
 *    ※過去版のプラグインに設定が残っていても拾えるように、実行時に都度参照します。
 *
 * ■通貨
 *  - G：$gameParty.gold()
 *  - COIN：変数1（固定）
 *
 * ■操作（スマホ/タブレット前提）
 * - タップUIで完結
 *   +1 / +10 / +100 / +1000 / -1 / -10 / -100 / -1000 / 交換する / 戻る
 *
 * @param rateGoldPerCoin
 * @text 交換レート(G→COIN1枚)
 * @type number
 * @min 1
 * @default 1000
 * @desc 1枚のCOINに必要なG（デフォ：1000 = 10000Gで10枚）
 *
 * @param maxCoinsPerTransaction
 * @text 1回の最大（購入COIN枚数 / 換金G / 景品個数）
 * @type number
 * @min 1
 * @default 999
 * @desc 購入は「COIN枚数」、換金は「獲得G」、景品は「個数」の最大
 *
 * @param prizeCostMultiplier
 * @text 景品COINコスト倍率
 * @type number
 * @min 1
 * @default 10
 * @desc prizeItemsの「必要COIN(coinCost)」に掛ける倍率。例：1000×10=10000
 *
 * @param prizeItems
 * @text 景品リスト（COIN→景品）
 * @type struct<PrizeItem>[]
 * @default ["{\"itemId\": \"23\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"24\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"25\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"26\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"27\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"28\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"29\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}", "{\"itemId\": \"30\", \"amount\": \"1\", \"coinCost\": \"100\", \"name\": \"\"}"]
 *
 * @command OpenGoldToCoinExchange
 * @text 交換所Aを開く（G→COIN）
 * @desc 所持金Gでコイン(変数1)を購入する交換所画面を開きます（閉じるまでイベント待機）
 *
 * @command OpenCoinExchangeHub
 * @text 交換所Bを開く（COIN→G / COIN→景品）
 * @desc COIN→G換金 と COIN→景品 を同じ受付で選べる交換所画面を開きます（閉じるまでイベント待機）
 */
/*~struct~PrizeItem:
 * @param itemId
 * @text アイテムID
 * @type item
 * @default 1
 *
 * @param amount
 * @text 個数（1回の交換で得る数）
 * @type number
 * @min 1
 * @default 1
 *
 * @param coinCost
 * @text 必要COIN（倍率前）
 * @type number
 * @min 1
 * @default 10
 *
 * @param name
 * @text 表示名（任意）
 * @type string
 * @default
 */

(() => {
  "use strict";

  // ------------------------------------------------------------
  // プラグイン名（ファイル名）
  // ------------------------------------------------------------
  function currentPluginName() {
    try {
      const src = document.currentScript && document.currentScript.src;
      if (!src) return "Casino_ExchangeShop";
      const file = src.split("/").pop();
      return decodeURIComponent(file.replace(/\.js$/i, ""));
    } catch (e) {
      return "Casino_ExchangeShop";
    }
  }

  const THIS_PLUGIN = currentPluginName();
  const BASE_PLUGIN = "Casino_ExchangeShop";

  // ------------------------------------------------------------
  // 交換所B 景品デフォルト（prizeItems未設定時の救済）
  // - 023〜030 を 1000COIN/個で登録
  // ------------------------------------------------------------
  const DEFAULT_PRIZE_ITEMS_FALLBACK = [
    { itemId: 23, amount: 1, coinCost: 1000, name: "" },
    { itemId: 24, amount: 1, coinCost: 1000, name: "" },
    { itemId: 25, amount: 1, coinCost: 1000, name: "" },
    { itemId: 26, amount: 1, coinCost: 1000, name: "" },
    { itemId: 27, amount: 1, coinCost: 1000, name: "" },
    { itemId: 28, amount: 1, coinCost: 1000, name: "" },
    { itemId: 29, amount: 1, coinCost: 1000, name: "" },
    { itemId: 30, amount: 1, coinCost: 1000, name: "" },
  ];


  // ------------------------------------------------------------
  // JSON utilities
  // ------------------------------------------------------------
  function safeJsonParse(str, fallback) {
    try {
      return JSON.parse(str);
    } catch (e) {
      return fallback;
    }
  }

  function parsePrizeItemsFromParams(params, prizeCostMult) {
    const raw = safeJsonParse(params.prizeItems || "[]", []);
    const list = [];
    for (const s of raw) {
      const obj = safeJsonParse(s, null);
      if (!obj) continue;
      const itemId = Number(obj.itemId || 0);
      if (itemId <= 0) continue;
      const amount = Math.max(1, Number(obj.amount || 1));
      const baseCost = Math.max(1, Number(obj.coinCost || 1));
      const name = String(obj.name || "");
      list.push({
        itemId,
        amount,
        coinCost: Math.max(1, Math.floor(baseCost * prizeCostMult)),
        name
      });
    }
    return list;
  }

  // ------------------------------------------------------------
  // パラメータ取得（重要：実行時に都度参照）
  // - ON/OFF問わず $plugins から拾う
  // - 見つからない場合は THIS_PLUGIN の設定を使う
  // ------------------------------------------------------------
  function getAllCandidatePluginEntries() {
    const result = [];
    const push = (name, parameters) => {
      if (!name) return;
      result.push({ name: String(name), parameters: parameters || {} });
    };

    // $plugins（System.json）: ON/OFF問わず parameters がある
    if (Array.isArray(globalThis.$plugins)) {
      for (const pl of globalThis.$plugins) {
        if (pl && pl.name && String(pl.name).indexOf(BASE_PLUGIN) === 0) {
          push(pl.name, pl.parameters);
        }
      }
    }

    // 追加：念のため読み込み済みキーも候補に
    const loaded = PluginManager._parameters || {};
    for (const k of Object.keys(loaded)) {
      if (k && k.indexOf(BASE_PLUGIN) === 0) {
        // PluginManager.parameters は読み込み済みなら正しい値
        try {
          push(k, PluginManager.parameters(k));
        } catch (e) {
          push(k, loaded[k]);
        }
      }
    }

    // THIS_PLUGIN 自身
    try {
      push(THIS_PLUGIN, PluginManager.parameters(THIS_PLUGIN));
    } catch (e) {
      push(THIS_PLUGIN, {});
    }

    // BASE_PLUGIN
    try {
      push(BASE_PLUGIN, PluginManager.parameters(BASE_PLUGIN));
    } catch (e) {
      push(BASE_PLUGIN, {});
    }

    // 重複削除（最初のものを優先）
    const seen = new Set();
    return result.filter(x => {
      const key = x.name;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function chooseParameterSourceRuntime() {
    const candidates = getAllCandidatePluginEntries();
    // prizeItemsが入ってる最初の候補を採用
    for (const c of candidates) {
      const prm = c.parameters || {};
      const mult = Math.max(1, Number(prm.prizeCostMultiplier || 10));
      const list = parsePrizeItemsFromParams(prm, mult);
      if (list.length > 0) {
        return { key: c.name, params: prm, prizeItems: list };
      }
    }
    // どれも空なら THIS_PLUGIN の設定
    const prm = (() => {
      try { return PluginManager.parameters(THIS_PLUGIN); } catch (e) { return {}; }
    })();
    const mult = Math.max(1, Number(prm.prizeCostMultiplier || 10));
    const list = parsePrizeItemsFromParams(prm, mult);
    return { key: THIS_PLUGIN, params: prm, prizeItems: (list && list.length ? list : DEFAULT_PRIZE_ITEMS_FALLBACK) };
  }

  // ------------------------------------------------------------
  // 通貨（固定：COINは変数1）
  // ------------------------------------------------------------
  const COIN_VAR_ID = 1;
  // 換金固定：10000COIN → 1G
  const CASHOUT_COIN_PER_G = 10000;
  function coin() {
    return $gameVariables.value(COIN_VAR_ID) || 0;
  }
  function setCoin(v) {
    $gameVariables.setValue(COIN_VAR_ID, Math.max(0, Math.floor(v)));
  }
  function addCoin(delta) {
    setCoin(coin() + delta);
  }

  // ------------------------------------------------------------
  // 共通：スクロール矢印を消す
  // ------------------------------------------------------------
  function hideScrollArrows(win) {
    if (win._downArrowSprite) win._downArrowSprite.visible = false;
    if (win._upArrowSprite) win._upArrowSprite.visible = false;
  }

  // ------------------------------------------------------------
  // Window: G & COIN 表示
  // ------------------------------------------------------------
  class Window_GoldCoin extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.refresh();
    }
    refresh() {
      this.contents.clear();
      const pad = this.itemPadding();
      const w = this.innerWidth;
      let y = 0;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("G", pad, y, w - pad * 2, "left");
      this.resetTextColor();
      this.drawText(String($gameParty.gold()), pad, y, w - pad * 2, "right");
      y += this.lineHeight();
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("COIN", pad, y, w - pad * 2, "left");
      this.resetTextColor();
      this.drawText(String(coin()), pad, y, w - pad * 2, "right");
    }
  }

  // ------------------------------------------------------------
  // Window: 状態表示
  // ------------------------------------------------------------
  class Window_ExchangeStatus extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this._title = "";
      this._mode = "buy"; // buy / cashout / prize
      this._qty = 0;
      this._max = 0;
      this._value = 0;
      this._note = "";
      this.refresh();
    }

    setData({ title, mode, qty, max, value, note }) {
      this._title = title;
      this._mode = mode;
      this._qty = qty;
      this._max = max;
      this._value = value;
      this._note = note || "";
      this.refresh();
    }

    refresh() {
      this.contents.clear();
      const pad = this.itemPadding();
      const w = this.innerWidth - pad * 2;
      const lh = this.lineHeight();
      let y = 0;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText(this._title, pad, y, w, "left");
      this.resetTextColor();
      y += lh;

      this.contents.fontSize = 32;
      this.drawText(String(this._qty), pad, y, w, "center");
      this.contents.fontSize = $gameSystem.mainFontSize();
      y += lh + 2;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("最大", pad, y, w, "left");
      this.resetTextColor();
      this.drawText(String(this._max), pad, y, w, "right");
      y += lh;

      if (this._note) {
        this.changeTextColor(ColorManager.systemColor());
        this.drawText(this._note, pad, y, w, "left");
        this.resetTextColor();
        y += lh;
      }

      if (this._mode === "buy") {
        this.changeTextColor(ColorManager.systemColor());
        this.drawText("必要G", pad, y, w, "left");
        this.resetTextColor();
        this.drawText(String(this._value), pad, y, w, "right");
      } else if (this._mode === "cashout") {
        this.changeTextColor(ColorManager.systemColor());
        this.drawText("消費COIN", pad, y, w, "left");
        this.resetTextColor();
        this.drawText(String(this._value), pad, y, w, "right");
      } else {
        this.changeTextColor(ColorManager.systemColor());
        this.drawText("消費COIN", pad, y, w, "left");
        this.resetTextColor();
        this.drawText(String(this._value), pad, y, w, "right");
      }
    }
  }

  // ------------------------------------------------------------
  // Window: タップ操作ボタン
  // ------------------------------------------------------------
  class Window_IncDecCommand extends Window_Command {
    initialize(rect) {
      super.initialize(rect);
      this._enabledExchange = true;
      hideScrollArrows(this);
    }

    makeCommandList() {
      this.addCommand("+1", "plus1");
      this.addCommand("+10", "plus10");
      this.addCommand("+100", "plus100");
      this.addCommand("+1000", "plus1000");
      this.addCommand("-1", "minus1");
      this.addCommand("-10", "minus10");
      this.addCommand("-100", "minus100");
      this.addCommand("-1000", "minus1000");
      this.addCommand("交換する", "exchange", this._enabledExchange);
      this.addCommand("戻る", "cancel");
    }

    setExchangeEnabled(enabled) {
      this._enabledExchange = !!enabled;
      this.refresh();
      hideScrollArrows(this);
    }

    maxCols() {
      return 2;
    }

    _updateArrows() {
      hideScrollArrows(this);
    }
  }

  // ------------------------------------------------------------
  // Window: 交換所Bハブ
  // ------------------------------------------------------------
  class Window_ExchangeHub extends Window_Command {
    initialize(rect, hasPrize) {
      // prizeItems が空でもボタン自体は有効にする。
      // 設定が入っていない場合は、押したときにシーン側で理由を表示して戻す。
      this._hasPrize = true;
      super.initialize(rect);
      hideScrollArrows(this);
    }

    setHasPrize(hasPrize) {
      this._hasPrize = true;
      this.refresh();
      hideScrollArrows(this);
    }

    makeCommandList() {
      this.addCommand("COIN→G（換金）", "cashout");
      this.addCommand("COIN→景品", "prize", this._hasPrize);
      this.addCommand("戻る", "cancel");
    }

    _updateArrows() {
      hideScrollArrows(this);
    }
  }

  // ------------------------------------------------------------
  // Window: 景品リスト
  // ------------------------------------------------------------
  class Window_PrizeList extends Window_Command {
    initialize(rect, prizeItems) {
      this._prizeItems = prizeItems || [];
      super.initialize(rect);
    }

    setPrizeItems(prizeItems) {
      this._prizeItems = prizeItems || [];
      this.refresh();
    }

    makeCommandList() {
      this._prizeItems.forEach((pi, idx) => {
        const item = $dataItems[pi.itemId];
        const name = pi.name && pi.name.trim().length ? pi.name : (item ? item.name : `Item#${pi.itemId}`);
        const amountText = pi.amount > 1 ? `×${pi.amount}` : "";
        const enabled = coin() >= pi.coinCost;
        this.addCommand(`${name}${amountText}  -  ${pi.coinCost}COIN`, `buy_${idx}`, enabled);
      });
      this.addCommand("戻る", "cancel");
    }
  }

  // ------------------------------------------------------------
  // Base Scene: 共通レイアウト
  // ------------------------------------------------------------
  class Scene_ExchangeBase extends Scene_MenuBase {
    createCommonWindows(helpText) {
      this._helpH = this.calcWindowHeight(2, false);
      this._goldCoinH = this.calcWindowHeight(2, true);
      this._commandRows = 5;
      this._commandH = this.calcWindowHeight(this._commandRows, true);

      this._helpWindow = new Window_Help(new Rectangle(0, 0, Graphics.boxWidth, this._helpH));
      this.addWindow(this._helpWindow);
      this._helpWindow.setText(helpText || "");

      const gcW = Math.floor(Graphics.boxWidth * 0.34);
      this._goldCoinWindow = new Window_GoldCoin(
        new Rectangle(Graphics.boxWidth - gcW, this._helpH, gcW, this._goldCoinH)
      );
      this.addWindow(this._goldCoinWindow);
    }

    createStatusWindow() {
      const leftW = Graphics.boxWidth - this._goldCoinWindow.width;
      const availableH = Graphics.boxHeight - this._helpH - this._commandH;
      this._statusWindow = new Window_ExchangeStatus(new Rectangle(0, this._helpH, leftW, availableH));
      this.addWindow(this._statusWindow);
    }

    createIncDecWindow(onHandlers) {
      const leftW = Graphics.boxWidth - this._goldCoinWindow.width;
      const y = this._helpH + this._statusWindow.height;
      this._commandWindow = new Window_IncDecCommand(new Rectangle(0, y, leftW, this._commandH));
      this.addWindow(this._commandWindow);

      this._commandWindow.setHandler("plus1", onHandlers.plus1);
      this._commandWindow.setHandler("plus10", onHandlers.plus10);
      this._commandWindow.setHandler("plus100", onHandlers.plus100);
      this._commandWindow.setHandler("plus1000", onHandlers.plus1000);
      this._commandWindow.setHandler("minus1", onHandlers.minus1);
      this._commandWindow.setHandler("minus10", onHandlers.minus10);
      this._commandWindow.setHandler("minus100", onHandlers.minus100);
      this._commandWindow.setHandler("minus1000", onHandlers.minus1000);
      this._commandWindow.setHandler("exchange", onHandlers.exchange);
      this._commandWindow.setHandler("cancel", onHandlers.cancel);

      this._commandWindow.activate();
      this._commandWindow.select(0);
      hideScrollArrows(this._commandWindow);
    }
  }

  // ------------------------------------------------------------
  // Scene A: G→COIN
  // ------------------------------------------------------------
  class Scene_GoldToCoinExchange extends Scene_ExchangeBase {
    create() {
      super.create();
      this._coins = 0;

      const psrc = chooseParameterSourceRuntime();
      this._params = psrc.params;

      this.createCommonWindows("");
      this.createStatusWindow();
      this.createIncDecWindow({
        plus1: () => this.changeCoins(+1),
        plus10: () => this.changeCoins(+10),
        plus100: () => this.changeCoins(+100),
        plus1000: () => this.changeCoins(+1000),
        minus1: () => this.changeCoins(-1),
        minus10: () => this.changeCoins(-10),
        minus100: () => this.changeCoins(-100),
        minus1000: () => this.changeCoins(-1000),
        exchange: () => this.doExchange(),
        cancel: () => this.popScene()
      });

      this.refreshAll();
    }

    rateG() {
      return Math.max(1, Number(this._params.rateGoldPerCoin || 1000));
    }

    maxPerTx() {
      return Math.max(1, Number(this._params.maxCoinsPerTransaction || 999));
    }

    maxBuyableCoinsByGold() {
      const byGold = Math.floor($gameParty.gold() / this.rateG());
      return Math.max(0, Math.min(byGold, this.maxPerTx()));
    }

    rateText() {
      const r = this.rateG();
      return `${r}GでCOIN1枚（10000G→${Math.floor(10000 / r)}枚）`;
    }

    refreshAll() {
      const maxCoins = this.maxBuyableCoinsByGold();
      this._coins = Math.max(0, Math.min(maxCoins, this._coins));
      const needGold = this._coins * this.rateG();
      const ok = this._coins > 0 && $gameParty.gold() >= needGold;
      const maxText = maxCoins > 0 ? `最大 ${maxCoins}枚` : "Gが足りません";
      this._helpWindow.setText(`コインを購入する枚数をタップで調整してね。\n${this.rateText()} / ${maxText}`);
      this._statusWindow.setData({
        title: "購入するCOIN枚数",
        mode: "buy",
        qty: this._coins,
        max: maxCoins,
        value: needGold,
        note: ""
      });
      this._goldCoinWindow.refresh();
      this._commandWindow.setExchangeEnabled(ok);
      hideScrollArrows(this._commandWindow);
    }

    changeCoins(delta) {
      const maxCoins = this.maxBuyableCoinsByGold();
      const next = Math.max(0, Math.min(maxCoins, this._coins + delta));
      if (next !== this._coins) SoundManager.playCursor();
      this._coins = next;
      this.refreshAll();
      this._commandWindow.activate();
    }

    doExchange() {
      const needGold = this._coins * this.rateG();
      if (this._coins <= 0 || $gameParty.gold() < needGold) {
        SoundManager.playBuzzer();
        this.refreshAll();
        this._commandWindow.activate();
        return;
      }
      $gameParty.loseGold(needGold);
      addCoin(this._coins);
      SoundManager.playShop();
      this._coins = 0;
      this.refreshAll();
      this._commandWindow.activate();
      this._commandWindow.select(0);
    }
  }

  // ------------------------------------------------------------
  // Scene B1: COIN→G（換金）
  // ------------------------------------------------------------
  class Scene_CoinToGoldCashout extends Scene_ExchangeBase {
    create() {
      super.create();
      this._g = 0;
      const psrc = chooseParameterSourceRuntime();
      this._params = psrc.params;
      this.createCommonWindows(`換金するGをタップで調整してね。\n${CASHOUT_COIN_PER_G}COIN → 1G`);
      this.createStatusWindow();
      this.createIncDecWindow({
        plus1: () => this.changeGold(+1),
        plus10: () => this.changeGold(+10),
        plus100: () => this.changeGold(+100),
        plus1000: () => this.changeGold(+1000),
        minus1: () => this.changeGold(-1),
        minus10: () => this.changeGold(-10),
        minus100: () => this.changeGold(-100),
        minus1000: () => this.changeGold(-1000),
        exchange: () => this.doCashout(),
        cancel: () => this.popScene()
      });
      this.refreshAll();
    }

    maxPerTx() {
      return Math.max(1, Number(this._params.maxCoinsPerTransaction || 999));
    }

    maxCashoutGoldByCoin() {
      const canG = Math.floor(coin() / CASHOUT_COIN_PER_G);
      return Math.max(0, Math.min(canG, this.maxPerTx()));
    }

    refreshAll() {
      const maxG = this.maxCashoutGoldByCoin();
      this._g = Math.max(0, Math.min(maxG, this._g));
      const spendCoin = this._g * CASHOUT_COIN_PER_G;
      const ok = this._g > 0 && coin() >= spendCoin;
      this._statusWindow.setData({
        title: "換金して受け取るG",
        mode: "cashout",
        qty: this._g,
        max: maxG,
        value: spendCoin,
        note: `（消費は ${CASHOUT_COIN_PER_G}COIN × G）`
      });
      this._goldCoinWindow.refresh();
      this._commandWindow.setExchangeEnabled(ok);
      hideScrollArrows(this._commandWindow);
    }

    changeGold(delta) {
      const maxG = this.maxCashoutGoldByCoin();
      const next = Math.max(0, Math.min(maxG, this._g + delta));
      if (next !== this._g) SoundManager.playCursor();
      this._g = next;
      this.refreshAll();
      this._commandWindow.activate();
    }

    doCashout() {
      const spendCoin = this._g * CASHOUT_COIN_PER_G;
      if (this._g <= 0 || coin() < spendCoin) {
        SoundManager.playBuzzer();
        this.refreshAll();
        this._commandWindow.activate();
        return;
      }
      addCoin(-spendCoin);
      $gameParty.gainGold(this._g);
      SoundManager.playShop();
      this._g = 0;
      this.refreshAll();
      this._commandWindow.activate();
      this._commandWindow.select(0);
    }
  }

  // ------------------------------------------------------------
  // Scene B2-1: COIN→景品（個数選択）
  // ------------------------------------------------------------
  class Scene_PrizeQuantity extends Scene_ExchangeBase {
    static prepare(prizeIndex) {
      Scene_PrizeQuantity._nextPrizeIndex = prizeIndex;
    }

    create() {
      super.create();
      this._qty = 0;
      const psrc = chooseParameterSourceRuntime();
      this._params = psrc.params;
      this._prizeItems = psrc.prizeItems;
      this._prizeIndex = Number(Scene_PrizeQuantity._nextPrizeIndex || 0);

      const pi = this._prizeItems[this._prizeIndex];
      const item = pi ? $dataItems[pi.itemId] : null;
      const displayName = pi && pi.name && pi.name.trim().length ? pi.name : (item ? item.name : "景品");

      this.createCommonWindows(`交換する個数をタップで調整してね。\n${displayName}`);
      this.createStatusWindow();
      this.createIncDecWindow({
        plus1: () => this.changeQty(+1),
        plus10: () => this.changeQty(+10),
        plus100: () => this.changeQty(+100),
        plus1000: () => this.changeQty(+1000),
        minus1: () => this.changeQty(-1),
        minus10: () => this.changeQty(-10),
        minus100: () => this.changeQty(-100),
        minus1000: () => this.changeQty(-1000),
        exchange: () => this.doExchange(),
        cancel: () => this.popScene()
      });

      this.refreshAll();
    }

    maxPerTx() {
      return Math.max(1, Number(this._params.maxCoinsPerTransaction || 999));
    }

    maxQty() {
      this._prizeIndex = Number(Scene_PrizeQuantity._nextPrizeIndex || 0);
      const pi = this._prizeItems[this._prizeIndex];
      if (!pi) return 0;
      const item = $dataItems[pi.itemId];
      if (!item) return 0;

      const canByCoin = Math.floor(coin() / pi.coinCost);
      const maxByTx = this.maxPerTx();

      // 所持上限チェック（無駄交換を防ぐ）
      const maxHave = $gameParty.maxItems(item);
      const nowHave = $gameParty.numItems(item);
      const remain = Math.max(0, maxHave - nowHave);
      const maxByCap = Math.floor(remain / pi.amount);

      return Math.max(0, Math.min(canByCoin, maxByTx, maxByCap));
    }

    refreshAll() {
      this._prizeIndex = Number(Scene_PrizeQuantity._nextPrizeIndex || 0);
      const pi = this._prizeItems[this._prizeIndex];
      const item = pi ? $dataItems[pi.itemId] : null;
      const name = pi && pi.name && pi.name.trim().length ? pi.name : (item ? item.name : "景品");

      const maxQ = this.maxQty();
      this._qty = Math.max(0, Math.min(maxQ, this._qty));

      const spendCoin = pi ? this._qty * pi.coinCost : 0;
      const ok = !!pi && !!item && this._qty > 0 && coin() >= spendCoin;

      let note = pi ? `（必要は ${pi.coinCost}COIN × 個数）` : "";
      if (item && pi) {
        const maxHave = $gameParty.maxItems(item);
        const nowHave = $gameParty.numItems(item);
        if (maxHave - nowHave <= 0) note = "所持上限です";
      }

      this._statusWindow.setData({
        title: `${name}（交換する個数）`,
        mode: "prize",
        qty: this._qty,
        max: maxQ,
        value: spendCoin,
        note
      });

      this._goldCoinWindow.refresh();
      this._commandWindow.setExchangeEnabled(ok);
      hideScrollArrows(this._commandWindow);
    }

    changeQty(delta) {
      const maxQ = this.maxQty();
      const next = Math.max(0, Math.min(maxQ, this._qty + delta));
      if (next !== this._qty) SoundManager.playCursor();
      this._qty = next;
      this.refreshAll();
      this._commandWindow.activate();
    }

    doExchange() {
      this._prizeIndex = Number(Scene_PrizeQuantity._nextPrizeIndex || 0);
      const pi = this._prizeItems[this._prizeIndex];
      if (!pi) { SoundManager.playBuzzer(); return; }
      const item = $dataItems[pi.itemId];
      if (!item) { SoundManager.playBuzzer(); return; }

      const maxQ = this.maxQty();
      if (this._qty <= 0 || this._qty > maxQ) {
        SoundManager.playBuzzer();
        this.refreshAll();
        this._commandWindow.activate();
        return;
      }
      const spendCoin = this._qty * pi.coinCost;
      if (coin() < spendCoin) {
        SoundManager.playBuzzer();
        this.refreshAll();
        this._commandWindow.activate();
        return;
      }

      addCoin(-spendCoin);
      $gameParty.gainItem(item, pi.amount * this._qty);
      SoundManager.playShop();
      this._qty = 0;
      this.refreshAll();
      this._commandWindow.activate();
      this._commandWindow.select(0);
    }
  }

  // ------------------------------------------------------------
  // Scene B2: COIN→景品
  // ------------------------------------------------------------
  class Scene_CoinToPrize extends Scene_MenuBase {
    create() {
      super.create();

      const psrc = chooseParameterSourceRuntime();
      this._params = psrc.params;
      this._prizeItems = psrc.prizeItems;

      const helpH = this.calcWindowHeight(2, false);
      this._helpWindow = new Window_Help(new Rectangle(0, 0, Graphics.boxWidth, helpH));
      this.addWindow(this._helpWindow);
      this._helpWindow.setText("COINで景品と交換できます。欲しい景品をタップしてね。");

      const gcW = Math.floor(Graphics.boxWidth * 0.34);
      const gcH = this.calcWindowHeight(2, true);
      this._goldCoinWindow = new Window_GoldCoin(new Rectangle(Graphics.boxWidth - gcW, helpH, gcW, gcH));
      this.addWindow(this._goldCoinWindow);

      const leftW = Graphics.boxWidth - gcW;
      const wy = helpH;
      const wh = Graphics.boxHeight - wy;
      this._prizeWindow = new Window_PrizeList(new Rectangle(0, wy, leftW, wh), this._prizeItems);
      this.addWindow(this._prizeWindow);
      this._prizeWindow.setHandler("cancel", this.popScene.bind(this));
      this._prizeItems.forEach((_, i) => this._prizeWindow.setHandler(`buy_${i}`, () => this.openPrizeQty(i)));

      this.refreshAll();
      this._prizeWindow.activate();
      this._prizeWindow.select(0);
    }

    refreshAll() {
      this._goldCoinWindow.refresh();
      this._prizeWindow.refresh();
    }

    openPrizeQty(i) {
      const pi = this._prizeItems[i];
      if (!pi) { SoundManager.playBuzzer(); return; }
      const item = $dataItems[pi.itemId];
      if (!item) { SoundManager.playBuzzer(); return; }
      Scene_PrizeQuantity.prepare(i);
      SceneManager.push(Scene_PrizeQuantity);
    }
  }

  // ------------------------------------------------------------
  // Scene B0: ハブ
  // ------------------------------------------------------------
  class Scene_CoinExchangeHub extends Scene_MenuBase {
    create() {
      super.create();

      const helpH = this.calcWindowHeight(2, false);
      this._helpWindow = new Window_Help(new Rectangle(0, 0, Graphics.boxWidth, helpH));
      this.addWindow(this._helpWindow);
      this._helpWindow.setText("いらっしゃい。何と交換する？");

      const gcW = Math.floor(Graphics.boxWidth * 0.34);
      const gcH = this.calcWindowHeight(2, true);
      this._goldCoinWindow = new Window_GoldCoin(new Rectangle(Graphics.boxWidth - gcW, helpH, gcW, gcH));
      this.addWindow(this._goldCoinWindow);

      const leftW = Graphics.boxWidth - gcW;
      const wy = helpH;
      const wh = Graphics.boxHeight - wy;

      const psrc = chooseParameterSourceRuntime();
      this._hubWindow = new Window_ExchangeHub(new Rectangle(0, wy, leftW, wh), psrc.prizeItems.length > 0);
      this.addWindow(this._hubWindow);

      this._hubWindow.setHandler("cashout", () => SceneManager.push(Scene_CoinToGoldCashout));
      this._hubWindow.setHandler("prize", () => {
        const psrc = chooseParameterSourceRuntime();
        if (!psrc.prizeItems || psrc.prizeItems.length <= 0) {
          SoundManager.playBuzzer();
          this._helpWindow.setText("景品リストが未設定です。\nプラグイン管理で prizeItems を設定してね。");
          return;
        }
        SceneManager.push(Scene_CoinToPrize);
      });
      this._hubWindow.setHandler("cancel", this.popScene.bind(this));

      this.refreshAll();
      this._hubWindow.activate();
      this._hubWindow.select(0);
    }

    refreshAll() {
      const psrc = chooseParameterSourceRuntime();
      this._goldCoinWindow.refresh();
      this._hubWindow.setHasPrize(psrc.prizeItems.length > 0);
      this._hubWindow.refresh();
      hideScrollArrows(this._hubWindow);
    }
  }

  // ------------------------------------------------------------
  // イベント待機：交換所シーンが閉じるまで止める
  // ------------------------------------------------------------
  const WAIT_MODE = "cxs";
  const _GI_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
  Game_Interpreter.prototype.updateWaitMode = function() {
    if (this._waitMode === WAIT_MODE) {
      const s = SceneManager._scene;
      const active = s instanceof Scene_GoldToCoinExchange ||
        s instanceof Scene_CoinExchangeHub ||
        s instanceof Scene_CoinToGoldCashout ||
        s instanceof Scene_CoinToPrize ||
        s instanceof Scene_PrizeQuantity;
      if (active) return true;
      this._waitMode = "";
      return false;
    }
    return _GI_updateWaitMode.call(this);
  };

  // ------------------------------------------------------------
  // Plugin Commands
  // 重要：イベント側の「プラグイン名」が過去版(v1.xx等)のままでも動くように
  // Casino_ExchangeShop 系の全キーに対してコマンド登録する。
  // （コマンド未登録だと何も起きずイベントが先へ進み「また来いよ。」になる）
  // ------------------------------------------------------------
  function collectAllPluginKeysForCommand() {
    const keys = new Set();
    // 1) このファイルのキー
    keys.add(THIS_PLUGIN);
    // 2) ベース名
    keys.add("Casino_ExchangeShop");
    // 3) System.json($plugins) に載っているキー（ON/OFF問わず）
    if (Array.isArray(window.$plugins)) {
      for (const pl of window.$plugins) {
        if (pl && typeof pl.name === "string" && pl.name.startsWith("Casino_ExchangeShop")) {
          keys.add(pl.name);
        }
      }
    }
    // 4) PluginManager内部パラメータのキーも拾う
    const pm = PluginManager;
    const paramsObj = pm && pm._parameters ? pm._parameters : null;
    if (paramsObj && typeof paramsObj === "object") {
      for (const k of Object.keys(paramsObj)) {
        if (k && k.startsWith("Casino_ExchangeShop")) keys.add(k);
      }
    }
    return Array.from(keys);
  }

  function registerCommandsForKey(key) {
    PluginManager.registerCommand(key, "OpenGoldToCoinExchange", function() {
      SceneManager.push(Scene_GoldToCoinExchange);
      if (this && this.setWaitMode) this.setWaitMode(WAIT_MODE);
    });

    PluginManager.registerCommand(key, "OpenCoinExchangeHub", function() {
      SceneManager.push(Scene_CoinExchangeHub);
      if (this && this.setWaitMode) this.setWaitMode(WAIT_MODE);
    });
  }

  // 全キーに登録
  for (const key of collectAllPluginKeysForCommand()) {
    registerCommandsForKey(key);
  }
})();