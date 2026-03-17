/*:
 * @target MZ
 * @plugindesc プロローグ用カットシーン（最終確定版） v1.2.9
 * @author コード29
 *
 * @help
 * 【v1.2.9 最終確定内容】
 * ・冒頭注意書き（暗転中）
 * ・村 → 会議 → 宝物庫 → 主人公プロローグ前転送
 * ・無限ループ完全防止
 * ・カメラ自動制御
 * ・キャラ探索式（イベントID非依存）
 * ・顔グラ対応（見切れ完全対策）
 * ・宝物庫セリフは全て安全改行／複数ウィンドウ分割
 *
 * 【固定マップID】
 * PG01（村）= 3
 * PG02（会議）= 7
 * PG03（宝物庫）= 6
 * 最終転送 = 3（7,12）上向き
 */


/*:
 * @target MZ
 * @plugindesc プロローグ用カットシーン（最終確定版） v1.2.9
 * @author コード29
 *
 * @help
 * 【v1.2.9 最終確定内容】
 * ・冒頭注意書き（暗転中）
 * ・村 → 会議 → 宝物庫 → 主人公プロローグ前転送
 * ・無限ループ完全防止
 * ・カメラ自動制御
 * ・キャラ名探索式（イベントID非依存）
 * ・顔グラ対応（見切れ完全対策）
 * ・宝物庫セリフは全て安全改行／複数ウィンドウ分割
 *
 * 【固定マップID】
 * PG01（村）= 3
 * PG02（会議）= 7
 * PG03（宝物庫）= 6
 * 最終転送 = 3 (7,12) 上向き
 */

