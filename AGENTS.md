# Agent 工作指南

开工前阅读[工程 Wiki](.wiki/index.md)和[仓库约定](CLAUDE.md)。

## mdkit.cn 生产发布

- 只在用户明确要求发布或回滚 `mdkit.cn` 时执行对应操作。发布前核对完整 Git SHA 已进入远端 `main`，并确认该提交的 CI 已通过。
- 通过[生产发布工作流](.github/workflows/deploy-mdkit-production.yml)操作。`build-only` 把演练包发布到公开的 GitHub 预发布版本，`deploy` 和 `rollback` 更新生产目标版本。回滚使用上一成功发布的 `mdkit-<run_id>-<run_attempt>`，复用原发布包。

```bash
gh workflow run deploy-mdkit-production.yml --ref main -f operation=deploy -f commit="$confirmed_sha"
gh workflow run deploy-mdkit-production.yml --ref main -f operation=build-only -f commit="$confirmed_sha"
gh workflow run deploy-mdkit-production.yml --ref main -f operation=rollback -f release="$previous_release"
```

- 记录本次运行的 URL 和 ID。如果触发结果缺少 URL，按操作、目标提交或版本和触发时间定位这次运行。使用 `gh run watch "$run_id" --exit-status` 跟进。发布或回滚成功需要工作流通过，并且[线上版本清单](https://mdkit.cn/release.json)的 `release` 和完整 `commit` 都与目标一致。公网检查超时按待验收汇报，并给出运行链接及已核实的线上版本。
- GitHub Pages 使用现有站点工作流，npm 包发布按[提交与发布惯例](CLAUDE.md#提交与发布惯例)执行。`mdkit-*` 标签由正式站工作流生成，用来定位站点产物。
