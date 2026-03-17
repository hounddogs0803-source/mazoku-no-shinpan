/*:
 * @target MZ
 * @plugindesc HPレース型 擬似戦闘（STEP2: 要所だけ行動スロット） v0.87
 * @author ChatGPT
 *
 * @help
 * ■概要
 * - 専用画面でHPが自動で削り合う「HPレース」
 * - STEP2として、要所（チャンス/ピンチ）で一時停止し「行動スロット（選択UI）」を挟める
 * - タッチ/決定で選択でき、選択結果は一定時間のバフ/回復/一撃などで反映
 *
 * ■導入
 * 1) このファイルを /js/plugins/ に入れる（旧版はOFF推奨）
 * 2) プラグイン管理で ON
 * 3) イベントの「プラグインコマンド」を入れ直す（重要）
 *
 * ■v0.4h 変更点
 * - チャンス/ピンチ時に「行動スロット（選択UI）」を追加
 * - ダメージ倍率(damageScale)は継続（HPの減り調整）
 * - MZ環境で SoundManager.playVictory が存在しない場合に落ちない互換対応
 *
 * @param tickMs
 * @text 更新間隔(ms)
 * @type number
 * @min 16
 * @max 500
 * @default 50
 *
 * @param baseCoef
 * @text 基本係数(レース速度)
 * @type number
 * @decimals 3
 * @default 0.060
 *
 * @param damageScale
 * @text ダメージ倍率(全体)
 * @type number
 * @decimals 2
 * @min 0.05
 * @max 5.00
 * @default 1.80
 *
 * @param variancePct
 * @text 乱数ブレ(±%)
 * @type number
 * @min 0
 * @max 50
 * @default 8
 *
 * @param defCoef
 * @text 防御係数(DEFの効き)
 * @type number
 * @decimals 3
 * @default 0.350
 *
 * @param agiSpeedCoef
 * @text AGI係数(戦闘速度)
 * @type number
 * @decimals 3
 * @default 0.006
 *
 * @param lukCritBase
 * @text クリ率ベース(%)
 * @type number
 * @min 0
 * @max 50
 * @default 3
 *
 * @param lukCritCoef
 * @text LUK→クリ率係数(%/LUK)
 * @type number
 * @decimals 3
 * @default 0.060
 *
 * @param critMult
 * @text クリ倍率
 * @type number
 * @decimals 2
 * @default 1.60

 *
 * @param matDpsCoef
 * @text MAT→敵DPS%(係数)
 * @type number
 * @decimals 4
 * @default 0.0020
 *
 * @param mdfIncomingCoef
 * @text MDF→被DPS%(係数)
 * @type number
 * @decimals 4
 * @default 0.0015
 *
 * @param actorHpUpCoef
 * @text (DEF+MDF)→自HP(係数)
 * @type number
 * @decimals 4
 * @default 0.0015
 *
 * @param enemyHpDownCoef
 * @text (ATK+MAT)→敵HP(係数)
 * @type number
 * @decimals 4
 * @default 0.0015
 *
 * @param minIncomingMul
 * @text 被DPS%下限
 * @type number
 * @decimals 2
 * @default 0.40
 *
 * @param mpMissReduceMax
 * @text MP満タン時ハズレ軽減率
 * @type number
 * @decimals 2
 * @min 0
 * @max 0.95
 * @default 0.60

 *
 * @param minDps
 * @text 最小DPS(下限)
 * @type number
 * @decimals 3
 * @default 0.100
 *
 * @param enableActionSlot
 * @text 行動スロットを有効
 * @type boolean
 * @default true
 *
 * @param chanceHpThreshold
 * @text チャンス発生HP閾値(味方HP割合)
 * @type number
 * @decimals 2
 * @min 0.05
 * @max 0.95
 * @default 0.50
 *
 * @param chanceSlotBaseRate
 * @text チャンス出現率ベース(%)
 * @type number
 * @min 0
 * @max 100
 * @default 30
 *
 * @param chanceSlotMaxRate
 * @text チャンス出現率上限(%)
 * @type number
 * @min 0
 * @max 100
 * @default 50
 *
* @param slotBuffTicks
 * @text バフ継続(ティック数)
 * @type number
 * @min 10
 * @max 9999
 * @default 90
 *
 * @param slotCooldownTicks
 * @text 連続発生防止(ティック)
 * @type number
 * @min 0
 * @max 9999
 * @default 60

 *
 * @param slotRolling
 * @text 行動スロット: 流れる演出
 * @type boolean
 * @default true
 *
 * @param rollIntervalFrames
 * @text スロット流れ速度(フレーム)
 * @type number
 * @min 1
 * @max 60
 * @default 6
 *
 * @param rollMinFrames
 * @text 最低流れる時間(フレーム)
 * @type number
 * @min 0
 * @max 300
 * @default 6
 *
 *
 * @param resultFreezeTicks
 * @text 結果表示停止(ティック)
 * @type number
 * @min 0
 * @max 600
 * @default 120

 *
 * @param winGoldBase
 * @text 勝利報酬: G(固定)
 * @type number
 * @min 0
 * @default 10
 *
 * @param winGoldHpCoef
 * @text 勝利報酬: 敵HP×係数(G)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.020
 *
 * @param winGoldAtkCoef
 * @text 勝利報酬: 敵ATK×係数(G)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.500
 *
 * @param winGoldDefCoef
 * @text 勝利報酬: 敵DEF×係数(G)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.300
 *
 * @param winExpBase
 * @text 勝利報酬: EXP(固定)
 * @type number
 * @min 0
 * @default 10
 *
 * @param winExpHpCoef
 * @text 勝利報酬: 敵HP×係数(EXP)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.020
 *
 * @param winExpAtkCoef
 * @text 勝利報酬: 敵ATK×係数(EXP)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.500
 *
 * @param winExpDefCoef
 * @text 勝利報酬: 敵DEF×係数(EXP)
 * @type number
 * @decimals 3
 * @min 0
 * @default 0.300
 *
 * @param fruitItemIds
 * @text 勝利報酬: 果実アイテムID一覧(カンマ区切り)
 * @type string
 * @default 1
 *
 * @param fruitQty
 * @text 勝利報酬: 果実個数(確定)
 * @type number
 * @min 0
 * @default 1
 *
 * @param compItemIds
 * @text コンプアイテムID一覧(カンマ区切り)
 * @type string
 * @default
 *
 * @param compDropChance
 * @text コンプアイテム抽選(%)
 * @type number
 * @decimals 2
 * @min 0
 * @max 100
 * @default 5
 *
 * @param compDupGold
 * @text コンプ重複時のG変換
 * @type number
 * @min 0
 * @default 0
*
* @param compDropChanceR1
* @text コンプドロップ率(★)%
* @type number
* @min 0
* @max 100
* @default 20
*
* @param compDropChanceR2
* @text コンプドロップ率(★★)%
* @type number
* @min 0
* @max 100
* @default 8
*
* @param compDropChanceR3
* @text コンプドロップ率(★★★)%
* @type number
* @min 0
* @max 100
* @default 2
*
* @param compStatBonusR1
* @text コンプ: ステ補正(★)% 
* @type number
* @min 0
* @max 200
* @default 2
*
* @param compStatBonusR2
* @text コンプ: ステ補正(★★)% 
* @type number
* @min 0
* @max 200
* @default 5
*
* @param compStatBonusR3
* @text コンプ: ステ補正(★★★)% 
* @type number
* @min 0
* @max 200
* @default 10
*
* @param compGoldBonusR1
* @text コンプ: G補正(★)% 
* @type number
* @min 0
* @max 500
* @default 5
*
* @param compGoldBonusR2
* @text コンプ: G補正(★★)% 
* @type number
* @min 0
* @max 500
* @default 10
*
* @param compGoldBonusR3
* @text コンプ: G補正(★★★)% 
* @type number
* @min 0
* @max 500
* @default 20
*
* @param compFruitBonusR1
* @text コンプ: 果実+補正(★)% 
* @type number
* @min 0
* @max 500
* @default 5
*
* @param compFruitBonusR2
* @text コンプ: 果実+補正(★★)% 
* @type number
* @min 0
* @max 500
* @default 10
*
* @param compFruitBonusR3
* @text コンプ: 果実+補正(★★★)% 
* @type number
* @min 0
* @max 500
* @default 20
*
* @param compSlotBonusR1
* @text コンプ: スロ効果補正(★)% 
* @type number
* @min 0
* @max 500
* @default 5
*
* @param compSlotBonusR2
* @text コンプ: スロ効果補正(★★)% 
* @type number
* @min 0
* @max 500
* @default 12
*
* @param compSlotBonusR3
* @text コンプ: スロ効果補正(★★★)% 
* @type number
* @min 0
* @max 500
* @default 25

 *
 * @command StartHPRaceBattle
 * @text HPレース戦闘開始
 * @desc 専用画面でHPレース擬似戦闘を開始します（STEP2: 要所で行動スロット）
 *
 * @arg enemyName
 * @text 敵名
 * @type string
 * @default Enemy
 *
 * @arg enemyHp
 * @text 敵HP
 * @type number
 * @min 1
 * @default 1000
 *
 * @arg enemyAtk
 * @text 敵ATK
 * @type number
 * @min 0
 * @default 30
 *
 * @arg enemyDef
 * @text 敵DEF
 * @type number
 * @min 0
 * @default 20
 *
 * @arg enemyAgi
 * @text 敵AGI
 * @type number
 * @min 0
 * @default 20
 *
 * @arg enemyLuk
 * @text 敵LUK
 * @type number
 * @min 0
 * @default 10

 *
 * @arg enemyMat
 * @text 敵MAT
 * @type number
 * @min 0
 * @default 0
 *
 * @arg enemyMdf
 * @text 敵MDF
 * @type number
 * @min 0
 * @default 0
 *
 * @arg enemyMp
 * @text 敵MP(未使用でもOK)
 * @type number
 * @min 0
 * @default 0
 *
 * @arg enemyMaxMp
 * @text 敵最大MP(未使用でもOK)
 * @type number
 * @min 0
 * @default 0

 *
 * @arg backgroundPic
 * @text 背景ピクチャ名
 * @type string
 * @default
 *
 * @arg enemyPic
 * @text 敵ピクチャ名
 * @type string
 * @default
*
* @arg actorPic
 * @text 味方ピクチャ名（現在は無視され固定）
 * @type string
 * @default mogurinbattleface
*
* @arg dungeonTier
* @text ダンジョン難易度(1-3)
* @type number
* @min 1
* @max 3
* @default 1
*
* @arg enemyCompItemId
* @text 敵所持コンプアイテムID
* @type number
* @min 0
* @default 0
*
* @arg enemyCompRarity
* @text 敵所持レア(1-3)
* @type number
* @min 1
* @max 3
* @default 1
*
* @arg winGoldManual
* @text 勝利報酬G（手動・-1で自動）
* @type number
* @min -1
* @default -1
*
* @arg winExpManual
* @text 勝利経験値（手動・-1で自動）
* @type number
* @min -1
* @default -1
*
* @arg loseGoldManual
* @text 敗北で失うG（手動・-1で自動）
* @type number
* @min -1
* @default -1

 *
 * @arg winCommonEventId
 * @text 勝利コモンイベントID
 * @type common_event
 * @default 0
 *
 * @arg loseCommonEventId
 * @text 敗北コモンイベントID
 * @type common_event
 * @default 0
 */

