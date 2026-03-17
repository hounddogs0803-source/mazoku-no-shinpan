/*:
 * @target MZ
 * @plugindesc 怪物祭：宿屋ファミ会話分岐＋優勝後マップ3入場で魔王の間へ転送 v1.2
 * @author コード65
 *
 * @help
 * v1.2 修正：
 * - 2回目以降も初回会話が繰り返される問題を対策。
 *   → 初回会話を開始した瞬間に「初回会話済みスイッチ」をONにします。
 *   （会話途中で中断しても次回は短文になります）
 *
 * 【機能】
 * 1) マップ25の「ファミ」イベントに話しかけた時、
 *    怪物祭優勝前/初回のみ指定会話を自動実行します。
 *    初回会話後は「がんばれよ。」のみになります。
 *
 * 2) 怪物祭優勝後（勝利スイッチON）にマップ3へ入った瞬間、
 *    1回だけ自動でマップ26へ転送します（以後は転送しません）。
 *
 * 【対象イベントの見つけ方（優先順）】
 *  A) 宿屋ファミイベントID（innFamiEventId が 1以上）
 *  B) イベント名に含まれる文字（innFamiEventNameContains が空でない）
 *  C) 座標一致（innFamiX / innFamiY）
 *
 * @param victorySwitchId
 * @text 怪物祭優勝スイッチID
 * @type switch
 * @default 201
 *
 * @param famiTalkedSwitchId
 * @text 宿屋ファミ初回会話済みスイッチID
 * @type switch
 * @default 202
 *
 * @param postVictoryWarpDoneSwitchId
 * @text 優勝後ワープ済みスイッチID
 * @type switch
 * @default 203
 *
 * @param innMapId
 * @text 宿屋マップID
 * @type number
 * @default 25
 *
 * @param innFamiEventId
 * @text 宿屋ファミイベントID（最優先）
 * @type number
 * @default 0
 *
 * @param innFamiEventNameContains
 * @text 宿屋ファミ イベント名に含まれる文字
 * @type string
 * @default
 *
 * @param innFamiX
 * @text ファミX（座標一致）
 * @type number
 * @default 10
 *
 * @param innFamiY
 * @text ファミY（座標一致）
 * @type number
 * @default 5
 *
 * @param faceFami
 * @text ファミ顔グラ名
 * @type string
 * @default fami.face
 *
 * @param faceMogu
 * @text モグリン顔グラ名
 * @type string
 * @default mogu.face
 *
 * @param facePalpal
 * @text パルパル顔グラ名
 * @type string
 * @default palpal.face
 *
 * @param villageMapId
 * @text カジの村マップID
 * @type number
 * @default 3
 *
 * @param demonRoomMapId
 * @text 魔王の間マップID
 * @type number
 * @default 26
 *
 * @param demonX
 * @text 魔王の間 転送X
 * @type number
 * @default 0
 *
 * @param demonY
 * @text 魔王の間 転送Y
 * @type number
 * @default 0
 *
 * @param demonDir
 * @text 魔王の間 向き(2/4/6/8)
 * @type number
 * @default 2
 */

