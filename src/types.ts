export type JiraIssue = {
  id: string;
  key: string;
  fields: {
    summary?: string;
    description?: unknown;
    status?: {
      name?: string;
    };
    issuetype?: {
      name?: string;
    };
    labels?: string[];
  };
};

export type JiraSearchResponse = {
  issues?: JiraIssue[];
};

export type JiraTransition = {
  id: string;
  name: string;
  to?: {
    name?: string;
  };
};

export type JiraTransitionsResponse = {
  transitions?: JiraTransition[];
};
