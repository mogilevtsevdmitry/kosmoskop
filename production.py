from waitress import serve
from whitenoise import WhiteNoise
from server import search_json


def api(environ, start_response):
    if environ['REQUEST_METHOD'] not in ('GET', 'HEAD'):
        start_response('405 Method Not Allowed', [('Allow', 'GET, HEAD')])
        return []
    path = environ['PATH_INFO']
    if path == '/healthz':
        body, mime = b'ok', 'text/plain'
    elif path == '/search':
        body, mime = search_json(environ['QUERY_STRING']), 'application/json'
    else:
        start_response('404 Not Found', [])
        return []
    start_response('200 OK', [('Content-Type', mime), ('Content-Length', str(len(body)))])
    return [body] if environ['REQUEST_METHOD'] == 'GET' else []


if __name__ == '__main__':
    app = WhiteNoise(api, root='public', index_file=True, max_age=300)
    serve(app, host='0.0.0.0', port=8080, max_request_body_size=1024, max_request_header_size=16384)
