import { Injectable, signal } from '@angular/core';
import { ActiveTool } from '../models/gitlab.models';

@Injectable({
  providedIn: 'root'
})
export class WorkspaceStateService {
  private readonly TOOL_KEY = 'gitlab_ops_active_tool';
  private readonly VIEW_KEY = 'gitlab_ops_active_view';

  readonly activeView = signal<'hub' | 'workspace'>('hub');
  readonly activeTool = signal<ActiveTool>('scanner');

  // Groups and Projects selections
  readonly selectedGroupIds = signal<Set<number>>(new Set());
  readonly selectedGroupNames = signal<Set<string>>(new Set());
  readonly selectedProjectIds = signal<Set<number>>(new Set());

  // Current results and job
  readonly currentJobId = signal<string | null>(null);
  readonly isJobRunning = signal<boolean>(false);
  readonly results = signal<any[]>([]);
  readonly lastJobType = signal<ActiveTool>('scanner');
  readonly currentGroupName = signal<string>('');

  constructor() {
    const savedTool = (localStorage.getItem(this.TOOL_KEY) as ActiveTool) || 'scanner';
    const savedView = (localStorage.getItem(this.VIEW_KEY) as 'hub' | 'workspace') || 'hub';
    this.activeTool.set(savedTool);
    this.activeView.set(savedView);
  }

  setActiveTool(tool: ActiveTool): void {
    this.activeTool.set(tool);
    this.activeView.set('workspace');
    localStorage.setItem(this.TOOL_KEY, tool);
    localStorage.setItem(this.VIEW_KEY, 'workspace');
  }

  goToHub(): void {
    this.activeView.set('hub');
    localStorage.setItem(this.VIEW_KEY, 'hub');
  }

  clearSelections(): void {
    this.selectedGroupIds.set(new Set());
    this.selectedGroupNames.set(new Set());
    this.selectedProjectIds.set(new Set());
    this.results.set([]);
    this.currentJobId.set(null);
  }
}
