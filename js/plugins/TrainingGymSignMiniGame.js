/*:
 * @target MZ
 * @plugindesc [v2.15] トレーニングジム看板ミニゲーム（2レーン/マップ不要/自動通過/選択制/ビジュアル強化/HP上限なし/ボス演出/日本語UI/敗北タップ終了/結果ランダム配分/変数IDフォールバック）
 * @author コード38
 *
 * @help
 * v2.13a 変更点
 * - ATK表記を「パワー」に変更（剣アイコン）
 * - HPは上限なしのまま（ハートアイコン）
 * - ※ボスHP-ゲートは廃止し、会心率ゲートの出現を増やしました。
 * - ボス演出：img/faces の「maou.frontface」を表示（index=0）
 * - ボスHPは毎回必ず+1以上増える（同値連発を防止 / 難易度感は維持）
 * - HUDを見やすく（数値を大きく、簡易ゲージ、次ゲートまでの進行表示、ログは止めない）
 * - ×2の出現率デフォをさらに低下（0.1%）
 * - クリティカル率ゲート（+1〜4%）追加：クリティカル発生で通過ゲート効果が2倍
 * - キャンセルボタン追加（確認：はい/いいえ）
 * - HUD整理（次ゲートまで表示削除、上隅へ）
 *
 * v2.15 変更点
 * - 受付会話つき開始コマンド「受付でトレーニング開始」を追加（話しかけ→やる/やめる）
 * - 「トレーニング開始」コマンドも確認ダイアログを出すように変更（誤操作防止）
 *
 * 使い方
 * 1) プラグインON
 * 2) イベントからプラグインコマンド「トレーニング開始」を呼ぶ
 *
 * @command Start
 * @text トレーニング開始
 * @desc Gを支払ってトレーニング（専用シーン）を開始します。終了時に報酬を本編へ反映します。
 *
 * @arg entryCost
 * @text 参加費(G)
 * @type number
 * @min 0
 * @default 10000
 *
 * @arg actorId
 * @text 反映先アクターID
 * @type number
 * @min 1
 * @default 1
 *
* @command ReceptionStart
 * @text 受付でトレーニング開始
 * @desc 受付の会話（やる/やめる）を表示し、「やる」ならGを支払ってトレーニングを開始します。
 *
 * @arg entryCost
 * @text 参加費(G)
 * @type number
 * @min 0
 * @default 10000
 *
 * @arg actorId
 * @text 反映先アクターID
 * @type number
 * @min 1
 * @default 1
 *
 * @command EndNow
 * @text 強制終了（デバッグ）
 * @desc その場でトレーニングを終了し、報酬を反映して戻ります（デバッグ用）。
 *
 * @param gateIntervalFrames
 * @text ゲート間隔(フレーム) ※2.5秒=150f(60fps)
 * @type number
 * @min 10
 * @default 150
 *
 * @param bossEveryNGates
 * @text ボス頻度(ゲート数)
 * @type number
 * @min 1
 * @default 3
 *
 * @param laneBossDmgRate
 * @text レーンが「ボスHP-」になる確率(0-1)
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0
 * @param laneCritGateRate
 * @text レーンが「会心率+」になる確率(0-1)
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0.60
*
 * @param critAddMin
 * @text 会心率 加算 min(%)
 * @type number
 * @min 0
 * @default 1
*
 * @param critAddMax
 * @text 会心率 加算 max(%)
 * @type number
 * @min 0
 * @default 4
 *
 * @param lanePowerRate
 * @text （ボスHP-以外で）パワーになる確率(0-1)
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0.50
 *
 * @param powerAddMin
 * @text パワー 加算 min
 * @type number
 * @min 0
 * @default 2
 *
 * @param powerAddMax
 * @text パワー 加算 max
 * @type number
 * @min 0
 * @default 5
 *
 * @param powerMulRate
 * @text パワー ×2 発生率(0-1)（かなり低め）
 * @type number
 * @decimals 4
 * @min 0
 * @max 1
 * @default 0.001
 *
 * @param hpAddMin
 * @text HP 加算 min
 * @type number
 * @min 0
 * @default 6
 *
 * @param hpAddMax
 * @text HP 加算 max
 * @type number
 * @min 0
 * @default 12
 *
 * @param hpMulRate
 * @text HP ×2 発生率(0-1)（かなり低め）
 * @type number
 * @decimals 4
 * @min 0
 * @max 1
 * @default 0.001
 *
 * @param bossDmgMin
 * @text ボスHP- min（ダメージ）
 * @type number
 * @min 0
 * @default 6
 *
 * @param bossDmgMax
 * @text ボスHP- max（ダメージ）
 * @type number
 * @min 0
 * @default 10
 *
 * @param bossHpTable
 * @text ボスHPテーブル（不足分は自動増加）
 * @type number[]
 * @default ["20","32","46","62","80","100","122","146","172","200"]
*
 * @param bossHpScale
 * @text ボスHP倍率（全体調整）
 * @type number
 * @decimals 2
 * @min 0.10
 * @default 0.30
 *
 *
 * @param rewardPowerPerBoss
 * @text ボス撃破報酬(本編ATK +)
 * @type number
 * @min 0
 * @default 1
 *
 * @param rewardHpPerBoss
 * @text ボス撃破報酬(本編最大HP +)
 * @type number
 * @min 0
 * @default 1
 *
 * @param varTrAtk
 * @text 変数ID: TR_ATK
 * @type variable
 * @default 201
 *
 * @param varTrHp
 * @text 変数ID: TR_HP
 * @type variable
 * @default 202
 *
 * @param varTrHpMax
 * @text 変数ID: TR_HP_MAX（未使用/互換）
 * @type variable
 * @default 203
 *
 * @param varTrGateCount
 * @text 変数ID: TR_GATE_COUNT
 * @type variable
 * @default 204
 *
 * @param varTrBossCount
 * @text 変数ID: TR_BOSS_COUNT
 * @type variable
 * @default 205
 *
 * @param varTrRewardAtk
 * @text 変数ID: TR_REWARD_ATK
 * @type variable
 * @default 206
 *
 * @param varTrRewardHp
 * @text 変数ID: TR_REWARD_HP
 * @type variable
 * @default 207
 *
 * @param initTrAtk
 * @text 初期パワー(TR_ATK)
 * @type number
 * @min 0
 * @default 10
 *
 * @param initTrHp
 * @text 初期HP(TR_HP)
 * @type number
 * @min 0
 * @default 30
 *
 * @param overlayEnabled
 * @text オーバーレイ表示
 * @type boolean
 * @on 表示する
 * @off 表示しない
 * @default true
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "TrainingGymSignMiniGame";
  const params = PluginManager.parameters(PLUGIN_NAME);

  const safeNum = (maybe, fallback) => {
    const n = Number(maybe);
    return Number.isFinite(n) ? n : fallback;
  };
  const parseNumberArray = (v, def = []) => {
    try { return (JSON.parse(v ?? "[]") || []).map(n => Number(n)); } catch { return def; }
  };
  const safeVarId = (maybe, fallback) => {
    const n = Number(maybe);
    return (Number.isFinite(n) && n > 0) ? n : fallback;
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const randInt = (a, b) => {
    a = Math.floor(a);
    b = Math.floor(b);
    if (b < a) [a, b] = [b, a];
    return a + Math.floor(Math.random() * (b - a + 1));
  };

  const CFG = {
    gateIntervalFrames: Math.max(10, safeNum(params.gateIntervalFrames, 150)),
    bossEveryNGates: Math.max(1, safeNum(params.bossEveryNGates, 3)),

    laneBossDmgRate: clamp(safeNum(params.laneBossDmgRate, 0.18), 0, 1),
    lanePowerRate: clamp(safeNum(params.lanePowerRate, 0.5), 0, 1),

    laneCritGateRate: clamp(safeNum(params.laneCritGateRate, 0.60), 0, 1),
    critAddMin: Math.max(0, safeNum(params.critAddMin, 1)),
    critAddMax: Math.max(0, safeNum(params.critAddMax, 4)),

    powerAddMin: Math.max(0, safeNum(params.powerAddMin, 2)),
    powerAddMax: Math.max(0, safeNum(params.powerAddMax, 5)),
    powerMulRate: clamp(safeNum(params.powerMulRate, 0.001), 0, 1),

    hpAddMin: Math.max(0, safeNum(params.hpAddMin, 6)),
    hpAddMax: Math.max(0, safeNum(params.hpAddMax, 12)),
    hpMulRate: clamp(safeNum(params.hpMulRate, 0.001), 0, 1),

    bossDmgMin: Math.max(0, safeNum(params.bossDmgMin, 4)),
    bossDmgMax: Math.max(0, safeNum(params.bossDmgMax, 8)),

    bossHpTable: parseNumberArray(params.bossHpTable, [20, 32, 46, 62, 80, 100, 122, 146, 172, 200]),
    bossHpScale: clamp(safeNum(params.bossHpScale, 0.65), 0.10, 5.00),

    rewardPowerPerBoss: Math.max(0, safeNum(params.rewardPowerPerBoss ?? params.rewardAtkPerBoss, 1)),
    rewardHpPerBoss: Math.max(0, safeNum(params.rewardHpPerBoss, 1)),

    varTrAtk: safeVarId(params.varTrAtk, 201),
    varTrHp: safeVarId(params.varTrHp, 202),
    varTrHpMax: safeVarId(params.varTrHpMax, 203),
    varTrGateCount: safeVarId(params.varTrGateCount, 204),
    varTrBossCount: safeVarId(params.varTrBossCount, 205),
    varTrRewardAtk: safeVarId(params.varTrRewardAtk, 206),
    varTrRewardHp: safeVarId(params.varTrRewardHp, 207),

    initTrAtk: Math.max(0, safeNum(params.initTrAtk, 10)),
    initTrHp: Math.max(0, safeNum(params.initTrHp, 30)),

    overlayEnabled: String(params.overlayEnabled ?? "true") === "true",
  };

  // -----------------------------
  // 変数アクセス（範囲外なら内部ストレージへフォールバック）
  // -----------------------------
  const sysKey = (id) => `trMini_${id}`;
  const isVarIdUsable = (id) => {
    if (!id || id <= 0) return false;
    const len = ($dataSystem && $dataSystem.variables) ? $dataSystem.variables.length : 0;
    return id < len;
  };
  const gv = (id) => {
    if (isVarIdUsable(id)) return $gameVariables.value(id);
    const s = $gameSystem;
    return (s && s._trMiniStore && (sysKey(id) in s._trMiniStore)) ? s._trMiniStore[sysKey(id)] : 0;
  };
  const gsv = (id, value) => {
    if (isVarIdUsable(id)) {
      $gameVariables.setValue(id, value);
      return;
    }
    const s = $gameSystem;
    s._trMiniStore = s._trMiniStore || {};
    s._trMiniStore[sysKey(id)] = value;
  };

  const trGet = () => ({
    atk: Number(gv(CFG.varTrAtk)),
    hp: Number(gv(CFG.varTrHp)),
    gate: Number(gv(CFG.varTrGateCount)),
    boss: Number(gv(CFG.varTrBossCount)),
    rAtk: Number(gv(CFG.varTrRewardAtk)),
    rHp: Number(gv(CFG.varTrRewardHp)),
  });
  const trSet = (o) => {
    if ("atk" in o) gsv(CFG.varTrAtk, o.atk);
    if ("hp" in o) gsv(CFG.varTrHp, o.hp);
    if ("gate" in o) gsv(CFG.varTrGateCount, o.gate);
    if ("boss" in o) gsv(CFG.varTrBossCount, o.boss);
    if ("rAtk" in o) gsv(CFG.varTrRewardAtk, o.rAtk);
    if ("rHp" in o) gsv(CFG.varTrRewardHp, o.rHp);
    // 互換：未使用だが0固定
    gsv(CFG.varTrHpMax, 0);
  };
  const initTrainingVars = () => {
    gsv(CFG.varTrAtk, CFG.initTrAtk);
    gsv(CFG.varTrHp, CFG.initTrHp);
    gsv(CFG.varTrGateCount, 0);
    gsv(CFG.varTrBossCount, 0);
    gsv(CFG.varTrRewardAtk, 0);
    gsv(CFG.varTrRewardHp, 0);
    gsv(CFG.varTrHpMax, 0);
  };

  // -----------------------------
  // ランダムゲート生成（2レーン）
  // kind: "POWER" | "HP" | "CRIT"（会心率+）
  // -----------------------------
  const genOneLaneEffect = () => {
    // 会心率+（出現を増やす）
    if (Math.random() < CFG.laneCritGateRate) {
      return { kind: "CRIT", op: "add", value: randInt(CFG.critAddMin, CFG.critAddMax) };
    }

    // それ以外はパワー or HP
    const isPower = Math.random() < CFG.lanePowerRate;
    if (isPower) {
      if (Math.random() < CFG.powerMulRate) return { kind: "POWER", op: "mul", value: 2 };
      return { kind: "POWER", op: "add", value: randInt(CFG.powerAddMin, CFG.powerAddMax) };
    } else {
      if (Math.random() < CFG.hpMulRate) return { kind: "HP", op: "mul", value: 2 };
      return { kind: "HP", op: "add", value: randInt(CFG.hpAddMin, CFG.hpAddMax) };
    }
  };

  const effectText = (e) => {
    if (!e) return "";
    if (e.kind === "CRIT") {
      return `+${e.value}%`;
    }
    if (e.kind === "POWER") return e.op === "mul" ? `×${e.value}` : `+${e.value}`;
    if (e.kind === "HP") return e.op === "mul" ? `×${e.value}` : `+${e.value}`;
    return "";
  };

  // -----------------------------
  // ボスHP（テーブル不足分は自動増加）
  // さらに「同値連発を防ぐ」ため、毎回必ず+1以上増やす。
  // -----------------------------
  const bossHpBaseByIndex = (bossIndex) => {
    const t = CFG.bossHpTable;
    if (!t || t.length === 0) return Math.floor(20 + bossIndex * 10 + bossIndex * bossIndex * 1.2);
    if (bossIndex < t.length) return Number(t[bossIndex] || t[t.length - 1] || 12);
    const last = Number(t[t.length - 1] || 20);
    const k = bossIndex - (t.length - 1);
    const mul = Math.pow(1.12, k);
    const add = (k * 8) + Math.floor((k * (k + 1)) / 10);
    return Math.floor(last * mul + add);
  };

  // -----------------------------
  // 状態
  // -----------------------------
  const TrainingState = {
    active: false,
    actorId: 1,
    lane: 0,
    frameToNextGate: 0,
    currentGates: [genOneLaneEffect(), genOneLaneEffect()],
    warnedVarRange: false,
    phase: "gate", // "gate" | "boss" | "defeat"
    lastLog: "",
    lastLogTimer: 0,
    flashTimer: 0,
    bossHpBase: 0,
    bossHpLastBase: 0, // 直前のボス基礎HP（同値防止）
    defeated: false,
    walkAnim: 0,
    critRate: 0,
    confirmQuit: false,
    confirmChoice: 0, // 0=none 1=yes 2=no

  };

  const pushHudLog = (text) => {
    TrainingState.lastLog = String(text || "");
    TrainingState.lastLogTimer = 120;
  };

  const endTraining = () => {
    if (!TrainingState.active) return;
    TrainingState.active = false;

    const st = trGet();
    const actor = $gameActors.actor(TrainingState.actorId || 1);

    // 報酬：ボス撃破数×3 を全ステにランダム配分（合計値は必ず一致）
    const bossCount = Math.max(0, Number(st.boss || 0));
    const totalPoints = bossCount * 20;

    // 8ステ（MHP,MMP,ATK,DEF,MAT,MDF,AGI,LUK）
    const paramIds = [0,1,2,3,4,5,6,7];
    const names = {
      0: "最大HP",
      1: "最大MP",
      2: "攻撃力",
      3: "防御力",
      4: "魔法攻撃力",
      5: "魔法防御力",
      6: "俊敏性",
      7: "運",
    };

    const dist = {};
    paramIds.forEach(id => dist[id] = 0);

    // 1ポイントずつランダム振り分け（偏りを抑えつつ、結果はランダム）
    // ※各ポイントごとに8ステから1つを選んで加算する
    for (let i = 0; i < totalPoints; i++) {
      const id = paramIds[Math.floor(Math.random() * paramIds.length)];
      dist[id] += 1;
    }

    if (actor && totalPoints > 0) {
      for (const id of paramIds) {
        const v = dist[id] | 0;
        if (v > 0) actor.addParam(id, v);
      }
      // HP/MPは加算後の上限内で回復（HPだけ）
      if (dist[0] > 0) {
        actor.setHp(Math.min(actor.hp + dist[0], actor.mhp));
      }
    }

    // 互換用変数（今は結果配分なので0にする）
    trSet({ rAtk: 0, rHp: 0 });

    // 結果表示（ここは本編メッセージでOK）
    $gameMessage.add("=== トレーニング結果 ===");
    if (TrainingState.defeated) $gameMessage.add("敗北・・・");
    $gameMessage.add(`ボス撃破数：${bossCount}`);
    $gameMessage.add(`合計上昇：${totalPoints}`);

    // 8ステを2行ずつ表示
    const line1 = `${names[0]} +${dist[0]} / ${names[1]} +${dist[1]}`;
    const line2 = `${names[2]} +${dist[2]} / ${names[3]} +${dist[3]}`;
    const line3 = `${names[4]} +${dist[4]} / ${names[5]} +${dist[5]}`;
    const line4 = `${names[6]} +${dist[6]} / ${names[7]} +${dist[7]}`;
    $gameMessage.add(line1);
    $gameMessage.add(line2);
    $gameMessage.add(line3);
    $gameMessage.add(line4);

    if (SceneManager._scene instanceof Scene_TrainingGymMiniGame) {
      SceneManager.pop();
    }

    TrainingState.defeated = false;
    TrainingState.critRate = 0;
    TrainingState.confirmQuit = false;
    TrainingState.confirmChoice = 0;
  };

  const startBossPhase = () => {
    const st = trGet();
    // 基礎HP（必ず増える）
    let base = bossHpBaseByIndex(st.boss);
    base = Math.max(1, Math.floor(base * CFG.bossHpScale));
    if (base <= TrainingState.bossHpLastBase) base = TrainingState.bossHpLastBase + 1;
    TrainingState.bossHpLastBase = base;
    TrainingState.bossHpBase = base;
    pushHudLog("ボス戦！");
  };

  const runBossCheck = () => {
    const st = trGet();
    const baseHp = TrainingState.bossHpBase;
    // 「ボスは通過できたらボス撃破」
    // ＝足りない分はHPで支払って通過。HPが0以下になったら敗北。
    const damage = Math.max(0, baseHp - st.atk);
    if (damage > 0) st.hp -= damage;

    if (st.hp <= 0) {
      trSet(st);
      pushHudLog(`敗北… ダメージ${damage}`);
      TrainingState.flashTimer = 12;
      TrainingState.phase = "defeat";
      TrainingState.defeated = true;
      return;
    }

    st.boss += 1;
trSet(st);
    if (damage > 0) {
      pushHudLog(`ボス通過！ ダメージ${damage} → ボス撃破`);
      TrainingState.flashTimer = 16;
    } else {
      pushHudLog(`ボス撃破！`);
      TrainingState.flashTimer = 18;
    }
  };

  const applyGateEffect = (laneIdx) => {
    const e = TrainingState.currentGates[laneIdx] || genOneLaneEffect();
    const st = trGet();

    // クリティカル判定（会心率%）
    const critRate = Math.max(0, Number(TrainingState.critRate || 0));
    const willCrit = (e.kind !== "CRIT") && (critRate > 0) && (Math.random() < (critRate / 100));

    const applyMul = (base) => (willCrit ? base * 2 : base);

    let msg = "";
    if (e.kind === "POWER") {
      if (e.op === "mul") {
        const mul = willCrit ? (e.value * 2) : e.value; // ×2 -> CRITで×4
        st.atk = Math.max(0, Math.floor(st.atk * mul));
        msg = `パワー×${mul}（${st.atk}）`;
      } else {
        const boosted = (TrainingState.critRate >= 100)
        ? (e.kind === "POWER" ? randInt(4,10) : e.kind === "HP" ? randInt(12,24) : e.value)
        : e.value;
        const add = applyMul(boosted);
        st.atk += add;
        msg = `パワー+${add}（${st.atk}）`;
      }
    } else if (e.kind === "HP") {
      if (e.op === "mul") {
        const mul = willCrit ? (e.value * 2) : e.value;
        st.hp = Math.floor(st.hp * mul);
        msg = `HP×${mul}（${st.hp}）`;
      } else {
        const boosted = (TrainingState.critRate >= 100)
        ? (e.kind === "POWER" ? randInt(4,10) : e.kind === "HP" ? randInt(12,24) : e.value)
        : e.value;
        const add = applyMul(boosted);
        st.hp += add;
        msg = `HP+${add}（${st.hp}）`;
      }
    } else if (e.kind === "CRIT") {
      TrainingState.critRate = Math.min(100, Math.max(0, Number(TrainingState.critRate || 0) + e.value));
      msg = `会心率+${e.value}%（${TrainingState.critRate}%）`;
    } else {
      msg = "（効果なし）";
    }

    st.gate += 1;
    trSet(st);

    const critTag = willCrit ? "【CRIT】 " : "";
    pushHudLog(`ゲート${st.gate}：${critTag}${msg}`);
    TrainingState.flashTimer = willCrit ? 12 : 6;
    return (st.gate % CFG.bossEveryNGates === 0);
  };

  // 入力（左右）
  const leftPressed = () => Input.isTriggered("left") || Input.isRepeated("left");
  const rightPressed = () => Input.isTriggered("right") || Input.isRepeated("right");
  const touchDelta = () => {
    if (!TouchInput.isTriggered()) return 0;
    return TouchInput.x < Graphics.width * 0.5 ? -1 : 1;
  };

  // -----------------------------
  // 簡易アイコン描画（Bitmap）
  // -----------------------------
  const drawSwordIcon = (b, x, y, s) => {
    // 柄
    b.fillRect(x + Math.floor(s * 0.15), y + Math.floor(s * 0.55), Math.floor(s * 0.7), Math.floor(s * 0.14), "rgba(255,255,255,0.9)");
    // 刀身
    b.fillRect(x + Math.floor(s * 0.45), y + Math.floor(s * 0.08), Math.floor(s * 0.12), Math.floor(s * 0.62), "rgba(255,255,255,0.9)");
    b.fillRect(x + Math.floor(s * 0.40), y + Math.floor(s * 0.14), Math.floor(s * 0.22), Math.floor(s * 0.10), "rgba(255,255,255,0.6)");
  };
  const drawHeartIcon = (b, x, y, s, color = "rgba(255,120,150,0.95)") => {
    // ざっくりハート（矩形で近似）
    b.fillRect(x + Math.floor(s * 0.20), y + Math.floor(s * 0.25), Math.floor(s * 0.22), Math.floor(s * 0.22), color);
    b.fillRect(x + Math.floor(s * 0.58), y + Math.floor(s * 0.25), Math.floor(s * 0.22), Math.floor(s * 0.22), color);
    b.fillRect(x + Math.floor(s * 0.20), y + Math.floor(s * 0.40), Math.floor(s * 0.60), Math.floor(s * 0.42), color);
    // 下の尖り
    b.fillRect(x + Math.floor(s * 0.35), y + Math.floor(s * 0.72), Math.floor(s * 0.30), Math.floor(s * 0.18), color);
  };
  const drawBrokenBlueHeartIcon = (b, x, y, s) => {
    const blue = "rgba(120,180,255,0.95)";
    drawHeartIcon(b, x, y, s, blue);
    // ひび割れっぽい線
    b.fillRect(x + Math.floor(s * 0.50), y + Math.floor(s * 0.30), 2, Math.floor(s * 0.55), "rgba(20,40,80,0.9)");
    b.fillRect(x + Math.floor(s * 0.46), y + Math.floor(s * 0.48), 6, 2, "rgba(20,40,80,0.9)");
    b.fillRect(x + Math.floor(s * 0.52), y + Math.floor(s * 0.60), 6, 2, "rgba(20,40,80,0.9)");
  };

const drawStarIcon = (b, x, y, s) => {
  // シンプルなスター（会心率）
  const cx = x + s / 2;
  const cy = y + s / 2;
  const r1 = s * 0.48;
  const r2 = s * 0.20;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = (-Math.PI / 2) + (i * Math.PI / 5);
    const r = (i % 2 === 0) ? r1 : r2;
    pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }
  b.context.save();
  b.context.beginPath();
  b.context.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) b.context.lineTo(pts[i][0], pts[i][1]);
  b.context.closePath();
  b.context.fillStyle = "rgba(255,235,120,0.95)";
  b.context.fill();
  b.context.strokeStyle = "rgba(0,0,0,0.35)";
  b.context.lineWidth = 2;
  b.context.stroke();
  b.context.restore();
  if (b._baseTexture && b._baseTexture.update) b._baseTexture.update();
};

  // -----------------------------
  // 専用シーン
  // -----------------------------
  class Scene_TrainingGymMiniGame extends Scene_Base {
    create() {
      super.create();
      this.createBackground();
      this.createOverlay();
      this.createBossFace();
      this.createPlayerFace();
      this.resetGateTimer(true);
    }

    createBackground() {
      const sp = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      sp.bitmap.fillRect(0, 0, Graphics.width, Graphics.height, "rgba(0,0,0,0.35)");
      this.addChild(sp);
      this._bg = sp;
    }

    createOverlay() {
      this._hud = new Sprite(new Bitmap(Graphics.width, Graphics.height));
      this._hud.z = 10;
      this.addChild(this._hud);
    }

    createBossFace() {
      // ボス画像（img/faces/maou.frontface.png をそのまま描画）
      this._bossBmp = ImageManager.loadBitmap("img/faces/", "maou.frontface");
    }

    createPlayerFace() {
      // プレイヤー（歩行風）: img/faces/palpal.back2.png と palpal.back3.png
      this._palBmp1 = ImageManager.loadBitmap("img/faces/", "palpal.back2");
      this._palBmp2 = ImageManager.loadBitmap("img/faces/", "palpal.back3");
    }

    resetGateTimer(regenGates) {
      TrainingState.frameToNextGate = CFG.gateIntervalFrames;
      if (regenGates) {
        TrainingState.currentGates = [genOneLaneEffect(), genOneLaneEffect()];
      }
    }

    update() {
      super.update();

// キャンセルボタン（タップ）
if (!TrainingState.confirmQuit && TrainingState.phase !== "defeat") {
  const r = TrainingState.btnCancelRect;
  if (r && TouchInput.isTriggered()) {
    const x = TouchInput.x, y = TouchInput.y;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      TrainingState.confirmQuit = true;
      TrainingState.confirmChoice = 0;
      TouchInput.clear();
    }
  }
}

// 「途中でやめますか？」確認中は進行停止
if (TrainingState.confirmQuit && TrainingState.phase !== "defeat") {
  // はい/いいえボタン判定
  if (TouchInput.isTriggered() || Input.isTriggered("ok")) {
    const x = TouchInput.x ?? -1;
    const y = TouchInput.y ?? -1;
    const w = Graphics.width;
    const h = Graphics.height;
    const boxW = Math.min(560, w - 40);
    const boxH = 160;
    const bx = Math.floor((w - boxW) / 2);
    const by = Math.floor(h * 0.58);
    const btnW = 200;
    const btnH = 48;
    const yesX = bx + Math.floor(boxW * 0.25) - Math.floor(btnW / 2);
    const noX  = bx + Math.floor(boxW * 0.75) - Math.floor(btnW / 2);
    const btnY = by + 92;

    const hit = (px, py, rx, ry, rw, rh) => px >= rx && px <= rx+rw && py >= ry && py <= ry+rh;
    const chooseYes = hit(x,y, yesX, btnY, btnW, btnH);
    const chooseNo  = hit(x,y, noX,  btnY, btnW, btnH);

    if (Input.isTriggered("ok") && (x < 0 || y < 0)) {
      // キーボードOKなら「はい」扱い
      TrainingState.confirmChoice = 1;
    } else if (chooseYes) {
      TrainingState.confirmChoice = 1;
    } else if (chooseNo) {
      TrainingState.confirmChoice = 2;
    }
    TouchInput.clear();
  }

  if (TrainingState.confirmChoice === 1) {
    endTraining();
    return;
  }
  if (TrainingState.confirmChoice === 2) {
    TrainingState.confirmQuit = false;
    TrainingState.confirmChoice = 0;
  }

  this.drawHud();
  return;
}      if (!TrainingState.active) return;

      // 敗北中：タップ/決定で閉じる（進行停止）
      if (TrainingState.phase === "defeat") {
        if (TrainingState.lastLogTimer > 0) TrainingState.lastLogTimer--;
        if (TrainingState.flashTimer > 0) TrainingState.flashTimer--;

        const anyTap = TouchInput.isTriggered() || TouchInput.isCancelled();
        const anyKey = Input.isTriggered("ok") || Input.isTriggered("cancel") || Input.isTriggered("menu");
        if (anyTap || anyKey) {
          endTraining();
          return;
        }

        this.drawHud();
        return;
      }

      if (TrainingState.lastLogTimer > 0) TrainingState.lastLogTimer--;
      if (TrainingState.flashTimer > 0) TrainingState.flashTimer--;

      // キャンセルで終了
      if (Input.isTriggered("cancel")) {
        $gameMessage.add("トレーニングを中断した。");
        endTraining();
        return;
      }

      // レーン移動（選択時間）
      let delta = 0;
      if (leftPressed()) delta = -1;
      else if (rightPressed()) delta = 1;
      else delta = touchDelta();
      if (delta !== 0) TrainingState.lane = clamp(TrainingState.lane + delta, 0, 1);

      // カウントダウン → 自動通過
      TrainingState.frameToNextGate--;
      if (TrainingState.frameToNextGate <= 0) {
        if (TrainingState.phase === "gate") {
          const bossNext = applyGateEffect(TrainingState.lane);
          if (bossNext) {
            TrainingState.phase = "boss";
            startBossPhase();
            this.resetGateTimer(false);
          } else {
            this.resetGateTimer(true);
          }
        } else {
          // ボス戦（1レーン扱い）
          runBossCheck();
          if (TrainingState.phase !== "defeat") {
            TrainingState.phase = "gate";
            this.resetGateTimer(true);
          }
        }
      }

      this.drawHud();
    }

    drawHud() {
      if (!CFG.overlayEnabled) return;
      const b = this._hud.bitmap;
      b.clear();

      const w = Graphics.width;
      const h = Graphics.height;
      const laneW = Math.floor(w / 2);
      const center = Math.floor(w / 2);

      // レーンライン
      b.fillRect(center - 2, 0, 4, h, "rgba(255,255,255,0.35)");

      // 進行バー
      const total = Math.max(1, CFG.gateIntervalFrames);
      const remain = Math.max(0, TrainingState.frameToNextGate);
      const p = 1 - (remain / total);
      const barW = Math.floor(w * 0.70);
      const barH = 12;
      const barX = Math.floor((w - barW) / 2);
      const barY = 14;
      b.fillRect(barX, barY, barW, barH, "rgba(255,255,255,0.12)");
      b.fillRect(barX, barY, Math.floor(barW * p), barH, "rgba(255,255,255,0.55)");


// キャンセルボタン（タップ用）
const btnW = 130;
const btnH = 44;
const btnX = w - btnW - 16;
const btnY = 16;
TrainingState.btnCancelRect = { x: btnX, y: btnY, w: btnW, h: btnH };
b.fillRect(btnX, btnY, btnW, btnH, "rgba(0,0,0,0.55)");
b.fillRect(btnX + 2, btnY + 2, btnW - 4, btnH - 4, "rgba(255,255,255,0.12)");
b.drawText("やめる", btnX, btnY + 8, btnW, 28, "center");

      // 落下ゲート
      const gateWNormal = Math.floor(laneW * 0.72);
      // ボスゲートは2レーン分くらいの横長（中央寄せ）
      const gateWBoss = Math.max(320, Math.floor(w - 60));
      const gateHNormal = 86;
      const gateHBoss = 118;
      const gateY = Math.floor(70 + p * (h - 280));
      const drawGateBox = (x, title, sub, active, kind, boxW) => {
        const gw = boxW || gateWNormal;
        const alpha = active ? 0.78 : 0.38;

        // 影
        const gh = (kind === "BOSS_GATE") ? gateHBoss : gateHNormal;

        b.fillRect(x + 3, gateY + 4, gw, gh, "rgba(0,0,0,0.35)");

        // 外枠（ゲームっぽいパネル）
        b.fillRect(x, gateY, gw, gh, `rgba(255,255,255,${alpha})`);
        b.fillRect(x + 2, gateY + 2, gw - 4, gh - 4, "rgba(0,0,0,0.68)");

        // 上のハイライト
        b.fillRect(x + 2, gateY + 2, gw - 4, 6, "rgba(255,255,255,0.12)");
        // 下の影
        b.fillRect(x + 2, gateY + gh - 8, gw - 4, 6, "rgba(0,0,0,0.22)");

        // 内枠ライン
        b.fillRect(x + 6, gateY + 8, gw - 12, 2, "rgba(255,255,255,0.10)");
        b.fillRect(x + 6, gateY + gh - 10, gw - 12, 2, "rgba(255,255,255,0.06)");

        // タイトル
        b.drawText(title, x, gateY + 8, gw, 24, "center");

        // ボスゲート：顔を枠内に収めて表示（ゲートと一緒に流れる）
        if (kind === "BOSS_GATE" && this._bossBmp && this._bossBmp.isReady() && this._bossBmp.width > 0) {
          const bw = this._bossBmp.width;
          const bh = this._bossBmp.height;

          const pad = 10;
          const innerX = x + pad;
          const innerY = gateY + pad;
          const innerW = gw - pad * 2;
          const innerH = gh - pad * 2;

          // 右側に顔、左側はテキスト領域
          const faceH = Math.max(32, Math.min(innerH, gh - 18));
          const faceW = faceH;
          const fx = x + Math.floor((gw - faceW) / 2);
          const fy = gateY + Math.floor((gh - faceH) / 2);

          // 顔の背景
          b.fillRect(fx - 2, fy - 2, faceW + 4, faceH + 4, "rgba(255,255,255,0.12)");
          b.fillRect(fx, fy, faceW, faceH, "rgba(0,0,0,0.45)");

          const scale = Math.min(faceW / bw, faceH / bh);
          const dw = Math.max(1, Math.floor(bw * scale));
          const dh = Math.max(1, Math.floor(bh * scale));
          const dx = fx + Math.floor((faceW - dw) / 2);
          const dy = fy + Math.floor((faceH - dh) / 2);
          b.blt(this._bossBmp, 0, 0, bw, bh, dx, dy, dw, dh);
        }

        // アイコン
        const iconS = 22;
        const ix = x + Math.floor(gw * 0.30) - iconS;
        const iy = gateY + 40;
        if (kind === "POWER") drawSwordIcon(b, ix, iy, iconS);
        else if (kind === "HP") drawHeartIcon(b, ix, iy, iconS);
        else if (kind === "BOSS_GATE") {
          // ボスは専用画像が主役なのでアイコンは出さない
        }
        else if (kind === "CRIT") drawStarIcon(b, ix, iy, iconS);

        b.drawText(sub, x, gateY + 44, gw, 42, "center");
      };

      // 下部パネル
      b.fillRect(0, h - 150, w, 150, "rgba(0,0,0,0.35)");

      if (TrainingState.phase === "boss") {
        const x = Math.floor((w - gateWBoss) / 2);
        const baseHp = TrainingState.bossHpBase;
        const label = `HP ${baseHp}`;
        drawGateBox(x, "ボス", label, true, "BOSS_GATE", gateWBoss);
      } else {
        const leftE = TrainingState.currentGates[0];
        const rightE = TrainingState.currentGates[1];
        const leftX = Math.floor((laneW - gateWNormal) / 2);
        const rightX = laneW + Math.floor((laneW - gateWNormal) / 2);

        const titleFor = (e) => {
          if (!e) return "";
          if (e.kind === "POWER") return "パワー";
          if (e.kind === "HP") return "HP";
          if (e.kind === "CRIT") return "会心率";
          return "";
        };

        drawGateBox(leftX, "ゲート", `${titleFor(leftE)} ${effectText(leftE)}`, TrainingState.lane === 0, leftE.kind, gateWNormal);
        drawGateBox(rightX, "ゲート", `${titleFor(rightE)} ${effectText(rightE)}`, TrainingState.lane === 1, rightE.kind, gateWNormal);
      }

      // プレイヤー（歩行風） + 現在値（画面下段中央）
      const st = trGet();
      const power = st.atk;
      const hp = st.hp;

      // アニメ（簡易）
      TrainingState.walkAnim = (TrainingState.walkAnim + 1) % 120;
      const useAlt = TrainingState.walkAnim >= 60;
      const pBmp = useAlt ? this._palBmp2 : this._palBmp1;

      const markY = h - 185;
      const markX = TrainingState.lane === 0 ? Math.floor(laneW * 0.5) : Math.floor(laneW * 1.5);

      if (pBmp && pBmp.isReady() && pBmp.width > 0 && pBmp.height > 0) {
        const scale = 1.45;
        const dw = Math.floor(pBmp.width * scale);
        const dh = Math.floor(pBmp.height * scale);
        b.blt(pBmp, 0, 0, pBmp.width, pBmp.height, markX - Math.floor(dw / 2), markY - Math.floor(dh / 2), dw, dh);
      } else {
        // 読めないときの保険
        b.fillRect(markX - 12, markY - 12, 24, 24, "rgba(255,255,255,0.85)");
      }

      // 現在値パネル（プレイヤーアイコンの“間”＝下段中央）
      const statW = Math.min(520, w - 40);
      const statH = 74;
      const statX = Math.floor((w - statW) / 2);
      const statY = h - 112;

      b.fillRect(statX, statY, statW, statH, "rgba(0,0,0,0.55)");
      b.fillRect(statX + 2, statY + 2, statW - 4, statH - 4, "rgba(255,255,255,0.10)");

      const oldSize = b.fontSize;
      b.fontSize = 28;

      // パワー（左側）
      const leftBlockW = Math.floor(statW / 2);
      drawSwordIcon(b, statX + 16, statY + 18, 26);
      b.drawText(`パワー ${power}`, statX + 50, statY + 10, leftBlockW - 60, 44, "left");

      // HP（右側）
      drawHeartIcon(b, statX + leftBlockW + 16, statY + 18, 26);
      b.drawText(`HP ${hp}`, statX + leftBlockW + 50, statY + 10, leftBlockW - 60, 44, "left");

      b.fontSize = oldSize;

      // 進行情報（左上：小さめ）
      const osTop = b.fontSize;
      b.fontSize = 16;
      b.drawText(`ゲート ${st.gate} / ボス ${st.boss}   会心率 ${Math.max(0, Number(TrainingState.critRate||0))}%`, 14, 10, w - 28, 22, "left");
      b.drawText("操作：左右キー / 画面タップ左右", 14, 28, w - 28, 22, "left");
      b.fontSize = osTop;

      // 直近ログ（上段中央）
      if (TrainingState.lastLogTimer > 0 && TrainingState.lastLog) {
        const lw = Math.min(720, w - 40);
        const lh = 44;
        const lx = Math.floor((w - lw) / 2);
        const ly = 70;
        b.fillRect(lx, ly, lw, lh, "rgba(0,0,0,0.55)");
        b.fillRect(lx + 2, ly + 2, lw - 4, lh - 4, "rgba(255,255,255,0.10)");
        const osLog = b.fontSize;
        b.fontSize = 22;
        b.drawText(TrainingState.lastLog, lx + 10, ly + 8, lw - 20, 28, "center");
        b.fontSize = osLog;
      }

      // フラッシュ
      if (TrainingState.flashTimer > 0) {
        const a = Math.min(0.22, TrainingState.flashTimer / 60);
        b.fillRect(0, 0, w, h, `rgba(255,255,255,${a})`);
      }


// 中断確認ウインドウ
if (TrainingState.confirmQuit && TrainingState.phase !== "defeat") {
  const boxW = Math.min(560, w - 40);
  const boxH = 160;
  const bx = Math.floor((w - boxW) / 2);
  const by = Math.floor(h * 0.58);
  b.fillRect(0, 0, w, h, "rgba(0,0,0,0.35)");
  b.fillRect(bx, by, boxW, boxH, "rgba(0,0,0,0.80)");
  b.fillRect(bx + 2, by + 2, boxW - 4, boxH - 4, "rgba(255,255,255,0.15)");
  const old = b.fontSize;
  b.fontSize = 28;
  b.drawText("途中でやめますか？", bx, by + 18, boxW, 40, "center");
  b.fontSize = 22;
  const btnW = 200;
  const btnH = 48;
  const yesX = bx + Math.floor(boxW * 0.25) - Math.floor(btnW / 2);
  const noX  = bx + Math.floor(boxW * 0.75) - Math.floor(btnW / 2);
  const btnY = by + 92;
  b.fillRect(yesX, btnY, btnW, btnH, "rgba(255,255,255,0.12)");
  b.fillRect(noX,  btnY, btnW, btnH, "rgba(255,255,255,0.12)");
  b.drawText("はい", yesX, btnY + 10, btnW, 28, "center");
  b.drawText("いいえ", noX, btnY + 10, btnW, 28, "center");
  b.fontSize = old;
}

      // 敗北ウインドウ（閉じるまで待機）
      if (TrainingState.phase === "defeat") {
        const boxW = Math.min(560, w - 40);
        const boxH = 150;
        const bx = Math.floor((w - boxW) / 2);
        const by = Math.floor(h * 0.40);
        b.fillRect(0, 0, w, h, "rgba(0,0,0,0.45)");
        b.fillRect(bx, by, boxW, boxH, "rgba(0,0,0,0.75)");
        b.fillRect(bx + 2, by + 2, boxW - 4, boxH - 4, "rgba(255,255,255,0.15)");

        const oldSize = b.fontSize;
        b.fontSize = 34;
        b.drawText("敗北・・・", bx, by + 14, boxW, 40, "center");
        b.fontSize = 22;
        b.drawText("画面のどこかをタップして終了", bx, by + 64, boxW, 30, "center");
        b.drawText(`ボス撃破数：${st.boss}`, bx, by + 96, boxW, 26, "center");
        b.fontSize = oldSize;
      }
    }
  }

  // -----------------------------
  // Plugin commands
  // -----------------------------

  const startTrainingCore = (entryCost, actorId) => {
    entryCost = Number(entryCost || 10000);
    actorId = Number(actorId || 1);

    if ($gameParty.gold() < entryCost) {
      $gameMessage.add(`Gが足りない！（必要：${entryCost}G）`);
      return false;
    }
    $gameParty.loseGold(entryCost);

    TrainingState.active = true;
    TrainingState.actorId = actorId;
    TrainingState.lane = 0;
    TrainingState.phase = "gate";
    TrainingState.defeated = false;
    TrainingState.bossHpBase = 0;
    TrainingState.bossHpLastBase = 0;
    TrainingState.lastLog = "";
    TrainingState.lastLogTimer = 0;
    TrainingState.flashTimer = 0;
    TrainingState.critRate = 0;
    TrainingState.confirmQuit = false;
    TrainingState.confirmChoice = 0;

    if (!TrainingState.warnedVarRange) {
      const ids = [CFG.varTrAtk, CFG.varTrHp, CFG.varTrHpMax, CFG.varTrGateCount, CFG.varTrBossCount, CFG.varTrRewardAtk, CFG.varTrRewardHp];
      const bad = ids.some(id => !isVarIdUsable(id));
      if (bad) {
        TrainingState.warnedVarRange = true;
        $gameMessage.add("（注）TR_* 変数IDが未設定/範囲外のため、内部ストレージで動作中");
      }
    }

    initTrainingVars();
    TrainingState.currentGates = [genOneLaneEffect(), genOneLaneEffect()];
    TrainingState.frameToNextGate = CFG.gateIntervalFrames;
    pushHudLog("トレーニング開始！");

    SceneManager.push(Scene_TrainingGymMiniGame);
    return true;
  };


  function showReceptionDialog(entryCost, actorId, interpreter) {
    // 受付会話 → 選択肢（必ず出す）
    $gameMessage.add(`ここは上級者向けトレーニングです。一回${entryCost}Gですがやりますか？`);
    $gameMessage.setChoices(["やる", "やめる"], 0, 1);
    $gameMessage.setChoiceCallback(n => {
      if (n === 0) startTrainingCore(entryCost, actorId);
    });

    // メッセージ待ち（イベント進行を止める）
    if (interpreter && interpreter.setWaitMode) interpreter.setWaitMode("message");
  }

  PluginManager.registerCommand(PLUGIN_NAME, "Start", function(args) {
    const entryCost = Number(args.entryCost || 10000);
    const actorId = Number(args.actorId || 1);
    // v2.15: 誤って「Start」を使っても確認を出す（会話なし即開始を防ぐ）
    showReceptionDialog(entryCost, actorId, this);
  });


  PluginManager.registerCommand(PLUGIN_NAME, "ReceptionStart", function(args) {
    const entryCost = Number(args.entryCost || 10000);
    const actorId = Number(args.actorId || 1);
    showReceptionDialog(entryCost, actorId, this);
  });
PluginManager.registerCommand(PLUGIN_NAME, "EndNow", () => {
    if (TrainingState.active) endTraining();
  });

  window.TrainingGymSignMiniGame_End = endTraining;

})();