# 发布记录与克隆入口

本仓已于 2026-12-01 发布为公开仓：[Nine-cloud-Genesis-of-Destiny](https://github.com/L-core-dev-team/Nine-cloud-Genesis-of-Destiny)。默认分支 main；原始基线 071669da3d0bbf24b337131725e4203e3f83123b，发布状态提交 27b87391885143b8092a1c76a978f4a9950f72db。后续实际 HEAD 请实时查询。不要重新建仓或覆盖历史。

新接任者：

```sh
git clone https://github.com/L-core-dev-team/Nine-cloud-Genesis-of-Destiny.git
cd Nine-cloud-Genesis-of-Destiny
git fetch origin
git status
git log -3 --oneline
python scripts/verify_design.py
```

已有工作树先检查未提交改动，再按正常 Git 流程同步；不强推。进入 [接任任务书](docs/execution/HANDOFF.md)。历史发布证据见 [STATUS](docs/execution/STATUS.md)。许可证未裁决；不自动附加 LICENSE，不将公开可读视作可任意复制。不要把凭据发到聊天或提交。
