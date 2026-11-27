# 数学ヒント表示アプリ

`問題集.md` の問題・解答・難所・ヒントを、iPad mini（横向き）やPCで読むための静的Webアプリです。

## 起動

- `index.html` をブラウザで開くと、同梱時点のMarkdownを表示します。
- GitHub PagesやローカルWebサーバーで開くと、`問題集.md` を読み込みます。Markdownを更新するだけで内容が反映されます。
- Markdownの構造は `## 例題...` → `### 問題 / 解答 / 難所 / ヒント` → `#### 標準語 / 関西弁` → `##### Point / Teach / Bottom-out` です。
- 各本文はMarkdownから切り出した原文をそのまま描画します。数式はKaTeXで表示します。

## 音声ファイル

録音済みMP3を次の規則で `audio/` 直下に配置すると、「音声を再生」ボタンで聞けます。**音声ファイルは同梱していません。**

```text
audio/
  例題002-1-standard-Point.mp3
  例題002-1-standard-Teach.mp3
  例題002-1-standard-Bottom-out.mp3
  例題002-1-kansai-Point.mp3
  例題002-1-kansai-Teach.mp3
  例題002-1-kansai-Bottom-out.mp3
  例題002-2-standard-Point.mp3
  ...
```

ファイル名は **`{問題ID}-{話し方}-{ヒント段階}.mp3`** です。

- 問題ID：Markdownの `##` 見出しをそのまま使用（例：`例題002-1`）
- 話し方：`standard` または `kansai`
- ヒント段階：`Point`、`Teach`、`Bottom-out`（大文字・小文字を区別）

問題・話し方・ヒント段階を切り替えると、再生を停止し、新しい選択に対応する音声ファイルが再生されます。MP3が配置されていない場合は、画面にメッセージが表示されます。

## 注意事項

- `例題205-1` の解答中に参照される画像 `例題205-1.jpeg` は提供されていません。同じ階層に配置すると表示されます。
- Markdownと数式の表示にはCDNからMarkdown-it・KaTeXを読み込むため、ネットワーク接続が必要です。
- `index.html` を直接開いた場合は埋め込み済みMarkdownを表示します。ローカル編集を即座に反映させるには `python -m http.server 8000` でWebサーバーを起動してください。