(() => {
  "use strict";

  const PLUGIN_NAME = (() => {
    const cs = document.currentScript;
    if (cs && cs.src) {
      const m = cs.src.match(/([^\/\\]+)\.js$/);
      if (m) return m[1];
    }
    return "HPRace_BattleSystem_v0_3a";
  })();

  const params = PluginManager.parameters(PLUGIN_NAME);

  const P = {
    tickMs: Number(params.tickMs || 50),
    baseCoef: Number(params.baseCoef || 0.060),
    damageScale: Number(params.damageScale || 1.10),
    variancePct: Number(params.variancePct || 8),
    defCoef: Number(params.defCoef || 0.350),
    agiSpeedCoef: Number(params.agiSpeedCoef || 0.006),
    lukCritBase: Number(params.lukCritBase || 3),
    lukCritCoef: Number(params.lukCritCoef || 0.060),
    critMult: Number(params.critMult || 1.60),

    matDpsCoef: Number(params.matDpsCoef || 0.0020),
    mdfIncomingCoef: Number(params.mdfIncomingCoef || 0.0015),
    actorHpUpCoef: Number(params.actorHpUpCoef || 0.0015),
    enemyHpDownCoef: Number(params.enemyHpDownCoef || 0.0015),
    minIncomingMul: Number(params.minIncomingMul || 0.40),
    mpMissReduceMax: Number(params.mpMissReduceMax || 0.60),
    minDps: Number(params.minDps || 0.100),

    enableActionSlot: String(params.enableActionSlot || "true") === "true",
    chanceHpThreshold: Number(params.chanceHpThreshold || 0.50),
    chanceSlotBaseRate: Number(params.chanceSlotBaseRate || 30),
    chanceSlotMaxRate: Number(params.chanceSlotMaxRate || 50),
    slotBuffTicks: Number(params.slotBuffTicks || 90),
    slotCooldownTicks: Number(params.slotCooldownTicks || 60),
    slotRolling: String(params.slotRolling || "true") === "true",
    rollIntervalFrames: Number(params.rollIntervalFrames || 6),
    rollMinFrames: Number(params.rollMinFrames || 6),
    resultFreezeTicks: Number(params.resultFreezeTicks || 24),
 
    mpMaxForFullEffect: Number(params.mpMaxForFullEffect || 100),

    winGoldBase: Number(params.winGoldBase || 0),
    winGoldHpCoef: Number(params.winGoldHpCoef || 0),
    winGoldAtkCoef: Number(params.winGoldAtkCoef || 0),
    winGoldDefCoef: Number(params.winGoldDefCoef || 0),

    winExpBase: Number(params.winExpBase || 10),
    winExpHpCoef: Number(params.winExpHpCoef || 0.020),
    winExpAtkCoef: Number(params.winExpAtkCoef || 0.500),
    winExpDefCoef: Number(params.winExpDefCoef || 0.300),
    fruitItemIds: String(params.fruitItemIds || ""),
    fruitQty: Number(params.fruitQty || 0),
    compItemIds: String(params.compItemIds || ""),
    compDropChance: Number(params.compDropChance || 0),
    compDupGold: Number(params.compDupGold || 0),

compDropChanceR1: Number(params.compDropChanceR1 || 20),
compDropChanceR2: Number(params.compDropChanceR2 || 8),
compDropChanceR3: Number(params.compDropChanceR3 || 2),

compStatBonusR1: Number(params.compStatBonusR1 || 2),
compStatBonusR2: Number(params.compStatBonusR2 || 5),
compStatBonusR3: Number(params.compStatBonusR3 || 10),

compGoldBonusR1: Number(params.compGoldBonusR1 || 5),
compGoldBonusR2: Number(params.compGoldBonusR2 || 10),
compGoldBonusR3: Number(params.compGoldBonusR3 || 20),

compFruitBonusR1: Number(params.compFruitBonusR1 || 5),
compFruitBonusR2: Number(params.compFruitBonusR2 || 10),
compFruitBonusR3: Number(params.compFruitBonusR3 || 20),

compSlotBonusR1: Number(params.compSlotBonusR1 || 5),
compSlotBonusR2: Number(params.compSlotBonusR2 || 12),
compSlotBonusR3: Number(params.compSlotBonusR3 || 25),

  };

  // --- MZ互換：MVの SoundManager.playVictory() が無い環境向け ---
  if (typeof SoundManager.playVictory !== "function") {
    SoundManager.playVictory = function() {
      if ($dataSystem && $dataSystem.victoryMe) {
        AudioManager.playMe($dataSystem.victoryMe);
      }
    };
  
  // --- MZ互換：MVの SoundManager.playDefeat() が無い環境向け ---
  if (typeof SoundManager.playDefeat !== "function") {
    SoundManager.playDefeat = function() {
      if ($dataSystem) {
        if ($dataSystem.defeatMe) {
          AudioManager.playMe($dataSystem.defeatMe);
          return;
        }
        if ($dataSystem.gameoverMe) {
          AudioManager.playMe($dataSystem.gameoverMe);
          return;
        }
      }
    };
  }

}

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }
  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }


  // Resolve database object by ID (items -> weapons -> armors).
  function resolveLootObject(id) {
    const n = Math.max(0, Number(id || 0) | 0);
    if (!n) return null;
    if (typeof $dataItems !== "undefined" && $dataItems && $dataItems[n]) return $dataItems[n];
    if (typeof $dataWeapons !== "undefined" && $dataWeapons && $dataWeapons[n]) return $dataWeapons[n];
    if (typeof $dataArmors !== "undefined" && $dataArmors && $dataArmors[n]) return $dataArmors[n];
    return null;
  }

  function hasLootObject(obj) {
    try {
      return !!(obj && $gameParty && typeof $gameParty.hasItem === "function" && $gameParty.hasItem(obj, true));
    } catch(e) {
      return false;
    }
  }

  function randFloat(a, b) { return a + Math.random() * (b - a); }

// --- Comps (所持効果アイテム) ---
// アイテムのメモ欄に以下を付ける：
// <CompType:HP|MP|ATK|DEF|MAT|MDF|AGI|LUK|GOLD|FRUIT|SLOT>
// <CompRarity:1|2|3>
function parseCompBonusesFromParty() {
  const out = {
    statMul: { hp: 1, mp: 1, atk: 1, def: 1, mat: 1, mdf: 1, agi: 1, luk: 1 },
    goldMul: 1,
    fruitExtraChance: 0, // +1個の期待値（0.0〜）
    slotPowerMul: 1, // スロ効果倍率
  };

  if (!$gameParty || !$gameParty.items) return out;
  const items = $gameParty.items();
  if (!items || !items.length) return out;

  const statPct = {
    1: (P.compStatBonusR1 || 0) / 100,
    2: (P.compStatBonusR2 || 0) / 100,
    3: (P.compStatBonusR3 || 0) / 100,
  };
  const goldPct = {
    1: (P.compGoldBonusR1 || 0) / 100,
    2: (P.compGoldBonusR2 || 0) / 100,
    3: (P.compGoldBonusR3 || 0) / 100,
  };
  const fruitPct = {
    1: (P.compFruitBonusR1 || 0) / 100,
    2: (P.compFruitBonusR2 || 0) / 100,
    3: (P.compFruitBonusR3 || 0) / 100,
  };
  const slotPct = {
    1: (P.compSlotBonusR1 || 0) / 100,
    2: (P.compSlotBonusR2 || 0) / 100,
    3: (P.compSlotBonusR3 || 0) / 100,
  };

  // 1アイテム=1効果（同じアイテムを複数持っても重ねない方針：所持判定だけ）
  const seen = new Set();
  for (const it of items) {
    if (!it || !it.id) continue;
    if (seen.has(it.id)) continue;
    if (!it.meta) continue;

    const t = String(it.meta.CompType || "").toUpperCase();
    const r = clamp(Number(it.meta.CompRarity || 0) || 0, 1, 3) | 0;
    if (!t || !r) continue;
    seen.add(it.id);

    const s = statPct[r] || 0;
    if (t === "HP") out.statMul.hp *= (1 + s);
    else if (t === "MP") out.statMul.mp *= (1 + s);
    else if (t === "ATK") out.statMul.atk *= (1 + s);
    else if (t === "DEF") out.statMul.def *= (1 + s);
    else if (t === "MAT") out.statMul.mat *= (1 + s);
    else if (t === "MDF") out.statMul.mdf *= (1 + s);
    else if (t === "AGI") out.statMul.agi *= (1 + s);
    else if (t === "LUK") out.statMul.luk *= (1 + s);
    else if (t === "GOLD") out.goldMul *= (1 + (goldPct[r] || 0));
    else if (t === "FRUIT") out.fruitExtraChance += (fruitPct[r] || 0);
    else if (t === "SLOT") out.slotPowerMul *= (1 + (slotPct[r] || 0));
  }
  return out;
}



