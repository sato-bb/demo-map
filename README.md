# Iraira Stick Socket MVP

コントローラー画面とディスプレイ画面を分けた、イライラ棒風ゲームのMVPです。

## 起動

```bash
npm install
npm run dev
```

## URL

- Controller: http://localhost:3000/controller
- Display: http://localhost:3000/display

## 仕様

- コントローラー側でプレイ操作
- 安全なスタート地点からカーソルが出たらゲーム開始
- 細い道から外れるとゲームオーバー
- 壁に接触したらディスプレイが震える演出
- ゴール地点に到達するとクリア
- RESETで初期状態に戻す
- Socket.IOでコントローラーとディスプレイをリアルタイム同期

## 調整しやすい場所

- `public/controller/controller.css`: コントローラー側の見た目
- `public/controller/controller.js`: 迷路判定、マウス操作
- `public/display/display.css`: ディスプレイ側の見た目、震え演出
- `public/display/display.js`: ディスプレイ側の状態表示
- `src/gameState.js`: ゲーム状態
- `src/socket.js`: Socket.IOイベント

## 当たり判定について

MVPではSVGの`path`を使い、マウス位置と道の中心線との距離で判定しています。

- 道幅: `PATH_WIDTH`
- ゴール判定距離: `GOAL_RADIUS`
- スタート判定距離: `START_RADIUS`

`controller.js`内の値を変えると難易度を調整できます。
