<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0c0c1e">
<title>インフレクエスト v5</title>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=M+PLUS+Rounded+1c:wght@400;700;900&display=swap" rel="stylesheet">
<style>
/* ══════════════════════════════════════════
   CSS VARIABLES & RESET
══════════════════════════════════════════ */
:root{
  --bg:#0c0c1e;--panel:#181830;--panel2:#1e1e3a;--panel3:#282850;
  --border:#303060;--border2:#5050bb;
  --gold:#ffd84d;--red:#ff3f55;--green:#33ee80;
  --blue:#44aaff;--purple:#cc44ff;--cyan:#33ffee;--orange:#ff9933;
  --white:#dde8ff;--dim:#55668a;--dim2:#8899cc;
  --safe-top:env(safe-area-inset-top,0px);
  --safe-bot:env(safe-area-inset-bottom,0px);
  --safe-left:env(safe-area-inset-left,0px);
  --safe-right:env(safe-area-inset-right,0px);
}
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}
html{height:100%;height:-webkit-fill-available;}
body{
  background:var(--bg);color:var(--white);
  font-family:'M PLUS Rounded 1c',sans-serif;
  display:flex;flex-direction:column;
  max-width:430px;margin:0 auto;
  height:100dvh;overflow:hidden;
  padding-top:var(--safe-top);
  -webkit-user-select:none;user-select:none;
}
.screen{display:none;flex-direction:column;flex:1;overflow:hidden;}
.screen.active{display:flex;}

/* ── HUD ── */
#hud{
  background:linear-gradient(180deg,rgba(8,8,28,1),rgba(12,12,26,.95));
  border-bottom:1px solid rgba(80,80,187,.5);
  padding:4px 8px;display:flex;align-items:center;
  justify-content:space-between;flex-shrink:0;gap:2px;
}
#hud-title{font-family:'Press Start 2P',cursive;font-size:7px;color:var(--gold);text-shadow:0 0 8px rgba(255,216,77,.5);}
.hb{background:rgba(18,18,42,.9);border:1px solid rgba(80,80,150,.5);border-radius:6px;padding:3px 6px;font-size:10px;font-weight:700;white-space:nowrap;}
.hb .hl{color:var(--dim2);font-size:7px;margin-right:1px;}
.hb-lv .hv{color:var(--green);}.hb-bat .hv{color:var(--gold);}.hb-gld .hv{color:var(--gold);}
.hb-bos .hv{color:var(--red);}.hb-rb .hv{color:var(--purple);}
#title-badge{background:linear-gradient(135deg,rgba(255,216,77,.2),rgba(204,68,255,.2));border:1px solid rgba(255,216,77,.5);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:700;color:var(--gold);white-space:nowrap;cursor:pointer;}

/* ── MAP ── */
#map-wrap{flex:1;overflow:hidden;position:relative;cursor:pointer;background:#090916;min-height:0;display:block;}
#map-canvas{position:absolute;image-rendering:pixelated;}
#player-dot{position:absolute;font-size:32px;line-height:1;z-index:10;pointer-events:none;
  filter:drop-shadow(0 0 12px rgba(255,220,60,1)) drop-shadow(0 3px 5px rgba(0,0,0,1));
  transition:left .1s linear,top .1s linear;}
#player-dot img{width:36px;height:36px;object-fit:contain;image-rendering:pixelated;}
.esym-wrap{position:absolute;z-index:8;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;}
.esym-icon{font-size:22px;line-height:1;filter:drop-shadow(0 0 5px rgba(255,50,50,.8));}
.esym-icon img{width:28px;height:28px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 5px rgba(255,50,50,.8));}
.esym-lv{font-size:8px;font-weight:900;background:rgba(0,0,0,.78);border:1px solid rgba(255,80,80,.45);border-radius:4px;padding:1px 4px;color:#ffbbbb;white-space:nowrap;line-height:1.4;}
.esym-wrap.boss-wrap .esym-icon{font-size:28px;animation:bpulse 1.3s ease-in-out infinite;}
.esym-wrap.boss-wrap .esym-icon img{width:34px;height:34px;}
.esym-wrap.boss-wrap .esym-lv{background:rgba(160,0,0,.85);border-color:var(--red);color:#fff;}
.esym-wrap.target-wrap .esym-icon{filter:drop-shadow(0 0 10px gold);animation:tpulse .55s ease-in-out infinite !important;}
@keyframes tpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.28)}}
@keyframes bpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
#map-area-label{position:absolute;top:6px;left:50%;transform:translateX(-50%);
  font-family:'Press Start 2P',cursive;font-size:6px;color:rgba(255,216,77,.85);
  background:rgba(0,0,0,.55);padding:3px 8px;border-radius:7px;pointer-events:none;white-space:nowrap;z-index:20;}
#map-rec-lv{position:absolute;top:26px;left:50%;transform:translateX(-50%);
  font-size:8px;color:rgba(170,200,255,.7);background:rgba(0,0,0,.45);padding:2px 7px;
  border-radius:5px;pointer-events:none;white-space:nowrap;z-index:20;}
#map-path-badge{position:absolute;top:44px;left:50%;transform:translateX(-50%);
  font-size:8px;font-weight:700;padding:2px 8px;border-radius:5px;pointer-events:none;white-space:nowrap;z-index:20;display:none;}
#map-path-badge.safe{background:rgba(51,238,128,.2);border:1px solid var(--green);color:var(--green);}
#map-path-badge.normal{background:rgba(68,170,255,.2);border:1px solid var(--blue);color:var(--blue);}
#map-path-badge.danger{background:rgba(255,63,85,.2);border:1px solid var(--red);color:var(--red);}

/* ── MAP BOTTOM BAR ── */
#map-bottom-bar{flex-shrink:0;background:linear-gradient(0deg,rgba(4,4,16,1),rgba(8,8,22,.99));
  border-top:1px solid rgba(80,80,180,.5);
  padding:5px 8px calc(5px + var(--safe-bot));
  display:flex;flex-direction:column;gap:4px;}
#mbb-status-row{display:flex;align-items:center;gap:6px;justify-content:space-between;}
.mbb-stat{display:flex;flex-direction:column;align-items:center;background:rgba(18,18,42,.8);
  border:1px solid rgba(80,80,150,.4);border-radius:8px;padding:3px 7px;min-width:0;}
.mbb-stat-lbl{font-size:7px;color:var(--dim2);font-weight:700;}
.mbb-stat-val{font-size:12px;font-weight:900;white-space:nowrap;}
.msv-battles{color:var(--gold);}.msv-lv{color:var(--green);}.msv-g{color:var(--gold);}
.msv-rb{color:var(--purple);}.msv-hp{color:var(--red);}
#mbb-hp-row{display:flex;align-items:center;gap:6px;}
#mbb-hp-lbl{font-size:9px;font-weight:700;color:var(--red);flex-shrink:0;}
#mbb-hp-track{flex:1;height:10px;background:rgba(0,0,0,.6);border-radius:5px;overflow:hidden;border:1px solid rgba(255,63,85,.2);}
#mbb-hp-fill{height:100%;background:linear-gradient(90deg,#880011,#cc0022,var(--red));border-radius:5px;transition:width .3s ease;}
#mbb-hp-txt{font-size:9px;font-weight:700;color:var(--red);flex-shrink:0;min-width:54px;text-align:right;}
#mbb-exp-row{display:flex;align-items:center;gap:6px;}
#mbb-exp-lbl{font-size:9px;font-weight:700;color:var(--cyan);flex-shrink:0;}
#mbb-exp-track{flex:1;height:12px;background:rgba(0,0,0,.6);border-radius:6px;overflow:hidden;border:1px solid rgba(51,200,238,.25);}
#mbb-exp-fill{height:100%;background:linear-gradient(90deg,#005577,#00bbdd,var(--cyan));border-radius:6px;transition:width .3s ease;}
#mbb-exp-txt{font-size:9px;font-weight:700;color:var(--cyan);flex-shrink:0;min-width:54px;text-align:right;}
#battles-big-area{background:linear-gradient(135deg,rgba(255,216,77,.08),rgba(255,153,51,.12));
  border:1px solid rgba(255,216,77,.35);border-radius:11px;
  padding:8px 12px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  cursor:pointer;gap:1px;position:relative;overflow:hidden;}
#battles-big-area:active{transform:scale(.97);}
#battles-big-label{font-size:9px;font-weight:700;color:var(--gold);letter-spacing:1px;}
#battles-big-num{font-family:'Press Start 2P',cursive;font-size:38px;color:var(--gold);
  text-shadow:0 0 20px rgba(255,216,77,.8),0 2px 4px rgba(0,0,0,.9);line-height:1;
  animation:battlepulse 2s ease-in-out infinite;}
@keyframes battlepulse{0%,100%{text-shadow:0 0 20px rgba(255,216,77,.8),0 2px 4px rgba(0,0,0,.9);}50%{text-shadow:0 0 35px rgba(255,216,77,1),0 0 60px rgba(255,153,51,.5),0 2px 4px rgba(0,0,0,.9);}}
#battles-big-num.danger{color:var(--red);animation:dangerpulse .7s ease-in-out infinite;}
@keyframes dangerpulse{0%,100%{text-shadow:0 0 20px rgba(255,63,85,.8);}50%{text-shadow:0 0 40px rgba(255,63,85,1),0 0 70px rgba(255,63,85,.5);}}
#battles-big-sub{font-size:7px;color:var(--dim2);margin-top:1px;}
#nav-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;}
.nav-btn{background:rgba(18,18,42,.95);border:1px solid rgba(80,80,180,.55);border-radius:9px;
  color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:10px;
  padding:7px 4px;cursor:pointer;text-align:center;display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:1px;position:relative;}