// --- Chance+% (行動スロット出現率補正) ---
// 所持しているだけで有効（重複は1回のみ）
// メモ欄： <ChancePlus:10>  → チャンス出現率 +10(%)
// 対象：アイテム / 武器 / 防具（$gameParty.allItems()）
function parseChancePlusFromParty() {
  let sum = 0;
  if (!$gameParty || !$gameParty.allItems) return 0;

  const all = $gameParty.allItems();
  if (!all || !all.length) return 0;

  const seen = new Set();
  for (const it of all) {
    if (!it || !it.meta) continue;
    const kind = (it.itypeId ? "I" : it.wtypeId ? "W" : it.atypeId ? "A" : "X");
    const key = kind + ":" + String(it.id || 0);
    if (seen.has(key)) continue;
    seen.add(key);

    const v = Number(it.meta.ChancePlus || 0);
    if (Number.isFinite(v)) sum += v;
  }
  return sum;
}
  function effectivePower(atk, targetDef) {
    const raw = atk - targetDef * P.defCoef;
    return Math.max(1, raw);
  }
  function critChancePct(luk, bonusPct) {
    const c = P.lukCritBase + luk * P.lukCritCoef + (bonusPct || 0);
    return clamp(c, 0, 50);
  }
  function rateByAgi(agi) {
    // AGI is for battle SPEED only (does not affect results)
    return Math.max(0.5, 1 + agi * P.agiSpeedCoef);
  }

  function calcDps(attacker, defender, extra) {
    const pow = effectivePower(attacker.atk, defender.def);
    const base = pow * P.baseCoef;
    const varRange = P.variancePct / 100;
    const variance = randFloat(1 - varRange, 1 + varRange);

    let dps = base * variance;

    const bonusCrit = extra?.critBonusPct || 0;
    const cPct = critChancePct(attacker.luk, bonusCrit);
    const isCrit = Math.random() < (cPct / 100);
    if (isCrit) dps *= P.critMult;

    dps = Math.max(P.minDps, dps);

    const dpsMul = extra?.dpsMul ?? 1.0;
    dps *= Math.max(0, dpsMul);

    return { dps, isCrit, critPct: cPct };
  }


  function expectedDps(attacker, defender, extra) {
    // Deterministic expected DPS (no variance roll, expected crit multiplier)
    const pow = effectivePower(attacker.atk, defender.def);
    const base = pow * P.baseCoef;
    const bonusCrit = extra?.critBonusPct || 0;
    const cPct = critChancePct(attacker.luk, bonusCrit);
    const critFactor = 1 + (cPct / 100) * (P.critMult - 1);
    let dps = base * critFactor;
    dps = Math.max(P.minDps, dps);
    const dpsMul = extra?.dpsMul ?? 1.0;
    dps *= Math.max(0, dpsMul);
    return { dps, critPct: cPct };
  }


  class HPRaceUnit {
    constructor(name, hp, atk, def, agi, luk, mat, mdf, mp, maxMp) {
      this.name = name;
      this.maxHp = Math.max(1, hp);
      this.hp = this.maxHp;
      this.atk = Math.max(0, atk);
      this.def = Math.max(0, def);
      this.agi = Math.max(0, agi);
      this.luk = Math.max(0, luk);
      this.mat = Math.max(0, mat || 0);
      this.mdf = Math.max(0, mdf || 0);
      this.maxMp = Math.max(0, maxMp || 0);
      this.mp = clamp(Number(mp || 0), 0, this.maxMp);
    }
    hpRate() { return this.hp / this.maxHp; }
    isDead() { return this.hp <= 0; }
  }

  class HPRaceBattleState {
    constructor(actorUnit, enemyUnit, opts) {
      this.actor = actorUnit;
      this.enemy = enemyUnit;
      this.backgroundPic = opts.backgroundPic || "";
      this.enemyPic = opts.enemyPic || "";
      this.actorPic = opts.actorPic || "";
      this.winCommonEventId = Number(opts.winCommonEventId || 0);
      this.loseCommonEventId = Number(opts.loseCommonEventId || 0);

      // snapshot of party gold at battle start (for stable loss display)
      this.partyGoldSnapshot = Number.isFinite(Number(opts.partyGoldSnapshot)) ? Math.max(0, Math.floor(Number(opts.partyGoldSnapshot))) : null;


// --- manual rewards (set via plugin command; -1 means auto) ---
this.manualWinGold = Number.isFinite(Number(opts.winGoldManual)) ? Number(opts.winGoldManual) : -1;
this.manualWinExp  = Number.isFinite(Number(opts.winExpManual))  ? Number(opts.winExpManual)  : -1;
this.manualLoseGold= Number.isFinite(Number(opts.loseGoldManual))? Number(opts.loseGoldManual): -1;
// rewards / comps
this.dungeonTier = clamp(Number(opts.dungeonTier || 1) || 1, 1, 3);
this.enemyCompItemId = Math.max(0, Number(opts.enemyCompItemId || 0) || 0);
this.enemyCompRarity = clamp(Number(opts.enemyCompRarity || 1) || 1, 1, 3);

this.compBonus = opts.compBonus || null; // { goldMul, fruitExtraChance, slotPowerMul, statMul... }
this.rewardGoldCache = 0;

      this.chanceRatePct = clamp(Number(opts.chanceRatePct || 0), 0, 100);

      this.lastActorDps = 0;
      this.lastEnemyDps = 0;
      this.lastActorCrit = false;
      this.lastEnemyCrit = false;
      this.lastActorCritPct = 0;

      this.flagChance = false;
      this.flagPinch = false;
      this._pendingQueue = [];
      this._prevEnemyRate = 1.0;
      this._prevActorRate = 1.0;

      // --- STEP2: 行動スロット用 ---
      this.chanceChecked = false; // HP50%跨ぎ時に抽選したか
      this.chanceWon = false;     // 抽選当選したか
      this.chanceDone = false;    // スロットを1回表示したか
      this.slotCooldown = 0;

      this.actorDpsMul = 1.0;
      this.enemyDpsMul = 1.0;
      this.actorCritBonusPct = 0;
      this.incomingMul = 1.0; // 敵→味方ダメージ倍率

      // --- base scaling (HP) and base multipliers (DPS%) ---
      const a = this.actor;
      const e = this.enemy;

      // HP: (DEF+MDF) increases own HP, (ATK+MAT) compresses opponent HP
      const actorHpMul = 1 + (a.def + a.mdf) * P.actorHpUpCoef;
      const actorHpDiv = 1 + (e.atk + e.mat) * P.enemyHpDownCoef;
      a.maxHp = Math.max(1, Math.floor(a.maxHp * Math.max(0.1, actorHpMul) / Math.max(0.1, actorHpDiv)));
      a.hp = a.maxHp;

      const enemyHpMul = 1 + (e.def + e.mdf) * P.actorHpUpCoef;
      const enemyHpDiv = 1 + (a.atk + a.mat) * P.enemyHpDownCoef;
      e.maxHp = Math.max(1, Math.floor(e.maxHp * Math.max(0.1, enemyHpMul) / Math.max(0.1, enemyHpDiv)));
      e.hp = e.maxHp;

      // DPS%: attacker MAT raises outgoing DPS%, defender MDF lowers incoming DPS%
      const atkMulA = 1 + a.mat * P.matDpsCoef;
      const defMulE = clamp(1 - e.mdf * P.mdfIncomingCoef, P.minIncomingMul, 1.0);
      const atkMulE = 1 + e.mat * P.matDpsCoef;
      const defMulA = clamp(1 - a.mdf * P.mdfIncomingCoef, P.minIncomingMul, 1.0);

      this.baseActorToEnemyMul = Math.max(0, atkMulA) * Math.max(0, defMulE);
      this.baseEnemyToActorMul = Math.max(0, atkMulE) * Math.max(0, defMulA);

      // backward compatibility fields (not used directly)
      this.baseActorDpsMul = this.baseActorToEnemyMul;
      this.baseEnemyDpsMul = this.baseEnemyToActorMul;
      this.baseIncomingMul = 1.0;

      this.buffTicks = 0;
      this.buffLabel = "";
    }
  }

  class Sprite_HpBar extends Sprite {
    constructor(w, h) {
      super();
      this._w = w;
      this._h = h;
      this.bitmap = new Bitmap(w, h);
      this._rate = 1.0;
      this._label = "";
    }
    setLabel(text) { this._label = String(text || ""); }
    setRate(rate) { this._rate = clamp(rate, 0, 1); }
    redraw() {
      const b = this.bitmap;
      b.clear();
      b.fillRect(0, 0, this._w, this._h, "rgba(0,0,0,0.6)");
      b.strokeRect(0, 0, this._w, this._h, "rgba(255,255,255,0.8)");
      const innerW = this._w - 4;
      const innerH = this._h - 4;
      const fillW = Math.floor(innerW * this._rate);
      b.fillRect(2, 2, fillW, innerH, "rgba(255,255,255,0.85)");
      b.fontSize = 16;
      b.textColor = "#ffffff";
      b.drawText(this._label, 6, 0, this._w - 12, this._h, "left");
    }
    update() {
      super.update();
      this.redraw();
    }
  }

  
  class Sprite_StopButton extends Sprite_Clickable {
    constructor(width, height) {
      super();
      this._w = width;
      this._h = height;
      this.bitmap = new Bitmap(width, height);
      this._enabled = true;
      this._label = "STOP";
      this._hint = "";
      this._blink = 0;
      this.redraw();
    }

    setEnabled(v) { this._enabled = !!v; this.redraw(); }
    setHint(text) { this._hint = String(text || ""); this.redraw(); }
    setLabel(text) { this._label = String(text || "STOP"); this.redraw(); }

    redraw() {
      const b = this.bitmap;
      b.clear();
      const bg = this._enabled ? "rgba(20,120,140,0.95)" : "rgba(80,80,80,0.75)";
      const bd = "rgba(255,255,255,0.35)";
      b.fillRect(0, 0, this._w, this._h, bg);
      // border
      b.fillRect(0, 0, this._w, 2, bd);
      b.fillRect(0, this._h-2, this._w, 2, bd);
      b.fillRect(0, 0, 2, this._h, bd);
      b.fillRect(this._w-2, 0, 2, this._h, bd);

      b.fontSize = 30;
      b.textColor = "#ffffff";
      const labelH = 36;
      const hintH  = 22;
      const gap = 6;
      const total = labelH + gap + hintH;
      const top = Math.floor((this._h - total) / 2);
      const labelY = Math.max(0, top);
      const hintY  = Math.max(0, top + labelH + gap);
      b.drawText(this._label, 0, labelY, this._w, labelH, "center");

      b.fontSize = 16;
      b.textColor = "rgba(255,255,255,0.9)";
      b.drawText(this._hint, 0, hintY, this._w, hintH, "center");
    }

    update() {
      super.update();
      if (!this.visible) return;
      // small blink when enabled
      if (this._enabled) {
        this._blink = (this._blink + 1) % 30;
        this.opacity = this._blink < 15 ? 255 : 235;
      } else {
        this.opacity = 200;
      }
    }

    onClick() {
      if (!this._enabled) return;
      if (this._onClick) this._onClick();
    }

    setClickHandler(fn) { this._onClick = fn; }
  }
class Window_HPRaceInfo extends Window_Base {
    initialize(rect) {
      Window_Base.prototype.initialize.call(this, rect);
      this._state = null;
      this._needRefresh = true;
      this._headline = "";
    }
    setState(state) { this._state = state; this._needRefresh = true; }
    setHeadline(text) { this._headline = String(text || ""); this._needRefresh = true; }
    refresh() {
      this.contents.clear();
      if (!this._state) return;

      const s = this._state;
      const a = s.actor;
      const e = s.enemy;

      let y = 0;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("HPレース（STEP2）", 0, y, this.innerWidth);
      y += 28;

      if (this._headline) {
        this.changeTextColor(ColorManager.crisisColor());
        this.drawText(this._headline, 0, y, this.innerWidth);
        y += 26;
      }

      this.resetTextColor();
      this.drawText(a.name + "  HP " + Math.ceil(a.hp) + "/" + a.maxHp, 0, y, this.innerWidth);
      y += 24;
      this.drawText("MP " + Math.ceil(a.mp) + "/" + a.maxMp + "  MAT " + a.mat + "  MDF " + a.mdf, 0, y, this.innerWidth);
      y += 24;
      this.drawText(e.name + "  HP " + Math.ceil(e.hp) + "/" + e.maxHp, 0, y, this.innerWidth);
      y += 28;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("直近DPS", 0, y, this.innerWidth);
      y += 24;

      this.resetTextColor();
      const ac = s.lastActorCrit ? " (CRIT)" : "";
      const ec = s.lastEnemyCrit ? " (CRIT)" : "";
      this.drawText("味方 → 敵: " + s.lastActorDps.toFixed(2) + ac, 0, y, this.innerWidth);
      y += 22;
      this.drawText("敵 → 味方: " + s.lastEnemyDps.toFixed(2) + ec, 0, y, this.innerWidth);
      y += 24;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("バフ", 0, y, this.innerWidth);
      y += 22;

      this.resetTextColor();
      const left = Math.max(0, s.buffTicks);
      const label = s.buffLabel ? (s.buffLabel + "  残" + left) : "なし";
      this.drawText(label, 0, y, this.innerWidth);
      y += 26;

      this.changeTextColor(ColorManager.systemColor());
      this.drawText("操作", 0, y, this.innerWidth);
      y += 22;

      this.resetTextColor();
      this.drawText("キャンセル: 戦闘中断（マップへ戻る）", 0, y, this.innerWidth);

      this._needRefresh = false;
    }
    update() {
      Window_Base.prototype.update.call(this);
      if (!this._state) return;
      if (this._needRefresh || Graphics.frameCount % 10 === 0) this.refresh();
    }
  }

  
  
  class Window_SlotResult extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.openness = 0;
      this.hide();
      this._text = "";
    }
    setText(main) {
      this._text = String(main || "");
      this.refresh();
    }
    lineHeight() {
      // Use font size for accurate vertical centering (MZ default is fixed 36)
      return Math.max(24, (this.contents && this.contents.fontSize ? this.contents.fontSize : 36) + 8);
    }
    refresh() {
      this.contents.clear();
      this.contents.fontSize = 52;
      const lh = this.lineHeight();
      const y = Math.floor((this.contentsHeight() - lh) / 2);
      this.drawText(this._text, 0, y, this.contentsWidth(), "center");
    }
    showOpen() { this.show(); this.open(); this.openness = 255; }
    hideClose() { this.close(); this.hide(); }
  }
