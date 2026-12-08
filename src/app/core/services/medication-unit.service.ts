import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/auth.model';
import { MedicationUnit } from '../models/medication-unit.model';

@Injectable({ providedIn: 'root' })
export class MedicationUnitService {

  private readonly url = environment.apiUrl + '/medication-units';

  constructor(private http: HttpClient) {}

  /** GET /medication-units/list: all active units (no paging), for dropdowns. */
  getAll(): Observable<MedicationUnit[]> {
    return this.http.get<ApiResponse<MedicationUnit[]>>(this.url + '/list').pipe(map(res => res.data || []));
  }
}
