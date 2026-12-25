import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";

import { validateAddressJwtPayload } from "../address_authority";
import { CONSTANTS } from "../constants";
import bindAddress from "../user_api/bind_address";
import { sqliteD1 } from "./sqlite-d1";

const ADDRESS = "ops@example.test";

const setup = () => {
    const { sqlite, db } = sqliteD1();
    sqlite.exec(readFileSync("../db/schema.sql", "utf8"));
    sqlite.exec(`
        INSERT INTO users (id, user_email, password) VALUES (1, 'old@example.test', 'x'), (2, 'new@example.test', 'x');
        INSERT INTO user_roles (user_id, role_text) VALUES (1, 'admin');
        INSERT INTO address (id, name, password, credential_version) VALUES (7, '${ADDRESS}', 'hash', 3);
        INSERT INTO users_address (user_id, address_id) VALUES (1, 7);
        INSERT INTO raw_mails (id, address, raw) VALUES (11, '${ADDRESS}', 'hello');
        INSERT INTO sendbox (id, address, raw) VALUES (12, '${ADDRESS}', '{}');
        INSERT INTO address_share_tokens (address_id, token_hash) VALUES (7, 'hash-of-link');
        INSERT INTO auto_reply_mails (address, message) VALUES ('${ADDRESS}', 'away');
    `);
    const kv = new Map([
        [`${CONSTANTS.TG_KV_PREFIX}:${ADDRESS}`, "555"],
        [`${CONSTANTS.WEBHOOK_KV_USER_SETTINGS_KEY}:${ADDRESS}`, "{}"],
    ]);
    const env = {
        DB: db,
        KV: {
            get: async (key: string, type?: string) => type === "json" ? JSON.parse(kv.get(key) ?? "null") : kv.get(key) ?? null,
            put: async (key: string, value: string) => { kv.set(key, value); },
            delete: async (key: string) => { kv.delete(key); },
        },
        ADMIN_USER_ROLE: "admin",
        USER_ROLES: [{ domains: ["example.test"], role: "admin", prefix: "" }],
        DEFAULT_LANG: "en",
        JWT_SECRET: "fixture-jwt-secret",
    } as unknown as Bindings;
    const app = new Hono<HonoCustomType>();
    app.use("*", async (c, next) => {
        c.set("userPayload", { user_id: 1, user_email: "old@example.test" } as UserPayload);
        await next();
    });
    app.post("/transfer", bindAddress.transferAddress);
    app.get("/old-credential", async (c) => c.json(await validateAddressJwtPayload(
        c, { address: ADDRESS, address_id: 7, credential_version: 3 } as JwtPayload)));
    app.get("/open", async (c) => {
        c.req.param = (() => ({ address_id: "7" })) as never;
        return bindAddress.getBindedAddressJwt(c);
    });
    const transfer = (email: string) => app.request("/transfer", {
        method: "POST",
        body: JSON.stringify({ address_id: 7, target_user_email: email }),
    }, env);
    return { sqlite, kv, transfer, get: (path: string) => app.request(path, {}, env) };
};

describe("transferring an address", () => {
    it("moves the mailbox with its mail and shuts the old owner out", async () => {
        const { sqlite, kv, transfer, get } = setup();
        expect(await (await get("/old-credential")).json()).toBe(true);

        expect((await transfer("new@example.test")).status).toBe(200);

        const count = (sql: string) => sqlite.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get()?.n;
        expect(sqlite.prepare("SELECT user_id FROM users_address WHERE address_id = 7").get()?.user_id).toBe(2);
        expect(count("raw_mails")).toBe(1);
        expect(count("sendbox")).toBe(1);

        expect(await (await get("/old-credential")).json()).toBe(false);
        expect((await get("/open")).status).toBe(400);
        expect(sqlite.prepare("SELECT password FROM address WHERE id = 7").get()?.password).toBeNull();
        expect(count("address_share_tokens")).toBe(0);
        expect(count("auto_reply_mails")).toBe(0);
        expect(kv.has(`${CONSTANTS.TG_KV_PREFIX}:${ADDRESS}`)).toBe(false);
        expect(kv.has(`${CONSTANTS.WEBHOOK_KV_USER_SETTINGS_KEY}:${ADDRESS}`)).toBe(false);
    });

    it("changes nothing when the other account does not exist", async () => {
        const { sqlite, transfer, get } = setup();
        expect((await transfer("nobody@example.test")).status).toBe(400);
        expect(sqlite.prepare("SELECT user_id FROM users_address WHERE address_id = 7").get()?.user_id).toBe(1);
        expect(await (await get("/old-credential")).json()).toBe(true);
    });
});
