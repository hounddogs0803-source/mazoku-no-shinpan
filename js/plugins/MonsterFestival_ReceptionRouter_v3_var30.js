/*:
 * @target MZ
 * @plugindesc 怪物祭 受付ルーター v3（変数0030で 1回戦/2回戦/準決勝/決勝 を自動切替）
 * @author ChatGPT
 *
 * @help
 * セブンのイベントにはこのプラグインコマンドだけを置く：
 *   怪物祭：受付（自動切替）
 *
 * 変数0030（怪物祭進行）の値で呼び分け：
 *  0: 1回戦
 *  1: 2回戦
 *  2: 準決勝
 *  3: 決勝
 *  4以上: クリア後セリフ
 *
 * ※内部で呼び出すプラグイン名は固定。
 *   ファイル名を変える場合は、ここも一致させること。
 *
 * @command StartReception
 * @text 怪物祭：受付（自動切替）
 * @desc 変数0030の値で受付を自動切替
 *
 * @param festivalVarId
 * @text 怪物祭進行 変数ID
 * @type variable
 * @default 30
 *
 * @param clearMessage
 * @text クリア後セリフ（顔なし）
 * @type string
 * @default もう怪物祭は終わりや。帰り。
 */

(() => {
  'use strict';

  const PLUGIN_NAME = (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) || 'MonsterFestival_ReceptionRouter_v3_var30';
  const params = PluginManager.parameters(PLUGIN_NAME);

  const FESTIVAL_VAR_ID = Number(params.festivalVarId || 30);
  const CLEAR_MSG = String(params.clearMessage || 'もう怪物祭は終わりや。帰り。');

  function p() {
    if (FESTIVAL_VAR_ID > 0 && $gameVariables) return Number($gameVariables.value(FESTIVAL_VAR_ID) || 0);
    return 0;
  }

  function call(interpreter, pluginName, commandName, args) {
    try {
      PluginManager.callCommand(interpreter, pluginName, commandName, args || {});
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }

  function showNoFace(text) {
    if ($gameMessage.isBusy()) return;
    $gameMessage.setFaceImage('', 0);
    $gameMessage.setBackground(0);
    $gameMessage.setPositionType(2);
    if ($gameMessage.setSpeakerName) $gameMessage.setSpeakerName('');
    for (const ln of String(text || '').split('\n')) $gameMessage.add(ln);
  }

  PluginManager.registerCommand(PLUGIN_NAME, 'StartReception', function() {
    const v = p();
    const itp = $gameMap && $gameMap._interpreter ? $gameMap._interpreter : this;

    if (v <= 0) {
      const ok = call(itp, 'MonsterFestival_R1_StandaloneHP_v15_var30', 'StartReceptionR1', { zoomScale: '1.80' });
      if (!ok) console.warn('R1受付の呼び出しに失敗：プラグイン名を確認');
      return;
    }
    if (v === 1) {
      const ok = call(itp, 'MonsterFestival_R2_StandaloneHP_v2_var30', 'StartReceptionR2', { zoomScale: '1.80' });
      if (!ok) console.warn('R2受付の呼び出しに失敗：プラグイン名を確認');
      return;
    }
    if (v === 2) {
      const ok = call(itp, 'MonsterFestival_SF_StandaloneHP_v2_var30', 'StartReceptionSF', { zoomScale: '1.80' });
      if (!ok) console.warn('準決勝受付の呼び出しに失敗：プラグイン名を確認');
      return;
    }
    if (v === 3) {
      const ok = call(itp, 'MonsterFestival_Final_StandaloneHP_v2_var30', 'StartReceptionFinal', { zoomScale: '1.80' });
      if (!ok) console.warn('決勝受付の呼び出しに失敗：プラグイン名を確認');
      return;
    }

    showNoFace(CLEAR_MSG);
  });

})();