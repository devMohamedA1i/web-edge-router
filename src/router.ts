export type Params = Record<string, string>;

export interface RouteMatch<T = unknown> {
  handler: T;
  params: Params;
  pattern: string;
}

type NodeKind = "static" | "param" | "wildcard";

interface RouteNode<T> {
  kind: NodeKind;
  segment: string;
  children: Map<string, RouteNode<T>>;
  paramChild?: RouteNode<T>;
  wildcardChild?: RouteNode<T>;
  handler?: T;
  pattern?: string;
  methods?: Set<string>;
}

function splitPath(path: string): string[] {
  const clean = path.split("?")[0] ?? "";
  return clean.split("/").filter(Boolean);
}

export class EdgeRouter<T = unknown> {
  private root: RouteNode<T> = { kind: "static", segment: "", children: new Map() };

  add(method: string, pattern: string, handler: T): this {
    const segments = splitPath(pattern);
    let node = this.root;
    for (const segment of segments) {
      if (segment.startsWith(":")) {
        if (!node.paramChild) node.paramChild = { kind: "param", segment: segment.slice(1), children: new Map() };
        node = node.paramChild;
      } else if (segment === "*") {
        if (!node.wildcardChild) node.wildcardChild = { kind: "wildcard", segment, children: new Map() };
        node = node.wildcardChild;
      } else {
        if (!node.children.has(segment)) node.children.set(segment, { kind: "static", segment, children: new Map() });
        node = node.children.get(segment)!;
      }
    }
    node.handler = handler;
    node.pattern = pattern;
    node.methods = new Set([...(node.methods ?? []), method.toUpperCase()]);
    return this;
  }

  get(pattern: string, handler: T) { return this.add("GET", pattern, handler); }
  post(pattern: string, handler: T) { return this.add("POST", pattern, handler); }
  put(pattern: string, handler: T) { return this.add("PUT", pattern, handler); }
  delete(pattern: string, handler: T) { return this.add("DELETE", pattern, handler); }

  match(method: string, url: string): RouteMatch<T> | null {
    const path = (() => { try { return new URL(url).pathname; } catch { return url; } })();
    const segments = splitPath(path);
    const walk = (node: RouteNode<T>, index: number, params: Params): RouteMatch<T> | null => {
      if (index >= segments.length) {
        if (node.handler !== undefined && (node.methods?.has(method.toUpperCase()) || node.methods?.has("ALL"))) {
          return { handler: node.handler, params, pattern: node.pattern ?? path };
        }
        return null;
      }
      const segment = segments[index]!;
      const staticChild = node.children.get(segment);
      if (staticChild) {
        const hit = walk(staticChild, index + 1, params);
        if (hit) return hit;
      }
      if (node.paramChild) {
        const hit = walk(node.paramChild, index + 1, { ...params, [node.paramChild.segment]: decodeURIComponent(segment) });
        if (hit) return hit;
      }
      if (node.wildcardChild) {
        const hit = walk(node.wildcardChild, segments.length, { ...params, "*": segments.slice(index).join("/") });
        if (hit) return hit;
      }
      return null;
    };
    return walk(this.root, 0, {});
  }

  handle(request: Request, fallback?: (req: Request) => Response | Promise<Response>): Promise<Response> | Response {
    const matched = this.match(request.method, request.url);
    if (!matched) {
      if (fallback) return fallback(request);
      return new Response("Not Found", { status: 404 });
    }
    const handler = matched.handler as (req: Request, params: Params) => Response | Promise<Response>;
    return handler(request, matched.params);
  }
}

export function patternFromUrlPattern(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname;
  } catch {
    return url;
  }
}
