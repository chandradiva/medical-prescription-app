import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { BrandsComponent } from './brands/brands.component';
import { MedicationsComponent } from './medications/medications.component';

const routes: Routes = [
  {
    path: '',
    data: { title: 'Master Data' },
    children: [
      { path: '', redirectTo: 'brands', pathMatch: 'full' },
      {
        path: 'brands',
        component: BrandsComponent,
        data: { title: 'Daftar Merek Obat' }
      },
      {
        path: 'medications',
        component: MedicationsComponent,
        data: { title: 'Daftar Obat' }
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MasterRoutingModule {}
