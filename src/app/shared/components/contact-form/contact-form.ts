import { Component, input, output, effect, inject } from '@angular/core';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormArray,
  Validators,
  ValidatorFn,
  AbstractControl,
} from '@angular/forms';
import { Contact } from '../../../core/models/contact.model';
import { ContactsService } from '../../../core/services/contacts.service';

function domPhoneValidator(): ValidatorFn {
  return (control: AbstractControl) => {
    const raw = control.value ?? '';
    const value = String(raw).trim();
    if (!value) return null;

    const digits = value.replace(/\D/g, '');
    if (digits.length !== 7) {
      return { invalidPhone: true };
    }

    return null;
  };
}

@Component({
  selector: 'app-contact-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.scss',
})
export class ContactForm {
  private readonly fb = inject(FormBuilder);
  private readonly contactsService = inject(ContactsService);

  contact = input<Contact | null>(null);
  onCancel = output<void>();
  onSaved = output<void>();

  form!: FormGroup;
  submitted = false;

  constructor() {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phones: this.fb.array([this.createPhoneControl()]),
    });

    effect(() => {
      const c = this.contact();
      if (c) {
        this.form.patchValue({ name: c.name, email: c.email });
        this.phones.clear();
        if (c.phones.length > 0) {
          c.phones.forEach((p) => this.phones.push(this.createPhoneControl(p)));
        } else {
          this.phones.push(this.createPhoneControl());
        }
      } else {
        this.form.reset({ name: '', email: '' });
        this.phones.clear();
        this.phones.push(this.createPhoneControl());
      }
      this.submitted = false;
    });
  }

  get phones(): FormArray {
    return this.form.get('phones') as FormArray;
  }

  private createPhoneControl(rawValue = ''): FormGroup {
    let rdPrefix = '809';
    let numberValue = rawValue;

    const trimmed = rawValue.trim();
    const match = trimmed.match(/^\+1\s*(809|829|849)\s*(.+)$/);
    if (match) {
      rdPrefix = match[1];
      numberValue = match[2] ?? '';
    }

    return this.fb.group({
      rdPrefix: [rdPrefix],
      number: [numberValue, [domPhoneValidator()]],
    });
  }

  addPhone(): void {
    this.phones.push(this.createPhoneControl());
  }

  removePhone(index: number): void {
    if (this.phones.length > 1) {
      this.phones.removeAt(index);
    }
  }

  getPhoneNumbers(): string[] {
    return this.phones.controls
      .map((c) => {
        const prefix = String(c.get('rdPrefix')?.value ?? '809').replace(/[^\d]/g, '');
        const numRaw = c.get('number')?.value?.trim() ?? '';
        if (!numRaw) return null;

        const digits = numRaw.replace(/\D/g, '');
        if (!digits) return null;

        const first = digits.slice(0, 3);
        const last = digits.slice(3, 7);

        return `+1 ${prefix} ${first} ${last}`;
      })
      .filter((v): v is string => !!v);
  }

  save(): void {
    this.submitted = true;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Limpiar errores de duplicados previos
    const nameControl = this.form.get('name');
    const emailControl = this.form.get('email');
    const phoneControls = this.phones.controls.map((c) => c.get('number'));

    const clearDuplicateError = (control: AbstractControl | null, key: string) => {
      if (!control || !control.errors) return;
      const { [key]: _removed, ...rest } = control.errors;
      control.setErrors(Object.keys(rest).length ? rest : null);
    };

    clearDuplicateError(nameControl, 'duplicate');
    clearDuplicateError(emailControl, 'duplicate');
    phoneControls.forEach((c) => clearDuplicateError(c, 'duplicatePhone'));

    const { name, email } = this.form.value;
    const phones = this.getPhoneNumbers();
    const contactId = this.contact()?.id;

    const existing = this.contactsService.contacts();
    const normalizedName = name?.trim().toLowerCase() ?? '';
    const normalizedEmail = email?.trim().toLowerCase() ?? '';
    const normalizedPhones = phones.map((p) => p.replace(/\s/g, ''));

    let hasDuplicateError = false;

    // Nombre duplicado
    if (
      normalizedName &&
      existing.some(
        (c: Contact) => c.id !== contactId && c.name.trim().toLowerCase() === normalizedName,
      )
    ) {
      nameControl?.setErrors({ ...(nameControl.errors || {}), duplicate: true });
      hasDuplicateError = true;
    }

    // Email duplicado
    if (
      normalizedEmail &&
      existing.some(
        (c: Contact) => c.id !== contactId && c.email.trim().toLowerCase() === normalizedEmail,
      )
    ) {
      emailControl?.setErrors({ ...(emailControl.errors || {}), duplicate: true });
      hasDuplicateError = true;
    }

    // Teléfonos duplicados dentro del propio formulario
    const seenInForm = new Set<string>();
    normalizedPhones.forEach((phone, index) => {
      if (!phone) return;
      if (seenInForm.has(phone)) {
        const control = phoneControls[index];
        control?.setErrors({ ...(control?.errors || {}), duplicatePhone: true });
        hasDuplicateError = true;
      } else {
        seenInForm.add(phone);
      }
    });

    // Teléfonos duplicados con otros contactos
    const otherPhones = existing
      .filter((c: Contact) => c.id !== contactId)
      .flatMap((c: Contact) => c.phones.map((p: string) => p.replace(/\s/g, '')));

    normalizedPhones.forEach((phone, index) => {
      if (!phone) return;
      if (otherPhones.includes(phone)) {
        const control = phoneControls[index];
        control?.setErrors({ ...(control?.errors || {}), duplicatePhone: true });
        hasDuplicateError = true;
      }
    });

    if (hasDuplicateError) {
      this.form.markAllAsTouched();
      return;
    }

    if (contactId) {
      this.contactsService.updateContact(contactId, { name, email, phones });
    } else {
      this.contactsService.addContact({ name, email, phones });
    }
    this.submitted = false;
    this.onSaved.emit();
  }

  cancel(): void {
    this.onCancel.emit();
  }
}
