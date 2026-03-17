/*:
 * @target MZ
 * @plugindesc プロローグ用カットシーン（自動開始・中心合わせ改・キャラ演出強化） v1.8.1
 * @author コード28
 *
 * @help
 * 【この版で直すもの】
 * 1) 会議シーンのカメラ：魔王ではなく「４天王ライン」を中心にして、魔王が少し上に見える配置にします。
 * 2) 無限ループ防止：
 *    - 呼び出し元イベントのセルフスイッチAをON（従来）
 *    - さらに「一度再生したら二度目は再生しない」内部フラグを追加（確実）
 * 3) キャラを動かす：イベント番号を要求せず、キャラ画像名で探して簡易モーションを入れます。
 *
 * 使い方（推奨：New Game直後の開始マップに自動実行イベント）
 *  - EVページ1：トリガー「自動実行」
 *    1) プラグインコマンド StartPrologue
 *  - EVページ2：条件「セルフスイッチA」 ON（中身空）
 *
 * -------------------------------
 * 【固定マップID（このプロジェクト前提）】
 *  PG01（カジの村）= 19
 *  PG02（魔王城 会議）= 7
 *  PG03（宝物庫）= 6
 *  最終転送マップID = 3 / 最終座標(7,12) / 最終向き=8
 * -------------------------------
 *
 * @command StartPrologue
 * @text StartPrologue
 * @desc プロローグ全編再生（PG01→PG02→PG03→最終転送）
 *
 * @param MapIds
 * @text マップID
 *
 * @param pg01MapId
 * @parent MapIds
 * @type number
 * @min 1
 * @text PG01マップID（カジの村）
 * @default 19
 *
 * @param pg02MapId
 * @parent MapIds
 * @type number
 * @min 1
 * @text PG02マップID（魔王城 会議）
 * @default 7
 *
 * @param pg03MapId
 * @parent MapIds
 * @type number
 * @min 1
 * @text PG03マップID（宝物庫）
 * @default 6
 *
 
 *
 * @param pg04MapId
 * @parent MapIds
 * @type number
 * @min 1
 * @text PG04マップID（主人公プロローグ）
 * @default 14
 *
 * @param pg04X
 * @parent MapIds
 * @type number
 * @min 0
 * @text PG04開始X
 * @default 7
 *
 * @param pg04Y
 * @parent MapIds
 * @type number
 * @min 0
 * @text PG04開始Y
 * @default 7
 *
 * @param pg04Dir
 * @parent MapIds
 * @type select
 * @option 下
 * @value 2
 * @option 左
 * @value 4
 * @option 右
 * @value 6
 * @option 上
 * @value 8
 * @text PG04開始向き
 * @default 2

 * @param finalMapId
 * @parent MapIds
 * @type number
 * @min 1
 * @text 最終転送マップID（自由行動へ）
 * @default 3
 *
 * @param finalX
 * @parent MapIds
 * @type number
 * @min 0
 * @text 最終X
 * @default 12
 *
 * @param finalY
 * @parent MapIds
 * @type number
 * @min 0
 * @text 最終Y
 * @default 9
 *
 * @param finalDir
 * @parent MapIds
 * @type select
 * @option 下
 * @value 2
 * @option 左
 * @value 4
 * @option 右
 * @value 6
 * @option 上
 * @value 8
 * @text 最終向き
 * @default 8
 *
 * @param Camera
 * @text カメラ/ズーム
 *
 * @param enableAutoCenter
 * @parent Camera
 * @type boolean
 * @text 自動で画面中央に寄せる
 * @default true
 *
 * @param enableZoom
 * @parent Camera
 * @type boolean
 * @text シーン開始時にズームする
 * @default true
 *
 * @param zoomScalePg01
 * @parent Camera
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 2.00
 * @text PG01ズーム倍率
 * @default 1.15
 *
 * @param zoomScalePg02
 * @parent Camera
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 2.00
 * @text PG02ズーム倍率
 * @default 1.20
 *
 * @param zoomScalePg03
 *
 * @param zoomScalePg04
 * @parent Camera
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 6.00
 * @text PG04ズーム倍率
 * @default  2.50

 * @parent Camera
 * @type number
 * @decimals 2
 * @min 1.00
 * @max 2.00
 * @text PG03ズーム倍率
 * @default 1.10
 *
*
* @param PostPrologue
* @text プロローグ後処理
*
* @param postPrologueSwitchId
* @parent PostPrologue
* @type switch
* @text プロローグ完了スイッチ
* @desc ONにすると「プロローグ後」としてイベント側で条件分岐に使えます（例：ファミ・村人を消す）。
* @default 901
 * @param Debug
 * @text デバッグ
 *
 * @param debugMessage
 * @parent Debug
 * @type boolean
 * @text デバッグメッセージ表示
 * @default false


 *
 * @param debugSkipSwitchId
 * @parent Debug
 * @type switch
 * @text デバッグ：強制スキップスイッチ
 * @desc このスイッチがONの間は、StartPrologue（自動/手動）を強制スキップします。テスト用途。
 * @default 22
 * @param autoSkipOnPlaytest
 * @parent Debug
 * @type bool
 * @text デバッグ：テスト起動なら自動スキップ
 * @desc Playtest（テスト起動）のときは、StartPrologue（自動/手動）を自動でスキップします。開発中の作業用。
 * @default true
 * @param autoStartOnNewGame
 * @type boolean
 * @text ニューゲームで自動開始
 * @default true
 */

