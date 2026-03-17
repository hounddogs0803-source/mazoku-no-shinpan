/*:
 * @target MZ
 * @plugindesc v1.01 最大HP/最大MPが増えた分だけ現在HP/MPも増やす（手動コマンド＋アイテム使用は自動対応）
 * @author ChatGPT
 *
 * @help
 * 【目的】
 * ・最大HP/最大MP（mhp/mmp）が増えた時、その増えた差分だけ現在HP/MPも増やします。
 * ・自動フックで不安定になりやすい処理（refresh依存）は行いません。
 *
 * 【自動対応】
 * ・メニュー/戦闘で「アイテム使用」により最大HP/MPが増えた場合は、自動で差分ぶん現在HP/MPも増やします。
 *   （アイテムの「能力値増減（最大HP+）」を維持したまま動きます）
 *
 * 【手動コマンド（安定）】
 * ・トレーニング終了時の一括反映や、独自のレベルアップ処理など
 *   “最大値を増やす処理が走る場所”の前後にコマンドを挟むことで確実に同期できます。
 *
 *   1) 事前記録：RecordMaxHpMp
 *   2) 最大値を増やす処理（トレーニング反映/経験値付与など）
 *   3) 差分反映：ApplyMaxHpMpDelta
 *
 * ・トレーニング後に「最大＝現在（満タン）」にしたい場合は FillHpMpToMax を使ってください。
 *
 * 【注意】
 * ・このプラグインはHP/MPを0に落とすような処理はしません。
 * ・他プラグインがHP/MPを直接操作しても、このプラグインは setHp/setMp を呼ばず
 *   内部値を安全に補正します。
 *
 * @command RecordMaxHpMp
 * @text 最大HP/MPを記録
 * @desc パーティ全員の現在の最大HP/最大MPを記録します（後で差分反映するため）。
 *
 * @command ApplyMaxHpMpDelta
 * @text 差分ぶん現在HP/MPを増やす
 * @desc 記録値と現在の最大HP/MPの差分ぶんだけ、現在HP/MPを増やします（パーティ全員）。
 *
 * @command FillHpMpToMax
 * @text HP/MPを最大まで回復
 * @desc パーティ全員のHP/MPを最大まで回復します（トレーニング後に満タンにしたい時用）。
 */

(() => {
  'use strict';

  const PLUGIN_NAME = 'C59_MaxHpMpSync_Manual_v1.01';

  // --- Internal record store (not saved intentionally; call Record before Apply)
  // key: actorId -> { mhp, mmp }
  const _record = new Map();

  function safeClampHpMp(actor) {
    // Ensure internal values are valid without triggering recursive refresh.
    const mhp = Math.max(1, actor.mhp || 1);
    const mmp = Math.max(0, actor.mmp || 0);
    actor._hp = Math.max(0, Math.min(actor._hp ?? 0, mhp));
    actor._mp = Math.max(0, Math.min(actor._mp ?? 0, mmp));
  }

  function addDeltaHpMp(actor, deltaHp, deltaMp) {
    if (!actor) return;
    // If max is temporarily invalid, do nothing.
    if (!(actor.mhp >= 1) || !(actor.mmp >= 0)) return;

    // Apply deltas safely.
    const newHp = (actor._hp ?? 0) + (deltaHp || 0);
    const newMp = (actor._mp ?? 0) + (deltaMp || 0);

    // Clamp to new maxima.
    actor._hp = Math.max(0, Math.min(newHp, actor.mhp));
    actor._mp = Math.max(0, Math.min(newMp, actor.mmp));

    // Keep consistency.
    safeClampHpMp(actor);
  }

  function recordParty() {
    _record.clear();
    for (const actor of $gameParty.members()) {
      _record.set(actor.actorId(), { mhp: actor.mhp, mmp: actor.mmp });
    }
  }

  function applyPartyDelta() {
    for (const actor of $gameParty.members()) {
      const rec = _record.get(actor.actorId());
      if (!rec) continue;
      const dHp = Math.max(0, (actor.mhp || 0) - (rec.mhp || 0));
      const dMp = Math.max(0, (actor.mmp || 0) - (rec.mmp || 0));
      if (dHp > 0 || dMp > 0) addDeltaHpMp(actor, dHp, dMp);
    }
  }

  function fillPartyToMax() {
    for (const actor of $gameParty.members()) {
      if (!actor) continue;
      if (actor.mhp >= 1) actor._hp = actor.mhp;
      if (actor.mmp >= 0) actor._mp = actor.mmp;
      safeClampHpMp(actor);
    }
  }

  // --- Plugin Commands
  PluginManager.registerCommand(PLUGIN_NAME, 'RecordMaxHpMp', () => {
    recordParty();
  });

  PluginManager.registerCommand(PLUGIN_NAME, 'ApplyMaxHpMpDelta', () => {
    applyPartyDelta();
  });

  PluginManager.registerCommand(PLUGIN_NAME, 'FillHpMpToMax', () => {
    fillPartyToMax();
  });

  // --- Auto support for item usage (menu/battle)
  // Keep it minimal: record target max BEFORE apply, and if max increased by item effects, add delta.
  const _Game_Action_apply = Game_Action.prototype.apply;
  Game_Action.prototype.apply = function(target) {
    // Only actors (HP/MP) and only when using an item.
    const isActor = target && target.isActor && target.isActor();
    const isItem = this.isItem && this.isItem();

    let preMhp = 0;
    let preMmp = 0;

    if (isActor && isItem) {
      preMhp = target.mhp;
      preMmp = target.mmp;
    }

    _Game_Action_apply.call(this, target);

    if (isActor && isItem) {
      const postMhp = target.mhp;
      const postMmp = target.mmp;
      const dHp = Math.max(0, (postMhp || 0) - (preMhp || 0));
      const dMp = Math.max(0, (postMmp || 0) - (preMmp || 0));
      if (dHp > 0 || dMp > 0) {
        addDeltaHpMp(target, dHp, dMp);
      } else {
        // Still clamp to be safe.
        safeClampHpMp(target);
      }
    }
  };

})();
