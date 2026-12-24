// Stable ASCII keys: these are filter values and appear in the URL query, so
// they must not change when the UI is translated.
export const FLOW_STATUS_OPTIONS = ['all', 'unread', 'read', 'attachment']
export const SIDEBAR_COLLAPSED_KEY = 'ets-admin-next-sidebar-collapsed'

// Titles come from `admin.nav.<view id>`.
export const VIEW_IDS = ['overview', 'flow', 'identity', 'routing', 'delivery', 'users', 'authenticators', 'ops']

/** `labelKey` and each item's `id` resolve against the `admin.nav` namespace. */
export const NAV_GROUPS = [
    {
        labelKey: 'groupWorkbench',
        items: [
            { id: 'overview', badgeKey: 'overview', icon: 'overview' },
            { id: 'flow', badgeKey: 'mails', icon: 'flow' },
        ],
    },
    {
        labelKey: 'groupResource',
        items: [
            { id: 'identity', badgeKey: 'addresses', icon: 'identity' },
            { id: 'routing', badgeKey: 'domains', icon: 'routing' },
            { id: 'delivery', badgeKey: 'delivery', icon: 'delivery' },
        ],
    },
    {
        labelKey: 'groupGovernance',
        items: [
            { id: 'users', badgeKey: 'users', icon: 'users' },
            { id: 'authenticators', badgeKey: 'authenticators', icon: 'lock' },
            { id: 'ops', badgeKey: 'ops', icon: 'ops' },
        ],
    },
]

export const ICON_SHAPES = {
    overview: [{ tag: 'path', attrs: { d: 'M4 13h7V4H4zM13 20h7V4h-7zM4 20h7v-5H4z' } }],
    flow: [{ tag: 'path', attrs: { d: 'M4 6h16v12H4z' } }, { tag: 'path', attrs: { d: 'm4 7 8 6 8-6' } }],
    identity: [{ tag: 'path', attrs: { d: 'M4 7h16v10H4z' } }, { tag: 'path', attrs: { d: 'M8 11h5M8 14h8' } }],
    routing: [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '8' } },
        { tag: 'path', attrs: { d: 'M4 12h16M12 4c2 2.2 3 4.8 3 8s-1 5.8-3 8M12 4c-2 2.2-3 4.8-3 8s1 5.8 3 8' } },
    ],
    delivery: [{ tag: 'path', attrs: { d: 'M4 12 20 4l-5 16-3-7z' } }],
    users: [
        { tag: 'path', attrs: { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' } },
        { tag: 'circle', attrs: { cx: '9', cy: '7', r: '4' } },
        { tag: 'path', attrs: { d: 'M22 21v-2a4 4 0 0 0-3-3.87' } },
        { tag: 'path', attrs: { d: 'M16 3.13a4 4 0 0 1 0 7.75' } },
    ],
    ops: [{ tag: 'circle', attrs: { cx: '12', cy: '12', r: '3' } }, { tag: 'path', attrs: { d: 'M19 12a7.7 7.7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a7.2 7.2 0 0 0-1.8-1L14.4 3h-4.8l-.3 3.1a7.2 7.2 0 0 0-1.8 1l-2.4-1-2 3.4 2 1.5a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a7.2 7.2 0 0 0 1.8 1l.3 3.1h4.8l.3-3.1a7.2 7.2 0 0 0 1.8-1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1z' } }],
    search: [{ tag: 'path', attrs: { d: 'm21 21-4.2-4.2' } }, { tag: 'circle', attrs: { cx: '11', cy: '11', r: '7' } }],
    lock: [{ tag: 'rect', attrs: { x: '5', y: '10', width: '14', height: '10', rx: '2' } }, { tag: 'path', attrs: { d: 'M8 10V7a4 4 0 0 1 8 0v3' } }],
    check: [{ tag: 'path', attrs: { d: 'm5 12 4 4L19 6' } }],
}

export const TABLE_SPECS = {
    addresses: [
        { labelKey: 'address', type: 'entity', main: 'address', sub: 'note', tags: 'tags' },
        { labelKey: 'owner', key: 'owner' },
        { labelKey: 'received', key: 'mails', type: 'number' },
        { labelKey: 'sent', key: 'sent', type: 'number' },
        { labelKey: 'shareLinks', key: 'packages', type: 'number' },
        { labelKey: 'actions', key: 'actions', type: 'addressActions' },
    ],
    users: [
        { labelKey: 'user', type: 'entity', main: 'user', sub: 'userEmail' },
        { labelKey: 'role', key: 'role' },
        { labelKey: 'address', key: 'addressCount', type: 'number' },
        { labelKey: 'updated', key: 'updated', type: 'time' },
        { labelKey: 'actions', key: 'actions', type: 'userActions' },
    ],
    routing: [
        { labelKey: 'domain', type: 'entity', main: 'domain', sub: 'label' },
        { labelKey: 'receiveMode', key: 'mode' },
        { labelKey: 'status', key: 'setup', type: 'status' },
        { labelKey: 'whoCanCreate', key: 'creation' },
        { labelKey: 'address', key: 'addresses', type: 'number' },
        { labelKey: 'mails', key: 'mails', type: 'number' },
        { labelKey: 'lastVerified', key: 'updated', type: 'time' },
        { labelKey: 'actions', key: 'actions', type: 'domainActions' },
    ],
    notifications: [
        { labelKey: 'feature', type: 'entity', main: 'channel', sub: 'detail' },
        { labelKey: 'status', key: 'status', type: 'status' },
    ],
    sender: [
        { labelKey: 'address', key: 'address' },
        { labelKey: 'balance', key: 'balance', type: 'number' },
        { labelKey: 'status', key: 'status', type: 'status' },
        { labelKey: 'createdAt', key: 'created', type: 'time' },
    ],
    sent: [
        { labelKey: 'time', key: 'time', type: 'time' },
        { labelKey: 'sender', key: 'sender' },
        { labelKey: 'recipient', key: 'to' },
        { labelKey: 'subject', type: 'entity', main: 'subject' },
    ],
    ops: [
        { labelKey: 'item', type: 'entity', main: 'name', sub: 'detail' },
        { labelKey: 'status', key: 'status', type: 'status' },
    ],
}
