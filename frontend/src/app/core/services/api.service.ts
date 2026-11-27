import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GitlabGroup, GitlabProject, JobStatusResponse } from '../models/gitlab.models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly http = inject(HttpClient);

  getGroups(): Observable<{ groups: GitlabGroup[]; error?: string }> {
    return this.http.get<{ groups: GitlabGroup[]; error?: string }>('/api/groups');
  }

  getGroupProjects(groupId: number): Observable<{ projects: GitlabProject[]; error?: string }> {
    return this.http.get<{ projects: GitlabProject[]; error?: string }>(`/api/groups/${groupId}/projects`);
  }

  startScan(payload: { project_ids: number[]; keywords: string; branch?: string }): Observable<{ job_id: string }> {
    return this.http.post<{ job_id: string }>('/api/scan', payload);
  }

  startCommitsReport(payload: { project_ids: number[]; branch: string; start_date: string; end_date: string }): Observable<{ job_id: string }> {
    return this.http.post<{ job_id: string }>('/api/reports/commits', payload);
  }

  startCompareReport(payload: { project_ids: number[]; source_branch: string; target_branch: string }): Observable<{ job_id: string }> {
    return this.http.post<{ job_id: string }>('/api/reports/compare', payload);
  }

  getJobStatus(jobId: string): Observable<JobStatusResponse> {
    return this.http.get<JobStatusResponse>(`/api/scan/${jobId}`);
  }

  exportReport(format: 'pdf' | 'xlsx', jobType: string, groupId: string, results: any[]): Observable<Blob> {
    let url = '/api/export';
    if (jobType === 'commits') url = '/api/reports/commits/export';
    if (jobType === 'compare') url = '/api/reports/compare/export';

    const safeGroupId = (groupId || 'groups').replace(/\//g, '_');
    return this.http.post(url, {
      group_id: safeGroupId,
      results: results,
      format: format
    }, {
      responseType: 'blob'
    });
  }
}
