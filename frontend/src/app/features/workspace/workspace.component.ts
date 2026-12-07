import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { ApiService } from '../../core/services/api.service';
import { WorkspaceStateService } from '../../core/services/workspace-state.service';
import { GitlabGroup, GitlabProject, ScanResult, CommitResult, CompareResult, ActiveTool } from '../../core/models/gitlab.models';

@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
    MatSnackBarModule
  ],
  templateUrl: './workspace.component.html',
  styleUrl: './workspace.component.scss'
})
export class WorkspaceComponent implements OnInit {
  readonly apiService = inject(ApiService);
  readonly workspaceState = inject(WorkspaceStateService);
  readonly snackBar = inject(MatSnackBar);

  // Groups state
  readonly groups = signal<GitlabGroup[]>([]);
  readonly rootGroups = signal<GitlabGroup[]>([]);
  readonly isGroupsLoading = signal<boolean>(false);
  readonly groupSearchText = signal<string>('');
  readonly expandedGroupIds = signal<Set<number>>(new Set());

  readonly filteredRootGroups = computed<GitlabGroup[]>(() => {
    const query = this.groupSearchText().toLowerCase().trim();
    const roots = this.rootGroups();
    if (!query) return roots;

    const filterNodes = (nodes: GitlabGroup[]): GitlabGroup[] => {
      const result: GitlabGroup[] = [];
      for (const node of nodes) {
        const filteredChildren = node.children ? filterNodes(node.children) : [];
        const selfMatches =
          node.name.toLowerCase().includes(query) ||
          node.full_path.toLowerCase().includes(query);

        if (selfMatches || filteredChildren.length > 0) {
          result.push({
            ...node,
            children: filteredChildren
          });
        }
      }
      return result;
    };

    return filterNodes(roots);
  });

  // Projects state
  readonly projects = signal<GitlabProject[]>([]);
  readonly isProjectsLoading = signal<boolean>(false);
  readonly projectSearchText = signal<string>('');

  // Scanner Form state
  keywords = '';
  branch = '';

  // Commits Form state
  commitsBranch = '';
  startDate = '';
  endDate = '';

  // Compare Form state
  sourceBranch = '';
  targetBranch = '';

  // Job Polling state
  readonly isJobRunning = signal<boolean>(false);
  readonly currentJobId = signal<string | null>(null);
  readonly results = signal<any[]>([]);
  readonly hasSearched = signal<boolean>(false);

  // Debounce helper
  private fetchProjectsTimer: any = null;

  ngOnInit(): void {
    this.fetchGroups();
  }

  fetchGroups(): void {
    this.isGroupsLoading.set(true);
    this.apiService.getGroups().subscribe({
      next: (data) => {
        this.isGroupsLoading.set(false);
        if (data.groups && data.groups.length > 0) {
          this.groups.set(data.groups);
          this.buildGroupTree(data.groups);
        } else {
          this.snackBar.open(data.error ? `Error: ${data.error}` : 'No groups found', 'Dismiss', { duration: 4000 });
        }
      },
      error: (err) => {
        this.isGroupsLoading.set(false);
        this.snackBar.open('Failed to load GitLab groups', 'Dismiss', { duration: 4000 });
      }
    });
  }

