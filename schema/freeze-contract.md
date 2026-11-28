# Schema 冻结契约（小生服宝 LifePal · 跨病种肿瘤与重疾生活服务工作台）

- 冻结迁移文件：`schema/0001_initial.sql`
- 全量镜像文件：`schema/schema.sql`
- SHA-256：`e828fdb51a4a5601739b3823ccaedef8875df9f13555f95a40ab36d5766b6b1e`
- 冻结日期：`2026-11-28`

## 不可变契约

1. `0001_initial.sql` 冻结后禁止原地修改，后续变更只能新增 `0002_*.sql` 增量迁移。
2. `schema/schema.sql` 必须与 `schema/0001_initial.sql` 保持逐字节一致。
3. 全库 25 张表严禁出现任何主观判断类、核保承诺类或入选资格类列名；门特/门慢认定、异地备案、双通道电子处方、商保/惠民保批单与基金会买赠规则仅原话照录。
4. 所有私密敏感表均带 `is_private` 字段（`feelings_logs` 缺省为 `1`），看板摘要 / 办理清单导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制隔离。
