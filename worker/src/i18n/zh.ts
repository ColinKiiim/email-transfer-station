import { LocaleMessages } from "./type";

const messages: LocaleMessages = {
    CustomAuthPasswordMsg: "请先输入访问密码",
    UserTokenExpiredMsg: "登录已过期，请重新登录",
    UserAcceesTokenExpiredMsg: "登录已过期，请刷新页面",
    UserRoleIsNotAdminMsg: "你的账号不是管理员，不能进入后台",
    NeedAdminPasswordMsg: "请先登录后台",

    KVNotAvailableMsg: "存储服务暂时不可用，请联系管理员",
    DBNotAvailableMsg: "数据库暂时不可用，请联系管理员",
    JWTSecretNotSetMsg: "JWT_SECRET 未设置，请联系管理员",
    WebhookNotEnabledMsg: "Webhook 没有开启，请联系管理员",
    DomainsNotSetMsg: "还没有设置域名，请联系管理员",

    TurnstileCheckFailedMsg: "人机验证没有通过，请再试一次",
    NewAddressDisabledMsg: "现在不能新建地址，请联系管理员",
    NewAddressAnonymousDisabledMsg: "登录后才能新建地址",
    FailedCreateAddressMsg: "没能新建地址",
    InvalidAddressMsg: "邮箱地址不对",
    InvalidAddressCredentialMsg: "登录凭证无效",
    UserDeleteEmailDisabledMsg: "这里不能删除地址或邮件，请联系管理员",

    UserNotFoundMsg: "用户不存在",
    UserAlreadyExistsMsg: "这个邮箱已经注册过，请直接登录",
    FailedToRegisterMsg: "没能注册，请再试一次",
    UserRegistrationDisabledMsg: "现在不开放注册，请联系管理员",
    UserMailDomainMustInMsg: "这个邮箱的域名不在允许范围内",
    UserEmailNotMatchRegexMsg: "这个邮箱不能用来注册",
    InvalidVerifyCodeMsg: "验证码不对或已过期",
    InvalidEmailOrPasswordMsg: "邮箱或密码不对",
    VerifyMailSenderNotSetMsg: "还没有设置发送验证码的邮箱，请联系管理员",
    CodeAlreadySentMsg: "验证码已发送，请稍等",
    InvalidUserDefaultRoleMsg: "无效的用户默认角色，请联系管理员",
    FailedUpdateUserDefaultRoleMsg: "更新用户默认角色失败，请联系管理员",

    Oauth2ClientIDNotFoundMsg: "Oauth2 客户端 ID 未设置，请联系管理员",
    Oauth2CliendIDOrCodeMissingMsg: "Oauth2 客户端 ID 或 code 缺失",
    Oauth2FailedGetUserInfoMsg: "从 Oauth2 提供商获取用户信息失败",
    Oauth2FailedGetAccessTokenMsg: "从 Oauth2 提供商获取访问令牌失败",
    Oauth2FailedGetUserEmailMsg: "从 Oauth2 提供商获取用户邮箱失败",

    PasswordChangeDisabledMsg: "现在不能修改密码",
    NewPasswordRequiredMsg: "请填写新密码",
    InvalidAddressTokenMsg: "登录凭证无效",
    FailedUpdatePasswordMsg: "没能修改密码，请再试一次",
    PasswordLoginDisabledMsg: "没有开放密码登录",
    EmailPasswordRequiredMsg: "请填写邮箱和密码",
    AddressNotFoundMsg: "邮箱地址不存在",

    // Common messages (merged similar ones)
    OperationFailedMsg: "没有成功，请再试一次",
    RequiredFieldMsg: "有内容没有填",
    InvalidInputMsg: "填写的内容不对",

    // Address related
    NameTooShortMsg: "名称太短",
    NameTooLongMsg: "名称太长",
    InvalidDomainMsg: "这个域名不能用",
    RandomSubdomainNotAllowedMsg: "这个域名不能使用随机子域名",
    AddressAlreadyExistsMsg: "这个地址已经有人用了",
    MaxAddressCountReachedMsg: "地址数量已达上限",
    AddressNotBindedMsg: "这个地址没有绑定",
    AddressAlreadyBindedMsg: "这个地址已绑定其他账号，请先解绑",
    TargetUserNotFoundMsg: "没有找到对方的账号",
    ShareTokenNotFoundMsg: "没有找到这个分享链接",

    // Send mail related
    NoBalanceMsg: "发信额度用完了",
    AddressBlockedMsg: "这个地址不能发信",
    SubjectEmptyMsg: "请填写主题",
    ContentEmptyMsg: "还没有写正文",
    AlreadyRequestedMsg: "已经申请过了",
    EnableResendOrSmtpMsg: "请先为此域名启用 resend 或 smtp",
    EnableResendOrSmtpOrSendMailMsg: "请先为此域名启用 resend、smtp 或 SEND_MAIL",
    ServerSendMailDailyLimitMsg: "今天的发信数量已达上限，明天再试",
    ServerSendMailMonthlyLimitMsg: "这个月的发信数量已达上限",
    InvalidToMailMsg: "收件人地址不对",

    // Admin related
    InvalidAddressIdMsg: "无效的 address_id",
    EnableKVMsg: "请先启用 KV",
    EnableSendMailMsg: "请先启用 SEND_MAIL",
    EnableSendMailForDomainMsg: "请先为此域名启用 SEND_MAIL",
    InvalidCleanupConfigMsg: "无效的 cleanType 或 cleanDays",
    InvalidCleanTypeMsg: "无效的 cleanType",
    EnableKVForMailVerifyMsg: "如果要启用邮件验证，请先启用 KV",
    VerifyMailDomainInvalidMsg: "验证邮件发送者域名必须在",
    InvalidMaxAddressCountMsg: "无效的 maxAddressCount",
    FailedDeleteUserMsg: "没能删除这个用户",
    LastAdminCannotDeleteAccountMsg: "你是唯一的管理员，不能删除这个账号",
    InvalidUserIdMsg: "无效的 user_id",
    InvalidRoleTextMsg: "无效的 role_text",

    // SQL validation
    SqlEmptyMsg: "SQL 语句为空",
    SqlTooLongMsg: "SQL 语句过长 (最大 1000 字符)",
    SqlOnlyDeleteMsg: "只允许 DELETE 语句",
    SqlSingleStatementMsg: "只允许单条 SQL 语句",
    SqlNoCommentsMsg: "不允许 SQL 注释",

    AuthenticationFailedMsg: "没能登录，请再试一次",
    RegistrationFailedMsg: "没能注册，请再试一次",

    // Auto reply related
    AutoReplyDisabledMsg: "自动回复没有开放",
    InvalidAutoReplyMsg: "请填写主题和内容",
    SubjectOrMessageTooLongMsg: "主题或内容太长",

    // Bind address related
    NoAddressOrUserTokenMsg: "请先登录",
    InvalidAddressOrUserTokenMsg: "登录已过期，请重新登录",
    UserSelfManageAddressDisabledMsg: "你的账号不能转移或解绑地址，请联系管理员",

    // Pagination related
    InvalidLimitMsg: "无效的 limit 参数",
    InvalidOffsetMsg: "无效的 offset 参数",

    // Clear inbox/sent items related
    FailedClearInboxMsg: "没能清空收件箱",
    FailedClearSentItemsMsg: "没能清空已发送",

    // Webhook related
    WebhookNotAllowedForUserMsg: "Webhook 没有对这个地址开放",

    // IP blacklist related
    InvalidIpBlacklistSettingMsg: "无效的 IP 黑名单设置",
    BlacklistExceedsMaxSizeMsg: "黑名单超出最大条目限制",

    // Telegram bot messages
    TgUnableGetUserInfoMsg: "无法获取用户信息",
    TgNoPermissionMsg: "你不能使用这个机器人",
    TgWelcomeMsg: "欢迎，可以打开 mini app 查看邮件",
    TgCurrentPrefixMsg: "地址前缀:",
    TgCurrentDomainsMsg: "当前可用域名:",
    TgAvailableCommandsMsg: "可以用这些命令:",
    TgCreateSuccessMsg: "地址已新建:",
    TgCreateFailedMsg: "没能新建地址:",
    TgBindSuccessMsg: "已绑定:",
    TgBindFailedMsg: "没能绑定:",
    TgUnbindSuccessMsg: "已解绑:",
    TgUnbindFailedMsg: "没能解绑:",
    TgDeleteSuccessMsg: "已删除:",
    TgDeleteFailedMsg: "没能删除:",
    TgAddressListMsg: "地址列表:",
    TgGetAddressFailedMsg: "没能取到地址列表:",
    TgCleanSuccessMsg: "无效地址已清理:",
    TgCurrentAddressListMsg: "现在的地址:",
    TgCleanFailedMsg: "没能清理无效地址:",
    TgNotBoundAddressMsg: "没有绑定这个地址:",
    TgInvalidAddressMsg: "地址无效",
    TgNoMoreMailsMsg: "没有更多邮件了",
    TgNoMailMsg: "还没有邮件",
    TgGetMailFailedMsg: "没能取到邮件:",
    TgParseMailFailedMsg: "邮件打不开:",
    TgViewMailBtnMsg: "查看邮件",
    TgPrevBtnMsg: "上一封",
    TgNextBtnMsg: "下一封",
    TgPleaseInputCredentialMsg: "请输入登录凭证",
    TgPleaseInputAddressMsg: "请输入地址",
    TgAddressMsg: "地址:",
    TgPasswordMsg: "密码:",
    TgCredentialMsg: "登录凭证:",
    TgNoSenderMsg: "未知发件人",
    TgMsgTooLongMsg: "邮件太长，请到 mini app 查看",
    TgParseFailedViewInAppMsg: "这里显示不了，请到 mini app 查看",
    TgMaxAddressReachedMsg: "地址数量已达上限",
    TgMaxAddressReachedCleanMsg: "地址数量已达上限，请先用 /cleaninvalidaddress 清理",
    TgInvalidCredentialMsg: "登录凭证无效",
    TgAddressNotYoursMsg: "这不是你的地址",
    TgLangSetSuccessMsg: "语言已改为:",
    TgCurrentLangMsg: "当前语言:",
    TgSelectLangMsg: "请选择语言:",
    TgNoPermissionViewMailMsg: "你不能看这封邮件",
    TgBotTokenRequiredMsg: "需要设置 TELEGRAM_BOT_TOKEN",
    TgLangFeatureDisabledMsg: "不能更改语言，使用默认语言",
}

export default messages;