  buildGroupTree(rawGroups: GitlabGroup[]): void {
    const map = new Map<number, GitlabGroup>();
    const roots: GitlabGroup[] = [];

    const sorted = [...rawGroups].sort((a, b) => a.path.localeCompare(b.path));
    sorted.forEach(g => {
      map.set(g.id, { ...g, children: [], expanded: false });
    });

    sorted.forEach(g => {
      const node = map.get(g.id)!;
      if (g.parent_id && map.has(g.parent_id)) {
        map.get(g.parent_id)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    this.rootGroups.set(roots);
  }

  isGroupExpanded(group: GitlabGroup): boolean {
    if (this.groupSearchText().trim() && group.children && group.children.length > 0) {
      return true;
    }
    return this.expandedGroupIds().has(group.id);
  }

  toggleGroupExpansion(group: GitlabGroup, event: MouseEvent): void {
    event.stopPropagation();
    const expanded = new Set(this.expandedGroupIds());
    if (expanded.has(group.id)) {
      expanded.delete(group.id);
    } else {
      expanded.add(group.id);
    }
    this.expandedGroupIds.set(expanded);
  }

  toggleGroupSelection(group: GitlabGroup, checked: boolean): void {
    const selectedIds = new Set(this.workspaceState.selectedGroupIds());
    const selectedNames = new Set(this.workspaceState.selectedGroupNames());

    if (checked) {
      selectedIds.add(group.id);
      selectedNames.add(group.full_path);
    } else {
      selectedIds.delete(group.id);
      selectedNames.delete(group.full_path);
    }

    this.workspaceState.selectedGroupIds.set(selectedIds);
    this.workspaceState.selectedGroupNames.set(selectedNames);

    clearTimeout(this.fetchProjectsTimer);
    this.fetchProjectsTimer = setTimeout(() => this.fetchProjectsForSelectedGroups(), 300);
  }

  fetchProjectsForSelectedGroups(): void {
    const groupIds = Array.from(this.workspaceState.selectedGroupIds());
    if (groupIds.length === 0) {
      this.projects.set([]);
      this.workspaceState.selectedProjectIds.set(new Set());
      return;
    }

    this.isProjectsLoading.set(true);
    const fetchPromises = groupIds.map(id => this.apiService.getGroupProjects(id).toPromise());

    Promise.all(fetchPromises)
      .then(responses => {
        this.isProjectsLoading.set(false);
        let allProjects: GitlabProject[] = [];
        responses.forEach(res => {
          if (res?.projects) {
            allProjects = allProjects.concat(res.projects);
          }
        });

        const uniqueMap = new Map<number, GitlabProject>();
        allProjects.forEach(p => uniqueMap.set(p.id, p));
        const unique = Array.from(uniqueMap.values()).sort((a, b) => 
          a.path_with_namespace.localeCompare(b.path_with_namespace)
        );

        this.projects.set(unique);
      })
      .catch(() => {
        this.isProjectsLoading.set(false);
        this.snackBar.open('Failed to load group repositories', 'Dismiss', { duration: 4000 });
      });
  }

  get filteredProjects(): GitlabProject[] {
    const filter = this.projectSearchText().toLowerCase().trim();
    if (!filter) return this.projects();
    return this.projects().filter(p => p.path_with_namespace.toLowerCase().includes(filter));
  }

  isProjectSelected(id: number): boolean {
    return this.workspaceState.selectedProjectIds().has(id);
  }

  toggleProjectSelection(id: number, checked: boolean): void {
    const ids = new Set(this.workspaceState.selectedProjectIds());
    if (checked) {
      ids.add(id);
    } else {
      ids.delete(id);
    }
    this.workspaceState.selectedProjectIds.set(ids);
  }

  toggleSelectAllProjects(checked: boolean): void {
    const ids = new Set<number>();
    if (checked) {
      this.filteredProjects.forEach(p => ids.add(p.id));
    }
    this.workspaceState.selectedProjectIds.set(ids);
  }

  isAllProjectsSelected(): boolean {
    const filtered = this.filteredProjects;
    if (filtered.length === 0) return false;
    const selected = this.workspaceState.selectedProjectIds();
    return filtered.every(p => selected.has(p.id));
  }

  onSubmitJob(): void {
    const projectIds = Array.from(this.workspaceState.selectedProjectIds());
    if (projectIds.length === 0) {
      this.snackBar.open('Please select at least one repository to process.', 'Dismiss', { duration: 3000 });
      return;
    }

    const tool = this.workspaceState.activeTool();
    let requestObservable;

    if (tool === 'scanner') {
      if (!this.keywords.trim()) {
        this.snackBar.open('Please specify search keywords.', 'Dismiss', { duration: 3000 });
        return;
      }
      requestObservable = this.apiService.startScan({
        project_ids: projectIds,
        keywords: this.keywords.trim(),
        branch: this.branch.trim() || undefined
      });
    } else if (tool === 'commits') {
      if (!this.commitsBranch.trim() || !this.startDate || !this.endDate) {
        this.snackBar.open('Please fill branch and date range.', 'Dismiss', { duration: 3000 });
        return;
      }
      requestObservable = this.apiService.startCommitsReport({
        project_ids: projectIds,
        branch: this.commitsBranch.trim(),
        start_date: this.startDate,
        end_date: this.endDate
      });
    } else if (tool === 'compare') {
      if (!this.sourceBranch.trim() || !this.targetBranch.trim()) {
        this.snackBar.open('Please fill source and target branches.', 'Dismiss', { duration: 3000 });
        return;
      }
      requestObservable = this.apiService.startCompareReport({
        project_ids: projectIds,
        source_branch: this.sourceBranch.trim(),
        target_branch: this.targetBranch.trim()
      });
    }

    if (!requestObservable) return;

    this.isJobRunning.set(true);
    this.results.set([]);
    this.hasSearched.set(true);

    requestObservable.subscribe({
      next: (res) => {
        if (res.job_id) {
          this.currentJobId.set(res.job_id);
          this.pollJob(res.job_id);
        }
      },
      error: (err) => {
        this.isJobRunning.set(false);
        this.snackBar.open(err.error?.error || 'Job submission failed', 'Dismiss', { duration: 4000 });
      }
    });
  }

  pollJob(jobId: string): void {
    this.apiService.getJobStatus(jobId).subscribe({
      next: (status) => {
        if (status.status === 'completed') {
          this.isJobRunning.set(false);
          this.results.set(status.results || []);
          this.workspaceState.lastJobType.set(this.workspaceState.activeTool());
          this.snackBar.open('Job completed successfully!', 'Dismiss', { duration: 3000 });
        } else if (status.status === 'failed') {
          this.isJobRunning.set(false);
          this.snackBar.open(`Job failed: ${status.error || 'Unknown error'}`, 'Dismiss', { duration: 5000 });
        } else {
          // Poll again after 2s
          setTimeout(() => {
            if (this.isJobRunning()) {
              this.pollJob(jobId);
            }
          }, 2000);
        }
      },
      error: () => {
        this.isJobRunning.set(false);
        this.snackBar.open('Failed to query job status', 'Dismiss', { duration: 4000 });
      }
    });
  }

  exportResults(format: 'pdf' | 'xlsx'): void {
    const results = this.results();
    if (results.length === 0) return;

    const tool = this.workspaceState.lastJobType();
    const groupName = Array.from(this.workspaceState.selectedGroupNames()).join('_') || 'export';

    this.snackBar.open(`Generating ${format.toUpperCase()} export...`, 'Dismiss', { duration: 2500 });
    this.apiService.exportReport(format, tool, groupName, results).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${tool}_${groupName.replace(/\//g, '_')}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        this.snackBar.open('Export downloaded!', 'Dismiss', { duration: 3000 });
      },
      error: () => {
        this.snackBar.open('Export download failed', 'Dismiss', { duration: 4000 });
      }
    });
  }
}