class Window_HPRaceAction extends Window_Command {
    initialize(rect) {
      this._mode = "chance"; // chance | pinch
      this._rolling = false;
      this._rollCounter = 0;
      this._minRollLeft = 0;
      Window_Command.prototype.initialize.call(this, rect);
      this.openness = 0;
      this.deactivate();
      this.hide();
    }

    setMode(mode) {
      this._mode = mode === "pinch" ? "pinch" : "chance";
      this.refresh();
      this.select(0);
    }

    setBattleState(state) { this._battleState = state || null; }

    currentSymbol() {
      // Weighted random draw (MP reduces miss weight)
      const list = this._list || [];
      if (!list.length) return "miss";

      // 旧ピンチスロットの配当テーブルをそのまま使う
      const baseWeights = { jackpot: 3, guard: 6, heal: 6, counter: 5, miss: 8 };

      let mpPower = 0;
      const maxFor = Math.max(1, Number(P.mpMaxForFullEffect || 100));
      if (this._battleState && this._battleState.actor && this._battleState.actor.maxMp >= 0) {
        mpPower = clamp(this._battleState.actor.maxMp / maxFor, 0, 1);
      }
      const missReduce = clamp(P.mpMissReduceMax || 0, 0, 0.95);
      const missMul = clamp(1 - mpPower * missReduce, 0.05, 1.0);

      const weights = list.map(cmd => {
        const sym = cmd.symbol;
        let w = Number(baseWeights[sym] ?? 1);
        if (sym === "miss") w *= missMul;
        if (w <= 0) w = 0;
        return w;
      });

      let total = weights.reduce((a,b)=>a+b, 0);
      if (total <= 0) return list[this.index()].symbol;

      let r = Math.random() * total;
      for (let i=0;i<weights.length;i++){
        r -= weights[i];
        if (r <= 0) return list[i].symbol;
      }
      return list[list.length-1].symbol;
    }


    // --- slot-like rolling ---
    startRolling() {
      this._rolling = !!P.slotRolling;
      this._rollCounter = 0;
      this._minRollLeft = Math.max(0, P.rollMinFrames | 0);
    }
    isRolling() { return this._rolling; }
    canStop() { return !this._rolling || this._minRollLeft <= 0; }
    stopRolling() { this._rolling = false; }

    update() {
      Window_Command.prototype.update.call(this);
      if (!this.visible || !this.active) return;

      if (this._rolling) {
        if (this._minRollLeft > 0) this._minRollLeft--;
        this._rollCounter++;
        const interval = Math.max(1, P.rollIntervalFrames | 0);
        if (this._rollCounter >= interval) {
          this._rollCounter = 0;
          const max = this.maxItems();
          if (max > 0) {
            const next = (this.index() + 1) % max;
            this.select(next);
          }
        }
      }
    }

    windowWidth() { return this.width; }
    numVisibleRows() { return 5; }

    itemTextAlign() { return "center"; }

