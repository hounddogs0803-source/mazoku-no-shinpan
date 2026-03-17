
/*:
 * @target MZ
 * @plugindesc ★1〜★3 パッシブ直接反映【最終安定版 v1.3】HP/MP増加時に現在値も同量増加
 * @author ChatGPT
 */

(() => {
"use strict";

const PLUGIN_NAME = "Star_Collection_Passive_101to160";
const params = PluginManager.parameters(PLUGIN_NAME);

const pApplyTo = "party";
const baseChanceRate = 0.30;
const maxChanceRate  = 0.50;

const ALL_33_SWITCH_IDS = [
101,102,103,104,105,106,107,108,109,110,111,
121,122,123,124,125,126,127,128,129,130,131,
141,142,143,144,145,146,147,148,149,150,151
];

const COMP_SWITCH_IDS = [
118,119,120,
138,139,140,
158,159,160
];

const EFFECT_GROUPS = [
{ type:"paramRate", paramId:0, sw:[101,121,141], compSw:[118,138,158], values:[0.20,0.40,0.60], comp:1.20 },
{ type:"paramRate", paramId:1, sw:[102,122,142], compSw:[118,138,158], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:2, sw:[103,123,143], compSw:[118,138,158], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:3, sw:[104,124,144], compSw:[119,139,159], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:4, sw:[105,125,145], compSw:[119,139,159], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:5, sw:[106,126,146], compSw:[119,139,159], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:6, sw:[107,127,147], compSw:[119,139,159], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"paramRate", paramId:7, sw:[108,128,148], compSw:[120,140,160], values:[0.10,0.20,0.30], comp:0.60 },
{ type:"goldRate", sw:[109,129,149], compSw:[120,140,160], values:[1.00,2.00,3.00], comp:4.00 },
{ type:"fruitAdd", sw:[110,130,150], compSw:[120,140,160], values:[1,2,3], comp:6 },
];

let _cacheKey = "";
let _cache = null;

function makeKey(){
  return [...ALL_33_SWITCH_IDS, ...COMP_SWITCH_IDS]
    .map(id=>$gameSwitches.value(id)?"1":"0").join("");
}

function computeBonuses(){
  const b={paramAdd:Array(8).fill(0),goldAdd:0,fruitAdd:0,owned33:0};

  for(const id of ALL_33_SWITCH_IDS){
    if($gameSwitches.value(id)) b.owned33++;
  }

  for(const g of EFFECT_GROUPS){

    let comp=false;
    for(const sw of g.compSw){
      if($gameSwitches.value(sw)) comp=true;
    }

    let value=0;

    if(comp){
      value=g.comp;
    }else{
      for(let i=0;i<g.sw.length;i++){
        if($gameSwitches.value(g.sw[i])){
          value=Math.max(value,g.values[i]);
        }
      }
    }

    if(g.type==="paramRate") b.paramAdd[g.paramId]=Math.max(b.paramAdd[g.paramId],value);
    if(g.type==="goldRate") b.goldAdd=Math.max(b.goldAdd,value);
    if(g.type==="fruitAdd") b.fruitAdd=Math.max(b.fruitAdd,value);
  }

  return b;
}

function bonuses(){
  const k=makeKey();
  if(_cache && _cacheKey===k) return _cache;
  _cacheKey=k;
  _cache=computeBonuses();
  return _cache;
}

function invalidateCache(){
  _cacheKey="";
  _cache=null;
}

const _Game_Actor_paramRate=Game_Actor.prototype.paramRate;
Game_Actor.prototype.paramRate=function(paramId){
  const base=_Game_Actor_paramRate.call(this,paramId);
  const add=bonuses().paramAdd[paramId]||0;
  return base*(1+add);
};

// ★ ここが新追加：最大HP/MP増加時に現在値も増やす
const _Game_Actor_refresh = Game_Actor.prototype.refresh;
Game_Actor.prototype.refresh = function() {

  const oldMhp = this.mhp;
  const oldMmp = this.mmp;
  const oldHp  = this.hp;
  const oldMp  = this.mp;

  _Game_Actor_refresh.call(this);

  const newMhp = this.mhp;
  const newMmp = this.mmp;

  const diffHp = newMhp - oldMhp;
  const diffMp = newMmp - oldMmp;

  if (diffHp > 0) {
    this.setHp(Math.min(oldHp + diffHp, newMhp));
  }

  if (diffMp > 0) {
    this.setMp(Math.min(oldMp + diffMp, newMmp));
  }
};

const _Game_Troop_goldTotal=Game_Troop.prototype.goldTotal;
Game_Troop.prototype.goldTotal=function(){
  const base=_Game_Troop_goldTotal.call(this);
  const add=bonuses().goldAdd||0;
  return Math.floor(base*(1+add));
};

Game_Party.prototype.chanceSlotAppearRate=function(){
  const owned=bonuses().owned33;
  const total=ALL_33_SWITCH_IDS.length;
  const t=total>0?(owned/total):0;
  const rate=baseChanceRate+(maxChanceRate-baseChanceRate)*t;
  return Math.max(0,Math.min(maxChanceRate,rate));
};

const _DataManager_extractSaveContents=DataManager.extractSaveContents;
DataManager.extractSaveContents=function(contents){
  _DataManager_extractSaveContents.call(this,contents);
  invalidateCache();
};

const _Scene_Map_start=Scene_Map.prototype.start;
Scene_Map.prototype.start=function(){
  _Scene_Map_start.call(this);
  invalidateCache();
};

const _Scene_Battle_start=Scene_Battle.prototype.start;
Scene_Battle.prototype.start=function(){
  _Scene_Battle_start.call(this);
  invalidateCache();
};

})();
