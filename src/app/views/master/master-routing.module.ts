import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { BrandsComponent } from './brands/brands.component';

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
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MasterRoutingModule {}
