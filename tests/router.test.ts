import { describe, expect, it } from "vitest";
import { EdgeRouter } from "../src/router";

describe("EdgeRouter", () => {
  it("matches static, param, and wildcard routes", () => {
    const router = new EdgeRouter<string>();
    router.get("/users/new", "new").get("/users/:id", "show").get("/files/*", "files");
    expect(router.match("GET", "https://x.test/users/new")?.handler).toBe("new");
    expect(router.match("GET", "https://x.test/users/42")).toMatchObject({ handler: "show", params: { id: "42" } });
    expect(router.match("GET", "https://x.test/files/a/b.txt")).toMatchObject({ params: { "*": "a/b.txt" } });
    expect(router.match("POST", "https://x.test/users/42")).toBeNull();
  });

  it("dispatches fetch handlers", async () => {
    const router = new EdgeRouter();
    router.get("/hello/:name", async (_req, params) => Response.json({ hello: params.name }));
    const response = await router.handle(new Request("https://x.test/hello/ada"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ hello: "ada" });
    const missing = await router.handle(new Request("https://x.test/nope"));
    expect(missing.status).toBe(404);
  });
});
