import { LocaleMessages } from "./type";

const messages: LocaleMessages = {
    CustomAuthPasswordMsg: "Enter the access password first",
    UserTokenExpiredMsg: "Your sign-in expired. Sign in again",
    UserAcceesTokenExpiredMsg: "Your sign-in expired. Refresh the page",
    UserRoleIsNotAdminMsg: "Your account isn't an administrator",
    NeedAdminPasswordMsg: "Sign in to the admin console first",

    KVNotAvailableMsg: "KV is not available, please contact the administrator",
    DBNotAvailableMsg: "DB is not available, please contact the administrator",
    JWTSecretNotSetMsg: "JWT_SECRET is not set, please contact the administrator",
    WebhookNotEnabledMsg: "Webhook is not enabled, please contact the administrator",
    DomainsNotSetMsg: "Domains are not set, please contact the administrator",

    TurnstileCheckFailedMsg: "The human check didn't pass. Try again",
    NewAddressDisabledMsg: "New addresses are turned off. Contact your administrator",
    NewAddressAnonymousDisabledMsg: "Sign in to create an address",
    FailedCreateAddressMsg: "Failed to create address",
    InvalidAddressMsg: "Invalid address",
    InvalidAddressCredentialMsg: "Invalid address credential",
    UserDeleteEmailDisabledMsg: "Deleting is turned off here. Contact your administrator",

    UserNotFoundMsg: "User not found",
    UserAlreadyExistsMsg: "This email is already registered. Sign in instead",
    FailedToRegisterMsg: "Failed to register",
    UserRegistrationDisabledMsg: "User registration is disabled, please contact the administrator",
    UserMailDomainMustInMsg: "This email's domain isn't allowed",
    UserEmailNotMatchRegexMsg: "This email can't be used to sign up",
    InvalidVerifyCodeMsg: "The code is wrong or expired",
    InvalidEmailOrPasswordMsg: "Email or password is incorrect",
    VerifyMailSenderNotSetMsg: "Verify mail sender address is not set, please contact the administrator",
    CodeAlreadySentMsg: "Code already sent, please wait",
    InvalidUserDefaultRoleMsg: "Invalid user default role, please contact the administrator",
    FailedUpdateUserDefaultRoleMsg: "Failed to update user default role, please contact the administrator",

    Oauth2ClientIDNotFoundMsg: "Oauth2 client ID is not set, please contact the administrator",
    Oauth2CliendIDOrCodeMissingMsg: "Oauth2 client ID or code is missing",
    Oauth2FailedGetUserInfoMsg: "Failed to get user info from Oauth2 provider",
    Oauth2FailedGetAccessTokenMsg: "Failed to get access token from Oauth2 provider",
    Oauth2FailedGetUserEmailMsg: "Failed to get user email from Oauth2 provider",

    PasswordChangeDisabledMsg: "Password change is disabled",
    NewPasswordRequiredMsg: "New password is required",
    InvalidAddressTokenMsg: "Invalid address token",
    FailedUpdatePasswordMsg: "Failed to update password",
    PasswordLoginDisabledMsg: "Password login is disabled",
    EmailPasswordRequiredMsg: "Email and password are required",
    AddressNotFoundMsg: "Address not found",

    // Common messages (merged similar ones)
    OperationFailedMsg: "Operation failed",
    RequiredFieldMsg: "Required field is missing",
    InvalidInputMsg: "Invalid input",

    // Address related
    NameTooShortMsg: "Name is too short",
    NameTooLongMsg: "Name is too long",
    InvalidDomainMsg: "Invalid domain",
    RandomSubdomainNotAllowedMsg: "Random subdomain is not enabled for this domain",
    AddressAlreadyExistsMsg: "Address already exists",
    MaxAddressCountReachedMsg: "Max address count reached",
    AddressNotBindedMsg: "This address isn't bound",
    AddressAlreadyBindedMsg: "This address is bound to another account",
    TargetUserNotFoundMsg: "Target user not found",
    ShareTokenNotFoundMsg: "Share link record not found",

    // Send mail related
    NoBalanceMsg: "No messages left to send",
    AddressBlockedMsg: "Address is blocked",
    SubjectEmptyMsg: "Subject is empty",
    ContentEmptyMsg: "Content is empty",
    AlreadyRequestedMsg: "Already requested",
    EnableResendOrSmtpMsg: "Please enable resend or smtp for this domain",
    EnableResendOrSmtpOrSendMailMsg: "Please enable resend, smtp or SEND_MAIL for this domain",
    ServerSendMailDailyLimitMsg: "Server daily send quota has been reached",
    ServerSendMailMonthlyLimitMsg: "Server monthly send quota has been reached",
    InvalidToMailMsg: "Invalid recipient address",

    // Admin related
    InvalidAddressIdMsg: "Invalid address_id",
    EnableKVMsg: "Please enable KV first",
    EnableSendMailMsg: "Please enable SEND_MAIL first",
    EnableSendMailForDomainMsg: "Please enable SEND_MAIL for this domain first",
    InvalidCleanupConfigMsg: "Invalid cleanType or cleanDays",
    InvalidCleanTypeMsg: "Invalid cleanType",
    EnableKVForMailVerifyMsg: "Please enable KV first if you want to enable mail verify",
    VerifyMailDomainInvalidMsg: "VerifyMailSender domain must be in",
    InvalidMaxAddressCountMsg: "Invalid maxAddressCount",
    FailedDeleteUserMsg: "Failed to delete user",
    LastAdminCannotDeleteAccountMsg: "The only administrator can't delete this account",
    InvalidUserIdMsg: "Invalid user_id",
    InvalidRoleTextMsg: "Invalid role_text",

    // SQL validation
    SqlEmptyMsg: "SQL statement is empty",
    SqlTooLongMsg: "SQL statement is too long (max 1000 characters)",
    SqlOnlyDeleteMsg: "Only DELETE statements are allowed",
    SqlSingleStatementMsg: "Only single SQL statement is allowed",
    SqlNoCommentsMsg: "SQL comments are not allowed",

    AuthenticationFailedMsg: "Authentication failed",
    RegistrationFailedMsg: "Registration failed",

    // Auto reply related
    AutoReplyDisabledMsg: "Auto reply is disabled",
    InvalidAutoReplyMsg: "Invalid subject or message",
    SubjectOrMessageTooLongMsg: "Subject or message is too long",

    // Bind address related
    NoAddressOrUserTokenMsg: "No address or user token",
    InvalidAddressOrUserTokenMsg: "Invalid address or user token",
    UserSelfManageAddressDisabledMsg: "This account cannot transfer or unbind assigned addresses",

    // Pagination related
    InvalidLimitMsg: "Invalid limit",
    InvalidOffsetMsg: "Invalid offset",

    // Clear inbox/sent items related
    FailedClearInboxMsg: "Failed to clear inbox",
    FailedClearSentItemsMsg: "Failed to clear sent items",

    // Webhook related
    WebhookNotAllowedForUserMsg: "Webhook settings is not allowed for this user",

    // IP blacklist related
    InvalidIpBlacklistSettingMsg: "Invalid IP blacklist setting",
    BlacklistExceedsMaxSizeMsg: "Blacklist exceeds maximum size",

    // Telegram bot messages
    TgUnableGetUserInfoMsg: "Unable to get user info",
    TgNoPermissionMsg: "You don't have permission to use this bot",
    TgWelcomeMsg: "Welcome! You can open the mini app",
    TgCurrentPrefixMsg: "Current prefix enabled:",
    TgCurrentDomainsMsg: "Available domains:",
    TgAvailableCommandsMsg: "Available commands:",
    TgCreateSuccessMsg: "Address created successfully:",
    TgCreateFailedMsg: "Failed to create address:",
    TgBindSuccessMsg: "Binding successful:",
    TgBindFailedMsg: "Binding failed:",
    TgUnbindSuccessMsg: "Unbinding successful:",
    TgUnbindFailedMsg: "Unbinding failed:",
    TgDeleteSuccessMsg: "Deleted successfully:",
    TgDeleteFailedMsg: "Delete failed:",
    TgAddressListMsg: "Address list:",
    TgGetAddressFailedMsg: "Failed to get address list:",
    TgCleanSuccessMsg: "Invalid addresses cleaned:",
    TgCurrentAddressListMsg: "Current address list:",
    TgCleanFailedMsg: "Failed to clean invalid addresses:",
    TgNotBoundAddressMsg: "This address is not bound:",
    TgInvalidAddressMsg: "Invalid address",
    TgNoMoreMailsMsg: "No more mails",
    TgNoMailMsg: "No mail",
    TgGetMailFailedMsg: "Failed to get mail:",
    TgParseMailFailedMsg: "Failed to parse mail:",
    TgViewMailBtnMsg: "View Mail",
    TgPrevBtnMsg: "Prev",
    TgNextBtnMsg: "Next",
    TgPleaseInputCredentialMsg: "Please enter credential",
    TgPleaseInputAddressMsg: "Please enter address",
    TgAddressMsg: "Address:",
    TgPasswordMsg: "Password:",
    TgCredentialMsg: "Credential:",
    TgNoSenderMsg: "No sender",
    TgMsgTooLongMsg: "Message too long, please view in mini app",
    TgParseFailedViewInAppMsg: "Parse failed, please view in mini app",
    TgMaxAddressReachedMsg: "Maximum address limit reached",
    TgMaxAddressReachedCleanMsg: "Maximum address limit reached, please /cleaninvalidaddress first",
    TgInvalidCredentialMsg: "Invalid credential",
    TgAddressNotYoursMsg: "This address does not belong to you",
    TgLangSetSuccessMsg: "Language set successfully:",
    TgCurrentLangMsg: "Current language:",
    TgSelectLangMsg: "Please select language:",
    TgNoPermissionViewMailMsg: "No permission to view this mail",
    TgBotTokenRequiredMsg: "TELEGRAM_BOT_TOKEN is required",
    TgLangFeatureDisabledMsg: "Language setting feature is disabled. System default language is used.",
}

export default messages;
