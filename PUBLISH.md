# 发布本设计基线

GitHub 仓库路径使用 `L-core-dev-team/Nine-cloud-Genesis-of-Destiny`，展示名 `Nine-cloud: Genesis of Destiny`。当前会话未取得新建仓库操作能力，远端未创建/未推送。使用组织有建仓权限的 GitHub 登录账号；不要把凭据发送到聊天。

解压发行包，进入根目录；若从普通 ZIP 解压（不含 .git），运行：

```sh
git init -b main
git add .
git commit -m "docs: establish JX-FATE-01 Genesis of Destiny design baseline"
gh auth status
gh repo create L-core-dev-team/Nine-cloud-Genesis-of-Destiny --public --description "Nine-cloud: Genesis of Destiny | 九霄·万象生 | AI-native emergent destiny gameplay R&D" --source=. --remote=origin --push
```

如果目标已经存在，停止 create，先核对所有者、可见性和内容，不覆盖或强推。发布后运行 `gh repo view L-core-dev-team/Nine-cloud-Genesis-of-Destiny --json nameWithOwner,visibility,defaultBranchRef,url`，再 `git ls-remote origin refs/heads/main` 与 `git rev-parse HEAD` 比对，最后将真实结果登记 STATUS。组织设置可能限制公开仓创建；需组织管理员实际授权。许可证未选，不自动附加 LICENSE。
