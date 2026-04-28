import type { Config } from './config.js';
import type { JiraIssue, JiraSearchResponse, JiraTransition, JiraTransitionsResponse } from './types.js';

export class JiraClient {
  constructor(private readonly config: Config) {}

  async findFirstTodoAiIssue(): Promise<JiraIssue | undefined> {
    const response = await this.request<JiraSearchResponse>('/rest/api/3/search/jql', {
      method: 'POST',
      body: JSON.stringify({
        jql: this.config.jiraJql,
        maxResults: 1,
        fields: ['summary', 'description', 'status', 'issuetype', 'labels']
      })
    });

    return response.issues?.[0];
  }

  async transitionIssue(issueKey: string, targetStatus: string): Promise<void> {
    const transitionId = await this.findTransitionId(issueKey, targetStatus);

    await this.request<void>(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/transitions`, {
      method: 'POST',
      body: JSON.stringify({
        transition: {
          id: transitionId
        }
      })
    });
  }

  async addPrComment(issueKey: string, prUrl: string): Promise<void> {
    await this.request<void>(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, {
      method: 'POST',
      body: JSON.stringify({
        body: {
          type: 'doc',
          version: 1,
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Draft PR: '
                },
                {
                  type: 'text',
                  text: prUrl,
                  marks: [
                    {
                      type: 'link',
                      attrs: {
                        href: prUrl
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      })
    });
  }

  private async findTransitionId(issueKey: string, targetStatus: string): Promise<string> {
    const response = await this.request<JiraTransitionsResponse>(
      `/rest/api/3/issue/${encodeURIComponent(issueKey)}/transitions`,
      { method: 'GET' }
    );

    const transitions = response.transitions ?? [];
    const target = normalize(targetStatus);
    const transition = transitions.find((item) => normalize(item.to?.name) === target)
      ?? transitions.find((item) => normalize(item.name) === target);

    if (!transition) {
      const available = transitions.map(formatTransition).join(', ') || 'none';
      throw new Error(`No Jira transition to "${targetStatus}" is available for ${issueKey}. Available: ${available}`);
    }

    return transition.id;
  }

  private async request<T>(pathname: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${this.config.jiraBaseUrl}${pathname}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: this.authorizationHeader(),
        ...init.headers
      }
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Jira API ${init.method ?? 'GET'} ${pathname} failed: ${response.status} ${response.statusText} ${body}`);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return await response.json() as T;
  }

  private authorizationHeader(): string {
    const credentials = Buffer.from(`${this.config.jiraEmail}:${this.config.jiraApiToken}`, 'utf8').toString('base64');
    return `Basic ${credentials}`;
  }
}

function normalize(value: string | undefined): string {
  return value?.trim().toLowerCase() ?? '';
}

function formatTransition(transition: JiraTransition): string {
  const to = transition.to?.name ? ` -> ${transition.to.name}` : '';
  return `${transition.id}:${transition.name}${to}`;
}