(() => {
  "use strict";

  const PLUGIN_NAME = (() => {
    const cs = document.currentScript;
    if (cs && cs.src) {
      const m = cs.src.match(/([^/\\]+)\.js$/);
      if (m) return m[1];
    }
    return "Cutscene_Prologue_fixed_v150_linebreakfix_v177";
  })();

  const params = PluginManager.parameters(PLUGIN_NAME);

  // PG01 は「プロローグ専用カジの村」(MapID:19) をデフォルトにする
  const pg01MapId = Number(params.pg01MapId || 19);
  const pg02MapId = Number(params.pg02MapId || 7);
  const pg03MapId = Number(params.pg03MapId || 6);
  const pg04MapId = Number(params.pg04MapId || 14);
  const pg04X = Number(params.pg04X || 7);
  const pg04Y = Number(params.pg04Y || 7);
  const pg04Dir = Number(params.pg04Dir || 2);
  const finalMapId = Number(params.finalMapId || 3);
  const finalX = Number(params.finalX || 12);
  const finalY = Number(params.finalY || 9);
  const finalDir = Number(params.finalDir || 8);

  const enableAutoCenter = String(params.enableAutoCenter || "true") === "true";
  const enableZoom = String(params.enableZoom || "true") === "true";
  const zoomScalePg01 = Number(params.zoomScalePg01 || 1.15);
  const zoomScalePg02 = Number(params.zoomScalePg02 || 1.20);
  const zoomScalePg03 = Number(params.zoomScalePg03 || 1.10);
  const zoomScalePg04 = Number(params.zoomScalePg04 || 1.00);
  const postPrologueSwitchId = Number(params.postPrologueSwitchId || 901);

  const debugMessage = String(params.debugMessage || "false") === "true";
  const debugSkipSwitchId = Number(params.debugSkipSwitchId || 22);
  const autoSkipOnPlaytest = String(params.autoSkipOnPlaytest || "true") === "true";
  const autoStartOnNewGame = String(params.autoStartOnNewGame || "true") === "true";


  // =========================
  // カメラを「寄せていく」演出（Tween）
  // =========================
  // Scriptコマンドから呼べるようにグローバルへ公開する。
  // 使い方：CutscenePrologue_startCamTween(centerX, centerY, zoomScale, frames)
  //        CutscenePrologue_startCamTweenByNames(["fami","ファミ"], zoomScale, frames, yOffsetTiles)
  function _CutscenePrologue_clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }
  function _CutscenePrologue_screenCenterZoom(scale){
    try{
      const zx = (Graphics && Graphics.width) ? Graphics.width / 2 : 0;
      const zy = (Graphics && Graphics.height) ? Graphics.height / 2 : 0;
      if ($gameScreen && typeof $gameScreen.setZoom === "function") $gameScreen.setZoom(zx, zy, Number(scale || 1.0));
    }catch(e){}
  }
  function _CutscenePrologue_setDisplayCenter(cx, cy){
    try{
      if (!$gameMap) return;
      const tw = $gameMap.screenTileX ? $gameMap.screenTileX() : 17;
      const th = $gameMap.screenTileY ? $gameMap.screenTileY() : 13;
      const mx = ($dataMap && $dataMap.width) ? $dataMap.width : 0;
      const my = ($dataMap && $dataMap.height) ? $dataMap.height : 0;
      let dx = cx - tw / 2;
      let dy = cy - th / 2;
      if (mx > 0) dx = _CutscenePrologue_clamp(dx, 0, Math.max(0, mx - tw));
      if (my > 0) dy = _CutscenePrologue_clamp(dy, 0, Math.max(0, my - th));
      if (typeof $gameMap.setDisplayPos === "function") $gameMap.setDisplayPos(dx, dy);
    }catch(e){}
  }
  function _CutscenePrologue_findEventByNames(names){
    try{
      const arr = (Array.isArray(names) ? names : [names]).map(s=>String(s||""));
      for (const ev of $gameMap.events()) {
        if (!ev || !ev.event) continue;
        const en = ev.event().name || "";
        const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
        if (arr.some(n => en===n || cn===n || en.includes(n) || cn.includes(n))) return ev;
      }
    }catch(e){}
    return null;
  }

  function CutscenePrologue_startCamTween(centerX, centerY, zoomScale, frames){
    try{
      if (!$gameSystem || !$gameMap) return;
      const f = Math.max(1, Number(frames || 18));
      const sx = ($gameMap.displayX && $gameMap.displayX()) || 0;
      const sy = ($gameMap.displayY && $gameMap.displayY()) || 0;
      const sz = ($gameScreen && $gameScreen._zoomScale != null) ? Number($gameScreen._zoomScale) : 1.0;

      // 目標位置は「centerX,centerY が画面中心になる displayPos」
      const tw = $gameMap.screenTileX ? $gameMap.screenTileX() : 17;
      const th = $gameMap.screenTileY ? $gameMap.screenTileY() : 13;
      const mx = ($dataMap && $dataMap.width) ? $dataMap.width : 0;
      const my = ($dataMap && $dataMap.height) ? $dataMap.height : 0;
      let tx = Number(centerX || 0) - tw / 2;
      let ty = Number(centerY || 0) - th / 2;
      if (mx > 0) tx = _CutscenePrologue_clamp(tx, 0, Math.max(0, mx - tw));
      if (my > 0) ty = _CutscenePrologue_clamp(ty, 0, Math.max(0, my - th));

      const tz = Math.max(1.0, Number(zoomScale || 1.0));
      $gameSystem._CutscenePrologueCamTween = {
        fromX: sx, fromY: sy, toX: tx, toY: ty,
        fromZ: sz, toZ: tz,
        total: f, left: f
      };
    }catch(e){}
  }

  function CutscenePrologue_startCamTweenByNames(names, zoomScale, frames, yOffsetTiles){
    try{
      const ev = _CutscenePrologue_findEventByNames(names);
      if (!ev) return false;
      const off = Number(yOffsetTiles || 0);
      CutscenePrologue_startCamTween(ev.x, Math.max(0, ev.y + off), zoomScale, frames);
      return true;
    }catch(e){ return false; }
  }

  // グローバル公開（Scriptコマンドから使う）
  try { globalThis.CutscenePrologue_startCamTween = CutscenePrologue_startCamTween; } catch(e){}
  try { globalThis.CutscenePrologue_startCamTweenByNames = CutscenePrologue_startCamTweenByNames; } catch(e){}

  function isDebugForceSkip() {
    try {
      const id = Number(debugSkipSwitchId || 0);
      if (id <= 0) return false;
      if (!$gameSwitches) return false;
      return !!$gameSwitches.value(id);
    } catch (e) {
      return false;
    }
  }


  function isPlaytestForceSkip() {
    try {
      if (!autoSkipOnPlaytest) return false;
      // Playtest判定：ツクールMZのテスト起動（-test）
      if (typeof Utils !== "undefined" && Utils.isOptionValid) {
        return !!Utils.isOptionValid("test");
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function shouldForceSkipPrologue() {
    return isDebugForceSkip() || isPlaytestForceSkip();
  }

  const cmd = (code, parameters = [], indent = 0) => ({ code, indent, parameters });
  const se = (name, volume = 90) => ({ name, volume, pitch: 100, pan: 0 });

  function getFaceForSpeaker(speaker) {
    const map = {
      "ファミ": "fami.face",
      "村人": "murabito.face",
      "セブン": "seven.face",
      "ソン老師": "sonroushi.face",
      "マキシゴー": "maxigo.face",
      "レフェリーモンキー": "refereemonkey.face",
      "モグリン": "mogu.face",
      "パルパル": "palpal.face",
      "魔王アイオーン": "maouface"
    };
    const faceName = map[String(speaker || "").trim()];
    if (!faceName) return { faceName: "", faceIndex: 0 };
    return { faceName, faceIndex: 0 };
  }

  function text(list, name, lines) {
    const f = getFaceForSpeaker(name);
    list.push(cmd(101, [f.faceName, f.faceIndex, 0, 2, name]));
    for (const l of lines) list.push(cmd(401, [l]));
  }
  // PG04用：見切れ防止のため、文字数で自動改行してから表示
  function wrapJa(str, maxChars, maxLines) {
    const s = String(str ?? "");
    const max = Math.max(8, Number(maxChars || 20));
    const limit = Math.max(1, Number(maxLines || 2));

    // 制御文字は数えない（\C[1] など）
    const plainLen = (t) => t
      .replace(/\\[A-Z]\[[0-9]+\]/gi, "")
      .replace(/\\./g, "")
      .length;

    const breakChars = /[、。！？…]/;
    const lines = [];
    let buf = "";
    let lastBreak = -1; // buf内のインデックス

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      buf += ch;
      if (breakChars.test(ch)) lastBreak = buf.length - 1;

      if (plainLen(buf) > max) {
        // 直近の句読点で切れればそこで切る（ただし短すぎる切り方はしない）
        let cutPos = -1;
        if (lastBreak >= 0 && lastBreak >= Math.floor(buf.length * 0.45)) cutPos = lastBreak + 1;

        if (cutPos < 0) {
          // それでもダメなら直前で切る
          cutPos = buf.length - 1;
        }

        // 禁則：行頭に置きたくない文字（助詞1文字/句読点/閉じ括弧など）は、なるべく前の行に吸収する
        // ※どうしても収まらないときだけ例外的に分割する
        const badLineHead = /^(?:[、。！？…）】』」〕〉》]|ー|[ぁぃぅぇぉっゃゅょゎ]|[がぎぐげござじずぜぞだぢづでどぱぴぷぺぽばびぶべぼぁぃぅぇぉっゃゅょゎ]|[をにへとがはもでよねなさ]|ら)$/;
        const pairFix = [
          ['か','ら'], // から
          ['け','ど'], // けど
          ['の','に'], // のに
          ['の','で'], // ので
          ['と','は'], // とは
          ['っ','て'], // って
          ['で','も'], // でも
        ];
        // 例：おいしくないか|らね → おいしくない|からね
        for (const [h, t] of pairFix) {
          if (cutPos > 0 && buf[cutPos-1] === h && buf[cutPos] === t) { cutPos -= 1; break; }
        }
        // 行頭が不自然なら、少しだけ前へ戻して調整
        for (let k = 0; k < 3 && cutPos > 1; k++) {
          const next = buf.slice(cutPos);
          if (!next) break;
          if (!badLineHead.test(next[0])) break;
          cutPos -= 1;
        }
        const head = buf.slice(0, cutPos);
        const tail = buf.slice(cutPos);
        if (head) lines.push(head);
        buf = tail;
        lastBreak = -1;
        // tailの中で直近の句読点位置を再計算
        for (let j = 0; j < buf.length; j++) if (breakChars.test(buf[j])) lastBreak = j;

        if (lines.length >= limit - 1) break;
      }
    }

    if (buf) lines.push(buf);

    // 行数制限：溢れは最後の行にまとめる
    if (lines.length > limit) {
      const kept = lines.slice(0, limit - 1);
      kept.push(lines.slice(limit - 1).join(""));
      return kept;
    }

    // 句読点単独を吸収
    for (let i = lines.length - 1; i > 0; i--) {
      if (!lines[i]) { lines.splice(i, 1); continue; }
      if (/^[、。！？…]+$/.test(lines[i])) {
        lines[i - 1] += lines[i];
        lines.splice(i, 1);
      }
    }
    return lines;
  }

  function textWrap(list, name, textLine, maxChars) {
    // 見切れ防止：このプロジェクトではメッセージウィンドウが「2行表示」になっている場合がある。
    // そのため 1回の Show Text では最大2行までに抑え、溢れる分は複数回の Show Text に分割する。
    const MAX_LINES_PER_BOX = 2;
    const f = getFaceForSpeaker(name);
    const allLines = wrapJa(textLine, maxChars, 9999);
    for (let i = 0; i < allLines.length; i += MAX_LINES_PER_BOX) {
      const lines = allLines.slice(i, i + MAX_LINES_PER_BOX);
      list.push(cmd(101, [f.faceName, f.faceIndex, 0, 2, name]));
      for (const l of lines) list.push(cmd(401, [l]));
    }
  }
  // カジの村へ戻った直後に出す会話（改行固定・顔つき）
  function buildPostReturnTalkList() {
    const L = [];
    // プロローグ進行中フラグ（onMapLoaded 側でカメラ/後会話を確実に適用する）
    script(L, `(()=>{ if($gameSystem){ $gameSystem._CutscenePrologueRunning = true; } })();`);
    text(L, "パルパル", [
      "とは言ってもどうやって特訓するか、",
      "村長に相談してみる？"
    ]);
    text(L, "モグリン", [
      "いいね、村長の家ってどこだっけ？"
    ]);
    text(L, "パルパル", [
      "村長の家はそこの左下のお家だよ。",
      "村人も全員そのお家に住んでるよ。"
    ]);
    text(L, "モグリン", [
      "同じ家に全員詰め込まれてるなんて、",
      "何か悪いことした人たちなの？"
    ]);
    text(L, "パルパル", [
      "そういうわけじゃないけど、",
      "たくさんお家を作るのは大変だから",
      "仕方がないんだよ。きっと。"
    ]);
    text(L, "モグリン", [
      "個人が尊重されないのは嫌だな。"
    ]);
    text(L, "パルパル", [
      "モグリン尊重って言葉使うんだね・・・。"
    ]);
    L.push(cmd(0, []));
    return L;
  }

  function wait(list, f) { list.push(cmd(230, [f])); }
  function fadeOut(list) { list.push(cmd(221, [])); }
  function fadeIn(list) { list.push(cmd(222, [])); }
  function transfer(list, map, x, y, dir) { list.push(cmd(201, [0, map, x, y, dir, 0])); }
  function playSe(list, name) { list.push(cmd(250, [se(name)])); }
  function followers(list, on) { list.push(cmd(216, [on ? 0 : 1])); }      // 0=ON,1=OFF
  function transparency(list, transparent) { list.push(cmd(211, [transparent ? 0 : 1])); } // 0=ON(透明),1=OFF
  function script(list, line) { list.push(cmd(355, [line])); }

  function scriptClearZoom(list) {
    if (!enableZoom) return;
    script(list, `(()=>{ $gameScreen.clearZoom(); })();`);
  }

  // キャラ名でイベントを探す
  function sFindEventByName(name) {
    return `(()=>{
      const n="${name}";
      for (const e of $gameMap.events()) {
        if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) return e;
      }
      return null;
    })()`;
  }

  // プレイヤーを指定キャラ位置へ → 中央合わせ（ズーム含む）
  function scriptCenterOnName(list, name, scale) {
    const sc = Number.isFinite(scale) ? scale : 1.0;
    script(list, `(()=>{
      const ev=${sFindEventByName(name)};
      if (!ev) return;
      const x=ev.x, y=ev.y;
      try { $gamePlayer.center(x,y); } catch(e) {}
      if (${enableZoom ? "true" : "false"}) {
        const sx = (ev.screenX ? ev.screenX() : $gamePlayer.screenX());
        const sy = (ev.screenY ? ev.screenY() : $gamePlayer.screenY());
        $gameScreen.setZoom(sx, sy, ${sc});
      }
    })();`);
  }

  // 複数候補名でイベントを探して中心合わせ（イベント名/キャラシート名 どちらでもOK）
  function scriptCenterOnAnyName(list, names, scale) {
    const sc = Number.isFinite(scale) ? scale : 1.0;
    const arr = Array.isArray(names) ? names.map(s=>String(s)) : [String(names)];
    const jsonNames = JSON.stringify(arr);
    script(list, `(()=>{
      const names=${jsonNames};
      const hit = (a,b)=> {
        const A=String(a||"");
        const B=String(b||"");
        return names.some(n=>{
          const N=String(n||"");
          if (!N) return false;
          return (A===N || B===N || A.includes(N) || B.includes(N));
        });
      };
      let ev=null;
      for (const e of $gameMap.events()) {
        if (!e) continue;
        const en = (e.event && e.event()) ? (e.event().name||"") : "";
        let cn = "";
        try { cn = (e.characterName && e.characterName()) ? e.characterName() : ""; } catch(_e) { cn=""; }
        if (hit(en, cn)) { ev = e; break; }
      }
      if (!ev) return;
      const x=ev.x, y=ev.y;
      try { $gamePlayer.center(x,y); } catch(e) {}
      if (${enableZoom ? "true" : "false"}) {
        const sx = (ev.screenX ? ev.screenX() : $gamePlayer.screenX());
        const sy = (ev.screenY ? ev.screenY() : $gamePlayer.screenY());
        $gameScreen.setZoom(sx, sy, ${sc});
      }
    })();`);
  }


  // ４天王（seven/sonroushi/maxigo/fami）の平均座標を中心に（魔王が上に見える）
  function scriptCenterOnFourKings(list, scale) {
    const sc = Number.isFinite(scale) ? scale : 1.0;
    script(list, `(()=>{
      const names=["seven","sonroushi","maxigo","fami"];
      const evs=[];
      for (const n of names) {
        const ev=(${sFindEventByName("${n}")});
      }
    })();`);
  }

  // ↑上のままだと ${n} 展開が崩れるので、専用で書く
  function scriptCenterOnFourKingsSafe(list, scale) {
    const sc = Number.isFinite(scale) ? scale : 1.0;
    script(list, `(()=>{
      const names=["seven","sonroushi","maxigo","fami"];
      const evs=[];
      for (const n of names) {
        let ev=null;
        for (const e of $gameMap.events()) {
          if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) { ev=e; break; }
        }
        if (ev) evs.push(ev);
      }
      if (evs.length===0) return;

      let sx=0, sy=0;
      for (const e of evs) { sx+=e.x; sy+=e.y; }
      const x=Math.round(sx/evs.length);
      const y=Math.round(sy/evs.length);

      // ４天王がメッセージに被らないよう、上へ寄せる（中心点を2マス上に）
      const y2=Math.max(0, y-2);

      $gamePlayer.locate(x,y2);
      $gamePlayer.center(x,y2);

      if (${enableZoom ? "true" : "false"}) {
        $gameScreen.setZoom($gamePlayer.screenX(), $gamePlayer.screenY(), ${sc});
      }
    })();`);
  }
  // 魔王と４天王の「中点」を中心に（魔王と４天王の間が画面中央に来る）
  function scriptCenterBetweenMaouAndFourKingsSafe(list, scale) {
    const sc = Number.isFinite(scale) ? scale : 1.0;
    script(list, `(()=>{
      const names=["seven","sonroushi","maxigo","fami"];
      const evs=[];
      for (const n of names) {
        let ev=null;
        for (const e of $gameMap.events()) {
          if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) { ev=e; break; }
        }
        if (ev) evs.push(ev);
      }
      if (evs.length===0) return;

      let sx=0, sy=0;
      for (const e of evs) { sx+=e.x; sy+=e.y; }
      const fx=(sx/evs.length);
      const fy=(sy/evs.length);

      // 魔王イベント
      let maou=null;
      for (const e of $gameMap.events()) {
        if (e && ((e.event && e.event().name==="maou") || (e.characterName && e.characterName()==="maou"))) { maou=e; break; }
      }
      if (!maou) return;

      // 中点（魔王と４天王平均のちょうど真ん中）
      const x=Math.round((fx + maou.x) / 2);
      const y=Math.round((fy + maou.y) / 2);

      $gamePlayer.locate(x, y);
      $gamePlayer.center(x, y);

      if (${enableZoom ? "true" : "false"}) {
        $gameScreen.setZoom($gamePlayer.screenX(), $gamePlayer.screenY(), ${sc});
      }
    })();`);
  }


  // 簡易モーション：指定キャラ名のイベントに MoveRoute を強制
  function scriptMoveRouteByName(list, name, route) {
    // route = { repeat:false, skippable:true, wait:false, list:[{code:..,parameters:..}, ... , {code:0}] }
    const json = JSON.stringify(route);
    script(list, `(()=>{
      const ev=${sFindEventByName(name)};
      if (!ev) return;
      ev.forceMoveRoute(${json});
    })();`);
  }

  function route(listCodes) {
    // listCodes: array of {code, parameters}
    return {
      repeat: false,
      skippable: true,
      wait: false,
      list: [...listCodes, { code: 0, parameters: [] }]
    };
  }

  // MoveRoute codes: 1=down,2=left,3=right,4=up, 16=turnDown,17=turnLeft,18=turnRight,19=turnUp, 12=moveTowardPlayer, 45=script
  function mr(code, parameters = []) { return { code, parameters }; }

  
  // =========================
  // スムーズカメラ（寄っていく演出）
  // =========================
  function scriptPlanCamTweenAnyName(list, mapId, tokens, zoom, yOffset, frames, offsetX, offsetY) {
    const tok = Array.isArray(tokens) ? tokens : [String(tokens || "")];
    const z = Number(zoom || 1.0);
    const yo = Number(yOffset || 0);
    const fr = Math.max(1, Number(frames || 18));
    script(list, `(()=>{ 
      if(!$gameSystem) return;
      $gameSystem._CutscenePrologueCamPlan = {
        mapId:${Number(mapId||0)},
        mode:"anyName",
        tokens:${JSON.stringify(tok)},
        zoom:${z.toFixed(2)},
        yOffset:${yo},
        offsetX:${Number(offsetX||0)},
        offsetY:${Number(offsetY||0)},
        frames:${fr}
      };

      try{
        if(globalThis.CutscenePrologue_tryStartPlannedCamera){
          globalThis.CutscenePrologue_tryStartPlannedCamera();
          requestAnimationFrame(()=>requestAnimationFrame(()=>{ try{ globalThis.CutscenePrologue_tryStartPlannedCamera(); }catch(e){} }));
        }
      }catch(e){}

    })();`);
  }

  function scriptPlanCamTweenBetweenMaouAndFourKings(list, mapId, zoom, frames, offsetX, offsetY) {
    const z = Number(zoom || 1.0);
    const fr = Math.max(1, Number(frames || 18));
    script(list, `(()=>{ 
      if(!$gameSystem) return;
      $gameSystem._CutscenePrologueCamPlan = {
        mapId:${Number(mapId||0)},
        mode:"betweenMaouAndFourKings",
        zoom:${z.toFixed(2)},
        offsetX:${Number(offsetX||0)},
        offsetY:${Number(offsetY||0)},
        frames:${fr}
      };

      try{
        if(globalThis.CutscenePrologue_tryStartPlannedCamera){
          globalThis.CutscenePrologue_tryStartPlannedCamera();
          requestAnimationFrame(()=>requestAnimationFrame(()=>{ try{ globalThis.CutscenePrologue_tryStartPlannedCamera(); }catch(e){} }));
        }
      }catch(e){}

    })();`);
  }

  function CutscenePrologue_findEventByTokens(tokens) {
    const tok = Array.isArray(tokens) ? tokens : [String(tokens || "")];
    for (const ev of $gameMap.events()) {
      if (!ev || !ev.event) continue;
      const en = (ev.event().name || "");
      let cn = "";
      try { cn = (ev.characterName && ev.characterName()) ? ev.characterName() : ""; } catch(e) {}
      if (tok.some(t => t && (en === t || cn === t || en.includes(t) || cn.includes(t)))) return ev;
    }
    return null;
  }

  function CutscenePrologue_centerTargetToDisplayPos(cx, cy) {
    const tw = $gameMap.tileWidth();
    const th = $gameMap.tileHeight();
    const tilesX = (Graphics && Graphics.width) ? (Graphics.width / tw) : 17;
    const tilesY = (Graphics && Graphics.height) ? (Graphics.height / th) : 13;
    let dx = cx - tilesX / 2;
    let dy = cy - tilesY / 2;

    const maxX = Math.max(0, $gameMap.width() - tilesX);
    const maxY = Math.max(0, $gameMap.height() - tilesY);
    dx = Math.min(Math.max(dx, 0), maxX);
    dy = Math.min(Math.max(dy, 0), maxY);
    return { dx, dy };
  }

  function CutscenePrologue_startCamTween(centerX, centerY, zoom, frames) {
    try {
      if (!$gameSystem) return;
      const pos = CutscenePrologue_centerTargetToDisplayPos(centerX, centerY);
      const fromDx = $gameMap.displayX();
      const fromDy = $gameMap.displayY();
      const fromZ  = ($gameScreen && $gameScreen.zoomScale) ? $gameScreen.zoomScale() : 1.0;

      $gameSystem._CutscenePrologueCamTween = {
        active: true,
        t: 0,
        frames: Math.max(1, Number(frames || 18)),
        fromDx, fromDy, toDx: pos.dx, toDy: pos.dy,
        fromZ,  toZ: Number(zoom || 1.0)
      };
    } catch(e) {}
  }

  function CutscenePrologue_tryStartPlannedCamera() {
    try {
      if (!$gameSystem) return;
      const plan = $gameSystem._CutscenePrologueCamPlan;
      if (!plan) return;
      if ($gameMap.mapId() !== Number(plan.mapId || 0)) return;

      // 一度開始したら消す
      $gameSystem._CutscenePrologueCamPlan = null;

      let cx = $gamePlayer.x, cy = $gamePlayer.y;
      if (plan.mode === "anyName") {
        let ev = CutscenePrologue_findEventByTokens(plan.tokens);
        // ファミがマップ上に居ない場合でも、冒頭会話の実行イベント（村人など）に寄せる
        if (!ev) {
          try {
            const itp = $gameMap && $gameMap._interpreter;
            const eid = itp && itp._eventId;
            if (eid) ev = $gameMap.event(eid);
          } catch (e) {}
        }
        if (ev) {
          cx = ev.x;
          cy = ev.y + Number(plan.yOffset || 0);
        }
      } else if (plan.mode === "betweenMaouAndFourKings") {
        const names = ["seven","sonroushi","maxigo","fami"];
        const evs = [];
        for (const n of names) {
          const e = CutscenePrologue_findEventByTokens([n]);
          if (e) evs.push(e);
        }
        const maou = CutscenePrologue_findEventByTokens(["maou"]);
        if (evs.length > 0 && maou) {
          let sx=0, sy=0;
          for (const e of evs) { sx+=e.x; sy+=e.y; }
          const fx = sx/evs.length;
          const fy = sy/evs.length;
          cx = Math.round((fx + maou.x) / 2);
          cy = Math.round((fy + maou.y) / 2);
        }
      }

      // 画面がカクッとしないよう、ズーム起点を現在値のまま Tween で寄せる
      cx += Number(plan.offsetX || 0);
      cy += Number(plan.offsetY || 0);

      CutscenePrologue_startCamTween(cx, cy, Number(plan.zoom || 1.0), Number(plan.frames || 18));
    } catch(e) {}
  }

  // グローバル公開（スクリプトから即開始できるように）
  try { globalThis.CutscenePrologue_tryStartPlannedCamera = CutscenePrologue_tryStartPlannedCamera; } catch(e){}

PluginManager.registerCommand(PLUGIN_NAME, "StartPrologue", function() {

    // ★最優先：プロローグ開始時は「プロローグ完了スイッチ」を必ずOFF（PG01マップのイベントページ条件で非表示になる事故防止）
    try { if ($gameSwitches) $gameSwitches.setValue(postPrologueSwitchId, false); } catch(e) {}
    try { if ($gameSystem) { $gameSystem._CutscenePrologueJustEnded = false; $gameSystem._CutsceneProloguePostTalkPending = false; } } catch(e) {}


    // デバッグ：強制スキップ（テスト用）
    if (shouldForceSkipPrologue()) {
      if (debugMessage) {
        $gameMessage.setSpeakerName("DEBUG");
        $gameMessage.add("デバッグスイッチON：プロローグを強制スキップ");
      }
      // 呼び出し元だけ止める（自動実行ループ防止）
      try {
        const mapId = this._mapId;
        const eventId = this._eventId;
        if (mapId && eventId) $gameSelfSwitches.setValue([mapId, eventId, "A"], true);
      } catch (e) {}
      // 自動開始フラグも解除（次回以降も暴走しない）
      try {
        if ($gameSystem) $gameSystem._CutscenePrologueAutoStartPending = false;
      } catch (e) {}
      // ※Playedフラグは立てない（必要ならスイッチOFFでいつでも再生できる）
      return;
    }

    // 強制的に二度目以降は再生しない（ロード後でも有効）
    if ($gameSystem && $gameSystem._CutsceneProloguePlayed) {
      if (debugMessage) {
        $gameMessage.setSpeakerName("DEBUG");
        $gameMessage.add("プロローグは既に再生済み（スキップ）");
      }
      // 呼び出し元だけ止める
      try {
        const mapId = this._mapId;
        const eventId = this._eventId;
        if (mapId && eventId) $gameSelfSwitches.setValue([mapId, eventId, "A"], true);
      } catch (e) {}
      return;
    }

    const L = [];
    // プロローグ進行中フラグ（onMapLoaded 側でカメラ/後会話を確実に適用する）
    script(L, `(()=>{ if($gameSystem){ $gameSystem._CutscenePrologueRunning = true; } })();`);

    // 呼び出し元（操作不能対策）：最後にこのイベントを消すため保持
    const callerMapId = Number(this._mapId || 0);
    const callerEventId = Number(this._eventId || 0);
    script(L, `(()=>{ if($gameSystem){ $gameSystem._CutscenePrologueCaller = { mapId:${callerMapId}, eventId:${callerEventId} }; } })();`);


    // ループ防止：呼び出し元イベントのセルフスイッチAをON
    try {
      const mapId = this._mapId;
      const eventId = this._eventId;
      if (mapId && eventId) $gameSelfSwitches.setValue([mapId, eventId, "A"], true);
    } catch (e) {}

    // 以後、再生済みフラグON（途中で落ちても次は暴走しない）
    script(L, `(()=>{ $gameSystem._CutsceneProloguePlayed = true; $gameSystem._CutscenePrologueAutoStartPending = false; })();`);

    // プレイヤーを邪魔にしない：透明＋追従OFF
    followers(L, false);
    transparency(L, true);
    script(L, `(()=>{
      $gamePlayer.setThrough(true);
      $gamePlayer.setDirectionFix(true);
      $gamePlayer._opacity = 0;
    })();`);
    // メッセージウィンドウ見切れ防止：プロローグ中は中央表示（終了時に復帰）
    script(L, `(()=>{\n      if (!$gameSystem) return;\n      if ($gameSystem._CutsceneProloguePrevMsgPos == null) {\n        $gameSystem._CutsceneProloguePrevMsgPos = ($gameMessage && $gameMessage.positionType ? $gameMessage.positionType() : 2);\n      }\n      ($gameMessage && $gameMessage.setPositionType ? $gameMessage.setPositionType(1) : void 0);\n    })();`);


    if (debugMessage) {
      $gameMessage.setSpeakerName("DEBUG");
      $gameMessage.add(`StartPrologue 実行（${PLUGIN_NAME}）`);
    }

    // ===== 免責（最初に暗転中表示） =====
    fadeOut(L); wait(L, 10);
    text(L, "", [
      "※この物語はフィクションであり、",
      "ゲームに登場する全ての表現は、",
      "実際の人物、団体とは一切関係ありません。"
    ]);

    // ===== PG01 カジの村 =====

    // ★重要：プロローグ開始時は「プロローグ完了スイッチ」を必ずOFF（PG01のイベントページ条件で非表示になる事故防止）
    script(L, `(()=>{ try{ if($gameSwitches) $gameSwitches.setValue(${postPrologueSwitchId}, false); }catch(e){} 
      try{ if($gameSystem){ $gameSystem._CutscenePrologueJustEnded=false; $gameSystem._CutsceneProloguePostTalkPending=false; } }catch(e){}
    })();`);
    // 免責表示後、そのまま暗転状態で転送→フェードイン
    transfer(L, pg01MapId, 7, 11, 8);
    fadeIn(L);
    script(L, `(()=>{ try{ if($gameMap&&$gameMap.requestRefresh) $gameMap.requestRefresh(); }catch(e){} })();`);

    script(L, `(()=>{ 
      // PG01（マップ${pg01MapId}）で「ファミ/村人」が見えない場合の強制復帰
      try{
        const MID = $gameMap.mapId();
        const famiRe = /fami|ファミ|Fammy|FAMMY/i;
        const villRe = /Monster|村人|Villager|villager/i;

        const hitInData = (evData, re)=>{
          if(!evData) return false;
          const nm = String(evData.name||"");
          if(re.test(nm)) return true;
          try{
            const pages = evData.pages || [];
            for(const p of pages){
              const cn = p && p.image ? String(p.image.characterName||"") : "";
              if(re.test(cn)) return true;
            }
          }catch(e){}
          return false;
        };

        const famiIds = [];
        const villIds = [];
        if($dataMap && $dataMap.events){
          for(let i=1;i<$dataMap.events.length;i++){
            const d=$dataMap.events[i];
            if(hitInData(d, famiRe)) famiIds.push(i);
            else if(hitInData(d, villRe)) villIds.push(i);
          }
        }

        const revive = (eid, x, y)=>{
          const ev = $gameMap.event(eid);
          if(!ev) return;
          try{ ev._erased = false; }catch(e){}
          try{ ev.setTransparent(false); }catch(e){}
          try{ ev.setOpacity(255); }catch(e){}
          try{ ev.setThrough(false); }catch(e){}
          try{
            for(const s of ["A","B","C","D"]) $gameSelfSwitches.setValue([MID, eid, s], false);
          }catch(e){}
          try{ ev.refresh(); }catch(e){}
        };

        // まずファミを1体だけ復帰
        if(famiIds.length){
          revive(famiIds[0]);
        }

        // 村人は最大2体まで復帰
        const v1 = villIds[0];
        const v2 = villIds[1];
        if(v1) revive(v1);
        if(v2) revive(v2);

        try{ $gameMap.requestRefresh(); }catch(e){}
      }catch(e){}
    })();`);

    if (enableAutoCenter) scriptPlanCamTweenAnyName(L, pg01MapId, ["fami","ファミ","Fammy","FAMMY","村人","Villager","villager"], zoomScalePg01, 0, 18, -4, -6);

    // ファミ：カジノから出てきた感じを出す（1歩だけ前へ）
    script(L, `(()=>{
      const famiEv=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })();
      if (!famiEv) return;
      famiEv.forceMoveRoute({
        repeat:false, skippable:true, wait:false,
        list:[
          {code:1,parameters:[]},
          {code:16,parameters:[]},
          {code:0,parameters:[]}
        ]
      });
    })();`);

    // 村人（九尾）：ファミへ駆け寄って、ちゃんとファミの方を向く
    script(L, `(()=>{
      const famiEv=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })();
      if (!famiEv) return;
      const famId=famiEv.eventId();
      const famx=famiEv.x, famy=famiEv.y;
      const mobs=$gameMap.events().filter(e=>e && ( (String((e.event&&e.event().name)||"").includes("Monster") || String((e.event&&e.event().name)||"").includes("村人") || String((e.event&&e.event().name)||"").includes("Villager")) || (e.characterName && (String(e.characterName()).includes("Monster") || String(e.characterName()).includes("村人") || String(e.characterName()).includes("Villager"))) ));
      mobs.sort((a,b)=> (Math.abs(a.x-famx)+Math.abs(a.y-famy)) - (Math.abs(b.x-famx)+Math.abs(b.y-famy)));
      const pick=mobs.slice(0,2);
      for (const ev of pick) {
        ev.forceMoveRoute({
          repeat:false, skippable:true, wait:false,
          list:[
            {code:45,parameters:["this.moveTowardCharacter($gameMap.event(" + famId + "));"]},
            {code:45,parameters:["this.moveTowardCharacter($gameMap.event(" + famId + "));"]},
            {code:45,parameters:["this.moveTowardCharacter($gameMap.event(" + famId + "));"]},
            {code:45,parameters:["this.turnTowardCharacter($gameMap.event(" + famId + "));"]},
            {code:0,parameters:[]}
          ]
        });
      }
    })();`);

    playSe(L, "Door1");
    text(L, "ファミ", [
      "また負けちまった～。",
      "まあまた宝物庫から借りてくればいいか。"
    ]);

    // 村人に気づいたタイミングでファミを右向きに
    scriptMoveRouteByName(L, "fami", route([mr(18)]));

    text(L, "村人", [
      "ファミ様！ようこそカジの村へ。",
      "ぜひ宿屋にも寄っていってください。"
    ]);
    text(L, "ファミ", [
      "さっき全部スっちまったけど、",
      "まあまた宝物庫から預かってくればいいか。"
    ]);

    // 村人：💡（思い出した）
    script(L, `(()=>{
      const famiEv=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })();
      if (!famiEv) return;
      const famId=famiEv.eventId();
      const famx=famiEv.x, famy=famiEv.y;
      const mobs=$gameMap.events().filter(e=>e && ( (String((e.event&&e.event().name)||"").includes("Monster") || String((e.event&&e.event().name)||"").includes("村人") || String((e.event&&e.event().name)||"").includes("Villager")) || (e.characterName && (String(e.characterName()).includes("Monster") || String(e.characterName()).includes("村人") || String(e.characterName()).includes("Villager"))) ));
      mobs.sort((a,b)=> (Math.abs(a.x-famx)+Math.abs(a.y-famy)) - (Math.abs(b.x-famx)+Math.abs(b.y-famy)));
      const v=mobs[0];
      if (v) { try { if (v.requestBalloon) v.requestBalloon(9); if (window.$gameTemp && $gameTemp.requestBalloon) $gameTemp.requestBalloon(v, 9); } catch(e){} } // 9=💡
    })();`);

    // 💡は「喋るのと同時」に出す（アイコン→文章の順）
    text(L, "村人", ["そういえばファミ様、", "魔王様からつかいが来てましたよ。"]);

    // ファミ：面倒そうに言いながら村人の間を通り抜けて右へ（暗転まで移動し続ける）
    text(L, "ファミ", ["魔王様から・・・あ～会議かぁ。面倒だなぁ。"]);

    // ファミの進行方向（右）に村人が被っている場合、村人を1マス上へ退避→下向きでステイ
    script(L, `(()=>{
      try{
        const fam=(()=>{ for (const e of $gameMap.events()) {
          if (e && (((e.event&&String(e.event().name||"").includes("fami")) || (e.event&&String(e.event().name||"").includes("ファミ"))) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))))) return e;
        } return null; })();
        if(!fam) return;
        const fx=fam.x, fy=fam.y;
        const mobs=$gameMap.events().filter(e=>e && e!==fam && ( (String((e.event&&e.event().name)||"").includes("Monster") || String((e.event&&e.event().name)||"").includes("村人") || String((e.event&&e.event().name)||"").includes("Villager")) || (e.characterName && (String(e.characterName()).includes("Monster") || String(e.characterName()).includes("村人") || String(e.characterName()).includes("Villager"))) ));
        // 右隣（fx+1,fy）にいる村人を探す
        const block=mobs.find(v=>v && v.x===fx+1 && v.y===fy);
        if(block){
          block.forceMoveRoute({
            repeat:false, skippable:true, wait:false,
            list:[
              {code:4,parameters:[]},   // up
              {code:16,parameters:[]},  // face down
              {code:0,parameters:[]}
            ]
          });
        }
      }catch(e){}
    })();`);
    // 退避の1歩が完了してからファミが進む
    wait(L, 12);

    // すり抜けONのまま、右移動を繰り返し（暗転中も動き続ける）
    script(L, `(()=>{
      const ev=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })();
      if (!ev) return;
      ev.forceMoveRoute({
        repeat:true, skippable:true, wait:false,
        list:[
          {code:45,parameters:["this.setThrough(true);"]},
          {code:18,parameters:[]},
          {code:3,parameters:[]},
          {code:0,parameters:[]}
        ]
      });
    })();`);

    // 移動開始が見えるように1フレだけ置いてから暗転
    wait(L, 1);

    fadeOut(L); wait(L, 15);
    scriptClearZoom(L);

    // ===== PG02 魔王城 会議 =====
    transfer(L, pg02MapId, 9, 11, 8);
    fadeIn(L);

    // 魔王を2マス下げて、会議シーンをさらに拡大できる余白を作る
    script(L, `(()=>{
      const get=(n)=>{ for (const e of $gameMap.events()) { if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) return e; } return null; };
      const m=get("maou");
      if (!m) return;
      m.setThrough(true);
      m.locate(m.x, m.y + 2);
    })();`);

    // ４天王を中心に（魔王が上にくる）
    if (enableAutoCenter) scriptPlanCamTweenBetweenMaouAndFourKings(L, pg02MapId, zoomScalePg02, 18, 1, 1);

    // ４天王は魔王の方（上）を向かせる。魔王は下向き。
    scriptMoveRouteByName(L, "seven", route([mr(19)]));
    scriptMoveRouteByName(L, "sonroushi", route([mr(19)]));
    scriptMoveRouteByName(L, "maxigo", route([mr(19)]));
    scriptMoveRouteByName(L, "fami", route([mr(19)]));
    scriptMoveRouteByName(L, "refereemonkey", route([mr(19)]));
    scriptMoveRouteByName(L, "maou", route([mr(16)]));

    text(L, "魔王アイオーン", [
      "年に一度の怪物祭がもうすぐ開かれる。",
      "４天王を決めるバトルトーナメントだ。"
    ]);
    text(L, "魔王アイオーン", [
      "ここ数年間４天王の顔ぶれに変化はないが、",
      "北の大地ではセイコ、中央近くでも",
      "マキャリーザデイ辺りが実力を伸ばしている。",
      "油断しているとメンバー交代になるかもしれんな。"
    ]);
    text(L, "セブン", [
      "他のやつらは知らんけど、どないしたら",
      "このセブン様が負けんねん。",
      "魔王様も冗談言うねんな。"
    ]);

    // セブン ↔ ソン老師 のやり取りはお互い向き合う（自然に）
    scriptMoveRouteByName(L, "seven", route([mr(18)]));      // 右向き（ソン老師へ）
    scriptMoveRouteByName(L, "sonroushi", route([mr(17)]));  // 左向き（セブンへ）
    text(L, "ソン老師", [
      "つつしめセブン無礼だぞ。",
      "われらは全力で応えるのみ。"
    ]);

    // セブン：怒り（💢）
    script(L, `(()=>{ try{ const ev=(()=>{ for (const e of $gameMap.events()) { if (e && ((e.event&&e.event().name==="seven") || (e.characterName&&e.characterName()==="seven") || String((e.event&&e.event().name)||"").includes("セブン"))) return e; } return null; })(); if (ev) { try { if (ev.requestBalloon) ev.requestBalloon(5); if (window.$gameTemp && $gameTemp.requestBalloon) $gameTemp.requestBalloon(ev, 5); } catch(e){} } }catch(e){} })();`);
    text(L, "セブン", [
      "誰に口きいとんじゃ鳥。",
      "そこに立っとれ、場外ホームランしたる。"
    ]);

    // 口論後は全員、魔王へ向けて戻す
    scriptMoveRouteByName(L, "seven", route([mr(19)]));
    scriptMoveRouteByName(L, "sonroushi", route([mr(19)]));
    text(L, "マキシゴー", ["・・・"]);
    text(L, "ファミ", [
      "まぁまぁいいじゃん。",
      "なるようになるっしょ。"
    ]);
    text(L, "魔王アイオーン", [
      "お前たちの挑戦もいつだって受け付けとるぞ。",
      "はっはっは。"
    ]);
    text(L, "ファミ", ["ははっ、魔王様に勝てるわけないじゃーん。"]);
    text(L, "セブン", ["・・・見とれよ。"]);
    text(L, "レフェリーモンキー", ["ウッキー"]);
    text(L, "魔王アイオーン", [
      "会場はここ魔王スタジアム。",
      "祭り受付はいつも通りセブンよ、頼んだぞ。"
    ]);
    text(L, "セブン", [
      "怪物祭の顔言うたらこのセブン様よ。",
      "まかせい。"
    ]);
    text(L, "魔王アイオーン", [
      "今年も騒がしくなりそうだ。",
      "はっはっはっ。"
    ]);

    fadeOut(L); wait(L, 15);
    scriptClearZoom(L);

    // ===== PG03 宝物庫 =====
    transfer(L, pg03MapId, 9, 9, 8);
    fadeIn(L);

    if (enableAutoCenter) scriptCenterOnName(L, "fami", zoomScalePg03);

    // 宝物庫：ソン老師がファミの「2マス下」で止まる。レフェリーモンキーはその右隣（ソン老師+1,0）。
    // ※ファミが振り向くのは「声をかけられてから」にするため、ここでは向き変更しない。
    script(L, `(()=>{
      const get=(n)=>{ for (const e of $gameMap.events()) { if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) return e; } return null; };
      const fam=get("fami");
      const son=get("sonroushi");
      const ref=get("refereemonkey");
      if (!fam || !son) return;

      const tx=fam.x;
      const ty=fam.y+2; // ファミの2マス下

      const buildSteps=(sx,sy,tx,ty)=>{
        const arr=[];
        const step=(code)=>arr.push({code,parameters:[]});
        while (sx<tx) { step(3); sx++; } // right
        while (sx>tx) { step(2); sx--; } // left
        while (sy<ty) { step(1); sy++; } // down
        while (sy>ty) { step(4); sy--; } // up
        return arr;
      };

      // ソン老師：歩いて所定位置へ → 上を向く（ファミに向く）
      const sList=buildSteps(son.x, son.y, tx, ty);
      sList.push({code:19,parameters:[]});
      sList.push({code:0,parameters:[]});
      son.setThrough(true);
      son.forceMoveRoute({repeat:false, skippable:true, wait:false, list:sList});

      // レフェリーモンキー：ソン老師の右隣へ → 上を向く
      if (ref) {
        const rx=tx+1, ry=ty;
        const rList=buildSteps(ref.x, ref.y, rx, ry);
        rList.push({code:17,parameters:[]});
        rList.push({code:0,parameters:[]});
        ref.setThrough(true);
        ref.forceMoveRoute({repeat:false, skippable:true, wait:false, list:rList});
      }
    })();`);

    text(L, "ファミ", [
      "ふっふ～ん。",
      "今日も宝物庫から",
      "お宝いただいていくかぁ。"
    ]);
    text(L, "ファミ", [
      "こんなに宝物庫に",
      "よく来てるの俺くらいだし、",
      "俺が管理してると言っても",
      "過言ではないなぁ。"
    ]);
    text(L, "ソン老師", ["ファミよ、そこで何をしているんだ？"]);

    // 「げっ…」のセリフで初めて振り向く（向かい合う）
    script(L, `(()=>{
      const get=(n)=>{ for (const e of $gameMap.events()) { if (e && ((e.event && e.event().name===n) || (e.characterName && e.characterName()===n))) return e; } return null; };
      const fam=get("fami");
      const son=get("sonroushi");
      if (!fam || !son) return;
      fam.turnTowardCharacter(son);
      son.turnTowardCharacter(fam);
    })();`);

    // ファミ：汗（💦）
    script(L, `(()=>{ try{ const fam=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })(); if (fam) { try { if (fam.requestBalloon) fam.requestBalloon(6); if (window.$gameTemp && $gameTemp.requestBalloon) $gameTemp.requestBalloon(fam, 6); } catch(e){} } }catch(e){} })();`);
    text(L, "ファミ", ["げっ、本物の管理人が来やがった。"]);
    text(L, "ファミ", ["ちょっと宝物庫の整理をしてあげてたんだよ。", "俺ってば親切ぅ。"]);
    text(L, "ソン老師", ["ほう、じゃあそのパンパンのポケットに",
      "入ってるのはなんだ？"]);
    text(L, "ファミ", ["なんだバレてんのかよ。", "今回だけは見逃してくれよソン老師。"]);
    text(L, "ソン老師", ["だめだ。全部おいていけ。", "そして今まで盗んだものも全て返せ。"]);
    text(L, "ソン老師", ["あとこのことは魔王様に報告する。"]);
    text(L, "ファミ", ["・・・じゃあ仕方ねえな。", "うっかり頭を強く打って", "記憶を失ってもらうしかないな！"]);
    text(L, "ソン老師", ["いい加減その根性叩き直してやる。"]);
    text(L, "レフェリーモンキー", ["ウッキー"]);

    // バトル演出：暗転させてから殴打SE → ファミとソン老師の位置を入れ替え → フェードイン
    fadeOut(L); wait(L, 10);
    playSe(L, "Blow1"); wait(L, 10);
    playSe(L, "Blow1"); wait(L, 10);
    playSe(L, "Attack1"); wait(L, 15);
    script(L, `(()=>{
      const famiEv=(()=>{ for (const e of $gameMap.events()) { if (e && ( (String((e.event&&e.event().name)||"").includes("fami") || String((e.event&&e.event().name)||"").includes("ファミ")) || (e.characterName && (String(e.characterName()).includes("fami") || String(e.characterName()).includes("ファミ"))) )) return e; } return null; })();
      const sonEv =(()=>{ for (const e of $gameMap.events()) { if (e && ((e.event && e.event().name==="sonroushi") || (e.characterName && e.characterName()==="sonroushi"))) return e; } return null; })();
      if (!famiEv || !sonEv) return;
      const fx=famiEv.x, fy=famiEv.y;
      const sx=sonEv.x, sy=sonEv.y;
      famiEv.locate(sx, sy);
      sonEv.locate(fx, fy);

      // バトル後：向かい合う向きに戻す（上=8, 下=2）
      famiEv.setDirection(8);
      sonEv.setDirection(2);
      const monEv=(()=>{ for (const e of $gameMap.events()) { if (e && ((e.event && e.event().name==="refereemonkey") || (e.characterName && e.characterName()==="refereemonkey"))) return e; } return null; })();
      if (monEv) monEv.setDirection(4);
    })();`);
    fadeIn(L); wait(L, 10);

    text(L, "ファミ", [
      "くっ、なんだこいつのピボット、",
      "ハンマーみてえだ・・・！",
      "軸足動かさなきゃ何してもいいのかよ！"
    ]);
    text(L, "レフェリーモンキー", ["ウッキー"]);
    text(L, "ファミ", ["いいのかよ・・・！"]);
    text(L, "ソン老師", [
      "貴様こそ、すねばかり蹴りおって・・・",
      "もう立てん。",
      "相手を蹴るのはさすがに反則じゃないか！"
    ]);
    text(L, "レフェリーモンキー", ["ウッキー"]);
    text(L, "ソン老師", ["反則じゃないのか・・・！"]);
    text(L, "ファミ", [
      "ふぅ、今日は引き分けにしといてやるよ。",
      "治療費としてこのお宝はもらってくぜ。", "じゃあな。"
    ]);
    text(L, "ソン老師", ["ファミめ・・・この強さでなぜ・・・"]);

    // ファミ：宝物庫から出ていくように下へ移動（通れない場合はスキップ）
    scriptMoveRouteByName(L, "fami", route([
      mr(1), mr(1), mr(1), mr(1),
      mr(16)
    ]));
    wait(L, 20);

    
    // ===== PG04 主人公プロローグ（モグリン＆パルパル） =====
    fadeOut(L); wait(L, 15);
    scriptClearZoom(L);
    transfer(L, pg04MapId, pg04X, pg04Y, pg04Dir);
    fadeIn(L);

    // PG04：開始時、モグリンは外（花側=上）を向く。パルパルはモグリンへ向ける。
    script(L, `(()=>{
      const findAny=(arr)=>{
        for (const e of $gameMap.events()) {
          if (!e || !e.event) continue;
          const en = e.event() && e.event().name ? e.event().name : "";
          const cn = e.characterName && e.characterName() ? e.characterName() : "";
          if (arr.includes(en) || arr.includes(cn)) return e;
        }
        return null;
      };
      const mog=findAny(["mogu","mogurin","mog","モグリン"]);
      const pal=findAny(["palpal","パルパル"]);
      if (mog) mog.setDirection(8);
      if (mog && pal) pal.turnTowardCharacter(mog);
    })();`);

    // PG04：マップ14は「左の部屋だけ」が自然に見えるように拡大＆中心合わせ。
    // Transfer直後に setZoom/center を打つと中心がズレることがあるため、onMapLoaded 側で適用する。
    const zPg04 = enableZoom ? Math.max(1.00, Number(zoomScalePg04 || 2.5)) : 1.00;
    script(L, `(()=>{ if($gameSystem){ const cam={ mapId:${pg04MapId}, zoom:${zPg04.toFixed(2)}, mode:"pg04_follow" }; $gameSystem._CutsceneProloguePendingCamera = cam; $gameSystem._CutscenePrologueZoomLock = Object.assign({frames:180}, cam); } })();`);
    // 主人公プロローグ台本（ユーザー確定版）
    textWrap(L, "モグリン", "あ、カエルだ。おいしそう～。", 18);
    textWrap(L, "パルパル", "モグリンって肉食なんだね…", 18);
    // パルパルが話しかけた後は向かい合う
    script(L, `(()=>{
      const findAny=(arr)=>{
        for (const e of $gameMap.events()) {
          if (!e || !e.event) continue;
          const en = e.event() && e.event().name ? e.event().name : "";
          const cn = e.characterName && e.characterName() ? e.characterName() : "";
          if (arr.includes(en) || arr.includes(cn)) return e;
        }
        return null;
      };
      const mog=findAny(["mogu","mogurin","mog","モグリン"]);
      const pal=findAny(["palpal","パルパル"]);
      if (mog && pal) {
        mog.turnTowardCharacter(pal);
        pal.turnTowardCharacter(mog);
      }
    })();`);

    text(L, "モグリン", ["普段はりんごなんだけどね。","この間カエルを試しにかじったら結構","おいしくてね。最近は積極的にいろいろ","かじりつくようにしてるんだ～。"]);
    text(L, "パルパル", ["そうなんだ…ぼ、ぼくはおいしくないからね…"]);
    textWrap(L, "モグリン", "パルパルは強くて食べられないよ。", 18);
    text(L, "パルパル", ["ぼくそんなに強くないよ。","というか違う理由がよかったな…"]);
    textWrap(L, "モグリン", "いやパルパルはかなり強いと思う。", 18);
    textWrap(L, "パルパル", "そ、そうかな？どうしてそう思うの？", 18);
    text(L, "モグリン", ["だって去年の怪物祭でソン老師の羽を","かみちぎってじゃないか。"]);
    textWrap(L, "パルパル", "そのあとダンクで地面にたたきこまれて負けちゃったんだけどね。1回戦負けだよ。", 18);
    text(L, "モグリン", ["でもソン老師にダンクされて","立ち上がったのはパルパルだけだったね。","やっぱりパルパルは強いよ。"]);
    textWrap(L, "モグリン", "今年も出るの？", 18);
    text(L, "パルパル", ["うん。今年こそ4天王になって","魔王スタジアムで暮らすんだ。"]);
    textWrap(L, "パルパル", "モグリンは怪物祭出るの？", 18);
    text(L, "モグリン", ["う～ん、モグはあんまり興味がないんだよねぇ。"]);
    textWrap(L, "パルパル", "モグリン一人称モグなんだね。", 18);
    text(L, "モグリン", ["だいたいなんで魔王スタジアムで暮らしたいの？"]);
    text(L, "パルパル", ["そりゃあ魔王スタジアムに住んだら","『きわみのかじつ』が食べられるからだよ。"]);
    textWrap(L, "モグリン", "きわみのかじつ？", 18);
    text(L, "パルパル", ["そう。ステータスは上がらないけど","世界で1番おいしいたべものなんだって。"]);
    textWrap(L, "モグリン", "え、世界で1番？ミミズよりおいしいの？", 18);
    textWrap(L, "パルパル", "モグリンってミミズ食べるんだね・・・", 18);
    textWrap(L, "モグリン", "ミミズはとろけるくらいおいしいんだよ。", 18);
    textWrap(L, "パルパル", "そう・・・きっとミミズよりおいしいよ！", 18);
    text(L, "モグリン", ["そんな・・・ミミズよりおいしいたべものが", "あるなんて知らなかったよ。"]);
    textWrap(L, "パルパル", "じゃあモグリンも怪物祭一緒に出ようよ。", 18);
    text(L, "モグリン", ["うん。でもモグ公式戦なんてしたことないよ。", "4天王になれるかな？"]);
    text(L, "パルパル", ["ぼくも今のままじゃまた地面にめり込んで", "終わりだ。そんなのいやだから特訓しよう！"]);
    textWrap(L, "モグリン", "よし特訓だ！", 18);

// ===== 最終転送 =====
    // 最優先：プロローグ後の操作不能を絶対に防ぐためのフラグ
    script(L, `(()=>{ if($gameSystem){ $gameSystem._CutscenePrologueJustEnded = true; $gameSystem._CutscenePrologueFinal = { mapId:${finalMapId} }; $gameSystem._CutsceneProloguePostTalkPending = true; } try{ if($gameSwitches) $gameSwitches.setValue(${postPrologueSwitchId}, true); }catch(e){} })();`);
    fadeOut(L); wait(L, 20);
    scriptClearZoom(L);
    const _fx = (finalMapId === 3) ? Math.min(Math.max(finalX, 0), 23) : finalX;
    const _fy = (finalMapId === 3) ? Math.min(Math.max(finalY, 0), 16) : finalY;
    transfer(L, finalMapId, _fx, _fy, finalDir);
    fadeIn(L);


    // プロローグ後：村人(Monster系)とファミ(fami)を即消去（通行不可防止）
    script(L, `(()=>{
      try{
        const killByNames=(names)=>{
          for(const ev of $gameMap.events()){
            if(!ev||!ev.event) continue;
            const en = ev.event().name || "";
            const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
            const hit = names.some(n=> (en===n || cn===n || en.includes(n) || cn.includes(n)));
            if(hit){
              try{ $gameMap.eraseEvent(ev.eventId()); }catch(e){}
              try{
                const mid=$gameMap.mapId(), id=ev.eventId();
                for(const s of ["A","B","C","D"]) $gameSelfSwitches.setValue([mid,id,s], true);
              }catch(e){}
            }
          }
        };
        killByNames(["Monster","村人","Villager","villager"]);
        killByNames(["fami","ファミ","Fammy","FAMMY"]);
      }catch(e){}
    })();`);

    // プレイヤー復帰
    script(L, `(()=>{
      // 念のためプレイヤー操作を完全復帰
      // 呼び出し元の自動実行が残っている場合、イベント自体を消して操作不能を防ぐ
      try {
        const c = $gameSystem && $gameSystem._CutscenePrologueCaller;
        if (c && c.mapId === $gameMap.mapId() && $gameMap.mapId() === c.mapId) {
          $gameMap.eraseEvent(c.eventId);
        }
      } catch (e) {}

      // メッセージ状態をクリア
      try { if ($gameMessage) $gameMessage.clear(); } catch(e) {}
      try { if ($gameSystem) $gameSystem._CutscenePrologueRunning = false; } catch(e) {}

      $gamePlayer.setThrough(false);
      $gamePlayer.setTransparent(false);
      $gamePlayer.setDirectionFix(false);
      $gamePlayer._opacity = 255;

      // 移動ルート強制や待ちを解除（万一残っていた場合の保険）
      $gamePlayer._moveRouteForcing = false;
      $gamePlayer._moveRoute = null;
      $gamePlayer._moveRouteIndex = 0;
      $gamePlayer._waitCount = 0;

      // 基本設定に戻す（必要なら後で調整可）
      if ($gamePlayer.setMoveSpeed) $gamePlayer.setMoveSpeed(4);
      if ($gamePlayer.setWalkAnime) $gamePlayer.setWalkAnime(true);
      if ($gamePlayer.setStepAnime) $gamePlayer.setStepAnime(false);
    })();`);
    transparency(L, false);
    // メッセージ位置を元に戻す
    script(L, `(()=>{\n      if (!$gameSystem) return;\n      const prev = $gameSystem._CutsceneProloguePrevMsgPos;\n      if (prev != null && $gameMessage && $gameMessage.setPositionType) $gameMessage.setPositionType(prev);\n    })();`);

    followers(L, true);

    // 最終保険：どこかの自動実行が残っていても確実に操作可能に戻す
    script(L, `(()=>{
      try {
        // 次フレームでマップインタプリタをクリア（自動実行が残っていると操作不能になるため）
        requestAnimationFrame(()=>{
          try { if ($gameMap && $gameMap._interpreter) $gameMap._interpreter.clear(); } catch(e) {}
          try { if (SceneManager && SceneManager._scene && SceneManager._scene._waitCount != null) SceneManager._scene._waitCount = 0; } catch(e) {}
        });
      } catch(e) {}
    })();`);

    L.push(cmd(0, []));
    this.setup(L, this._eventId);
  });

  // =========================
  // ニューゲームで自動開始
  // =========================
  const _DataManager_setupNewGame = DataManager.setupNewGame;
  DataManager.setupNewGame = function() {
    _DataManager_setupNewGame.call(this);
    if ($gameSystem) {
      $gameSystem._CutscenePrologueAutoStartPending = true;
      // _CutsceneProloguePlayed は StartPrologue 側で true になる
    }
  };

  const _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    if (shouldForceSkipPrologue()) return;
    if (!autoStartOnNewGame) return;
    if (!$gameSystem) return;
    if (!$gameSystem._CutscenePrologueAutoStartPending) return;
    if ($gameSystem._CutsceneProloguePlayed) {
      $gameSystem._CutscenePrologueAutoStartPending = false;
      return;
    }

    // ここで StartPrologue を呼ぶ（自動実行）
    $gameSystem._CutscenePrologueAutoStartPending = false;
    try {
      PluginManager.callCommand($gameMap._interpreter, PLUGIN_NAME, "StartPrologue", {});
    } catch (e) {
      console.error(e);
    }
  };

  // =========================
  // プロローグ後の「操作不能」最終対策
  // =========================
  function forceRecoverPlayerControl() {
    try { if ($gameMessage) $gameMessage.clear(); } catch(e) {}
    try { if (SceneManager) { Input.clear(); TouchInput.clear(); } } catch(e) {}

try { 
      // 画面がブラックアウトのまま残るケースを強制復帰
      if ($gameScreen) {
        if (typeof $gameScreen.clearZoom === "function") $gameScreen.clearZoom();
        if (typeof $gameScreen.setZoom === "function") $gameScreen.setZoom(0, 0, 1);
        // _brightness が 0 付近なら即フェードイン
        if (typeof $gameScreen.startFadeIn === "function" && ($gameScreen._brightness ?? 255) < 16) {
          $gameScreen.startFadeIn(1);
        }
        $gameScreen._brightness = 255;
      }
    } catch(e) {}

        // プレイヤー状態を強制復帰
    try {
      $gamePlayer.setThrough(false);
      $gamePlayer.setTransparent(false);
      $gamePlayer.setDirectionFix(false);
      $gamePlayer._opacity = 255;
      $gamePlayer._waitCount = 0;
      $gamePlayer._moveRouteForcing = false;
      $gamePlayer._moveRoute = null;
      $gamePlayer._moveRouteIndex = 0;
      if ($gamePlayer.setMoveSpeed) $gamePlayer.setMoveSpeed(4);
      if ($gamePlayer.setWalkAnime) $gamePlayer.setWalkAnime(true);
      if ($gamePlayer.setStepAnime) $gamePlayer.setStepAnime(false);
    } catch(e) {}

    // マップ側インタプリタをクリア（自動実行が残っていると操作不能になる）
    try { if ($gameMap && $gameMap._interpreter) $gameMap._interpreter.clear(); } catch(e) {}
    try { if ($gameTemp) $gameTemp.clearCommonEvent(); } catch(e) {}

    // 「自動実行/並列」が残っていると永遠に操作不能になるので、プロローグ直後だけ強制的に無効化する
    try {
      for (const ev of $gameMap.events()) {
        if (!ev || !ev.event) continue;
        const page = ev.event().pages && ev.event().pages[ev._pageIndex];
        if (!page) continue;

        if (page.trigger === 3 || page.trigger === 4) { // 3 = 自動実行 / 4 = 並列処理
          // プロローグ直後は「操作不能」最優先。
          // 自動実行/並列が残っていると player.canMove() が false になるため、内容に関わらず強制的に無効化する。
          try {
            const keyA = [$gameMap.mapId(), ev.eventId(), "A"];
            const keyB = [$gameMap.mapId(), ev.eventId(), "B"];
            const keyC = [$gameMap.mapId(), ev.eventId(), "C"];
            const keyD = [$gameMap.mapId(), ev.eventId(), "D"];
            $gameSelfSwitches.setValue(keyA, true);
            $gameSelfSwitches.setValue(keyB, true);
            $gameSelfSwitches.setValue(keyC, true);
            $gameSelfSwitches.setValue(keyD, true);
          } catch(e) {}
          try { $gameMap.eraseEvent(ev.eventId()); } catch(e) {}
        }
      }
    } catch(e) {}

  }
const _Scene_Map_onMapLoaded = Scene_Map.prototype.onMapLoaded;
  Scene_Map.prototype.onMapLoaded = function() {
    _Scene_Map_onMapLoaded.call(this);
    // PG01/PG02 用：読み込み完了後に「寄っていく」カメラ演出を確実に発火
    try {
      // 読み込み直後でも確実に「寄っていく」カメラを開始（転送あり/なし両対応）
      if (globalThis.CutscenePrologue_tryStartPlannedCamera) {
        // 2フレーム遅延でイベント生成を待つ
        requestAnimationFrame(() => requestAnimationFrame(() => {
          try { globalThis.CutscenePrologue_tryStartPlannedCamera(); } catch(e) {}
        }));
      }
    } catch(e) {}
    // PG04カメラ適用（Transfer直後のズレ防止のため、読み込み完了後に実行）
    try {
      const pc = $gameSystem && $gameSystem._CutsceneProloguePendingCamera;
      if (pc && pc.mapId === $gameMap.mapId()) {
        $gameSystem._CutsceneProloguePendingCamera = null;
        // 1フレーム目：中心合わせ → ズーム
        requestAnimationFrame(()=>{
let cx = pc.centerX, cy = pc.centerY;
try {
  if (pc && pc.mode === "pg04_follow") {
    // プレイヤー（モグリン）とパルパルの中間を基準にし、メッセージ窓分だけ「少し下」を中心にする
    const px = $gamePlayer.x, py = $gamePlayer.y;
    let tx = px, ty = py;
    const tokens = ["パルパル","Palpal","palpal"];
    let targetEv = null;
    for (const ev of $gameMap.events()) {
      if (!ev || !ev.event) continue;
      const en = ev.event().name || "";
      const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
      if (tokens.some(t => en.includes(t) || cn.includes(t))) { targetEv = ev; break; }
    }
    if (targetEv) { tx = targetEv.x; ty = targetEv.y; }
    const midX = (px + tx) / 2;
    const midY = (py + ty) / 2;
    // 画面上1/3に寄せるため、中心を「少し下」へ（座標は下が+）
    cx = midX;
    cy = midY + 3;
  }
} catch(e) {}
try { if (enableAutoCenter) $gamePlayer.center(cx, cy); } catch(e) {}
          const applyZoom = () => {
            try {
              if ($gameScreen && typeof $gameScreen.setZoom === "function") {
                const zx = (Graphics && Graphics.width) ? Graphics.width / 2 : 0;
                const zy = (Graphics && Graphics.height) ? Graphics.height / 2 : 0;
                $gameScreen.setZoom(zx, zy, Number(pc.zoom || 1.0));
              }
            } catch(e) {}
          };
          applyZoom();
          // 2フレーム目でもう一度（他処理で上書きされるケースの保険）
          requestAnimationFrame(applyZoom);
          // 3フレーム目も念押し
          requestAnimationFrame(()=>requestAnimationFrame(applyZoom));
        });
      }
    
    // PG01カメラ適用（「ファミ」中心＋上寄せ）※イベントが揃うまで2フレーム待つ
    try {
      const pc01 = $gameSystem && $gameSystem._CutsceneProloguePendingCameraPg01;
      if (pc01 && pc01.mapId === $gameMap.mapId()) {
        $gameSystem._CutsceneProloguePendingCameraPg01 = null;
        const apply = () => {
          try {
            const tokens = pc01.tokens || ["fami"];
            let ev = null;
            for (const e of $gameMap.events()) {
              if (!e || !e.event) continue;
              const en = (e.event().name || "");
              const cn = (e.characterName && e.characterName()) ? e.characterName() : "";
              if (tokens.some(t => en === t || cn === t || en.includes(t) || cn.includes(t))) { ev = e; break; }
            }
            if (!ev) return;
            const cx = ev.x;
            const cy = Math.max(0, ev.y + Number(pc01.yOffset || 0));
            if (enableAutoCenter) $gamePlayer.center(cx, cy);
            if (enableZoom && $gameScreen && typeof $gameScreen.setZoom === "function") {
              const sx = (ev.screenX ? ev.screenX() : $gamePlayer.screenX());
              const sy = (ev.screenY ? ev.screenY() : $gamePlayer.screenY());
              $gameScreen.setZoom(sx, sy, Number(pc01.zoom || 1.0));
            }
          } catch(_e) {}
        };
        requestAnimationFrame(() => requestAnimationFrame(apply));
      }
    } catch(e) {}
} catch(e) {}
    try {
      if ($gameSystem && $gameSystem._CutscenePrologueJustEnded) {
        const fin = $gameSystem._CutscenePrologueFinal;
        // 最終転送先に着いたタイミングでだけ発動
        if (!fin || fin.mapId === $gameMap.mapId()) {
          $gameSystem._CutscenePrologueJustEnded = false;
          // 最終転送直後：村人(Monster系)とファミ(fami)を確実に消す（念押し）
          try{
            const killByNames=(names)=>{
              for(const ev of $gameMap.events()){
                if(!ev||!ev.event) continue;
                const en = ev.event().name || "";
                const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
                const hit = names.some(n=> (en===n || cn===n || en.includes(n) || cn.includes(n)));
                if(hit){
                  try{ $gameMap.eraseEvent(ev.eventId()); }catch(e){}
                  try{
                    const mid=$gameMap.mapId(), id=ev.eventId();
                    for(const s of ["A","B","C","D"]) $gameSelfSwitches.setValue([mid,id,s], true);
                  }catch(e){}
                }
              }
            };
            killByNames(["Monster","村人","Villager","villager"]);
            killByNames(["fami","ファミ","Fammy","FAMMY"]);
          }catch(e){}
          forceRecoverPlayerControl();
          // カジの村に戻ってからの会話を確実に再生
          try {
            if ($gameSystem && $gameSystem._CutsceneProloguePostTalkPending && $gameMap.mapId() === finalMapId) {
              $gameSystem._CutsceneProloguePostTalkPending = false;
              const list = buildPostReturnTalkList();
              if ($gameMap && $gameMap._interpreter) {
                // 既存の実行を邪魔しないため、1フレーム後に流す
                requestAnimationFrame(()=>{
                  try { $gameMap._interpreter.setup(list, 0); } catch(_e) {}
                });
              }
            }
          } catch(e) {}
        }
      }

    // プロローグ完了後は、マップ出入りでイベントが復活するため毎回無効化（恒久対応）
    try {
      if ($gameSwitches && $gameSwitches.value(postPrologueSwitchId) && $gameMap && $gameMap.mapId && $gameMap.mapId() === finalMapId) {
        const hideByNames = (names) => {
          for (const ev of $gameMap.events()) {
            if (!ev || !ev.event) continue;
            const en = ev.event().name || "";
            const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
            const hit = names.some(n => (en === n || cn === n || en.includes(n) || cn.includes(n)));
            if (hit) {
              try { ev.setThrough(true); } catch(e) {}
              try { ev.setTransparent(true); } catch(e) {}
              try { ev.setOpacity(0); } catch(e) {}
              try { $gameMap.eraseEvent(ev.eventId()); } catch(e) {}
            }
          }
        };
        hideByNames(["Monster","村人","Villager","villager"]);
        hideByNames(["fami","ファミ","Fammy","FAMMY"]);
      }
    } catch(e) {}
    } catch(e) {}
  };

  
// プロローグ完了後：カジノ村(PG01/最終マップ)で「村人・ファミ」だけを恒久的に無効化（マップ出入り復活対策：本命）
const _CutscenePrologue_disableVillagersAndFamiOnThisMap = () => {
  try {
    if (!$gameSwitches || !$gameSwitches.value(postPrologueSwitchId)) return;
    if (!$gameMap || $gameMap.mapId() !== finalMapId) return;

    const nameHit = (s) => {
      if (!s) return false;
      return /fami|ファミ|Fammy|FAMMY|Monster|村人|Villager|villager/i.test(String(s));
    };

    for (const ev of $gameMap.events()) {
      if (!ev || !ev.event || !ev.event()) continue;

      const eid = ev.eventId();
      const data = ($dataMap && $dataMap.events) ? $dataMap.events[eid] : null;
      const evName = data && data.name ? data.name : "";

      // イベント名 / キャラシート名 / 各ページのキャラシート名 で判定
      let charName = "";
      try { charName = (ev.characterName && ev.characterName()) ? ev.characterName() : ""; } catch(e) {}

      let pageHas = false;
      try {
        const pages = ev.event().pages || [];
        pageHas = pages.some(p => p && p.image && nameHit(p.image.characterName));
      } catch(e) {}

      const hit = nameHit(evName) || nameHit(charName) || pageHas;
      if (!hit) continue;

      // 通行不能を絶対に避ける：透明＋すり抜け＋消去（＋セルフスイッチも保険でON）
      try { ev.setThrough(true); } catch(e) {}
      try { ev.setTransparent(true); } catch(e) {}
      try { ev.setOpacity(0); } catch(e) {}
      try { $gameMap.eraseEvent(eid); } catch(e) {}
      try {
        const mid = $gameMap.mapId();
        for (const s of ["A","B","C","D"]) $gameSelfSwitches.setValue([mid, eid, s], true);
      } catch(e) {}
    }
  } catch(e) {}
};


// ------------------------------------------------------------
// PG01(プロローグ専用マップ)で「ファミ/村人」イベント自体が存在しない場合の救済：
//   - Map003(元のカジの村) から該当イベントを読み込み、PG01マップへ動的に生成する
//   - ツクール上でイベントコピーが漏れていても、最低限「出る」状態を保証
// ------------------------------------------------------------
const _CutscenePrologue_PG01_TEMPLATE_MAP_ID = finalMapId; // 既定：元のカジの村（=3）
const _CutscenePrologue__pg01TemplateCache = { loaded:false, fami:null, villager:null, loading:false };

function _CutscenePrologue__pad3(n){ return String(n).padStart(3,"0"); }

function _CutscenePrologue__pickTemplateEvents(mapData){
  try{
    if(!mapData || !mapData.events) return;
    for(const ev of mapData.events){
      if(!ev) continue;
      const name = String(ev.name||"");
      const pages = ev.pages || [];
      let charNames = [];
      try{
        charNames = pages.map(p=>p && p.image ? String(p.image.characterName||"") : "").filter(Boolean);
      }catch(e){}
      const hasFami = /fami|ファミ|Fammy|FAMMY/i.test(name) || charNames.some(c=>/fami|ファミ|Fammy|FAMMY/i.test(c));
      const hasVill = /Monster|村人|Villager|villager/i.test(name) || charNames.some(c=>/Monster|村人|Villager|villager/i.test(c));
      if(hasFami && !_CutscenePrologue__pg01TemplateCache.fami) _CutscenePrologue__pg01TemplateCache.fami = ev;
      if(hasVill && !_CutscenePrologue__pg01TemplateCache.villager) _CutscenePrologue__pg01TemplateCache.villager = ev;
    }
    if(_CutscenePrologue__pg01TemplateCache.fami && _CutscenePrologue__pg01TemplateCache.villager){
      _CutscenePrologue__pg01TemplateCache.loaded = true;
    }
  }catch(e){}
}

function _CutscenePrologue__loadPg01TemplateOnce(){
  try{
    if(_CutscenePrologue__pg01TemplateCache.loaded || _CutscenePrologue__pg01TemplateCache.loading) return;
    _CutscenePrologue__pg01TemplateCache.loading = true;
    const file = "data/Map" + _CutscenePrologue__pad3(_CutscenePrologue_PG01_TEMPLATE_MAP_ID) + ".json";
    fetch(file).then(r=>r.json()).then(data=>{
      _CutscenePrologue__pickTemplateEvents(data);
      _CutscenePrologue__pg01TemplateCache.loaded = true; // 片方だけでも、これ以上無限に読みに行かない
      _CutscenePrologue__pg01TemplateCache.loading = false;
    }).catch(_e=>{
      _CutscenePrologue__pg01TemplateCache.loaded = true;
      _CutscenePrologue__pg01TemplateCache.loading = false;
    });
  }catch(e){}
}

function _CutscenePrologue__ensurePg01HasFamiVillager(){
  try{
    if(!$gameMap || $gameMap.mapId() !== pg01MapId) return;

    // まず既存イベントで見つかるなら何もしない
    const hasByNames = (rexp) => {
      for(const ev of $gameMap.events()){
        if(!ev || !ev.event) continue;
        const en = (ev.event() && ev.event().name) ? String(ev.event().name) : "";
        const cn = (ev.characterName && ev.characterName()) ? String(ev.characterName()) : "";
        if(rexp.test(en) || rexp.test(cn)) return true;
      }
      return false;
    };
    const hasFami = hasByNames(/fami|ファミ|Fammy|FAMMY/i);
    const hasVill = hasByNames(/Monster|村人|Villager|villager/i);
    if(hasFami && hasVill) return;

    // テンプレ読込開始（非同期）
    _CutscenePrologue__loadPg01TemplateOnce();

    // 2フレーム後に生成を試みる（ロード完了待ち）
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{
        if(!$gameMap || $gameMap.mapId() !== pg01MapId) return;
        const famiData = _CutscenePrologue__pg01TemplateCache.fami;
        const villData = _CutscenePrologue__pg01TemplateCache.villager;
        if(!famiData && !villData) return;

        const addEvent = (srcEv, pos) => {
          if(!srcEv) return;
          if(!$dataMap || !$dataMap.events) return;

          // 既に同系統が存在するなら追加しない
          const rx = /fami|ファミ|Fammy|FAMMY/i.test(String(srcEv.name||""))
            ? /fami|ファミ|Fammy|FAMMY/i
            : /Monster|村人|Villager|villager/i;
          for(const ev of $gameMap.events()){
            if(!ev || !ev.event) continue;
            const en = (ev.event() && ev.event().name) ? String(ev.event().name) : "";
            const cn = (ev.characterName && ev.characterName()) ? String(ev.characterName()) : "";
            if(rx.test(en) || rx.test(cn)) return;
          }

          // 新規ID採番
          let newId = $dataMap.events.length;
          while($dataMap.events[newId]) newId++;
          const cloned = JSON.parse(JSON.stringify(srcEv));
          cloned.id = newId;
          if(pos){ cloned.x = pos.x; cloned.y = pos.y; }
          $dataMap.events[newId] = cloned;

          // 実体生成
          if($gameMap && $gameMap._events){
            $gameMap._events[newId] = new Game_Event($gameMap.mapId(), newId);
          }
        };

        addEvent(famiData, {x:11, y:8});
        addEvent(villData, {x:13, y:8});

        try{ $gameMap.requestRefresh(); }catch(e){}
      }catch(e){}
    }));
  }catch(e){}
}

