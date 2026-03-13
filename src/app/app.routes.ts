import { Routes } from '@angular/router';
import { ContactsCrud } from './modules/contacts-crud/contacts-crud';

export const routes: Routes = [
  { path: '', component: ContactsCrud },
  { path: '**', redirectTo: '' },
];
