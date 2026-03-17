/*:
 * @target MZ
 * @plugindesc [v1.0] Tile ID/Region viewer overlay for Playtest (shows tileId per layer under mouse).
 * @author Code42
 *
 * @help
 * Playtest専用のデバッグ表示です。
 * 画面左上に、マウス（またはタップ位置）のマップ座標と tileId(レイヤ0-3)、regionId、terrainTag を表示します。
 *
 * 使い方:
 * 1) プラグインをON
 * 2) テストプレイ
 * 3) マウスを乗せたマス（タップした位置）の tileId が表示されます
 *
 * メモ:
 * - 本番ビルドには影響させないため、テストプレイ時のみ表示します。
 * - タイルIDを教えてくれれば、こちらでMap015.jsonを“完璧に”組み立てられます。
 */

(() => {
  "use strict";

  const isPlaytest = () => {
    try {
      return Utils && Utils.isOptionValid && Utils.isOptionValid("test");
    } catch (e) {
      return false;
    }
  };

  if (!isPlaytest()) return;

  class Window_TileIdViewer extends Window_Base {
    initialize() {
      const rect = new Rectangle(0, 0, 520, 140);
      super.initialize(rect);
      this.opacity = 180;
      this._lastText = "";
      this.refresh();
    }

    update() {
      super.update();

      const sx = TouchInput.x;
      const sy = TouchInput.y;

      const x = $gameMap.canvasToMapX(sx);
      const y = $gameMap.canvasToMapY(sy);

      if (x < 0 || y < 0 || x >= $gameMap.width() || y >= $gameMap.height()) return;

      const t0 = $gameMap.tileId(x, y, 0);
      const t1 = $gameMap.tileId(x, y, 1);
      const t2 = $gameMap.tileId(x, y, 2);
      const t3 = $gameMap.tileId(x, y, 3);
      const regionId = $gameMap.regionId(x, y);
      const terrainTag = $gameMap.terrainTag(x, y);
      const tilesetId = $gameMap.tilesetId();
      const mapId = $gameMap.mapId();

      const text =
        `Map:${mapId}  Tileset:${tilesetId}\n` +
        `Pos x:${x} y:${y}\n` +
        `tileId z0:${t0}  z1:${t1}\n` +
        `tileId z2:${t2}  z3:${t3}\n` +
        `region:${regionId}  terrainTag:${terrainTag}`;

      if (text !== this._lastText) {
        this._lastText = text;
        this.refresh();
      }
    }

    refresh() {
      this.contents.clear();
      this.drawTextEx(this._lastText, 6, 0);
    }
  }

  const _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
  Scene_Map.prototype.createAllWindows = function () {
    _Scene_Map_createAllWindows.call(this);
    this._tileIdViewerWindow = new Window_TileIdViewer();
    this.addWindow(this._tileIdViewerWindow);
  };
})();
