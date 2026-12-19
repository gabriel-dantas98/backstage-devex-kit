interface Endpoint {
  baseUrl: string;
  /** @visibility secret */
  token?: string;
  /** Base64 encoded PEM CA bundle. */
  caData?: string;
}

export interface Config {
  homeReports?: {
    /** @visibility secret */
    openRouterApiKey: string;
    allowedUsers: string[];
  };
  developerHub?: {
    services: Array<{
      id: string;
      name: string;
      owner: string;
      environment: string;
      allowedUsers: string[];
      kubernetes?: Endpoint & { namespace: string; deployment: string };
      argo?: Endpoint & { application: string };
      github?: Endpoint & { repository: string; number?: number };
      prometheus?: Endpoint & { latencyQuery: string; trafficQuery: string };
      loki?: Endpoint & { query: string; service?: string };
      tempo?: Endpoint;
    }>;
  };
}