    makeCommandList() {
      // 旧ピンチスロットをそのまま使用（表示名だけ「チャンス」）
      this.addCommand("大当たり（大回復）", "jackpot");
      this.addCommand("ガード（被ダメ軽減）", "guard");
      this.addCommand("回復（HP回復）", "heal");
      this.addCommand("反撃（攻+防 小）", "counter");
      this.addCommand("ハズレ（被ダメUP）", "miss");
    }
  }


  
  function parseIdList(str) {
    const s = String(str || "").trim();
    if (!s) return [];
    return s.split(",").map(x => Number(x.trim())).filter(n => Number.isFinite(n) && n > 0);
  }

  function pickRandom(arr) {
    if (!arr || arr.length === 0) return 0;
    return arr[(Math.random() * arr.length) | 0];
  }

  function applyWinRewards(state) {
    // 勝利報酬（G＋果実確定）＋コンプアイテム判定
    if (!state) return;

    const e = state.enemy || {};
    const gold = Math.max(0, Math.floor(
      (P.winGoldBase || 0) +
      (P.winGoldHpCoef || 0) * (Number(e.maxHp || 0)) +
      (P.winGoldAtkCoef || 0) * (Number(e.atk || 0)) +
      (P.winGoldDefCoef || 0) * (Number(e.def || 0))
    ));

    if (gold > 0 && $gameParty && $gameParty.gainGold) $gameParty.gainGold(gold);

    // 果実（確定）
    const fruitIds = parseIdList(P.fruitItemIds);
    const fruitQty = Math.max(0, Number(P.fruitQty || 0) | 0);
    if (fruitQty > 0 && fruitIds.length > 0 && $dataItems && $gameParty && $gameParty.gainItem) {
      const id = pickRandom(fruitIds);
      const item = $dataItems[id];
      if (item) $gameParty.gainItem(item, fruitQty);
    }

    // コンプアイテム（確率）
    const chance = clamp(Number(P.compDropChance || 0), 0, 100) / 100;
    const compIds = parseIdList(P.compItemIds);
    if (chance > 0 && compIds.length > 0 && Math.random() < chance && $dataItems && $gameParty) {
      // 未所持から抽選（なければ重複扱い）
      const notOwned = compIds.filter(id => {
        const it = $dataItems[id];
        return it && !$gameParty.hasItem(it, true);
      });
      const pickFrom = notOwned.length > 0 ? notOwned : compIds;
      const id = pickRandom(pickFrom);
      const item = $dataItems[id];
      if (item) {
        if ($gameParty.hasItem(item, true)) {
          const g = Math.max(0, Number(P.compDupGold || 0) | 0);
          if (g > 0) $gameParty.gainGold(g);
        } else {
          $gameParty.gainItem(item, 1);
        }
      }
    }
  }

  // 勝利/敗北の報酬表示ウィンドウ（タップで閉じる）
  class Window_HPRaceReward extends Window_Base {
    initialize(rect) {
      super.initialize(rect);
      this.openness = 0;
      this._data = null;
      this._title = "";
// Make the reward window easy to read (opaque background).
// Some windowskins have built-in translucency, so we render our own solid
// background sprite and hide the default _backSprite.
this.opacity = 255;
this.backOpacity = 255;
this.contentsOpacity = 255;

this._createSolidBack();

      this.refresh();
    }

    // Hide the default window background (windowskin) – we use our own solid sprite.
    _refreshBack() {
      if (this._backSprite) this._backSprite.visible = false;
      this._refreshSolidBack();
    }

    _createSolidBack() {
      // Place it behind everything inside the window
      this._solidBackSprite = new Sprite(new Bitmap(this.width, this.height));
      this._solidBackSprite.x = 0;
      this._solidBackSprite.y = 0;
      this._solidBackSprite.opacity = 255;
      this._solidBackSprite.visible = true;
      this.addChildAt(this._solidBackSprite, 0);
      this._refreshSolidBack();
      // Ensure default back sprite is hidden
      if (this._backSprite) this._backSprite.visible = false;
    }

    _refreshSolidBack() {
      if (!this._solidBackSprite) return;
      const w = this.width;
      const h = this.height;
      const bmp = this._solidBackSprite.bitmap;
      if (bmp.width !== w || bmp.height !== h) {
        bmp.resize(w, h);
      } else {
        bmp.clear();
      }
      // Fully opaque dark background
      bmp.fillRect(0, 0, w, h, "#000000");
      this._solidBackSprite.opacity = 255;
    }

    update() {
      super.update();
      // Keep our solid background in sync with window size
      if (this._solidBackSprite) this._refreshSolidBack();
      if (this._backSprite) this._backSprite.visible = false;
    }

    updateAndFit(title, data) {
      this._title = String(title || "");
      this._data = data || null;
      this.fitToContent();
      this.refresh();
    }

    // --- sizing helpers ---
    _layout() {
      return {
        titleFont: 52,
        bodyFont: 26,
        hintFont: 24,
        topGap: 12,     // prevents title clipping
        titleGap: 12,
        rowGap: 6,
        iconGap: 40,
        labelW: 90,
        leftPad: 8,
        // allow the window to shrink when rewards are short
        minInnerW: 340 - this.padding * 2,
        // keep a reasonable upper bound so it doesn't feel too wide
        maxInnerW: Math.min(Graphics.width - 40, 620) - this.padding * 2,
      };
    }

    calcRequiredInnerHeight() {
  const L = this._layout();
  const d = this._data || {};
  const titleH = L.titleFont + L.titleGap + L.topGap;
  const rowH = L.bodyFont + L.rowGap;
  const hintH = L.hintFont + L.rowGap + 2;

  // Lose mode: title + 1 message line + hint (tight)
  if (d && d.mode === "lose") {
    return titleH + rowH + hintH + 10;
  }

  // Win mode: "獲得" + item + gold + exp + hint
  return titleH + rowH * 4 + hintH + 6;
}

    calcRequiredInnerWidth() {
      const L = this._layout();
      const d = this._data || {};
      const fruit = d.fruit || null;

      const prevSize = this.contents.fontSize;

      // Title width
      this.contents.fontSize = L.titleFont;
      const titleW = this.textWidth(this._title || "");

// Lose mode: width based on message + hint
if (d && d.mode === "lose") {
  this.contents.fontSize = L.bodyFont;
  const loseGold = Math.max(0, Math.floor(Number(d.loseGold || 0) || 0));
  const msgW = this.textWidth(`${loseGold}G失った・・・`);
  this.contents.fontSize = L.hintFont;
  const hintW = this.textWidth("タップで閉じる");
  this.contents.fontSize = prevSize;
  const need = Math.ceil(Math.max(titleW, msgW, hintW) + 24);
  return clamp(need, L.minInnerW, L.maxInnerW);
}

      // Body widths
      this.contents.fontSize = L.bodyFont;
      const labelW = L.labelW;
      const left = L.leftPad;

      let maxW = 0;

      // "獲得"
      maxW = Math.max(maxW, left + this.textWidth("獲得"));

      // Fruit line: "果実:" + icon + name + qty
      const fruitLabel = "アイテム:";
      let fruitText = "なし";
      if (fruit && fruit.item) {
        const rawName = (fruit.item && fruit.item.name) ? String(fruit.item.name) : "";
        const shownName = rawName ? rawName : ("ID:" + (fruit.id || 0));
        if (fruit.owned) {
          fruitText = shownName + "（獲得済み）";
        } else {
          fruitText = shownName + " ×" + (fruit.qty | 0);
        }
      }
      const fruitLineW = left + labelW + 4 + L.iconGap + this.textWidth(fruitText);
      maxW = Math.max(maxW, fruitLineW);

      // Gold line
      const goldText = `+${Math.max(0, d.gold | 0)}`;
      const goldLineW = left + labelW + 4 + this.textWidth(goldText);
      maxW = Math.max(maxW, goldLineW);

      // Exp line
      const expText = `+${Math.max(0, d.exp | 0)}`;
      const expLineW = left + labelW + 4 + this.textWidth(expText);
      maxW = Math.max(maxW, expLineW);

      // Hint
      this.contents.fontSize = L.hintFont;
      const hintW = this.textWidth("タップで閉じる");
      maxW = Math.max(maxW, hintW);

      this.contents.fontSize = prevSize;

      // Add a small right margin so it doesn't feel cramped
      const need = Math.ceil(Math.max(titleW, maxW) + 12);
      return clamp(need, L.minInnerW, L.maxInnerW);
    }

    fitToContent() {
      if (!this.contents) this.createContents();

      const pad2 = this.padding * 2;

      const needInnerH = this.calcRequiredInnerHeight();
      const needH = needInnerH + pad2;

      const needInnerW = this.calcRequiredInnerWidth();
      const needW = needInnerW + pad2;

      const maxH = Math.max(200, Graphics.height - 40);
      const newH = Math.min(maxH, Math.max(needH, 200));

      const maxW = Math.max(360, Graphics.width - 40);
      const newW = Math.min(maxW, Math.max(needW, 360));

      if (newW !== this.width || newH !== this.height) {
        const x = Math.floor((Graphics.width - newW) / 2);
        const y = Math.floor((Graphics.height - newH) / 2);
        this.move(x, y, newW, newH);
        this.createContents();
        this._refreshSolidBack();
      } else {
        // re-center (in case resolution changed)
        this.x = Math.floor((Graphics.width - this.width) / 2);
        this.y = Math.floor((Graphics.height - this.height) / 2);
      }
    }

    setTitle(title) {
      this._title = String(title || "");
      this.fitToContent();
      this.refresh();
    }

    setData(data) {
      this._data = data || null;
      this.fitToContent();
      this.refresh();
    }

    refresh() {
      this.contents.clear();
      const L = this._layout();
      const pad = L.leftPad;
      const w = this.innerWidth;
      let y = 0;

      // Title (center) - move down slightly to avoid clipping
      y += L.topGap;
      this.contents.fontSize = L.titleFont;
      this.changeTextColor(ColorManager.normalColor());
      this.drawText(this._title || "", 0, y, w, "center");

      y += L.titleFont + L.titleGap;

      // Body
      this.contents.fontSize = L.bodyFont;

      const d = this._data || {};
      // Lose mode: message centered, hint at bottom
if (d && d.mode === "lose") {
  const loseGold = Math.max(0, Math.floor(Number(d.loseGold || 0) || 0));

  const innerH = this.innerHeight;
  const hintH = L.hintFont + L.rowGap + 2;

  // message area between current y and hint line
  const messageTop = y;
  const messageH = Math.max(0, innerH - (messageTop + hintH + 8));
  const msgY = messageTop + Math.floor((messageH - L.bodyFont) / 2);

  this.changeTextColor(ColorManager.crisisColor());
  this.drawText(`${loseGold}G失った・・・`, 0, msgY, w, "center");
  this.resetTextColor();

  // hint at bottom
  const hintY = innerH - hintH;
  this.contents.fontSize = L.hintFont;
  this.changeTextColor(ColorManager.systemColor());
  this.drawText("タップで閉じる", 0, hintY, w, "center");
  this.resetTextColor();
  this.contents.fontSize = $gameSystem ? $gameSystem.mainFontSize() : 26;
  return;
} else {

        this.changeTextColor(ColorManager.systemColor());
        this.drawText("獲得", pad, y, w - pad * 2, "left");
        this.resetTextColor();
        y += L.bodyFont + L.rowGap;

      const fruit = d.fruit || null;

      // item line
      this.drawText("アイテム:", pad, y, L.labelW, "left");
      if (fruit && fruit.item) {
        const iconX = pad + L.labelW + 4;
        const iconY = y + 2;
        this.drawIcon(fruit.item.iconIndex || 0, iconX, iconY);
        const rawName = (fruit.item && fruit.item.name) ? String(fruit.item.name) : "";
        const shownName = rawName ? rawName : ("ID:" + (fruit.id || 0));
        const txt = fruit.owned ? (shownName + "（獲得済み）") : (shownName + " ×" + (fruit.qty | 0));
        this.drawText(txt, iconX + L.iconGap, y, w - (iconX + L.iconGap) - pad, "left");
      } else {
        this.drawText("なし", pad + L.labelW + 4, y, w - (pad + L.labelW + 4) - pad, "left");
      }
      y += L.bodyFont + L.rowGap;

      // gold
      this.drawText("G:", pad, y, L.labelW, "left");
      this.drawText(`+${Math.max(0, d.gold | 0)}`, pad + L.labelW + 4, y, w - (pad + L.labelW + 4) - pad, "left");
      y += L.bodyFont + L.rowGap;

      // exp
      this.drawText("経験値:", pad, y, L.labelW, "left");
      this.drawText(`+${Math.max(0, d.exp | 0)}`, pad + L.labelW + 4, y, w - (pad + L.labelW + 4) - pad, "left");
      y += L.bodyFont + L.rowGap + 6;
      }


      // hint
      this.contents.fontSize = L.hintFont;
      this.changeTextColor(ColorManager.systemColor());
      this.drawText("タップで閉じる", 0, y, w, "center");
      this.resetTextColor();
      this.contents.fontSize = $gameSystem ? $gameSystem.mainFontSize() : 26;
    }
  }

class Scene_HPRaceBattle extends Scene_Base {

    // --- safety: ensure window layer & addWindow exist even if engine plugins modify Scene_Base ---
    createWindowLayerSafe() {
      if (this._windowLayer) return;
      if (typeof Scene_Base.prototype.createWindowLayer === "function") {
        Scene_Base.prototype.createWindowLayer.call(this);
      } else {
        // minimal window layer fallback
        this._windowLayer = new WindowLayer();
        this.addChild(this._windowLayer);
      }
    }
    addWindowSafe(win) {
      if (!win) return;
      if (!this._windowLayer) this.createWindowLayerSafe();
      if (typeof Scene_Base.prototype.addWindow === "function") {
        Scene_Base.prototype.addWindow.call(this, win);
      } else if (this._windowLayer && this._windowLayer.addChild) {
        this._windowLayer.addChild(win);
      } else {
        this.addChild(win);
      }
    }

    create() {
      Scene_Base.prototype.create.call(this);

      this._state = $gameTemp._hpraceBattleState || null;
      $gameTemp._hpraceBattleState = null;

      this._accumMs = 0;
      this._lastTime = performance.now();
      this._finishWait = 0;
      this._isWin = false;
      this._isSlotOpen = false;
      if (this._stopButton) this._stopButton.visible = false;
      this._freezeTicks = 0;
      this._enemyShake = 0;

      this._bgSprite = new Sprite();
      this.addChild(this._bgSprite);

      // Flash overlay for jackpot/miss
      this._flashSprite = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._flashSprite.bitmap.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(255,255,255,1)");
      this._flashSprite.opacity = 0;
      this._flashSprite.blendMode = 1; // ADD
      this.addChild(this._flashSprite);
      this._flashTicks = 0;
      this._flashKind = "";

      this._enemySprite = new Sprite();
      this.addChild(this._enemySprite);

      this._actorSprite = new Sprite();
      this.addChild(this._actorSprite);

      this._barActor = new Sprite_HpBar(420, 26);
      this._barEnemy = new Sprite_HpBar(420, 26);
      this.addChild(this._barActor);
      this.addChild(this._barEnemy);

      // Ensure WindowLayer is on top of sprites (must be created after addChild sprites)
      this.createWindowLayerSafe();
      // In some environments, WindowLayer might be under other sprites depending on creation order.
      // Force it to be the last child so windows are visible.
      if (this._windowLayer && this.children && this.children[this.children.length - 1] !== this._windowLayer) {
        this.removeChild(this._windowLayer);
        this.addChild(this._windowLayer);
      }

      const ww = 560;
      const wh = 250;
      const wx = 10;
      const wy = Graphics.height - wh - 10;
      this._infoWindow = new Window_HPRaceInfo(new Rectangle(wx, wy, ww, wh));
      this._infoWindow.show();
      this.addWindowSafe(this._infoWindow);

      // 行動スロット（選択ウィンドウ）
      const sw = 520;
      const sh = this.calcWindowHeight(6, true);
      const sx = Math.floor((Graphics.width - sw) / 2);
      const sy = Math.floor((Graphics.height - sh) / 2);
      this._actionWindow = new Window_HPRaceAction(new Rectangle(sx, sy, sw, sh));
      this._actionWindow.setHandler("ok", this.onActionOk.bind(this));
      this._actionWindow.setHandler("cancel", this.onActionCancel.bind(this));
      this.addWindowSafe(this._actionWindow);

      // Result window (shows what was selected)
      const rw = 420;
      const rh = 108;
      const rx = Math.floor((Graphics.width - rw) / 2);
            const ry = Math.floor(Graphics.height * 0.18);
this._resultWindow = new Window_SlotResult(new Rectangle(rx, ry, rw, rh));
      this.addWindowSafe(this._resultWindow);

      // Reward window (win summary, tap to close)
      // Start with a reasonable size; the window will auto-fit to its contents.
      const pw = Math.min(Graphics.width - 40, 620);
      const ph = 220;
      const px = Math.floor((Graphics.width - pw) / 2);
      const py = Math.floor((Graphics.height - ph) / 2);
      this._rewardWindow = new Window_HPRaceReward(new Rectangle(px, py, pw, ph));
      this._rewardWindow.hide();
      this.addWindowSafe(this._rewardWindow);
      this._rewardWait = false;

      // STOP button (touch-friendly)
      this._stopButton = new Sprite_StopButton(180, 124);
      this._stopButton.x = Graphics.width - 200;
      this._stopButton.y = Graphics.height - 160;
      this._stopButton.visible = false;
      this._stopButton.setClickHandler(() => this.onStopButton());
      this.addChild(this._stopButton);

      this._barActor.x = 20; this._barActor.y = 20;
      this._barEnemy.x = 20; this._barEnemy.y = 54;

      this._enemySprite.x = Graphics.width * 0.70;
      this._enemySprite.y = Graphics.height * 0.38;
      this._enemySprite.anchor.set(0.5, 0.5);

      this._actorSprite.x = Graphics.width * 0.30;
      this._actorSprite.y = Graphics.height * 0.38;
      this._actorSprite.anchor.set(0.5, 0.5);

      if (this._state) {
        this._infoWindow.setState(this._state);
        this.refreshVisuals(true);
      } else {
        const b = new Bitmap(Graphics.width, Graphics.height);
        b.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(0,0,0,1)");
        this._bgSprite.bitmap = b;
      }
    }