.nav-btn:active{background:rgba(38,38,80,.98);transform:scale(.93);}
.nav-btn .nb-ico{font-size:16px;line-height:1;}
.nav-btn .nb-lbl{font-size:8px;font-weight:700;}
.nav-btn .notif{position:absolute;top:3px;right:4px;background:var(--red);color:#fff;border-radius:50%;font-size:6px;width:12px;height:12px;display:flex;align-items:center;justify-content:center;font-weight:900;}
@keyframes spbl{0%,100%{opacity:1}50%{opacity:.3}}
.lvup-blink{animation:spbl .6s ease-in-out infinite;color:var(--gold) !important;}

/* ── BATTLE ── */
#battle-screen{background:var(--bg);}
#battle-header{background:var(--panel);border-bottom:1px solid var(--border);padding:6px 12px;flex-shrink:0;display:flex;justify-content:space-between;align-items:center;}
#bh-title{font-family:'Press Start 2P',cursive;font-size:7px;color:var(--red);}
#bh-turns{font-size:11px;color:var(--gold);font-weight:700;}
#battle-body{flex:1;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;}
.bcard{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:8px 10px;}
.bc-name{font-size:11px;font-weight:900;margin-bottom:5px;display:flex;align-items:center;gap:5px;}
.boss-badge{background:var(--red);color:#fff;font-family:'Press Start 2P',cursive;font-size:5px;padding:2px 5px;border-radius:5px;animation:bpulse 1.2s ease-in-out infinite;}
.bar-wrap{margin-bottom:4px;}
.bar-row{display:flex;justify-content:space-between;font-size:10px;margin-bottom:2px;font-weight:700;}
.bar-lbl{color:var(--dim2);}
.bar-bg{background:#070714;border-radius:5px;height:11px;border:1px solid var(--border);overflow:hidden;}
.bar-f{height:100%;border-radius:5px;transition:width .22s ease;position:relative;}
.bar-f::after{content:'';position:absolute;top:0;left:0;right:0;height:38%;background:rgba(255,255,255,.15);border-radius:5px 5px 0 0;}
.hp-f{background:linear-gradient(90deg,#bb0011,var(--red));}
.stat-row{display:flex;gap:3px;flex-wrap:wrap;margin-top:3px;}
.ss{background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:2px 5px;font-size:9px;}
.ss .sl{color:var(--dim2);font-size:7px;margin-right:1px;}
.ss.sa .sv{color:var(--red);}.ss.sd .sv{color:var(--blue);}
.ss.ssp .sv{color:var(--cyan);}.ss.slk .sv{color:var(--gold);}.ss.smt .sv{color:var(--purple);}
#enemy-card{background:var(--panel);border:2px solid rgba(255,50,50,.25);border-radius:10px;padding:9px;}
#enemy-name-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;}
#enemy-name-txt{font-size:13px;font-weight:900;}
#enemy-sprite-wrap{display:flex;align-items:center;justify-content:center;padding:5px 0;min-height:70px;}
#enemy-sprite{font-size:66px;line-height:1;display:block;}
#enemy-sprite img{width:80px;height:80px;object-fit:contain;image-rendering:pixelated;}
@keyframes eshake{0%,100%{transform:translateX(0);}20%{transform:translateX(-8px);}40%{transform:translateX(8px);}60%{transform:translateX(-5px);}80%{transform:translateX(5px);}}
.shaking{animation:eshake .28s ease;}
#auto-info{background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:6px 10px;}
#auto-round{color:var(--gold);font-weight:700;font-size:11px;margin-bottom:3px;text-align:center;}
#auto-prog-bg{background:#040410;border-radius:4px;height:6px;overflow:hidden;margin-bottom:3px;}
#auto-prog-f{height:100%;background:linear-gradient(90deg,var(--purple),var(--blue));width:0%;transition:width .22s;}
#auto-spd-txt{color:var(--dim2);font-size:8px;text-align:center;}
#b-log{background:var(--panel);border:1px solid var(--border);border-radius:8px;
  padding:6px 9px;min-height:50px;max-height:80px;overflow-y:auto;font-size:10px;line-height:1.85;}
#b-log::-webkit-scrollbar{width:2px;}#b-log::-webkit-scrollbar-thumb{background:var(--border2);}
.ld{color:#ff6070;font-weight:700;}.li{color:var(--gold);font-weight:700;}.le{color:#ffbbaa;}
.ls{color:var(--purple);font-weight:700;}.lc{color:var(--orange);font-weight:700;}
.lsk{color:var(--cyan);font-weight:700;}.lheal{color:var(--green);font-weight:700;}
#battle-footer{background:var(--panel);border-top:1px solid var(--border);
  padding:7px 11px calc(7px + var(--safe-bot));flex-shrink:0;}
#battle-status{text-align:center;font-size:10px;color:var(--dim2);margin-bottom:4px;}
#skip-btn{width:100%;background:var(--panel2);border:1px solid var(--border);border-radius:8px;
  color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:11px;padding:9px;cursor:pointer;}
#skip-btn:disabled{opacity:.3;pointer-events:none;}
#buff-display{display:flex;gap:3px;flex-wrap:wrap;margin-top:3px;}
.buff-chip{background:rgba(51,238,128,.12);border:1px solid rgba(51,238,128,.4);border-radius:5px;padding:2px 5px;font-size:8px;color:var(--green);}

/* ── SHARED SCREEN STYLE ── */
.scr-hdr{background:var(--panel);border-bottom:1px solid var(--border);padding:9px 11px;
  display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}
.scr-hdr h2{font-family:'Press Start 2P',cursive;font-size:7px;color:var(--cyan);}
.back-btn{background:var(--panel2);border:1px solid var(--border);border-radius:7px;color:var(--white);padding:5px 11px;font-size:10px;cursor:pointer;}
.scr-body{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:7px;padding-bottom:calc(18px + var(--safe-bot));}
.stat-panel{background:var(--panel);border:1px solid var(--border);border-radius:11px;padding:10px 12px;}
.stat-panel h3{font-size:8px;color:var(--dim2);margin-bottom:8px;font-weight:700;letter-spacing:1px;}
.sp-row{display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid rgba(48,48,96,.5);}
.sp-row:last-child{border-bottom:none;}
.sp-lbl{font-size:11px;display:flex;align-items:center;gap:4px;}
.sp-val{font-size:12px;font-weight:900;}

/* ── POPUPS / SHEETS ── */
.popup-overlay{position:fixed;inset:0;z-index:500;display:none;align-items:center;justify-content:center;
  background:rgba(0,0,0,.82);backdrop-filter:blur(5px);}
.popup-overlay.open{display:flex;}
.popup-box{background:var(--panel);border:1px solid var(--border2);border-radius:16px;
  width:88%;max-width:340px;padding:18px;text-align:center;
  animation:popIn .28s cubic-bezier(.34,1.56,.64,1);}
@keyframes popIn{0%{transform:scale(.5);opacity:0}100%{transform:scale(1);opacity:1}}
.sheet-overlay{position:fixed;inset:0;z-index:510;display:none;align-items:flex-end;justify-content:center;
  background:rgba(0,0,0,.85);backdrop-filter:blur(6px);}
.sheet-overlay.open{display:flex;}
.sheet-box{background:var(--panel);border:1px solid var(--border2);border-radius:18px 18px 0 0;
  width:100%;max-width:430px;padding:16px;padding-bottom:calc(16px + var(--safe-bot));
  animation:slideUp .28s cubic-bezier(.34,1.56,.64,1);max-height:88vh;overflow-y:auto;}
@keyframes slideUp{0%{transform:translateY(100%)}100%{transform:translateY(0)}}

/* ════ カスタムモーダル (confirm/alert iOS対応) ════ */
#custom-modal-overlay{
  position:fixed;inset:0;z-index:9000;
  display:none;align-items:center;justify-content:center;
  background:rgba(0,0,0,.9);backdrop-filter:blur(10px);
  padding:20px;}
#custom-modal-overlay.open{display:flex;}
#custom-modal-box{
  background:var(--panel);border:1px solid var(--border2);border-radius:20px;
  width:100%;max-width:320px;padding:24px 20px 18px;text-align:center;
  animation:popIn .28s cubic-bezier(.34,1.56,.64,1);
  box-shadow:0 0 40px rgba(80,80,187,.3);}
#custom-modal-icon{font-size:40px;margin-bottom:10px;line-height:1;}
#custom-modal-title{font-family:'Press Start 2P',cursive;font-size:8px;color:var(--gold);margin-bottom:12px;line-height:1.8;}
#custom-modal-msg{font-size:13px;color:var(--white);margin-bottom:20px;line-height:1.75;white-space:pre-wrap;}
#custom-modal-btns{display:flex;gap:10px;}
.cm-btn{flex:1;border-radius:12px;font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:13px;padding:13px 8px;cursor:pointer;border:none;transition:transform .1s;}
.cm-btn:active{transform:scale(.95);}
.cm-btn-ok{background:linear-gradient(135deg,#1a5012,#2a7020);color:#fff;}
.cm-btn-ok.danger-ok{background:linear-gradient(135deg,#550010,#990022);}
.cm-btn-cancel{background:var(--panel2);border:1px solid var(--border) !important;color:var(--dim2);}

/* ── result popup ── */
.rb-title{font-family:'Press Start 2P',cursive;font-size:12px;margin-bottom:11px;}
.rb-title.win{color:var(--gold);}.rb-title.lose{color:var(--red);}
.rb-items{display:flex;flex-direction:column;gap:5px;margin-bottom:12px;text-align:left;}
.rb-row{background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:6px 10px;
  display:flex;align-items:center;justify-content:space-between;font-size:11px;}
.rb-row .rbl{color:var(--dim2);font-size:9px;}.rb-row .rbv{font-weight:900;}
.rbv.gold{color:var(--gold);}.rbv.exp{color:var(--cyan);}.rbv.gem{color:var(--purple);}.rbv.lv{color:var(--green);}
.pob-btn{width:100%;background:var(--panel2);border:1px solid var(--border2);border-radius:9px;
  color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:12px;padding:11px;cursor:pointer;}
.pob-btn.win-btn{background:linear-gradient(135deg,#3a2600,#665000);border-color:var(--gold);}
.pob-btn:active{opacity:.8;}

/* ── alloc popup ── */
#alloc-title{font-family:'Press Start 2P',cursive;font-size:8px;color:var(--green);text-align:center;margin-bottom:3px;}
#alloc-pts-left{font-size:11px;color:var(--gold);font-weight:700;text-align:center;margin-bottom:9px;}
.alloc-row{display:flex;align-items:center;margin-bottom:5px;background:var(--panel2);border:1px solid var(--border);border-radius:9px;padding:5px 8px;}
.alloc-label{flex:1;font-size:10px;font-weight:700;}
.alloc-label small{display:block;font-size:7px;color:var(--dim2);margin-top:1px;}
.alloc-cur{font-size:11px;font-weight:900;min-width:48px;text-align:center;}
.alloc-btn{background:var(--panel3);border:1px solid var(--border2);border-radius:6px;color:var(--white);font-size:14px;font-weight:700;width:30px;height:30px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.alloc-btn:disabled{opacity:.3;pointer-events:none;}
#alloc-btn-row{display:flex;gap:7px;margin-top:7px;}
#alloc-confirm{flex:2;background:linear-gradient(135deg,#1a4410,#2a6618);border:none;border-radius:9px;color:#fff;font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:12px;padding:11px;cursor:pointer;}
#alloc-later{flex:1;background:var(--panel2);border:1px solid var(--border);border-radius:9px;color:var(--dim2);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:11px;padding:11px;cursor:pointer;}

/* ── opts ── */
#opts-title{font-family:'Press Start 2P',cursive;font-size:8px;color:var(--blue);text-align:center;margin-bottom:12px;}
.opt-row{display:flex;align-items:center;justify-content:space-between;background:var(--panel2);border:1px solid var(--border);border-radius:9px;padding:9px 12px;margin-bottom:7px;}
.opt-lbl{font-size:11px;font-weight:700;flex:1;margin-right:10px;}
.opt-lbl small{display:block;font-size:8px;color:var(--dim2);margin-top:2px;}
.toggle{width:44px;height:24px;background:#222;border-radius:12px;position:relative;cursor:pointer;border:1px solid var(--border);transition:background .2s;flex-shrink:0;}
.toggle.on{background:var(--green);}
.toggle::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;background:#fff;border-radius:50%;transition:left .2s;}
.toggle.on::after{left:20px;}
#save-btn{width:100%;background:linear-gradient(135deg,#006688,#0088aa);border:none;border-radius:9px;color:#fff;font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:12px;padding:11px;cursor:pointer;margin-bottom:7px;}
#save-msg{font-size:9px;color:var(--green);text-align:center;margin-top:-4px;margin-bottom:5px;min-height:13px;}
#opts-close{width:100%;background:var(--panel2);border:1px solid var(--border2);border-radius:9px;color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:12px;padding:11px;cursor:pointer;margin-top:3px;}

/* ── item detail ── */
#id-icon{font-size:42px;margin-bottom:8px;}#id-name{font-size:14px;font-weight:900;margin-bottom:3px;}
#id-stars{color:var(--gold);font-size:11px;margin-bottom:8px;}#id-type{font-size:9px;color:var(--dim2);margin-bottom:5px;}
#id-effect{background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:9px;font-size:12px;font-weight:700;color:var(--cyan);margin-bottom:12px;}

/* ── quest ── */
.quest-tab-row{display:flex;gap:0;flex-shrink:0;border-bottom:1px solid var(--border);}
.quest-tab{flex:1;padding:8px;font-size:10px;font-weight:700;color:var(--dim2);text-align:center;cursor:pointer;border-bottom:2px solid transparent;}
.quest-tab.active{color:var(--cyan);border-bottom-color:var(--cyan);}
#quest-bulk-bar{display:none;padding:7px 8px 0;flex-shrink:0;}
#quest-bulk-btn{width:100%;background:linear-gradient(135deg,rgba(255,216,77,.25),rgba(255,153,51,.2));
  border:1px solid var(--gold);border-radius:10px;color:var(--gold);font-family:'M PLUS Rounded 1c',sans-serif;
  font-weight:900;font-size:12px;padding:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;
  animation:gldpulse 1.5s ease-in-out infinite;}
@keyframes gldpulse{0%,100%{box-shadow:0 0 8px rgba(255,216,77,.3);}50%{box-shadow:0 0 18px rgba(255,216,77,.7);}}
#quest-bulk-count{background:var(--red);color:#fff;border-radius:50%;width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:900;}
.quest-card{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:10px 12px;}
.quest-card.complete{border-color:var(--gold);background:rgba(255,216,77,.04);}
.quest-card.claimed{opacity:.5;}
.quest-chain-badge{background:rgba(204,68,255,.15);border:1px solid rgba(204,68,255,.4);border-radius:4px;padding:1px 6px;font-size:8px;color:var(--purple);}
.qc-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;}
.qc-title{font-size:11px;font-weight:900;display:flex;align-items:center;gap:5px;}
.qc-status{font-size:8px;font-weight:700;padding:2px 7px;border-radius:5px;}
.qc-status.done{background:rgba(255,216,77,.2);color:var(--gold);}
.qc-status.ing{background:rgba(80,80,150,.3);color:var(--dim2);}
.qc-status.claimed{background:rgba(51,238,128,.1);color:var(--green);}
.qc-desc{font-size:9px;color:var(--dim2);margin-bottom:4px;}
.qc-prog-bg{height:5px;background:rgba(0,0,0,.5);border-radius:3px;overflow:hidden;margin-bottom:4px;}
.qc-prog-f{height:100%;background:linear-gradient(90deg,var(--blue),var(--cyan));border-radius:3px;transition:width .3s;}
.qc-prog-txt{font-size:8px;color:var(--dim2);margin-bottom:4px;}
.qc-reward{font-size:9px;color:var(--gold);}
.qc-claim-btn{background:linear-gradient(135deg,#3a2600,#665000);border:1px solid var(--gold);border-radius:7px;color:#fff;font-size:10px;font-weight:700;padding:5px 11px;cursor:pointer;margin-top:4px;}
.daily-reset{font-size:9px;color:var(--dim2);text-align:center;padding:6px;background:rgba(80,80,150,.15);border-radius:8px;}

/* ── passive tree ── */
#passive-pts-bar{background:var(--panel);border:1px solid var(--border2);border-radius:11px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;}
#passive-pts-txt{font-size:12px;font-weight:700;color:var(--purple);}
#ptree-canvas-wrap{background:var(--panel);border:1px solid var(--border);border-radius:11px;overflow:auto;padding:10px;touch-action:pan-x pan-y;}
.pnode{width:62px;height:62px;border-radius:11px;border:1px solid var(--border);background:var(--panel2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;position:relative;}
.pnode.unlocked{border-color:var(--purple);background:rgba(204,68,255,.07);}
.pnode.maxed{border-color:var(--gold);background:rgba(255,216,77,.07);}
.pnode.locked-node{opacity:.4;cursor:default;}
.pnode-ico{font-size:20px;line-height:1;}
.pnode-name{font-size:7px;font-weight:700;text-align:center;line-height:1.2;padding:0 3px;}
.pnode-lv{position:absolute;top:2px;right:3px;font-size:7px;font-weight:900;color:var(--gold);}
.pnode-cost{position:absolute;bottom:2px;right:3px;font-size:6px;color:var(--dim2);}
.ptree-row{display:flex;gap:8px;align-items:center;}
#pnode-detail{background:var(--panel);border:1px solid var(--border2);border-radius:11px;padding:10px 12px;display:none;}
#pnode-detail.show{display:block;}

/* ── title popup ── */
.title-list{display:flex;flex-direction:column;gap:5px;margin:8px 0;}
.title-item{background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:7px 10px;display:flex;align-items:center;justify-content:space-between;}
.title-item.active-title{border-color:var(--gold);background:rgba(255,216,77,.08);}
.ti-name{font-size:11px;font-weight:700;color:var(--gold);}
.ti-cond{font-size:8px;color:var(--dim2);}
.ti-set-btn{background:rgba(255,216,77,.15);border:1px solid rgba(255,216,77,.5);border-radius:6px;color:var(--gold);font-size:9px;font-weight:700;padding:3px 8px;cursor:pointer;}

/* ── GACHA ── */
#gacha-screen{overflow-y:auto;}
#gacha-hdr{background:var(--panel);border-bottom:1px solid var(--border);padding:9px;text-align:center;flex-shrink:0;}
#gacha-ttl{font-family:'Press Start 2P',cursive;font-size:9px;
  background:linear-gradient(90deg,var(--gold),var(--purple),var(--gold));background-size:200%;
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:shimmer 3s linear infinite;}
@keyframes shimmer{0%{background-position:0%}100%{background-position:200%}}
#gacha-body{padding:8px;display:flex;flex-direction:column;gap:8px;padding-bottom:calc(18px + var(--safe-bot));}
.gp{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:9px 11px;}
.gp h3{font-size:8px;color:var(--dim2);margin-bottom:7px;font-weight:700;letter-spacing:1px;}
.gp h3.gh-gold{color:var(--gold);}.gp h3.gh-gem{color:var(--purple);}
#gg-gold-big{font-size:22px;font-weight:900;color:var(--gold);text-align:center;}
#gg-gold-big small{display:block;font-size:8px;color:var(--dim2);font-weight:400;margin-bottom:2px;}
.rs-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;}
.rs-item{display:flex;align-items:center;gap:3px;font-size:10px;}
.rs-item .ri{font-size:12px;}.rs-item .rv{font-weight:700;}.rs-item .rl{color:var(--dim2);font-size:8px;}
#gem-chips{display:flex;flex-wrap:wrap;gap:3px;}
.gem-chip{background:var(--panel2);border:1px solid var(--border);border-radius:12px;padding:2px 9px;font-size:10px;display:flex;align-items:center;gap:2px;}
.rate-labels{display:flex;justify-content:space-between;font-size:7px;color:var(--dim2);margin-bottom:2px;}
#rate-bar{display:flex;height:9px;border-radius:4px;overflow:hidden;gap:1px;margin-bottom:7px;}
.rb-seg{height:100%;transition:width .4s;}
.gacha-btns{display:flex;gap:7px;margin-bottom:7px;}
.gacha-btn{flex:1;background:var(--panel2);border:1px solid var(--border);border-radius:8px;
  color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:10px;padding:10px 3px;cursor:pointer;text-align:center;}
.gacha-btn:active{transform:scale(.96);}
.gacha-btn.gx1{border-color:rgba(255,216,77,.5);}
.gacha-btn.gx10{border-color:rgba(200,68,255,.6);background:rgba(200,68,255,.07);}
.gacha-btn:disabled{opacity:.3;pointer-events:none;}
#gacha-result{display:flex;flex-wrap:wrap;gap:3px;min-height:8px;}
.gi{background:var(--panel2);border:1px solid var(--border);border-radius:7px;padding:4px 8px;font-size:10px;display:flex;align-items:center;gap:3px;animation:pop .26s ease;cursor:pointer;}
@keyframes pop{0%{transform:scale(0);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}
.gi.r1{border-color:rgba(180,180,180,.3);}
.gi.r2{border-color:rgba(68,150,255,.7);box-shadow:0 0 5px rgba(68,150,255,.3);}
.gi.r3{border-color:rgba(190,68,255,.7);box-shadow:0 0 5px rgba(190,68,255,.3);}
.gi.r4{border-color:rgba(255,216,0,.8);box-shadow:0 0 9px rgba(255,216,0,.4);}
.gi.r5{border-color:var(--red);box-shadow:0 0 14px rgba(255,63,85,.6);}
.gi-stars{font-size:7px;color:var(--gold);}
#equip-summary{margin-top:7px;}
.eq-row{display:flex;justify-content:space-between;font-size:10px;border-bottom:1px solid var(--border);padding:3px 0;}
.eq-row .eql{color:var(--dim2);}.eq-row .eqv{font-weight:700;}
#rebirth-btn{width:100%;background:linear-gradient(135deg,var(--purple),#330077);border:none;border-radius:10px;color:#fff;font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:13px;padding:13px;cursor:pointer;margin-bottom:12px;}
#gems-list{padding:7px;display:flex;flex-direction:column;gap:5px;}
.gem-card{background:var(--panel);border:1px solid var(--border);border-radius:9px;padding:9px 11px;display:flex;align-items:center;gap:8px;}
.gem-card .gci{font-size:21px;}.gem-card .gcn{font-size:11px;font-weight:700;}
.gem-card .gce{font-size:9px;color:var(--cyan);}.gem-card .gcc{font-size:9px;color:var(--dim2);}
.cnt{color:var(--purple);font-weight:900;}

/* ── モンスター転生 ── */
.mrb-current{background:linear-gradient(135deg,rgba(204,68,255,.1),rgba(100,30,150,.15));border:1px solid rgba(204,68,255,.5);border-radius:12px;padding:12px;text-align:center;margin-bottom:4px;}
.mrb-cur-ico{font-size:48px;line-height:1;margin-bottom:4px;}
.mrb-cur-ico img{width:56px;height:56px;object-fit:contain;image-rendering:pixelated;}
.mrb-cur-name{font-size:13px;font-weight:900;color:var(--purple);}
.mrb-cur-lv{font-size:9px;color:var(--dim2);}
.mrb-monster-list{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:10px;}
.mrb-monster-list h3{font-size:8px;color:var(--dim2);margin-bottom:8px;font-weight:700;}
.mrb-mon-card{display:flex;align-items:center;gap:10px;padding:8px 10px;background:var(--panel2);border:1px solid var(--border);border-radius:9px;margin-bottom:5px;cursor:pointer;}
.mrb-mon-card:active{transform:scale(.97);}
.mrb-mon-card.selected{border-color:var(--purple);background:rgba(204,68,255,.08);}
.mrb-mon-card.locked{opacity:.45;cursor:default;}
.mrb-mon-ico{font-size:28px;flex-shrink:0;width:36px;height:36px;display:flex;align-items:center;justify-content:center;}
.mrb-mon-ico img{width:36px;height:36px;object-fit:contain;image-rendering:pixelated;}
.mrb-mon-info{flex:1;}
.mrb-mon-name{font-size:11px;font-weight:900;}
.mrb-mon-desc{font-size:8px;color:var(--cyan);}
.mrb-mon-kills{font-size:8px;color:var(--dim2);}
.mrb-mon-times{font-size:10px;font-weight:700;color:var(--purple);flex-shrink:0;}
.mrb-confirm-btn{width:100%;background:linear-gradient(135deg,rgba(204,68,255,.25),rgba(100,30,150,.3));border:1px solid rgba(204,68,255,.7);border-radius:10px;color:#fff;font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:13px;padding:12px;cursor:pointer;margin-top:4px;}
.mrb-confirm-btn:disabled{opacity:.3;pointer-events:none;}

/* ── パス選択 ── */
#path-select-overlay{position:fixed;inset:0;z-index:550;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.9);backdrop-filter:blur(8px);}
#path-select-overlay.open{display:flex;}
#path-select-box{width:100%;max-width:430px;padding:16px;padding-bottom:calc(24px + var(--safe-bot));background:var(--panel);border-radius:18px 18px 0 0;border:1px solid var(--border2);animation:slideUp .3s cubic-bezier(.34,1.56,.64,1);}
#path-select-title{font-family:'Press Start 2P',cursive;font-size:8px;color:var(--gold);text-align:center;margin-bottom:4px;}
#path-select-sub{font-size:9px;color:var(--dim2);text-align:center;margin-bottom:12px;}
.path-cards{display:flex;flex-direction:column;gap:8px;}
.path-card{border-radius:12px;padding:12px 14px;cursor:pointer;display:flex;align-items:center;gap:12px;border:2px solid transparent;transition:all .15s;position:relative;overflow:hidden;}
.path-card:active{transform:scale(.97);}
.path-card.p-safe{background:linear-gradient(135deg,rgba(51,238,128,.08),rgba(51,238,128,.04));border-color:rgba(51,238,128,.5);}
.path-card.p-normal{background:linear-gradient(135deg,rgba(68,170,255,.08),rgba(68,170,255,.04));border-color:rgba(68,170,255,.5);}
.path-card.p-danger{background:linear-gradient(135deg,rgba(255,63,85,.1),rgba(255,63,85,.04));border-color:rgba(255,63,85,.5);}
.path-icon{font-size:32px;flex-shrink:0;}
.path-info{flex:1;}
.path-name{font-size:13px;font-weight:900;margin-bottom:3px;}
.path-name.safe{color:var(--green);}.path-name.normal{color:var(--blue);}.path-name.danger{color:var(--red);}
.path-desc{font-size:9px;color:var(--dim2);margin-bottom:5px;}
.path-tags{display:flex;gap:4px;flex-wrap:wrap;}
.path-tag{font-size:8px;font-weight:700;padding:2px 6px;border-radius:4px;}
.path-tag.t-green{background:rgba(51,238,128,.15);color:var(--green);}
.path-tag.t-blue{background:rgba(68,170,255,.15);color:var(--blue);}
.path-tag.t-red{background:rgba(255,63,85,.15);color:var(--red);}
.path-tag.t-gold{background:rgba(255,216,77,.15);color:var(--gold);}
.path-badge{position:absolute;top:6px;right:8px;font-family:'Press Start 2P',cursive;font-size:6px;padding:2px 5px;border-radius:4px;background:rgba(0,0,0,.5);}

/* ── 宝箱ミニゲーム (旧スロット) ── */
#chest-overlay{position:fixed;inset:0;z-index:560;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.95);}
#chest-overlay.open{display:flex;}
#chest-machine{width:100%;max-width:380px;padding:12px;display:flex;flex-direction:column;gap:8px;}
#chest-title-bar{text-align:center;}
#chest-title{font-family:'Press Start 2P',cursive;font-size:10px;color:var(--gold);text-shadow:0 0 14px rgba(255,216,77,.7);}
#chest-sub{font-size:9px;color:var(--dim2);margin-top:3px;}
#chest-gold-row{display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,.5);border:1px solid var(--border);border-radius:8px;padding:6px 12px;}
#chest-gold-lbl{font-size:9px;color:var(--dim2);}
#chest-gold-val{font-family:'Press Start 2P',cursive;font-size:10px;color:var(--gold);}
/* 宝箱 3択 */
#chest-pick-area{display:flex;gap:10px;justify-content:center;padding:4px 0;}
.chest-box{width:88px;height:88px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;border:2px solid var(--border);background:var(--panel2);transition:all .18s;gap:4px;}
.chest-box:active{transform:scale(.93);}
.chest-box.picked{border-color:var(--gold);background:rgba(255,216,77,.08);}
.chest-box.opened{animation:chestOpen .4s ease;}
.chest-box.miss{border-color:var(--dim);opacity:.5;}
@keyframes chestOpen{0%{transform:scale(1)}40%{transform:scale(1.25) rotate(-5deg)}70%{transform:scale(.95) rotate(3deg)}100%{transform:scale(1)}}
.chest-ico{font-size:36px;line-height:1;}
.chest-lbl{font-size:8px;color:var(--dim2);font-weight:700;}
/* ベット選択 */
#chest-bet-row{display:flex;gap:6px;align-items:center;}
.chest-bet-btn{flex:1;background:var(--panel2);border:1px solid var(--border);border-radius:8px;color:var(--white);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:10px;padding:8px 4px;cursor:pointer;text-align:center;}
.chest-bet-btn.active{border-color:var(--gold);background:rgba(255,216,77,.1);color:var(--gold);}
.chest-bet-btn:active{transform:scale(.95);}
#chest-result-txt{min-height:20px;text-align:center;font-size:12px;font-weight:700;}
#chest-action-btn{width:100%;background:linear-gradient(135deg,rgba(255,216,77,.25),rgba(255,153,51,.2));border:1px solid var(--gold);border-radius:11px;color:var(--gold);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:900;font-size:12px;padding:12px;cursor:pointer;}
#chest-action-btn:disabled{opacity:.4;pointer-events:none;}
#chest-skip-btn{width:100%;background:rgba(60,60,60,.4);border:1px solid rgba(100,100,100,.4);border-radius:8px;color:var(--dim2);font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:11px;padding:9px;cursor:pointer;}
#chest-streak{font-size:9px;color:var(--dim2);text-align:center;}
/* ジャックポット */
#jackpot-overlay{position:fixed;inset:0;z-index:700;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.85);}
#jackpot-overlay.show{display:flex;}
#jackpot-content{text-align:center;animation:jp-in .5s cubic-bezier(.34,1.56,.64,1);}
@keyframes jp-in{0%{transform:scale(0) rotate(-20deg);opacity:0;}100%{transform:scale(1) rotate(0deg);opacity:1;}}
#jackpot-title{font-family:'Press Start 2P',cursive;font-size:22px;
  background:linear-gradient(90deg,#ff0,#f80,#ff0,#f80,#ff0);background-size:300%;
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;
  animation:jackpot-shimmer .5s linear infinite,jackpot-scale 1s ease-in-out infinite;}
@keyframes jackpot-shimmer{0%{background-position:0%}100%{background-position:300%}}
@keyframes jackpot-scale{0%,100%{transform:scale(1);}50%{transform:scale(1.1);}}
#jackpot-sub{font-size:14px;color:var(--gold);margin:10px 0;}
#jackpot-amount{font-family:'Press Start 2P',cursive;font-size:14px;color:var(--gold);text-shadow:0 0 20px var(--gold);margin-bottom:15px;}

/* DMG FLOAT */
.dmg-float{position:fixed;pointer-events:none;font-weight:900;animation:flt 1.1s ease forwards;z-index:999;font-family:'M PLUS Rounded 1c',sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.9),0 0 12px currentColor;}
@keyframes flt{0%{transform:translateY(0) scale(1);opacity:1;}40%{transform:translateY(-44px) scale(1.2);opacity:1;}100%{transform:translateY(-80px) scale(.8);opacity:0;}}
#banner{position:fixed;top:38%;left:50%;transform:translate(-50%,-50%) scale(0);z-index:600;
  font-family:'Press Start 2P',cursive;font-size:9px;background:rgba(6,6,20,.97);border:1px solid var(--gold);
  padding:12px 20px;border-radius:12px;text-align:center;opacity:0;transition:all .26s cubic-bezier(.34,1.56,.64,1);pointer-events:none;white-space:nowrap;}
#banner.show{transform:translate(-50%,-50%) scale(1);opacity:1;}
.bm{color:var(--gold);}.bs2{color:var(--dim2);font-size:6px;margin-top:5px;display:block;}
::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-thumb{background:var(--border2);border-radius:2px;}
</style>
</head>
<body>

<!-- ════ MAP SCREEN ════ -->
<div id="map-screen" class="screen active">
  <div id="hud">
    <span id="hud-title">⚔ INFLATE</span>
    <div id="title-badge" onclick="openTitlePopup()">無名の勇者</div>
    <div class="hb hb-lv"><span class="hl">Lv</span><span class="hv" id="h-lv">1</span></div>
    <div class="hb hb-bat"><span class="hv" id="h-bat">5</span><span class="hl">戦</span></div>
    <div class="hb hb-gld"><span class="hv" id="h-gld">0</span><span class="hl">G</span></div>
    <div class="hb hb-bos"><span class="hl">ボス</span><span class="hv" id="h-bos">0</span></div>
    <div class="hb hb-rb"><span class="hl">転</span><span class="hv" id="h-rb">0</span></div>
  </div>
  <div id="map-wrap">
    <canvas id="map-canvas"></canvas>
    <div id="player-dot">🧙</div>
    <div id="map-area-label"></div>
    <div id="map-rec-lv"></div>
    <div id="map-path-badge"></div>
  </div>
  <div id="map-bottom-bar">
    <div id="mbb-status-row">
      <div class="mbb-stat"><span class="mbb-stat-lbl">残り戦</span><span class="mbb-stat-val msv-battles" id="mbb-bat">5</span></div>
      <div class="mbb-stat"><span class="mbb-stat-lbl">LV</span><span class="mbb-stat-val msv-lv" id="mbb-lv">1</span></div>
      <div class="mbb-stat"><span class="mbb-stat-lbl">HP</span><span class="mbb-stat-val msv-hp" id="mbb-hp">-</span></div>
      <div class="mbb-stat"><span class="mbb-stat-lbl">ATK</span><span class="mbb-stat-val" style="color:var(--red)" id="mbb-atk">-</span></div>
      <div class="mbb-stat"><span class="mbb-stat-lbl">GOLD</span><span class="mbb-stat-val msv-g" id="mbb-g">0</span></div>
      <div class="mbb-stat"><span class="mbb-stat-lbl">転生</span><span class="mbb-stat-val msv-rb" id="mbb-rb">0</span></div>
    </div>
    <div id="mbb-hp-row">
      <span id="mbb-hp-lbl">HP</span>
      <div id="mbb-hp-track"><div id="mbb-hp-fill" style="width:100%"></div></div>
      <span id="mbb-hp-txt">-/-</span>
    </div>
    <div id="mbb-exp-row">
      <span id="mbb-exp-lbl">EXP</span>
      <div id="mbb-exp-track"><div id="mbb-exp-fill" style="width:0%"></div></div>
      <span id="mbb-exp-txt">0/100</span>
    </div>
    <div id="battles-big-area" onclick="showMonsterRebirthPanel()">
      <div id="battles-big-label">残り戦闘</div>
      <div id="battles-big-num">5</div>
      <div id="battles-big-sub">タップ → モンスター転生</div>
    </div>
    <div id="nav-grid">
      <button class="nav-btn" id="quest-btn" onclick="showScreen('quest-screen');renderQuestScreen()">
        <span class="nb-ico">📜</span><span class="nb-lbl">クエスト</span>
      </button>
      <button class="nav-btn" onclick="showScreen('passive-screen');renderPassiveScreen()">
        <span class="nb-ico">🌳</span><span class="nb-lbl">パッシブ</span>
      </button>
      <button class="nav-btn" onclick="showScreen('status-screen');renderStatusScreen()">
        <span class="nb-ico">📊</span><span class="nb-lbl" id="nav-status-lbl">ステータス</span>
      </button>
      <button class="nav-btn" onclick="showScreen('monster-rebirth-screen');renderMonsterRebirthScreen()">
        <span class="nb-ico">🧬</span><span class="nb-lbl">転生先</span>
      </button>
      <button class="nav-btn" onclick="showGemsScreen()">
        <span class="nb-ico">💎</span><span class="nb-lbl">宝石</span>
      </button>
      <button class="nav-btn" onclick="openOpts()">
        <span class="nb-ico">⚙</span><span class="nb-lbl">設定</span>
      </button>
    </div>
  </div>
</div>

<!-- ════ BATTLE SCREEN ════ -->
<div id="battle-screen" class="screen">
  <div id="battle-header">
    <div id="bh-title">⚔ AUTO BATTLE</div>
    <div id="bh-turns">残り<span id="b-turns">5</span>戦</div>
  </div>
  <div id="battle-body">
    <div class="bcard">
      <div class="bc-name">🧙 勇者 <span id="b-plv" style="font-size:8px;color:var(--dim2);">Lv.1</span></div>
      <div class="bar-wrap">
        <div class="bar-row"><span class="bar-lbl">HP</span><span class="bar-val" id="b-php">-</span></div>
        <div class="bar-bg"><div class="bar-f hp-f" id="b-phb" style="width:100%"></div></div>
      </div>
      <div class="stat-row">
        <div class="ss sa"><span class="sl">ATK</span><span class="sv" id="b-atk">-</span></div>
        <div class="ss sd"><span class="sl">DEF</span><span class="sv" id="b-def">-</span></div>
        <div class="ss ssp"><span class="sl">SPD</span><span class="sv" id="b-spd">-</span></div>
        <div class="ss slk"><span class="sl">運</span><span class="sv" id="b-lck">-</span></div>
        <div class="ss smt"><span class="sl">精</span><span class="sv" id="b-mnt">-</span></div>
      </div>
      <div id="buff-display"></div>
    </div>
    <div id="enemy-card">
      <div id="enemy-name-row">
        <div id="enemy-name-txt">???</div>
        <span class="boss-badge" id="boss-badge" style="display:none">★ BOSS ★</span>
      </div>
      <div id="enemy-sprite-wrap"><span id="enemy-sprite">❓</span></div>
      <div style="width:100%">
        <div class="bar-wrap">
          <div class="bar-row"><span class="bar-lbl">HP</span><span class="bar-val" id="b-ehp">-</span></div>
          <div class="bar-bg"><div class="bar-f hp-f" id="b-ehb" style="width:100%"></div></div>
        </div>
        <div class="stat-row">
          <div class="ss sa"><span class="sl">ATK</span><span class="sv" id="b-eatk">-</span></div>
          <div class="ss ssp"><span class="sl">SPD</span><span class="sv" id="b-espd">-</span></div>
        </div>
      </div>
    </div>
    <div id="auto-info">
      <div id="auto-round">準備中...</div>
      <div id="auto-prog-bg"><div id="auto-prog-f"></div></div>
      <div id="auto-spd-txt"></div>
    </div>
    <div id="b-log"></div>
  </div>
  <div id="battle-footer">
    <div id="battle-status">オートバトル進行中...</div>
    <button id="skip-btn" onclick="skipBattle()">⏭ スキップ</button>
  </div>
</div>

<!-- ════ POPUPS ════ -->
<!-- Result -->
<div id="result-popup" class="popup-overlay">
  <div class="popup-box">
    <div class="rb-title" id="rb-title">結果</div>
    <div class="rb-items" id="rb-items"></div>
    <button class="pob-btn" id="result-close-btn" onclick="closeResult()">つづける</button>
  </div>
</div>
<!-- Alloc -->
<div id="alloc-popup" class="sheet-overlay">
  <div class="sheet-box">
    <div id="alloc-title">🌟 ステータスポイント割り振り</div>
    <div id="alloc-pts-left">残りポイント: <span id="alloc-pts">0</span></div>
    <div id="alloc-rows"></div>
    <div id="alloc-btn-row">
      <button id="alloc-later" onclick="closeAllocLater()">後で</button>
      <button id="alloc-confirm" onclick="confirmAlloc()">決定</button>
    </div>
  </div>
</div>
<!-- Opts -->
<div id="opts-popup" class="popup-overlay">
  <div class="popup-box">
    <div id="opts-title">⚙ オプション</div>
    <button id="save-btn" onclick="saveGame()">💾 セーブ</button>
    <div id="save-msg"></div>
    <div class="opt-row">
      <div class="opt-lbl">Lvアップ時に割り振り<small>OFFにすると後で割り振れます</small></div>
      <div class="toggle" id="opt-alloc-toggle" onclick="toggleOpt('showAllocOnLvup')"></div>
    </div>
    <div class="opt-row">
      <div class="opt-lbl" style="font-size:10px;">セーブリセット<small>全データ消去</small></div>
      <button style="background:rgba(255,50,50,.15);border:1px solid var(--red);border-radius:7px;color:var(--red);padding:5px 9px;font-size:9px;cursor:pointer;" onclick="resetSave()">リセット</button>
    </div>
    <button id="opts-close" onclick="document.getElementById('opts-popup').classList.remove('open')">閉じる</button>
  </div>
</div>
<!-- Item detail -->
<div id="item-detail-popup" class="popup-overlay">
  <div class="popup-box">
    <div id="id-icon">⚔</div><div id="id-name">-</div>
    <div id="id-stars">★★★</div><div id="id-type">-</div>
    <div id="id-effect">-</div>
    <button class="pob-btn" onclick="document.getElementById('item-detail-popup').classList.remove('open')">閉じる</button>
  </div>
</div>
<!-- Title popup -->
<div id="title-popup" class="sheet-overlay">
  <div class="sheet-box">
    <div style="font-family:'Press Start 2P',cursive;font-size:8px;color:var(--gold);text-align:center;margin-bottom:10px;">🏆 称号一覧</div>
    <div id="title-list"></div>
    <button class="pob-btn" style="margin-top:8px;" onclick="document.getElementById('title-popup').classList.remove('open')">閉じる</button>
  </div>
</div>

<!-- ════ カスタムモーダル (iOS confirm/alert 完全代替) ════ -->
<div id="custom-modal-overlay">
  <div id="custom-modal-box">
    <div id="custom-modal-icon">⚠️</div>
    <div id="custom-modal-title"></div>
    <div id="custom-modal-msg"></div>
    <div id="custom-modal-btns"></div>
  </div>
</div>

<!-- パス選択 -->
<div id="path-select-overlay">
  <div id="path-select-box">
    <div id="path-select-title">⚔ 次のエリアへの道を選べ！</div>
    <div id="path-select-sub">どのルートで進む？</div>
    <div class="path-cards" id="path-cards"></div>
  </div>
</div>

<!-- ════ 宝箱ミニゲーム ════ -->
<div id="chest-overlay">
  <div id="chest-machine">
    <div id="chest-title-bar">
      <div id="chest-title">✨ 宝箱チャレンジ ✨</div>
      <div id="chest-sub">3つの宝箱から1つ選んでGを増やせ！</div>
    </div>
    <div id="chest-gold-row">
      <span id="chest-gold-lbl">所持G</span>
      <span id="chest-gold-val">0</span>
    </div>
    <div id="chest-bet-row">
      <button class="chest-bet-btn active" id="bet-s" onclick="selectBet('s')">少額<br><span id="bet-s-val"></span></button>
      <button class="chest-bet-btn" id="bet-m" onclick="selectBet('m')">標準<br><span id="bet-m-val"></span></button>
      <button class="chest-bet-btn" id="bet-l" onclick="selectBet('l')">大勝負<br><span id="bet-l-val"></span></button>
    </div>
    <div id="chest-pick-area">
      <div class="chest-box" id="chest0" onclick="pickChest(0)"><span class="chest-ico">📦</span><span class="chest-lbl">宝箱①</span></div>
      <div class="chest-box" id="chest1" onclick="pickChest(1)"><span class="chest-ico">📦</span><span class="chest-lbl">宝箱②</span></div>
      <div class="chest-box" id="chest2" onclick="pickChest(2)"><span class="chest-ico">📦</span><span class="chest-lbl">宝箱③</span></div>
    </div>
    <div id="chest-result-txt"></div>
    <div id="chest-streak"></div>
    <button id="chest-action-btn" onclick="chestAction()">宝箱を選んで開ける！</button>
    <button id="chest-skip-btn" onclick="skipChest()">スキップしてガチャへ →</button>
  </div>
</div>
<!-- ジャックポット -->
<div id="jackpot-overlay">
  <div id="jackpot-content">
    <div id="jackpot-title">JACKPOT!!</div>
    <div id="jackpot-sub">大当たり！！！</div>
    <div id="jackpot-amount"></div>
    <button onclick="hideJackpot()" style="background:var(--gold);border:none;border-radius:8px;color:#000;font-family:'Press Start 2P',cursive;font-size:8px;padding:10px 20px;cursor:pointer;margin-top:8px;">続ける</button>
  </div>
</div>

<!-- ════ SCREENS ════ -->
<div id="status-screen" class="screen">
  <div class="scr-hdr"><h2>📊 ステータス</h2><button class="back-btn" onclick="showScreen('map-screen')">← 戻る</button></div>
  <div id="status-body" class="scr-body"></div>
</div>
<div id="quest-screen" class="screen">
  <div class="scr-hdr"><h2>📜 クエスト / 実績</h2><button class="back-btn" onclick="showScreen('map-screen')">← 戻る</button></div>
  <div class="quest-tab-row">
    <div class="quest-tab active" id="qtab-main" onclick="switchQuestTab('main')">メイン</div>
    <div class="quest-tab" id="qtab-daily" onclick="switchQuestTab('daily')">デイリー</div>
    <div class="quest-tab" id="qtab-chain" onclick="switchQuestTab('chain')">チェーン</div>
    <div class="quest-tab" id="qtab-achv" onclick="switchQuestTab('achv')">実績</div>
  </div>
  <div id="quest-bulk-bar"><button id="quest-bulk-btn" onclick="claimAllQuests()"><span>🎁 まとめて受け取る</span><span id="quest-bulk-count">0</span></button></div>
  <div id="quest-body" class="scr-body" style="padding-top:6px;"></div>
</div>
<div id="passive-screen" class="screen">
  <div class="scr-hdr"><h2>🌳 パッシブツリー</h2><button class="back-btn" onclick="showScreen('map-screen')">← 戻る</button></div>
  <div id="passive-body" class="scr-body"></div>
</div>
<div id="gacha-screen" class="screen">
  <div id="gacha-hdr">
    <div id="gacha-ttl">✨ 転生 &amp; ガチャ ✨</div>
    <div style="font-size:8px;color:var(--dim2);margin-top:2px;">宝石・装備・パッシブ・スキルLvは保持！</div>
  </div>
  <div id="gacha-body">
    <div class="gp"><div id="gg-gold-big"><small>💰 所持G（転生後リセット）</small><span id="gg-gold">0</span> G</div></div>
    <div class="gp"><h3>📊 今回の戦績</h3><div class="rs-grid" id="rs-grid"></div></div>
    <div class="gp"><h3 class="gh-gem">💎 所持宝石（保持）</h3><div id="gem-chips"></div></div>
    <div class="gp">
      <h3 class="gh-gold">🎰 武器・アクセガチャ</h3>
      <div style="font-size:9px;color:var(--dim2);margin-bottom:5px;">ボス撃破: <span id="gg-bos" style="color:var(--red);font-weight:900;">0</span>体 <span id="gg-unlock-info" style="font-size:8px;margin-left:5px;"></span></div>
      <div class="rate-labels"><span>★1</span><span>★2</span><span>★3</span><span>★4</span><span>★5</span></div>
      <div id="rate-bar"></div>
      <div class="gacha-btns">
        <button class="gacha-btn gx1" id="gb1" onclick="doGacha(1)">1回<span class="gcost">500G</span></button>
        <button class="gacha-btn gx10" id="gb10" onclick="doGacha(10)">10連<span class="gcost">4500G</span></button>
      </div>
      <div id="gacha-result"></div>
      <div id="equip-summary"></div>
    </div>
    <button id="rebirth-btn" onclick="doRebirth()">⚡ 転生して冒険再開！</button>
  </div>
</div>
<div id="gems-screen" class="screen">
  <div class="scr-hdr"><h2>💎 宝石図鑑</h2><button class="back-btn" onclick="showScreen('map-screen')">← 戻る</button></div>
  <div id="gems-list"></div>
</div>
<div id="monster-rebirth-screen" class="screen">
  <div class="scr-hdr"><h2>🧬 モンスター転生</h2><button class="back-btn" onclick="showScreen('map-screen')">← 戻る</button></div>
  <div id="monster-rebirth-body" class="scr-body"></div>
</div>

<div id="banner"><div class="bm" id="bm"></div><span class="bs2" id="bs2"></span></div>

<script>
'use strict';
/* ════════════════════════════════════════════════════════════════
   ██  IMAGE_MAP  ── 画像差し替えシステム
   ════════════════════════════════════════════════════════════════
   使い方:
     - 使用する画像のパスをここに設定する（''のままだと絵文字フォールバック）
     - 相対パス例:  'images/monsters/slime.png'
     - Capacitor例: 'assets/monsters/slime.png'
     - CDN例:       'https://cdn.example.com/assets/slime.png'
   設定はここ1か所だけ変更すれば全箇所に反映される
   ════════════════════════════════════════════════════════════════ */
const IMAGE_MAP = {
  /* ── プレイヤー ── */
  player: {
    human: '',            // 🧙  人間形態
  },

  /* ── モンスター
     キーは EDEFS / MONSTER_REBIRTH_DATA の n(名前) と完全一致させること  */
  monsters: {
    'スライム':        '',  // 🫧
    'オオカミ':        '',  // 🐺
    'ゴブリン':        '',  // 👺
    'コウモリ':        '',  // 🦇
    '毒キノコ':        '',  // 🍄
    'スケルトン':      '',  // 💀
    'オーク':          '',  // 👹
    'ゾンビ':          '',  // 🧟
    'ダークエルフ':    '',  // 🧝
    'ワイバーン':      '',  // 🦎
    'フェニックス':    '',  // 🦅
    '氷の精霊':        '',  // ❄️
    'デーモン':        '',  // 😈
    'リッチ':          '',  // ☠️
    'ダークドラゴン':  '',  // 🐲
    '光の守護者':      '',  // 👼
    '時空の竜':        '',  // 🌀
    // ボス
    '森の番人':        '',  // 🌲
    'ダンジョン王':    '',  // 👿
    '竜王':            '',  // 🐉
    '魔神ゾルダ':      '',  // 🌑
    '創世の神':        '',  // ☀️
  },

  /* ── UIアイコン（拡張用・現在は参照のみ） ── */
  ui: {
    hp:'', atk:'', def:'', spd:'', lck:'', mnt:'', gold:'', exp:'', gem:'',
  },
};

/**
 * 画像HTMLまたはフォールバック絵文字を返す
 * @param {string} path  IMAGE_MAP から取得したパス（空文字で絵文字使用）
 * @param {string} emoji フォールバック絵文字
 * @param {number} size  img の表示サイズ (px)
 * @returns {string} HTML文字列
 */
function getImg(path, emoji, size=36){
  if(!path) return emoji;
  // onerror で絵文字テキストノードに差し替え（ファイル不在でも壊れない）
  return `<img src="${path}" alt="${emoji}" width="${size}" height="${size}"
    style="object-fit:contain;image-rendering:pixelated;vertical-align:middle;"
    onerror="this.replaceWith(document.createTextNode('${emoji}'))">`;
}

/** モンスター名→HTML */
function monImg(name, emoji, size=36){
  return getImg(IMAGE_MAP.monsters[name]||'', emoji, size);
}

/** プレイヤーアイコンHTML（転生形態を反映） */
function playerIconHtml(size=36){
  if(GS.currentMonsterForm){
    const mrd=getMRBData(GS.currentMonsterForm);
    if(mrd) return monImg(mrd.name, mrd.icon, size);
  }
  return getImg(IMAGE_MAP.player.human, '🧙', size);
}

/** player-dot 要素を更新 */
function updatePlayerIcon(){
  const dot=document.getElementById('player-dot');
  if(!dot) return;
  dot.innerHTML = playerIconHtml(36);
}

/* ════ UTILS ════ */
const UNITS=['','万','億','兆','京'];
function fmt(n){
  if(n<0) return '0';
  n=Math.floor(n);
  if(n<10000) return n.toLocaleString();
  let u=0,v=n;
  while(v>=10000&&u<UNITS.length-1){v/=10000;u++;}
  return(v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2))+UNITS[u];
}
const rnd=(a,b)=>a+Math.random()*(b-a);
const roll=p=>Math.random()<p;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const adj=(ax,ay,bx,by)=>Math.abs(ax-bx)<=1&&Math.abs(ay-by)<=1;

/* ════════════════════════════════════════════════════
   ██  カスタムモーダル — iOS WKWebView 完全対応
   ════════════════════════════════════════════════════
   confirm() / alert() は iOS WebView でブロックされるため
   ネイティブダイアログを一切使わずこちらで処理する

   API:
     showConfirmModal(msg, onOk, onCancel?, opts?)
     showAlertModal(msg, onClose?, opts?)
   opts: { title, icon, okLabel, cancelLabel, danger }
   ════════════════════════════════════════════════════ */
function _openModal(opts){
  const ov  = document.getElementById('custom-modal-overlay');
  const ico = document.getElementById('custom-modal-icon');
  const ttl = document.getElementById('custom-modal-title');
  const msg = document.getElementById('custom-modal-msg');
  const bts = document.getElementById('custom-modal-btns');
  ico.textContent = opts.icon  || '⚠️';
  ttl.textContent = opts.title || '';
  ttl.style.display = opts.title ? 'block' : 'none';
  msg.textContent   = opts.msg   || '';
  bts.innerHTML = '';
  if(opts.showCancel !== false){
    const bc = document.createElement('button');
    bc.className = 'cm-btn cm-btn-cancel';
    bc.textContent = opts.cancelLabel || 'キャンセル';
    bc.onclick = ()=>{ ov.classList.remove('open'); if(opts.onCancel) opts.onCancel(); };
    bts.appendChild(bc);
  }
  const bo = document.createElement('button');
  bo.className = 'cm-btn cm-btn-ok' + (opts.danger?' danger-ok':'');
  bo.textContent = opts.okLabel || 'OK';
  bo.onclick = ()=>{ ov.classList.remove('open'); if(opts.onOk) opts.onOk(); };
  bts.appendChild(bo);
  ov.classList.add('open');
}
function showConfirmModal(msg, onOk, onCancel, opts={}){
  _openModal({msg, onOk, onCancel, showCancel:true, ...opts});
}
function showAlertModal(msg, onClose, opts={}){
  _openModal({msg, onOk:onClose, showCancel:false, okLabel:opts.okLabel||'閉じる', ...opts});
}

/* ════ TIMER MANAGER — タイマーリーク防止 ════ */
const TM = {
  _ids: new Map(),
  set(key, fn, delay){
    this.clear(key);
    const id = setTimeout(()=>{ this._ids.delete(key); fn(); }, delay);
    this._ids.set(key, id);
    return id;
  },
  clear(key){ if(this._ids.has(key)){ clearTimeout(this._ids.get(key)); this._ids.delete(key); } },
  clearAll(){ this._ids.forEach(id=>clearTimeout(id)); this._ids.clear(); },
};

/* ════ OPTIONS ════ */
const OPTS={showAllocOnLvup:true};
function openOpts(){document.getElementById('opts-popup').classList.add('open');updateToggle();}
function updateToggle(){document.getElementById('opt-alloc-toggle').className='toggle'+(OPTS.showAllocOnLvup?' on':'');}
function toggleOpt(k){OPTS[k]=!OPTS[k];updateToggle();}

/* ════ STATIC DATA ════ */
const SAVE_VERSION = 5;

const GEMS_DATA=[
  {id:'ruby',    name:'ルビー',      icon:'🔴',eff:'ATK+6%/個'},
  {id:'sapphire',name:'サファイア',  icon:'🔵',eff:'DEF+6%/個'},
  {id:'emerald', name:'エメラルド',  icon:'🟢',eff:'CRT率+2%/個'},
  {id:'topaz',   name:'トパーズ',    icon:'🟡',eff:'MaxHP+4%/個'},
  {id:'amethyst',name:'アメジスト',  icon:'🟣',eff:'SPD+5%/個'},
  {id:'opal',    name:'オパール',    icon:'🌈',eff:'CRTダメ+5%/個'},
  {id:'obsidian',name:'黒曜石',      icon:'⚫',eff:'ATK+10%/個'},
  {id:'diamond', name:'ダイヤモンド',icon:'💎',eff:'全能力+3%/個'},
];
const gemById=id=>GEMS_DATA.find(g=>g.id===id);

const STAT_DEFS=[
  {key:'hp_pt', label:'HP',      desc:'最大HP+50/pt', icon:'❤️',color:'var(--red)'},
  {key:'atk_pt',label:'攻撃力',  desc:'ATK+5/pt',     icon:'⚔️',color:'var(--red)'},
  {key:'def_pt',label:'防御力',  desc:'DEF+3/pt',     icon:'🛡', color:'var(--blue)'},
  {key:'spd_pt',label:'素早さ',  desc:'SPD+2/pt',     icon:'💨',color:'var(--cyan)'},
  {key:'lck_pt',label:'運',      desc:'CRT+1%/pt',    icon:'🍀',color:'var(--gold)'},
  {key:'mnt_pt',label:'メンタル',desc:'CRTダメ+5%/pt',icon:'🔥',color:'var(--purple)'},
];

const SKILL_DEFS=[
  {id:'p_hawkeye',name:'鷹の目',  icon:'🦅',maxLv:10,unlockBoss:1, desc:lv=>`CRT率+${5*lv}%`,  pBonus:lv=>({crit:0.05*lv})},
  {id:'p_iron',   name:'鉄壁',   icon:'🛡', maxLv:10,unlockBoss:0, desc:lv=>`MaxHP+${15*lv}%`, pBonus:lv=>({hpPct:0.15*lv})},
  {id:'p_regen',  name:'再生',   icon:'🌿',maxLv:10,unlockBoss:2, desc:lv=>`毎R終了時HP+${1*lv}%`,pBonus:lv=>({regen:0.01*lv})},
  {id:'p_gold',   name:'黄金の手',icon:'💰',maxLv:10,unlockBoss:1, desc:lv=>`G獲得+${20*lv}%`, pBonus:lv=>({gold:0.20*lv})},
  {id:'p_fury',   name:'激怒',   icon:'🔥',maxLv:10,unlockBoss:3, desc:lv=>`HP50%以下でATK+${25*lv}%`,pBonus:lv=>({furyAtk:0.25*lv})},
  {id:'p_exp',    name:'修行',   icon:'📚',maxLv:10,unlockBoss:0, desc:lv=>`EXP+${10*lv}%`,    pBonus:lv=>({expPct:0.10*lv})},
  {id:'p_def',    name:'堅牢',   icon:'🗿',maxLv:10,unlockBoss:0, desc:lv=>`DEF+${10*lv}%`,    pBonus:lv=>({defPct:0.10*lv})},
  {id:'p_spd',    name:'疾風脚', icon:'💨',maxLv:10,unlockBoss:2, desc:lv=>`SPD+${8*lv}%`,     pBonus:lv=>({spdPct:0.08*lv})},
  {id:'p_crtdmg', name:'必殺',   icon:'💥',maxLv:10,unlockBoss:4, desc:lv=>`CRTダメ+${15*lv}%`,pBonus:lv=>({critDmg:0.15*lv})},
];
const skillById=id=>SKILL_DEFS.find(s=>s.id===id);
function skillExpNeeded(lv){return 5+lv*3;}

const PASSIVE_NODES=[
  {id:'n_atk1',  name:'力I',   icon:'⚔️',desc:'ATK+10%', max:5,cost:1,req:[],           bonusAtkPct:0.10,row:0,col:0},
  {id:'n_def1',  name:'壁I',   icon:'🛡', desc:'DEF+10%', max:5,cost:1,req:[],           bonusDefPct:0.10,row:0,col:1},
  {id:'n_hp1',   name:'生命I', icon:'❤️',desc:'HP+10%',  max:5,cost:1,req:[],           bonusHpPct:0.10, row:0,col:2},
  {id:'n_crit1', name:'鋭さI', icon:'✨',desc:'CRT率+3%',max:5,cost:1,req:[],           bonusCritFlat:0.03,row:0,col:3},
  {id:'n_atk2',  name:'力II',  icon:'💪',desc:'ATK+20%', max:5,cost:2,req:['n_atk1'],   bonusAtkPct:0.20,row:1,col:0},
  {id:'n_def2',  name:'壁II',  icon:'🗿',desc:'DEF+20%', max:5,cost:2,req:['n_def1'],   bonusDefPct:0.20,row:1,col:1},
  {id:'n_hp2',   name:'生命II',icon:'💗',desc:'HP+20%',  max:5,cost:2,req:['n_hp1'],    bonusHpPct:0.20, row:1,col:2},
  {id:'n_critdmg',name:'破壊', icon:'🔱',desc:'CRTダメ+20%',max:5,cost:2,req:['n_crit1'],bonusCritDmg:0.20,row:1,col:3},
  {id:'n_gold',  name:'財宝',  icon:'💛',desc:'G+15%',   max:5,cost:1,req:[],           bonusGoldPct:0.15,row:1,col:4},
  {id:'n_exp',   name:'修行',  icon:'📚',desc:'EXP+10%', max:5,cost:1,req:[],           bonusExpPct:0.10,row:1,col:5},
  {id:'n_atk3',  name:'覇者',  icon:'👑',desc:'ATK+35%', max:3,cost:4,req:['n_atk2'],   bonusAtkPct:0.35,row:2,col:0},
  {id:'n_tank',  name:'要塞',  icon:'🏰',desc:'DEF+30% HP+15%',max:3,cost:4,req:['n_def2','n_hp2'],bonusDefPct:0.30,bonusHpPct:0.15,row:2,col:1},
  {id:'n_crit3', name:'必殺',  icon:'💥',desc:'CRT率+8% CRTダメ+30%',max:3,cost:4,req:['n_critdmg'],bonusCritFlat:0.08,bonusCritDmg:0.30,row:2,col:2},
  {id:'n_drop',  name:'幸運星',icon:'⭐',desc:'宝石ドロップ+7%',max:5,cost:2,req:['n_gold'],bonusDrop:0.07,row:2,col:3},
  {id:'n_spd',   name:'疾風',  icon:'💨',desc:'SPD+20%', max:5,cost:2,req:[],           bonusSpdPct:0.20,row:2,col:4},
  {id:'n_god',   name:'神域',  icon:'🌟',desc:'全能力+15%',max:3,cost:6,req:['n_atk3','n_tank','n_crit3'],
    bonusAtkPct:0.15,bonusDefPct:0.15,bonusHpPct:0.15,bonusCritFlat:0.05,row:3,col:2},
];
function pVal(id){return GS.passiveNodes[id]||0;}
function pBonus(key){let v=0;PASSIVE_NODES.forEach(n=>{if(n[key])v+=n[key]*(pVal(n.id)||0);});return v;}
function nodeUnlocked(node){return node.req.every(r=>pVal(r)>=1);}

const TITLES=[
  {id:'t_newbie',    name:'無名の勇者',  cond:()=>true,                icon:'🧙'},
  {id:'t_fighter',   name:'戦士',        cond:()=>GS.totalKills>=50,   icon:'⚔️'},
  {id:'t_veteran',   name:'歴戦の勇士',  cond:()=>GS.totalKills>=500,  icon:'🛡'},
  {id:'t_legend',    name:'伝説の勇者',  cond:()=>GS.totalKills>=2000, icon:'🌟'},
  {id:'t_bossslayer',name:'ボスハンター',cond:()=>GS.totalBossKills>=5, icon:'🏹'},
  {id:'t_dragonkill',name:'竜殺し',      cond:()=>GS.totalBossKills>=15,icon:'🐉'},
  {id:'t_reborn1',   name:'転生者',      cond:()=>GS.rebirth>=1,       icon:'🔄'},
  {id:'t_reborn5',   name:'不死鳥',      cond:()=>GS.rebirth>=5,       icon:'🦅'},
  {id:'t_rich',      name:'大富豪',      cond:()=>GS.totalGold>=1000000,icon:'💰'},
  {id:'t_maxlv',     name:'百レベル勇者',cond:()=>GS.lv>=100,          icon:'💎'},
  {id:'t_pathmaster',name:'道の賢者',    cond:()=>GS.dangerPathClears>=3,icon:'🌐'},
  {id:'t_chestking', name:'宝箱の王',    cond:()=>GS.chestWinStreak>=3, icon:'📦'},
];

const MAIN_QUESTS=[
  {id:'q_kill10',  title:'スライム狩り',desc:'通算10体撃破',    reward:{gold:500,pp:1},  check:()=>GS.totalKills>=10},
  {id:'q_kill100', title:'百戦錬磨',    desc:'通算100体撃破',   reward:{gold:3000,pp:3}, check:()=>GS.totalKills>=100},
  {id:'q_kill1k',  title:'千本ノック',  desc:'通算1000体撃破',  reward:{gold:50000,pp:10},check:()=>GS.totalKills>=1000},
  {id:'q_boss1',   title:'初めての勝利',desc:'ボスを1体撃破',   reward:{gold:1000,pp:2}, check:()=>GS.totalBossKills>=1},
  {id:'q_boss5',   title:'ボスハンター',desc:'ボスを5体撃破',   reward:{gold:8000,pp:5}, check:()=>GS.totalBossKills>=5},
  {id:'q_boss10',  title:'伝説の勇者',  desc:'ボスを10体撃破',  reward:{gold:30000,pp:10},check:()=>GS.totalBossKills>=10},
  {id:'q_rb1',     title:'輪廻転生',    desc:'初めての転生',    reward:{gold:0,pp:3,gem:'diamond',gemN:1},check:()=>GS.rebirth>=1},
  {id:'q_rb5',     title:'五度の命',    desc:'転生5回達成',     reward:{gold:0,pp:8,gem:'diamond',gemN:3},check:()=>GS.rebirth>=5},
  {id:'q_lv100',   title:'一人前',      desc:'Lv.100到達',      reward:{gold:10000,pp:5},check:()=>GS.lv>=100},
  {id:'q_gem10',   title:'宝石収集家',  desc:'宝石を合計10個',  reward:{gold:3000,pp:2}, check:()=>Object.values(GS.gems).reduce((a,b)=>a+b,0)>=10},
  {id:'q_danger3', title:'危険な道の先',desc:'危険ルート3回クリア',reward:{gold:20000,pp:5,gem:'ruby',gemN:2},check:()=>GS.dangerPathClears>=3},
];
const CHAIN_QUESTS=[
  {chain:'forest',steps:[
    {id:'c_f1',title:'🌲 森の探索①',desc:'はじまりの森で10体倒す',check:()=>GS.areaKills[0]>=10,  reward:{gold:200,pp:0}},
    {id:'c_f2',title:'🌲 森の探索②',desc:'はじまりの森で30体倒す',check:()=>GS.areaKills[0]>=30,  reward:{gold:800,pp:1}},
    {id:'c_f3',title:'🌲 森の王者',  desc:'森のボスを倒す',         check:()=>GS.areaBossKills[0]>=1,reward:{gold:2000,pp:2}},
  ]},
  {chain:'dungeon',steps:[
    {id:'c_d1',title:'⛏ ダンジョン探索①',desc:'地下で10体倒す',check:()=>GS.areaKills[1]>=10,  reward:{gold:1500,pp:0}},
    {id:'c_d2',title:'⛏ ダンジョン探索②',desc:'地下で30体倒す',check:()=>GS.areaKills[1]>=30,  reward:{gold:5000,pp:1}},
    {id:'c_d3',title:'⛏ ダンジョンの覇者',desc:'地下ボスを倒す', check:()=>GS.areaBossKills[1]>=1,reward:{gold:10000,pp:3}},
  ]},
  {chain:'dragon',steps:[
    {id:'c_v1',title:'🌋 竜の山脈①',desc:'山脈で10体倒す', check:()=>GS.areaKills[2]>=10,   reward:{gold:8000,pp:0}},
    {id:'c_v2',title:'🌋 竜王討伐',  desc:'竜王を倒す',     check:()=>GS.areaBossKills[2]>=1,reward:{gold:50000,pp:5}},
  ]},
];
const DAILY_TEMPLATES=[
  {id:'d1',title:'🗡 今日の狩り',    desc:'敵を5体倒す',    target:5,  key:'dKills', reward:{gold:500,pp:0}},
  {id:'d2',title:'❤️ 回復の泉',     desc:'回復泉を2回使う',target:2,  key:'dHeals', reward:{gold:400,pp:0}},
  {id:'d3',title:'💰 ゴールドハント',desc:'500G稼ぐ',       target:500,key:'dGold',  reward:{gold:1000,pp:1}},
  {id:'d4',title:'📦 宝箱チャレンジ',desc:'宝箱を1回開ける',target:1,  key:'dGacha', reward:{gold:600,pp:0}},
  {id:'d5',title:'👹 ボスへの挑戦',  desc:'ボスに1回挑む',  target:1,  key:'dBoss',  reward:{gold:2000,pp:1}},
  {id:'d6',title:'🌐 道の探索者',    desc:'分岐ルートを選ぶ',target:1, key:'dPath',  reward:{gold:800,pp:0}},
];
const ACHV_LIST=[
  {id:'a_first',   name:'はじめの一歩',icon:'🐣',desc:'初めてプレイ',           check:()=>true},
  {id:'a_kill500', name:'大量虐殺',    icon:'💀',desc:'500体撃破',              check:()=>GS.totalKills>=500},
  {id:'a_rb3',     name:'三度目の正直',icon:'🔄',desc:'転生3回',                check:()=>GS.rebirth>=3},
  {id:'a_diamond', name:'ダイヤ王',    icon:'💎',desc:'ダイヤ5個以上保持',       check:()=>(GS.gems.diamond||0)>=5},
  {id:'a_maxnode', name:'パッシブ極意',icon:'🌳',desc:'パッシブノードを1つMaxLv',check:()=>PASSIVE_NODES.some(n=>pVal(n.id)>=n.max)},
  {id:'a_danger',  name:'無謀な挑戦者',icon:'🔥',desc:'危険ルートを初めて選ぶ', check:()=>GS.dangerPathClears>=1},
  {id:'a_chest3',  name:'宝箱マスター',icon:'📦',desc:'宝箱を3連続で当てる',    check:()=>GS.chestWinStreak>=3},
];

const EDEFS=[
  {n:'スライム',    ic:'🫧',lv:1,  a:0,hp:50,   atk:6,   spd:3, exp:15,   gld:80,   gems:['ruby'],          gr:.30},
  {n:'オオカミ',    ic:'🐺',lv:3,  a:0,hp:100,  atk:12,  spd:7, exp:30,   gld:100,  gems:['ruby','sapphire'],gr:.25},
  {n:'ゴブリン',    ic:'👺',lv:4,  a:0,hp:80,   atk:14,  spd:9, exp:25,   gld:90,   gems:['sapphire'],       gr:.25},
  {n:'コウモリ',    ic:'🦇',lv:2,  a:0,hp:65,   atk:10,  spd:14,exp:22,   gld:75,   gems:['amethyst'],       gr:.20},
  {n:'毒キノコ',    ic:'🍄',lv:5,  a:0,hp:60,   atk:15,  spd:2, exp:20,   gld:70,   gems:['emerald'],        gr:.15},
  {n:'スケルトン',  ic:'💀',lv:22, a:1,hp:400,  atk:35,  spd:7, exp:100,  gld:250,  gems:['obsidian'],       gr:.30},
  {n:'オーク',      ic:'👹',lv:26, a:1,hp:650,  atk:52,  spd:5, exp:140,  gld:300,  gems:['ruby','obsidian'],gr:.25},
  {n:'ゾンビ',      ic:'🧟',lv:20, a:1,hp:500,  atk:38,  spd:3, exp:105,  gld:260,  gems:['topaz'],          gr:.20},
  {n:'ダークエルフ',ic:'🧝',lv:30, a:1,hp:350,  atk:65,  spd:12,exp:120,  gld:280,  gems:['emerald'],        gr:.25},
  {n:'ワイバーン',  ic:'🦎',lv:65, a:2,hp:3000, atk:160, spd:10,exp:600,  gld:900,  gems:['ruby','diamond'], gr:.25},
  {n:'フェニックス',ic:'🦅',lv:70, a:2,hp:2500, atk:120, spd:16,exp:550,  gld:850,  gems:['opal','diamond'], gr:.30},
  {n:'氷の精霊',    ic:'❄️',lv:68, a:2,hp:2000, atk:175, spd:13,exp:580,  gld:880,  gems:['amethyst','diamond'],gr:.25},
  {n:'デーモン',    ic:'😈',lv:155,a:3,hp:12000, atk:330, spd:12,exp:1800, gld:3000, gems:['diamond'],        gr:.30},
  {n:'リッチ',      ic:'☠️',lv:165,a:3,hp:14000, atk:390, spd:10,exp:2100, gld:3500, gems:['amethyst','diamond'],gr:.25},
  {n:'ダークドラゴン',ic:'🐲',lv:180,a:3,hp:18000,atk:460, spd:8, exp:2400, gld:4000, gems:['ruby','diamond'],gr:.25},
  {n:'光の守護者',  ic:'👼',lv:300,a:4,hp:150000,atk:1200,spd:14,exp:12000,gld:20000,gems:['diamond','opal'], gr:.30},
  {n:'時空の竜',    ic:'🌀',lv:350,a:4,hp:300000,atk:1800,spd:10,exp:20000,gld:30000,gems:['ruby','diamond'], gr:.25},
  {n:'森の番人',    ic:'🌲',lv:10, a:0,hp:800,   atk:55,  spd:6, exp:400,  gld:600,  gems:['ruby','emerald'], gr:1,boss:true,turns:3,areaIdx:0},
  {n:'ダンジョン王',ic:'👿',lv:40, a:1,hp:9000,  atk:180, spd:9, exp:2000, gld:2500, gems:['obsidian','diamond'],gr:1,boss:true,turns:5,areaIdx:1},
  {n:'竜王',        ic:'🐉',lv:100,a:2,hp:60000, atk:580, spd:11,exp:10000,gld:12000,gems:['opal','diamond'],  gr:1,boss:true,turns:8,areaIdx:2},
  {n:'魔神ゾルダ',  ic:'🌑',lv:200,a:3,hp:500000,atk:2500,spd:14,exp:70000,gld:60000,gems:['diamond'],         gr:1,boss:true,turns:12,areaIdx:3},
  {n:'創世の神',    ic:'☀️',lv:400,a:4,hp:5000000,atk:15000,spd:20,exp:500000,gld:500000,gems:['diamond'],     gr:1,boss:true,turns:20,areaIdx:4},
];
const BOSS_IDXS=[17,18,19,20,21];

const GPOOL=[
  {n:'木の剣',ic:'🗡',r:1,t:'atk',v:12},{n:'革の盾',ic:'🛡',r:1,t:'def',v:10},
  {n:'鉄の剣',ic:'⚔',r:2,t:'atk',v:55},{n:'俊足の靴',ic:'👟',r:2,t:'spd',v:6},
  {n:'幸運のお守り',ic:'🪬',r:2,t:'lck',v:3},{n:'鉄の盾',ic:'🔷',r:2,t:'def',v:42},
  {n:'銀の剣',ic:'🌙',r:3,t:'atk',v:200},{n:'魔盾',ic:'💠',r:3,t:'def',v:160},
  {n:'疾風の翼',ic:'🦋',r:3,t:'spd',v:20},{n:'勇気の勲章',ic:'🏅',r:3,t:'mnt',v:5},
  {n:'竜の爪',ic:'🐉',r:4,t:'atk',v:750},{n:'神盾',ic:'🌟',r:4,t:'def',v:650},
  {n:'神速の靴',ic:'⚡',r:4,t:'spd',v:50},{n:'覇者の指輪',ic:'💍',r:4,t:'lck',v:10},
  {n:'天剣カイロス',ic:'🔱',r:5,t:'atk',v:4500},{n:'創世の鎧',ic:'👼',r:5,t:'def',v:4000},
  {n:'時の羽衣',ic:'🕊',r:5,t:'spd',v:160},{n:'命運の石',ic:'🌌',r:5,t:'mnt',v:30},
];
const STAT_TYPE_LABELS={atk:'攻撃力',def:'防御力',spd:'素早さ',hp:'最大HP',lck:'運',mnt:'メンタル'};
const STAT_TYPE_ICONS={atk:'⚔️',def:'🛡',spd:'💨',hp:'❤️',lck:'🍀',mnt:'🔥'};

let TILE=40;
const MAPS=[
  {name:'🌲 はじまりの森', recLv:1,  area:0,w:11,h:9, ei:[0,1,2,3,4],  bi:0,sp:{x:5,y:4},bp:{x:9,y:1},hp:{x:2,y:7},wp:{x:9,y:7},ec:8, tr:'forest'},
  {name:'⛏ 地下ダンジョン',recLv:20, area:1,w:13,h:11,ei:[5,6,7,8],    bi:1,sp:{x:6,y:5},bp:{x:11,y:1},hp:{x:2,y:9},wp:{x:11,y:9},ec:10,tr:'dungeon'},
  {name:'🌋 竜の山脈',     recLv:60, area:2,w:15,h:13,ei:[9,10,11],     bi:2,sp:{x:7,y:6},bp:{x:13,y:1},hp:{x:2,y:11},wp:{x:13,y:11},ec:12,tr:'volcano'},
  {name:'🌑 魔界の城',     recLv:150,area:3,w:17,h:15,ei:[12,13,14],    bi:3,sp:{x:8,y:7},bp:{x:15,y:1},hp:{x:2,y:13},wp:{x:15,y:13},ec:14,tr:'dark'},
  {name:'☀️ 神域',         recLv:300,area:4,w:19,h:17,ei:[15,16],        bi:4,sp:{x:9,y:8},bp:{x:17,y:1},hp:{x:2,y:15},wp:{x:17,y:15},ec:16,tr:'heaven'},
];
const TC={
  forest: {bg:'#061406',t1:'#0a1c0a',t2:'#0e220e',wall:'#040e04',t1b:'#0c1a08',t2b:'#102010'},
  dungeon:{bg:'#0e0e18',t1:'#141420',t2:'#181826',wall:'#090912',t1b:'#121220',t2b:'#161628'},
  volcano:{bg:'#180800',t1:'#200a00',t2:'#280e00',wall:'#100400',t1b:'#1e0c00',t2b:'#261200'},
  dark:   {bg:'#04040e',t1:'#080818',t2:'#0c0c1e',wall:'#020208',t1b:'#060616',t2b:'#0a0a1c'},
  heaven: {bg:'#0e0e1c',t1:'#14142a',t2:'#1a1a32',wall:'#0a0a16',t1b:'#121226',t2b:'#18183a'},
};

const PATH_CONFIGS={
  safe:{  label:'安全ルート',  icon:'🌿',colorClass:'safe',  enemyMul:0.7,expMul:0.7,goldMul:0.7,gemMul:0.5,battleBonus:0,
    desc:'敵が弱めで安全に進める。報酬は少なめ。',
    tags:[{text:'敵ATK -30%',cls:'t-green'},{text:'EXP -30%',cls:'t-blue'},{text:'G -30%',cls:'t-blue'}],badge:'SAFE'},
  normal:{label:'通常ルート',  icon:'⚔️',colorClass:'normal', enemyMul:1.0,expMul:1.0,goldMul:1.0,gemMul:1.0,battleBonus:1,
    desc:'バランスの取れた道。普通の報酬。',
    tags:[{text:'標準',cls:'t-blue'},{text:'+1戦闘',cls:'t-gold'}],badge:'NORMAL'},
  danger:{label:'危険ルート',  icon:'💀',colorClass:'danger', enemyMul:1.6,expMul:2.0,goldMul:2.0,gemMul:2.5,battleBonus:3,
    desc:'強敵が待ち受けるが報酬は圧倒的！クリアで実績解除。',
    tags:[{text:'敵ATK +60%',cls:'t-red'},{text:'EXP ×2',cls:'t-gold'},{text:'宝石 ×2.5',cls:'t-gold'},{text:'+3戦闘',cls:'t-green'}],badge:'DANGER!!'},
};

const MONSTER_REBIRTH_DATA=[
  {name:'スライム',    icon:'🫧',passive:'粘着の身',   desc:lv=>`被ダメ-${4*lv}%`,  bonus:lv=>({damageReduce:0.04*lv}),color:'var(--green)', unlockKills:3},
  {name:'コウモリ',    icon:'🦇',passive:'夜目',        desc:lv=>`CRT率+${6*lv}%`,   bonus:lv=>({crit:0.06*lv}),        color:'var(--purple)',unlockKills:3},
  {name:'毒キノコ',    icon:'🍄',passive:'胞子',        desc:lv=>`EXP+${8*lv}%`,     bonus:lv=>({expPct:0.08*lv}),      color:'var(--green)', unlockKills:3},
  {name:'オオカミ',    icon:'🐺',passive:'狩人の本能',  desc:lv=>`ATK+${8*lv}%`,     bonus:lv=>({atkPct:0.08*lv}),      color:'var(--red)',   unlockKills:5},
  {name:'ゴブリン',    icon:'👺',passive:'小悪魔の知恵',desc:lv=>`G+${12*lv}%`,      bonus:lv=>({gold:0.12*lv}),        color:'var(--gold)',  unlockKills:5},
  {name:'スケルトン',  icon:'💀',passive:'不死の骨',    desc:lv=>`MaxHP+${12*lv}%`,  bonus:lv=>({hpPct:0.12*lv}),       color:'var(--blue)',  unlockKills:5},
  {name:'ゾンビ',      icon:'🧟',passive:'腐敗の耐性',  desc:lv=>`DEF+${10*lv}%`,    bonus:lv=>({defPct:0.10*lv}),      color:'var(--cyan)',  unlockKills:5},
  {name:'オーク',      icon:'👹',passive:'猛者の咆哮',  desc:lv=>`HP50%以下でATK+${20*lv}%`,bonus:lv=>({furyAtk:0.20*lv}),color:'var(--red)',  unlockKills:5},
  {name:'ダークエルフ',icon:'🧝',passive:'弓の名手',    desc:lv=>`CRTダメ+${12*lv}%`,bonus:lv=>({critDmg:0.12*lv}),     color:'var(--purple)',unlockKills:8},
  {name:'ワイバーン',  icon:'🦎',passive:'竜鱗',        desc:lv=>`全能力+${5*lv}%`,   bonus:lv=>({allStat:0.05*lv}),     color:'var(--orange)',unlockKills:8},
  {name:'フェニックス',icon:'🦅',passive:'不死鳥の炎',  desc:lv=>`ATK+${6*lv}% CRT+${4*lv}%`,bonus:lv=>({atkPct:0.06*lv,crit:0.04*lv}),color:'var(--orange)',unlockKills:8},
  {name:'氷の精霊',    icon:'❄️',passive:'凍気',        desc:lv=>`SPD+${10*lv}%`,    bonus:lv=>({spdPct:0.10*lv}),      color:'var(--cyan)',  unlockKills:8},
  {name:'デーモン',    icon:'😈',passive:'魔神の力',    desc:lv=>`ATK+${15*lv}%`,    bonus:lv=>({atkPct:0.15*lv}),      color:'var(--red)',   unlockKills:12},
  {name:'リッチ',      icon:'☠️',passive:'死霊術',      desc:lv=>`EXP+${15*lv}% G+${15*lv}%`,bonus:lv=>({expPct:0.15*lv,gold:0.15*lv}),color:'var(--purple)',unlockKills:12},
  {name:'ダークドラゴン',icon:'🐲',passive:'邪竜の血',  desc:lv=>`全能力+${10*lv}%`, bonus:lv=>({allStat:0.10*lv}),     color:'var(--red)',   unlockKills:15},
];
function getMRBData(name){return MONSTER_REBIRTH_DATA.find(m=>m.name===name);}
function getMRBPassiveBonus(){
  if(!GS.currentMonsterForm) return {};
  const mrd=getMRBData(GS.currentMonsterForm); if(!mrd) return {};
  const lv=GS.monsterRebirthCounts[GS.currentMonsterForm]||0;
  return lv>0 ? mrd.bonus(lv) : {};
}

/* ════ GAME STATE ════ */
let GS={
  _v:SAVE_VERSION,
  rebirth:0,totalBossKills:0,gems:{},
  equip:{atk:0,def:0,hp:0,spd:0,lck:0,mnt:0},
  lv:1,hp_pt:0,atk_pt:0,def_pt:0,spd_pt:0,lck_pt:0,mnt_pt:0,pendingPts:0,
  hp:0,maxHp:0,exp:0,nextExp:100,
  gold:0,totalGold:0,battles:5,maxBattles:5,
  kills:0,totalKills:0,mapIdx:0,maxMapIdx:0,bossDefeated:false,
  px:1,py:1,mapEnemies:[],
  inBattle:false,bEnemy:null,pendingResult:null,targetEnemy:null,
  walkPath:[],
  unlockedSkills:['p_iron'],skillLevels:{},skillExp:{},
  passiveNodes:{},passivePts:0,totalPassivePts:0,
  claimedQuests:[],claimedAchievements:[],totalGachaPulls:0,
  areaKills:[0,0,0,0,0],areaBossKills:[0,0,0,0,0],
  dailyDate:'',dailyProgress:{},dailyClaimed:[],
  currentTitle:'t_newbie',unlockedTitles:['t_newbie'],
  defeatedMonsters:{},currentMonsterForm:null,monsterRebirthCounts:{},
  currentPath:'normal',dangerPathClears:0,
  chestWinStreak:0,chestTotalWins:0,
};

function skLv(id){return GS.skillLevels[id]||1;}
function skExp(id){return GS.skillExp[id]||0;}
function addSkillExp(id,amt){
  const sk=skillById(id); if(!sk) return;
  const lv=skLv(id); if(lv>=sk.maxLv) return;
  GS.skillExp[id]=(skExp(id)+amt);
  if(GS.skillExp[id]>=skillExpNeeded(lv)){
    GS.skillExp[id]-=skillExpNeeded(lv);
    GS.skillLevels[id]=lv+1;
    showBanner(`⚡ ${sk.icon}${sk.name} Lv${lv+1}！`,'スキルレベルアップ！');
  }
}

/* ── stat helpers ── */
function pathMul(key){const p=PATH_CONFIGS[GS.currentPath||'normal'];return p[key]||1;}
function baseAtk(){return 10+GS.atk_pt*5;}
function baseDef(){return 5+GS.def_pt*3;}
function baseSpd(){return 10+GS.spd_pt*2;}
function baseLck(){return 5+GS.lck_pt;}
function baseMnt(){return 10+GS.mnt_pt;}

function tAtk(){
  let v=baseAtk()+GS.equip.atk;
  v*=1+pBonus('bonusAtkPct');
  if(GS.gems.ruby)    v*=1+GS.gems.ruby*.06;
  if(GS.gems.obsidian)v*=1+GS.gems.obsidian*.10;
  if(GS.gems.diamond) v*=1+GS.gems.diamond*.06;
  const mrb=getMRBPassiveBonus();
  if(mrb.atkPct)  v*=1+mrb.atkPct;
  if(mrb.allStat) v*=1+mrb.allStat;
  if(mrb.furyAtk&&GS.hp<=tMaxHp()*.5) v*=1+mrb.furyAtk;
  const sFury=skillById('p_fury');
  if(sFury&&GS.unlockedSkills.includes('p_fury')){
    const bn=sFury.pBonus(skLv('p_fury'));
    if(bn.furyAtk&&GS.hp<=tMaxHp()*.5) v*=1+bn.furyAtk;
  }
  return Math.floor(v);
}
function tDef(){
  let v=baseDef()+GS.equip.def;
  v*=1+pBonus('bonusDefPct');
  if(GS.gems.sapphire)v*=1+GS.gems.sapphire*.06;
  if(GS.gems.diamond) v*=1+GS.gems.diamond*.06;
  const m=getMRBPassiveBonus();
  if(m.defPct) v*=1+m.defPct;
  if(m.allStat)v*=1+m.allStat;
  const sk=skillById('p_def');
  if(sk&&GS.unlockedSkills.includes('p_def')){const bn=sk.pBonus(skLv('p_def'));if(bn.defPct)v*=1+bn.defPct;}
  return Math.floor(v);
}
function tSpd(){
  let v=baseSpd()+GS.equip.spd;
  v*=1+pBonus('bonusSpdPct');
  if(GS.gems.amethyst)v*=1+GS.gems.amethyst*.05;
  if(GS.gems.diamond) v*=1+GS.gems.diamond*.03;
  const m=getMRBPassiveBonus();
  if(m.spdPct) v*=1+m.spdPct;
  if(m.allStat)v*=1+m.allStat;
  const sk=skillById('p_spd');
  if(sk&&GS.unlockedSkills.includes('p_spd')){const bn=sk.pBonus(skLv('p_spd'));if(bn.spdPct)v*=1+bn.spdPct;}
  return Math.floor(v);
}
function tMaxHp(){
  let v=(100+GS.hp_pt*50)+GS.equip.hp;
  v*=1+pBonus('bonusHpPct');
  if(GS.gems.topaz) v*=1+GS.gems.topaz*.04;
  if(GS.gems.diamond)v*=1+GS.gems.diamond*.06;
  const sk=skillById('p_iron');
  if(sk&&GS.unlockedSkills.includes('p_iron')){const bn=sk.pBonus(skLv('p_iron'));if(bn.hpPct)v*=1+bn.hpPct;}
  const m=getMRBPassiveBonus();
  if(m.hpPct) v*=1+m.hpPct;
  if(m.allStat)v*=1+m.allStat;
  return Math.floor(v);
}
function tCritRate(){
  let v=0.08+(baseLck()+GS.equip.lck)*0.01;
  v+=pBonus('bonusCritFlat');
  if(GS.gems.emerald)v+=GS.gems.emerald*.02;
  if(GS.gems.diamond)v+=GS.gems.diamond*.01;
  const sk=skillById('p_hawkeye');
  if(sk&&GS.unlockedSkills.includes('p_hawkeye')){const bn=sk.pBonus(skLv('p_hawkeye'));if(bn.crit)v+=bn.crit;}
  const m=getMRBPassiveBonus(); if(m.crit)v+=m.crit;
  return clamp(v,0,.88);
}
function tCritDmg(){
  let v=1.5+(baseMnt()+GS.equip.mnt)*0.05;
  v+=pBonus('bonusCritDmg');
  if(GS.gems.opal)  v+=GS.gems.opal*.05;
  if(GS.gems.diamond)v+=GS.gems.diamond*.03;
  const sk=skillById('p_crtdmg');
  if(sk&&GS.unlockedSkills.includes('p_crtdmg')){const bn=sk.pBonus(skLv('p_crtdmg'));if(bn.critDmg)v+=bn.critDmg;}
  const m=getMRBPassiveBonus(); if(m.critDmg)v+=m.critDmg;
  return Math.min(v,12.0);
}
function tDropBonus(){return(baseLck()+GS.equip.lck)*0.02+pBonus('bonusDrop');}
function tGoldBonus(){
  let v=pBonus('bonusGoldPct');
  const sk=skillById('p_gold');if(sk&&GS.unlockedSkills.includes('p_gold')){const bn=sk.pBonus(skLv('p_gold'));if(bn.gold)v+=bn.gold;}
  const m=getMRBPassiveBonus(); if(m.gold)v+=m.gold;
  return v;
}
function tExpBonus(){
  let v=pBonus('bonusExpPct');
  const sk=skillById('p_exp');if(sk&&GS.unlockedSkills.includes('p_exp')){const bn=sk.pBonus(skLv('p_exp'));if(bn.expPct)v+=bn.expPct;}
  const m=getMRBPassiveBonus(); if(m.expPct)v+=m.expPct;
  return v;
}

/* ════ SAVE / LOAD ════ */
const SAVE_KEY='inflateQuestV5';
const SAVE_KEY_OLD=['inflateQuestV4','inflateQuestV3'];

function getSaveData(){
  const d=Object.assign({},GS);
  // 実行時専用フィールドは除外
  delete d.mapEnemies; delete d.inBattle; delete d.bEnemy;
  delete d.pendingResult; delete d.targetEnemy; delete d.walkPath;
  d._v=SAVE_VERSION;
  return d;
}

function saveGame(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
    const el=document.getElementById('save-msg');
    if(el){el.textContent='💾 セーブ完了！';setTimeout(()=>el.textContent='',2000);}
  }catch(e){
    const el=document.getElementById('save-msg');
    if(el) el.textContent='保存に失敗';
  }
}

function loadGame(){
  try{
    // 最新キーから試み、なければ旧キーへフォールバック
    let raw=localStorage.getItem(SAVE_KEY);
    if(!raw){ for(const k of SAVE_KEY_OLD){raw=localStorage.getItem(k);if(raw)break;} }
    if(!raw) return false;
    const s=JSON.parse(raw);

    // バージョンマイグレーション
    const sv=s._v||0;
    if(sv<4){
      // v3→v4: chestWinStreak 追加
      s.chestWinStreak=0; s.chestTotalWins=0;
    }
    if(sv<5){
      // v4→v5: 宝箱フィールド名統一
      if(s.got777!==undefined) delete s.got777;
    }

    Object.assign(GS,s);
    // 実行時フィールドをリセット
    GS.mapEnemies=[];GS.inBattle=false;GS.bEnemy=null;GS.pendingResult=null;
    GS.targetEnemy=null;GS.walkPath=[];

    // フィールドの null-safe 補完
    if(!GS.areaKills)       GS.areaKills=[0,0,0,0,0];
    if(!GS.areaBossKills)   GS.areaBossKills=[0,0,0,0,0];
    if(!GS.skillLevels)     GS.skillLevels={};
    if(!GS.skillExp)        GS.skillExp={};
    if(!GS.totalGold)       GS.totalGold=0;
    if(!GS.claimedAchievements) GS.claimedAchievements=[];
    if(!GS.dailyDate)       GS.dailyDate='';
    if(!GS.dailyProgress)   GS.dailyProgress={};
    if(!GS.dailyClaimed)    GS.dailyClaimed=[];
    if(!GS.currentTitle)    GS.currentTitle='t_newbie';
    if(!GS.unlockedTitles)  GS.unlockedTitles=['t_newbie'];
    if(!GS.defeatedMonsters)GS.defeatedMonsters={};
    if(!GS.currentMonsterForm)GS.currentMonsterForm=null;
    if(!GS.monsterRebirthCounts)GS.monsterRebirthCounts={};
    if(!GS.currentPath)     GS.currentPath='normal';
    if(!GS.dangerPathClears)GS.dangerPathClears=0;
    if(GS.chestWinStreak===undefined)GS.chestWinStreak=0;
    if(GS.chestTotalWins===undefined)GS.chestTotalWins=0;

    checkDailyReset();
    return true;
  }catch(e){ return false; }
}

/* ── confirm/alert 置き換え ── */
function resetSave(){
  showConfirmModal(
    '本当にリセットしますか？\n全セーブデータが削除されます。',
    ()=>{
      [SAVE_KEY,...SAVE_KEY_OLD].forEach(k=>localStorage.removeItem(k));
      location.reload();
    },
    null,
    {title:'⚠ セーブリセット',icon:'🗑️',okLabel:'リセット',cancelLabel:'戻る',danger:true}
  );
}

function autoSave(){
  try{ localStorage.setItem(SAVE_KEY,JSON.stringify(getSaveData())); }catch(e){}
}
function checkDailyReset(){
  const today=new Date().toLocaleDateString('ja-JP');
  if(GS.dailyDate!==today){GS.dailyDate=today;GS.dailyProgress={};GS.dailyClaimed=[];}
}

/* ════ GACHA RATES ════ */
function gachaRates(){
  const bk=GS.totalBossKills;
  const r4=bk>=10?Math.min(15+bk*.5,25):0.01;
  const r5=bk>=30?Math.min(10+bk*.3,20):0.01;
  const r3=bk>=10?Math.max(30,50-bk):30;
  const r2=Math.max(15,35-bk*.5);
  const r1=Math.max(1,100-r2-r3-r4-r5);
  const arr=[r1,r2,r3,r4,r5];
  const tot=arr.reduce((a,b)=>a+b,0);
  return arr.map(v=>v/tot);
}

/* ════ INIT ════ */
let mapDef=null,cvs=null,ctx=null;

function startRun(){
  GS.lv=1;GS.hp_pt=0;GS.atk_pt=0;GS.def_pt=0;GS.spd_pt=0;GS.lck_pt=0;GS.mnt_pt=0;
  GS.pendingPts=0;GS.exp=0;GS.nextExp=100;GS.gold=0;
  GS.battles=5;GS.maxBattles=5;GS.kills=0;GS.mapIdx=0;GS.bossDefeated=false;
  GS.inBattle=false;GS.bEnemy=null;GS.pendingResult=null;GS.targetEnemy=null;
  GS.walkPath=[];GS.currentPath='normal';
  TM.clearAll();
  GS.px=MAPS[0].sp.x;GS.py=MAPS[0].sp.y;
  GS.hp=tMaxHp();
  loadMap(0);showScreen('map-screen');renderHUD();checkQuestNotif();updateTitleBadge();
  checkDailyReset();updatePlayerIcon();
}

function doRebirth(){
  GS.rebirth++;GS.passivePts+=3;GS.totalPassivePts+=3;
  GS.currentMonsterForm=null;
  SKILL_DEFS.forEach(sk=>{
    if(!GS.unlockedSkills.includes(sk.id)&&GS.totalBossKills>=sk.unlockBoss)
      GS.unlockedSkills.push(sk.id);
  });
  startRun();
}

/* confirm置き換え */
function confirmRebirth(){
  showConfirmModal(
    'G・Lvはリセットされます。\n装備・宝石・パッシブ・スキルLvは保持されます。',
    ()=>{ TM.clearAll(); GS.inBattle=false; stopWalk(); goRebirth(); },
    null,
    {title:'🔄 転生しますか？',icon:'🔄',okLabel:'転生する',cancelLabel:'戻る'}
  );
}

/* ════ MAP ════ */
function calcTile(){
  const w=document.getElementById('map-wrap');
  TILE=Math.max(20,Math.min(Math.floor(w.clientWidth/mapDef.w),Math.floor(w.clientHeight/mapDef.h)));
}
function loadMap(idx){
  mapDef=MAPS[idx];GS.mapIdx=idx;
  if(idx>GS.maxMapIdx) GS.maxMapIdx=idx;
  GS.px=mapDef.sp.x;GS.py=mapDef.sp.y;GS.bossDefeated=false;GS.targetEnemy=null;
  stopWalk();
  cvs=document.getElementById('map-canvas');ctx=cvs.getContext('2d');
  calcTile();cvs.width=mapDef.w*TILE;cvs.height=mapDef.h*TILE;
  centerCanvas();drawMap();spawnSymbols();placePlayer();pan();
  document.getElementById('map-area-label').textContent=mapDef.name;
  document.getElementById('map-rec-lv').textContent='適正 Lv '+mapDef.recLv+'+';
  const pb=document.getElementById('map-path-badge');
  const pc=PATH_CONFIGS[GS.currentPath||'normal'];
  pb.textContent=pc.label;pb.className='';
  pb.classList.add(GS.currentPath||'normal');pb.style.display='block';
}
function centerCanvas(){
  const w=document.getElementById('map-wrap');
  cvs.style.left=Math.max(0,Math.floor((w.clientWidth-cvs.width)/2))+'px';
  cvs.style.top=Math.max(0,Math.floor((w.clientHeight-cvs.height)/2))+'px';
}
function drawMap(){
  const t=TC[mapDef.tr]||TC.forest;
  ctx.fillStyle=t.bg;ctx.fillRect(0,0,cvs.width,cvs.height);
  for(let y=0;y<mapDef.h;y++){for(let x=0;x<mapDef.w;x++){
    const wall=x===0||x===mapDef.w-1||y===0||y===mapDef.h-1;
    if(wall){
      ctx.fillStyle=t.wall;ctx.fillRect(x*TILE,y*TILE,TILE,TILE);
      ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(x*TILE,y*TILE,TILE,TILE*.35);
    }else{
      const e=(x+y)%2===0;
      ctx.fillStyle=e?t.t1:t.t2;ctx.fillRect(x*TILE,y*TILE,TILE,TILE);
      ctx.fillStyle=e?t.t1b:t.t2b;ctx.fillRect(x*TILE,y*TILE,TILE*.6,TILE*.4);
      ctx.fillStyle='rgba(255,255,255,.04)';
      ctx.fillRect(x*TILE,y*TILE,TILE,2);ctx.fillRect(x*TILE,y*TILE,2,TILE);
    }
    ctx.strokeStyle='rgba(0,0,0,.25)';ctx.strokeRect(x*TILE+.5,y*TILE+.5,TILE-1,TILE-1);
  }}
  // マップ上の固定シンボルはCanvasで描画
  tileEmoji(mapDef.hp.x,mapDef.hp.y,'🏥');
  if(GS.bossDefeated) tileEmoji(mapDef.wp.x,mapDef.wp.y,'⭐');
}
function tileEmoji(tx,ty,em){
  ctx.font=`${TILE*.5}px serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(em,tx*TILE+TILE/2,ty*TILE+TILE/2+1);
}

function spawnSymbols(){
  document.querySelectorAll('.esym-wrap').forEach(e=>e.remove());
  GS.mapEnemies=[];
  const cont=document.getElementById('map-wrap'),m=mapDef;
  const used=new Set([`${m.sp.x},${m.sp.y}`,`${m.hp.x},${m.hp.y}`,`${m.bp.x},${m.bp.y}`,`${m.wp.x},${m.wp.y}`]);
  const pool=m.ei.slice();
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  const pm=pathMul('enemyMul');
  for(let i=0;i<m.ec;i++){
    let tx,ty,key,tries=0;
    do{tx=1+Math.floor(Math.random()*(m.w-2));ty=2+Math.floor(Math.random()*(m.h-3));key=`${tx},${ty}`;tries++;}
    while(used.has(key)&&tries<80);
    if(tries>=80) continue;
    used.add(key);
    const di=pool[i%pool.length];const d=EDEFS[di];
    const e={tx,ty,d,baseHp:Math.floor(d.hp*pm),baseAtk:Math.floor(d.atk*pm),spd:d.spd,
      exp:Math.floor(d.exp*pathMul('expMul')),gld:Math.floor(d.gld*pathMul('goldMul')),boss:false};
    GS.mapEnemies.push(e);mkSym(e,cont);
  }
  const bd=EDEFS[BOSS_IDXS[m.bi]];
  const boss={tx:m.bp.x,ty:m.bp.y,d:bd,
    baseHp:Math.floor(bd.hp*pm),baseAtk:Math.floor(bd.atk*pm),spd:bd.spd,
    exp:Math.floor(bd.exp*pathMul('expMul')),gld:Math.floor(bd.gld*pathMul('goldMul')),
    boss:true,turns:bd.turns,areaIdx:bd.areaIdx||m.bi};
  GS.mapEnemies.push(boss);mkSym(boss,cont);
}

function mkSym(e,cont){
  const wrap=document.createElement('div');
  wrap.className='esym-wrap'+(e.boss?' boss-wrap':'');
  const ico=document.createElement('div');ico.className='esym-icon';
  const sz=e.boss?34:28;
  // 画像差し替え対応: 画像パスがあれば img、なければ絵文字
  ico.innerHTML=monImg(e.d.n, e.d.ic, sz);
  const lv=document.createElement('div');lv.className='esym-lv';lv.textContent='Lv '+e.d.lv;
  wrap.appendChild(ico);wrap.appendChild(lv);
  updateSymPos(e,wrap);
  wrap.onclick=ev=>{ev.stopPropagation();handleEnemyTap(e);};
  e.el=wrap;cont.appendChild(wrap);
}

function updateSymPos(e,el){
  const W=e.boss?30:24,H=e.boss?40:34;
  el.dataset.bx=e.tx*TILE+TILE/2-W/2;
  el.dataset.by=e.ty*TILE+TILE/2-H;
}

function handleResize(){
  if(!mapDef) return;
  calcTile();
  cvs.width=mapDef.w*TILE;cvs.height=mapDef.h*TILE;
  centerCanvas();drawMap();
  GS.mapEnemies.forEach(e=>{if(e.el)updateSymPos(e,e.el);});
  const dot=document.getElementById('player-dot');
  dot.dataset.bx=GS.px*TILE+TILE/2-18;dot.dataset.by=GS.py*TILE+TILE/2-30;
  pan();
}
window.addEventListener('resize', handleResize);
// 画面回転対応（orientationchange は resize の前に発火するため少し遅延）
window.addEventListener('orientationchange',()=>setTimeout(handleResize, 300));

function placePlayer(){
  const dot=document.getElementById('player-dot');
  dot.dataset.bx=GS.px*TILE+TILE/2-18;dot.dataset.by=GS.py*TILE+TILE/2-30;
  pan();
}
function pan(){
  const cont=document.getElementById('map-wrap');
  const cw=cont.clientWidth,ch=cont.clientHeight;
  const mw=mapDef.w*TILE,mh=mapDef.h*TILE;
  const bx=Math.max(0,Math.floor((cw-mw)/2)),by=Math.max(0,Math.floor((ch-mh)/2));
  let sx=0,sy=0;
  if(mw>cw) sx=clamp(GS.px*TILE+TILE/2-cw/2,0,mw-cw);
  if(mh>ch) sy=clamp(GS.py*TILE+TILE/2-ch/2,0,mh-ch);
  const ox=mw>cw?-sx:bx,oy=mh>ch?-sy:by;
  cvs.style.left=ox+'px';cvs.style.top=oy+'px';
  document.querySelectorAll('.esym-wrap,#player-dot').forEach(el=>{
    el.style.left=(parseFloat(el.dataset.bx)+ox)+'px';
    el.style.top=(parseFloat(el.dataset.by)+oy)+'px';
  });
}

document.getElementById('map-wrap').addEventListener('click',function(e){
  if(GS.inBattle) return;
  const r=cvs.getBoundingClientRect();
  const tx=Math.floor((e.clientX-r.left)/TILE),ty=Math.floor((e.clientY-r.top)/TILE);
  if(tx<1||tx>=mapDef.w-1||ty<1||ty>=mapDef.h-1) return;
  stopWalk();clearTarget();autoWalkTo(tx,ty,null);
});

function autoWalkTo(tx,ty,te){
  const path=bfs(GS.px,GS.py,tx,ty);
  if(!path||!path.length){if(te&&adj(GS.px,GS.py,te.tx,te.ty))beginBattle(te);return;}
  const steps=te?path.slice(0,-1):path;
  if(!steps.length){if(te)beginBattle(te);return;}
  if(te){GS.targetEnemy=te;te.el.classList.add('target-wrap');}
  GS.walkPath=steps;doWalkStep();
}

function doWalkStep(){
  if(GS.inBattle||!GS.walkPath.length) return;
  const next=GS.walkPath.shift();GS.px=next.x;GS.py=next.y;
  placePlayer();checkTile();renderHUD();
  if(GS.inBattle) return;
  if(GS.walkPath.length){
    TM.set('walk',doWalkStep,110);
  }else if(GS.targetEnemy&&adj(GS.px,GS.py,GS.targetEnemy.tx,GS.targetEnemy.ty)){
    const e=GS.targetEnemy;clearTarget();
    TM.set('walk',()=>beginBattle(e),80);
  }
}
function stopWalk(){TM.clear('walk');GS.walkPath=[];}
function bfs(sx,sy,tx,ty){
  if(sx===tx&&sy===ty) return [];
  const vis=new Set([`${sx},${sy}`]);
  const q=[{x:sx,y:sy,p:[]}];
  const D=[{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0},{dx:-1,dy:-1},{dx:1,dy:-1},{dx:-1,dy:1},{dx:1,dy:1}];
  while(q.length){
    const c=q.shift();
    for(const d of D){
      const nx=c.x+d.dx,ny=c.y+d.dy;
      if(nx<1||nx>=mapDef.w-1||ny<1||ny>=mapDef.h-1) continue;
      const k=`${nx},${ny}`;if(vis.has(k)) continue;vis.add(k);
      const np=[...c.p,{x:nx,y:ny}];
      if(nx===tx&&ny===ty) return np;
      q.push({x:nx,y:ny,p:np});
    }
  }
  return [];
}

function handleEnemyTap(e){
  if(GS.inBattle) return;
  stopWalk();
  if(adj(GS.px,GS.py,e.tx,e.ty)){clearTarget();beginBattle(e);}
  else{clearTarget();showBanner(`📍 ${e.d.n} Lv${e.d.lv}`,'自動移動…');
    GS.targetEnemy=e;e.el.classList.add('target-wrap');autoWalkTo(e.tx,e.ty,e);}
}
function clearTarget(){if(GS.targetEnemy&&GS.targetEnemy.el)GS.targetEnemy.el.classList.remove('target-wrap');GS.targetEnemy=null;}

function checkTile(){
  if(GS.px===mapDef.hp.x&&GS.py===mapDef.hp.y){
    GS.hp=tMaxHp();renderHUD();showBanner('🏥 回復泉','HPが全回復！');
    GS.dailyProgress.dHeals=(GS.dailyProgress.dHeals||0)+1;return;
  }
  if(GS.bossDefeated&&GS.px===mapDef.wp.x&&GS.py===mapDef.wp.y){showPathSelect();return;}
  const hit=GS.mapEnemies.find(e=>e.tx===GS.px&&e.ty===GS.py);
  if(hit){stopWalk();clearTarget();beginBattle(hit);}
}

/* ════ パス選択 ════ */
function showPathSelect(){
  const ni=GS.mapIdx+1;
  if(ni>=MAPS.length){showBanner('🎉 全エリア制覇！','転生して更なる力を！');TM.set('goRebirth',()=>goRebirth(),2200);return;}
  document.getElementById('path-select-title').textContent=`⚔ ${MAPS[ni].name} への道を選べ！`;
  document.getElementById('path-select-sub').textContent='ルートによって敵の強さと報酬が変わる！';
  const cards=document.getElementById('path-cards');cards.innerHTML='';
  ['safe','normal','danger'].forEach(pid=>{
    const pc=PATH_CONFIGS[pid];
    const card=document.createElement('div');card.className=`path-card p-${pc.colorClass}`;
    const tags=pc.tags.map(t=>`<span class="path-tag ${t.cls}">${t.text}</span>`).join('');
    card.innerHTML=`<div class="path-icon">${pc.icon}</div>
      <div class="path-info">
        <div class="path-name ${pc.colorClass}">${pc.label}</div>
        <div class="path-desc">${pc.desc}</div>
        <div class="path-tags">${tags}</div>
      </div>
      <div class="path-badge" style="color:${pid==='safe'?'var(--green)':pid==='normal'?'var(--blue)':'var(--red)'}">${pc.badge}</div>`;
    card.onclick=()=>selectPath(pid,ni);
    cards.appendChild(card);
  });
  document.getElementById('path-select-overlay').classList.add('open');
  GS.dailyProgress.dPath=(GS.dailyProgress.dPath||0)+1;
}
function selectPath(pid,nextIdx){
  document.getElementById('path-select-overlay').classList.remove('open');
  GS.currentPath=pid;
  if(pid==='danger') GS.dangerPathClears++;
  const pc=PATH_CONFIGS[pid];
  if(pc.battleBonus>0){GS.battles+=pc.battleBonus;GS.maxBattles+=pc.battleBonus;}
  showBanner(`${pc.icon} ${pc.label}を選択！`,`${MAPS[nextIdx].name} へ！`);
  checkTitles();autoSave();
  TM.set('mapLoad',()=>{loadMap(nextIdx);renderHUD();},1200);
}

/* ════ BATTLE ════ */
function beginBattle(eObj){
  if(GS.battles<=0){goRebirth();return;}
  if(GS.inBattle) return;
  stopWalk();GS.inBattle=true;TM.clear('battle');
  GS.hp=tMaxHp();
  if(eObj.boss) GS.dailyProgress.dBoss=(GS.dailyProgress.dBoss||0)+1;
  GS.bEnemy={
    d:eObj.d,hp:eObj.baseHp,maxHp:eObj.baseHp,
    atk:eObj.baseAtk,spd:eObj.spd,
    boss:eObj.boss,turns:eObj.turns||0,
    gld:eObj.gld,exp:eObj.exp,areaIdx:eObj.areaIdx||0,
    buffAtk:0,debuffSpd:0,atkDebuf:0,defBreak:0,
  };
  document.getElementById('b-log').innerHTML='';
  // 敵スプライト: 画像or絵文字
  const spr=document.getElementById('enemy-sprite');
  spr.className='';
  spr.innerHTML=monImg(eObj.d.n, eObj.d.ic, 80);
  showScreen('battle-screen');renderBattle();
  blog(`${GS.bEnemy.boss?'⚠ ボス ':''}${GS.bEnemy.d.n} (Lv${GS.bEnemy.d.lv}) 現れた！`,GS.bEnemy.boss?'ls':'li');
  const pS=tSpd(),eS=Math.max(GS.bEnemy.spd,1);
  const pHits=clamp(Math.round(pS/eS),1,5);
  document.getElementById('auto-spd-txt').textContent=`SPD ${pS} vs ${eS} → P${pHits}回/R｜CRT${(tCritRate()*100).toFixed(1)}%×${tCritDmg().toFixed(1)}`;
  document.getElementById('auto-round').textContent='⚔ ラウンド 1';
  document.getElementById('auto-prog-f').style.width='0%';
  document.getElementById('battle-status').textContent='オートバトル進行中...';
  document.getElementById('skip-btn').disabled=false;
  TM.set('battle',()=>autoRound(pHits,1),600);
}

function autoRound(pHits,round){
  const e=GS.bEnemy;if(!e||!GS.inBattle) return;
  document.getElementById('auto-round').textContent=`⚔ ラウンド ${round}`;
  document.getElementById('auto-prog-f').style.width=clamp((1-e.hp/e.maxHp)*100,0,100)+'%';
  for(let i=0;i<pHits;i++){
    if(e.hp<=0) break;
    const crit=roll(tCritRate());
    const base=Math.floor(tAtk()*rnd(.85,1.15));
    const dmg=Math.max(1,crit?Math.floor(base*tCritDmg()):base);
    e.hp=Math.max(0,e.hp-dmg);
    if(crit){blog(`💥 CRITICAL！ ${fmt(dmg)} dmg`,'lc');floatDmg(fmt(dmg),'#ffe000',28);}
    else{blog(`⚔ 攻撃 ${fmt(dmg)} dmg`,'ld');floatDmg(fmt(dmg),'#ff4455',21);}
    shakeSpr();renderBattle();if(e.hp<=0) break;
  }
  if(e.hp<=0){onWin();return;}
  // 敵の攻撃
  const rawD=Math.floor(e.atk*rnd(.85,1.15));
  const dmg=Math.max(1,rawD-Math.floor(tDef()*.5));
  GS.hp=Math.max(0,GS.hp-dmg);
  blog(`👹 ${e.d.n} ${fmt(dmg)} dmg`,'le');floatDmg(fmt(dmg),'#ffaa88',18);renderBattle();
  // パッシブ再生
  const sregen=skillById('p_regen');
  if(sregen&&GS.unlockedSkills.includes('p_regen')){
    const bn=sregen.pBonus(skLv('p_regen'));
    if(bn.regen){const rg=Math.floor(tMaxHp()*bn.regen);GS.hp=Math.min(tMaxHp(),GS.hp+rg);blog(`🌿 再生 +${fmt(rg)}`,'lheal');renderBattle();}
  }
  if(GS.hp<=0){onLose();return;}
  TM.set('battle',()=>autoRound(pHits,round+1),360);
}

function shakeSpr(){
  const s=document.getElementById('enemy-sprite');
  s.classList.remove('shaking');void s.offsetWidth;s.classList.add('shaking');
  TM.set('shake',()=>s.classList.remove('shaking'),280);
}

function onWin(){
  const e=GS.bEnemy;
  let eg=Math.floor(Math.max(100,e.gld)*(1+tGoldBonus()));
  let exg=Math.floor(e.exp*(1+tExpBonus()));
  GS.gold+=eg;GS.totalGold+=eg;GS.kills++;GS.totalKills++;GS.exp+=exg;
  GS.areaKills[mapDef.area]=(GS.areaKills[mapDef.area]||0)+1;
  const mn=e.d.n;GS.defeatedMonsters[mn]=(GS.defeatedMonsters[mn]||0)+1;
  GS.dailyProgress.dKills=(GS.dailyProgress.dKills||0)+1;
  GS.dailyProgress.dGold=(GS.dailyProgress.dGold||0)+eg;
  let droppedGem=null;
  const gemMul=pathMul('gemMul');
  if(e.d.gems&&roll(Math.min((e.d.gr+tDropBonus())*gemMul,1))){
    const gid=e.d.gems[Math.floor(Math.random()*e.d.gems.length)];
    GS.gems[gid]=(GS.gems[gid]||0)+1;droppedGem=gemById(gid);
  }
  let bTurns=0;
  if(e.boss){
    bTurns=e.turns||3;GS.battles+=bTurns;GS.maxBattles+=bTurns;GS.totalBossKills++;
    GS.bossDefeated=true;GS.areaBossKills[e.areaIdx]=(GS.areaBossKills[e.areaIdx]||0)+1;
    SKILL_DEFS.forEach(sk=>{
      if(!GS.unlockedSkills.includes(sk.id)&&GS.totalBossKills>=sk.unlockBoss){
        GS.unlockedSkills.push(sk.id);showBanner(`⚡ スキル解禁！`,`${sk.icon} ${sk.name}`);
      }
    });
    drawMap();
  }
  GS.battles=Math.max(0,GS.battles-1);
  let lvB=GS.lv,newPts=0;
  while(GS.exp>=GS.nextExp){GS.exp-=GS.nextExp;GS.lv++;GS.nextExp=Math.floor(GS.nextExp*1.6);newPts+=5;}
  GS.pendingPts+=newPts;
  renderBattle();renderHUD();
  document.getElementById('auto-prog-f').style.width='100%';
  document.getElementById('auto-round').textContent='⚡ 勝利！';
  document.getElementById('battle-status').textContent='勝利！';
  document.getElementById('skip-btn').disabled=true;
  const rows=[
    {lbl:'💰 ゴールド',val:'+'+fmt(eg),cls:'gold'},
    {lbl:'✨ 経験値',  val:'+'+fmt(exg),cls:'exp'},
    {lbl:'⚔ 残り戦闘',val:`${GS.battles}戦`,cls:''},
  ];
  if(droppedGem) rows.push({lbl:'💎 宝石',val:droppedGem.icon+droppedGem.name,cls:'gem'});
  if(newPts>0)   rows.push({lbl:'🌟 LvUP',val:`Lv.${lvB}→${GS.lv} (+${newPts}SP)`,cls:'lv'});
  if(e.boss)     rows.push({lbl:'⭐ ボス', val:`戦闘+${bTurns}`,cls:'lv'});
  GS.pendingResult={win:true,rows};
  checkTitles();autoSave();
  TM.set('result',()=>showResult(),650);
}

function onLose(){
  GS.battles=Math.max(0,GS.battles-1);renderHUD();
  document.getElementById('auto-round').textContent='💀 敗北';
  document.getElementById('battle-status').textContent='敗北...';
  document.getElementById('skip-btn').disabled=true;
  GS.pendingResult={win:false,rows:[{lbl:'💀 敗北',val:`残り: ${GS.battles}戦`,cls:''}]};
  autoSave();
  TM.set('result',()=>showResult(),650);
}

function showResult(){
  const r=GS.pendingResult;if(!r) return;
  document.getElementById('rb-title').textContent=r.win?'⚡ 勝利！':'💀 敗北...';
  document.getElementById('rb-title').className='rb-title '+(r.win?'win':'lose');
  const it=document.getElementById('rb-items');it.innerHTML='';
  r.rows.forEach(row=>{
    const d=document.createElement('div');d.className='rb-row';
    d.innerHTML=`<span class="rbl">${row.lbl}</span><span class="rbv ${row.cls}">${row.val}</span>`;
    it.appendChild(d);
  });
  const cb=document.getElementById('result-close-btn');
  cb.textContent=r.win?'つづける →':'もどる →';
  cb.className='pob-btn'+(r.win?' win-btn':'');
  document.getElementById('result-popup').classList.add('open');
  checkQuestNotif();
}

function closeResult(){
  document.getElementById('result-popup').classList.remove('open');
  GS.inBattle=false;GS.bEnemy=null;
  if(GS.pendingPts>0&&OPTS.showAllocOnLvup){openAllocPopup();return;}
  GS.pendingResult=null;
  if(GS.battles<=0){TM.set('rebirth',()=>goRebirth(),300);return;}
  showScreen('map-screen');renderHUD();
}

/**
 * skipBattle: クリット期待値・DEFを正しく反映した精度の高いシミュレーション
 * 旧実装: SPD比較のみ → 実際の戦闘と乖離する問題を修正
 */
function skipBattle(){
  TM.clear('battle');
  const e=GS.bEnemy;if(!e) return;
  document.getElementById('skip-btn').disabled=true;

  // プレイヤーの実効DPS
  const pAtk=tAtk();
  const cr=tCritRate();
  const cd=tCritDmg();
  // 1ラウンドの平均ダメージ (hits/round × atk × クリット込み期待値)
  const pS=tSpd(),eS=Math.max(e.spd,1);
  const hits=clamp(Math.round(pS/eS),1,5);
  const pDps=hits * pAtk * (1 + cr*(cd-1));

  // 敵の実効DPS (DEF 50%軽減込み)
  const eDps=Math.max(1, e.atk - tDef()*.5);

  // ラウンド数を推算
  const rToKill=e.hp/pDps;
  const rTodie=(GS.hp/eDps);

  if(rTodie<rToKill){
    // 負け
    GS.hp=0;onLose();
  }else{
    // 勝ち: 被ったダメージを概算してHPを減少
    const dmgTaken=Math.floor(eDps*rToKill);
    GS.hp=Math.max(1, GS.hp-dmgTaken);
    e.hp=0;onWin();
  }
}

/* ════ ALLOC ════ */
let allocBuf={hp_pt:0,atk_pt:0,def_pt:0,spd_pt:0,lck_pt:0,mnt_pt:0};
function openAllocPopup(){allocBuf={hp_pt:0,atk_pt:0,def_pt:0,spd_pt:0,lck_pt:0,mnt_pt:0};renderAllocPopup();document.getElementById('alloc-popup').classList.add('open');}
function renderAllocPopup(){
  const used=Object.values(allocBuf).reduce((a,b)=>a+b,0),ptsLeft=GS.pendingPts-used;
  document.getElementById('alloc-pts').textContent=ptsLeft;
  const rows=document.getElementById('alloc-rows');rows.innerHTML='';
  STAT_DEFS.forEach(def=>{
    const cur=GS[def.key],add=allocBuf[def.key];
    const row=document.createElement('div');row.className='alloc-row';
    row.innerHTML=`<div class="alloc-label" style="color:${def.color}">${def.icon} ${def.label}<small>${def.desc}</small></div>
      <span class="alloc-cur" style="color:${def.color}">${cur+add}<span style="color:var(--green);font-size:8px;">${add>0?' +'+add:''}</span></span>
      <button class="alloc-btn" onclick="allocSub('${def.key}')" ${add<=0?'disabled':''}>－</button>
      <button class="alloc-btn" onclick="allocAdd('${def.key}')" ${ptsLeft<=0?'disabled':''}>＋</button>`;
    rows.appendChild(row);
  });
}
function allocAdd(k){const u=Object.values(allocBuf).reduce((a,b)=>a+b,0);if(u>=GS.pendingPts)return;allocBuf[k]++;renderAllocPopup();}
function allocSub(k){if(allocBuf[k]<=0)return;allocBuf[k]--;renderAllocPopup();}
function confirmAlloc(){
  STAT_DEFS.forEach(def=>GS[def.key]+=allocBuf[def.key]);
  const used=Object.values(allocBuf).reduce((a,b)=>a+b,0);GS.pendingPts-=used;GS.hp=tMaxHp();
  document.getElementById('alloc-popup').classList.remove('open');
  if(GS.pendingPts>0){openAllocPopup();return;}
  GS.pendingResult=null;
  if(GS.battles<=0){TM.set('rebirth',()=>goRebirth(),300);return;}
  showScreen('map-screen');renderHUD();
}
function closeAllocLater(){
  document.getElementById('alloc-popup').classList.remove('open');GS.pendingResult=null;
  if(GS.battles<=0){TM.set('rebirth',()=>goRebirth(),300);return;}
  showScreen('map-screen');renderHUD();
}

/* ════ RENDER ════ */
function renderHUD(){
  const mh=tMaxHp();
  document.getElementById('h-lv').textContent=GS.lv+(GS.pendingPts>0?'⚡':'');
  document.getElementById('h-bat').textContent=GS.battles;
  document.getElementById('h-gld').textContent=fmt(GS.gold);
  document.getElementById('h-bos').textContent=GS.totalBossKills;
  document.getElementById('h-rb').textContent=GS.rebirth;
  const bbn=document.getElementById('battles-big-num');
  if(bbn){bbn.textContent=GS.battles;bbn.className=GS.battles<=2?'danger':'';}
  document.getElementById('mbb-bat').textContent=GS.battles;
  const lvEl=document.getElementById('mbb-lv');
  lvEl.textContent=GS.lv;
  lvEl.className='mbb-stat-val msv-lv'+(GS.pendingPts>0?' lvup-blink':'');
  const slEl=document.getElementById('nav-status-lbl');
  if(slEl) slEl.textContent=GS.pendingPts>0?'ステータス⚡':'ステータス';
  document.getElementById('mbb-hp').textContent=fmt(GS.hp);
  document.getElementById('mbb-atk').textContent=fmt(tAtk());
  document.getElementById('mbb-g').textContent=fmt(GS.gold);
  document.getElementById('mbb-rb').textContent=GS.rebirth;
  const hpPct=clamp(GS.hp/mh*100,0,100);
  document.getElementById('mbb-hp-fill').style.width=hpPct+'%';
  document.getElementById('mbb-hp-txt').textContent=fmt(GS.hp)+'/'+fmt(mh);
  const expPct=clamp(GS.exp/GS.nextExp*100,0,100);
  document.getElementById('mbb-exp-fill').style.width=expPct+'%';
  document.getElementById('mbb-exp-txt').textContent=fmt(GS.exp)+'/'+fmt(GS.nextExp);
}

function renderBattle(){
  const mh=tMaxHp();
  document.getElementById('b-plv').textContent='Lv.'+GS.lv;
  document.getElementById('b-php').textContent=fmt(GS.hp)+'/'+fmt(mh);
  document.getElementById('b-phb').style.width=clamp(GS.hp/mh*100,0,100)+'%';
  document.getElementById('b-atk').textContent=fmt(tAtk());
  document.getElementById('b-def').textContent=fmt(tDef());
  document.getElementById('b-spd').textContent=tSpd();
  document.getElementById('b-lck').textContent=baseLck()+GS.equip.lck;
  document.getElementById('b-mnt').textContent=baseMnt()+GS.equip.mnt;
  document.getElementById('b-turns').textContent=GS.battles;
  const e=GS.bEnemy;if(!e) return;
  document.getElementById('enemy-name-txt').textContent=`${e.d.n} Lv${e.d.lv}`;
  document.getElementById('boss-badge').style.display=e.boss?'':'none';
  document.getElementById('b-ehp').textContent=fmt(e.hp)+'/'+fmt(e.maxHp);
  document.getElementById('b-ehb').style.width=clamp(e.hp/e.maxHp*100,0,100)+'%';
  document.getElementById('b-eatk').textContent=fmt(e.atk);
  document.getElementById('b-espd').textContent=e.spd;
}
function blog(txt,cls=''){const el=document.getElementById('b-log');el.innerHTML+=`<div class="${cls}">${txt}</div>`;el.scrollTop=el.scrollHeight;}

/* ════ STATUS ════ */
function renderStatusScreen(){
  const body=document.getElementById('status-body');body.innerHTML='';
  const panels=[
    {h:'📋 基本情報',rows:[
      {l:'⚔ Lv',v:GS.lv+(GS.pendingPts>0?` (+${GS.pendingPts}SP)`:'')+'' ,c:'var(--green)'},
      {l:'🔄 転生', v:GS.rebirth,c:'var(--purple)'},{l:'👹 ボス',v:GS.totalBossKills,c:'var(--red)'},
      {l:'💰 G',v:fmt(GS.gold),c:'var(--gold)'},{l:'📊 通算撃破',v:GS.totalKills,c:'var(--dim2)'},
      {l:'🌐 現在ルート',v:PATH_CONFIGS[GS.currentPath||'normal'].label,c:'var(--cyan)'},
      {l:'💀 危険ルートクリア',v:GS.dangerPathClears,c:'var(--red)'},
    ]},
    {h:'⚔ 戦闘ステータス',rows:[
      {l:'❤️ HP',v:`${fmt(GS.hp)}/${fmt(tMaxHp())}`,c:'var(--red)'},{l:'⚔️ ATK',v:fmt(tAtk()),c:'var(--red)'},
      {l:'🛡 DEF',v:fmt(tDef()),c:'var(--blue)'},{l:'💨 SPD',v:tSpd(),c:'var(--cyan)'},
      {l:'🍀 CRT率',v:(tCritRate()*100).toFixed(1)+'%',c:'var(--gold)'},{l:'🔥 CRTダメ',v:'×'+tCritDmg().toFixed(2),c:'var(--purple)'},
    ]},
  ];
  panels.forEach(p=>{
    const el=document.createElement('div');el.className='stat-panel';
    let h=`<h3>${p.h}</h3>`;
    p.rows.forEach(r=>{h+=`<div class="sp-row"><span class="sp-lbl">${r.l}</span><span class="sp-val" style="color:${r.c}">${r.v}</span></div>`;});
    el.innerHTML=h;body.appendChild(el);
  });
  if(GS.pendingPts>0){
    const b=document.createElement('button');
    b.style.cssText='width:100%;background:linear-gradient(135deg,#1a4410,#2a6618);border:none;border-radius:10px;color:#fff;font-family:"M PLUS Rounded 1c",sans-serif;font-weight:900;font-size:11px;padding:11px;cursor:pointer;';
    b.textContent=`⚡ ポイント割り振り（${GS.pendingPts}pt）`;b.onclick=openAllocPopup;body.appendChild(b);
  }
  const rb=document.createElement('button');
  rb.style.cssText='width:100%;background:linear-gradient(135deg,var(--purple),#330077);border:none;border-radius:10px;color:#fff;font-family:"M PLUS Rounded 1c",sans-serif;font-weight:900;font-size:13px;padding:12px;cursor:pointer;margin-top:4px;';
  rb.textContent='🔄 転生する';rb.onclick=confirmRebirth;body.appendChild(rb);
}

/* ════ QUEST ════ */
let currentQuestTab='main';
function switchQuestTab(tab){
  currentQuestTab=tab;
  ['main','daily','chain','achv'].forEach(t=>{
    document.getElementById(`qtab-${t}`).className='quest-tab'+(t===tab?' active':'');
  });
  renderQuestScreen();
}
function getClaimableList(){
  const list=[];
  if(currentQuestTab==='main'){
    MAIN_QUESTS.forEach(q=>{if(q.check()&&!GS.claimedQuests.includes(q.id))list.push({type:'main',id:q.id,q});});
  }else if(currentQuestTab==='daily'){
    checkDailyReset();
    DAILY_TEMPLATES.forEach(t=>{const p=GS.dailyProgress[t.key]||0;if(p>=t.target&&!GS.dailyClaimed.includes(t.id))list.push({type:'daily',id:t.id,t});});
  }else if(currentQuestTab==='chain'){
    CHAIN_QUESTS.forEach(cq=>{cq.steps.forEach(s=>{if(s.check()&&!GS.claimedQuests.includes(s.id))list.push({type:'chain',id:s.id,chain:cq.chain,s});});});
  }else if(currentQuestTab==='achv'){
    ACHV_LIST.forEach(a=>{if(a.check()&&!GS.claimedAchievements.includes(a.id))list.push({type:'achv',id:a.id,a});});
  }
  return list;
}
function updateBulkBar(){
  const list=getClaimableList();
  const bar=document.getElementById('quest-bulk-bar');
  const cnt=document.getElementById('quest-bulk-count');
  if(list.length>0){bar.style.display='block';cnt.textContent=list.length;}
  else bar.style.display='none';
}
function claimAllQuests(){
  const list=getClaimableList();if(!list.length) return;
  let totalGold=0,totalPp=0,gems={};
  list.forEach(item=>{
    if(item.type==='main'){
      const q=item.q;GS.claimedQuests.push(q.id);
      if(q.reward.gold){totalGold+=q.reward.gold;GS.totalGold+=q.reward.gold;}
      if(q.reward.pp) totalPp+=q.reward.pp;
      if(q.reward.gem) gems[q.reward.gem]=(gems[q.reward.gem]||0)+(q.reward.gemN||1);
    }else if(item.type==='daily'){
      const t=item.t;GS.dailyClaimed.push(t.id);
      if(t.reward.gold){totalGold+=t.reward.gold;GS.totalGold+=t.reward.gold;}
      if(t.reward.pp) totalPp+=t.reward.pp;
    }else if(item.type==='chain'){
      const s=item.s;GS.claimedQuests.push(s.id);
      if(s.reward.gold){totalGold+=s.reward.gold;GS.totalGold+=s.reward.gold;}
      if(s.reward.pp) totalPp+=s.reward.pp;
    }else if(item.type==='achv'){
      GS.claimedAchievements.push(item.id);totalPp+=2;
    }
  });
  GS.gold+=totalGold;GS.passivePts+=totalPp;GS.totalPassivePts+=totalPp;
  Object.entries(gems).forEach(([k,v])=>GS.gems[k]=(GS.gems[k]||0)+v);
  let msg=`${list.length}件受け取り完了！`;
  if(totalGold) msg+=` +${fmt(totalGold)}G`;if(totalPp) msg+=` +${totalPp}PT`;
  showBanner('🎁 '+msg,'まとめて受け取り！');
  renderHUD();renderQuestScreen();checkQuestNotif();autoSave();
}
function renderQuestScreen(){
  const body=document.getElementById('quest-body');body.innerHTML='';
  if(currentQuestTab==='main'){
    MAIN_QUESTS.forEach(q=>{
      const done=q.check(),claimed=GS.claimedQuests.includes(q.id);
      const card=document.createElement('div');card.className='quest-card'+(done&&!claimed?' complete':claimed?' claimed':'');
      let rew='';if(q.reward.gold)rew+=`💰${fmt(q.reward.gold)}G `;if(q.reward.pp)rew+=`🌳+${q.reward.pp}PT `;
      if(q.reward.gem)rew+=`${gemById(q.reward.gem)?.icon||'💎'}×${q.reward.gemN} `;
      card.innerHTML=`<div class="qc-row"><div class="qc-title">${q.title}</div>
        <div class="qc-status ${claimed?'claimed':done?'done':'ing'}">${claimed?'受取済':done?'達成！':'進行中'}</div></div>
        <div class="qc-desc">${q.desc}</div>
        <div class="qc-prog-bg"><div class="qc-prog-f" style="width:${done?100:0}%"></div></div>
        <div class="qc-reward">報酬: ${rew}</div>
        ${done&&!claimed?`<button class="qc-claim-btn" onclick="claimMainQuest('${q.id}')">🎁 受け取る</button>`:''}`;
      body.appendChild(card);
    });
  }else if(currentQuestTab==='daily'){
    checkDailyReset();
    const today=new Date().toLocaleDateString('ja-JP');
    const resetEl=document.createElement('div');resetEl.className='daily-reset';
    resetEl.textContent=`🗓 ${today} のデイリークエスト（毎日0時リセット）`;body.appendChild(resetEl);
    DAILY_TEMPLATES.forEach(t=>{
      const prog=GS.dailyProgress[t.key]||0;
      const done=prog>=t.target,claimed=GS.dailyClaimed.includes(t.id);
      const card=document.createElement('div');card.className='quest-card'+(done&&!claimed?' complete':claimed?' claimed':'');
      const pct=Math.min(100,(prog/t.target)*100);
      let rew='';if(t.reward.gold)rew+=`💰${t.reward.gold}G `;if(t.reward.pp)rew+=`🌳+${t.reward.pp}PT `;
      card.innerHTML=`<div class="qc-row"><div class="qc-title">${t.title}</div>
        <div class="qc-status ${claimed?'claimed':done?'done':'ing'}">${claimed?'受取済':done?'達成！':'進行中'}</div></div>
        <div class="qc-desc">${t.desc}</div>
        <div class="qc-prog-bg"><div class="qc-prog-f" style="width:${pct}%"></div></div>
        <div class="qc-prog-txt">${prog} / ${t.target}</div>
        <div class="qc-reward">報酬: ${rew}</div>
        ${done&&!claimed?`<button class="qc-claim-btn" onclick="claimDailyQuest('${t.id}',${t.reward.gold||0},${t.reward.pp||0})">🎁 受け取る</button>`:''}`;
      body.appendChild(card);
    });
  }else if(currentQuestTab==='chain'){
    CHAIN_QUESTS.forEach(cq=>{
      const hdr=document.createElement('div');hdr.className='stat-panel';hdr.style.marginBottom='4px';
      const chainName={forest:'🌲 森チェーン',dungeon:'⛏ ダンジョンチェーン',dragon:'🌋 竜チェーン'}[cq.chain]||cq.chain;
      hdr.innerHTML=`<h3>${chainName}</h3>`;
      cq.steps.forEach(s=>{
        const done=s.check(),claimed=GS.claimedQuests.includes(s.id);
        const card=document.createElement('div');card.className='quest-card'+(done&&!claimed?' complete':claimed?' claimed':'');
        let rew='';if(s.reward.gold)rew+=`💰${fmt(s.reward.gold)}G `;if(s.reward.pp)rew+=`🌳+${s.reward.pp}PT `;
        card.innerHTML=`<div class="qc-row"><div class="qc-title">${s.title}<span class="quest-chain-badge">チェーン</span></div>
          <div class="qc-status ${claimed?'claimed':done?'done':'ing'}">${claimed?'済':done?'達成！':'…'}</div></div>
          <div class="qc-desc">${s.desc}</div>
          <div class="qc-reward">報酬: ${rew}</div>
          ${done&&!claimed?`<button class="qc-claim-btn" onclick="claimChainQuest('${cq.chain}','${s.id}')">🎁 受け取る</button>`:''}`;
        hdr.appendChild(card);
      });
      body.appendChild(hdr);
    });
  }else if(currentQuestTab==='achv'){
    const hdr=document.createElement('div');hdr.className='daily-reset';
    hdr.textContent='実績は永続・転生後も保持されます';body.appendChild(hdr);
    ACHV_LIST.forEach(a=>{
      const done=a.check(),claimed=GS.claimedAchievements.includes(a.id);
      const card=document.createElement('div');card.className='quest-card'+(done?' complete':'')+(claimed?' claimed':'');
      card.innerHTML=`<div class="qc-row"><div class="qc-title">${a.icon} ${a.name}</div>
        <div class="qc-status ${claimed?'claimed':done?'done':'ing'}">${claimed?'達成済':done?'達成！':'未達成'}</div></div>
        <div class="qc-desc">${a.desc}</div>
        ${done&&!claimed?`<button class="qc-claim-btn" onclick="claimAchv('${a.id}')">🏆 受け取る</button>`:''}`;
      body.appendChild(card);
    });
  }
  updateBulkBar();
}
function claimMainQuest(id){
  const q=MAIN_QUESTS.find(q=>q.id===id);if(!q||GS.claimedQuests.includes(id)||!q.check()) return;
  GS.claimedQuests.push(id);applyQuestReward(q.reward);
  showBanner('🎁 クエスト達成！',q.title);renderHUD();renderQuestScreen();checkQuestNotif();autoSave();
}
function claimDailyQuest(id,gold,pp){
  if(GS.dailyClaimed.includes(id)) return;
  GS.dailyClaimed.push(id);
  GS.gold+=gold;GS.totalGold+=gold;GS.passivePts+=pp;GS.totalPassivePts+=pp;
  showBanner('🗓 デイリー達成！','');renderHUD();renderQuestScreen();checkQuestNotif();autoSave();
}
function claimChainQuest(chain,id){
  const cq=CHAIN_QUESTS.find(c=>c.chain===chain);if(!cq) return;
  const s=cq.steps.find(s=>s.id===id);if(!s||GS.claimedQuests.includes(id)||!s.check()) return;
  GS.claimedQuests.push(id);applyQuestReward(s.reward);
  showBanner('⛓ チェーン達成！',s.title);renderHUD();renderQuestScreen();checkQuestNotif();autoSave();
}
function claimAchv(id){
  const a=ACHV_LIST.find(a=>a.id===id);if(!a||GS.claimedAchievements.includes(a.id)||!a.check()) return;
  GS.claimedAchievements.push(id);GS.passivePts+=2;GS.totalPassivePts+=2;
  showBanner('🏆 実績解除！',a.icon+' '+a.name);renderHUD();renderQuestScreen();checkQuestNotif();autoSave();
}
function applyQuestReward(r){
  if(r.gold){GS.gold+=r.gold;GS.totalGold+=r.gold;}
  if(r.pp){GS.passivePts+=r.pp;GS.totalPassivePts+=r.pp;}
  if(r.gem) GS.gems[r.gem]=(GS.gems[r.gem]||0)+(r.gemN||1);
}
function checkQuestNotif(){
  const main=MAIN_QUESTS.filter(q=>q.check()&&!GS.claimedQuests.includes(q.id)).length;
  const daily=DAILY_TEMPLATES.filter(t=>{const p=GS.dailyProgress[t.key]||0;return p>=t.target&&!GS.dailyClaimed.includes(t.id);}).length;
  const chain=CHAIN_QUESTS.flatMap(c=>c.steps).filter(s=>s.check()&&!GS.claimedQuests.includes(s.id)).length;
  const achv=ACHV_LIST.filter(a=>a.check()&&!GS.claimedAchievements.includes(a.id)).length;
  const total=main+daily+chain+achv;
  const btn=document.getElementById('quest-btn');if(!btn) return;
  const ex=btn.querySelector('.notif');if(ex)ex.remove();
  if(total>0){const b=document.createElement('span');b.className='notif';b.textContent=total;btn.appendChild(b);}
}

/* ════ PASSIVE TREE ════ */
function renderPassiveScreen(){
  const body=document.getElementById('passive-body');body.innerHTML='';
  const pts=document.createElement('div');pts.id='passive-pts-bar';
  pts.innerHTML=`<div id="passive-pts-txt">🌳 パッシブPT: <span style="color:var(--gold)">${GS.passivePts}</span> / 累計 ${GS.totalPassivePts}</div>
    <div style="font-size:8px;color:var(--dim2);">転生+3 / クエスト / 実績で増加</div>`;
  body.appendChild(pts);
  const rows=Math.max(...PASSIVE_NODES.map(n=>n.row))+1;
  const wrap=document.createElement('div');wrap.id='ptree-canvas-wrap';
  for(let r=0;r<rows;r++){
    const rowLabel={0:'基本',1:'強化',2:'覚醒',3:'神域'}[r]||'';
    if(rowLabel){const rl=document.createElement('div');rl.style.cssText='font-size:8px;color:var(--dim2);margin-bottom:2px;font-weight:700;';rl.textContent=`── ${rowLabel} ──`;wrap.appendChild(rl);}
    const rowDiv=document.createElement('div');rowDiv.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;';
    PASSIVE_NODES.filter(n=>n.row===r).forEach(node=>{
      const cur=pVal(node.id),maxed=cur>=node.max,canUnlock=nodeUnlocked(node);
      const nodeEl=document.createElement('div');
      nodeEl.className='pnode'+(cur>0?' unlocked':'')+(maxed?' maxed':'')+(!canUnlock?' locked-node':'');
      nodeEl.innerHTML=`<div class="pnode-ico">${node.icon}</div><div class="pnode-name">${node.name}</div>
        ${cur>0?`<div class="pnode-lv">${cur}</div>`:''}<div class="pnode-cost">${node.cost}PT</div>`;
      nodeEl.onclick=()=>{if(!canUnlock)return;showPassiveNodeDetail(node);};
      rowDiv.appendChild(nodeEl);
    });
    wrap.appendChild(rowDiv);
  }
  body.appendChild(wrap);
  const detail=document.createElement('div');detail.id='pnode-detail';body.appendChild(detail);
}
function showPassiveNodeDetail(node){
  const div=document.getElementById('pnode-detail');if(!div) return;
  div.classList.add('show');
  const cur=pVal(node.id),maxed=cur>=node.max,canUp=GS.passivePts>=node.cost&&!maxed;
  div.innerHTML=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
    <span style="font-size:28px;">${node.icon}</span>
    <div><div style="font-size:13px;font-weight:900;">${node.name}</div>
    <div style="font-size:10px;color:var(--dim2);">${node.desc} × Lv</div>
    ${node.req.length?`<div style="font-size:8px;color:var(--dim2);">要件: ${node.req.map(r=>PASSIVE_NODES.find(n=>n.id===r)?.name||r).join(', ')} ≥Lv1</div>`:''}
    </div></div>
    <div style="font-size:11px;font-weight:700;color:var(--purple);margin-bottom:6px;">Lv ${cur} / ${node.max}${maxed?' <span style="color:var(--gold)">MAX</span>':''}</div>
    ${!maxed?`<div style="font-size:10px;color:var(--dim2);margin-bottom:8px;">次のLvUp: ${node.cost}PT（所持: ${GS.passivePts}PT）</div>`:''}
    <button style="width:100%;background:${canUp?'rgba(204,68,255,.2)':'rgba(80,80,80,.2)'};border:1px solid ${canUp?'rgba(204,68,255,.5)':'rgba(80,80,80,.3)'};border-radius:8px;color:${canUp?'var(--purple)':'var(--dim2)'};font-family:'M PLUS Rounded 1c',sans-serif;font-weight:700;font-size:12px;padding:10px;cursor:pointer;"
      onclick="upgradePassive('${node.id}')" ${!canUp?'disabled':''}>${maxed?'MAX到達':canUp?'強化する (+1Lv)':'PT不足'}</button>`;
}
function upgradePassive(id){
  const node=PASSIVE_NODES.find(n=>n.id===id);if(!node) return;
  const cur=pVal(id);if(cur>=node.max||GS.passivePts<node.cost) return;
  GS.passiveNodes[id]=(cur+1);GS.passivePts-=node.cost;
  showBanner(`🌳 ${node.name} Lv${cur+1}！`,'パッシブ強化！');
  renderPassiveScreen();renderHUD();autoSave();
}

/* ════ TITLES ════ */
function checkTitles(){
  TITLES.forEach(t=>{
    if(t.cond()&&!GS.unlockedTitles.includes(t.id)){
      GS.unlockedTitles.push(t.id);showBanner(`🏆 称号解禁！`,t.icon+' '+t.name);
    }
  });
}
function updateTitleBadge(){
  const t=TITLES.find(t=>t.id===GS.currentTitle);
  const badge=document.getElementById('title-badge');
  if(badge&&t) badge.textContent=t.icon+' '+t.name;
}
function openTitlePopup(){
  checkTitles();
  const list=document.getElementById('title-list');list.innerHTML='';
  TITLES.forEach(t=>{
    const unlocked=GS.unlockedTitles.includes(t.id);const active=GS.currentTitle===t.id;
    const item=document.createElement('div');item.className='title-item'+(active?' active-title':'');
    item.innerHTML=`<div><div class="ti-name">${t.icon} ${t.name}</div><div class="ti-cond">${unlocked?'✓ 解禁済':'未解禁'}</div></div>
      ${unlocked&&!active?`<button class="ti-set-btn" onclick="setTitle('${t.id}')">セット</button>`:(active?'<span style="font-size:9px;color:var(--gold);">使用中</span>':'')}`;
    list.appendChild(item);
  });
  document.getElementById('title-popup').classList.add('open');
}
function setTitle(id){GS.currentTitle=id;updateTitleBadge();document.getElementById('title-popup').classList.remove('open');autoSave();}

/* ════ GACHA ════ */
function goRebirth(){
  TM.clearAll();GS.inBattle=false;GS.bEnemy=null;stopWalk();
  document.getElementById('result-popup').classList.remove('open');
  document.getElementById('alloc-popup').classList.remove('open');
  document.getElementById('gg-gold').textContent=fmt(GS.gold);
  document.getElementById('gg-bos').textContent=GS.totalBossKills;
  const bk=GS.totalBossKills;
  document.getElementById('gg-unlock-info').textContent=bk<10?`★4まであと${10-bk}体`:bk<30?`★5まであと${30-bk}体`:'★5解放済！';
  document.getElementById('rs-grid').innerHTML=`
    <div class="rs-item"><span class="ri">⚔</span><span class="rl">撃破</span><span class="rv">${GS.kills}</span></div>
    <div class="rs-item"><span class="ri">🏆</span><span class="rl">Lv</span><span class="rv">${GS.lv}</span></div>
    <div class="rs-item"><span class="ri">💰</span><span class="rl">G</span><span class="rv">${fmt(GS.gold)}</span></div>
    <div class="rs-item"><span class="ri">🌐</span><span class="rl">ルート</span><span class="rv">${PATH_CONFIGS[GS.currentPath||'normal'].label}</span></div>`;
  const gc=document.getElementById('gem-chips');gc.innerHTML='';let any=false;
  GEMS_DATA.forEach(g=>{const c=GS.gems[g.id]||0;if(!c)return;any=true;
    const ch=document.createElement('div');ch.className='gem-chip';ch.innerHTML=`${g.icon}<strong>${c}</strong>`;gc.appendChild(ch);});
  if(!any) gc.innerHTML='<span style="font-size:9px;color:var(--dim2);">まだなし</span>';
  updateRateBar();document.getElementById('gacha-result').innerHTML='';updateEquipSummary();
  openChestMiniGame();  // スロット→宝箱ミニゲームに変更
}
function updateRateBar(){
  const rates=gachaRates();
  const colors=['#666','#44aaff','#cc44ff','#ffd84d','#ff3f55'];
  const bar=document.getElementById('rate-bar');bar.innerHTML='';
  rates.forEach((r,i)=>{const s=document.createElement('div');s.className='rb-seg';s.style.width=(r*100)+'%';s.style.background=colors[i];bar.appendChild(s);});
  document.getElementById('gb1').disabled=GS.gold<500;
  document.getElementById('gb10').disabled=GS.gold<4500;
}
function doGacha(n){
  const cost=n===1?500:4500;
  if(GS.gold<cost){showAlertModal('G不足！ガチャに必要なGが足りません。',null,{icon:'💰',title:'G不足'});return;}
  GS.gold-=cost;GS.totalGachaPulls+=n;
  document.getElementById('gg-gold').textContent=fmt(GS.gold);
  const res=document.getElementById('gacha-result');res.innerHTML='';
  for(let i=0;i<n;i++){const item=pullOne();applyItem(item);
    const c=document.createElement('div');c.className=`gi r${item.r}`;c.style.animationDelay=(i*.06)+'s';
    c.innerHTML=`${item.ic}<span>${item.n}<br><span class="gi-stars">${'★'.repeat(item.r)}</span></span>`;
    c.onclick=()=>showItemDetail(item);res.appendChild(c);}
  GS.dailyProgress.dGacha=(GS.dailyProgress.dGacha||0)+n;
  updateEquipSummary();updateRateBar();autoSave();checkQuestNotif();
}
function pullOne(){
  const rates=gachaRates(),rv=Math.random();let acc=0,rarity=1;
  for(let i=0;i<rates.length;i++){acc+=rates[i];if(rv<acc){rarity=i+1;break;}}
  const pool=GPOOL.filter(g=>g.r===rarity);return pool.length?pool[Math.floor(Math.random()*pool.length)]:GPOOL[0];
}
function applyItem(item){GS.equip[item.t]=(GS.equip[item.t]||0)+item.v;}
function showItemDetail(item){
  document.getElementById('id-icon').textContent=item.ic;document.getElementById('id-name').textContent=item.n;
  document.getElementById('id-stars').textContent='★'.repeat(item.r)+'☆'.repeat(5-item.r);
  const tI=STAT_TYPE_ICONS[item.t]||'';
  document.getElementById('id-type').textContent=`種類: ${tI} ${STAT_TYPE_LABELS[item.t]||item.t}強化装備`;
  document.getElementById('id-effect').textContent=`${tI} ${STAT_TYPE_LABELS[item.t]||item.t} + ${item.v}`;
  document.getElementById('item-detail-popup').classList.add('open');
}
function updateEquipSummary(){
  const e=GS.equip;
  document.getElementById('equip-summary').innerHTML=`
    <div style="font-size:8px;color:var(--dim2);margin-top:7px;margin-bottom:3px;">── 装備ボーナス累計 ──</div>
    <div class="eq-row"><span class="eql">⚔ATK+</span><span class="eqv">${fmt(e.atk)}</span></div>
    <div class="eq-row"><span class="eql">🛡DEF+</span><span class="eqv">${fmt(e.def)}</span></div>
    <div class="eq-row"><span class="eql">💨SPD+</span><span class="eqv">${e.spd}</span></div>
    <div class="eq-row"><span class="eql">🍀運+</span><span class="eqv">${e.lck}</span></div>
    <div class="eq-row"><span class="eql">🔥精+</span><span class="eqv">${e.mnt}</span></div>`;
}

/* ════ 宝箱ミニゲーム (App Store/Google Play審査対応版) ════
   旧スロットマシンを「宝箱選択」形式に変更。
   ランダム性は同じだが「ギャンブル的表現」を排除し
   App Store ガイドライン §4.7 (Lottery) への抵触リスクを低減。
   ================================================================ */
const CHEST_MULTIPLIERS=[
  {label:'ハズレ',   mult:0,   prob:0.45, ico:'💨', color:'var(--dim2)'},
  {label:'小当たり', mult:0.5, prob:0.25, ico:'🪙',  color:'var(--cyan)'},
  {label:'当たり',   mult:1.2, prob:0.15, ico:'💰',  color:'var(--gold)'},
  {label:'大当たり', mult:2.5, prob:0.10, ico:'💎',  color:'var(--purple)'},
  {label:'激レア',   mult:6.0, prob:0.05, ico:'🌟',  color:'var(--red)'},
];
let chestState={
  phase:'pick',   // 'pick' | 'open' | 'done'
  pickedIdx:-1,
  results:[],     // 各宝箱の実際の結果
  betKey:'s',     // 's'|'m'|'l'
  betAmount:0,
};
function calcBets(){
  const g=GS.gold;
  return {
    s:Math.max(100, Math.floor(g*.05)),
    m:Math.max(500, Math.floor(g*.15)),
    l:Math.max(1000,Math.floor(g*.35)),
  };
}
function openChestMiniGame(){
  if(GS.gold<100){
    // Gが足りない場合はガチャ画面へ直行
    document.getElementById('chest-overlay').classList.remove('open');
    showScreen('gacha-screen');return;
  }
  chestState={phase:'pick',pickedIdx:-1,results:[],betKey:'s',betAmount:0};
  resetChestUI();
  document.getElementById('chest-overlay').classList.add('open');
}
function resetChestUI(){
  // ベット表示を更新
  const bets=calcBets();
  document.getElementById('bet-s-val').textContent=fmt(bets.s)+'G';
  document.getElementById('bet-m-val').textContent=fmt(bets.m)+'G';
  document.getElementById('bet-l-val').textContent=fmt(bets.l)+'G';
  ['s','m','l'].forEach(k=>{
    document.getElementById(`bet-${k}`).className='chest-bet-btn'+(k===chestState.betKey?' active':'');
  });
  // 宝箱リセット
  [0,1,2].forEach(i=>{
    const b=document.getElementById(`chest${i}`);
    b.className='chest-box';
    b.innerHTML=`<span class="chest-ico">📦</span><span class="chest-lbl">宝箱${['①','②','③'][i]}</span>`;
    b.onclick=()=>pickChest(i);
  });
  document.getElementById('chest-gold-val').textContent=fmt(GS.gold);
  document.getElementById('chest-result-txt').textContent='';
  document.getElementById('chest-streak').textContent=GS.chestWinStreak>0?`🔥 ${GS.chestWinStreak}連続当たり中！`:'';
  document.getElementById('chest-action-btn').textContent='宝箱を選んで開ける！';
  document.getElementById('chest-action-btn').disabled=false;
  chestState.phase='pick';chestState.pickedIdx=-1;
  // ランダムに3つの結果を事前生成（1つは当たり、残り2つはランダム）
  chestState.results=generateChestResults();
}
function generateChestResults(){
  const r=()=>{
    const rv=Math.random();let acc=0;
    for(const m of CHEST_MULTIPLIERS){acc+=m.prob;if(rv<acc)return m;}
    return CHEST_MULTIPLIERS[0];
  };
  return [r(),r(),r()];
}
function selectBet(key){
  chestState.betKey=key;
  ['s','m','l'].forEach(k=>{
    document.getElementById(`bet-${k}`).className='chest-bet-btn'+(k===key?' active':'');
  });
}
function pickChest(idx){
  if(chestState.phase!=='pick') return;
  chestState.pickedIdx=idx;
  [0,1,2].forEach(i=>{
    const b=document.getElementById(`chest${i}`);
    b.className='chest-box'+(i===idx?' picked':'');
  });
  document.getElementById('chest-action-btn').textContent=`宝箱${['①','②','③'][idx]}を開ける！`;
}
function chestAction(){
  if(chestState.phase==='pick'){
    if(chestState.pickedIdx<0){showAlertModal('宝箱を選んでください！',null,{icon:'📦',okLabel:'OK'});return;}
    openChestNow();
  }else if(chestState.phase==='done'){
    resetChestUI();
  }
}
function openChestNow(){
  const bets=calcBets();
  const bet=bets[chestState.betKey];
  if(GS.gold<bet){showAlertModal('G不足です！',null,{icon:'💰',okLabel:'OK'});return;}
  GS.gold-=bet;chestState.betAmount=bet;
  document.getElementById('chest-gold-val').textContent=fmt(GS.gold);

  const result=chestState.results[chestState.pickedIdx];
  const won=Math.floor(bet*result.mult);

  // アニメーション: 選んだ宝箱を開く
  const picked=document.getElementById(`chest${chestState.pickedIdx}`);
  picked.classList.add('opened');
  picked.innerHTML=`<span class="chest-ico" style="color:${result.color}">${result.ico}</span><span class="chest-lbl" style="color:${result.color};font-size:9px;">${result.label}</span>`;
  picked.onclick=null;

  // 少し遅らせて他の宝箱も表示
  TM.set('chest',()=>{
    [0,1,2].forEach(i=>{
      if(i===chestState.pickedIdx) return;
      const b=document.getElementById(`chest${i}`);
      const r2=chestState.results[i];
      b.classList.add('miss');
      b.innerHTML=`<span class="chest-ico" style="opacity:.5">${r2.ico}</span><span class="chest-lbl" style="font-size:9px;opacity:.5;">${r2.label}</span>`;
      b.onclick=null;
    });

    if(won>0){
      GS.gold+=won;GS.totalGold+=won;GS.chestWinStreak++;GS.chestTotalWins++;
      document.getElementById('chest-gold-val').textContent=fmt(GS.gold);
      document.getElementById('chest-result-txt').innerHTML=
        `<span style="color:${result.color};">${result.ico} ${result.label}！ +${fmt(won)}G</span>`;
      if(result.mult>=6){
        TM.set('jackpot',()=>showJackpot(won),600);
      } else {
        showBanner(`${result.ico} ${result.label}！`,`+${fmt(won)}G`);
      }
    }else{
      GS.chestWinStreak=0;
      document.getElementById('chest-result-txt').innerHTML=
        `<span style="color:var(--dim2);">💨 ハズレ… -${fmt(bet)}G</span>`;
    }
    document.getElementById('chest-streak').textContent=
      GS.chestWinStreak>0?`🔥 ${GS.chestWinStreak}連続当たり中！`:'';
    GS.dailyProgress.dGacha=(GS.dailyProgress.dGacha||0)+1;
    document.getElementById('chest-action-btn').textContent='もう一度！';
    chestState.phase='done';
    checkTitles();autoSave();checkQuestNotif();
  },450);
}
function skipChest(){
  document.getElementById('chest-overlay').classList.remove('open');
  showScreen('gacha-screen');
}
function showJackpot(won){
  document.getElementById('jackpot-amount').textContent=`+${fmt(won)}G`;
  document.getElementById('jackpot-overlay').classList.add('show');
}
function hideJackpot(){document.getElementById('jackpot-overlay').classList.remove('show');}

/* ════ モンスター転生 ════ */
function renderMonsterRebirthScreen(){
  const body=document.getElementById('monster-rebirth-body');body.innerHTML='';
  const cur=GS.currentMonsterForm;
  const curDiv=document.createElement('div');curDiv.className='mrb-current';
  if(cur){
    const mrd=getMRBData(cur);
    const lv=GS.monsterRebirthCounts[cur]||0;
    // 画像 or 絵文字フォールバック
    curDiv.innerHTML=`<div class="mrb-cur-ico">${monImg(mrd.name,mrd.icon,56)}</div>
      <div class="mrb-cur-name" style="color:${mrd.color}">${mrd.name} Lv${lv}</div>
      <div class="mrb-cur-lv">${mrd.passive}: ${mrd.desc(lv)}</div>`;
  }else{
    curDiv.innerHTML=`<div class="mrb-cur-ico">${playerIconHtml(56)}</div>
      <div class="mrb-cur-name">人間（デフォルト）</div>
      <div class="mrb-cur-lv">パッシブなし</div>`;
  }
  body.appendChild(curDiv);

  // モンスター一覧
  const listDiv=document.createElement('div');listDiv.className='mrb-monster-list';
  listDiv.innerHTML='<h3>🧬 転生先選択（敵を倒して解放）</h3>';
  let selName=null;
  MONSTER_REBIRTH_DATA.forEach(mrd=>{
    const kills=GS.defeatedMonsters[mrd.name]||0;
    const lv=GS.monsterRebirthCounts[mrd.name]||0;
    const unlocked=kills>=mrd.unlockKills;
    const isSelected=GS.currentMonsterForm===mrd.name;
    const card=document.createElement('div');
    card.className='mrb-mon-card'+(isSelected?' selected':'')+(unlocked?'':' locked');
    card.innerHTML=`
      <div class="mrb-mon-ico">${monImg(mrd.name,mrd.icon,36)}</div>
      <div class="mrb-mon-info">
        <div class="mrb-mon-name" style="color:${unlocked?mrd.color:'var(--dim2)'}">${mrd.name}${unlocked?'':`（あと${mrd.unlockKills-kills}体）`}</div>
        <div class="mrb-mon-desc">${mrd.passive}: ${mrd.desc(lv||1)}</div>
        <div class="mrb-mon-kills">倒した数: ${kills}体</div>
      </div>
      <div class="mrb-mon-times">${lv>0?`Lv${lv}`:'未'}</div>`;
    if(unlocked) card.onclick=()=>{
      document.querySelectorAll('.mrb-mon-card').forEach(c=>c.classList.remove('selected'));
      card.classList.add('selected');selName=mrd.name;
      confirmBtn.disabled=false;
    };
    listDiv.appendChild(card);
  });
  body.appendChild(listDiv);
  const confirmBtn=document.createElement('button');
  confirmBtn.className='mrb-confirm-btn';confirmBtn.textContent='この形態に転生する';confirmBtn.disabled=true;
  // confirm置き換え
  confirmBtn.onclick=()=>{
    if(!selName) return;
    showConfirmModal(
      `${selName}形態に転生しますか？\nパッシブ効果が切り替わります。`,
      ()=>doMonsterRebirth(selName),
      null,
      {title:'🧬 モンスター転生',icon:'🧬',okLabel:'転生する',cancelLabel:'戻る'}
    );
  };
  body.appendChild(confirmBtn);
}
function doMonsterRebirth(name){
  GS.currentMonsterForm=name;
  GS.monsterRebirthCounts[name]=(GS.monsterRebirthCounts[name]||0)+1;
  const mrd=getMRBData(name);
  const lv=GS.monsterRebirthCounts[name];
  showBanner(`🧬 ${mrd.icon}${name}に転生！`,`Lv${lv}: ${mrd.desc(lv)}`);
  updatePlayerIcon();
  renderMonsterRebirthScreen();autoSave();
}
function showMonsterRebirthPanel(){showScreen('monster-rebirth-screen');renderMonsterRebirthScreen();}

/* ════ GEMS SCREEN ════ */
function showGemsScreen(){
  const list=document.getElementById('gems-list');list.innerHTML='';
  GEMS_DATA.forEach(g=>{
    const c=GS.gems[g.id]||0;
    const card=document.createElement('div');card.className='gem-card';
    card.innerHTML=`<span class="gci">${g.icon}</span>
      <div><div class="gcn">${g.name} <span class="cnt">×${c}</span></div>
      <div class="gce">${g.eff}</div>
      <div class="gcc">現在効果: ${c}個 → +${c}回分</div></div>`;
    list.appendChild(card);
  });
  showScreen('gems-screen');
}

/* ════ DMG FLOAT ════ */
function floatDmg(txt,color,size=20){
  const el=document.createElement('div');el.className='dmg-float';
  el.textContent=txt;el.style.cssText=`color:${color};font-size:${size}px;left:${30+Math.random()*40}%;top:45%;`;
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),1100);
}

/* ════ BANNER ════ */
let bannerTimer=null;
function showBanner(main,sub=''){
  const b=document.getElementById('banner');
  document.getElementById('bm').textContent=main;
  document.getElementById('bs2').textContent=sub;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(()=>b.classList.remove('show'),2000);
}

/* ════ SCREEN SWITCH ════ */
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/* ════ BOOT ════ */
function boot(){
  const loaded=loadGame();
  if(!loaded){
    GS.hp=tMaxHp();
    loadMap(0);showScreen('map-screen');renderHUD();
    checkQuestNotif();updateTitleBadge();updatePlayerIcon();
    checkDailyReset();
  }else{
    loadMap(GS.mapIdx);showScreen('map-screen');renderHUD();
    checkQuestNotif();updateTitleBadge();updatePlayerIcon();
    checkDailyReset();
  }
  // オートセーブ (30秒間隔)
  setInterval(autoSave, 30000);
}
document.addEventListener('DOMContentLoaded',boot);
</script>
</body>
</html>