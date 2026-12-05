// The syntax of the Dev Tools console of Kibana and OpenSearch Dashboards: a request starts at a line holding its
// method and path, whole lines starting with # or // are comments, and """ opens a string that spans lines.
export const REQUEST_LINE = /^\s*(GET|POST|PUT|DELETE|HEAD|PATCH)\s+(\S.*?)\s*$/i;
export const COMMENT_LINE = /^\s*(#|\/\/)/;
export const TRIPLE_QUOTE = '"""';
