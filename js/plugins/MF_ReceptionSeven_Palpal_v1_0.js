/*:
 * @target MZ
 * @plugindesc 怪物祭：受付セブン（世界統一戦導線）＋パルパル戦 v1.0
 * @author コード65
 *
 * @help
 * - マップ18のセブンに話しかけたときの会話を状態管理します。
 * - 「まだ」を選ぶと自由行動。再度話しかけると短い確認のみ。
 * - 「もちろん」を選ぶとマップ30へ転送してパルパル戦へ。
 * - パルパル勝利後は次段階（ラスボス挑戦）へ移行します（ラスボスは別プラグイン④）。
 *
 * @param swFamiAfterDone
 * @text ファミ優勝後長編完了スイッチ
 * @type switch
 * @default 212
 *
 * @param mapReception
 * @text 受付マップID
 * @type number
 * @default 18
 *
 * @param sevenEventId
 * @text 受付セブンイベントID（最優先）
 * @type number
 * @default 0
 *
 * @param sevenNameContains
 * @text 受付セブンイベント名に含まれる文字
 * @type string
 * @default seven
 *
 * @param sevenX
 * @text 受付セブンX
 * @type number
 * @default 6
 *
 * @param sevenY
 * @text 受付セブンY
 * @type number
 * @default 5
 *
 * @param faceSeven
 * @text セブン顔グラ名
 * @type string
 * @default seven.face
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
 * @param faceRef
 * @text レフェリーモンキー顔グラ名
 * @type string
 * @default refereemonkey.face
 *
 * @param swSevenTalked
 * @text 受付セブン長文済みスイッチ
 * @type switch
 * @default 220
 *
 * @param swPalpalWin
 * @text パルパル勝利スイッチ
 * @type switch
 * @default 222
 *
 * @param mapPalpalBattle
 * @text パルパル戦マップID
 * @type number
 * @default 30
 *
 * @param palpalTroopId
 * @text パルパル戦 トループID
 * @type number
 * @default 1
 *
 * @param palpalEnemyIndex
 * @text パルパル戦：トループ内の敵番号(1開始)
 * @type number
 * @default 1
 *
 * @param palpalHP
 * @text パルパルHP
 * @type number
 * @default 20000
 *
 * @param palpalATK
 * @text パルパル攻撃力
 * @type number
 * @default 900
 *
 * @param palpalDEF
 * @text パルパル防御力
 * @type number
 * @default 900
 *
 * @param palpalLUK
 * @text パルパル運
 * @type number
 * @default 900
 */