    refreshVisuals(forceLoad) {
      if (!this._state) return;
      const s = this._state;

      if (forceLoad) {
        if (s.backgroundPic) this._bgSprite.bitmap = ImageManager.loadPicture(s.backgroundPic);
        else {
          const b = new Bitmap(Graphics.width, Graphics.height);
          b.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(0,0,0,1)");
          this._bgSprite.bitmap = b;
        }

        if (s.enemyPic) this._enemySprite.bitmap = ImageManager.loadFace(s.enemyPic);
        else {
          const b2 = new Bitmap(260, 260);
          b2.fillRect(0, 0, 260, 260, "rgba(255,255,255,0.15)");
          b2.strokeRect(0, 0, 260, 260, "rgba(255,255,255,0.5)");
          b2.drawText("ENEMY", 0, 0, 260, 260, "center");
          this._enemySprite.bitmap = b2;
        }
      }

        // actor picture (optional)
        if (this._actorSprite) {
          if (s.actorPic) this._actorSprite.bitmap = ImageManager.loadFace(s.actorPic);
          else this._actorSprite.bitmap = null;
        }

      this._barActor.setLabel(s.actor.name + " HP");
      this._barEnemy.setLabel(s.enemy.name + " HP");
      this._barActor.setRate(s.actor.hpRate());
      this._barEnemy.setRate(s.enemy.hpRate());
    }

    currentTickMs() {
      if (!this._state) return P.tickMs;
      const aAgi = this._state.actor ? this._state.actor.agi : 0;
      const spd = clamp(rateByAgi(aAgi), 0.5, 2.5);
      // Faster feel, but results are unchanged (just runs ticks faster in real time)
      return clamp(P.tickMs / spd, 16, 200);
    }

battleSpeedFactor() {
  // AGIは「結果に影響しない」＝時間の進みだけ速くする
  const s = this._state;
  if (!s || !s.actor) return 1.0;
  const agi = Math.max(0, Number(s.actor.agi) || 0);
  const coef = Number(P.agiSpeedCoef || 0);
  const f = 1 + agi * coef;
  return clamp(f, 0.5, 3.0);
}


    update() {
      Scene_Base.prototype.update.call(this);
      this.updateResultFlash();

      if (!this._state) {
        if (Input.isTriggered("cancel") || TouchInput.isCancelled()) SceneManager.pop();
        return;
      }

      if (this._stopButton && !this._isSlotOpen) { this._stopButton.visible = false; this._stopButton.setEnabled(false); }


      // Reward summary waiting (tap/ok/cancel to close)
      if (this._rewardWait) {
        if (this._rewardWindow) {
          this._rewardWindow.show();
          if (this._rewardWindow.open) this._rewardWindow.open();
        }
        const trig = (TouchInput.isTriggered && TouchInput.isTriggered()) || Input.isTriggered("ok") || Input.isTriggered("cancel") || (TouchInput.isCancelled && TouchInput.isCancelled());
        if (trig) {
          SoundManager.playOk();
          this._rewardWait = false;
          if (this._rewardWindow) { this._rewardWindow.close(); this._rewardWindow.hide(); }
          this.popAndReserve();
        }
        return;
      }

      if (this._finishWait > 0) {
        this._finishWait--;
        if (this._finishWait === 0) this.popAndReserve();
        return;
      }

      // 行動スロット中はウィンドウが自前で入力処理する（レースは止める）
      if (this._isSlotOpen) {
        // STOPボタンは「押せる時だけ」表示
        if (this._stopButton && this._actionWindow) {
          const pressable = this._actionWindow.isRolling() || this._actionWindow.active;
          this._stopButton.visible = !!pressable;
          this._stopButton.setEnabled(!!pressable);
        }
        this.refreshVisuals(false);
        return;
      }

      // 結果表示中：ウィンドウは出すがレースは止めない
      if (this._freezeTicks > 0) {
        this._freezeTicks--;
        if (this._freezeTicks === 0 && this._resultWindow) {
          this._resultWindow.close();
          this._resultWindow.hide();
        }
      }

      if (Input.isTriggered("cancel") || TouchInput.isCancelled()) {
        SoundManager.playCancel();
        SceneManager.pop();
        return;
      }

      const now = performance.now();
      const dt = now - this._lastTime;
      this._lastTime = now;

      this._accumMs += dt * this.battleSpeedFactor();
      const tickMs = this.currentTickMs();
      while (this._accumMs >= tickMs) {
        this._accumMs -= tickMs;
        this.updateRaceTick();
        if (this.checkEnd()) return;
        this.checkActionSlotTrigger();
        if (this._isSlotOpen) return;
      }

      this.refreshVisuals(false);
    }

    tickBuffs() {
      const s = this._state;
      if (s.slotCooldown > 0) s.slotCooldown--;
      if (s.buffTicks > 0) {
        s.buffTicks--;
        if (s.buffTicks === 0) {
          s.actorDpsMul = 1.0;
          s.enemyDpsMul = 1.0;
          s.actorCritBonusPct = 0;
          s.incomingMul = 1.0;
          s.buffLabel = "";
        }
      }
    }

    updateRaceTick() {
      const s = this._state;
      const a = s.actor;
      const e = s.enemy;

      this.tickBuffs();

      const r1 = calcDps(a, e, { dpsMul: s.actorDpsMul, critBonusPct: s.actorCritBonusPct });
      const r2 = calcDps(e, a, { dpsMul: s.enemyDpsMul, critBonusPct: 0 });

      s.lastActorDps = r1.dps;
      s.lastEnemyDps = r2.dps;
      s.lastActorCrit = r1.isCrit;
      s.lastEnemyCrit = r2.isCrit;
      s.lastActorCritPct = r1.critPct;

      const scale = Math.max(0, P.damageScale);
      e.hp = Math.max(0, e.hp - r1.dps * scale);
      a.hp = Math.max(0, a.hp - r2.dps * scale * Math.max(0, (s.baseIncomingMul || 1.0) * s.incomingMul));      const curEnemyRate = e.hpRate();
      const curActorRate = a.hpRate();

      // Flags for UI headline
      s.flagChance = (curActorRate <= P.chanceHpThreshold);
      s.flagPinch  = false;

      // Crossing detection (HP50%): 1回だけ抽選して、当選したらキューに積む
      const thr = clamp(Number(P.chanceHpThreshold || 0.50), 0.05, 0.95);
      if (!s.chanceChecked && s._prevActorRate > thr && curActorRate <= thr) {
        s.chanceChecked = true;
        const r = clamp(Number(s.chanceRatePct || 0), 0, 100);
        s.chanceWon = (Math.random() * 100) < r;
        if (s.chanceWon && !s._pendingQueue.includes("chance")) s._pendingQueue.push("chance");
      }

      // keep for compatibility (not used)
      s._prevEnemyRate = curEnemyRate;
      s._prevActorRate = curActorRate;
    }

    checkActionSlotTrigger() {
      if (!P.enableActionSlot) return;
      const s = this._state;

      // 既にスロットが開いている場合は開かない（キューは updateRaceTick で貯まる）
      if (this._isSlotOpen) return;

      if (!s._pendingQueue || s._pendingQueue.length === 0) return;

      // 連続発生防止（ただし今回は1回限りなので基本不要だが、保険）
      if (s.slotCooldown > 0) return;

      const mode = s._pendingQueue.shift();
      if (mode !== "chance") return;

      // 抽選に当たっていない、または既に1回表示済みなら何もしない
      if (!s.chanceWon || s.chanceDone) return;

      s.chanceDone = true;
      this.openActionSlot("chance");
      return;
    }


    openActionSlot(mode) {
      // 既に結果ウィンドウが出ている場合、次のスロット表示に被らないよう即座に閉じる
      if (this._freezeTicks > 0) this._freezeTicks = 0;
      if (this._resultWindow && this._resultWindow.visible) {
        this._resultWindow.close();
        this._resultWindow.hide();
      }

      this._isSlotOpen = true;
      this._actionMode = mode;

      this._infoWindow.setHeadline("チャンス！ STOPで確定");

      this._actionWindow.setBattleState(this._state);
      this._actionWindow.setMode(mode);
      this._actionWindow.setBattleState(this._state);
      this._actionWindow.startRolling();
      if (this._stopButton) {
        this._stopButton.visible = true;
        this._stopButton.setEnabled(true);
        this._stopButton.setHint("タップで停止");
      }
      this._actionWindow.show();
      this._actionWindow.openness = 255;
      this._actionWindow.activate();
      this._actionWindow.refresh();

      SoundManager.playOk();
    }

    closeActionSlot(freezeForResult) {
      this._actionWindow.deactivate();
      if (this._stopButton) { this._stopButton.visible = false; this._stopButton.setEnabled(false); }
      this._actionWindow.close();
      this._actionWindow.hide();
      this._infoWindow.setHeadline("");
      this._isSlotOpen = false;
      // 入力中に時間が進みすぎないよう、タイマーをリセット
      this._lastTime = performance.now();
      this._accumMs = 0;
      // 連続発生防止
      this._state.slotCooldown = Math.max(0, P.slotCooldownTicks);
    }

    
    onStopButton() {
      if (!this._isSlotOpen) return;
      // If still in minimum roll, allow stop immediately on this click.
      if (this._actionWindow && this._actionWindow.isRolling()) {
        this._actionWindow._minRollLeft = 0;
      }
      this.onActionOk();
    
    }
    startResultFlash(kind) {
      this._flashKind = String(kind || "");
      this._flashTicks = (this._flashKind === "jackpot") ? 12 : 8;
      if (this._flashSprite) this._flashSprite.opacity = 90;
      // tiny shake for excitement (local sprite shake)
      this._enemyShake = (this._flashKind === "jackpot") ? 12 : 8;
    }

