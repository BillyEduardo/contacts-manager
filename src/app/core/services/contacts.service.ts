import { Injectable, signal, computed } from '@angular/core';
import { Contact } from '../models/contact.model';

const STORAGE_KEY = 'contacts-manager-data';
const API_URL = '/contacts.json';

@Injectable({ providedIn: 'root' })
export class ContactsService {
  private readonly contactsSignal = signal<Contact[]>([]);
  readonly contacts = this.contactsSignal.asReadonly();

  readonly hasContacts = computed(() => this.contacts().length > 0);

  constructor() {
    this.loadFromStorage();
    if (this.contactsSignal().length === 0) {
      this.loadFromApi();
    }
  }

  getContact(id: string): Contact | undefined {
    return this.contactsSignal().find((c) => c.id === id);
  }

  addContact(contact: Omit<Contact, 'id'>): void {
    const current = this.contactsSignal();
    const maxNumericId = current.reduce((max, c) => {
      const asNumber = Number(c.id);
      return Number.isFinite(asNumber) && asNumber > max ? asNumber : max;
    }, 0);

    const newContact: Contact = {
      ...contact,
      id: String(maxNumericId + 1),
    };
    this.contactsSignal.update((list) => [...list, newContact]);
    this.persist();
  }

  updateContact(id: string, contact: Omit<Contact, 'id'>): void {
    this.contactsSignal.update((list) => list.map((c) => (c.id === id ? { ...contact, id } : c)));
    this.persist();
  }

  deleteContact(id: string): void {
    this.contactsSignal.update((list) => list.filter((c) => c.id !== id));
    this.persist();
  }

  loadFromApi(): void {
    fetch(API_URL)
      .then((res) => res.json())
      .then((data: Contact[]) => {
        this.contactsSignal.set(data);
        this.persist();
      })
      .catch(() => {});
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Contact[];
        this.contactsSignal.set(parsed);
      }
    } catch {
      this.contactsSignal.set([]);
    }
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.contactsSignal()));
  }
}