(() => {
"use strict";
const PLUGIN_NAME = (()=>{ const cs=document.currentScript; if(cs&&cs.src){ const m=cs.src.match(/([^/\\]+)\.js$/); if(m) return m[1]; } return "MF_ReceptionSeven_Palpal"; })();
const p = PluginManager.parameters(PLUGIN_NAME);

const swFamiAfterDone = Number(p.swFamiAfterDone || 212);

const mapReception = Number(p.mapReception || 18);
const sevenEventId = Number(p.sevenEventId || 0);
const sevenNameContains = String(p.sevenNameContains || "").trim();
const sevenX = Number(p.sevenX || 6);
const sevenY = Number(p.sevenY || 5);

const faceSeven = String(p.faceSeven || "seven.face");
const faceMogu  = String(p.faceMogu || "mogu.face");
const facePalpal= String(p.facePalpal || "palpal.face");
const faceRef   = String(p.faceRef || "refereemonkey.face");

const swSevenTalked = Number(p.swSevenTalked || 220);
const swPalpalWin   = Number(p.swPalpalWin || 222);

const mapPalpalBattle = Number(p.mapPalpalBattle || 30);
const palpalTroopId = Number(p.palpalTroopId || 1);
const palpalEnemyIndex = Math.max(1, Number(p.palpalEnemyIndex || 1));
const palpalHP  = Number(p.palpalHP || 20000);
const palpalATK = Number(p.palpalATK || 900);
const palpalDEF = Number(p.palpalDEF || 900);
const palpalLUK = Number(p.palpalLUK || 900);

const CMD = {101:101,401:401,0:0,221:221,222:222,201:201,230:230,355:355,102:102,402:402,404:404,301:301,601:601,603:603,604:604};
function cmd(code, parameters=[]){ return {code, indent:0, parameters}; }
function end(){ return cmd(0,[]); }
function showText(faceName, lines){
  const L=[];
  L.push(cmd(101,[faceName,0,0,2,""]));
  for(const line of lines) L.push(cmd(401,[line]));
  return L;
}
function fadeOut(){ return cmd(221,[]); }
function fadeIn(){ return cmd(222,[]); }
function transfer(mapId,x,y,dir){ return cmd(201,[0,mapId,x,y,dir,0]); }
function script(line){ return cmd(355,[line]); }
function choices(list, cancelType=0, defaultType=0){ return cmd(102,[list, cancelType, defaultType, 2, 0]); }

const defeatMsg = "負けた気がしたけど気のせいだった";

function isSevenEvent(ev){
  if($gameMap.mapId()!==mapReception) return false;
  if(sevenEventId>=1 && ev.eventId()===sevenEventId) return true;
  if(sevenNameContains){
    const nm = (ev.event() && ev.event().name) ? String(ev.event().name) : "";
    if(nm.includes(sevenNameContains)) return true;
  }
  return (ev.x===sevenX && ev.y===sevenY);
}

// battle stat override
const _Game_Enemy_setup = Game_Enemy.prototype.setup;
Game_Enemy.prototype.setup = function(enemyId, x, y){
  _Game_Enemy_setup.call(this, enemyId, x, y);
  try{
    const o = $gameSystem && $gameSystem._MF_EnemyOverride;
    if(!o) return;
    if(!$gameTroop || !$gameTroop._troopId) return;
    if($gameTroop._troopId !== o.troopId) return;
    const idx = ($gameTroop.members().indexOf(this)) + 1;
    if(idx !== o.enemyIndex) return;
    this._MF_override = o;
  }catch(e){}
};
const _Game_Enemy_paramBase = Game_Enemy.prototype.paramBase;
Game_Enemy.prototype.paramBase = function(paramId){
  const o = this._MF_override;
  if(o){
    if(paramId===0) return o.mhp;
    if(paramId===2) return o.atk;
    if(paramId===3) return o.def;
    if(paramId===7) return o.luk;
  }
  return _Game_Enemy_paramBase.call(this, paramId);
};

function buildAskReadyOnly(){
  const L=[];
  L.push(...showText(faceSeven, ["ほなまずはお前らの勝負やな。","準備はええか？"]));
  L.push(choices(["もちろん","まだ"], 1, 0));
  // もちろん
  L.push(cmd(402,[0,""]));
  L.push(...buildGoPalpalBattle());
  L.push(cmd(404,[]));
  // まだ
  L.push(cmd(402,[1,""]));
  L.push(cmd(404,[]));
  L.push(end());
  return L;
}

function buildTalkLongThenAsk(){
  const L=[];
  L.push(...showText(faceSeven, ["おう、新魔王セブン＆アイ様へあいさつか？","お前ら意外とやりよるからな。","うちのチームに入るなら歓迎や。"]));
  L.push(...showText(faceMogu, ["モグ野球には興味ないよ。","それより他の競技を廃止にするって本当？"]));
  L.push(...showText(faceSeven, ["なんやと？","…当然や。この世に野球以外の","競技なんていらん。"]));
  L.push(...showText(faceMogu, ["そんなのダメだよ。","みんなそれぞれやりたいことしたいし。"]));
  L.push(...showText(faceSeven, ["ほな正々堂々勝負で決めようやないか。","俺様が勝ったら世界は野球以外廃止や。","お前らが勝ったら好きにせえ。"]));
  L.push(...showText(faceSeven, ["世界統一戦や！"]));
  L.push(...showText(faceMogu, ["よし、絶対負けないぞ…！"]));
  L.push(...showText(faceSeven, ["ほんで、どっちがやるんや？"]));
  L.push(...showText(faceMogu, ["え？"]));
  L.push(...showText(faceSeven, ["当たり前やろ。レフェリーモンキーは","タイマンしか認めへんぞ。"]));
  L.push(...showText(faceMogu, ["そっかぁ。じゃあパルパル、まずは","モグたちで勝負だね！"]));
  L.push(...showText(facePalpal, ["え！？この流れでぼくたち","やりあうことある！？"]));
  L.push(...showText(faceMogu, ["パルパルは強いよ。でもパルパルに勝てないと、","魔王にはきっと勝てない。"]));
  L.push(...showText(facePalpal, ["モグリン…。"]));
  L.push(...showText(facePalpal, ["やるしかないんだね。"]));
  L.push(script(`(()=>{ try{ $gameSwitches.setValue(${swSevenTalked}, true); }catch(e){} })();`));
  L.push(...buildAskReadyOnly());
  return L;
}

function buildGoPalpalBattle(){
  const L=[];
  L.push(fadeOut());
  L.push(transfer(mapPalpalBattle, 6, 9, 6));
  L.push(fadeIn());
  L.push(...showText(facePalpal, ["いつかこんな日が来るんじゃないかと","思ってたよ。モグリン、手加減しないからね。"]));
  L.push(...showText(faceMogu, ["パルパル、モグも全力でいくよ！","勝っても負けてもうらみっこなしだ！"]));
  L.push(...showText(faceRef, ["ウッキー…"]));
  L.push(...showText(faceRef, ["ウッキー！！"]));
  L.push(script(`(()=>{ try{
    $gameSystem._MF_EnemyOverride = { troopId:${palpalTroopId}, enemyIndex:${palpalEnemyIndex}, mhp:${palpalHP}, atk:${palpalATK}, def:${palpalDEF}, luk:${palpalLUK} };
  }catch(e){} })();`));
  L.push(cmd(301,[palpalTroopId, false, true]));
  // Win
  L.push(cmd(601,[]));
  L.push(script(`(()=>{ try{ $gameSystem._MF_EnemyOverride=null; }catch(e){} })();`));
  L.push(...showText(facePalpal, ["…負けちゃった。モグリンはやっぱり","強いなあ。"]));
  L.push(...showText(faceMogu, ["パルパルもすっごく強かったよ。"]));
  L.push(cmd(101,["",0,0,2,""]));
  L.push(cmd(401,["パルパルに勝利した！"]));
  L.push(fadeOut());
  L.push(transfer(mapReception, 6, 5, 8));
  L.push(fadeIn());
  L.push(...showText(faceSeven, ["勝ったのはモグリンやったな。"]));
  L.push(...showText(faceMogu, ["メロンはくれないの？"]));
  L.push(...showText(faceSeven, ["メロンはお前が怪物祭で優勝したとき","全部なくなったわ。"]));
  L.push(...showText(faceMogu, ["そんな……","お前だけは絶対ゆるさないぞ！！"]));
  L.push(...showText(facePalpal, ["なんか方向性がちがうような…"]));
  L.push(script(`(()=>{ try{ $gameSwitches.setValue(${swPalpalWin}, true); }catch(e){} })();`));
  L.push(cmd(604,[]));
  // Lose
  L.push(cmd(603,[]));
  L.push(script(`(()=>{ try{ $gameSystem._MF_EnemyOverride=null; }catch(e){} })();`));
  L.push(fadeOut());
  L.push(transfer(mapReception, 6, 5, 8));
  L.push(fadeIn());
  L.push(cmd(101,["",0,0,2,""]));
  L.push(cmd(401,[defeatMsg]));
  L.push(cmd(604,[]));
  L.push(end());
  return L;
}

const _Game_Event_start = Game_Event.prototype.start;
Game_Event.prototype.start = function(){
  try{
    if(isSevenEvent(this)){
      if(!$gameSwitches.value(swFamiAfterDone)){ _Game_Event_start.call(this); return; }
      if($gameSwitches.value(swPalpalWin)){ _Game_Event_start.call(this); return; }
      const talked = $gameSwitches.value(swSevenTalked);
      $gameMap._interpreter.setup(talked ? buildAskReadyOnly() : buildTalkLongThenAsk(), this.eventId());
      return;
    }
  }catch(e){ console.error(e); }
  _Game_Event_start.call(this);
};

})();