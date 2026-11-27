import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { WorkspaceStateService } from '../../../core/services/workspace-state.service';
import { AppTheme } from '../../../core/models/gitlab.models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatTooltipModule
  ],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  readonly workspaceState = inject(WorkspaceStateService);

  onThemeChange(theme: AppTheme): void {
    this.themeService.setTheme(theme);
  }

  getToolTitle(): string {
    switch (this.workspaceState.activeTool()) {
      case 'scanner': return 'Code Scanner';
      case 'commits': return 'Commit Reporter';
      case 'compare': return 'Branch Compare';
      default: return 'Workspace';
    }
  }
}
