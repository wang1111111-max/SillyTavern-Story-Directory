# 剧情阅读器版本管理

- main 对应 GitHub 正式仓库。发布前先核对改动、测试及版本号。
- develop 用于日常开发。功能较大时从这里创建 feature/功能名 分支。
- feature/reader-chats 保存聊天切换的初版。v1.7.19-preview.1 为只读存档实验，动态小剧场尚未兼容。
- v1.7.18 是本次整理时的正式版。更早的标签依据 GitHub 历史中每个 manifest.json 版本号最后一次出现的提交补建。

## 日常操作

在开发目录运行以下命令查看当前进度。

    git status -sb
    git log --oneline --decorate --graph --all -15
    git diff main...develop --stat

开发前用 git switch -c feature/功能名 创建分支。完成后选择需要的文件用 git add 暂存，检查 git diff --cached，再用 git commit 提交。安装开发依赖 npm install 后可以运行 npm test。确认通过后切回 develop 并合并功能分支。

## 查看旧版本

    git tag --sort=-v:refname
    git worktree add --detach ../Story-Directory-review v1.7.18

这样可以单独查看旧版，保留正在开发的文件。已公开的提交需要撤销时，优先用 git revert 创建反向提交。

## 备份恢复

在备份文件所在目录解压后运行以下命令。恢复目录应为新目录。

    git clone -b develop Story-Directory.bundle Story-Directory-restored
    cd Story-Directory-restored
    git branch main origin/main
    git branch feature/reader-chats origin/feature/reader-chats
    git remote set-url origin https://github.com/wang1111111-max/SillyTavern-Story-Directory.git
    git fetch origin

备份只包含生成时已提交的内容。以后在开发目录运行 git bundle create ../Story-Directory.bundle --branches --tags HEAD 可以重新生成。
