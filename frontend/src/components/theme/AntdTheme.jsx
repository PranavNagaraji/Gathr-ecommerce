"use client";
import React from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import { useTheme } from "@/components/theme/ThemeProvider";
import { getTokens } from "@/components/theme/tokens";

// One Ant Design theme for every Antd page. Antd's colour algorithm needs real
// colours (it can't derive hover/active shades from `var(--primary)`), so the
// seed tokens come from the hex mirror and follow the active theme.
export default function AntdTheme({ children, controlHeight = 44, token = {}, components = {} }) {
  const { theme } = useTheme();
  const t = getTokens(theme);

  return (
    <ConfigProvider
      theme={{
        algorithm: theme === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: t.primary,
          colorSuccess: t.success,
          colorWarning: t.warning,
          colorError: t.destructive,
          colorInfo: t.info,
          colorText: t.foreground,
          colorTextSecondary: t.mutedForeground,
          colorTextPlaceholder: t.mutedForeground,
          colorBgContainer: t.card,
          colorBgElevated: t.popover,
          colorBgLayout: t.background,
          colorBorder: t.input,
          colorBorderSecondary: t.border,
          borderRadius: 10,
          controlHeight,
          fontFamily: "inherit",
          zIndexPopupBase: 90,
          ...token,
        },
        components: {
          Select: {
            optionSelectedBg: t.secondary,
            optionSelectedColor: t.secondaryForeground,
            optionActiveBg: t.accent,
            multipleItemBg: t.secondary,
          },
          ...components,
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
