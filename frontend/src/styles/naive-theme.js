/*
 * Naive UI theme overrides.
 *
 * The custom shells (admin console, access workspace) are painted from
 * src/styles/tokens.css, while Naive UI paints itself from its own theme
 * object. Without this bridge the two disagree: Naive's stock primary is a
 * green that clashes with the product's blue chrome, and its dark theme swaps
 * text to white while a hardcoded light shell stays white behind it.
 *
 * The values below mirror tokens.css. They are literals rather than
 * `var(--ets-*)` because Naive derives hover/pressed/disabled states by
 * computing on these colours, and it cannot compute on a CSS variable.
 */

const LIGHT = {
    bg: '#ffffff',
    brand: '#007aff',
    brandHover: '#0068d9',
    brandPressed: '#0059ba',
    brandSuppl: '#0068d9',
    success: '#248a3d',
    warning: '#b25000',
    error: '#d70015',
    info: '#007aff',
    text: '#111111',
    textMuted: '#666666',
    border: '#e5e5e5',
    surface: '#ffffff',
    surfaceAlt: '#f7f7f7',
    input: '#ffffff',
    hover: 'rgba(0, 0, 0, 0.045)',
}

const DARK = {
    bg: '#000000',
    brand: '#0a84ff',
    brandHover: '#409cff',
    brandPressed: '#0071e3',
    brandSuppl: '#409cff',
    success: '#30d158',
    warning: '#ff9f0a',
    error: '#ff453a',
    info: '#0a84ff',
    text: '#f5f5f5',
    textMuted: '#a3a3a3',
    border: '#333333',
    surface: '#1c1c1c',
    surfaceAlt: '#262626',
    // Dark fields have no border, so the fill has to set them off from the card.
    input: '#2c2c2c',
    hover: 'rgba(255, 255, 255, 0.08)',
}

// Darker than systemRed so white text on it reaches 4.5:1.
const TOAST_ERROR = '#d70015'
// Filled primary buttons: tokens.css --ets-fill*, darker than systemBlue for the same reason.
const FILL = '#0071e3'
const FILL_HOVER = '#0068d9'
const FILL_PRESSED = '#0059ba'

const build = (p) => ({
    common: {
        bodyColor: p.bg,
        primaryColor: p.brand,
        primaryColorHover: p.brandHover,
        primaryColorPressed: p.brandPressed,
        primaryColorSuppl: p.brandSuppl,
        infoColor: p.info,
        infoColorHover: p.brandHover,
        infoColorPressed: p.brandPressed,
        infoColorSuppl: p.brandSuppl,
        successColor: p.success,
        successColorHover: p.success,
        successColorPressed: p.success,
        successColorSuppl: p.success,
        warningColor: p.warning,
        warningColorHover: p.warning,
        warningColorPressed: p.warning,
        warningColorSuppl: p.warning,
        errorColor: p.error,
        errorColorHover: p.error,
        errorColorPressed: p.error,
        errorColorSuppl: p.error,
        textColorBase: p.text,
        textColor1: p.text,
        textColor2: p.text,
        textColor3: p.textMuted,
        borderColor: p.border,
        dividerColor: p.border,
        cardColor: p.surface,
        modalColor: p.surface,
        popoverColor: p.surface,
        tableColor: p.surface,
        inputColor: p.input,
        actionColor: p.surfaceAlt,
        hoverColor: p.hover,
        borderRadius: '8px',
        borderRadiusSmall: '6px',
        fontFamily: 'var(--ets-font-ui)',
        fontFamilyMono: 'var(--ets-font-mono)',
        fontSize: 'var(--text-body)',
        fontSizeMedium: 'var(--text-body)',
        fontSizeSmall: 'var(--text-callout)',
        heightSmall: 'var(--ets-control-sm)',
        heightMedium: 'var(--ets-control)',
        heightLarge: 'var(--ets-control-lg)',
    },
    // Toasts are pills; an error toast is solid red so it reads as a failure at a glance.
    Message: {
        borderRadius: '999px',
        padding: '8px 16px',
        colorError: TOAST_ERROR,
        textColorError: '#ffffff',
        iconColorError: '#ffffff',
        closeIconColorError: '#ffffff',
    },
    Radio: {
        buttonColorActive: FILL,
        buttonBorderColorActive: FILL,
        buttonTextColorActive: '#ffffff',
    },
    Button: {
        colorPrimary: FILL,
        colorHoverPrimary: FILL_HOVER,
        colorPressedPrimary: FILL_PRESSED,
        colorFocusPrimary: FILL_HOVER,
        borderPrimary: `1px solid ${FILL}`,
        borderHoverPrimary: `1px solid ${FILL_HOVER}`,
        borderPressedPrimary: `1px solid ${FILL_PRESSED}`,
        borderFocusPrimary: `1px solid ${FILL_HOVER}`,
        textColorPrimary: '#ffffff',
        textColorHoverPrimary: '#ffffff',
        textColorPressedPrimary: '#ffffff',
        textColorFocusPrimary: '#ffffff',
    },
})

export const naiveLightOverrides = build(LIGHT)
export const naiveDarkOverrides = build(DARK)
