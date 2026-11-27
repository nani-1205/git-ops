import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from './core/services/auth.service';
import { WorkspaceStateService } from './core/services/workspace-state.service';
import { ThemeService } from './core/services/theme.service';

import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { LoginComponent } from './features/login/login.component';
import { HubComponent } from './features/hub/hub.component';
import { WorkspaceComponent } from './features/workspace/workspace.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatProgressSpinnerModule,
    NavbarComponent,
    LoginComponent,
    HubComponent,
    WorkspaceComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly workspaceState = inject(WorkspaceStateService);
  readonly themeService = inject(ThemeService);

  ngOnInit(): void {
    this.authService.checkAuth().subscribe();
  }
}
