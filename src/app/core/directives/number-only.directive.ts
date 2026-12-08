import { Directive, ElementRef, HostListener, Input } from '@angular/core';

/**
 * Restricts a text input to numbers.
 *   <input appNumberOnly="integer">  digits only
 *   <input appNumberOnly="decimal">  digits and one "." (max 2 decimals)
 */
@Directive({
  selector: 'input[appNumberOnly]'
})
export class NumberOnlyDirective {

  @Input('appNumberOnly') mode: 'integer' | 'decimal' | '' = 'integer';

  private static readonly CONTROL_KEYS = [
    'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'
  ];

  constructor(private el: ElementRef<HTMLInputElement>) {}

  private get isDecimal(): boolean {
    return this.mode === 'decimal';
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (NumberOnlyDirective.CONTROL_KEYS.indexOf(e.key) !== -1 || e.ctrlKey || e.metaKey) {
      return; // navigation, editing, copy/paste/select-all
    }
    if (/^[0-9]$/.test(e.key)) {
      return;
    }
    if (this.isDecimal && e.key === '.' && this.el.nativeElement.value.indexOf('.') === -1) {
      return;
    }
    e.preventDefault();
  }

  @HostListener('paste', ['$event'])
  onPaste(e: ClipboardEvent): void {
    const text = (e.clipboardData && e.clipboardData.getData('text')) || '';
    const input = this.el.nativeElement;
    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const next = input.value.substring(0, start) + text.trim() + input.value.substring(end);
    if (!this.isValid(next)) {
      e.preventDefault();
    }
  }

  @HostListener('drop', ['$event'])
  onDrop(e: DragEvent): void {
    e.preventDefault();
  }

  private isValid(value: string): boolean {
    return this.isDecimal ? /^\d*(\.\d{0,2})?$/.test(value) : /^\d*$/.test(value);
  }
}
