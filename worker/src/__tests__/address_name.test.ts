import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { expect, it } from "vitest";

import { newAddress } from "../common";
import { sqliteD1 } from "./sqlite-d1";

it.each([
    ["gmail-junyu.chatgpt", "gmail-junyu.chatgpt"],
    ["a_b", "a_b"],
    ["a b+c@d/e", "abcde"],
    [".a..b.", "a.b"],
])("creates %s as %s", async (name, expected) => {
    const { sqlite, db } = sqliteD1();
    sqlite.exec(readFileSync("../db/schema.sql", "utf8"));
    const env = { DB: db, DOMAINS: ["example.test"], JWT_SECRET: "test" } as unknown as Bindings;
    const app = new Hono<HonoCustomType>();
    app.get("/", async (c) => c.json(await newAddress(c, { name, domain: "example.test", enablePrefix: false })));
    const res = await app.request("/", {}, env, { waitUntil: () => { }, passThroughOnException: () => { } } as any);
    expect((await res.json() as any).address).toBe(`${expected}@example.test`);
});