const _Game_Map_setup_CutscenePrologue = Game_Map.prototype.setup;
Game_Map.prototype.setup = function(mapId) {
  // ★重要：PG01(プロローグ専用カジの村)では「プロローグ完了スイッチ」を必ずOFFにしてからマップを生成する
  // （イベントページ条件の評価タイミング対策）
  try {
    if ($gameSwitches && mapId === pg01MapId) {
      $gameSwitches.setValue(postPrologueSwitchId, false);
    }
  } catch(e) {}

  _Game_Map_setup_CutscenePrologue.call(this, mapId);

  // ★重要：PG01は「マップに置いたイベント配置」を尊重する。
  // ここで位置固定（locate / setPosition）をすると、ユーザーが配置した場所とズレるため禁止。

  // マップ生成直後（プロローグ完了後の通行不可防止：最終マップのみ）
  _CutscenePrologue_disableVillagersAndFamiOnThisMap();

  // ページ更新や他プラグインで戻されるケースの保険（2〜3フレーム後にも再適用）
  try {
    if ($gameMap && mapId === finalMapId && $gameSwitches && $gameSwitches.value(postPrologueSwitchId)) {
      requestAnimationFrame(_CutscenePrologue_disableVillagersAndFamiOnThisMap);
      requestAnimationFrame(() => requestAnimationFrame(_CutscenePrologue_disableVillagersAndFamiOnThisMap));
    }
  } catch(e) {}
};

