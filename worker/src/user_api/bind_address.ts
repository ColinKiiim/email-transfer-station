import { Context } from 'hono';

import { isAddressCountLimitReached } from "../utils"
import i18n from '../i18n';
import { commonGetUserRole, hideObjectFields, issueAddressJwt } from '../common';
import { recordAuditEvent } from '../audit';
import { CONSTANTS } from '../constants';
import { getUserMailReadActor, readStateJoin } from '../mail_read_state';
import { unbindTelegramByAddress } from '../telegram_api/common';

/**
 * The addresses an account owns, as a subquery taking the user id. Every
 * account-wide mail query filters by it, so the scope is decided here and not
 * by what the client asks for.
 */
export const OWNED_ADDRESSES = `SELECT a.name FROM address a`
    + ` JOIN users_address ua ON ua.address_id = a.id WHERE ua.user_id = ?`;

const canManageAssignedAddress = async (
    c: Context<HonoCustomType>,
    userId: number | string
): Promise<boolean> => {
    if (!c.env.ADMIN_USER_ROLE) return false;
    const userRole = await commonGetUserRole(c, userId);
    return userRole?.role === c.env.ADMIN_USER_ROLE;
}

const UserBindAddressModule = {
    bind: async (c: Context<HonoCustomType>) => {
        const { user_id } = c.get("userPayload");
        const { address_id } = c.get("jwtPayload");
        const response = await UserBindAddressModule.bindByID(c, user_id, address_id);
        await recordAuditEvent(c, {
            action: "user_address.bind",
            actor_type: "user",
            actor_id: user_id,
            resource_type: "user_address",
            resource_id: address_id,
            status: response.status < 400 ? "success" : "failed",
            metadata: { user_id, address_id },
        });
        return response;
    },
    bindByID: async (
        c: Context<HonoCustomType>,
        user_id: number | string, address_id: number | string
    ) => {
        const msgs = i18n.getMessagesbyContext(c);
        if (!address_id || !user_id) {
            return c.text(msgs.NoAddressOrUserTokenMsg, 400)
        }
        // check if address exists
        const db_address_id = await c.env.DB.prepare(
            `SELECT id FROM address where id = ?`
        ).bind(address_id).first("id");
        if (!db_address_id) {
            return c.text(msgs.AddressNotFoundMsg, 400)
        }
        // check if user exists
        const db_user_id = await c.env.DB.prepare(
            `SELECT id FROM users where id = ?`
        ).bind(user_id).first("id");
        if (!db_user_id) {
            return c.text(msgs.UserNotFoundMsg, 400)
        }
        // check if binded
        const db_user_address_id = await c.env.DB.prepare(
            `SELECT user_id FROM users_address where user_id = ? and address_id = ?`
        ).bind(user_id, address_id).first("user_id");
        if (db_user_address_id) return c.json({ success: true })
        // check if binded address count
        const userRole = c.get("userRolePayload");
        if (await isAddressCountLimitReached(c, user_id, userRole)) {
            return c.text(msgs.MaxAddressCountReachedMsg, 400)
        }
        // bind
        try {
            const { success } = await c.env.DB.prepare(
                `INSERT INTO users_address (user_id, address_id) VALUES (?, ?)`
            ).bind(user_id, address_id).run();
            if (!success) {
                return c.text(msgs.OperationFailedMsg, 500)
            }
        } catch (e) {
            const error = e as Error;
            if (error.message && error.message.includes("UNIQUE")) {
                return c.text(msgs.AddressAlreadyBindedMsg, 400)
            }
            return c.text(msgs.OperationFailedMsg, 500)
        }
        return c.json({ success: true })
    },
    unbind: async (c: Context<HonoCustomType>) => {
        const msgs = i18n.getMessagesbyContext(c);
        const { user_id } = c.get("userPayload");
        const { address_id } = await c.req.json();
        if (!address_id || !user_id) {
            return c.text(msgs.InvalidAddressOrUserTokenMsg, 400)
        }
        // check if address exists
        const db_address_id = await c.env.DB.prepare(
            `SELECT id FROM address where id = ?`
        ).bind(address_id).first("id");
        if (!db_address_id) {
            return c.text(msgs.AddressNotFoundMsg, 400)
        }
        // check if user exists
        const db_user_id = await c.env.DB.prepare(
            `SELECT id FROM users where id = ?`
        ).bind(user_id).first("id");
        if (!db_user_id) {
            return c.text(msgs.UserNotFoundMsg, 400)
        }
        if (!await canManageAssignedAddress(c, user_id)) {
            return c.text(msgs.UserSelfManageAddressDisabledMsg, 403)
        }
        // unbind
        try {
            const { success } = await c.env.DB.prepare(
                `DELETE FROM users_address where user_id = ? and address_id = ?`
            ).bind(user_id, address_id).run();
            if (!success) {
                return c.text(msgs.OperationFailedMsg, 500)
            }
        } catch (e) {
            return c.text(msgs.OperationFailedMsg, 500)
        }
        await recordAuditEvent(c, {
            action: "user_address.unbind",
            actor_type: "user",
            actor_id: user_id,
            resource_type: "user_address",
            resource_id: address_id,
            status: "success",
            metadata: { user_id, address_id },
        });
        return c.json({ success: true })
    },
    getBindedAddresses: async (c: Context<HonoCustomType>) => {
        const userPayload = c.get("userPayload");
        const results = await UserBindAddressModule.getBindedAddressesById(c, userPayload.user_id);
        const readJoin = readStateJoin(getUserMailReadActor(userPayload));
        const { results: unread } = await c.env.DB.prepare(
            `SELECT r.address, COUNT(*) AS count FROM raw_mails r ${readJoin.sql}`
            + ` WHERE r.address IN (${OWNED_ADDRESSES}) AND mrs.id IS NULL GROUP BY r.address`
        ).bind(...readJoin.params, userPayload.user_id).all<{ address: string, count: number }>();
        const unreadByAddress = new Map(unread.map((row) => [row.address, row.count]));
        return c.json({
            results: results.map((row) => ({ ...row, unread_count: unreadByAddress.get(row.name) ?? 0 })),
        });
    },
    getBindedAddressesById: async (
        c: Context<HonoCustomType>, user_id: number | string
    ): Promise<{
        id: number;
        name: string;
        mail_count: number;
        send_count: number;
        created_at: string;
        updated_at: string;
    }[]> => {
        const msgs = i18n.getMessagesbyContext(c);
        if (!user_id) {
            throw new Error(msgs.UserNotFoundMsg);
        }
        // select binded address
        const { results } = await c.env.DB.prepare(
            `SELECT a.*,`
            + ` (SELECT COUNT(*) FROM raw_mails WHERE address = a.name) AS mail_count,`
            + ` (SELECT COUNT(*) FROM sendbox WHERE address = a.name) AS send_count`
            + ` FROM address a `
            + ` JOIN users_address ua `
            + ` ON ua.address_id = a.id `
            + ` WHERE ua.user_id = ?`
            + ` ORDER BY a.id DESC`
        ).bind(user_id).all<{
            id: number;
            name: string;
            mail_count: number;
            send_count: number;
            created_at: string;
            updated_at: string;
        }>();
        return (results || []).map((row) => hideObjectFields(row, ['password']));
    },
    getBindedAddressJwt: async (c: Context<HonoCustomType>) => {
        const msgs = i18n.getMessagesbyContext(c);
        const { address_id } = c.req.param();
        // check binded
        const { user_id } = c.get("userPayload");
        if (!address_id || !user_id) {
            return c.text(msgs.InvalidAddressOrUserTokenMsg, 400)
        }
        // check users_address if address binded
        const db_user_id = await c.env.DB.prepare(
            `SELECT user_id FROM users_address WHERE address_id = ? and user_id = ?`
        ).bind(address_id, user_id).first("user_id");
        if (!db_user_id) {
            return c.text(msgs.AddressNotBindedMsg, 400)
        }
        const address = await c.env.DB.prepare(
            `SELECT name, COALESCE(credential_version, 1) AS credential_version FROM address WHERE id = ? `
        ).bind(address_id).first<{ name: string, credential_version: number }>();
        if (!address) {
            return c.text(msgs.AddressNotFoundMsg, 400)
        }
        const jwt = await issueAddressJwt(c, address.name, address_id, address.credential_version);
        return c.json({
            jwt: jwt
        })
    },
    transferAddress: async (c: Context<HonoCustomType>) => {
        const msgs = i18n.getMessagesbyContext(c);
        const { user_id } = c.get("userPayload");
        const { address_id, target_user_email } = await c.req.json();
        // check if address exists
        const address = await c.env.DB.prepare(
            `SELECT name FROM address where id = ?`
        ).bind(address_id).first<string>("name");
        if (!address) {
            return c.text(msgs.AddressNotFoundMsg, 400)
        }
        // check if user exists
        const db_user_id = await c.env.DB.prepare(
            `SELECT id FROM users where id = ?`
        ).bind(user_id).first("id");
        if (!db_user_id) {
            return c.text(msgs.UserNotFoundMsg, 400)
        }
        if (!await canManageAssignedAddress(c, user_id)) {
            return c.text(msgs.UserSelfManageAddressDisabledMsg, 403)
        }
        // check if target user exists
        const target_user_id = await c.env.DB.prepare(
            `SELECT id FROM users where user_email = ?`
        ).bind(target_user_email).first<number>("id");
        if (!target_user_id) {
            return c.text(msgs.TargetUserNotFoundMsg, 400)
        }
        // check target user binded address count
        const userRoleObj = await commonGetUserRole(c, target_user_id);
        if (await isAddressCountLimitReached(c, target_user_id, userRoleObj?.role)) {
            return c.text(msgs.MaxAddressCountReachedMsg, 400)
        }
        // check if binded
        const db_user_address_id = await c.env.DB.prepare(
            `SELECT user_id FROM users_address where user_id = ? and address_id = ?`
        ).bind(user_id, address_id).first("user_id");
        if (!db_user_address_id) return c.text(msgs.AddressNotBindedMsg, 400)
        // The mailbox changes hands with its mail. Everything that lets the old
        // owner read it goes: credentials, password, share links, Telegram and
        // webhook delivery, and the auto-reply written in their name.
        try {
            await unbindTelegramByAddress(c, address);
            if (c.env.KV) {
                await c.env.KV.delete(`${CONSTANTS.WEBHOOK_KV_USER_SETTINGS_KEY}:${address}`);
            }
            await c.env.DB.batch([
                c.env.DB.prepare(
                    `UPDATE users_address SET user_id = ? WHERE user_id = ? AND address_id = ?`
                ).bind(target_user_id, user_id, address_id),
                c.env.DB.prepare(
                    `UPDATE address SET password = NULL, credential_version = COALESCE(credential_version, 1) + 1,`
                    + ` updated_at = datetime('now') WHERE id = ?`
                ).bind(address_id),
                c.env.DB.prepare(`DELETE FROM address_share_tokens WHERE address_id = ?`).bind(address_id),
                c.env.DB.prepare(`DELETE FROM auto_reply_mails WHERE address = ?`).bind(address),
            ]);
        } catch (error) {
            console.error("transfer address failed", error);
            return c.text(msgs.OperationFailedMsg, 500)
        }
        await recordAuditEvent(c, {
            action: "user_address.transfer",
            actor_type: "user",
            actor_id: user_id,
            resource_type: "user_address",
            resource_id: address_id,
            status: "success",
            metadata: { from_user_id: user_id, to_user_id: target_user_id, address_id },
        });
        return c.json({ success: true })
    }
}

export default UserBindAddressModule;
