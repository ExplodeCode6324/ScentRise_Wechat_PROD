# ScentRise WeChat

## 小程序与服务端版本

仓库根目录保留 Flask API 和网页管理端，云托管沿用根目录的 Dockerfile。小程序项目位于 `frontend/`，由独立 CI 检查，`.dockerignore` 排除客户端文件。部署触发规则由云托管单独管理，推送前按 #4 核对分支和触发范围。

1. 使用 Node.js 24，在仓库根目录运行 `npm ci --prefix frontend/miniprogram --ignore-scripts` 和 `node frontend/tools/check-frontend.cjs`。微信开发者工具导入 `frontend/` 后构建 npm、编译、真机验证。私有配置和构建产物留在本机。
2. 每次发布在跟踪 Issue #3 记录客户端版本、对应完整 Git 提交、服务端提交与发布记录、旧版兼容验证、试用结论及上一可恢复版本。按实际发布分别更新。前端先提交体验版供 Master 验收，再办理管理员审核与发布。后端在云托管按已审提交构建并核实实际运行版本。
3. 需要恢复时，在干净的修复分支上选定上次确认的统一仓库提交，先用 `git ls-tree <commit> frontend` 确认存在该目录，再执行 `git restore --source=<commit> --staged --worktree -- frontend/`，检查差异并重跑验证。按 AGENTS.md 提交回退 PR。已发布的小程序需在公众平台核对可回退版本或重新提审。服务端按 #4 核对镜像、配置与数据库兼容性后单独回退。

首次导入见 #17。来源提交 `07955c060983d3d12aa310154ee5a36c28c4df37` 的历史保存在离线备份中。统一仓库首次导入提交的 `frontend/miniprogram` 树应为 `8540884e9745529a5c65c784706a4c3d1e07b97e`，`frontend/project.config.json` 对象应为 `de5e6226fff8edab05dbfc2ed9379f0a440e7b24`。正式版对应关系以微信后台发布记录核验为准。

## Backend

Flask backend for the ScentRise mini-program and administration console. The
admin console is served at `/admin/`; health probes are `/healthz` and
`/readyz`.

## Required configuration

Backend credentials and cloud identifiers have no source-code defaults. Configure these
as secret/environment variables in WeChat CloudBase:

| Variable | Required | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | yes | Long random admin-session signing secret |
| `DATABASE_URL` | one database option | Full SQLAlchemy URL |
| `MYSQL_USERNAME` | if no `DATABASE_URL` | MySQL username |
| `MYSQL_PASSWORD` | if no `DATABASE_URL` | MySQL password |
| `MYSQL_ADDRESS` | if no `DATABASE_URL` | `host:port` |
| `MYSQL_DBNAME` | no | Defaults to `scentrise` |
| `TCB_ENV_ID` | for uploads | CloudBase environment ID |
| `CDN_BASE` | for uploads | HTTPS object-storage CDN base URL |
| `WECHAT_ACCESS_TOKEN` | one upload auth option | Existing WeChat access token |
| `WECHAT_APPID` / `WECHAT_APPSECRET` | one upload auth option | Token retrieval credentials |
| `REQUESTS_CA_BUNDLE` | no | Custom CA bundle path; TLS verification stays enabled |
| `PORT` | no | Container port, defaults to `8080` |

Optional safety limits: `JWT_EXP_HOURS` (8), `MAX_CONTENT_LENGTH` (12 MiB),
`MAX_IMAGE_BYTES` (10 MiB), and `MAX_IMPORT_ROWS` (5000).

Do not enable `AUTO_CREATE_DATABASE` or `AUTO_CREATE_TABLES` in production.

## Local development and tests

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements-dev.txt
export TESTING=1
export DATABASE_URL=sqlite:///local.db
export JWT_SECRET="replace-with-a-long-random-test-secret"
export AUTO_CREATE_TABLES=1
pytest -q
flask --app wxcloudrun run --port 8080
```

An administrator is never created automatically. For an intentional first-time
setup, run the migration and then use the guarded utility:

```bash
flask --app wxcloudrun db upgrade
ALLOW_ADMIN_SEED=1 INITIAL_ADMIN_USERNAME=admin \
INITIAL_ADMIN_PASSWORD='a-unique-strong-password' python seed_admin.py
```

The password must contain 12–72 characters and is never printed. Rotate the
currently deployed default password before exposing a new release.

## Product import contract

The administration console accepts these equivalent headers:

- name: `产品名称`, `名称`, `productName`
- model: `产品型号`, `型号`, `productModel`
- series: `产品系列`, `productSeries`
- description: `产品简介`, `产品描述`, `productDesc`
- optional English name: `英文名称`, `productEnglishName`

The first worksheet row is always treated as the header and data starts on row
two. Import is a two-step operation. `/api/admin/import/preflight` validates the
file, reports create/update/no-change counts, and returns a plan hash. Invalid
rows are reported and skipped while all other eligible rows still commit in one
transaction. For duplicate models inside the workbook, the administrator can
either use the last row or skip every row for that duplicate model. For models
already in the database, the administrator can update them or skip them; either
choice still imports the remaining eligible rows. Empty English-name/description
cells do not overwrite existing values by default, and blank tag cells preserve
existing usage tags. The database primary key is the numeric `id`; product model
is the globally unique business key used to match imports.

## Production rollout

Release baseline, commit/image/configuration/migration evidence, CI gates and rollback:
[release baseline and rollback](docs/deployment/release-baseline.md).
The baseline candidate is pending review; this change does not deploy or switch production.

1. Back up MySQL and inspect duplicate category names.
2. Configure all required secret variables and set the service container port
   to `8080`.
3. Run `flask --app wxcloudrun db upgrade` against the target database.
4. Build and deploy the Docker image. Gunicorn runs as an unprivileged user.
5. Verify `/healthz`, `/readyz`, public down/draft visibility, admin login,
   import preflight, and a small controlled import before the full workbook.
6. Rotate the admin password and `JWT_SECRET` if either legacy default was ever
   used.

`schema.sql` is only a non-destructive new-install bootstrap. Existing databases
must use migrations; it never drops tables or inserts users/data.
