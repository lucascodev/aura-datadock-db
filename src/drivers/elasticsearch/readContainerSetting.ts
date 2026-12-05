// A setting of the server reaches its container by name, as xpack.security.enabled=false, or as an environment
// variable with a prefix, as ES_SETTING_XPACK_SECURITY_ENABLED=false.
export function readContainerSetting(env: Readonly<Record<string, string>>, name: string, prefix: string): string | undefined {
  return env[name] ?? env[`${prefix}${name.replace(/\./g, '_').toUpperCase()}`];
}
