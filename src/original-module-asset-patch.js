/**
 * Narrow source transform for the original game's asset() helper.
 * It changes only the helper expression; all game logic and data remain intact.
 */
export function patchOriginalAssetHelper(moduleSource) {
  const source = String(moduleSource ?? "");
  const needle = "const asset=path=>ASSETS[path];";
  const count = source.split(needle).length - 1;
  if (count !== 1) {
    throw new Error(`Expected exactly one original asset helper; found ${count}`);
  }
  const replacement =
    "const asset=path=>window.__v128ResolveAsset(path,ASSETS[path]);";
  return {
    source: source.replace(needle, replacement),
    replacements: 1
  };
}
