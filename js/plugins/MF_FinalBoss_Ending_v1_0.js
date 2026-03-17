/*:
 * @target MZ
 * @plugindesc 怪物祭：ラスボス戦＋勝利後会話＋THANK YOU画面 v1.0
 * @author コード65
 *
 * @help
 * - マップ18のセブンに話しかけた時、パルパル勝利済みなら最終決戦の確認を出します。
 * - 「もちろん」でマップ31へ転送しラスボス戦。
 * - 勝利時：指定会話→奪取演出→THANK YOU→タップで村へ帰還＆swEndingDone ON。
 *
 * @param swPalpalWin
 * @text パルパル勝利スイッチ
 * @type switch
 * @default 222
 *
 * @param swEndingDone
 * @text エンディング完了スイッチ
 * @type switch
 * @default 250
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
 * @param mapFinalBattle
 * @text ラスボスマップID
 * @type number
 * @default 31
 *
 * @param sevenTroopId
 * @text ラスボス戦 トループID
 * @type number
 * @default 2
 *
 * @param sevenEnemyIndex
 * @text ラスボス戦：トループ内の敵番号(1開始)
 * @type number
 * @default 1
 *
 * @param sevenHP
 * @text ラスボスHP
 * @type number
 * @default 25000
 *
 * @param sevenATK
 * @text ラスボス攻撃力
 * @type number
 * @default 999
 *
 * @param sevenDEF
 * @text ラスボス防御力
 * @type number
 * @default 999
 *
 * @param sevenLUK
 * @text ラスボス運
 * @type number
 * @default 999
 *
 * @param mapReturn
 * @text THANK YOU後の帰還マップID
 * @type number
 * @default 3
 *
 * @param returnX
 * @text 帰還X
 * @type number
 * @default 12
 *
 * @param returnY
 * @text 帰還Y
 * @type number
 * @default 14
 *
 * @param returnDir
 * @text 帰還向き(2/4/6/8)
 * @type number
 * @default 2
 *
 * @param seDrain
 * @text アイ奪取（勝利後）SE
 * @type string
 * @default Absorb1
 */
