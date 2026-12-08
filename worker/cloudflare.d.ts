declare module "cloudflare:workers" {
  export const env: {
    ASSETS: {
      fetch(request: Request): Promise<Response>;
    };
  };
}

declare module "cloudflare:node" {
  export function httpServerHandler(options: {
    port: number;
  }): {
    fetch(request: Request): Promise<Response>;
  };
}
