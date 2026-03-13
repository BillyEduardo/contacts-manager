import { Component, inject, signal, computed } from '@angular/core';
import { ContactsService } from '../../core/services/contacts.service';
import { ContactForm } from '../../shared/components/contact-form/contact-form';
import { LucideIconsModule } from '../../shared/components/LucideIconsModule';
import { PhoneFormatPipe } from '../../core/pipes/phone-format.pipe';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-contacts-crud',
  standalone: true,
  imports: [ContactForm, LucideIconsModule, PhoneFormatPipe, ConfirmDialog],
  templateUrl: './contacts-crud.html',
  styleUrl: './contacts-crud.scss',
})
export class ContactsCrud {
  readonly contactsService = inject(ContactsService);

  readonly contacts = this.contactsService.contacts;
  readonly dialogOpen = signal(false);
  readonly deleteDialogOpen = signal(false);
  readonly resetDialogOpen = signal(false);
  readonly editingContactId = signal<string | null>(null);
  readonly contactToDeleteId = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly searchField = signal<'name' | 'email' | 'phone'>('name');

  readonly editingContact = computed(() => {
    const id = this.editingContactId();
    return id ? (this.contactsService.getContact(id) ?? null) : null;
  });

  readonly filteredContacts = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const list = this.contacts();
    if (!q) return list;
    const field = this.searchField();

    return list.filter((c) => {
      if (field === 'name') {
        return c.name.toLowerCase().includes(q);
      }
      if (field === 'email') {
        return c.email.toLowerCase().includes(q);
      }

      const qPhone = q.replace(/\s+/g, '');
      return c.phones.some((p) =>
        p
          .toLowerCase()
          .replace(/\s+/g, '')
          .includes(qPhone)
      );
    });
  });

  readonly searchPlaceholder = computed(() => {
    const field = this.searchField();
    if (field === 'email') return 'Buscar contacto por email...';
    if (field === 'phone') return 'Buscar contacto por teléfono...';
    return 'Buscar contacto por nombre...';
  });

  readonly deletingContact = computed(() => {
    const id = this.contactToDeleteId();
    return id ? this.contactsService.getContact(id) ?? null : null;
  });

  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target?.value ?? '');
  }

  onSearchFieldChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target?.value as 'name' | 'email' | 'phone';
    this.searchField.set(value);
    this.searchQuery.set('');
  }

  startAdd(): void {
    this.editingContactId.set(null);
    this.dialogOpen.set(true);
  }

  startEdit(id: string): void {
    this.editingContactId.set(id);
    this.dialogOpen.set(true);
  }

  onFormCancel(): void {
    this.dialogOpen.set(false);
    this.editingContactId.set(null);
  }

  onFormSaved(): void {
    this.dialogOpen.set(false);
    this.editingContactId.set(null);
  }

  requestDelete(id: string): void {
    this.contactToDeleteId.set(id);
    this.deleteDialogOpen.set(true);
  }

  onDeleteDialogCancel(): void {
    this.deleteDialogOpen.set(false);
    this.contactToDeleteId.set(null);
  }

  onDeleteDialogConfirm(): void {
    const id = this.contactToDeleteId();
    if (!id) {
      this.onDeleteDialogCancel();
      return;
    }

    this.contactsService.deleteContact(id);
    if (this.editingContactId() === id) {
      this.onFormCancel();
    }

    this.onDeleteDialogCancel();
  }

  requestReset(): void {
    this.resetDialogOpen.set(true);
  }

  onResetDialogCancel(): void {
    this.resetDialogOpen.set(false);
  }

  onResetDialogConfirm(): void {
    this.contactsService.loadFromApi();
    this.resetDialogOpen.set(false);
  }
}
