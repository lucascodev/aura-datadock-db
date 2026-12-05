// mongodb-connection-string-url only extends the URL class of whatwg-url. Node ships the same WHATWG URL,
// so reusing it keeps about 285 KB of URL and IDNA tables out of the bundle.
module.exports = { URL: globalThis.URL, URLSearchParams: globalThis.URLSearchParams };
