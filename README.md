# 出版物备案审查

登记出版物备案信息，审读文稿内容与题材分类，按审读结论决定发行许可。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 出版物登记 | `pub_register` | 出版物登记 | 书名、作者、预计印数 |
| 内容审读 | `content_review` | 内容审读 | 审读范围、突出问题、审读结论 |
| 题材复核 | `topic_check` | 题材复核 | 题材分类、敏感等级、复核结论 |
| 书号分配 | `isbn_assign` | 书号分配 | 申请书号、分配结果、分配日期 |
| 格式检查 | `format_review` | 格式检查 | 检查项目、检查结论、检查日期 |
| 作者信息 | `author_info` | 作者信息 | 作者姓名、身份证号、任职单位 |
| 版权核实 | `copyright_check` | 版权核实 | 版权类型、权利人、授权期限 |
| 勘误备案 | `correction_log` | 勘误备案 | 勘误编号、更正内容、备案日期 |
| 样书送检 | `print_sample` | 样书送检 | 样书编号、送检日期、检测结论 |
| 版本记录 | `edition_log` | 版本记录 | 版本号、修订说明、出版日期 |
| 引进版权 | `foreign_rights` | 引进版权 | 外方名称、原版名称、合同期限 |
| 涉外出口 | `abroad_export` | 涉外出口 | 出口国家、出口数量、审批状态 |
| 审读员调度 | `reviewer_mgr` | 审读员调度 | 审读员姓名、专长领域、分配稿件 |
| 期刊管理 | `periodical_log` | 期刊管理 | 刊名、刊期、发行范围 |
| 申诉处理 | `appeal_case` | 申诉处理 | 申诉编号、申诉事项、处理结论 |
| 年度统计 | `year_report` | 年度统计 | 统计年度、出版总量、通过率 |
| 政策告知 | `policy_notice` | 政策告知 | 政策名称、发布部门、生效日期 |
| 档案封存 | `proof_archive` | 档案封存 | 档案编号、封存日期、保管期限 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `pub-filing-review-webaq10080:entries` 这一项，或调用 `resetModule(模块)`。

## 编辑材料

在业务模块展开编辑材料，选择来源记录和材料名称，录入正文。可使用段落、换行、粗体、斜体进行排版。送交后，接收岗位打开收件夹，选择要办理的业务记录并采用。办理结果写入对应记录的状态和备注。已送材料可另拟新稿，也可下载稿笺交给另一台设备的接收岗位导入。稿笺/1 仅包含当次材料，不含整份业务台账。材料历史保存在本机浏览器中。
