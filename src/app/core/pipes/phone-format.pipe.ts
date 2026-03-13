import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'phoneFormat',
  standalone: true,
})
export class PhoneFormatPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';

    let input = value.trim();
    if (!input) return '';

    const hasPlus = input.startsWith('+');
    const digits = input.replace(/[^\d]/g, '');

    if (!digits) {
      return input;
    }

    let country = '';
    let rest = digits;

    if (hasPlus && digits.length > 1) {
      if (digits.startsWith('1')) {
        country = '1';
        rest = digits.slice(1);
      } else if (digits.length > 2) {
        country = digits.slice(0, 2);
        rest = digits.slice(2);
      }
    }

    const groups: string[] = [];

    if (country === '1' && rest.length === 10) {
      // Formato NANP: 3-3-4 (ej: 829 123 4567)
      groups.push(rest.slice(0, 3));
      groups.push(rest.slice(3, 6));
      groups.push(rest.slice(6));
    } else {
      while (rest.length > 0) {
        groups.push(rest.slice(0, 3));
        rest = rest.slice(3);
      }
    }

    const formattedCore = groups.filter((g) => g.length > 0).join(' ');
    return hasPlus ? `+${country} ${formattedCore}` : formattedCore;
  }
}

