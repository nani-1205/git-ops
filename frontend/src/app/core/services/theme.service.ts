import { Injectable, signal } from '@angular/core';
import { AppTheme } from '../models/gitlab.models';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'gitlab_ops_theme';
  readonly currentTheme = signal<AppTheme>('dark');

  constructor() {
    const savedTheme = (localStorage.getItem(this.THEME_KEY) as AppTheme) || 'dark';
    this.setTheme(savedTheme);
  }

  setTheme(theme: AppTheme): void {
    this.currentTheme.set(theme);
    localStorage.setItem(this.THEME_KEY, theme);

    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-dark', 'theme-light', 'theme-mint');
      document.body.classList.add(`theme-${theme}`);
    }
  }
}