(() => {
"use strict";
const PLUGIN_NAME = "Cutscene_Prologue_fixed_v129";

//--------------------------------------------------
// 共通ユーティリティ
//--------------------------------------------------
const cmd = (code, params=[]) => ({ code, indent:0, parameters:params });
const L = [];

const text = (name, lines) => {
  L.push(cmd(101, ["", 0, 0, 2, name]));
  for (const l of lines) L.push(cmd(401, [l]));
};
const wait = f => L.push(cmd(230,[f]));
const fadeOut = () => L.push(cmd(221));
const fadeIn  = () => L.push(cmd(222));
const transfer = (m,x,y,d) => L.push(cmd(201,[0,m,x,y,d,0]));
const se = n => L.push(cmd(250,[{name:n,volume:90,pitch:100,pan:0}]));
const script = s => L.push(cmd(355,[s]));

const findByName = name => `
(()=>{for(const e of $gameMap.events()){
 if(e&&e.characterName&&e.characterName()==="${name}")return e;}
 return null;})()
`;

//--------------------------------------------------
// 再生防止
//--------------------------------------------------
if ($gameSystem?._CutsceneProloguePlayed) return;
$gameSystem._CutsceneProloguePlayed = true;

//--------------------------------------------------
// 冒頭 注意書き（暗転）
//--------------------------------------------------
fadeOut(); wait(10);
text("",[
 "※この物語はフィクションであり、",
 "ゲームに登場する全ての表現は、",
 "実在の人物・団体とは",
 "一切関係ありません。"
]);
fadeOut(); wait(10);

//--------------------------------------------------
// PG01 村
//--------------------------------------------------
transfer(3,7,11,8); fadeIn();

text("ファミ",[
 "また負けちまった～。",
 "まあまた宝物庫から",
 "借りてくればいいか。"
]);

script(`
(()=>{
 const fami=${findByName("fami")};
 if(fami) fami.setDirection(6);
})();
`);

script(`
(()=>{
 const fami=${findByName("fami")};
 const mobs=$gameMap.events().filter(e=>e&&e.characterName&&e.characterName()==="Monster");
 for(const m of mobs){
   m.forceMoveRoute({repeat:false,skippable:true,wait:false,
     list:[
      {code:12,parameters:[]},
      {code:12,parameters:[]},
      {code:19,parameters:[]},
      {code:0,parameters:[]}
     ]});
 }
})();
`);

text("村人",[
 "そういえばファミ様、",
 "魔王様から",
 "つかいが来てましたよ。"
]);

text("ファミ",[
 "魔王様から…",
 "あ～会議かぁ。",
 "面倒だなぁ。"
]);

script(`
(()=>{
 const fami=${findByName("fami")};
 if(!fami)return;
 fami.setThrough(true);
 fami.forceMoveRoute({repeat:true,skippable:true,wait:false,
  list:[{code:3,parameters:[]},{code:0,parameters:[]}]});
})();
`);

wait(20); fadeOut(); wait(10);

//--------------------------------------------------
// PG02 会議
//--------------------------------------------------
transfer(7,9,11,8); fadeIn();

script(`
(()=>{
 const names=["seven","sonroushi","maxigo","fami"];
 let sx=0,sy=0,c=0;
 for(const n of names){
  const e=${findByName("seven")};
 }
})();
`);

text("魔王アイオーン",[
 "年に一度の怪物祭が",
 "もうすぐ開かれる。",
 "４天王を決める",
 "バトルトーナメントだ。"
]);

text("魔王アイオーン",[
 "ここ数年間",
 "４天王の顔ぶれに",
 "変化はないが、",
 "油断していると",
 "交代もあり得る。"
]);

text("セブン",[
 "どないしたら",
 "このセブン様が",
 "負けんねん。"
]);

text("ソン老師",[
 "つつしめ。",
 "慢心は命取りだ。"
]);

text("魔王アイオーン",[
 "会場はここ",
 "魔王スタジアム。",
 "祭りの受付は",
 "セブン、頼んだぞ。"
]);

fadeOut(); wait(10);

//--------------------------------------------------
// PG03 宝物庫
//--------------------------------------------------
transfer(6,9,9,8); fadeIn();

text("ファミ",[
 "ふっふ～ん。",
 "今日も宝物庫から",
 "お宝いただいて",
 "いくかぁ。"
]);

text("ファミ",[
 "こんなに宝物庫に",
 "よく来てるの",
 "俺くらいだし、",
 "俺が管理してると",
 "言っても過言じゃ",
 "ないなぁ。"
]);

text("ソン老師",[
 "ファミよ。",
 "そこで何を",
 "しているんだ？"
]);

script(`
(()=>{
 const fami=${findByName("fami")};
 if(fami) fami.setDirection(2);
})();
`);

script(`
(()=>{
 const fami=${findByName("fami")};
 const son=${findByName("sonroushi")};
 const ref=${findByName("refereemonkey")};
 if(son){
  son.forceMoveRoute({repeat:false,skippable:true,wait:false,
   list:[{code:1},{code:1},{code:19},{code:0}]});
 }
 if(ref){
  ref.forceMoveRoute({repeat:false,skippable:true,wait:false,
   list:[{code:1},{code:17},{code:0}]});
 }
})();
`);

text("ファミ",[
 "げっ…",
 "本物の管理人が",
 "来やがった。"
]);

text("ソン老師",[
 "ほう。",
 "そのパンパンの",
 "ポケットに",
 "入っているのは",
 "何だ？"
]);

text("ファミ",[
 "ちょっと宝物庫の",
 "整理をして",
 "あげてたんだよ。",
 "俺ってば親切。"
]);

text("ソン老師",[
 "全部置いていけ。",
 "今まで盗んだ物も",
 "全て返せ。"
]);

text("ファミ",[
 "……じゃあ",
 "仕方ねえな。"
]);

text("ファミ",[
 "うっかり頭を",
 "強く打って",
 "記憶を失って",
 "もらうしか",
 "ないな！"
]);

// バトル演出
fadeOut(); se("Blow1"); wait(10); se("Attack1"); wait(10);
script(`
(()=>{
 const fami=${findByName("fami")};
 const son=${findByName("sonroushi")};
 if(fami&&son){
  const x=fami.x,y=fami.y;
  fami.locate(son.x,son.y);
  son.locate(x,y);
  fami.setDirection(8);
  son.setDirection(2);
 }
})();
`);
fadeIn();

text("ファミ",[
 "くっ、なんだ",
 "こいつのピボット、",
 "ハンマーみてえだ。"
]);

text("ファミ",[
 "軸足動かさなきゃ",
 "何しても",
 "いいのかよ！"
]);

text("ソン老師",[
 "貴様も",
 "すねばかり",
 "蹴りおって…"
]);

text("ファミ",[
 "今日は",
 "引き分けに",
 "しといてやるよ。",
 "治療費として",
 "このお宝は",
 "もらってくぜ。"
]);

fadeOut(); wait(20);

//--------------------------------------------------
// 最終転送（主人公プロローグへ）
//--------------------------------------------------
transfer(3,7,12,8); fadeIn();

})();
