import { ICON_PATHS } from '../constants/iconPaths';
import { SVG_NAMESPACE } from '../constants/svgNamespace';
import type { IconName } from '../model/IconName';

// Icons are inline SVG: the webview allows no fonts, and the label next to an icon is what screen readers announce.
export function createIcon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NAMESPACE, 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  svg.append(path);
  return svg;
}
