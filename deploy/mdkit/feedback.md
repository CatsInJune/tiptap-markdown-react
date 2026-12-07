# mdkit.cn 文档评价

读者可以匿名评价当前页面。「需改进」会立即记票，之后可补充最多 500 字的原因。同一浏览器对同一页面、同一语言的改选会更新原评价。读者看到提交结果，维护者在服务器上查看汇总和留言。

## 本地体验

从仓库根目录启动服务，开发数据写入临时目录。

```sh
python3 deploy/mdkit/feedback.py serve --db /tmp/mdkit-feedback.sqlite3
```

在另一终端的仓库根目录启动文档站。Vite 会将同源反馈请求代理到 `127.0.0.1:8765`。

```sh
VITE_DOC_FEEDBACK_URL=/api/doc-feedback npm --prefix site run dev
```

打开 Vite 显示的网址，在文档页提交一次评价，然后可以检查这次提交。

```sh
python3 deploy/mdkit/feedback.py report --db /tmp/mdkit-feedback.sqlite3
```

## 安装反馈服务

在 mdkit.cn 主机上，从仓库根目录安装 Python 脚本和 systemd 单元。服务监听 `127.0.0.1:8765`，SQLite 数据持久化在 `/var/lib/mdkit-feedback/`，独立于静态站点的发布目录。

```sh
sudo install -D -m 0644 deploy/mdkit/feedback.py /opt/mdkit/feedback.py
sudo install -m 0644 deploy/mdkit/mdkit-feedback.service /etc/systemd/system/mdkit-feedback.service
sudo systemctl daemon-reload
sudo systemctl enable --now mdkit-feedback
```

## 接入现有站点

使用 Nginx 时，在现有 `http` 块内定义请求限速区。

```nginx
limit_req_zone $binary_remote_addr zone=mdkit_feedback:1m rate=30r/m;
```

把以下精确路径添加到 mdkit.cn 现有 HTTPS `server` 块。超过频率的请求返回 429，访问日志跳过此路径。

```nginx
location = /api/doc-feedback {
    limit_req zone=mdkit_feedback burst=10 nodelay;
    limit_req_status 429;
    client_max_body_size 8k;
    access_log off;
    proxy_set_header Host $host;
    proxy_pass http://127.0.0.1:8765;
}
```

执行 `sudo nginx -t && sudo systemctl reload nginx` 后，可用空对象探测公开路径。预期收到 HTTP 400，数据库不会产生测试票。

```sh
curl -sS -o /dev/null -w '%{http_code}\n' \
  -H 'Content-Type: application/json' -d '{}' https://mdkit.cn/api/doc-feedback
```

在 GitHub 仓库的 Actions variables 中，将 `MDKIT_DOC_FEEDBACK_URL` 设为 `/api/doc-feedback`。生产工作流会把它传入 `VITE_DOC_FEEDBACK_URL`，下一次构建并发布 mdkit.cn 时，评价控件生效。

GitHub Pages 使用独立的仓库变量 `PAGES_DOC_FEEDBACK_URL`。若要启用，填写反馈接口的完整 HTTPS 地址，并在接口的反向代理为 Pages 的实际来源配置 CORS，允许 `POST`、`Content-Type: application/json` 和相应的 `OPTIONS` 预检。两套构建中，未设置相应变量的站点默认隐藏评价控件。

## 查看评价

维护者可在主机上运行以下命令，按页面和语言查看总票数、「有帮助」「需改进」各自的票数和留言。

```sh
sudo /usr/bin/python3 /opt/mdkit/feedback.py report --db /var/lib/mdkit-feedback/feedback.sqlite3
```

每页、每种语言使用单独的随机评价标识来处理改选。报表聚合的是该浏览器标识提交的评价；清除浏览器数据或改用另一台设备后，会生成新标识。
