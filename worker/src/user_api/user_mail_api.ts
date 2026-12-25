import { Context } from "hono";
import i18n from "../i18n";
import { handleListQuery } from "../common";
import { getBooleanValue } from "../utils";
import {
    getRawMailWithReadState,
    getUserMailReadActor,
    listRawMailsWithReadState,
    readStateFromRequest,
    updateRawMailReadState,
} from "../mail_read_state";
import { OWNED_ADDRESSES } from "./bind_address";

/** Rows of this account's addresses; `address` narrows them to one and can never widen them. */
const ownedScope = (c: Context<HonoCustomType>, column: string): { sql: string, params: string[] } => {
    const owned = `${column} IN (${OWNED_ADDRESSES})`;
    const userId = String(c.get("userPayload").user_id);
    const { address } = c.req.query();
    return address
        ? { sql: `${owned} AND ${column} = ?`, params: [userId, address] }
        : { sql: owned, params: [userId] };
};

export default {
    getMails: async (c: Context<HonoCustomType>) => {
        const { limit, offset } = c.req.query();
        const scope = ownedScope(c, "r.address");
        return listRawMailsWithReadState(
            c,
            getUserMailReadActor(c.get("userPayload")),
            `WHERE ${scope.sql}`,
            scope.params,
            limit,
            offset,
        );
    },
    getMail: async (c: Context<HonoCustomType>) => {
        const scope = ownedScope(c, "r.address");
        return getRawMailWithReadState(
            c,
            getUserMailReadActor(c.get("userPayload")),
            `WHERE r.id = ? AND ${scope.sql}`,
            [c.req.param("id") ?? null, ...scope.params],
        );
    },
    updateReadState: async (c: Context<HonoCustomType>) => {
        const scope = ownedScope(c, "address");
        return updateRawMailReadState(
            c,
            getUserMailReadActor(c.get("userPayload")),
            c.req.param("id") ?? "",
            `AND ${scope.sql}`,
            scope.params,
            await readStateFromRequest(c),
        );
    },
    deleteMail: async (c: Context<HonoCustomType>) => {
        const msgs = i18n.getMessagesbyContext(c);
        if (!getBooleanValue(c.env.ENABLE_USER_DELETE_EMAIL)) {
            return c.text(msgs.UserDeleteEmailDisabledMsg, 403)
        }
        const id = c.req.param("id") ?? null;
        const scope = ownedScope(c, "address");
        await c.env.DB.prepare(
            `DELETE FROM mail_read_states`
            + ` WHERE mail_id IN (SELECT id FROM raw_mails WHERE id = ? AND ${scope.sql})`
        ).bind(id, ...scope.params).run();
        const { success } = await c.env.DB.prepare(
            `DELETE FROM raw_mails WHERE id = ? AND ${scope.sql}`
        ).bind(id, ...scope.params).run();
        return c.json({ success });
    },
    getSendbox: async (c: Context<HonoCustomType>) => {
        const { limit, offset } = c.req.query();
        const scope = ownedScope(c, "address");
        return handleListQuery(
            c,
            `SELECT * FROM sendbox WHERE ${scope.sql}`,
            `SELECT count(*) AS count FROM sendbox WHERE ${scope.sql}`,
            scope.params,
            limit,
            offset,
        );
    },
    deleteSent: async (c: Context<HonoCustomType>) => {
        const msgs = i18n.getMessagesbyContext(c);
        if (!getBooleanValue(c.env.ENABLE_USER_DELETE_EMAIL)) {
            return c.text(msgs.UserDeleteEmailDisabledMsg, 403)
        }
        const scope = ownedScope(c, "address");
        const { success } = await c.env.DB.prepare(
            `DELETE FROM sendbox WHERE id = ? AND ${scope.sql}`
        ).bind(c.req.param("id") ?? null, ...scope.params).run();
        return c.json({ success });
    },
}
