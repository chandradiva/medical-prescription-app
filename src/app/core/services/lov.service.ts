import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, shareReplay, tap } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/auth.model';
import { Lov } from '../models/lov.model';

@Injectable({ providedIn: 'root' })
export class LovService {

  private readonly url = environment.apiUrl + '/lovs';

  /** LOVs rarely change, so each category is fetched once per app session. */
  private cache: { [category: string]: Observable<Lov[]> } = {};

  constructor(private http: HttpClient) {}

  /** GET /lovs?category=... (public endpoint), sorted by ordinal. */
  getByCategory(category: string): Observable<Lov[]> {
    if (!this.cache[category]) {
      const params = new HttpParams().set('category', category);
      this.cache[category] = this.http.get<ApiResponse<Lov[]>>(this.url, { params: params }).pipe(
        map(res => (res.data || []).slice().sort((a, b) => a.ordinal - b.ordinal)),
        // don't keep a failed request in the cache, so the next call retries
        tap({ error: () => delete this.cache[category] }),
        shareReplay(1)
      );
    }
    return this.cache[category];
  }
}