(() => {
  "use strict";

  const PLUGIN_NAME = "MonsterFestival_Branching";
  const params = PluginManager.parameters(PLUGIN_NAME);

  const victorySwitchId = Number(params.victorySwitchId || 201);
  const famiTalkedSwitchId = Number(params.famiTalkedSwitchId || 202);
  const postVictoryWarpDoneSwitchId = Number(params.postVictoryWarpDoneSwitchId || 203);

  const innMapId = Number(params.innMapId || 25);
  const innFamiEventId = Number(params.innFamiEventId || 0);
  const innFamiEventNameContains = String(params.innFamiEventNameContains || "").trim();
  const innFamiX = Number(params.innFamiX || 10);
  const innFamiY = Number(params.innFamiY || 5);

  const faceFami = String(params.faceFami || "fami.face");
  const faceMogu = String(params.faceMogu || "mogu.face");
  const facePalpal = String(params.facePalpal || "palpal.face");

  const villageMapId = Number(params.villageMapId || 3);
  const demonRoomMapId = Number(params.demonRoomMapId || 26);
  const demonX = Number(params.demonX || 0);
  const demonY = Number(params.demonY || 0);
  const demonDir = Number(params.demonDir || 2);

  // Event command codes
  const CMD_SHOW_TEXT = 101;
  const CMD_TEXT_LINE = 401;
  const CMD_END = 0;

  function showText(faceName, faceIndex, lines) {
    const list = [];
    list.push({ code: CMD_SHOW_TEXT, indent: 0, parameters: [faceName, faceIndex, 0, 2, ""] });
    for (const line of lines) list.push({ code: CMD_TEXT_LINE, indent: 0, parameters: [line] });
    return list;
  }

  function endList() {
    return [{ code: CMD_END, indent: 0, parameters: [] }];
  }

  function famiPreVictoryFirstTalkList() {
    const list = [];
    list.push(...showText(faceFami, 0, ["…お前らは…。", "俺に何か用か？"]));

    list.push(...showText(faceMogu, 0, [
      "モグはモグリンっていうんだ。こっちはパルパル。",
      "モグたち四天王になりたいんだ。なれるかな？"
    ]));

    list.push(...showText(faceFami, 0, [
      "ハハッ。四天王である俺に聞くなんて",
      "おもしろいやつだな。わかった、",
      "いい方法を教えてやろう。"
    ]));

    list.push(...showText(facePalpal, 0, ["いい方法？"]));

    list.push(...showText(faceFami, 0, [
      "ああ。怪物祭は四天王ごとのトーナメントだ。",
      "モグリン、お前はマキシゴーのトーナメントに",
      "参加するんだ。"
    ]));

    list.push(...showText(faceMogu, 0, ["マキシゴーってあのラケットの四天王？"]));

    list.push(...showText(faceFami, 0, [
      "ワニのほうが特徴的だろ…。まあいい。",
      "マキシゴーは四天王の中でも一番弱い。",
      "それでもこのあたりじゃ無敵だけどな。"
    ]));

    list.push(...showText(faceMogu, 0, ["じゃあそのマキシゴーさんに勝てばいいんだね。"]));

    list.push(...showText(faceFami, 0, ["ああ。簡単じゃあねえけど、がんばれよ。"]));
    list.push(...endList());
    return list;
  }

  function famiShortList() {
    const list = [];
    list.push(...showText(faceFami, 0, ["がんばれよ。"]));
    list.push(...endList());
    return list;
  }

  function isInnFamiEvent(gameEvent) {
    if ($gameMap.mapId() !== innMapId) return false;
    if (innFamiEventId >= 1 && gameEvent.eventId() === innFamiEventId) return true;

    if (innFamiEventNameContains) {
      const ev = gameEvent.event();
      const name = (ev && ev.name) ? String(ev.name) : "";
      if (name.includes(innFamiEventNameContains)) return true;
    }
    return gameEvent.x === innFamiX && gameEvent.y === innFamiY;
  }

  const _Game_Event_start = Game_Event.prototype.start;
  Game_Event.prototype.start = function() {
    try {
      if (isInnFamiEvent(this)) {
        const victory = $gameSwitches.value(victorySwitchId);

        if (!victory) {
          const talked = $gameSwitches.value(famiTalkedSwitchId);
          if (!talked) {
            // ★ v1.2 fix: mark as talked immediately so it won't repeat
            $gameSwitches.setValue(famiTalkedSwitchId, true);
            $gameMap._interpreter.setup(famiPreVictoryFirstTalkList(), this.eventId());
            return;
          } else {
            $gameMap._interpreter.setup(famiShortList(), this.eventId());
            return;
          }
        } else {
          // 優勝後：現時点では短いセリフのみ（後で差し替え）
          $gameMap._interpreter.setup(famiShortList(), this.eventId());
          return;
        }
      }
    } catch (e) {
      console.error(e);
    }
    _Game_Event_start.call(this);
  };

  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);

    try {
      const onVillage = $gameMap.mapId() === villageMapId;
      const victory = $gameSwitches.value(victorySwitchId);
      const done = $gameSwitches.value(postVictoryWarpDoneSwitchId);

      if (onVillage && victory && !done) {
        $gameSwitches.setValue(postVictoryWarpDoneSwitchId, true);

        const list = [
          { code: 221, indent: 0, parameters: [] },
          { code: 201, indent: 0, parameters: [0, demonRoomMapId, demonX, demonY, demonDir, 0] },
          { code: 222, indent: 0, parameters: [] },
          ...endList()
        ];
        $gameMap._interpreter.setup(list, 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

})();