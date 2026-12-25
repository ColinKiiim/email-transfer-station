import { LocaleMessages } from "./type";

const messages: LocaleMessages = {
    CustomAuthPasswordMsg: "请先输入访问密码",
    UserTokenExpiredMsg: "登录已过期，请重新登录",
    UserAcceesTokenExpiredMsg: "登录已过期，请刷新页面",
    UserRoleIsNotAdminMsg: "当前账号不是管理员，无法进入后台",
    NeedAdminPasswordMsg: "请先登录后台",

    KVNotAvailableMsg: "存储服务暂时不可用，请联系管理员",
    DBNotAvailableMsg: "数据库暂时不可用，请联系管理员",
    JWTSecretNotSetMsg: "JWT_SECRET 未设置，请联系管理员",
    WebhookNotEnabledMsg: "Webhook 未开启，请联系管理员",
    DomainsNotSetMsg: "未设置域名，请联系管理员",

    TurnstileCheckFailedMsg: "人机验证未通过，请重试",
    NewAddressDisabledMsg: "已停止新建地址，请联系管理员",
    NewAddressAnonymousDisabledMsg: "登录后才能新建地址",
    FailedCreateAddressMsg: "无法新建地址",
    InvalidAddressMsg: "邮箱地址无效",
    InvalidAddressCredentialMsg: "登录凭证无效",
    UserDeleteEmailDisabledMsg: "不允许删除地址或邮件，请联系管理员",

    UserNotFoundMsg: "用户不存在",
    UserAlreadyExistsMsg: "该邮箱已注册，请登录",
    FailedToRegisterMsg: "无法注册，请重试",
    UserRegistrationDisabledMsg: "未开放注册，请联系管理员",
    UserMailDomainMustInMsg: "该邮箱的域名不在允许范围内",
    UserEmailNotMatchRegexMsg: "该邮箱无法用于注册",
    InvalidVerifyCodeMsg: "验证码错误或已过期",
    InvalidEmailOrPasswordMsg: "邮箱或密码错误",
    VerifyMailSenderNotSetMsg: "未设置验证码发件邮箱，请联系管理员",
    CodeAlreadySentMsg: "验证码已发送，请稍候",
    InvalidUserDefaultRoleMsg: "无效的用户默认角色，请联系管理员",
    FailedUpdateUserDefaultRoleMsg: "更新用户默认角色失败，请联系管理员",

    Oauth2ClientIDNotFoundMsg: "Oauth2 客户端 ID 未设置，请联系管理员",
    Oauth2CliendIDOrCodeMissingMsg: "Oauth2 客户端 ID 或 code 缺失",
    Oauth2FailedGetUserInfoMsg: "从 Oauth2 提供商获取用户信息失败",
    Oauth2FailedGetAccessTokenMsg: "从 Oauth2 提供商获取访问令牌失败",
    Oauth2FailedGetUserEmailMsg: "从 Oauth2 提供商获取用户邮箱失败",

    PasswordChangeDisabledMsg: "不允许修改密码",
    NewPasswordRequiredMsg: "请填写新密码",
    InvalidAddressTokenMsg: "登录凭证无效",
    FailedUpdatePasswordMsg: "无法修改密码，请重试",
    PasswordLoginDisabledMsg: "未开放密码登录",
    EmailPasswordRequiredMsg: "请填写邮箱和密码",
    AddressNotFoundMsg: "邮箱地址不存在",

    // Common messages (merged similar ones)
    OperationFailedMsg: "操作失败，请重试",
    RequiredFieldMsg: "请填写必填项",
    InvalidInputMsg: "输入内容无效",

    // Address related
    NameTooShortMsg: "名称过短",
    NameTooLongMsg: "名称过长",
    InvalidDomainMsg: "域名无效",
    RandomSubdomainNotAllowedMsg: "该域名不支持随机子域名",
    AddressAlreadyExistsMsg: "该地址已被使用",
    MaxAddressCountReachedMsg: "地址数量已达上限",
    AddressNotBindedMsg: "该地址未绑定",
    AddressAlreadyBindedMsg: "该地址已绑定其他账号，请先解绑",
    TargetUserNotFoundMsg: "找不到接收账号",
    ShareTokenNotFoundMsg: "找不到该分享链接",

    // Send mail related
    NoBalanceMsg: "发信额度已用完",
    AddressBlockedMsg: "该地址已停止发信",
    SubjectEmptyMsg: "请填写主题",
    ContentEmptyMsg: "请填写正文",
    AlreadyRequestedMsg: "已提交过申请",
    EnableResendOrSmtpMsg: "请先为此域名启用 resend 或 smtp",
    EnableResendOrSmtpOrSendMailMsg: "请先为此域名启用 resend、smtp 或 SEND_MAIL",
    ServerSendMailDailyLimitMsg: "今天的发信数量已达上限，请明天重试",
    ServerSendMailMonthlyLimitMsg: "本月的发信数量已达上限",
    InvalidToMailMsg: "收件人地址无效",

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
    FailedDeleteUserMsg: "无法删除该用户",
    LastAdminCannotDeleteAccountMsg: "无法删除唯一的管理员账号",
    InvalidUserIdMsg: "无效的 user_id",
    InvalidRoleTextMsg: "无效的 role_text",

    // SQL validation
    SqlEmptyMsg: "SQL 语句为空",
    SqlTooLongMsg: "SQL 语句过长 (最大 1000 字符)",
    SqlOnlyDeleteMsg: "只允许 DELETE 语句",
    SqlSingleStatementMsg: "只允许单条 SQL 语句",
    SqlNoCommentsMsg: "不允许 SQL 注释",

    AuthenticationFailedMsg: "无法登录，请重试",
    RegistrationFailedMsg: "无法注册，请重试",

    // Auto reply related
    AutoReplyDisabledMsg: "未开放自动回复",
    InvalidAutoReplyMsg: "请填写主题和内容",
    SubjectOrMessageTooLongMsg: "主题或内容过长",

    // Bind address related
    NoAddressOrUserTokenMsg: "请先登录",
    InvalidAddressOrUserTokenMsg: "登录已过期，请重新登录",
    UserSelfManageAddressDisabledMsg: "当前账号无法转移或解绑地址，请联系管理员",

    // Pagination related
    InvalidLimitMsg: "无效的 limit 参数",
    InvalidOffsetMsg: "无效的 offset 参数",

    // Clear inbox/sent items related
    FailedClearInboxMsg: "无法清空收件箱",
    FailedClearSentItemsMsg: "无法清空已发送",

    // Webhook related
    WebhookNotAllowedForUserMsg: "该地址未开放 Webhook",

    // IP blacklist related
    InvalidIpBlacklistSettingMsg: "无效的 IP 黑名单设置",
    BlacklistExceedsMaxSizeMsg: "黑名单超出最大条目限制",

    // Telegram bot messages
    TgUnableGetUserInfoMsg: "无法获取用户信息",
    TgNoPermissionMsg: "没有权限使用此机器人",
    TgWelcomeMsg: "欢迎使用，可打开 mini app 查看邮件",
    TgCurrentPrefixMsg: "地址前缀:",
    TgCurrentDomainsMsg: "当前可用域名:",
    TgAvailableCommandsMsg: "可用命令:",
    TgCreateSuccessMsg: "地址已新建:",
    TgCreateFailedMsg: "无法新建地址:",
    TgBindSuccessMsg: "已绑定:",
    TgBindFailedMsg: "无法绑定:",
    TgUnbindSuccessMsg: "已解绑:",
    TgUnbindFailedMsg: "无法解绑:",
    TgDeleteSuccessMsg: "已删除:",
    TgDeleteFailedMsg: "无法删除:",
    TgAddressListMsg: "地址列表:",
    TgGetAddressFailedMsg: "无法获取地址列表:",
    TgCleanSuccessMsg: "无效地址已清理:",
    TgCurrentAddressListMsg: "当前地址:",
    TgCleanFailedMsg: "无法清理无效地址:",
    TgNotBoundAddressMsg: "未绑定该地址:",
    TgInvalidAddressMsg: "地址无效",
    TgNoMoreMailsMsg: "没有更多邮件",
    TgNoMailMsg: "暂无邮件",
    TgGetMailFailedMsg: "无法获取邮件:",
    TgParseMailFailedMsg: "无法打开邮件:",
    TgViewMailBtnMsg: "查看邮件",
    TgPrevBtnMsg: "上一封",
    TgNextBtnMsg: "下一封",
    TgPleaseInputCredentialMsg: "请输入登录凭证",
    TgPleaseInputAddressMsg: "请输入地址",
    TgAddressMsg: "地址:",
    TgPasswordMsg: "密码:",
    TgCredentialMsg: "登录凭证:",
    TgNoSenderMsg: "未知发件人",
    TgMsgTooLongMsg: "邮件过长，请在 mini app 中查看",
    TgParseFailedViewInAppMsg: "无法显示此邮件，请在 mini app 中查看",
    TgMaxAddressReachedMsg: "地址数量已达上限",
    TgMaxAddressReachedCleanMsg: "地址数量已达上限，请先用 /cleaninvalidaddress 清理",
    TgInvalidCredentialMsg: "登录凭证无效",
    TgAddressNotYoursMsg: "该地址不属于当前账号",
    TgLangSetSuccessMsg: "语言已改为:",
    TgCurrentLangMsg: "当前语言:",
    TgSelectLangMsg: "请选择语言:",
    TgNoPermissionViewMailMsg: "没有权限查看此邮件",
    TgBotTokenRequiredMsg: "需要设置 TELEGRAM_BOT_TOKEN",
    TgLangFeatureDisabledMsg: "未开放语言设置，将使用默认语言",
}

export default messages;
