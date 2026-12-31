# GBA 大富翁 繁體中文化

適用 `Monopoly (Europe) (En,Fr,De,Es)`，SHA-256：
`12095abd84a66c972b0a5390a04984c585cb76476c66047fa55a9d867ccf9638`

這裡只有修補檔和翻譯原始碼，**不含遊戲 ROM**，請自備原版。

## 直接玩

https://ucom636836.github.io/CN/monopoly-gba-zh/

1. 房主選一次原版歐版 ROM，之後按「開始遊戲」就能玩。ROM 只留在自己的瀏覽器，不會上傳。
2. 語言選 English，加入兩位真人玩家，按「建立房間」。
3. 把邀請連結傳給朋友，朋友不需要 ROM。
4. 換人時，房主按「交給 2P」或「收回 1P」。

房間配對使用 PeerJS 的公開伺服器，畫面和按鍵由兩台裝置直接傳送，必要時經由 PeerJS 的中繼伺服器。

## 自己套用到 ROM

```
python apply.py 原版.gba 中文版.gba
```

進遊戲後，語言請選 English。

## 修改翻譯並重建

翻譯文字在 `translation/` 的 `main.txt`、`help.txt`、`heads.txt`、`sites.txt`。暫停選單和棋盤圖案由 `graphics.py` 重畫。
先執行 `pip install keystone-engine capstone`，把環境變數 `MONOPOLY_ROM` 設為原版 ROM 的路徑，再執行：

```
python translation/build.py
```

會產生 `Monopoly-zh-TW.gba` 和 `monopoly-zh.data`。

## 尚未中文化

製作名單、MONOPOLY 商標、遊戲狀況頁小棋盤上的 TAX 圖示，以及法國、西班牙、德國棋盤的圖案字。玩家名字只能輸入英文字母。

## 授權

中文字型為 Fusion Pixel 10px，採 SIL OFL 1.1，見 `translation/font/OFL.txt`。
模擬器為 [mGBA WebAssembly 2.7.1](https://github.com/thenick775/mgba/tree/feature/wasm)，採 MPL-2.0。PeerJS 採 MIT，見 `peerjs-LICENSE.txt`。
