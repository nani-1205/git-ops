export interface GitlabGroup {
  id: number;
  name: string;
  path: string;
  full_path: string;
  parent_id?: number | null;
  children?: GitlabGroup[];
  expanded?: boolean;
}

export interface GitlabProject {
  id: number;
  name: string;
  path_with_namespace: string;
  default_branch?: string;
}

export interface User {
  username: string;
  avatar_url?: string;
}

export interface ScanResult {
  project_name: string;
  keyword_found: string;
  filename: string;
  line_content: string;
  deep_link: string;
}

export interface CommitResult {
  project_name: string;
  author_name: string;
  committed_date: string;
  additions: number;
  deletions: number;
  title: string;
  web_url: string;
}

export interface CompareResult {
  project_name: string;
  ahead: number;
  behind: number;
  status: string;
  additions: number;
  deletions: number;
}

export interface JobStatusResponse {
  job_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  type?: 'scan' | 'commits' | 'compare';
  results?: any[];
  error?: string;
}

export type ActiveTool = 'scanner' | 'commits' | 'compare';
export type AppTheme = 'dark' | 'light' | 'mint';
