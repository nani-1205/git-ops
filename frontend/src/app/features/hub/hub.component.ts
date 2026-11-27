import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatRippleModule } from '@angular/material/core';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { ActiveTool } from '../../core/models/gitlab.models';

interface ToolItem {
  id: ActiveTool;
  title: string;
  description: string;
  icon: string;
  tags: string[];
}

@Component({
  selector: 'app-hub',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatRippleModule
  ],
  templateUrl: './hub.component.html',
  styleUrl: './hub.component.scss'
})
export class HubComponent {
  readonly workspaceState = inject(WorkspaceStateService);

  readonly tools: ToolItem[] = [
    {
      id: 'scanner',
      title: 'Code Scanner',
      description: 'Search for keywords or patterns across multiple repositories in parallel with BFS traversal.',
      icon: 'search',
      tags: ['Multi-repo', 'PDF Export']
    },
    {
      id: 'commits',
      title: 'Commit Reporter',
      description: 'Generate detailed reports on user commits over a specific date range and branch.',
      icon: 'date_range',
      tags: ['Date range', 'XLSX Export']
    },
    {
      id: 'compare',
      title: 'Branch Compare',
      description: 'Compare source and target branches to identify differences and synchronization status.',
      icon: 'compare_arrows',
      tags: ['Diff view', 'PDF Export']
    }
  ];

  selectTool(toolId: ActiveTool): void {
    this.workspaceState.setActiveTool(toolId);
  }
}