    updateResultFlash() {
      if (this._enemyShake > 0 && this._enemySprite) {
        this._enemyShake--;
        const amp = (this._flashKind === "jackpot") ? 3 : 2;
        this._enemySprite.x += (Math.random() * 2 - 1) * amp;
        this._enemySprite.y += (Math.random() * 2 - 1) * amp;
        // pull back toward base position a bit
        this._enemySprite.x = (this._enemySprite.x * 0.85) + (Graphics.width * 0.70 * 0.15);
        this._enemySprite.y = (this._enemySprite.y * 0.85) + (Graphics.height * 0.38 * 0.15);
      }

      if (this._flashTicks > 0 && this._flashSprite) {
        this._flashTicks--;
        // fade out
        const fade = (this._flashKind === "jackpot") ? 10 : 16;
        this._flashSprite.opacity = Math.max(0, this._flashSprite.opacity - fade);
        if (this._flashTicks === 0) this._flashSprite.opacity = 0;
      }
    }

    showSlotResult(symbol, mode) {
      if (!this._resultWindow) return;
      const label = this.actionLabel(symbol, mode);

      // 結果は「選ばれたやつ」1行で強調表示（2行目なし）
      this._resultWindow.setText(label);

      // 見出しは情報ウィンドウ側で出す（大当たり/ハズレ/見送り）
      if (symbol === "jackpot") this._infoWindow.setHeadline("大当たり!!");
      else if (symbol === "miss") this._infoWindow.setHeadline("ハズレ…");
      else if (symbol === "none") this._infoWindow.setHeadline("見送り");
      else this._infoWindow.setHeadline("STOP!");

      // 派手演出（大当たり）
      if (symbol === "jackpot") {
        this.startResultFlash("jackpot");
        SoundManager.playRecovery();
      } else if (symbol === "miss") {
        this.startResultFlash("miss");
        SoundManager.playBuzzer();
      }
      this._resultWindow.show();
      if (this._resultWindow.open) this._resultWindow.open();
      this._freezeTicks = Math.max(1, P.resultFreezeTicks | 0);
    }

    actionLabel(symbol, mode) {
      const table = {
        jackpot: "大回復",
        guard: "ガード（被ダメ軽減）",
        heal: "回復（HP回復）",
        counter: "反撃（攻+防 小）",
        miss: "被ダメUP",
        none: "見送り"
      };
      return table[symbol] || String(symbol);
    }
onActionOk() {
      // slot-like: while rolling, OK/STOP stops immediately (one tap).
      if (this._actionWindow.isRolling()) {
        // If still in minimum roll, consume this press to allow stop right now.
        this._actionWindow._minRollLeft = 0;
        this._actionWindow.stopRolling();
      }
      const sym = this._actionWindow.currentSymbol();
      this.applyAction(sym, this._actionMode);
      SoundManager.playOk();
      this.showSlotResult(sym, this._actionMode);
      this.closeActionSlot(true);
    }

    onActionCancel() {
      // タッチ/右クリック等でキャンセルされたら「何もしない」扱い
      this.applyAction("none", this._actionMode);
      SoundManager.playCancel();
      this.showSlotResult("none", this._actionMode);
      this.closeActionSlot(true);
    }

    applyAction(symbol, mode) {
      const s = this._state;
      const a = s.actor;
      const e = s.enemy;
      const slotMul = (s.compBonus && s.compBonus.slotPowerMul) ? Math.max(0, Number(s.compBonus.slotPowerMul)) : 1.0;

      // 共通：既存バフを上書きする（STEP2は単純さ優先）
      const setBuff = (label, ticks, opts) => {
  const slotMul = (s.compBonus && s.compBonus.slotPowerMul) ? Math.max(0, Number(s.compBonus.slotPowerMul)) : 1.0;
  s.buffLabel = label;
  s.buffTicks = Math.max(0, ticks);
  s.actorDpsMul = (opts.actorDpsMul ?? 1.0) * slotMul;
  s.enemyDpsMul = (opts.enemyDpsMul ?? 1.0);
  s.actorCritBonusPct = (opts.actorCritBonusPct ?? 0) * slotMul;
  s.incomingMul = (opts.incomingMul ?? 1.0);
};

      if (true) {
        switch (symbol) {
          case "jackpot": {
            const heal = Math.floor(a.maxHp * 0.50 * slotMul);
            a.hp = Math.min(a.maxHp, a.hp + Math.max(1, heal));
            setBuff("大当たり: 大回復", Math.floor(P.slotBuffTicks * 1.1), { incomingMul: 0.60, actorDpsMul: 1.25 });
            break;
          }
          case "guard":
            setBuff("ガード: 被ダメ軽減", P.slotBuffTicks, { incomingMul: 0.55 });
            break;
          case "heal": {
            const heal = Math.floor(a.maxHp * 0.35 * slotMul);
            a.hp = Math.min(a.maxHp, a.hp + Math.max(1, heal));
            setBuff("回復", Math.floor(P.slotBuffTicks * 0.7), { incomingMul: 0.80 });
            break;
          }
          case "counter": {
            const burst = Math.max(1, Math.floor(e.maxHp * 0.03 * slotMul));
            e.hp = Math.max(0, e.hp - burst);
            setBuff("反撃: 強", Math.floor(P.slotBuffTicks * 0.95), { actorDpsMul: 1.90, incomingMul: 0.75 });
            break;
          }
          case "miss":
            setBuff("ハズレ: 被ダメUP", Math.floor(P.slotBuffTicks * 0.8), { incomingMul: 1.45 });
            break;
          default:
            // none
            break;
        }
      
      }
    }

    checkEnd() {
      const s = this._state;
      if (s.enemy.isDead() && s.actor.isDead()) { this.finishBattle(false); return true; }
      if (s.enemy.isDead()) { this.finishBattle(true); return true; }
      if (s.actor.isDead()) { this.finishBattle(false); return true; }
      return false;
    }

    finishBattle(isWin) {
      this._isWin = isWin;

      // 終了時の表示
      // 勝利時は「報酬まとめウィンドウ」でタイトル表示するため、ここでは二重表示を避ける。
      // 敗北時は「損失まとめウィンドウ」で表示する。
      // （表示タイミングは後段の openLoseSummary() に統一）
      if (isWin) SoundManager.playVictory();
      else { if (SoundManager.playDefeat) SoundManager.playDefeat(); else if ($dataSystem && $dataSystem.defeatMe) AudioManager.playMe($dataSystem.defeatMe); else if ($dataSystem && $dataSystem.gameoverMe) AudioManager.playMe($dataSystem.gameoverMe); }

      // 画面復帰は少し待つ（演出表示中は update が freezeTicks で止まる）
      if (isWin) {
        this.rollWinRewardsCache();
        this.openRewardSummary();
        return;
      } else {
        this.rollLosePenaltyCache();
        this.openLoseSummary();
        return;
      }
    }

    rollLosePenaltyCache() {
      const s = this._state;
      if (!s) return;
      if (s._loseRolled) return;
      s._loseRolled = true;

      // Penalty: manualLoseGold (>=0) else (winGold × 2). WinGold uses manualWinGold if set.
const mLose = Number(s.manualLoseGold);
const mWinG = Number(s.manualWinGold);
const baseWinGold = (isFinite(mWinG) && mWinG >= 0) ? Math.floor(mWinG) : this.calcWinGold();
s.winGoldCacheForLose = baseWinGold;

const penalty = (isFinite(mLose) && mLose >= 0) ? Math.floor(mLose) : Math.floor(baseWinGold * 2);
s.loseGoldCache = Math.max(0, penalty);
}

    openLoseSummary() {
      const s = this._state;
      if (!s || !this._rewardWindow) return;

      // Ensure penalty is rolled
      this.rollLosePenaltyCache();

            let loseGold = Math.max(0, Math.floor(Number(s.loseGoldCache || 0) || 0));
// 表示は「設定/計算されたペナルティ額」をそのまま表示（所持Gに依存して0にならないようにする）
const data = { mode: "lose", loseGold };

      if (this._rewardWindow.updateAndFit) {
        this._rewardWindow.updateAndFit("敗北…", data);
      } else {
        this._rewardWindow.setTitle("敗北…");
        this._rewardWindow.setData(data);
      }
      this._rewardWindow.show();
      this._rewardWindow.open();
      this._rewardWait = true;
    }


    calcWinGold() {
  const s = this._state;
  if (!s) return 0;
  const e = s.enemy;
  let g = 0;
  g += Number(P.winGoldBase || 0);
  g += Math.floor((Number(P.winGoldHpCoef || 0)) * (Number(e.maxHp || 0)));
  g += Math.floor((Number(P.winGoldAtkCoef || 0)) * (Number(e.atk || 0) + Number(e.mat || 0)));
  g += Math.floor((Number(P.winGoldDefCoef || 0)) * (Number(e.def || 0) + Number(e.mdf || 0)));
  g = Math.max(0, Math.floor(g));

  const mul = (s.compBonus && s.compBonus.goldMul) ? Math.max(0, Number(s.compBonus.goldMul)) : 1.0;
  g = Math.floor(g * mul);
  return Math.max(0, g);
}

    calcWinExp() {
  const s = this._state;
  if (!s) return 0;
  const e = s.enemy;
  let xp = 0;
  xp += Number(P.winExpBase || 0);
  xp += Math.floor((Number(P.winExpHpCoef || 0)) * (Number(e.maxHp || 0)));
  xp += Math.floor((Number(P.winExpAtkCoef || 0)) * (Number(e.atk || 0) + Number(e.mat || 0)));
  xp += Math.floor((Number(P.winExpDefCoef || 0)) * (Number(e.def || 0) + Number(e.mdf || 0)));
  xp = Math.max(0, Math.floor(xp));
  return xp;
}



