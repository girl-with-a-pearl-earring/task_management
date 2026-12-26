# データ設計

## ER図

```mermaid
erDiagram
  lists ||--o{ cards : "含む"
  lists {
    integer id PK "リストの番号"
    text name "ToDo・作業中・完了"
    integer position "左からの表示順"
  }
  cards {
    integer id PK "カードの番号"
    integer list_id FK "所属するリスト"
    text title "タイトル（必須）"
    text description "説明文（任意）"
    text priority "優先度（高・中・低）"
    text due_date "期限（任意）"
    integer position "リスト内の順番"
    text created_at "作成日時"
    text updated_at "更新日時"
  }
```

- 1つのリストには0枚以上のカードが入り、カードは必ず1つのリストに属する
- 3つのリストは、アプリの初回起動時に登録する
- 利用者は1人、ボードは1つなので、どちらもテーブルを作らない

[← 要件定義書へ戻る](requirements.md)
