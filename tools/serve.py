"""Start a loopback-only development preview and open the game in a browser."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class Preview(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Preview, directory=str(root))) as server:
        url = 'http://127.0.0.1:' + str(server.server_port) + '/'
        print('开发预览 ' + url + '\n修改素材或配置后刷新页面。关闭此窗口结束预览。', flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
