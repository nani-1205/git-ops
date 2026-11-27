import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { User } from '../models/gitlab.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<User | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly isAuthenticated = computed(() => !!this.currentUser());

  checkAuth() {
    this.isLoading.set(true);
    return this.http.get<User>('/auth/me').pipe(
      map(user => {
        this.currentUser.set(user);
        this.isLoading.set(false);
        return true;
      }),
      catchError(() => {
        this.currentUser.set(null);
        this.isLoading.set(false);
        return of(false);
      })
    );
  }

  login(): void {
    window.location.href = '/auth/login';
  }

  logout(): void {
    window.location.href = '/auth/logout';
  }
}