    rollWinRewardsCache() {
      const s = this._state;
      if (!s) return;
      if (s._rewardRolled) return;
      s._rewardRolled = true;

      // --- rewards (manual override if >=0) ---
const mwg = Number(s.manualWinGold);
const mwe = Number(s.manualWinExp);
s.rewardGoldCache = (isFinite(mwg) && mwg >= 0) ? Math.floor(mwg) : this.calcWinGold();
s.rewardExpCache  = (isFinite(mwe) && mwe >= 0) ? Math.floor(mwe) : this.calcWinExp();
// === Item drop roll (unified) ===
      const rarity = clamp(Number(s.enemyCompRarity || 1) || 1, 1, 3);
      const fixedId = Math.max(0, Number(s.enemyCompItemId || 0) | 0);

      // Candidate list (from parameters)
      const ids = String(P.fruitItemIds || "")
        .split(",")
        .map(x => Number((x || "").trim()))
        .filter(n => n > 0);

      // Quantity (base + bonus)
      const baseQty = Math.max(0, Number(P.fruitQty || 0) | 0);
      let extraChance = (s.compBonus && s.compBonus.fruitExtraChance) ? Math.max(0, Number(s.compBonus.fruitExtraChance)) : 0;
      let extra = Math.floor(extraChance);
      const rem = extraChance - extra;
      if (Math.random() < rem) extra += 1;
      const qty = baseQty + extra;

      // Drop chance: prefer compDropChance (0-100). If not set, fallback to rarity table.
      let chancePct = Number(P.compDropChance);
      if (!isFinite(chancePct)) {
        chancePct = (rarity === 1 ? Number(P.compDropChanceR1 || 0)
                  : rarity === 2 ? Number(P.compDropChanceR2 || 0)
                  : Number(P.compDropChanceR3 || 0));
      }
      chancePct = clamp(Number(chancePct || 0), 0, 100);

      // Decide drop (once obtained, it will not drop again)
      let dropId = 0;
      let dropQty = 0;
      let alreadyOwned = false;

      if (qty > 0 && (fixedId > 0 || ids.length > 0)) {
        if (fixedId > 0) {
          const obj = (($dataItems && $dataItems[fixedId]) || ($dataWeapons && $dataWeapons[fixedId]) || ($dataArmors && $dataArmors[fixedId]) || null);
          alreadyOwned = (obj && $gameParty && $gameParty.hasItem) ? $gameParty.hasItem(obj, true) : false;
          if (alreadyOwned) {
            dropId = fixedId;
            dropQty = 0;
          } else {
            const roll = Math.random() * 100;
            if (roll < chancePct) {
              dropId = fixedId;
              dropQty = 1;
            }
          }
        } else {
          const candidates = ids.filter(id => {
            const obj = (($dataItems && $dataItems[id]) || ($dataWeapons && $dataWeapons[id]) || ($dataArmors && $dataArmors[id]) || null);
            return !(obj && $gameParty && $gameParty.hasItem) ? true : !$gameParty.hasItem(obj, true);
          });

          if (candidates.length <= 0) {
            // all obtained -> show obtained and no drop
            const showId = ids[0] || 0;
            if (showId > 0) {
              dropId = showId;
              dropQty = 0;
              alreadyOwned = true;
            }
          } else {
            const roll = Math.random() * 100;
            if (roll < chancePct) {
              dropId = candidates[Math.floor(Math.random() * candidates.length)];
              dropQty = qty;
            }
          }
        }
      }

      s.rewardFruitId = Math.max(0, dropId | 0);
      s.rewardFruitQty = Math.max(0, dropQty | 0);
      s.rewardFruitRarity = rarity;
      s.rewardFruitOwned = !!alreadyOwned;

      // Duplicate conversion (kept for compatibility; owned items will simply not drop)
      s.rewardDupToGold = false;
      s.rewardDupGold = Math.max(0, Number(P.compDupGold || 0) | 0);
    }

    openRewardSummary() {
      const s = this._state;
      if (!s || !this._rewardWindow) return;

      const lootId = (s.rewardFruitId > 0) ? (s.rewardFruitId|0) : 0;
      const fruitItem = lootId ? (($dataItems && $dataItems[lootId]) || ($dataWeapons && $dataWeapons[lootId]) || ($dataArmors && $dataArmors[lootId]) || null) : null;
      const data = {
        gold: Math.max(0, Number(s.rewardGoldCache || 0) | 0),
        exp: Math.max(0, Number(s.rewardExpCache || 0) | 0),
        fruit: (fruitItem && (s.rewardFruitQty > 0 || s.rewardFruitOwned)) ? { id: lootId, item: fruitItem, qty: s.rewardFruitQty | 0, rarity: s.rewardFruitRarity | 0, owned: !!s.rewardFruitOwned } : null,
      };

      // Auto-fit so the "タップで閉じる" line never clips
      if (this._rewardWindow.updateAndFit) {
        this._rewardWindow.updateAndFit("勝利!!", data);
      } else {
        this._rewardWindow.setTitle("勝利!!");
        this._rewardWindow.setData(data);
      }
      this._rewardWindow.show();
      this._rewardWindow.open();
      this._rewardWait = true;
    }

    // override: rewards are granted when the reward window is closed
    grantWinRewards() {
      const s = this._state;
      if (!s) return;

      // Ensure rewards are rolled
      this.rollWinRewardsCache();

      const gold = Math.max(0, Number(s.rewardGoldCache || 0) | 0);
      const exp  = Math.max(0, Number(s.rewardExpCache || 0) | 0);

      if (gold > 0 && $gameParty && $gameParty.gainGold) $gameParty.gainGold(gold);

      if (exp > 0 && $gameParty && $gameParty.members) {
        const members = $gameParty.members();
        for (const m of members) {
          if (m && typeof m.gainExp === "function") m.gainExp(exp, false);
        }
      }

      const fruitId = Math.max(0, Number(s.rewardFruitId || 0) | 0);
      const fruitQty = Math.max(0, Number(s.rewardFruitQty || 0) | 0);

      if (fruitId > 0 && fruitQty > 0 && $dataItems && $gameParty) {
        const item = $dataItems[fruitId];
        if (item) {
          const already = ($gameParty.hasItem) ? $gameParty.hasItem(item, true) : false;
          const dg = Math.max(0, Number(s.rewardDupGold || 0) | 0);

          if (!already) {
            if ($gameParty.gainItem) $gameParty.gainItem(item, fruitQty);
          } else {
            // Duplicate -> convert to gold (if configured)
            if (dg > 0 && $gameParty.gainGold) $gameParty.gainGold(dg);
          }
        }
      }
    }

applyLosePenalty() {
  const s = this._state;
  if (!s) return;

  // Use cached penalty (computed from "win gold" ×2)
  this.rollLosePenaltyCache();
    const penalty = Math.max(0, Math.floor(Number(s.loseGoldCache || 0) || 0));
  if (penalty <= 0) return;

  if ($gameParty) {
        const curNow = ($gameParty.gold && typeof $gameParty.gold === "function") ? Math.max(0, Math.floor(Number($gameParty.gold()) || 0)) : 0;
// 実際の減算は loseGold() 側が 0 未満にクランプするので、ここでは意図額をそのまま適用する
const lose = penalty;
    s.loseGoldApplied = lose;
    if (lose > 0) {
      if (typeof $gameParty.loseGold === "function") $gameParty.loseGold(lose);
      else if (typeof $gameParty.gainGold === "function") $gameParty.gainGold(-lose);
    }
  }
}

popAndReserve() {
  const s = this._state;
  if (this._isWin) this.grantWinRewards();
  else this.applyLosePenalty();

  if (this._isWin && s.winCommonEventId > 0) $gameTemp.reserveCommonEvent(s.winCommonEventId);
  else if (!this._isWin && s.loseCommonEventId > 0) $gameTemp.reserveCommonEvent(s.loseCommonEventId);
  SceneManager.pop();
  }

  }

  PluginManager.registerCommand(PLUGIN_NAME, "StartHPRaceBattle", args => {
  const enemyName = String(args.enemyName || "Enemy");
  const enemyHp = Number(args.enemyHp || 1000);
  const enemyAtk = Number(args.enemyAtk || 30);
  const enemyDef = Number(args.enemyDef || 20);
  const enemyAgi = Number(args.enemyAgi || 0); // 使わない（結果に影響しない）
  const enemyLuk = Number(args.enemyLuk || 10);
  const enemyMat = Number(args.enemyMat || 0);
  const enemyMdf = Number(args.enemyMdf || 0);
  const enemyMp = Number(args.enemyMp || 0); // 使わない（結果に影響しない）
  const enemyMaxMp = Number(args.enemyMaxMp || 0);

  const bg = String(args.backgroundPic || "");
  const enemyPic = String(args.enemyPic || "");
  const actorPic = "mogurinbattleface"; // fixed actor face picture name

  const dungeonTier = clamp(Number(args.dungeonTier || 1) || 1, 1, 3);
  const enemyCompItemId = Math.max(0, Number(args.enemyCompItemId || 0) | 0);
  const enemyCompRarity = clamp(Number(args.enemyCompRarity || 1) || 1, 1, 3);

const winGoldManual = Number(args.winGoldManual ?? -1);
const winExpManual  = Number(args.winExpManual ?? -1);
const loseGoldManual= Number(args.loseGoldManual ?? -1);


  const winCE = Number(args.winCommonEventId || 0);
  const loseCE = Number(args.loseCommonEventId || 0);

  const actor = $gameParty.leader();
  if (!actor) return;

  // --- comps bonus (所持効果) ---
  const compBonus = parseCompBonusesFromParty();
  const chancePlus = parseChancePlusFromParty();
  const chanceRatePct = clamp((Number(P.chanceSlotBaseRate || 0) + Number(chancePlus || 0)), 0, Number(P.chanceSlotMaxRate || 100));

  // base stats from actor (最大値だけ意味がある方針)
  const baseMhp = Math.max(1, Number(actor.mhp) || 1);
  const baseMmp = Math.max(0, Number(actor.mmp) || 0);

  const aHp = Math.floor(baseMhp * compBonus.statMul.hp);
  const aMpMax = Math.floor(baseMmp * compBonus.statMul.mp);

  const aAtk = Math.floor((Number(actor.atk) || 0) * compBonus.statMul.atk);
  const aDef = Math.floor((Number(actor.def) || 0) * compBonus.statMul.def);
  const aMat = Math.floor((Number(actor.mat) || 0) * compBonus.statMul.mat);
  const aMdf = Math.floor((Number(actor.mdf) || 0) * compBonus.statMul.mdf);
  const aAgi = Math.floor((Number(actor.agi) || 0) * compBonus.statMul.agi);
  const aLuk = Math.floor((Number(actor.luk) || 0) * compBonus.statMul.luk);

  // HPRaceUnit: mp/current は使わないが互換のため入れておく（最大値だけ参照する）
  const actorUnit = new HPRaceUnit(actor.name(), aHp, aAtk, aDef, aAgi, aLuk, aMat, aMdf, aMpMax, aMpMax);

  // enemy unit (敵AGI/MPは結果には使わないが引数として受け取る)
  const enemyUnit = new HPRaceUnit(enemyName, enemyHp, enemyAtk, enemyDef, enemyAgi, enemyLuk, enemyMat, enemyMdf, enemyMp, enemyMaxMp);

  const state = new HPRaceBattleState(actorUnit, enemyUnit, {
    backgroundPic: bg,
    enemyPic: enemyPic,
    winCommonEventId: winCE,
    loseCommonEventId: loseCE,
    dungeonTier,
    enemyCompItemId,
    enemyCompRarity,
    compBonus,
    actorPic,
    chanceRatePct,
    winGoldManual,
    winExpManual,
    loseGoldManual,
    partyGoldSnapshot: ($gameParty && typeof $gameParty.gold === 'function') ? $gameParty.gold() : 0,
  });

  $gameTemp._hpraceBattleState = state;
  SceneManager.push(Scene_HPRaceBattle);
});

  
  // --- MZ互換：MVの SoundManager.playVictory()/playDefeat() が無い環境向け ---
  if (typeof SoundManager.playVictory !== "function") {
    SoundManager.playVictory = function() {
      if ($dataSystem && $dataSystem.victoryMe) AudioManager.playMe($dataSystem.victoryMe);
    };
  }
  if (typeof SoundManager.playDefeat !== "function") {
    SoundManager.playDefeat = function() {
      if ($dataSystem) {
        if ($dataSystem.defeatMe) AudioManager.playMe($dataSystem.defeatMe);
        else if ($dataSystem.gameoverMe) AudioManager.playMe($dataSystem.gameoverMe);
      }
    };
  }
window.HPRace_BattleSystem = { params: P, effectivePower, critChancePct, rateByAgi, calcDps, expectedDps };
})();
