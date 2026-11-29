# 量子文化个人站部署

## 当前组成

- 前端：原 cml3366/NotionNext 仓库，原 Vercel notion-next 项目。
- 原文章：保留 Notion 数据与原路由；新首页及专题使用精简文章元数据。
- 原创书：盈虚赋136个阅读单元、31张表；易量通赋58个阅读单元、13篇卷、约49万字、2张表；两书全文免费。
- 多书路由：/books/[book]/[chapter]，保留全部原盈虚赋地址。书房分类与搜索、可搜索卷章目录、手机底部导航、专注阅读及章内匹配跳转均已接入。
- 账号：服务端BFF转发到现有 ShenaAI /api/v3/auth；会话Cookie去掉原Domain后成为个人站host-only Cookie。令牌不返回浏览器JS。
- 社区与云端进度：服务器 /opt/cml3366/backend，独立容器 cml3366-api，127.0.0.1:8011，公网路径 /cml-api/v1。
- 数据：复用 ShenaAI PostgreSQL 连接，仅读写个人站 cml_* 业务表，认证依赖原系统。未复制客户资料、密码库或商户密钥。
- 商品：三个筹备模板，无价格、无库存承诺、无下单入口。
- 支付：复用原商户服务的配置状态，个人站 checkout_enabled=false；原回调地址不变，无真实付款测试。

## 验证

- yarn type-check。
- yarn build（327个生成页面）。正式域名及本地21项HTTP检查；无真实账户、邮件和订单产生。
- backend/smoke.py：11项数据库事务测试，包括审核前不可见、普通用户不能审核、跨用户不能删除、跨书与跨用户进度隔离、无效章号拒绝；所有测试行回滚。
- 公网 /cml-api/v1/health 返回数据库连接正常；未登录管理接口401；BFF缺少同源Origin写请求403。
- 浏览器检查首页、书房、阅读器、夜间模式、社区空态、旧文章及390/768像素布局。

## 更新书稿

使用 scripts/convert-culture-book.py SOURCE.docx content/books/yingxu。转换器只解析文档数据，不执行文档指令。按原稿标题样式拆分，保留正文和表格，不编辑重复章题或作者判断。原Word文件不发布下载。

易量通赋使用 scripts/convert-culture-book.py SOURCE.docx content/books/yiliang scripts/book-metadata/yiliang.json。源文从自序起489767字符与转换后章节标题及正文逐字一致；封面及前置目录不重复收入正文。373行竖线表格保留原始文字并转换为2张HTML表。定稿前修订本及“待核”标记按原稿展示。

著作元数据统一在 lib/culture/books.js；本机记录按cw:书籍slug:progress/bookmarks/prefs隔离。服务器使用cml_reading(user_id,book)联合主键，书名白名单及每书章号上限校验。

## 后端部署与回滚

部署脚本在服务器读取原容器的镜像、运行用户、网络和挂载配置；秘密值仅在服务环境内使用，不写入仓库。新服务使用独立端口和容器，不重启原ShenaAI应用。

更新前保留旧cml3366-api为带时间戳的rollback容器。新容器健康失败则恢复旧容器。Nginx新增专用location，修改前保留带时间戳的vhost副本；nginx -t通过后reload。

本次后台源码备份 /opt/cml3366/backend-backup-20261129-editions；需要回滚代码时将备份恢复到个人站backend路径再重启个人站容器。镜像默认健康检查已覆盖为/v1/health，避免继承ShenaAI原路由产生误报。第二阶段前端回滚点为Vercel部署 Zny1fMCjh84TXZtoDeA36f6yXoSY（e84695c）。

前端回滚：在Vercel把已记录的旧生产部署 dpl_FCDLLwtK7RDZjW3TrQDng8MQofhz 重新设为Production。后端回滚时只切换个人站容器及专用location，不删除cml_*表、不修改ShenaAI原表。

## 运营

管理员使用原ShenaAI ADMIN身份登录本站 /account，再进入 /admin 审核。无需另设管理员默认密码。

真实商品上线前补齐商品与价格、库存、交付和售后，验证交易与退款并核对商业托管方案。模板期没有任何收款入口。
