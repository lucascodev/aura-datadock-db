import type { DriverDescriptor } from '../../../../domain/driver/model/DriverDescriptor';
import { createElement } from '../../shared/dom/createElement';
import { monogramHue } from './monogramHue';

export function createDriverMonogram(driver: DriverDescriptor): HTMLElement {
  const monogram = createElement('span', { className: 'driver-monogram', text: driver.monogram });
  monogram.style.setProperty('--monogram-hue', String(monogramHue(driver.id)));
  monogram.setAttribute('aria-hidden', 'true');
  return monogram;
}