// Scene_Map側でも念押し（transfer後に復活するケースの最終保険）
const _Scene_Map_onMapLoaded_CutscenePrologue = Scene_Map.prototype.onMapLoaded;
Scene_Map.prototype.onMapLoaded = function() {
  _Scene_Map_onMapLoaded_CutscenePrologue.call(this);
  // 予定されたカメラ演出（寄っていく）を開始
  try { CutscenePrologue_tryStartPlannedCamera(); } catch(e) {}
  try { requestAnimationFrame(()=>requestAnimationFrame(()=>{ try{ CutscenePrologue_tryStartPlannedCamera(); }catch(e){} })); } catch(e) {}
  _CutscenePrologue_disableVillagersAndFamiOnThisMap();
  try {
    requestAnimationFrame(_CutscenePrologue_disableVillagersAndFamiOnThisMap);
    requestAnimationFrame(() => requestAnimationFrame(_CutscenePrologue_disableVillagersAndFamiOnThisMap));
  } catch(e) {}
};

// PG04ズームが他処理で上書きされるケース対策：一定フレーム強制固定
  const _Scene_Map_update_CutscenePrologue = Scene_Map.prototype.update;
  Scene_Map.prototype.update = function() {
    _Scene_Map_update_CutscenePrologue.call(this);
    // カメラTween（寄せ演出）
    try {
      const tw = $gameSystem && $gameSystem._CutscenePrologueCamTween;
      if (tw && tw.left > 0 && !tw.active) {
        const t = (tw.total - tw.left) / tw.total;
        // ほどよく速い easeOutQuad
        const e = 1 - (1 - t) * (1 - t);
        const x = tw.fromX + (tw.toX - tw.fromX) * e;
        const y = tw.fromY + (tw.toY - tw.fromY) * e;
        const z = tw.fromZ + (tw.toZ - tw.fromZ) * e;
        if ($gameMap && typeof $gameMap.setDisplayPos === "function") $gameMap.setDisplayPos(x, y);
        _CutscenePrologue_screenCenterZoom(z);
        tw.left--;
        if (tw.left <= 0) {
          // 最終値を確定
          if ($gameMap && typeof $gameMap.setDisplayPos === "function") $gameMap.setDisplayPos(tw.toX, tw.toY);
          _CutscenePrologue_screenCenterZoom(tw.toZ);
          $gameSystem._CutscenePrologueCamTween = null;
        }
      }
    } catch(e) {}
    // スムーズカメラ Tween（PG01/PG02など）
    try {
      const tw = $gameSystem && $gameSystem._CutscenePrologueCamTween;
      if (tw && tw.active) {
        tw.t++;
        const a = Math.min(1, tw.t / tw.frames);
        // easeOutCubic
        const t = 1 - Math.pow(1 - a, 3);
        const dx = tw.fromDx + (tw.toDx - tw.fromDx) * t;
        const dy = tw.fromDy + (tw.toDy - tw.fromDy) * t;
        $gameMap.setDisplayPos(dx, dy);

        try {
          const z = tw.fromZ + (tw.toZ - tw.fromZ) * t;
          const zx = (Graphics && Graphics.width) ? Graphics.width / 2 : 0;
          const zy = (Graphics && Graphics.height) ? Graphics.height / 2 : 0;
          if ($gameScreen && typeof $gameScreen.setZoom === "function") $gameScreen.setZoom(zx, zy, z);
        } catch(e) {}

        if (a >= 1) tw.active = false;
      }
    } catch(e) {}

    try {
      const lock = $gameSystem && $gameSystem._CutscenePrologueZoomLock;
      if (lock && lock.mapId === $gameMap.mapId()) {
        if (lock.frames > 0) {
          lock.frames--;
try {
  let cx = lock.centerX, cy = lock.centerY;
  if (lock && lock.mode === "pg04_follow") {
    const px = $gamePlayer.x, py = $gamePlayer.y;
    let tx = px, ty = py;
    const tokens = ["パルパル","Palpal","palpal"];
    let targetEv = null;
    for (const ev of $gameMap.events()) {
      if (!ev || !ev.event) continue;
      const en = ev.event().name || "";
      const cn = (ev.characterName && ev.characterName()) ? ev.characterName() : "";
      if (tokens.some(t => en.includes(t) || cn.includes(t))) { targetEv = ev; break; }
    }
    if (targetEv) { tx = targetEv.x; ty = targetEv.y; }
    const midX = (px + tx) / 2;
    const midY = (py + ty) / 2;
    cx = midX;
    cy = midY + 3;
  }
  if (enableAutoCenter) $gamePlayer.center(cx, cy);
} catch(e) {}
          try {
            if ($gameScreen && typeof $gameScreen.setZoom === "function") {
              const zx = (Graphics && Graphics.width) ? Graphics.width / 2 : 0;
              const zy = (Graphics && Graphics.height) ? Graphics.height / 2 : 0;
              $gameScreen.setZoom(zx, zy, Number(lock.zoom || 1.0));
            }
          } catch(e) {}
        } else {
          $gameSystem._CutscenePrologueZoomLock = null;
        }
      }
    } catch(e) {}
  };
})();