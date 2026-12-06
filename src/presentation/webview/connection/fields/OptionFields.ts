import type { DriverConnectionOption } from '../../../../domain/driver/traits/model/DriverConnectionOption';
import { createElement } from '../../shared/dom/createElement';
import { createInput } from './createInput';
import type { FormFields } from './FormFields';

const ID_PREFIX = 'option-';

// The settings only the chosen driver has. A value typed in stays while other drivers are tried, so coming back
// to the driver finds it again; only the settings of the driver saved are kept.
export class OptionFields {
  readonly element = createElement('div');
  private readonly values = new Map<string, string>();
  private inputs = new Map<string, HTMLInputElement>();

  constructor(private readonly fields: FormFields) {}

  show(options: readonly DriverConnectionOption[]): void {
    this.remember();
    this.inputs = new Map(options.map((option) => [option.name, createInput(`${ID_PREFIX}${option.name}`)]));
    this.element.replaceChildren(...options.flatMap((option) => {
      const input = this.inputs.get(option.name);
      if (!input) {
        return [];
      }
      input.value = this.values.get(option.name) ?? '';
      return [this.fields.renderField(option.label(), `${ID_PREFIX}${option.name}`, input, option.hint())];
    }));
  }

  read(): Readonly<Record<string, string>> {
    this.remember();
    return Object.fromEntries(this.values);
  }

  fill(values: Readonly<Record<string, string>>): void {
    Object.entries(values).forEach(([name, value]) => this.values.set(name, value));
    this.inputs.forEach((input, name) => {
      input.value = this.values.get(name) ?? '';
    });
  }

  private remember(): void {
    this.inputs.forEach((input, name) => this.values.set(name, input.value));
  }
}
