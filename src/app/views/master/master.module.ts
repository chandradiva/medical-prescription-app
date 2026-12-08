import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalModule } from 'ngx-bootstrap/modal';
import { PaginationModule } from 'ngx-bootstrap/pagination';

import { MasterRoutingModule } from './master-routing.module';
import { BrandsComponent } from './brands/brands.component';
import { MedicationsComponent } from './medications/medications.component';
import { NumberOnlyDirective } from '../../core/directives/number-only.directive';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    MasterRoutingModule,
    ModalModule.forRoot(),
    PaginationModule.forRoot()
  ],
  declarations: [
    BrandsComponent,
    MedicationsComponent,
    NumberOnlyDirective
  ]
})
export class MasterModule {}
