/*:
 * @target MZ
 * @plugindesc トレーニングミニゲーム③：すごろく（運命力）受付/ブースト/結果発表 v1.43
 * @author ChatGPT
 *
 * @help
 * ■v1.43 変更点
 * - ルーレット/出目/マス効果/結果の中央ウインドウを小型化し、盤面中央の空間に収める
 * - 下段コマンドから「やめる」を削除し、「ルーレットを回す」を2行ぶんに拡大
 * - 分岐を撤廃（分岐マスは「回数+」に変更）
 * - 回数+の増加量を+1に調整
 * - 右上バック（キャンセル）で安全に終了（結果発表→終了）
 * - すごろく中の背景を「専用のすごろく背景」に変更（マップが透けない）
 * - ルーレット表示の被りを修正（タイトル/数字/説明を分離）
 * - 「止まったマスの内容」をウインドウで表示（タップで閉じる）
 *   流れ：ルーレット回す → 出目確定 → 移動 → マス効果表示 → 次のルーレット
 * - 分岐ウインドウに「未来（メリット/デメリット）」説明を追加
 *
 * @command start
 * @text Start Sugoroku Training
 * @desc すごろく特訓（受付→開始）
 *
 * @arg costGold
 * @text 参加費(G)
 * @type number
 * @min 0
 * @default 1000
 *
 * @arg rolls
 * @text 回数（初期）
 * @type number
 * @min 1
 * @default 6
 *
 * @arg actorId
 * @text 対象アクターID（0=先頭）
 * @type number
 * @min 0
 * @default 0
 *
 * @arg title
 * @text タイトル
 * @type string
 * @default すごろく特訓
 *
 * @arg stockVarMaxHP
 * @text ストック変数ID: MaxHP
 * @type variable
 * @default 0
 *
 * @arg stockVarMaxMP
 * @text ストック変数ID: MaxMP
 * @type variable
 * @default 0
 *
 * @arg stockVarATK
 * @text ストック変数ID: ATK
 * @type variable
 * @default 0
 *
 * @arg stockVarDEF
 * @text ストック変数ID: DEF
 * @type variable
 * @default 0
 *
 * @arg stockVarMAT
 * @text ストック変数ID: MAT
 * @type variable
 * @default 0
 *
 * @arg stockVarMDF
 * @text ストック変数ID: MDF
 * @type variable
 * @default 0
 *
 * @arg stockVarAGI
 * @text ストック変数ID: AGI
 * @type variable
 * @default 0
 *
 * @arg stockVarLUK
 * @text ストック変数ID: LUK
 * @type variable
 * @default 0
 */