(() => {
"use strict";
const PLUGIN_NAME = (()=>{ const cs=document.currentScript; if(cs&&cs.src){ const m=cs.src.match(/([^/\\]+)\.js$/); if(m) return m[1]; } return "MF_FinalBoss_Ending"; })();
const p = PluginManager.parameters(PLUGIN_NAME);

const swPalpalWin = Number(p.swPalpalWin || 222);
const swEndingDone = Number(p.swEndingDone || 250);

const mapReception = Number(p.mapReception || 18);
const sevenEventId = Number(p.sevenEventId || 0);
const sevenNameContains = String(p.sevenNameContains || "").trim();
const sevenX = Number(p.sevenX || 6);
const sevenY = Number(p.sevenY || 5);

const faceSeven = String(p.faceSeven || "seven.face");
const faceMogu  = String(p.faceMogu || "mogu.face");
const facePalpal= String(p.facePalpal || "palpal.face");
const faceRef   = String(p.faceRef || "refereemonkey.face");

const mapFinalBattle = Number(p.mapFinalBattle || 31);
const sevenTroopId = Number(p.sevenTroopId || 2);
const sevenEnemyIndex = Math.max(1, Number(p.sevenEnemyIndex || 1));
const sevenHP  = Number(p.sevenHP || 25000);
const sevenATK = Number(p.sevenATK || 999);
const sevenDEF = Number(p.sevenDEF || 999);
const sevenLUK = Number(p.sevenLUK || 999);

const mapReturn = Number(p.mapReturn || 3);
const returnX = Number(p.returnX || 12);
const returnY = Number(p.returnY || 14);
const returnDir = Number(p.returnDir || 2);

const seDrain = String(p.seDrain || "Absorb1");

const CMD = {101:101,401:401,0:0,221:221,222:222,201:201,230:230,250:250,355:355,102:102,402:402,404:404,301:301,601:601,603:603,604:604,223:223};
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
function wait(fr){ return cmd(230,[fr]); }
function playSe(name, vol=90,pitch=100,pan=0){ return cmd(250,[{name,volume:vol,pitch,pan}]); }
function tint(r,g,b,gray,frames){ return cmd(223,[[r,g,b,gray],frames,0]); }
function script(line){ return cmd(355,[line]); }
function choices(list, cancelType=0, defaultType=0){ return cmd(102,[list, cancelType, defaultType, 2, 0]); }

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

function buildAskFinal(){
  const L=[];
  L.push(...showText(faceSeven, ["いよいよ最終決戦ってわけやな。","この魔王セブン＆アイ様に挑戦するんか？"]));
  L.push(choices(["もちろん","しない"], 1, 0));
  // もちろん
  L.push(cmd(402,[0,""]));
  L.push(...buildFinalBattle());
  L.push(cmd(404,[]));
  // しない
  L.push(cmd(402,[1,""]));
  L.push(cmd(404,[]));
  L.push(end());
  return L;
}

function buildFinalBattle(){
  const L=[];
  L.push(fadeOut());
  L.push(transfer(mapFinalBattle, 6, 9, 6));
  L.push(fadeIn());
  L.push(...showText(faceSeven, ["もうおしゃべりはいらんな。","これで野球以外もしまいや。"]));
  L.push(...showText(faceMogu, ["お前の好きにはさせないぞ！"]));
  L.push(...showText(faceRef, ["ウッキー…"]));
  L.push(...showText(faceRef, ["ウッキー！！"]));
  L.push(script(`(()=>{ try{
    $gameSystem._MF_EnemyOverride = { troopId:${sevenTroopId}, enemyIndex:${sevenEnemyIndex}, mhp:${sevenHP}, atk:${sevenATK}, def:${sevenDEF}, luk:${sevenLUK} };
  }catch(e){} })();`));
  L.push(cmd(301,[sevenTroopId, false, true]));
  // Win
  L.push(cmd(601,[]));
  L.push(script(`(()=>{ try{ $gameSystem._MF_EnemyOverride=null; }catch(e){} })();`));
  L.push(...buildVictoryAfterTalkAndThankYou());
  L.push(cmd(604,[]));
  // Lose
  L.push(cmd(603,[]));
  L.push(script(`(()=>{ try{ $gameSystem._MF_EnemyOverride=null; }catch(e){} })();`));
  L.push(fadeOut());
  L.push(transfer(mapReception, 6, 5, 8));
  L.push(fadeIn());
  L.push(cmd(101,["",0,0,2,""]));
  L.push(cmd(401,["負けた気がしたけど気のせいだった"]));
  L.push(cmd(604,[]));
  L.push(end());
  return L;
}

function buildVictoryAfterTalkAndThankYou(){
  const L=[];
  L.push(...showText(faceSeven, ["あ…あほな…世界最強の魔王セブン＆アイ様が…","こんなまぬけ面に…負けるなんて…"]));
  L.push(...showText(faceMogu, ["たべもののうらみは怖いんだぞ！"]));
  L.push(...showText(facePalpal, ["や…やった！モグリンが勝った！"]));
  L.push(...showText(faceSeven, ["あほぬかせ…！こんなの無効や！","こんな勝負なしや！！"]));
  L.push(...showText(faceRef, ["ウッキー！！！！"]));
  L.push(...showText(faceSeven, ["な…なんやと…"]));
  L.push(...showText(faceMogu, ["レフェリーモンキーの審判は絶対だって。"]));
  L.push(...showText(facePalpal, ["ずっと思ってたけどウッキーしか","言ってないよね？"]));
  L.push(...showText(faceRef, ["ウッキー。"]));
  L.push(...showText(facePalpal, ["気にしたら負けなんだね…。"]));
  L.push(...showText(faceRef, ["ウーーーーーッキーーーーーー！！！！！"]));

  L.push(fadeOut());
  L.push(playSe(seDrain, 90, 100, 0));
  L.push(tint(68,-34,-34,0, 1));
  L.push(wait(18));
  L.push(tint(0,0,0,0, 12));
  L.push(fadeIn());

  L.push(...showText(faceSeven, ["ぐわあああ！あかん！アイのちからが！","せっかく手に入れたアイのちからがあ！！"]));
  L.push(...showText(faceRef, ["ウッキー！"]));
  L.push(...showText(faceMogu, ["モグそんなちからいらないよ。","きみが持ってて。"]));
  L.push(...showText(faceRef, ["ウッキー！！"]));
  L.push(...showText(faceSeven, ["ぐっ…アイのちからだけやない…。","果実で手に入れた強さまで奪われとる…。"]));
  L.push(...showText(facePalpal, ["もう悪いことできないね。"]));
  L.push(...showText(faceMogu, ["これからは、みんななかよく暮らそうね！"]));

  L.push(fadeOut());
  L.push(script(`(()=>{ try{ if(SceneManager) SceneManager.push(Scene_MFThankYou); }catch(e){} })();`));
  L.push(end());
  return L;
}

function Scene_MFThankYou(){ this.initialize(...arguments); }
Scene_MFThankYou.prototype = Object.create(Scene_Base.prototype);
Scene_MFThankYou.prototype.constructor = Scene_MFThankYou;
Scene_MFThankYou.prototype.initialize = function(){ Scene_Base.prototype.initialize.call(this); };
Scene_MFThankYou.prototype.create = function(){
  Scene_Base.prototype.create.call(this);
  this._bg = new Sprite(new Bitmap(Graphics.width, Graphics.height));
  this.addChild(this._bg);
  const b=this._bg.bitmap;
  b.fillAll("black");
  b.fontSize = Math.floor(Math.min(Graphics.width, Graphics.height) * 0.12);
  b.outlineWidth = 8;
  b.drawText("THANK YOU", 0, Graphics.height*0.30, Graphics.width, b.fontSize+12, "center");
  b.fontSize = Math.floor(Math.min(Graphics.width, Graphics.height) * 0.08);
  b.drawText("FOR PLAYING", 0, Graphics.height*0.45, Graphics.width, b.fontSize+12, "center");
  b.fontSize = Math.floor(Math.min(Graphics.width, Graphics.height) * 0.04);
  b.drawText("TAP TO CONTINUE", 0, Graphics.height*0.70, Graphics.width, b.fontSize+12, "center");
};
Scene_MFThankYou.prototype.update = function(){
  Scene_Base.prototype.update.call(this);
  if(TouchInput.isTriggered() || Input.isTriggered("ok")){
    try{ $gameSwitches.setValue(swEndingDone, true); }catch(e){}
    try{ SceneManager.pop(); $gameTemp._MFThankYouReturn = true; }catch(e){}
  }
};

const _Scene_Map_start = Scene_Map.prototype.start;
Scene_Map.prototype.start = function(){
  _Scene_Map_start.call(this);
  try{
    if($gameTemp._MFThankYouReturn){
      $gameTemp._MFThankYouReturn = false;
      const list=[
        cmd(221,[]),
        cmd(201,[0,mapReturn,returnX,returnY,returnDir,0]),
        cmd(222,[]),
        cmd(0,[])
      ];
      $gameMap._interpreter.setup(list, 0);
    }
  }catch(e){}
};

const _Game_Event_start = Game_Event.prototype.start;
Game_Event.prototype.start = function(){
  try{
    if(isSevenEvent(this)){
      if(!$gameSwitches.value(swPalpalWin)) { _Game_Event_start.call(this); return; }
      if($gameSwitches.value(swEndingDone)) { _Game_Event_start.call(this); return; }
      $gameMap._interpreter.setup(buildAskFinal(), this.eventId());
      return;
    }
  }catch(e){ console.error(e); }
  _Game_Event_start.call(this);
};

})();