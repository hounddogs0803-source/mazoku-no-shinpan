/*:
 * @target MZ
 * @plugindesc 怪物祭：優勝スイッチON専用 v1.1（プラグインコマンドでSwitch201をON）
 * @author コード72
 *
 * @help
 * ■目的
 * 怪物祭「優勝後」の進行はイベントページで管理し、
 * このプラグインは「優勝スイッチをONにする」ことだけに役割を限定します。
 *
 * ■動作
 * - 自動チェック（マップ開始時/ロード時など）は一切しません。
 * - プラグインコマンド実行時のみ、指定スイッチをONにします。
 * - 一度ONにしたスイッチは、このプラグインではOFFに戻しません。
 *
 * ■使い方
 * 1) 本プラグインをON
 * 2) イベントコマンド「プラグインコマンド」から
 *    「優勝スイッチをON」を呼ぶ
 *
 * @param victorySwitchId
 * @text 優勝スイッチID
 * @type switch
 * @default 201
 *
 * @param debug
 * @text デバッグログ
 * @type boolean
 * @default false
 *
 * @command turnOnVictorySwitch
 * @text 優勝スイッチをON
 * @desc 指定した優勝スイッチIDをONにします（OFFには戻しません）
 */
(() => {
  'use strict';

  const PLUGIN_NAME =
    (document.currentScript && document.currentScript.src.match(/([^\/]+)\.js$/)?.[1]) ||
    'MF_MonsterFestival_VictorySwitchOnly';

  const p = PluginManager.parameters(PLUGIN_NAME);
  const SW_ID = Number(p.victorySwitchId || 201);
  const DEBUG = String(p.debug || 'false') === 'true';

  const log = (...a) => { if (DEBUG) console.log(`[${PLUGIN_NAME}]`, ...a); };

  PluginManager.registerCommand(PLUGIN_NAME, 'turnOnVictorySwitch', () => {
    if (!$gameSwitches) return;
    if (!$gameSwitches.value(SW_ID)) {
      $gameSwitches.setValue(SW_ID, true);
      log(`switch${SW_ID}=ON`);
    } else {
      log(`switch${SW_ID} already ON`);
    }
  });
})();