(() => {
  "use strict";
  const PLUGIN_NAME = (function(){
    // ファイル名が変わっても動くように「現在読み込まれているjsのファイル名」をプラグイン名として扱う
    const src = (document.currentScript && document.currentScript.src) ? document.currentScript.src : "";
    const m = src.match(/([^\/]+)\.js$/);
    return m ? m[1] : "TrainingSugorokuMiniGame_v1.43";
  })();
  const PARAM = PluginManager.parameters(PLUGIN_NAME);

  const P = {
    stock: {
      mhp: Number(PARAM.stockVarMaxHP || 0),
      mmp: Number(PARAM.stockVarMaxMP || 0),
      atk: Number(PARAM.stockVarATK || 0),
      def: Number(PARAM.stockVarDEF || 0),
      mat: Number(PARAM.stockVarMAT || 0),
      mdf: Number(PARAM.stockVarMDF || 0),
      agi: Number(PARAM.stockVarAGI || 0),
      luk: Number(PARAM.stockVarLUK || 0),
    }
  };

  const KEYS = ["mhp","mmp","atk","def","mat","mdf","agi","luk"];
  const PARAM_IDS = { mhp:0, mmp:1, atk:2, def:3, mat:4, mdf:5, agi:6, luk:7 };

  function setV(id, val){ if(id > 0) $gameVariables.setValue(id, val); }
  function addV(id, delta){ if(id > 0) $gameVariables.setValue(id, ($gameVariables.value(id) || 0) + delta); }

  function resolveActor(actorIdArg){
    const n = Number(actorIdArg || 0);
    return n > 0 ? $gameActors.actor(n) : $gameParty.leader();
  }

  // ===== track (外周→内周) =====
  function buildTrackCoords(cols, rows){
    const out = [];
    let left = 0, top = 0, right = cols - 1, bottom = rows - 1;
    while(left <= right && top <= bottom){
      for(let c=left; c<=right; c++) out.push({c, r: top});
      for(let r=top+1; r<=bottom-1; r++) out.push({c: right, r});
      if(bottom !== top){
        for(let c=right; c>=left; c--) out.push({c, r: bottom});
      }
      if(left !== right){
        for(let r=bottom-1; r>=top+1; r--) out.push({c: left, r});
      }
      left++; top++; right--; bottom--;
    }
    return out;
  }

  function bringToFront(scene, win){
    if(!win || !scene._windowLayer) return;
    try{
      scene._windowLayer.removeChild(win);
      scene._windowLayer.addChild(win);
    }catch(e){}
  }

  function randInt(min, max){
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function getTileSpecials(){
    const m = {};
    m[12] = { type:"ROLL",   label:"回数+" };
    m[24] = { type:"ROLL",   label:"回数+" };
    m[14] = { type:"BOOST",  label:"ブースト" };
    m[27] = { type:"BOOST",  label:"ブースト" };
    m[8]  = { type:"ALL",    label:"全ステ" };
    m[18] = { type:"ALL",    label:"全ステ" };
    m[34] = { type:"ALL",    label:"全ステ" };
    m[10] = { type:"ROLL",   label:"回数+" };
    m[22] = { type:"ROLL",   label:"回数+" };
    m[30] = { type:"ROLL",   label:"回数+" };
    return m;
  }

  function tileDescription(index, routeMode){
    const sp = getTileSpecials()[index] || null;
    if(index >= 35) return "ゴール：全ステ+10";
        if(sp && sp.type==="BOOST") return "ブースト：+7〜12マス追加移動（連鎖あり）";
    if(sp && sp.type==="ROLL")  return "回数+：ルーレット回数が増える";
    if(sp && sp.type==="ALL")   return "全ステ：全ステが上がる";
    return (routeMode==="GAMBLE") ? "通常：高振れ/ハズレあり（大当たりあり）" : "通常：安定上昇（ハズレなし寄り）";
  }

  // ===== windows =====
  class Window_SugoRoulette extends Window_Base{
    initialize(rect){
      super.initialize(rect);
      this.opacity = 255;
      this.backOpacity = 255;
      this.openness = 0;
      this._spinning = false;
      this._value = 1;
      this._tick = 0;
      this._result = 0;
    }
    start(){
      this._spinning = true;
      this._tick = 0;
      this._value = 1 + Math.floor(Math.random()*6);
      this._result = 0;
      this.open();
      this.refresh();
      this.activate();
    }
    consumeResult(){
      const r = this._result;
      this._result = 0;
      return r;
    }
    stop(){
      if(!this._spinning) return;
      this._spinning = false;
      this._result = this._value;
      this.deactivate();
      this.close();
    }
    update(){
      super.update();

      // モーダル表示中は盤面を薄くして重なりを見やすくする
      if(this._board && this._token){
        const wR = this._wRoulette, wRes = this._wResult, wT = this._wTile, wS = this._wSummary, wQ = this._wQuit;
        const modalOpen = !!((wR && wR.isOpen()) || (wRes && wRes.isOpen()) || (wT && wT.isOpen()) || (wS && wS.isOpen()) || (wQ && wQ.isOpen()));
        const a = modalOpen ? 0.35 : 1.0;
        this._board.alpha = a;
        this._token.alpha = a;
      }
      if(!this._spinning) return;

      this._tick++;
      if(this._tick % 4 === 0){
        this._value++;
        if(this._value > 6) this._value = 1;
        this.refresh();
      }
      if(Input.isTriggered("ok") || TouchInput.isTriggered()){
        this.stop();
      }
    }
    refresh(){
      this.contents.clear();
      const w = this.innerWidth;
      const lh = this.lineHeight();
      this.contents.fontSize = 20;
      this.drawText("ルーレット（1〜6）", 0, 4, w, "center");
      this.contents.fontSize = 56;
      this.drawText(String(this._value), 0, lh*1.15, w, "center");
      this.contents.fontSize = 16;
      this.drawText("タップ/決定で止める", 0, lh*2.55, w, "center");
    }
  }

  class Window_SugoResult extends Window_Base{
    initialize(rect){
      super.initialize(rect);
      this.opacity = 255;
      this.backOpacity = 255;
      this.openness = 0;
      this._value = 0;
    }
    setValue(v){
      this._value = v;
      this.refresh();
    }
    refresh(){
      this.contents.clear();
      const w = this.innerWidth;
      this.contents.fontSize = 28;
      this.drawText(`出目：${this._value}`, 0, 22, w, "center");
      this.contents.fontSize = 16;
      this.drawText("（画面どこタップでも進む）", 0, 86, w, "center");
    }
  }

  class Window_SugoTileMsg extends Window_Base{
    initialize(rect){
      super.initialize(rect);
      this.opacity = 255;
      this.backOpacity = 255;
      this.openness = 0;
      this._lines = [];
    }
    setLines(lines){
      this._lines = lines || [];
      this.refresh();
    }
    refresh(){
      this.contents.clear();
      const w = this.innerWidth;
      const lh = this.lineHeight();
      const l0 = (this._lines && this._lines[0]) ? String(this._lines[0]) : "";
      const l1 = (this._lines && this._lines[1]) ? String(this._lines[1]) : "";
      const hint = "（タップで閉じる）";
      const linesCount = l1 ? 2 : 1;
      const blockH = (linesCount * lh) + lh; // 本文 + 余白
      let y = Math.floor((this.innerHeight - blockH)/2);
      this.contents.fontSize = 28;
      this.drawText(l0, 0, y, w, "center");
      if(l1){
        this.contents.fontSize = 24;
        this.drawText(l1, 0, y + lh, w, "center");
      }
      this.contents.fontSize = 16;
      this.drawText(hint, 0, this.innerHeight - lh, w, "center");
    }
  }

  class Window_SugoSummary extends Window_Base{
    initialize(rect){
      super.initialize(rect);
      this.opacity = 255;
      this.backOpacity = 255;
      this.openness = 0;
      this._lines = [];
    }
    setLines(lines){
      this._lines = lines || [];
      this.refresh();
    }
    refresh(){
      this.contents.clear();
      const w = this.innerWidth;
      this.contents.fontSize = 24;
      this.drawText("結果発表", 0, 0, w, "center");
      this.contents.fontSize = 16;
      let y = this.lineHeight()*1.5;
      for(const line of this._lines){
        this.drawText(line, 0, y, w, "center");
        y += this.lineHeight();
      }
      this.contents.fontSize = 16;
      this.drawText("（タップで閉じる）", 0, this.innerHeight - this.lineHeight(), w, "center");
    }
  }

  
class Window_SugoQuitConfirm extends Window_Command{
  initialize(rect){
    super.initialize(rect);
    this.opacity = 255;
    this.backOpacity = 255;
    this.openness = 0;
  }
  makeCommandList(){
    this.addCommand("つづける", "no");
    this.addCommand("やめる", "yes");
  }
  drawAllItems(){
    this.contents.clear();
    const w = this.innerWidth;
    this.contents.fontSize = 22;
    this.drawText("やめますか？", 0, 0, w, "center");
    Window_Command.prototype.drawAllItems.call(this);
  }
  itemRect(index){
    const r = Window_Command.prototype.itemRect.call(this, index);
    r.y += this.lineHeight() * 1.2;
    return r;
  }
}

class Window_SugoCommand extends Window_Command{
    makeCommandList(){
      this.addCommand("ルーレットを回す", "roll");
    }
    numVisibleRows(){ return 1; }
    itemRect(index){
      // 1コマンドを「2行ぶんの大ボタン」にして、上下左右の余白を対称に
      const r = new Rectangle(0, 0, this.innerWidth, this.lineHeight() * 2.2);
      r.x = 0;
      r.y = Math.floor((this.innerHeight - r.height) / 2);
      r.width = this.innerWidth;
      return r;
    }
    drawItem(index){
      const rect = this.itemRect(index);
      this.resetTextColor();
      this.changePaintOpacity(this.isCommandEnabled(index));
      this.contents.fontSize = 36;
      const y = Math.floor(rect.y + (rect.height - this.lineHeight()) / 2);
      this.drawText(this.commandName(index), rect.x, y, rect.width, "center");
      this.resetFontSettings();
      this.changePaintOpacity(true);
    }
  }

  // ===== Board sprites =====
  class Sprite_SugoBoard extends Sprite{
    constructor(width, height){
      super(new Bitmap(width, height));
      this._w = width;
      this._h = height;
      this._tile = 54;
      this._coords = buildTrackCoords(10, 6).slice(0, 36);
      this._posMap = [];
      this._curIndex = 0;
      this.relayout();
      this.refresh();
    }
    setCurrentIndex(i){ this._curIndex = Math.max(0, Math.min(35, i)); this.refresh(); }
    relayout(){
      const t = this._tile;
      const gridW = 10 * t;
      const gridH = 6 * t;
      const ox = Math.floor((this._w - gridW)/2);
      const oy = Math.floor((this._h - gridH)/2);
      this._posMap = this._coords.map(cr => ({
        x: ox + cr.c * t + t/2,
        y: oy + cr.r * t + t/2
      }));
    }
    posOf(index){ return this._posMap[index]; }
    refresh(){
      const b = this.bitmap;
      b.clear();
      b.fillRect(0,0,this._w,this._h,"rgba(0,0,0,0)");

      const drawLine = (p1, p2) => {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const steps = Math.max(10, Math.floor(Math.hypot(dx,dy)/7));
        for(let i=0;i<=steps;i++){
          const x = Math.floor(p1.x + dx*i/steps);
          const y = Math.floor(p1.y + dy*i/steps);
          b.fillRect(x,y,2,2,"rgba(170,210,255,0.75)");
        }
      };
      for(let i=0;i<35;i++){
        drawLine(this._posMap[i], this._posMap[i+1]);
      }

      const t = Math.floor(this._tile*0.84);
      const specials = getTileSpecials();

      for(let i=0;i<36;i++){
        const p = this._posMap[i];
        const left = Math.floor(p.x - t/2);
        const top  = Math.floor(p.y - t/2);
        const isCur = (i === this._curIndex);
        const isGoal = (i === 35);

        const sp = specials[i] || null;
        let fill = "rgba(20,24,34,0.92)";
        if(sp && sp.type==="ALL") fill = "rgba(30,90,55,0.92)";
        if(sp && sp.type==="BOOST") fill = "rgba(80,45,120,0.92)";
        if(sp && sp.type==="ROLL") fill = "rgba(25,70,110,0.92)";
        if(sp && sp.type==="BRANCH") fill = "rgba(110,80,25,0.92)";
        if(isGoal) fill = "rgba(150,90,25,0.94)";
        b.fillRect(left, top, t, t, fill);

        const edge = "rgba(170,210,255,0.98)";
        b.fillRect(left, top, t, 3, edge);
        b.fillRect(left, top+t-3, t, 3, edge);
        b.fillRect(left, top, 3, t, edge);
        b.fillRect(left+t-3, top, 3, t, edge);

        b.fontSize = 18;
        b.textColor = "rgba(255,255,255,0.98)";
        b.drawText(String(i+1), left, top+8, t, 24, "center");

        if(sp){
          b.fontSize = 12;
          b.textColor = "rgba(255,255,255,0.92)";
          b.drawText(sp.label, left, top+30, t, 18, "center");
        }
        if(isGoal){
          b.fontSize = 12;
          b.textColor = "rgba(255,240,210,0.95)";
          b.drawText("ゴール", left, top+30, t, 18, "center");
        }

        if(isCur){
          const hi = "rgba(255,220,90,0.98)";
          b.fillRect(left-5, top-5, t+10, 4, hi);
          b.fillRect(left-5, top+t+1, t+10, 4, hi);
          b.fillRect(left-5, top-5, 4, t+10, hi);
          b.fillRect(left+t+1, top-5, 4, t+10, hi);
        }
      }
    }
  }

  class Sprite_SugoToken extends Sprite{
    constructor(){
      super(new Bitmap(44,44));
      const b = this.bitmap;
      b.clear();
      b.drawCircle(22,22,16,"rgba(20,20,20,0.98)");
      b.drawCircle(22,22,14,"rgba(255,255,255,0.98)");
      b.drawCircle(22,22,3,"rgba(40,40,40,0.95)");
      this.anchor.set(0.5,0.5);
    }
  }

  // ===== Background (すごろく用) =====
  class Sprite_SugoBackground extends Sprite{
    constructor(){
      super(new Bitmap(Graphics.width, Graphics.height));
      this.make();
    }
    make(){
      const b = this.bitmap;
      const w = b.width, h = b.height;
      b.fillRect(0,0,w,h,"rgba(18,28,50,1.0)");
      for(let y=0;y<h;y+=8){
        const t = y / Math.max(1,h-1);
        const a = 0.25 + 0.35*(1-t);
        b.fillRect(0,y,w,8,`rgba(40,70,110,${a})`);
      }
      for(let x=-h; x<w; x+=16){
        for(let i=0;i<8;i++){
          const xx = x + i;
          b.fillRect(xx,0,2,h,"rgba(255,255,255,0.02)");
        }
      }
      for(let i=0;i<260;i++){
        const x = Math.floor(Math.random()*w);
        const y = Math.floor(Math.random()*h);
        const r = 1 + Math.floor(Math.random()*2);
        b.drawCircle(x,y,r,"rgba(255,255,255,0.18)");
      }
      b.fillRect(0,0,w,6,"rgba(170,210,255,0.22)");
      b.fillRect(0,h-6,w,6,"rgba(170,210,255,0.22)");
      b.fillRect(0,0,6,h,"rgba(170,210,255,0.22)");
      b.fillRect(w-6,0,6,h,"rgba(170,210,255,0.22)");
    }
  }

  // ===== Scene =====
  class Scene_SugorokuTraining extends Scene_MenuBase{
    initialize(){
      super.initialize();
      this._cfg = null;
      this._actor = null;
      this._title = "すごろく特訓";
      this._index = 0;
      this._rolls = 6;

      this._moving = false;
      this._moveQueue = [];
      this._tokenTarget = null;
      this._tokenSpeed = 10;

      this._awaitResultTap = false;
      this._pendingSteps = 0;

      this._boostChain = 0;

      this._stock = { mhp:0, mmp:0, atk:0, def:0, mat:0, mdf:0, agi:0, luk:0 };

      this._awaitSummaryTap = false;
      this._finishing = false;

      this._awaitTileTap = false;
      this._pendingAfterTile = null;
    }

    prepare(cfg){
      this._cfg = cfg || {};
      this._rolls = Math.max(1, Number(this._cfg.rolls || 6));
      this._actor = resolveActor(this._cfg.actorId);
      this._title = String(this._cfg.title || "すごろく特訓");
      this._index = 0;
      this._boostChain = 0;
      this._stock = { mhp:0, mmp:0, atk:0, def:0, mat:0, mdf:0, agi:0, luk:0 };
      this._finishing = false;
      this._awaitTileTap = false;
      this._pendingAfterTile = null;
    }

    createBackground(){
      this._backgroundSprite = new Sprite_SugoBackground();
      this.addChild(this._backgroundSprite);
    }

    create(){
      super.create();
      this.createHeader();
      this.createBoard();
      this.createWindows();
      this.refreshHeader();
      this.snapToken();
    }

    createHeader(){
      const h = this.calcWindowHeight(1, false);
      this._wHeader = new Window_Base(new Rectangle(0, 0, Graphics.width, h));
      this._wHeader.contents.fontSize = 22;
      this.addWindow(this._wHeader);
    }

    refreshHeader(){
      this._wHeader.contents.clear();
      const w = this._wHeader.innerWidth;
      this._wHeader.drawText(`${this._title}  位置:${this._index+1}  残り:${this._rolls}`, 0, 0, w, "center");
    }

    createBoard(){
      const top = this._wHeader.height + 6;
      const cmdH = this.calcWindowHeight(2, true);
      const h = Graphics.height - top - cmdH - 18;

      this._board = new Sprite_SugoBoard(Graphics.width, h);
      this._board.x = 0;
      this._board.y = top;
      this.addChild(this._board);

      this._boardAreaY = top;
      this._boardAreaH = h;

      this._token = new Sprite_SugoToken();
      this.addChild(this._token);
    }

    modalRect(w, h, yBias=0){
      // すごろくの「中央の空間」に収まるように、盤面領域の中央へ配置
      const x = Math.floor((Graphics.width - w)/2);
      const y0 = this._boardAreaY || 0;
      const hh = this._boardAreaH || Graphics.height;
      const y = Math.floor(y0 + (hh - h)/2 + 24 + yBias);
      return new Rectangle(x, y, w, h);
    }

    createWindows(){
      const rouW = Math.min(300, Math.floor((Graphics.width - 40) * 0.48));
      const rouH = this.calcWindowHeight(3, true);
      this._wRoulette = new Window_SugoRoulette(this.modalRect(rouW, rouH, -4));
      this.addWindow(this._wRoulette);

      const resW = Math.min(360, Math.floor((Graphics.width - 40) * 0.55));
      const resH = this.calcWindowHeight(3, true);
      this._wResult = new Window_SugoResult(this.modalRect(resW, resH, -6));
      this.addWindow(this._wResult);

      const tileW = Math.min(360, Math.floor((Graphics.width - 40) * 0.55));
      const tileH = this.calcWindowHeight(3, true);
      this._wTile = new Window_SugoTileMsg(this.modalRect(tileW, tileH, -6));
      this.addWindow(this._wTile);

      const sumW = Math.min(520, Math.floor((Graphics.width - 40) * 0.78));
      const sumH = this.calcWindowHeight(6, true);
      this._wSummary = new Window_SugoSummary(this.modalRect(sumW, sumH, 0));
      this.addWindow(this._wSummary);

const conW = Math.min(420, Graphics.width - 40);
const conH = this.calcWindowHeight(3, true);
this._wQuit = new Window_SugoQuitConfirm(this.modalRect(conW, conH, 0));
this._wQuit.setHandler("yes", () => { SoundManager.playOk(); this._wQuit.close(); this.finish(); });
this._wQuit.setHandler("no", () => { SoundManager.playCancel(); this._wQuit.close(); this._wCmd.activate(); });
this._wQuit.setHandler("cancel", () => { SoundManager.playCancel(); this._wQuit.close(); this._wCmd.activate(); });
this.addWindow(this._wQuit);

      const cmdW = Math.min(520, Graphics.width - 40);
      const cmdH = this.calcWindowHeight(3, true);
      const cmdRect = new Rectangle(Math.floor((Graphics.width-cmdW)/2), Graphics.height - cmdH - 10, cmdW, cmdH);
      this._wCmd = new Window_SugoCommand(cmdRect);
      this._wCmd.setHandler("roll", () => this.onRoll());
      this._wCmd.setHandler("cancel", () => this.openQuitConfirm());
      this._wCmd.activate();
      this._wCmd.select(0);
      this.addWindow(this._wCmd);
    }

    openQuitConfirm(){
      if(this._finishing) return;
      if(this._moving) return;
      if((this._wRoulette && this._wRoulette.isOpen()) || (this._wResult && this._wResult.isOpen()) || (this._wTile && this._wTile.isOpen()) || (this._wSummary && this._wSummary.isOpen())) return;
      this._wCmd.deactivate();
      bringToFront(this, this._wQuit);
      this._wQuit.open();
      this._wQuit.activate();
      this._wQuit.select(0);
    }

    onRoll(){
      if(this._finishing) return;
      if(this._moving) return;
      if(this._rolls <= 0) return;
      if(this._wTile.isOpen() || this._wResult.isOpen()) return;
      SoundManager.playOk();
      this._wCmd.deactivate();
      bringToFront(this, this._wRoulette);
      this._wRoulette.start();
    }

    addStock(key, amount){
      const k = String(key);
      if(!this._stock.hasOwnProperty(k)) return;
      this._stock[k] += amount;
      const vid = P.stock[k] || 0;
      if(vid > 0) addV(vid, amount);
    }
    addAllStats(n){ for(const k of KEYS) this.addStock(k, n); }
    addRandomStat(minAdd, maxAdd){
      const key = KEYS[randInt(0, KEYS.length-1)];
      const n = randInt(minAdd, maxAdd);
      this.addStock(key, n);
      const jp = ({mhp:"最大HP",mmp:"最大MP",atk:"攻撃力",def:"防御力",mat:"魔法攻撃力",mdf:"魔法防御力",agi:"俊敏性",luk:"運"})[key] || key;
      return `${jp}+${n}`;
    }

    applyStockToActor(){
      const actor = this._actor;
      if(!actor) return;
      for(const k of KEYS){
        actor.addParam(PARAM_IDS[k], this._stock[k] || 0);
      }
      for(const k of KEYS) setV(P.stock[k] || 0, 0);
    }

    snapToken(){
      const p = this._board.posOf(this._index);
      if(!p) return;
      this._token.x = this._board.x + p.x;
      this._token.y = this._board.y + p.y;
      this._tokenTarget = null;
      this._board.setCurrentIndex(this._index);
    }

    startStepTo(nextIndex){
      const p = this._board.posOf(nextIndex);
      if(!p) return;
      this._tokenTarget = { x: this._board.x + p.x, y: this._board.y + p.y };
    }

    updateTokenTween(){
      if(!this._tokenTarget) return false;
      const tx = this._tokenTarget.x, ty = this._tokenTarget.y;
      const dx = tx - this._token.x, dy = ty - this._token.y;
      const d = Math.hypot(dx, dy);
      if(d <= this._tokenSpeed){
        this._token.x = tx; this._token.y = ty;
        this._tokenTarget = null;
        return true;
      }else{
        this._token.x += (dx/d) * this._tokenSpeed;
        this._token.y += (dy/d) * this._tokenSpeed;
        return false;
      }
    }

    enqueueMove(steps){
      this._moveQueue = [];
      let cur = this._index;
      for(let i=0;i<steps;i++){
        if(cur >= 35) break;
        cur += 1;
        this._moveQueue.push(cur);
      }
      this._moving = this._moveQueue.length > 0;
    }

    applyTileEffect(index){
      const sp = (getTileSpecials()[index] || null);

      // ゴール到達：全ステ+10、回数+6、スタートへ戻って続行
      if(index >= 35){
        this.addAllStats(5);
        this._rolls += 6;
        this._index = 0;
        this.snapToken();
        return { lines:["ゴール！","全ステ+5 / 回数+6"], boostSteps:0, finished:false };
      }

      // 回数+（回数+2 ＆ ステータス上昇）
      if(sp && sp.type === "ROLL"){
        this._rolls += 1;
        const stat = this.addRandomStat(1,2);
        return { lines:["回数+1", String(stat)], boostSteps:0, finished:false };
      }

      // 全ステ
      if(sp && sp.type === "ALL"){
        this.addAllStats(2);
        return { lines:["全ステ+2"], boostSteps:0, finished:false };
      }

      // ブースト
      if(sp && sp.type === "BOOST"){
        const steps = randInt(7, 12);
        return { lines:[`ブースト+${steps}`], boostSteps:steps, finished:false };
      }

      // 通常：ランダムにステータス上昇（基本+2）
      return { lines:[String(this.addRandomStat(2,2))], boostSteps:0, finished:false };
    }

    openTileMessage(effect){
      const lines = (effect && effect.lines) ? effect.lines : [String(effect.msg || "")];
      bringToFront(this, this._wTile);
      this._wTile.setLines(lines);
      this._wTile.open();
      this._awaitTileTap = true;
    }

    openSummary(){
      const s = this._stock;
      const lines = [
        `最大HP +${s.mhp} / 最大MP +${s.mmp}`,
        `攻撃力 +${s.atk} / 防御力 +${s.def}`,
        `魔法攻撃力 +${s.mat} / 魔法防御力 +${s.mdf}`,
        `俊敏性 +${s.agi} / 運 +${s.luk}`,
      ];
      bringToFront(this, this._wSummary);
      this._wSummary.setLines(lines);
      this._wSummary.open();
    }

    finish(){
      if(this._finishing) return;
      this._finishing = true;
      this._wCmd.deactivate();
      this._moving = false;
      this._moveQueue = [];
      this._tokenTarget = null;
      this.openSummary();
      this._awaitSummaryTap = true;
    }

    update(){
      super.update();

      // モーダル表示中は盤面を薄くして重なりを見やすくする
      if (!this._board || !this._token) return;
      const wR = this._wRoulette, wRes = this._wResult, wT = this._wTile, wS = this._wSummary, wQ = this._wQuit;
      const modalOpen = !!((wR && wR.isOpen()) || (wRes && wRes.isOpen()) || (wT && wT.isOpen()) || (wS && wS.isOpen()) || (wQ && wQ.isOpen()));
      const a = modalOpen ? 0.35 : 1.0;
      this._board.alpha = a;
      this._token.alpha = a;
      // 右上のバック（キャンセル）で「やめる/つづける」を表示
      if(Input.isTriggered("cancel")){
        const anyModal = (this._wRoulette && this._wRoulette.isOpen()) || (this._wResult && this._wResult.isOpen()) || (this._wTile && this._wTile.isOpen()) || (this._wSummary && this._wSummary.isOpen()) || (this._wQuit && this._wQuit.isOpen());
        if(!anyModal && !this._moving && !this._finishing){
          this.openQuitConfirm();
          return;
        }
      }


      if(this._awaitSummaryTap && this._wSummary.isOpen()){
        if(TouchInput.isTriggered() || Input.isTriggered("ok") || Input.isTriggered("cancel")){
          this._awaitSummaryTap = false;
          this._wSummary.close();
          this.applyStockToActor();
          SceneManager.pop();
          return;
        }
      }

      if(this._awaitTileTap && this._wTile.isOpen()){
        if(TouchInput.isTriggered() || Input.isTriggered("ok") || Input.isTriggered("cancel")){
          this._awaitTileTap = false;
          this._wTile.close();

          const after = this._pendingAfterTile;
          this._pendingAfterTile = null;

          if(after){
            if(after.boostSteps > 0 && after.boostChainOk){
              this.enqueueMove(after.boostSteps);
              return;
            }
            if(after.finishNow){
              this.finish();
              return;
            }
          }

          if(!this._finishing){
            this._wCmd.activate();
            this._wCmd.select(0);
          }
        }
      }

      if(this._awaitResultTap && this._wResult.isOpen()){
        if(TouchInput.isTriggered() || Input.isTriggered("ok")){
          this._awaitResultTap = false;
          this._wResult.close();
          this._boostChain = 0;
          this.enqueueMove(this._pendingSteps);
          this._pendingSteps = 0;
        }
      }

      const rou = this._wRoulette.consumeResult();
      if(rou){
        this._pendingSteps = rou;
        this._rolls -= 1;
        if(this._rolls < 0) this._rolls = 0;
        this.refreshHeader();

        bringToFront(this, this._wResult);
        this._wResult.setValue(rou);
        this._wResult.open();
        this._awaitResultTap = true;
      }

      if(this._moving){
        if(this._tokenTarget){
          const arrived = this.updateTokenTween();
          if(!arrived) return;
        }

        if(this._moveQueue.length > 0){
          const next = this._moveQueue.shift();
          this._index = next;
          this._board.setCurrentIndex(this._index);
          this.refreshHeader();
          this.startStepTo(next);
          SoundManager.playCursor();
          return;
        }

        this._moving = false;

        const effect = this.applyTileEffect(this._index);
        this.refreshHeader();

        const finishNow = (effect.finished || this._index >= 35 || this._rolls <= 0);
        const boostChainOk = (effect.boostSteps > 0 && this._boostChain < 3 && this._index < 35);

        this._pendingAfterTile = {
          branch: effect.branch,
          branchLabel: effect.msg,
          boostSteps: effect.boostSteps || 0,
          boostChainOk,
          finishNow
        };

        if(boostChainOk){
          this._boostChain += 1;
        }

        this._wCmd.deactivate();
        this.openTileMessage(effect);
        return;
      }
    }
  }

  // ===== 受付（マップメッセージ） =====
  function showReceptionAndStart(cfg, interpreter){
    const cost = Math.max(0, Number(cfg.costGold || 1000));
    $gameMessage.add("ここでは運命力トレーニングができます。");
    $gameMessage.add(`1回${cost}Gですがやりますか？`);
    $gameMessage.setChoices(["やる","やめる"], 0, 1);
    $gameMessage.setChoiceCallback((n) => {
      if(n === 0){
        if(cost > 0){
          if($gameParty.gold() < cost){
            SoundManager.playBuzzer();
            $gameMessage.add(`Gが足りない…（必要：${cost}G）`);
            return;
          }
          $gameParty.loseGold(cost);
        }
        SoundManager.playOk();
        if($gameTemp) $gameTemp._sugoCfg_v134 = cfg;
        SceneManager.push(Scene_SugorokuTraining);
      }else{
        SoundManager.playCancel();
      }
    });
    if(interpreter) interpreter.setWaitMode("message");
  }

  const _Scene_Sugo_create = Scene_SugorokuTraining.prototype.create;
  Scene_SugorokuTraining.prototype.create = function(){
    if((this._cfg == null || Object.keys(this._cfg||{}).length===0) && $gameTemp && $gameTemp._sugoCfg_v134){
      this.prepare($gameTemp._sugoCfg_v134);
      $gameTemp._sugoCfg_v134 = null;
    }
    _Scene_Sugo_create.call(this);
  };

  PluginManager.registerCommand(PLUGIN_NAME, "start", function(args){
    const cfg = {
      costGold: Math.max(0, Number(args.costGold || 1000)),
      rolls: Math.max(1, Number(args.rolls || 6)),
      actorId: Number(args.actorId || 0),
      title: String(args.title || "すごろく特訓"),
    };
    showReceptionAndStart(cfg, this);
  });

})();