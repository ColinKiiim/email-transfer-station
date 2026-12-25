import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";

import { api as userApi } from "../user_api";
import { sqliteD1 } from "./sqlite-d1";

// User 1 owns a@ and b@, user 2 owns c@, nobody owns d@.
const setup = () => {
    const { sqlite, db } = sqliteD1();
    sqlite.exec(readFileSync("../db/schema.sql", "utf8"));
    sqlite.exec(`
        INSERT INTO users (id, user_email, password) VALUES (1, 'one@example.test', 'x'), (2, 'two@example.test', 'x'), (3, 'three@example.test', 'x');
        INSERT INTO address (id, name) VALUES (1, 'a@example.test'), (2, 'b@example.test'), (3, 'c@example.test'), (4, 'd@example.test');
        INSERT INTO users_address (user_id, address_id) VALUES (1, 1), (1, 2), (2, 3);
        INSERT INTO raw_mails (id, address, raw) VALUES (1, 'a@example.test', 'm'), (2, 'b@example.test', 'm'), (3, 'c@example.test', 'm'), (4, 'd@example.test', 'm'), (5, 'a@example.test', 'm');
        INSERT INTO sendbox (id, address, raw) VALUES (1, 'a@example.test', '{}'), (2, 'b@example.test', '{}'), (3, 'c@example.test', '{}'), (4, 'd@example.test', '{}');
    `);
    const env = { DB: db, ENABLE_USER_DELETE_EMAIL: true, DEFAULT_LANG: "en" } as unknown as Bindings;
    const as = (user_id: number) => {
        const app = new Hono<HonoCustomType>();
        app.use("*", async (c, next) => {
            c.set("userPayload", { user_id, user_email: "x" } as UserPayload);
            await next();
        });
        app.route("/", userApi);
        return async (path: string, method = "GET", body?: object) => {
            const res = await app.request(`/user_api${path}`, { method, body: body && JSON.stringify(body) }, env);
            return { status: res.status, body: await res.json() as any };
        };
    };
    const ids = (sql: string) => sqlite.prepare(sql).all().map((row) => row.id);
    return { sqlite, as, ids };
};
const PAGE = "limit=20&offset=0";
const listed = (response: { body: any }) => response.body.results.map((row: any) => row.id);

describe("the account inbox", () => {
    it.each([["mails", [5, 2, 1], [3]], ["sendbox", [2, 1], [3]]])("lists %s of the account's own addresses only", async (path, one, two) => {
        const { as } = setup();
        expect(listed(await as(1)(`/${path}?${PAGE}`))).toEqual(one);
        expect((await as(1)(`/${path}?${PAGE}`)).body.count).toBe(one.length);
        expect(listed(await as(2)(`/${path}?${PAGE}`))).toEqual(two);
        expect(listed(await as(3)(`/${path}?${PAGE}`))).toEqual([]);
    });

    it("narrows to one own address and gives nothing for anyone else's", async () => {
        const { as } = setup();
        for (const path of ["mails", "sendbox"]) {
            expect(listed(await as(1)(`/${path}?${PAGE}&address=b@example.test`))).toEqual([2]);
            for (const address of ["c@example.test", "d@example.test", "' OR 1=1 --"]) {
                expect(listed(await as(1)(`/${path}?${PAGE}&address=${encodeURIComponent(address)}`))).toEqual([]);
            }
        }
    });

    it("cannot open, mark or delete another account's mail by id", async () => {
        const { as, ids } = setup();
        const one = as(1);
        expect((await one("/mails/1")).body.id).toBe(1);
        for (const id of [3, 4]) {
            expect((await one(`/mails/${id}`)).body).toBeNull();
            expect((await one(`/mails/${id}?address=c@example.test`)).body).toBeNull();
            expect((await one(`/mails/${id}/read_state`, "PATCH", { read: true })).status).toBe(404);
            await one(`/mails/${id}`, "DELETE");
            await one(`/sendbox/${id}`, "DELETE");
        }
        expect(ids("SELECT id FROM raw_mails ORDER BY id")).toEqual([1, 2, 3, 4, 5]);
        expect(ids("SELECT id FROM sendbox ORDER BY id")).toEqual([1, 2, 3, 4]);

        await one("/mails/1", "DELETE");
        await one("/sendbox/1", "DELETE");
        expect(ids("SELECT id FROM raw_mails ORDER BY id")).toEqual([2, 3, 4, 5]);
        expect(ids("SELECT id FROM sendbox ORDER BY id")).toEqual([2, 3, 4]);
    });

    it("counts unread per address and drops a transferred address at once", async () => {
        const { sqlite, as } = setup();
        const one = as(1);
        const unread = async () => Object.fromEntries(
            (await one("/bind_address")).body.results.map((row: any) => [row.name, row.unread_count]));
        expect(await unread()).toEqual({ "a@example.test": 2, "b@example.test": 1 });
        await one("/mails/1/read_state", "PATCH", { read: true });
        expect(await unread()).toEqual({ "a@example.test": 1, "b@example.test": 1 });

        sqlite.exec("UPDATE users_address SET user_id = 2 WHERE address_id = 1");
        expect(await unread()).toEqual({ "b@example.test": 1 });
        expect(listed(await one(`/mails?${PAGE}`))).toEqual([2]);
    });

    it("keeps old home-page reads, ignores later reads by a credential holder", async () => {
        const { sqlite, as } = setup();
        const one = as(1);
        sqlite.exec(`
            INSERT INTO mail_read_states (mail_id, actor_type, actor_id, read_at) VALUES
                (1, 'address', '1', '2026-12-01 08:00:00'),
                (2, 'address', '2', '2027-01-05 08:00:00');
        `);
        const unread = async () => (await one(`/mails?${PAGE}`)).body.results.filter((row: any) => row.unread).map((row: any) => row.id);
        expect(await unread()).toEqual([5, 2]);
        expect((await one(`/mails?${PAGE}`)).body.unread_count).toBe(2);

        await one("/mails/1/read_state", "PATCH", { read: true });
        expect(listed(await one(`/mails?${PAGE}`))).toEqual([5, 2, 1]);
        await one("/mails/1/read_state", "PATCH", { read: false });
        expect(await unread()).toEqual([5, 2, 1]);
    });
});
