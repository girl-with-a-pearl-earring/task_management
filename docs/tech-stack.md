# 技術選定

以下は提案段階の案で、実装を始める前に確定します。

```mermaid
flowchart LR
  front["フロントエンド<br>HTML / CSS / JavaScript"] -->|"操作の内容"| back["バックエンド<br>Node.js + Express"]
  back -->|"読み書き"| db[("DB<br>SQLite")]
  db -->|"データ"| back
  back -->|"結果（JSON）"| front
```

| 対象 | 案 | 選んだ理由 | ほかの候補と見送った理由 |
|---|---|---|---|
| フロントエンド | HTML / CSS / JavaScript | 画面が少なく、Webの基本を学べる | React：便利だが、v1の規模では覚えることが増える |
| ドラッグ&ドロップ | SortableJS | 移動と並び替えの両方に対応している | 自作：並び順の計算や表示の調整に手間がかかる |
| バックエンド | Node.js + Express | フロントエンドと同じJavaScriptで書ける | Python + FastAPI：言語を2つ学ぶ必要がある |
| DB | SQLite | 1つのファイルで動き、DBサーバーの準備がいらない | PostgreSQL：複数人での利用に強いが、1人用には準備が多い |

## 制約

- 自分のPCでサーバーを起動している間だけ使える
- 別の端末からは使えない
- DBのファイルを削除すると、タスクも消える

[← 要件定義書へ戻る](requirements.md)
